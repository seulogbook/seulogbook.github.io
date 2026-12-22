from base import *
STOP=set('de da do das dos e a o em na no com sem ao aos as os ou para tipo etc g ml media mercado un'.split())
SYN={'frango':'galinha','bovina':'boi','bovino':'boi','moido':'moida','galinha':'galinha'}
def tk(s): 
    out=[]
    for w in norm(s).replace('/',' ').replace('%','').split():
        if w in STOP or w.isdigit(): continue
        w=SYN.get(w,w); w=re.sub(r'(oes|aes)$','ao',w); w=re.sub(r's$','',w); w=re.sub(r'[ao]$','',w) if len(w)>4 else w; out.append(w)
    return out
