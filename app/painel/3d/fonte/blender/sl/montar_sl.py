# Seu Logbook · montagem do vídeo de execução: boneco limpo (60 qps) + fundo animado em laço + camada de instruções no vidro.
# Uso: python3 montar_sl.py limpo60.mp4 pasta_da_camada fundo_sl.mp4 saida.mp4
# O preto do estúdio vira transparente pelo brilho (o boneco e os reflexos do piso ficam); atrás das peças da camada, o fundo é desfocado (vidro).
# Se o boneco veio do render antigo (roupa verde), RECOR=1 troca o verde-lima pelo azul do LB.
import sys, os, subprocess, time, cv2, numpy as np
src, cam, fundo, out = sys.argv[1:5]
W, H, HF = 1080, 1920, 1360
lut = lambda f: np.clip(np.array([f(i) for i in range(256)]), 0, 255).astype(np.uint8)
LA = lut(lambda v: (v - 5) / 38 * 255)
HW = lut(lambda h: 255 * min(max((h - 20) / 6, 0), 1, max((62 - h) / 6, 0))); SW = lut(lambda v: (v - 18) / 40 * 255)
RECOR = os.environ.get('RECOR') == '1'
def recolor(fg):
    hsv = cv2.cvtColor(fg, cv2.COLOR_BGR2HSV); h, s, v = cv2.split(hsv)
    m = cv2.GaussianBlur((HW[h].astype(np.uint16) * SW[s] // 255).astype(np.uint8), (5, 5), 0)
    blu = cv2.cvtColor(cv2.merge([np.full_like(h, 116), (s.astype(np.uint16) * 72 // 100).astype(np.uint8), (v.astype(np.uint16) * 74 // 100).astype(np.uint8)]), cv2.COLOR_HSV2BGR)
    a = m[..., None].astype(np.uint16); return ((fg.astype(np.uint16) * (255 - a) + blu.astype(np.uint16) * a) // 255).astype(np.uint8)
def compor(fg, bg, ov):
    if RECOR: fg = recolor(fg)
    out = bg.copy(); top = out[:HF]
    a = cv2.GaussianBlur(LA[fg.max(axis=2)], (3, 3), 0)[..., None].astype(np.uint16)
    out[:HF] = np.minimum(fg.astype(np.uint16) + top.astype(np.uint16) * (255 - a) // 255, 255).astype(np.uint8)
    oa = ov[..., 3]
    if oa.any():
        sm = cv2.GaussianBlur(cv2.resize(out, (270, 480), interpolation=cv2.INTER_AREA), (0, 0), 7); bl = cv2.resize(sm, (W, H), interpolation=cv2.INTER_LINEAR)
        m = cv2.GaussianBlur(oa, (0, 0), 2)[..., None].astype(np.uint16)
        out = ((out.astype(np.uint16) * (255 - m) + bl.astype(np.uint16) * m) // 255).astype(np.uint8)
        A = oa[..., None].astype(np.uint16); out = ((out.astype(np.uint16) * (255 - A) + ov[..., :3].astype(np.uint16) * A) // 255).astype(np.uint8)
    return out
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'scale={W}:{HF}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
fdo = subprocess.Popen(['ffmpeg', '-v', 'error', '-stream_loop', '-1', '-i', fundo, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '60', '-i', '-', '-c:v', 'libx264', '-crf', '17',
                        '-preset', os.environ.get('PRESET', 'medium'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out + '.tmp.mp4'], stdin=subprocess.PIPE)
i, T, vazio = 0, time.time(), np.zeros((H, W, 4), np.uint8)
while True:
    b = dec.stdout.read(W * HF * 3)
    if len(b) < W * HF * 3: break
    bg = np.frombuffer(fdo.stdout.read(W * H * 3), np.uint8).reshape(H, W, 3)
    ov = cv2.imread(os.path.join(cam, f'{i:05d}.png'), cv2.IMREAD_UNCHANGED)
    enc.stdin.write(compor(np.frombuffer(b, np.uint8).reshape(HF, W, 3), bg, vazio if ov is None else ov).tobytes()); i += 1
fdo.kill(); enc.stdin.close(); enc.wait()
if enc.returncode: sys.exit('ffmpeg saiu com ' + str(enc.returncode))
os.replace(out + '.tmp.mp4', out); print('montado', i, 'quadros', round(time.time() - T), 's')
