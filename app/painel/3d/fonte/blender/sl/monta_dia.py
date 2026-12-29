# Seu Logbook · recebe os bonecos limpos do notebook, põe fundo e textos e grava no repositório de vídeos (sem publicar).
# Uso: python3 monta_dia.py pasta_dos_limpos pasta_destino slug [slug…]   (servidor local do app em 127.0.0.1:8766; NODE_PATH com playwright)
import sys, os, json, subprocess, shutil, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from funde import funde, FUNDE
F = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LIMPO, DEST, *S = sys.argv[1:]; T = os.environ.get('TRAB', '/tmp/monta'); os.makedirs(T, exist_ok=True); os.makedirs(DEST, exist_ok=True)
def dur(p): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout or 0)
for s in S:
    t = time.time(); d = f'{T}/{s}'; src = f'{LIMPO}/{s}.mp4'
    if not os.path.exists(f'{d}/camada_ok'):      # textos do app, na marca Seu Logbook
        shutil.rmtree(d, ignore_errors=True); os.makedirs(d); subprocess.run(['node', f'{F}/exporta.js', s, '60', d], check=True, cwd=F, env=dict(os.environ, BASE='/app/painel/3d', MARCA='sl'), stdout=open(f'{d}/exporta.log', 'w'), stderr=subprocess.STDOUT); open(f'{d}/camada_ok', 'w').write('ok'); os.remove(f'{d}/quadros.jsonl'); print(s, 'textos prontos', round(time.time() - t), 's', flush=True)
    if not os.path.exists(src): continue
    cena = json.load(open(f'{d}/cena.json')); a, b = dur(src), cena['dur']
    if abs(a - b) > .15: print(s, f'DURAÇÃO DIFERENTE: boneco {a:.2f}s, textos {b:.2f}s'); continue
    if s in FUNDE: funde(src, d, f'{d}/fundido.mp4'); src = f'{d}/fundido.mp4'
    m = f'{d}/mestre.mp4'; subprocess.run([sys.executable, f'{F}/sl/montar_sl.py', src, f'{d}/camada', f'{F}/sl/fundo_sl.mp4', m], check=True, env=dict(os.environ, PRESET='veryfast'))
    o = f'{DEST}/{s}'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', m, '-vf', 'scale=720:1280:flags=lanczos', '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', o + '.tmp.mp4'], check=True); os.replace(o + '.tmp.mp4', o + '.mp4')
    ex = [x for x in cena['S'] if x[0] == 'exec']; tc = ex[0][1] + .35 * (ex[0][2] - ex[0][1]) if ex else b / 2
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{tc:.2f}', '-i', o + '.mp4', '-frames:v', '1', '-q:v', '3', o + '.jpg'], check=True); shutil.rmtree(d); print(s, 'montado', round(time.time() - t), 's', os.path.getsize(o + '.mp4'), flush=True)
