# Fila de renderização: roda dentro do Blender aberto e executa, um por vez, os pedidos (.json) que aparecem em anabtech_render\fila.
# Cada pedido só traz parâmetros do estudio_bl.py; o comando é montado aqui. Para parar: crie fila\parar.txt (ou feche o Blender).
import subprocess, threading, time, os, json, bpy, re
R = r'C:\Users\vagal\Downloads\anabtech_render'; F = os.path.join(R, 'fila'); os.makedirs(F, exist_ok=True)
BL = bpy.app.binary_path; OK = re.compile(r'^[a-z0-9]+=[A-Za-z0-9_.\-]+$')

def _laco():
    open(os.path.join(F, 'ativa.txt'), 'w').write(time.strftime('%H:%M:%S'))
    while not os.path.exists(os.path.join(F, 'parar.txt')):
        peds = sorted(p for p in os.listdir(F) if p.endswith('.json'))
        if not peds:
            open(os.path.join(F, 'ativa.txt'), 'w').write(time.strftime('%H:%M:%S')); time.sleep(3); continue
        p = peds[0]; base = p[:-5]; cam = os.path.join(F, p)
        try:
            ped = json.load(open(cam, encoding='utf-8')); os.replace(cam, os.path.join(F, base + '.rodando'))
            par = [a for a in ped['args'] if OK.match(a) and not a.startswith(('dir=', 'out='))]
            cmd = [BL, '--background', '--factory-startup', '--python', os.path.join(R, 'estudio_bl.py'), '--',
                   'dir=' + os.path.join(R, ped['dir']), 'out=' + os.path.join(R, ped['out']), *par]
            t0 = time.time()
            with open(os.path.join(R, ped['out'] + '_stdout.txt'), 'w') as so:
                rc = subprocess.run(cmd, stdout=so, stderr=subprocess.STDOUT, creationflags=0x08000000).returncode
            open(os.path.join(F, base + '.fim'), 'w').write(f'{rc} {time.time()-t0:.1f}')
        except Exception as e:
            open(os.path.join(F, base + '.erro'), 'w').write(repr(e))
        try: os.remove(os.path.join(F, base + '.rodando'))
        except Exception: pass
    open(os.path.join(F, 'ativa.txt'), 'w').write('parada')

if not any(t.name == 'fila_anabtech' for t in threading.enumerate()):
    threading.Thread(target=_laco, name='fila_anabtech', daemon=True).start()
print('fila ativa')
