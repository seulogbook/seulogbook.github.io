# AnabTech · lote dos vídeos de execução no notebook (Windows), rodando dentro do Blender aberto.
# Aberto por "AnabTech - renderizar etapa.bat":  blender-launcher --python lote_nb.py
# Para cada exercício: exporta a cena do app -> renderiza o boneco na placa -> monta o vídeo (60 qps + textos).
# Tudo fica nesta pasta (videos\app, videos\mestre, videos\limpo). Retoma sozinho: o que está em videos\feitos é pulado.
# Para parar depois do vídeo em andamento: crie um arquivo parar.txt nesta pasta.
import os, sys, json, subprocess, shutil, threading, queue, time, glob, functools, http.server, ctypes
import numpy as np, bpy
R = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(R, 'site'); F = os.path.join(SITE, 'app', '3d', 'fonte', 'blender')
TRAB, OUT = os.path.join(R, 'trab'), os.path.join(R, 'videos'); CORPO = os.path.join(R, 'corpo.npz'); BL = bpy.app.binary_path
SPP, FPS, CORTE, SEM_JANELA = '32', 60, 1360, 0x08000000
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
    if os.path.exists(os.path.join(d, 'exportado')): return
    shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    run([NODE, os.path.join(F, 'exporta.js'), slug, str(FPS), d.replace('\\', '/')], os.path.join(d, 'exporta.log'), cwd=F)
    # quadros únicos a 30 qps: corpo, câmera, músculos e aparelhos iguais (dentro de 2 mm) reaproveitam o mesmo render
    L = open(os.path.join(d, 'quadros.jsonl'), encoding='utf-8').read().splitlines(); Q = [json.loads(l) for l in L]
    def vec(q):
        ap = np.array([x for m in q['ap'] for x in (m if m else [0] * 16)], float)
        return (np.array(q['ossos'], float).ravel(), np.array(q['cam']['m'], float), np.array(q['act'] or [0], float), np.array(q['mw'], float), ap)
    esc, V, mapa = [], [], []
    for i in range(0, len(Q), 2):
        o, c, a, m, ap = vec(Q[i]); hit = None
        for k, (o2, c2, a2, m2, ap2) in enumerate(V):
            if abs(o - o2).max() < 2e-3 and abs(c - c2).max() < 2e-3 and abs(a - a2).max() < .02 and abs(m - m2).max() < 2e-3 and (len(ap) != len(ap2) or (abs(ap - ap2).max() if len(ap) else 0) < 2e-3):
                hit = esc[k]; break
        if hit is None: esc.append(i); V.append((o, c, a, m, ap)); hit = i
        mapa.append(hit)
    os.makedirs(os.path.join(d, 'eco'), exist_ok=True); shutil.copy(os.path.join(d, 'cena.json'), os.path.join(d, 'eco', 'cena.json'))
    open(os.path.join(d, 'eco', 'quadros.jsonl'), 'w', encoding='utf-8').write('\n'.join(L[i] for i in esc) + '\n'); json.dump(mapa, open(os.path.join(d, 'mapa.json'), 'w'))
    open(os.path.join(d, 'exportado'), 'w').write(f'{len(Q)} {len(esc)}')

def render(slug):
    d = os.path.join(TRAB, slug); q = os.path.join(d, 'q')
    args = [f'dir={os.path.join(d, "eco")}', f'out={q}', 'eng=CYCLES', 'dev=GPU', f'spp={SPP}', 'fmt=JPEG', f'corte={CORTE}', f'corpo={CORPO}', 'esc=1']
    run([BL, '--background', '--factory-startup', '--python', os.path.join(F, 'estudio_bl.py'), '--'] + args, os.path.join(d, 'render.log'))
    n = len(glob.glob(os.path.join(q, '[0-9]*.jpg'))); esperado = int(open(os.path.join(d, 'exportado')).read().split()[1])
    if n < esperado: raise RuntimeError(f'render incompleto: {n} de {esperado} quadros')
    return n

def compor(slug):
    d = os.path.join(TRAB, slug); cena = json.load(open(os.path.join(d, 'cena.json'), encoding='utf-8')); mapa = json.load(open(os.path.join(d, 'mapa.json')))
    seq = os.path.join(d, 'seq'); shutil.rmtree(seq, ignore_errors=True); os.makedirs(seq)
    for k, i in enumerate(mapa):
        a, b = os.path.join(d, 'q', f'{i:05d}.jpg'), os.path.join(seq, f'{k:05d}.jpg')
        try: os.link(a, b)
        except OSError: shutil.copy(a, b)
    lg = os.path.join(d, 'compor.log'); S = lambda p: p.replace('\\', '/')
    mi = 'minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1'
    m = os.path.join(OUT, 'mestre', slug + '.mp4')
    run([FF, '-v', 'error', '-y', '-framerate', '30', '-i', S(seq) + '/%05d.jpg', '-framerate', '60', '-i', S(d) + '/camada/%05d.png', '-filter_complex',
         f'[0]{mi},pad=1080:1920:0:0:black[b];[1]scale=1080:1920[c];[b][c]overlay=0:0:shortest=1,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
         '-r', '60', '-movflags', '+faststart', m + '.tmp.mp4'], lg); os.replace(m + '.tmp.mp4', m)
    a = os.path.join(OUT, 'app', slug + '.mp4')
    run([FF, '-v', 'error', '-y', '-i', m, '-vf', 'scale=720:1280:flags=lanczos', '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-profile:v', 'high',
         '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', a + '.tmp.mp4'], lg); os.replace(a + '.tmp.mp4', a)
    ex = [s for s in cena['S'] if s[0] == 'exec']; tc = ex[0][1] + .35 * (ex[0][2] - ex[0][1]) if ex else cena['dur'] / 2
    run([FF, '-v', 'error', '-y', '-ss', f'{tc:.2f}', '-i', a, '-frames:v', '1', '-q:v', '3', os.path.join(OUT, 'app', slug + '.jpg')], lg)
    l = os.path.join(OUT, 'limpo', slug + '.mp4')
    run([FF, '-v', 'error', '-y', '-framerate', '30', '-i', S(seq) + '/%05d.jpg', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', l + '.tmp.mp4'], lg); os.replace(l + '.tmp.mp4', l)
    open(os.path.join(OUT, 'feitos', slug), 'w').write(time.strftime('%d/%m %H:%M:%S'))
    shutil.rmtree(d, ignore_errors=True)

FIM = {'ok': False}
def lote():
    try:
        try: ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)   # não deixa o Windows suspender durante o lote
        except Exception: pass
        falta = [x for x, y in (('Node.js', NODE), ('ffmpeg', FF)) if not y] + [n for n, p in (('corpo.npz', CORPO), ('pasta site', F)) if not os.path.exists(p)]
        if falta: log('NÃO COMEÇOU: falta', ', '.join(falta)); return
        todos = [s.strip() for s in open(os.path.join(R, 'fila_slugs.txt'), encoding='utf-8') if s.strip()]
        try: n = int(open(os.path.join(R, 'etapa.txt')).read().split()[0])
        except Exception: n = 6
        import zipfile   # o que já veio pronto da placa alugada (zips em Downloads) conta como feito
        for z in glob.glob(os.path.join(os.path.dirname(R), 'anabtech-videos-parte*.zip')):
            try:
                for nm in zipfile.ZipFile(z).namelist():
                    if nm.startswith('app/') and nm.endswith('.mp4'):
                        mk = os.path.join(OUT, 'feitos', nm[4:-4])
                        if not os.path.exists(mk): open(mk, 'w').write('zip ' + os.path.basename(z))
            except Exception as e: log('aviso: não li', os.path.basename(z), e)
        resto = [s for s in todos if not os.path.exists(os.path.join(OUT, 'feitos', s))]; slugs = resto[:n]
        for e in os.listdir(os.path.join(OUT, 'erros')): os.remove(os.path.join(OUT, 'erros', e))
        log(f'ETAPA: {len(slugs)} exercícios agora, {len(resto) - len(slugs)} ficam para depois · Blender {bpy.app.version_string}')
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8766), functools.partial(type('H', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=SITE))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        parar = lambda: os.path.exists(os.path.join(R, 'parar.txt'))
        qr, qc = queue.Queue(maxsize=1), queue.Queue()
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
            t = time.time()
            try: n = render(s); log('renderizado', s, f'{(time.time() - t) / 60:.0f} min', f'{(time.time() - t) / max(n, 1):.1f}s/quadro'); qc.put(s)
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
if not any(t.name == 'lote_anabtech' for t in threading.enumerate()):
    threading.Thread(target=lote, name='lote_anabtech', daemon=True).start()
    bpy.app.timers.register(_fecha, first_interval=10.0, persistent=True)
