"""mede o começo e o fim do movimento (e30) e grava a amplitude a mais em ajustes.json"""
import json,sys,numpy as np, ajusta as A
T={
 'supino-barra':('maos',(0,-.055,0)),'supino-smith':('maos',(0,-.055,0)),'supino-inclinado-barra':('maos',(0,-.10,-.045)),'supino-inclinado-smith':('maos',(0,-.09,0)),'supino-declinado-barra':('maos',(0,-.10,.035)),
 'supino-declinado-halteres':('lados',(0,-.075,.02)),'supino-inclinado-halteres':('lados',(0,-.08,-.035)),
 'puxada-aberta':('maos',(0,-.06,-.045)),'puxada-bem-aberta':('maos',(0,-.045,-.03)),'puxada-fechada':('maos',(0,-.07,-.065)),'puxada-supinada':('maos',(0,-.075,-.07)),'puxada-triangulo':('maos',(0,-.07,-.05)),
 'remada-pendlay':('maos',(0,.085,0)),'remada-pegadas':('maos',(0,.07,-.06)),'remada-smith':('maos',(0,.135,0)),'remada-sentada-polia':('maos',(0,.045,-.15)),'remada-em-pe-polia':('maos',(0,.075,-.06)),
 'barra-fixa':('corpo',(0,.085,0)),'barra-fixa-supinada':('corpo',(0,.07,0)),'gravitron':('corpo',(0,.05,0),(91,-92)),
 'pulldown-maquina':('gira',(0,-.038,-.044),(135,137,138,139,140,141,142,144,145,146,147,148),(0,2.16,-.62)),'remada-cavalinho':('gira',(0,.055,-.032),(88,89,90,91,92,94,95,96),(0,.02,-1.46)),'supino-fechado':('maos',(0,-.02,-.005)),
 'flexao-braco':('deita',(0,-.075,0)),
 'remada-invertida-supinada':('deita',(0,.06,0)),
}
J=json.load(open('ajustes_antes7.json')); J0=json.load(open('ajustes.json'))
for s in sys.argv[1:] or T:
    t=T[s]; c=json.load(open(f'e30/{s}/cena.json')); Q=[json.loads(l) for l in open(f'e30/{s}/quadros.jsonl')]; x=A.X(s,c,Q); A.emendas(x); A.alisa(x); A.joelhos(x); A.ANTES.get(s,lambda x:0)(x); v=np.array(t[1])
    if t[0]=='lados': P=[A.segura(x,l)[1]@(v*[s_,1,1]/np.linalg.norm(v)) for l,s_ in A.LR]; a,b=[float(p.min()) for p in P],[float(p.max()) for p in P]
    else: p=A.proj_(x,t[0],v); a,b=float(p.min()),float(p.max())
    J0.setdefault(s,{})['ampl']=[t[0],list(map(float,v)),np.round(a,4).tolist(),np.round(b,4).tolist()]+([list(t[2])] if len(t)>2 else [()])+([list(t[3])] if len(t)>3 else []); print(s,J0[s]['ampl'],flush=True)
json.dump(J0,open('ajustes.json','w'),ensure_ascii=False,indent=0)
