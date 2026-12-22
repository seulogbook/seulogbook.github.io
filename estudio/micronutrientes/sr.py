import re, collections
D='/home/claude/maxsu/usda-sr28/'
def sp(l): return [x.strip('~') for x in l.rstrip('\r\n').split('^')]
FD={}
for l in open(D+'FOOD_DES.txt',encoding='latin-1'):
    x=sp(l); FD[x[0]]=x[2]
IDS={'301':'ca','304':'mg','303':'fe','309':'zn','305':'p','307':'na','306':'k','312':'cu','315':'mn','317':'se','320':'va','401':'vc','328':'vd','323':'ve','404':'b1','405':'b2','406':'nia','415':'b6','435':'b9','418':'b12','203':'pt','204':'g','205':'c','291':'fb','208':'kcal','501':'trp','606':'sat','605':'tr','269':'acu'}
N=collections.defaultdict(dict)
for l in open(D+'NUT_DATA.txt',encoding='latin-1'):
    x=sp(l)
    if x[1] in IDS: N[x[0]][IDS[x[1]]]=float(x[2])
def tok(s): return [t for t in re.split(r'[^a-z0-9%]+',s.lower()) if t]
IDX=[(k,v,set(tok(v))) for k,v in FD.items()]
def find(q,n=1):
    if re.fullmatch(r'\d{5}',q): return [(q,FD[q])]
    neg=[t[1:] for t in q.lower().split() if t.startswith('-')]; pos=[t for t in q.lower().split() if not t.startswith('-')]
    first=pos[0]
    L=[(k,v) for k,v,s in IDX if all(p in s for p in pos) and not any(x in s for x in neg)]
    L.sort(key=lambda kv:(tok(kv[1])[0]!=first, -sum(1 for z in N[kv[0]] if z in('vd','ve','b9','b12','se','va','b6')), len(kv[1])))
    return L[:n]
