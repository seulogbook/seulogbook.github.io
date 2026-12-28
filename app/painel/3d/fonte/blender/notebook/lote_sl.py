# Seu Logbook · lote dos vídeos de execução no notebook (Windows), rodando dentro do Blender aberto (estética nova: sl=1).
# Gera só o boneco limpo (videos_sl\limpo); o fundo, as cores e os textos do Seu Logbook entram na montagem, fora daqui.
# Aberto por "AnabTech - renderizar etapa.bat":  blender-launcher --python lote_nb.py
# Para cada exercício: exporta a cena do app -> renderiza o boneco na placa -> monta o vídeo (60 qps + textos).
# Tudo fica nesta pasta (videos\app, videos\mestre, videos\limpo). Retoma sozinho: o que está em videos\feitos é pulado.
# Para parar depois do vídeo em andamento: crie um arquivo parar.txt nesta pasta.
import os, sys, json, subprocess, shutil, threading, queue, time, glob, functools, http.server, ctypes
import numpy as np, bpy
R = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(R, 'estudio_sl'); F = os.path.join(SITE, '3d', 'fonte', 'blender'); NM = os.path.join(R, 'site', 'app', '3d', 'fonte', 'blender', 'node_modules')
TRAB, OUT = os.path.join(R, 'trab_sl'), os.path.join(R, 'videos_sl'); BL = bpy.app.binary_path
# corpo esculpido (corpo_esc.npz, enviado em duas partes); sem ele, usa o corpo anterior
CE_ = os.path.join(R, 'corpo_esc.npz'); _pts = [CE_ + '.p1', CE_ + '.p2']
if all(os.path.exists(p) for p in _pts) and (not os.path.exists(CE_) or os.path.getmtime(CE_) < max(os.path.getmtime(p) for p in _pts)):
    with open(CE_ + '.tmp', 'wb') as f:
        for p in _pts: f.write(open(p, 'rb').read())
    os.replace(CE_ + '.tmp', CE_)
CORPO = CE_ if os.path.exists(CE_) else os.path.join(R, 'corpo.npz')
SPP, FPS, CORTE, SEM_JANELA = '32', 60, 1360, 0x08000000
# qualidade_sl.txt: escala e amostras do render (ex.: "0.75 24"). O vídeo final sai em 720 de largura: 0.75 (810) já sobra
try: _q = open(os.path.join(R, 'qualidade_sl.txt')).read().split(); ESC, SPP = _q[0], _q[1]
except Exception: ESC = '0.75'
# quadros por segundo do render: 30 (padrão, a montagem interpola para 60) ou 60 de verdade (qps_sl.txt com 60; o dobro do tempo, movimento mais fluido)
try: QPS = 60 if open(os.path.join(R, 'qps_sl.txt')).read().split()[0] == '60' else 30
except Exception: QPS = 30
PASSO = 2 if QPS == 30 else 1
for p in ('mestre', 'app', 'limpo', 'feitos', 'erros'): os.makedirs(os.path.join(OUT, p), exist_ok=True)
os.makedirs(TRAB, exist_ok=True)
LK = threading.Lock()
def log(*a):
    l = time.strftime('%d/%m %H:%M:%S ') + ' '.join(map(str, a))
    with LK:
        with open(os.path.join(OUT, 'log.txt'), 'a', encoding='utf-8') as f: f.write(l + '\n')
def acha(nome, *cands):
    p = shutil.which(nome)
    if p: return p
    for c in cands:
        for g in glob.glob(os.path.expandvars(c), recursive=True):
            if os.path.exists(g): return g
    return None
NODE = acha('node', r'%ProgramFiles%\nodejs\node.exe', r'%LOCALAPPDATA%\Programs\nodejs\node.exe')
FF = acha('ffmpeg', r'%LOCALAPPDATA%\Microsoft\WinGet\Links\ffmpeg.exe', r'%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg*\**\bin\ffmpeg.exe', os.path.join(R, 'ffmpeg', '**', 'ffmpeg.exe'))
def run(cmd, logf, cwd=None):
    with open(logf, 'a', encoding='utf-8', errors='replace') as f: r = subprocess.run(cmd, stdout=f, stderr=subprocess.STDOUT, cwd=cwd, creationflags=SEM_JANELA)
    if r.returncode: raise RuntimeError(f'{os.path.basename(cmd[0])} saiu com {r.returncode} (ver {logf})')

def exporta(slug):
    d = os.path.join(TRAB, slug)
    # assinatura das correções: se elas mudaram desde a exportação, refaz do zero (não aproveita cena nem quadros antigos)
    import hashlib; sig = hashlib.md5(b''.join(open(os.path.join(F, n), 'rb').read() for n in ('ajusta.py', 'maos.py', 'braco.py', 'pesos.py', 'maquinas.py', 'enquadra_cam.py', 'ajustes.json', 'estudio_bl.py', 'exporta.js'))).hexdigest(); sg = os.path.join(d, 'assinatura.txt')
    if os.path.exists(os.path.join(d, 'exportado')) and os.path.exists(sg) and open(sg).read() == sig: return
    shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    os.environ.update(BASE='/3d', SEMCAMADA='1', NODE_PATH=NM); run([NODE, os.path.join(F, 'exporta.js'), slug, str(FPS), d.replace('\\', '/')], os.path.join(d, 'exporta.log'), cwd=F)
    # correções de cena do exercício (peças, mãos, aparelho no lugar) e quadros que se repetem: a mesma posição é renderizada uma vez só
    sys.path.insert(0, F); import ajusta; ajusta.arquivo(d, slug)
    Q = [json.loads(l) for l in open(os.path.join(d, 'quadros.jsonl'), encoding='utf-8')]; esc, mapa = ajusta.iguais(Q, PASSO); n = len(Q); del Q
    json.dump(esc, open(os.path.join(d, 'lista.json'), 'w')); json.dump(mapa, open(os.path.join(d, 'mapa.json'), 'w'))
    open(sg, 'w').write(sig); open(os.path.join(d, 'exportado'), 'w').write(f'{n} {len(esc)}')

try: NPROC = max(1, min(4, int(open(os.path.join(R, 'processos_sl.txt')).read().split()[0])))   # quantos processos dividem a placa
except Exception: NPROC = 1
def render(slug, nproc=None, extra=(), pasta='q', passo=1, esperado=None):
    d = os.path.join(TRAB, slug); q = os.path.join(d, pasta); nproc = nproc or NPROC; PS = []
    for k in range(nproc):
        o = q if nproc == 1 else os.path.join(d, f'{pasta}{k}')
        args = [f'dir={d}', f'out={o}', 'eng=CYCLES', 'dev=GPU', f'spp={SPP}', 'fmt=JPEG', f'corte={CORTE}', f'corpo={CORPO}', f'esc={ESC}', 'sl=1'] + ([f'parte={k}/{nproc}'] if nproc > 1 else []) + list(extra)
        PS.append(subprocess.Popen([BL, '--background', '--factory-startup', '--python', os.path.join(F, 'estudio_bl.py'), '--'] + args, stdout=open(os.path.join(d, f'render{k}.log'), 'a'), stderr=subprocess.STDOUT, creationflags=SEM_JANELA))
    for p in PS: p.wait()
    if nproc > 1:
        os.makedirs(q, exist_ok=True)
        for k in range(nproc):
            for g in glob.glob(os.path.join(d, f'{pasta}{k}', '[0-9]*.jpg')): os.replace(g, os.path.join(q, os.path.basename(g)))
    n = len(glob.glob(os.path.join(q, '[0-9]*.jpg'))); esperado = esperado or int(open(os.path.join(d, 'exportado')).read().split()[1])
    if n < esperado: raise RuntimeError(f'render incompleto: {n} de {esperado} quadros')
    return n

def chuvisco(slug):
    """depois do render: quadros com pontinhos (falha do redutor de ruído) são renderizados de novo com o triplo de amostras"""
    d = os.path.join(TRAB, slug); q = os.path.join(d, 'q'); sys.path.insert(0, F); import chuvisco as ch
    N = sorted(glob.glob(os.path.join(q, '[0-9]*.jpg'))); l = os.path.join(d, 'lista_ch.txt'); open(l, 'w', encoding='utf-8').write(''.join("file '" + p.replace('\\', '/') + "'\n" for p in N))
    r = ch.acha(['-f', 'concat', '-safe', '0', '-i', l, '-fps_mode', 'passthrough'], FF, creationflags=SEM_JANELA); r = sorted(r, key=lambda z: -z[2])[:max(8, len(N) // 8)]
    if not r: return 0
    for n, *_ in r: os.remove(N[n])
    render(slug, 1, [f'spp={int(SPP) * 3}']); return len(r)

def compor(slug):
    d = os.path.join(TRAB, slug); cena = json.load(open(os.path.join(d, 'cena.json'), encoding='utf-8')); mapa = json.load(open(os.path.join(d, 'mapa.json')))
    seq = os.path.join(d, 'seq'); shutil.rmtree(seq, ignore_errors=True); os.makedirs(seq)
    for k, i in enumerate(mapa):
        a, b = os.path.join(d, 'q', f'{i:05d}.jpg'), os.path.join(seq, f'{k:05d}.jpg')
        try: os.link(a, b)
        except OSError: shutil.copy(a, b)
    lg = os.path.join(d, 'compor.log'); S = lambda p: p.replace('\\', '/')
    mi = 'minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1'
    l = os.path.join(OUT, 'limpo', slug + '.mp4')
    run([FF, '-v', 'error', '-y', '-framerate', str(QPS), '-i', S(seq) + '/%05d.jpg', '-vf', f'scale=1080:{CORTE}:flags=lanczos', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', l + '.tmp.mp4'], lg); os.replace(l + '.tmp.mp4', l)
    open(os.path.join(OUT, 'feitos', slug), 'w').write(time.strftime('%d/%m %H:%M:%S'))
    shutil.rmtree(d, ignore_errors=True)

FIM = {'ok': False}
def lote():
    try:
        try: ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)   # não deixa o Windows suspender durante o lote
        except Exception: pass
        falta = [x for x, y in (('Node.js', NODE), ('ffmpeg', FF)) if not y] + [n for n, p in (('corpo.npz', CORPO), ('estúdio do Seu Logbook', F), ('exportador (node_modules)', NM)) if not os.path.exists(p)]
        if falta: log('NÃO COMEÇOU: falta', ', '.join(falta)); return
        todos = [s.strip() for s in open(os.path.join(R, 'fila_sl.txt'), encoding='utf-8') if s.strip()]
        try: n = int(open(os.path.join(R, 'etapa_sl.txt')).read().split()[0])
        except Exception: n = 6
        # refazer_sl.txt: exercícios para renderizar de novo mesmo já prontos (vale para o que ficou pronto antes desse arquivo ser salvo)
        rf = os.path.join(R, 'refazer_sl.txt'); refazer = set(x.strip() for x in open(rf, encoding='utf-8') if x.strip()) if os.path.exists(rf) else set()
        feito = lambda s: os.path.exists(os.path.join(OUT, 'feitos', s)) and not (s in refazer and os.path.getmtime(os.path.join(OUT, 'feitos', s)) < os.path.getmtime(rf))
        resto = [s for s in todos if not feito(s)]; slugs = resto[:n]
        # aprovados_sl.txt: só entra no lote o exercício que passou na prova (fotos na qualidade final) e teve o ok do Matheus
        ap = os.path.join(R, 'aprovados_sl.txt'); aprov = set(x.strip() for x in open(ap, encoding='utf-8') if x.strip()) if os.path.exists(ap) else set()
        resto = [s for s in resto if s in aprov]; slugs = resto[:n]
        if not slugs: log('NADA A FAZER: nenhum exercício aprovado esperando render'); return
        for e in os.listdir(os.path.join(OUT, 'erros')): os.remove(os.path.join(OUT, 'erros', e))
        log(f'ETAPA: {len(slugs)} exercícios agora, {len(resto) - len(slugs)} ficam para depois · {QPS} qps · {os.path.basename(CORPO)} · Blender {bpy.app.version_string}')
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8766), functools.partial(type('H', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=SITE))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        # ate_sl.txt: hora (ex.: 21) a partir da qual não começa vídeo novo; o notebook descansa à noite
        try: ATE = float(open(os.path.join(R, 'ate_sl.txt')).read().split()[0])
        except Exception: ATE = 24
        hora = lambda: time.localtime().tm_hour + time.localtime().tm_min / 60
        parar = lambda: os.path.exists(os.path.join(R, 'parar.txt')) or (ATE < 24 and (hora() >= ATE or hora() < 5))      # 24 ou mais: roda até acabar, mesmo de madrugada
        qr, qc = queue.Queue(maxsize=1), queue.Queue()
        if os.path.exists(os.path.join(R, 'medir_sl.txt')):   # mede a velocidade com 1, 2 e 3 processos, em poucos quadros, e termina
            s = slugs[0]; t = time.time(); exporta(s); log('medir: exportado', s, f'{time.time() - t:.0f}s', open(os.path.join(TRAB, s, 'exportado')).read())
            for linha in open(os.path.join(R, 'medir_sl.txt'), encoding='utf-8').read().splitlines():
                w = linha.split()
                if not w: continue
                np_, i0, i1 = int(w[0]), int(w[1]), int(w[2]); nome = 'm' + '_'.join(w).replace('=', ''); t = time.time()
                try: n = render(s, np_, [f'i0={i0}', f'i1={i1}'] + w[3:], nome, esperado=1); log('medir:', linha, '->', n, 'quadros', f'{time.time() - t:.0f}s', f'{(time.time() - t) / n:.2f}s/quadro com abertura')
                except Exception as e: log('medir: ERRO', linha, e)
            os.replace(os.path.join(R, 'medir_sl.txt'), os.path.join(R, 'medido_sl.txt')); srv.shutdown(); return
        def t_exporta():
            for s in slugs:
                if parar(): break
                t = time.time()
                try: exporta(s); log('exportado', s, f'{time.time() - t:.0f}s', open(os.path.join(TRAB, s, 'exportado')).read()); qr.put(s)
                except Exception as e: log('ERRO exportando', s, e); open(os.path.join(OUT, 'erros', s), 'w').write(str(e))
            qr.put(None)
        def t_compor():
            while (s := qc.get()) is not None:
                t = time.time()
                try: compor(s); log('PRONTO', s, f'montagem {time.time() - t:.0f}s')
                except Exception as e: log('ERRO montando', s, e); open(os.path.join(OUT, 'erros', s), 'w').write(str(e))
        te = threading.Thread(target=t_exporta); tm = threading.Thread(target=t_compor); te.start(); tm.start()
        while (s := qr.get()) is not None:
            if parar(): log('fica para a próxima:', s); continue
            t = time.time()
            try:
                n = render(s); log('renderizado', s, f'{(time.time() - t) / 60:.0f} min', f'{(time.time() - t) / max(n, 1):.1f}s/quadro'); t = time.time()
                try: log('quadros refeitos por pontinhos', s, chuvisco(s), f'{(time.time() - t) / 60:.0f} min')
                except Exception as e:
                    log('chuvisco: não conferido', s, repr(e)); render(s)
                qc.put(s)
            except Exception as e: log('ERRO renderizando', s, e); open(os.path.join(OUT, 'erros', s), 'w').write(str(e))
        qc.put(None); te.join(); tm.join(); srv.shutdown()
        log('FIM DA ETAPA:', len(os.listdir(os.path.join(OUT, 'feitos'))), 'prontos no total,', len(os.listdir(os.path.join(OUT, 'erros'))), 'com erro nesta etapa')
    except Exception as e:
        log('ERRO geral', repr(e))
    finally:
        try: ctypes.windll.kernel32.SetThreadExecutionState(0x80000000)
        except Exception: pass
        FIM['ok'] = True

def _fecha():   # fecha o Blender quando a etapa acaba
    if FIM['ok']:
        bpy.ops.wm.quit_blender(); return None
    return 5.0
if not any(t.name == 'lote_sl' for t in threading.enumerate()):
    threading.Thread(target=lote, name='lote_sl', daemon=True).start()
    bpy.app.timers.register(_fecha, first_interval=10.0, persistent=True)
