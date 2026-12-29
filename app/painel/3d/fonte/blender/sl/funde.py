# Vídeos de comparação (búlgaro perto e longe do banco, remada pronada e supinada): a troca de posição vira uma passagem suave de 0,4 s, em vez de um corte seco.
# Uso: python3 funde.py boneco.mp4 pasta_da_exportação saida.mp4
import sys, json, subprocess, numpy as np
FUNDE = ('bulgaro-ajustes', 'remada-pegadas', 'box-jump')
def trocas(d):
    Q = [json.loads(l) for l in open(d + '/quadros.jsonl', encoding='utf-8')]; P = np.array([[o[12:15] for o in q['ossos']] for q in Q]); D = np.linalg.norm(np.diff(P, axis=0), axis=2).max(1); S = [v for x in json.load(open(d + '/cena.json', encoding='utf-8'))['S'] for v in x[1:]]
    return [n + 1 for n in range(1, len(D) - 1) if D[n] > .10 and D[n] > 4 * max(D[n - 1], D[n + 1]) and not any(abs(Q[n + 1]['t'] - s) < .05 for s in S)], len(Q)
def funde(src, d, out, m=12):
    C, N = trocas(d); w, h = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout.strip().split(',')[:2]); T = w * h * 3
    R = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE); W = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', '60', '-i', '-', '-c:v', 'libx264', '-crf', '10', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    fila, n = [], 0; get = lambda: R.stdout.read(T)
    buf = {}; lido = 0
    def q(i):
        nonlocal lido
        while lido <= i:
            b = get()
            if len(b) < T: return None
            buf[lido] = np.frombuffer(b, np.uint8); lido += 1
        return buf.get(i)
    while True:
        f = q(n)
        if f is None: break
        c = next((c for c in C if c - m <= n < c + m), None)
        if c is not None:
            A, B = (f, q(c)) if n < c else (q(c - 1), f); u = (n - c + m + .5) / (2 * m); u = u * u * (3 - 2 * u)
            if B is not None: f = (A.astype(np.float32) * (1 - u) + B * u + .5).astype(np.uint8)
        W.stdin.write(f.tobytes()); n += 1
        for k in [k for k in buf if k < n - m - 2]: del buf[k]
    W.stdin.close(); W.wait(); print('passagens suaves:', C, 'de', N)
if __name__ == '__main__': funde(*sys.argv[1:4])
