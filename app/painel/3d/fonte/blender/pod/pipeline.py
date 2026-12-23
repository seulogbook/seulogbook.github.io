#!/usr/bin/env python3
# Seu Logbook · lote dos vídeos de execução na máquina alugada (SL=1, padrão: estética Seu Logbook; SL=0 volta à AnabTech).
# Uso: python3 pipeline.py [slug ...]   (sem slugs: todos de slugs.txt). Retoma sozinho: o que já está em saida/feitos é pulado.
# Para cada exercício: exporta a cena do app (60 qps) -> separa os quadros únicos -> renderiza só o boneco (faixa de cima)
# -> põe o fundo e a camada de textos -> versão mestre 1080p, versão do app 720p, capa e boneco limpo.
# QPS=60 (padrão): todos os quadros são renderizados de verdade. QPS=30: metade dos quadros e o resto por interpolação (metade do custo).
# Boneco: usa o esculpido (/workspace/corpo_esc.npz, ou as partes .p1 e .p2). Ele NÃO fica no repositório público (licença):
# envie pelo JupyterLab. Sem ele o lote para; ESCULPIDO=0 usa o boneco antigo (corpo.npz) de propósito.
import os, sys, json, subprocess, shutil, threading, queue, time
import numpy as np
R = os.environ.get('RAIZ', '/workspace'); AQ = os.path.dirname(os.path.abspath(__file__)); F = os.path.dirname(AQ)
SITE = os.environ.get('SITE', os.path.abspath(os.path.join(F, '../../../../..')))
BL = os.environ.get('BLENDER', f'{R}/blender/blender'); ESCULPIDO = os.environ.get('ESCULPIDO', '1') == '1'
CORPO = os.environ.get('CORPO', f'{R}/corpo_esc.npz' if ESCULPIDO else f'{R}/corpo.npz')
QPS = int(os.environ.get('QPS', '60')); PASSO = 1 if QPS == 60 else 2
TRAB, OUT = f'{R}/trab', f'{R}/saida'
SPP, ESC, DEV = os.environ.get('SPP', '32'), os.environ.get('ESC', '1'), os.environ.get('DEV', 'GPU')
SL = os.environ.get('SL', '1') == '1'
PAR = int(os.environ.get('PAR', '5'))
FPS = 60; CORTE = 1360; ADIANTE = int(os.environ.get('ADIANTE', '2'))
for p in ('mestre', 'app', 'limpo', 'feitos', 'erros'): os.makedirs(f'{OUT}/{p}', exist_ok=True)
os.makedirs(TRAB, exist_ok=True)
LK = threading.Lock()
def log(*a):
    l = time.strftime('%H:%M:%S ') + ' '.join(map(str, a))
    with LK:
        print(l, flush=True); open(f'{OUT}/log.txt', 'a').write(l + '\n')
def run(cmd, logf, cwd=None):
    with open(logf, 'a') as f: r = subprocess.run(cmd, stdout=f, stderr=subprocess.STDOUT, cwd=cwd)
    if r.returncode: raise RuntimeError(f'{cmd[0]} saiu com {r.returncode} (ver {logf})')

def exporta(slug):
    d = f'{TRAB}/{slug}'
    if os.path.exists(f'{d}/exportado'): return
    shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    teste = os.environ.get('TESTE_SEG')  # só para testar o roteiro: exporta poucos segundos
    env = dict(os.environ, BASE=os.environ.get('BASE', '/app/painel/3d'), **({'MARCA': 'sl'} if SL else {}))
    with open(f'{d}/exporta.log', 'a') as lf:
        r = subprocess.run(['node', f'{F}/exporta.js', slug, str(FPS), d] + (['16', str(16 + float(teste))] if teste else []), stdout=lf, stderr=subprocess.STDOUT, cwd=F, env=env)
    if r.returncode: raise RuntimeError(f'exporta saiu com {r.returncode}')
    # quadros únicos (a 60 ou a 30 qps, conforme QPS): corpo, câmera, músculos e aparelhos iguais (dentro de 2 mm) reaproveitam o mesmo render
    L = open(f'{d}/quadros.jsonl').read().splitlines(); Q = [json.loads(l) for l in L]
    def vec(q):
        ap = np.array([x for m in q['ap'] for x in (m if m else [0] * 16)], float)
        return (np.array(q['ossos'], float).ravel(), np.array(q['cam']['m'], float), np.array(q['act'] or [0], float), np.array(q['mw'], float), ap)
    esc, V, mapa = [], [], []
    for i in range(0, len(Q), PASSO):
        o, c, a, m, ap = vec(Q[i]); hit = None
        for k, (o2, c2, a2, m2, ap2) in enumerate(V):
            if abs(o - o2).max() < 2e-3 and abs(c - c2).max() < 2e-3 and abs(a - a2).max() < .02 and abs(m - m2).max() < 2e-3 and (len(ap) != len(ap2) or (abs(ap - ap2).max() if len(ap) else 0) < 2e-3):
                hit = esc[k]; break
        if hit is None: esc.append(i); V.append((o, c, a, m, ap)); hit = i
        mapa.append(hit)
    os.makedirs(f'{d}/eco', exist_ok=True); shutil.copy(f'{d}/cena.json', f'{d}/eco/cena.json')
    open(f'{d}/eco/quadros.jsonl', 'w').write('\n'.join(L[i] for i in esc) + '\n'); json.dump(mapa, open(f'{d}/mapa.json', 'w'))
    open(f'{d}/exportado', 'w').write(f'{len(Q)} {len(esc)}')

def render(slug):
    d = f'{TRAB}/{slug}'; args = [f'dir={d}/eco', f'out={d}/q', 'eng=CYCLES', f'dev={DEV}', f'spp={SPP}', 'fmt=JPEG', f'corte={CORTE}', f'corpo={CORPO}', f'esc={ESC}'] + (['sl=1'] if SL else [])
    cmd = [BL, f'{F}/estudio_bl.py'] + args if BL.endswith('python3') else [BL, '--background', '--factory-startup', '--threads', os.environ.get('THR', '3'), '--python', f'{F}/estudio_bl.py', '--'] + args  # a máquina mostra 128 núcleos mas só libera uns 18: sem limite, cada Blender abre 128 linhas e elas se atropelam
    if PAR <= 1: return run(cmd, f'{d}/render.log')
    # PAR processos dividem os quadros (parte=k/PAR) na mesma placa: um processo sozinho deixa a placa parada 80% do tempo
    amb = dict(os.environ, OPENBLAS_NUM_THREADS='1', MKL_NUM_THREADS='1')  # sem isso cada processo abre uma linha de cálculo por núcleo e eles se atropelam
    ps = [subprocess.Popen(cmd + [f'parte={k}/{PAR}'], stdout=open(f'{d}/render{k}.log', 'a'), stderr=subprocess.STDOUT, env=amb) for k in range(PAR)]
    rc = [p.wait() for p in ps]
    if any(rc): raise RuntimeError(f'render saiu com {rc} (ver {d}/render*.log)')

def compor(slug):
    d = f'{TRAB}/{slug}'; cena = json.load(open(f'{d}/cena.json')); mapa = json.load(open(f'{d}/mapa.json'))
    shutil.rmtree(f'{d}/seq', ignore_errors=True); os.makedirs(f'{d}/seq')
    for k, i in enumerate(mapa): os.symlink(f'{d}/q/{i:05d}.jpg', f'{d}/seq/{k:05d}.jpg')
    W, H = int(round(1080 * float(ESC))), int(round(1920 * float(ESC))); CH = int(round(CORTE * float(ESC)))
    mi = 'minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1'
    m = f'{OUT}/mestre/{slug}.mp4'
    if SL:  # boneco a 60 qps -> fundo animado do Seu Logbook + camada de textos no vidro (montar_sl.py)
        run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(QPS), '-i', f'{d}/seq/%05d.jpg'] + ([] if QPS == 60 else ['-vf', mi]) + ['-c:v', 'libx264', '-crf', '12', '-preset', 'fast', '-pix_fmt', 'yuv420p',
             f'{d}/b60.mp4'], f'{d}/compor.log')
        run(['python3', f'{F}/sl/montar_sl.py', f'{d}/b60.mp4', f'{d}/camada', f'{F}/sl/fundo_sl.mp4', m], f'{d}/compor.log')
    else:
        run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(QPS), '-i', f'{d}/seq/%05d.jpg', '-framerate', '60', '-i', f'{d}/camada/%05d.png', '-filter_complex',
             f'[0]{mi if QPS != 60 else "null"},pad={W}:{H}:0:0:black[b];[1]scale={W}:{H}[c];[b][c]overlay=0:0:shortest=1,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
             '-r', '60', '-movflags', '+faststart', m + '.tmp.mp4'], f'{d}/compor.log'); os.replace(m + '.tmp.mp4', m)
    a = f'{OUT}/app/{slug}.mp4'
    run(['ffmpeg', '-v', 'error', '-y', '-i', m, '-vf', 'scale=720:1280:flags=lanczos', '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-profile:v', 'high',
         '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', a + '.tmp.mp4'], f'{d}/compor.log'); os.replace(a + '.tmp.mp4', a)
    ex = [s for s in cena['S'] if s[0] == 'exec']; tc = ex[0][1] + .35 * (ex[0][2] - ex[0][1]) if ex else cena['dur'] / 2
    run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{tc:.2f}', '-i', a, '-frames:v', '1', '-q:v', '3', f'{OUT}/app/{slug}.jpg'], f'{d}/compor.log')
    run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(QPS), '-i', f'{d}/seq/%05d.jpg', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p',
         f'{OUT}/limpo/{slug}.mp4'], f'{d}/compor.log')
    open(f'{OUT}/feitos/{slug}', 'w').write(time.strftime('%H:%M:%S'))
    shutil.rmtree(d, ignore_errors=True)

def corpo_pronto():
    # junta as partes do boneco esculpido (enviadas em dois pedaços) e confere que o arquivo abre
    if not os.path.exists(CORPO) and os.path.exists(CORPO + '.p1') and os.path.exists(CORPO + '.p2'):
        with open(CORPO + '.tmp', 'wb') as o:
            for p in ('.p1', '.p2'): shutil.copyfileobj(open(CORPO + p, 'rb'), o)
        os.replace(CORPO + '.tmp', CORPO)
    if not os.path.exists(CORPO):
        sys.exit(f'FALTA o boneco: {CORPO}. Envie o corpo_esc.npz (ou as partes .p1 e .p2) para {R} pelo JupyterLab. Para usar o boneco antigo de propósito: ESCULPIDO=0.')
    z = np.load(CORPO); n = len(z['V'])
    if ESCULPIDO and 'CAV' not in z.files: sys.exit(f'{CORPO} não é o boneco esculpido (sem o relevo CAV).')
    return n

def main():
    nv = corpo_pronto()
    slugs = sys.argv[1:] or [s.strip() for s in open(f'{AQ}/slugs.txt') if s.strip()]
    slugs = [s for s in slugs if not os.path.exists(f'{OUT}/feitos/{s}')]
    log('lote', len(slugs), 'exercícios', f'spp={SPP} esc={ESC} dev={DEV} qps={QPS}', os.path.basename(CORPO), f'{nv} vértices')
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8766'], cwd=SITE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    qr, qc = queue.Queue(maxsize=ADIANTE), queue.Queue()
    fila = queue.Queue(); [fila.put(s) for s in slugs]; EXP = int(os.environ.get('EXP', '2'))  # exportações em paralelo (a 30 qps o render passa a esperar por elas)
    def t_exp1():
        while True:
            try: s = fila.get_nowait()
            except queue.Empty: return
            # duas máquinas no mesmo lote: o que a outra já entregou (repositório de vídeos, atualizado a cada 2 min) é pulado
            if os.path.exists(f'{R}/vid/{s}.mp4') or os.path.exists(f'{OUT}/feitos/{s}'): log('pulado (já entregue)', s); continue
            t = time.time()
            try: exporta(s); log('exportado', s, f'{time.time() - t:.0f}s', open(f'{TRAB}/{s}/exportado').read()); qr.put(s)
            except Exception as e: log('ERRO exportando', s, e); open(f'{OUT}/erros/{s}', 'w').write(str(e))
    def t_exporta():
        ts = [threading.Thread(target=t_exp1) for _ in range(EXP)]; [t.start() for t in ts]; [t.join() for t in ts]; qr.put(None)
    def t_compor():
        while (s := qc.get()) is not None:
            t = time.time()
            try: compor(s); log('pronto', s, f'montagem {time.time() - t:.0f}s')
            except Exception as e: log('ERRO montando', s, e); open(f'{OUT}/erros/{s}', 'w').write(str(e))
    MONT = int(os.environ.get('MONT', '2'))  # montagens em paralelo (a montagem usa o processador e era o gargalo)
    te = threading.Thread(target=t_exporta); tms = [threading.Thread(target=t_compor) for _ in range(MONT)]; te.start(); [t.start() for t in tms]
    while (s := qr.get()) is not None:
        t = time.time()
        try: render(s); n = len(os.listdir(f'{TRAB}/{s}/q')); log('renderizado', s, f'{time.time() - t:.0f}s', f'{(time.time() - t) / max(n, 1):.2f}s/quadro'); qc.put(s)
        except Exception as e: log('ERRO renderizando', s, e); open(f'{OUT}/erros/{s}', 'w').write(str(e))
    [qc.put(None) for _ in tms]; te.join(); [t.join() for t in tms]; srv.terminate()
    log('FIM', len(os.listdir(f'{OUT}/feitos')), 'prontos', len(os.listdir(f'{OUT}/erros')), 'com erro')

if __name__ == '__main__': main()
