const { chromium } = require('playwright');
(async()=>{const [q,out,t0,t1,fps]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:540,height:960}}); pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto(`http://localhost:8766/app/3d/estudio.html?ex=elevacao-lateral&tema=noite&fps=30&marca=sl${q}&r=${Date.now()}`);
await pg.waitForFunction(()=>window.__api,null,{timeout:240000});
const N=Math.round((+t1-+t0)*+fps);
for(let i=0;i<N;i++){await pg.evaluate(t=>window.__Q.desenhar(t),+t0+i/+fps); await pg.screenshot({path:`${out}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:90});}
await b.close();console.log('ok',N)})();
