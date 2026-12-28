s=open('/home/claude/seulogbook.github.io/app/painel/mapa-pontos.js',encoding='utf8').read()
def r(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
r("uniform vec4 cam;uniform vec3 cen;uniform vec2 esc;","uniform vec4 cam;uniform vec3 cen;uniform vec2 esc;uniform float boca,vira,cab;")
r("void main(){vec3 q=p-cen;","void main(){vec3 pp=p,nn=n;if(g>61.5&&p.y>.6&&p.z>-.06){float dx=abs(p.x-MX),dentro=smoothstep(.024,.017,dx),h=mix(.016,.0004,dentro);float ly=ML+.10*dx*dx*20.;float s1=smoothstep(ly+h,ly-h,p.y);float lat=smoothstep(.075,.018,dx)*smoothstep(-.03,.05,p.z)*smoothstep(.625,.66,p.y);pp.y-=boca*.0165*s1*lat;pp.z-=boca*.004*s1*lat;pp.y+=boca*.0022*(1.-s1)*dentro*smoothstep(ly+.016,ly,p.y);pp.x+=(MX-p.x)*boca*.10*dentro*smoothstep(.02,.0,abs(p.y-ly));}"
  "float kc=cab*smoothstep(.60,.70,p.y);float cc=cos(kc),sc=sin(kc);pp.xz=vec2(pp.x*cc+pp.z*sc,-pp.x*sc+pp.z*cc);nn.xz=vec2(nn.x*cc+nn.z*sc,-nn.x*sc+nn.z*cc);"
  "vec3 q=pp-cen;".replace('nn','nn'))
r("N=vec3(n.x*cam.x-n.z*cam.y,n.y,n.x*cam.y+n.z*cam.x);","N=vec3(nn.x*cam.x-nn.z*cam.y,nn.y,nn.x*cam.y+nn.z*cam.x);")
r("flat in float gr;uniform float cabeca;","flat in float gr;uniform float cabeca,boca,pisca;")
r("if(g==1)L*=.82;if(pele)L*=.86;","if(g==1)L*=.82;if(pele){L*=.86;float dx=abs(P.x-MX),ly=ML+.10*dx*dx*20.;if(P.z>.02){if(boca>.04&&dx<.0215&&abs(P.y-ly)<.0013)L*=.06;"
  "for(int i=0;i<2;i++){vec2 e=(P.xy-(i==0?E1:E2));float al=.0058*(1.-pisca)+.0002;float cur=e.y-.0010+e.x*e.x*4.;float d2=(e.x*e.x)/(.0148*.0148)+(cur*cur)/(al*al);if(d2<1.){float ri=length(e-vec2(0,.0004));L=ri<.0026?.02:ri<.0066?.16+.22*smoothstep(.003,.006,ri):.82;if(length(e-vec2(-.0022,.0026))<.0013)L=1.;L*=smoothstep(1.,.80,d2)*.75+.25;}else if(d2<1.9&&cur>0.)L*=.35;}}}")
s=s.replace('MX','(-.0008)').replace('ML','(.6962)').replace('E1','vec2(-.0335,.7652)').replace('E2','vec2(.0290,.7652)')
r("gl.uniform1fv(A.l('niv'), e.niv);","gl.uniform1fv(A.l('niv'), e.niv); gl.uniform1f(A.l('boca'), e.boca || 0); gl.uniform1f(A.l('pisca'), e.pisca || 0); gl.uniform1f(A.l('cab'), e.cab || 0);")
open('pontos-fala.js','w',encoding='utf8').write(s)
