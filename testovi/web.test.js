// node testovi/web.test.js (treba playwright; CHROME = putanja preglednika, po želji)
const {chromium}=require('playwright'),fs=require('fs'),http=require('http');
const exe=process.env.CHROME,N=require('./podaci.js')(),T={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png',woff2:'font/woff2',txt:'text/plain'};
let W='/tmp/webt/';fs.rmSync(W,{recursive:true,force:true});fs.cpSync(__dirname+'/../docs',W,{recursive:true});
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0].replace(/^\/navike/,'')||'/';if(f==='/')f='/index.html';if(!fs.existsSync(W+f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]});r.end(fs.readFileSync(W+f))});srv.listen(8477);
let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'LOŠE',n,x)},w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({executablePath:exe}),c=await b.newContext({viewport:{width:393,height:851},isMobile:true,hasTouch:true,colorScheme:'dark',locale:'hr-HR',timezoneId:'Europe/Zagreb',userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/145.0 Mobile Safari/537.36'});
const p=await c.newPage(),E=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>E.push(e.message));const U='http://localhost:8477'+(process.env.BAZA||'/');await p.goto(U);await p.waitForSelector('.tpl');
const s=await c.newCDPSession(p);await p.evaluate(()=>navigator.serviceWorker.ready);await w(500);
const ie=await s.send('Page.getInstallabilityErrors');ok('može se instalirati',ie.installabilityErrors.filter(e=>e.errorId!=='in-incognito').length===0,JSON.stringify(ie.installabilityErrors.map(e=>e.errorId)));
const mf=await s.send('Page.getAppManifest');ok('manifest bez grešaka',!mf.errors.length);
// kopija iz Android aplikacije
const docs=N;fs.writeFileSync('/tmp/k2.json',JSON.stringify({app:'ritam',version:1,docs}));
await p.tap('#tabs [data-v=postavke]');ok('piše mobitel',/ovom mobitelu/.test(await p.textContent('#main')));await p.setInputFiles('#importfile','/tmp/k2.json');await w(700);await p.tap('#tabs [data-v=navike]');await w(200);ok('uvoz kopije',await p.locator('.mrow').count()===7,await p.textContent('#toast'));
const st=()=>p.evaluate(()=>[document.querySelector('#tabs [aria-current]').dataset.v,document.getElementById('app').classList.contains('open'),document.getElementById('dlg').open].join());
await p.goBack();await w(200);ok('Natrag s Navike na Danas',await st()==='danas,false,false',await st());
await p.tap('#tabs [data-v=napredak]');await w(150);await p.locator('.ch').first().tap();await w(200);await p.tap('#detail [data-a=more]');await w(200);ok('tri razine otvorene',await st()==='napredak,true,true',await st());
await p.goBack();await w(250);ok('Natrag 1: dijalog',await st()==='napredak,true,false',await st());await p.goBack();await w(250);ok('Natrag 2: detalji',await st()==='napredak,false,false',await st());await p.goBack();await w(250);ok('Natrag 3: Danas',await st()==='danas,false,false',await st());
// zatvaranje gumbom pa Natrag ne smije ostaviti višak
await p.locator('.row .open').first().tap();await w(200);await p.tap('#detail [data-a=close]');await w(300);ok('povijest je na početku',await p.evaluate(()=>!history.state?.g));
await p.evaluate(()=>[...document.querySelectorAll('.row')].find(x=>/Čitanje/.test(x.textContent)).querySelector('.act').click());await w(400);
await c.setOffline(true);srv.closeAllConnections();await p.reload();await p.waitForSelector('.row');ok('radi bez interneta i pamti unos',await p.evaluate(()=>!![...document.querySelectorAll('.row')].find(x=>/Čitanje/.test(x.textContent)).querySelector('.act.on')));await p.screenshot({path:'/tmp/web.png'});await c.setOffline(false);
// nova verzija na poslužitelju
fs.writeFileSync(W+'app.js',fs.readFileSync(W+'app.js','utf8')+'\nwindow.NOVO=1;');fs.writeFileSync(W+'sw.js',fs.readFileSync(W+'sw.js','utf8').replace(/navike-[0-9a-f]+/,'navike-nova'));await p.reload();await w(2500);await p.reload();await p.waitForSelector('.row');ok('nadogradnja stiže sama, podaci ostaju',await p.evaluate(()=>window.NOVO===1&&document.querySelectorAll('.row').length===7));
ok('bez grešaka',!E.length,E.join());await b.close();process.exit(bad)})().catch(e=>{console.log(e.message.slice(0,500));process.exit(1)});
