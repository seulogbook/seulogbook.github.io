from base import *
Q=['fb','sat','al']
DOCE=re.compile(r'^(acucar|mel\b|melado|rapadura|geleia|doce|chocolate|biscoito (doce|recheado|maisena|maria|oreo|passa)|bolacha (doce|de polvilho)|wafer|bolo|brownie|brigadeiro|beijinho|sorvete|picole|pudim|refrigerante|coca cola|guarana|fanta|suco|refresco|catchup|molho barb|nutella|isotonico|bebida isoto|energetico|granola|barra|cookies|kitkat|snickers|bis |bombom|pacoca|pe de moleque|cocada|quindim|marmelada|maria mole|goiaba doce|banana doce|mamao doce|mamao verde|ameixa (em )?calda|pessego enl|figo enl|caldo de cana|cana caldo|leite condensado|achocolatado|nescau|toddy|nesquik|ovomaltine|leite de vaca achoc|cereal|corn flakes|nesfit|all bran|neston|mucilon|sustagen|capuccino|cappuccino|gelatina|glicose|dextrose|laranja .*suco|tangerina .*suco|uva suco|limao .*suco|caju suco|maracuja suco|curau|canjica|mingau|flan|mousse|torta doce|sobremesa|bala|chiclete|goma de mascar)')
PARC=re.compile(r'^(iogurte (?!(natural|grego (natural|desnatado)))|bebida lactea|petit|vitalin|leite fermentado|queijo petit)')
import sr, regras, math, sys
A=app(); T=taco(); I=ibge()
RR=[]
for l in regras.R.strip().split('\n'):
    p,q=l.rsplit('|',1); lv=q.endswith('~'); q=q.rstrip('~ ').strip()
    if re.fullmatch(r'\d{5}',q): f=[(q,sr.FD.get(q))]
    else: f=sr.find(q)
    if not f or not f[0][1]: print('regra sem par',l); continue
    RR.append((re.compile(p),f[0][0],lv))
TN={norm(t['n']):t for t in T}
byI=collections.defaultdict(list)
for o in I: byI[norm(o['n'])].append(o)
ZERO=re.compile(r'^(creatina|maltodextrina|dextrose|palatinose|adocante|refrigerante|coca cola|guarana|glicose)')
BV=['b1','b2','b3','b6']; GAP=['se','vd','ve','b9','b12']
MIN=['ca','mg','fe','zn','p','na','k','cu','mn']
def srv(a,k,lv=False):
    d=sr.N[k]; m={}
    r=(a['pt']+a['c']+a['g']+.3)/(d.get('pt',0)+d.get('c',0)+d.get('g',0)+.3)
    if not (.5<=r<=2 or lv): return None,r
    if .9<=r<=1.1: r=1
    for n in NUT:
        if n=='b3':
            v=d.get('nia'); v=None if v is None else v+(d['trp']*1000/60 if 'trp' in d else d.get('pt',0)/6)
        else: v=d.get(n)
        if n=='cu' and v is not None: pass
        m[n]=None if v is None else v*r
    return m,r
ibl=[]
import cand_tk as CT
C1=[(o,CT.tk(o['n'])) for o in I if o['ref']=='1' and o['k']]
def ibf(a):
    ta=CT.tk(a['n']); best=None
    for o,to in C1:
        if not to or not ta or to[0]!=ta[0]: continue
        inter=[t for t in to if t in ta]
        if len(inter)<min(2,len(to)) : continue
        r=(a['pt']+a['c']+a['g']+.3)/(o['pt']+o['c']+o['g']+.3)
        d=(abs(a['pt']-o['pt']*r)+abs(a['c']-o['c']*r)+abs(a['g']-o['g']*r))/(a['pt']+a['c']+a['g']+1)
        if not .6<=r<=1.6 or d>.4: continue
        sc=len(inter)*3-(len(to)-len(inter))-d*6-abs(math.log(r))*3
        if best is None or sc>best[0]: best=(sc,o,1 if .9<=r<=1.1 else r)
    return best and (best[1],best[2])
NOIB=re.compile(r'^(geleia diet|suco tang|suco verde|bolacha de polvilho|biscoito de polvilho|biscoito polvilho|cuscuz paulista|ovomaltine|achocolatado)')
TM={'Farinha de mandioca':'Farinha, de mandioca, torrada','Goiaba vermelha':'Goiaba, vermelha, com casca, crua','Alface americana':'Alface, americana, crua','Suco de laranja natural':'Laranja, pêra, suco','Pão de queijo médio':'Pão, de queijo, assado','Pão de queijo congelado':'Pão, de queijo, assado','Cereal matinal (corn flakes)':'Cereais, milho, flocos, com sal','Chá verde':None,'Peito de frango grelhado':'Frango, peito, sem pele, grelhado','Alcatra grelhada':'Carne, bovina, miolo de alcatra, sem gordura, grelhado','Patinho grelhado':'Carne, bovina, patinho, sem gordura, grelhado'}
def tacoN(a):
    if a['n'] in TM: return next((t for t in T if TM[a['n']] and norm(t['n'])==norm(TM[a['n']])),None)
    ta=set(w for w in norm(a['n']).split() if len(w)>2); b=None
    for t in T:
        if t['k'] is None: continue
        tt=set(w for w in norm(t['n']).split() if len(w)>2)
        fa=norm(a['n']).split()[0]
        if fa not in tt: continue
        if abs(a['k']-t['k'])<=1.6 and abs(a['pt']-t['pt'])<=.3 and abs(a['c']-t['c'])<=.6 and abs(a['g']-t['g'])<=.3:
            s=len(ta&tt)
            if b is None or s>b[0]: b=(s,t)
    return b[1] if b else None
out={}; log=[]; rej=[]; st=collections.Counter()
for a in A:
    nn=norm(a['n']); m={k:None for k in NUT}; src=''; fb=None
    if a['s']=='I':
        parts=a['n'].split(','); hit=None
        for j in range(len(parts),0,-1):
            b=norm(','.join(parts[:j]))
            if b in byI: hit=byI[b];break
        if not hit: hit=[o for o in I if norm(o['n']).startswith(nn) or nn.startswith(norm(o['n']))]
        c=[o for o in hit if o['k'] is not None and abs(o['k']-a['k'])<=1.1 and abs(o['pt']-a['pt'])<=.11 and abs(o['g']-a['g'])<=.11 and abs(o['c']-a['c'])<=.11]
        if not c: # nomes ajustados à mão no app: aceita pela composição idêntica
            c=[o for o in I if o['k'] is not None and abs(o['k']-a['k'])<=.6 and abs(o['pt']-a['pt'])<=.06 and abs(o['g']-a['g'])<=.06 and abs(o['c']-a['c'])<=.06]
        if c:
            o=c[0]; m=dict(o['m']); src='I'+o['ref']; fb=o['fb']
            if o['ref']!='1':   # traço em tabela analisada: vitaminas B sem dado
                for k in MIN: m[k]=0.0 if m[k] is None else m[k]
            if re.match(r'^(leite|bebida lactea|achocolatado|iogurte|coalhada)',nn) and m['vd']: m['vd']=0.1  # leite daqui não é fortificado com D
    else:
        t=TN.get(nn) if a['s']=='T' else tacoN(a)
        k,lv=next(((k,l) for p,k,l in RR if p.search(nn)),(None,0))
        s=None
        if k:
            s,r=srv(a,k,lv)
            if s is None: rej.append((a['n'],sr.FD[k][:50],round(r,2))); 
        if s and re.match(r'^(farinha de mandioca|farinha de puba)',nn): s['vc']=0.0
        ib=None
        if not s and not ZERO.search(nn) and not NOIB.search(nn):
            ib=ibf(a)
            if ib: s={x:(None if v is None else v*ib[1]) for x,v in ib[0]['m'].items()}; ibl.append((a['n'],a['k'],ib[0]['n'],ib[0]['k'],round(ib[1],2)))
        if a['k']<=1 and not s and re.search(r'zero|light|diet',nn): s={x:0.0 for x in NUT}
        if ZERO.search(nn) and not s: s={x:0.0 for x in NUT}
        if s: m=dict(s)
        if t:
            fb=t['fb']
            for x in MIN:
                if t['m'][x] is not None: m[x]=t['m'][x]
            for x in ('va','vc'):
                v=t['m'][x]
                if v: m[x]=v
                elif v==0 and m[x] is None: m[x]=0.0
            if re.search(r'^(pao|farinha de trigo|biscoito|bolo|macarrao|torrada|bolacha)',nn):
                for x in ('b1','b2','b3'):
                    if t['m'][x] and x not in t['tr']: m[x]=t['m'][x]
            if not s:
                for x in BV:
                    if t['m'][x] and x not in t['tr']: m[x]=t['m'][x]
        src=('T' if t else '')+('B' if ib else 'U' if s else '')
        if a['s'] in 'NM': log.append((a['n'],t and t['n'],k and sr.FD[k][:40]))
    if nn=='coentro':   # a tabela do IBGE usa a folha seca; no prato ela é fresca
        d=sr.N['11165']; m={x:(d.get('nia',0)+.35 if x=='b3' else d.get(x)) for x in NUT}; src='U'
    if nn=='vatapa': m['vd']=None
    if re.match(r'^(queijo|iogurte|requeijao|leite|coalhada|kefir|bebida lactea|petit|vitalin|cream cheese|mucarela|cottage|ricota)',nn) and (m['vd'] or 0)>.5: m['vd']=.3   # laticínio daqui em geral não leva vitamina D
    if a['s']=='I' and not src and a['k']<=1: m={x:0.0 for x in NUT}; src='Z'
    # qualidade: fibra, gordura saturada, trans e açúcar livre (OMS: adicionado + mel, xarope e suco)
    ql={x:None for x in Q+['tr']}
    if a['s']=='I' and src:
        if o['ref'] in '1':
            ql=dict(fb=o['fb'] or 0.0,sat=o['sat'] or 0.0,tr=o['trans'] or 0.0,al=(o['aad'] or 0.0))
            if re.match(r'^(suco|refresco|mel\b|melado|caldo de cana|garapa|agua de coco)',nn) and not nn.startswith('agua'): ql['al']=max(ql['al'],o['acu'] or 0.0)
        else: ql=dict(fb=o['fb'],sat=o['sat'],tr=o['trans'],al=o['aad'] if o['aad'] is not None else (None if DOCE.search(nn) else 0.0))
    elif a['s']!='I':
        kk=k if s and not ib else None; r=1
        if kk:
            d=sr.N[kk]; r=(a['pt']+a['c']+a['g']+.3)/(d.get('pt',0)+d.get('c',0)+d.get('g',0)+.3); r=1 if .9<=r<=1.1 else r
            ql['fb']=None if 'fb' not in d else d['fb']*r; ql['sat']=None if 'sat' not in d else min(d['sat']*r,a['g']); ql['tr']=None if 'tr' not in d else d['tr']*r
            au=d.get('acu')
            ql['al']=(None if au is None else min(au*r,a['c'])) if DOCE.search(nn) else 0.0
            if ql['tr'] is None and a['g']<=3: ql['tr']=0.0
        elif ib:
            q0=ib[0]; r=ib[1]; ql=dict(fb=(q0['fb'] or 0)*r,sat=(q0['sat'] or 0)*r,tr=(q0['trans'] or 0)*r,al=(q0['aad'] or 0)*r)
        elif not s and not DOCE.search(nn) and a['s']=='T' and a['g']<=25: ql['al']=0.0
        if t:
            if t['fb'] is not None: ql['fb']=t['fb']
            if t['sat'] is not None: ql['sat']=t['sat']
        if a['fb']: ql['fb']=a['fb']
        if re.match(r'^(acucar|glicose|dextrose|refrigerante|coca cola|guarana|mel\b|melado|rapadura)',nn): ql['al']=a['c']
        if re.match(r'^(carne|peito|frango|file|patinho|alcatra|ovo|peixe|atum|sardinha|salmao|tilapia|porco|queijo|leite( integral| desn| semi| uht)|oleo|azeite|manteiga|creatina|maltod)',nn): ql['al']=0.0 if ql['al'] is None else ql['al']; ql['fb']=ql['fb'] if ql['fb'] is not None else 0.0
        if a['g']<=.5:
            for x in('sat','tr'): ql[x]=0.0 if ql[x] is None else ql[x]
        if PARC.search(nn): ql['al']=None
        if a['k']<=1: ql={x:0.0 for x in Q+['tr']}
    if a['s']=='I' and PARC.search(nn) and o['ref']!='1': ql['al']=None
    if re.match(r'^(dextrose|palatinose)',nn): ql=dict(fb=0.0,sat=0.0,al=a['c'] if nn.startswith('dex') else 0.0)
    ql={x:ql.get(x) for x in Q}
    if ql['sat'] is not None: ql['sat']=min(ql['sat'],a['g'])
    if ql['al'] is not None: ql['al']=min(ql['al'],a['c'])
    m=dict(m,**ql)
    n=sum(v is not None for v in m.values()); st[(a['s'],src, 'cheio' if n>=17 else 'parcial' if n else 'nada')]+=1
    out[a['i']]=(m,src,fb)
def exporta(p):
    F={}; 
    for a in A:
        m,src,fb=out[a['i']]; key=a['n']+'|'+a['s']
        if key in F or all(m[x] is None for x in NUT+['fb','sat']): continue
        r=lambda v: '' if v is None else ('%.3g'%v if v<1000 else '%d'%round(v)).replace('0.','.',1) if 0<v<1 else '0' if v==0 else ('%.3g'%v if v<1000 else '%d'%round(v))
        F[key]=','.join(r(m[n]) for n in NUT+Q)+';'+src[:2]
    json.dump(dict(v=2,n=NUT+Q,f=F),open(p,'w'),ensure_ascii=False,separators=(',',':'))
    return len(F)
if __name__=='__main__':
    for x in sorted(st.items(),key=str): print(x)
    print('REJ',rej)
    print('N/M sem nada:',[a['n'] for a in A if a['s'] in 'NM' and out[a['i']][1] in('','T')])
    print('T sem USDA:',[a['n'] for a in A if a['s']=='T' and out[a['i']][1]=='T'])
    print('IBGE:',' ; '.join(f'{x[0]} {x[1]:.0f}={x[2]} {x[3]:.0f} x{x[4]}' for x in ibl))
    print('I sem nada:',[a['n'] for a in A if a['s']=='I' and out[a['i']][1]==''])
