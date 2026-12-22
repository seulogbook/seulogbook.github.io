const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const [q,out,...ts]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:400,height:700}}); pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto(`http://localhost:8766/app/3d/estudio.html?ex=elevacao-lateral&tema=noite&fps=30&marca=sl${q}&r=${Date.now()}`);
await pg.waitForFunction(()=>window.__api,null,{timeout:240000});
for(const t of ts){await pg.evaluate(t=>{window.__Q.desenhar(+t)},t); await pg.waitForTimeout(150); await pg.screenshot({path:`${out}_${t}.png`});}
const tr=await pg.evaluate(()=>{const A=window.__api,r=[];for(let t=19;t<36;t+=.1){window.__Q.desenhar(t);const g=A.c.rigs[0].arms;const f=(s)=>{const a=g[s].el.clone().sub(g[s].sh).normalize();return Math.acos(-a.y)*180/Math.PI};r.push([+t.toFixed(1),+f('Left').toFixed(1),+f('Right').toFixed(1)])}return r});
fs.writeFileSync(out+'_tr.json',JSON.stringify(tr)); await b.close();})();
