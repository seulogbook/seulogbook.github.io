import pandas as pd, json, re, unicodedata, collections
R='/home/claude/sinbiose-reefs/food_security/POF_state/tabelacompleta.xls'
NUT=['ca','mg','fe','zn','p','na','k','cu','mn','se','va','vc','vd','ve','b1','b2','b3','b6','b9','b12']
def norm(s): 
    s=unicodedata.normalize('NFD',str(s).lower()); s=''.join(c for c in s if not unicodedata.combining(c)); return re.sub(r'\s+',' ',re.sub(r'[^a-z0-9%/ ]',' ',s)).strip()
def ibge():
    d=pd.read_excel(R,sheet_name=0,header=None).iloc[4:]
    col=dict(ca=11,mg=12,mn=13,p=14,fe=15,na=16,k=18,cu=19,zn=20,se=21,va=23,b1=24,b2=25,b3=27,b6=28,b12=29,b9=30,vd=31,ve=32,vc=33)
    out=[]
    for r in d.values.tolist():
        if not re.match(r'^\d+$',str(r[0]).strip()): continue
        ref=str(r[4]).strip(); f=lambda x: None if str(x).strip() in('-','nan','') else float(str(x).strip().replace(',','.'))
        o=dict(cod=str(r[0]).strip(),n=str(r[1]).strip(),pr=re.sub(r'\s+',' ',str(r[3]).strip()),ref=ref,d=str(r[5]).strip(),sat=f(r[35]),trans=f(r[40]),acu=f(r[41]),aad=f(r[42]),k=f(r[6]),pt=f(r[7]) or 0,g=f(r[8]) or 0,c=f(r[9]) or 0,fb=f(r[10]),m={})
        for k,c in col.items():
            v=f(r[c])
            if v is None and ref=='1': v=0.0   # NDSR é completo: traço = zero
            o['m'][k]=v
        # niacina pré-formada, quando falta o equivalente
        if o['m']['b3'] is None and f(r[26]) is not None: o['m']['b3']=f(r[26])+o['pt']/6
        out.append(o)
    return out
def taco():
    a=json.load(open('/tmp/taco.json')); out=[]
    M=dict(ca='calcium_mg',mg='magnesium_mg',mn='manganese_mg',p='phosphorus_mg',fe='iron_mg',na='sodium_mg',k='potassium_mg',cu='copper_mg',zn='zinc_mg',va='rae_mcg',b1='thiamine_mg',b2='riboflavin_mg',b3='niacin_mg',b6='pyridoxine_mg',vc='vitaminC_mg')
    num=lambda v: float(v) if isinstance(v,(int,float)) else 0.0 if v=='Tr' else None
    for x in a:
        m={k:num(x[c]) for k,c in M.items()}
        tr={k for k,c in M.items() if x[c]=='Tr'}
        pt=num(x['protein_g']) or 0
        if m['b3'] is not None: m['b3']+=pt/6
        out.append(dict(id=x['id'],n=x['description'].strip(),cat=x['category'],k=num(x['energy_kcal']),pt=pt,g=num(x['lipid_g']) or 0,c=num(x['carbohydrate_g']) or 0,fb=num(x['fiber_g']),sat=num(x['saturated_g']),m=m,tr=tr))
    return out
def app():
    rows=json.load(open('/tmp/foods.json'))
    return [dict(i=i,n=r[0],k=r[1],pt=r[2],c=r[3],g=r[4],fb=r[5],s=r[6],cat=r[7]) for i,r in enumerate(rows)]
