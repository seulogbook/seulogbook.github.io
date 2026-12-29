"""braço em linha: dobra do cotovelo em 3D e o quanto braço e antebraço parecem tortos na tela, durante a execução (elevações, crucifixos e puxadas de braço estendido)"""
import sys; from cena import *
L=sys.argv[1:] or 'elevacao-lateral elevacao-lateral-polia elevacao-lateral-unilateral elevacao-lateral-faixa elevacao-lateral-apoiada elevacao-lateral-deitado elevacao-frontal-halteres elevacao-frontal-polia volta-ao-mundo crucifixo-invertido crucifixo-inverso-sentado crucifixo-inverso-polia crucifixo-reto crucifixo-inclinado crucifixo-declinado crucifixo-inclinado-polia crossover-polia-baixa crossover-polia-media pulldown-bracos-barra pulldown-bracos-corda extensao-ombro-curvada'.split()
u=lambda v:v/np.linalg.norm(v)
for s in L:
    c=Cena(s); P=c.mm.P; o={}
    for n in range(0,c.N,3):
        g=lambda b:(c.K[0][n][c.mm.ix[b]]@np.r_[P[c.mm.ix[b]][:3],1])[:3]
        Mi=np.linalg.inv(M4(c.Q[n]['cam']['m'])); pr=lambda p:(lambda v:np.array([v[0]/-v[2],v[1]/-v[2]]))(Mi[:3,:3]@p+Mi[:3,3])
        for l in('Left','Right'):
            S,E,W=g(l+'Arm'),g(l+'ForeArm'),g(l+'Hand'); p,q,r=map(pr,(S,E,W)); o.setdefault(l,[]).append((np.degrees(np.arccos(u(E-S)@u(W-E))),np.degrees(np.arccos(np.clip(u(q-p)@u(r-q),-1,1)))))
    print(s,{l[0]:'3D %.0f..%.0f tela %.0f..%.0f'%(np.min(v,0)[0],np.max(v,0)[0],np.min(v,0)[1],np.max(v,0)[1]) for l,v in o.items()},flush=True)
