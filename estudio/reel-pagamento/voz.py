from kokoro_onnx import Kokoro
import soundfile as sf, numpy as np, json, subprocess
k=Kokoro('kv.onnx','kv.bin')
F=[('gancho','Cobrar aluno não precisa ser difícil.',.35),
('quatro','No Seu Lógbuk, são quatro passos.',.45),
('p1','Um. Você cadastra a sua chave Pix, uma vez só.',.75),
('p2','Dois. Você toca em avisar, e a cobrança já sai pronta no uátizápi, com o link.',.9),
('p3','Três. O aluno copia o código e paga. Pode ser Pix, ou cartão.',1.0),
('p4','Quatro. Ele avisa que pagou, você confirma, e o plano renova.',1.0),
('direto','E o dinheiro vai direto para a sua conta.',.5),
('teste','Teste grátis por catorze dias. O link está na bio.',1.9)]
sr=24000; out=[np.zeros(int(.6*sr))]; T=[]; t=.6
for n,x,p in F:
    a,s=k.create(x,voice='pm_alex',speed=.96,lang='pt-br'); assert s==sr
    i=np.where(np.abs(a)>.01)[0]; a=a[max(0,i[0]-600):i[-1]+1500]
    T.append((n,round(t,3),round(t+len(a)/sr,3),x)); out+=[a,np.zeros(int(p*sr))]; t+=len(a)/sr+p
v=np.concatenate(out); sf.write('v_raw.wav',v,sr); json.dump({'T':T,'dur':len(v)/sr},open('tempos.json','w'),ensure_ascii=False); print(len(v)/sr); [print(x[:3]) for x in T]
