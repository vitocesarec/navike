// node testovi/sync.test.js: dva uređaja i lokalna zamjena za Firebase
const {chromium}=require('playwright'),fs=require('fs'),https=require('https'),P=__dirname+'/../docs/';
const exe=process.env.CHROME,N=require('./podaci.js')();
require('child_process').execSync('openssl req -x509 -newkey rsa:2048 -nodes -keyout /tmp/k.pem -out /tmp/c.pem -days 2 -subj /CN=t 2>/dev/null');
// zamjena za Firebase: isti REST putovi, pravila i SSE poruke kao u dokumentaciji
const db={};let locked=false,es=[],puts=0;
https.createServer({key:fs.readFileSync('/tmp/k.pem'),cert:fs.readFileSync('/tmp/c.pem')},(q,r)=>{const H={'access-control-allow-origin':'*'};
 if(q.method==='OPTIONS'){r.writeHead(200,{...H,'access-control-allow-methods':'GET, PUT, POST, DELETE, PATCH','access-control-allow-headers':q.headers['access-control-request-headers']||''});return r.end()}
 const p=q.url.split('?')[0].replace(/\.json$/,'').split('/').slice(1);if(locked||p[0]!=='navike'||p[1]?.length!==64){r.writeHead(401,{...H,'content-type':'application/json'});return r.end('{"error":"Permission denied"}')}
 if(q.method==='PUT'){let b='';q.on('data',x=>b+=x);q.on('end',()=>{puts++;(db[p[1]]??={})[p[2]]=JSON.parse(b);r.writeHead(200,{...H,'content-type':'application/json'});r.end(b);es.filter(e=>e.k===p[1]).forEach(e=>e.r.write('event: put\ndata: '+JSON.stringify({path:'/'+p[2],data:JSON.parse(b)})+'\n\n'))});return}
 if(/event-stream/.test(q.headers.accept)){r.writeHead(200,{...H,'content-type':'text/event-stream','cache-control':'no-cache'});const e={k:p[1],r};es.push(e);q.on('close',()=>es=es.filter(x=>x!==e));return r.write('event: put\ndata: '+JSON.stringify({path:'/',data:db[p[1]]??null})+'\n\n')}
 r.writeHead(200,{...H,'content-type':'application/json'});r.end(JSON.stringify(db[p[1]]??null))}).listen(8455);
// probna kopija: adresa baze vodi na lokalni poslužitelj, ostalo je isti kod
const Q='/tmp/navtest/';fs.rmSync(Q,{recursive:true,force:true});fs.cpSync(P,Q,{recursive:true});for(const f of['most.js']){const s=fs.readFileSync(Q+f,'utf8'),n=s.split('https://${c.host}/').join('https://127.0.0.1:8455/');if(n===s)throw f;fs.writeFileSync(Q+f,n)}
const errs=[],wait=ms=>new Promise(r=>setTimeout(r,ms));let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'LOŠE',n,x)};
(async()=>{const b=await chromium.launch({executablePath:exe,args:['--ignore-certificate-errors']});
const dev=async(file,opt)=>{const c=await b.newContext({locale:'hr-HR',timezoneId:'Europe/Zagreb',ignoreHTTPSErrors:true,...opt});const d={c,f:file};
 if(opt.isMobile){await c.exposeFunction('__w',t=>{d.f=t});await c.addInitScript(([s,f])=>{let F=window.name||f;window.RitamMost={ucitaj:x=>x?'':F,pocetni:()=>s,spremi:t=>{F=window.name=t;window.__w(t);return true},izvezi(){}}},[JSON.stringify(N),file||'']);}
 d.p=await c.newPage();d.p.setDefaultTimeout(8000);d.p.on('pageerror',e=>errs.push(e.message));d.p.on('console',m=>m.type()==='error'&&!/ERR_INTERNET|401|ERR_FAILED/.test(m.text())&&errs.push(m.text()));
 await d.p.goto('file://'+Q+'index.html');await d.p.waitForSelector('.row,.tpl');return d};
const con=async(d,pass,url='navike-test-default-rtdb.europe-west1.firebasedatabase.app/')=>{await d.p.evaluate(()=>document.querySelector('[data-a=view][data-v=postavke]').click());await d.p.click('#main [data-a=sync]');await d.p.fill('#y-url',url);await d.p.fill('#y-pass',pass);await d.p.click('#y-go');await d.p.waitForFunction(()=>!document.getElementById('dlg').open||!document.getElementById('f-err').hidden,null,{timeout:20000});return d.p.evaluate(()=>document.getElementById('dlg').open?document.getElementById('f-err').textContent:document.getElementById('toast').textContent)};
const doc=(d,id)=>d.p.evaluate(async id=>{const db=await claude.use('db');return new Promise(r=>{const k=window.__last;r(null)})},id);
const docs=async d=>d.p.evaluate(()=>{const s=JSON.parse(window.RitamMost?window.name:localStorage.navike),o={};for(const id in s.u){const u=s.u[id],x={};let n=0;for(const k of Object.keys(u).sort())if(u[k].length>1){x[k]=u[k][1];n++}if(n&&(id[0]!=='h'||x.name))o[id]=x}return o});
const S=o=>JSON.stringify(Object.keys(o).sort().map(k=>[k,Object.keys(o[k]).sort().map(j=>[j,o[k][j]])]));
const put=(d,n,act)=>d.p.evaluate(([n,act])=>{document.querySelector('[data-a=view][data-v=danas]').click();[...document.querySelectorAll('.row')].find(x=>x.textContent.includes(n)).querySelector(act).click()},[n,act]);
const mob={viewport:{width:390,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'},pc={viewport:{width:1360,height:850},colorScheme:'dark'};
let A=await dev(null,mob),B=await dev(null,pc);
ok('PC kreće prazan',await B.p.locator('.tpl').count()===1);
ok('kriva adresa',/nije adresa/.test(await con(A,'dugalozinka1','example.com')));await A.p.click('[data-a=shut]');
ok('kratka lozinka',/barem 10/.test(await con(A,'kratka')));await A.p.click('[data-a=shut]');
locked=true;ok('pravila nisu postavljena',/pravila/.test(await con(A,'dugalozinka1')));await A.p.screenshot({path:'/tmp/s1.png'});await A.p.click('[data-a=shut]');locked=false;
ok('prvi uređaj',/prvi uređaj/.test(await con(A,'dugalozinka1')));
ok('drugi uređaj',/spojene s drugim/.test(await con(B,' dugalozinka1 ')));await wait(400);
let a=await docs(A),bb=await docs(B);ok('isti podaci',S(a)===S(bb),Object.keys(a).length);
const raw=JSON.stringify(db);ok('u bazi nema čitljivih podataka',!/čitanje|citanje|voda|ustajanje|dugalozinka/i.test(raw),Math.round(raw.length/1024)+' kB');
const t0=Date.now();await put(A,'Čitanje','.act');await B.p.evaluate(()=>document.querySelector('[data-a=view][data-v=danas]').click());await B.p.waitForFunction(()=>[...document.querySelectorAll('.row')].find(x=>/Čitanje/.test(x.textContent)).querySelector('.act.on'),null,{timeout:6000});ok('mobitel -> PC uživo',1,(Date.now()-t0)+' ms');
await put(B,'Istezanje','.act');await A.p.waitForFunction(()=>[...document.querySelectorAll('.row')].find(x=>/Istezanje/.test(x.textContent)).querySelector('.act.on'),null,{timeout:6000});ok('PC -> mobitel uživo',1);
await wait(1500);const n0=puts;await wait(3000);ok('nema beskonačnog slanja',puts===n0,puts);
// bez interneta na oba
await A.c.setOffline(true);await B.c.setOffline(true);await put(A,'Ustajanje','.act');await put(B,'Voće','.act');
await B.p.evaluate(()=>{const d=[...document.querySelectorAll('#main [data-a=day]')].find(x=>/31/.test(x.textContent));d.click();[...document.querySelectorAll('.row')].find(x=>x.textContent.includes('Ustajanje')).querySelector('.act').click()});
await A.p.evaluate(()=>document.querySelector('[data-a=view][data-v=postavke]').click());await wait(1500);ok('poruka bez veze',/čekaju/.test(await A.p.textContent('#systat')),await A.p.textContent('#systat'));
await A.p.reload();await A.p.waitForSelector('.row,.mrow');await A.c.setOffline(false);await B.c.setOffline(false);await wait(2500);await A.p.evaluate(()=>NavikeSync.now());await B.p.evaluate(()=>NavikeSync.now());await wait(1200);await A.p.evaluate(()=>NavikeSync.now());await wait(600);
a=await docs(A);bb=await docs(B);ok('spojeno nakon povratka veze',S(a)===S(bb));const nd=new Date(),dd='d/m'+String(nd.getMonth()+1).padStart(2,'0')+String(nd.getDate()).padStart(2,'0'),w=Object.entries(a).filter(([k])=>k.startsWith('l_')&&k.endsWith('_'+nd.getFullYear()));ok('oba izvanmrežna unosa postoje',w.some(([k,v])=>v[dd]?.v&&/ustajanje/.test(k))&&w.some(([k,v])=>v[dd]?.v===1&&/voce/.test(k)),w.map(([k])=>k).join());
// brisanje na jednom, izmjena na drugom
await A.c.setOffline(true);await B.c.setOffline(true);const id=await A.p.evaluate(()=>{const s=JSON.parse(window.name);return Object.keys(s.u).find(k=>k[0]==='h'&&s.u[k].name?.[1]==='Šetnja').slice(2)});
await B.p.evaluate(async id=>{const d=(await claude.use('db')).collection();await d.doc('h_'+id).update({goal:4})},id);await wait(300);await A.p.evaluate(async id=>{const d=(await claude.use('db')).collection();await d.doc('h_'+id).delete();await d.doc('l_'+id+'_2026').delete()},id);
await wait(300);await A.c.setOffline(false);await B.c.setOffline(false);for(const d of[A,B,A,B]){await d.p.evaluate(()=>NavikeSync.now());await wait(500)}
a=await docs(A);bb=await docs(B);ok('obrisana navika ostaje obrisana',!a['h_'+id]&&!bb['h_'+id]&&S(a)===S(bb));
// zaboravljen PIN: uklanja se lozinkom za sinkronizaciju, navike ostaju
await B.p.evaluate(()=>{NavikePin.set()});for(const k of ['1','2','3','4','ok','1','2','3','4'])await B.p.click(`#pin [data-p="${k}"]`);await wait(600);await B.p.evaluate(()=>{const v=h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'))};v(true);localStorage['navike.zadnje']=1;v(false)});await B.p.waitForFunction(()=>document.getElementById('pin').open);
await B.p.click('#pin [data-p=forgot]');await B.p.fill('#pin input','krivalozinka1');await B.p.click('#pin [data-p=reset]');await B.p.waitForFunction(()=>/nije točna/.test(document.querySelector('.pin-msg').textContent));await B.p.screenshot({path:'/tmp/p4.png'});ok('kriva lozinka ne uklanja PIN',await B.p.evaluate(()=>NavikePin.on()));
await B.p.fill('#pin input','dugalozinka1');await B.p.click('#pin [data-p=reset]');await B.p.waitForFunction(()=>!document.getElementById('pin').open);ok('točna lozinka uklanja PIN, navike ostaju',await B.p.evaluate(()=>!NavikePin.on()&&document.querySelectorAll('.row,.mrow').length>3));
// druga lozinka = odvojeni podaci
let C=await dev(null,pc);ok('druga lozinka ne vidi podatke',/prvi uređaj/.test(await con(C,'nekadrugalozinka'))&&!Object.keys(await docs(C)).some(k=>k[0]==='h'));
// nadogradnja s verzije 1.0: datoteka je bila obična mapa dokumenata
const old=JSON.parse(JSON.stringify(N));old.h_novi={...old.h_citanje,name:'Iz verzije 1.0'};let E=await dev(JSON.stringify(old),mob);ok('prijelaz s 1.0',await E.p.locator('.row:has-text("Iz verzije 1.0")').count()===1);
await B.p.evaluate(()=>document.querySelector('[data-a=view][data-v=postavke]').click());await wait(300);await B.p.evaluate(()=>main.scrollTop=9999);await B.p.screenshot({path:'/tmp/s2.png'});
await A.p.evaluate(()=>{document.querySelector('[data-a=view][data-v=postavke]').click();main.scrollTop=9999});await wait(200);await A.p.screenshot({path:'/tmp/s3.png'});
await A.p.click('#main [data-a=sync]');await A.p.click('[data-a=yoff]');await wait(300);ok('isključivanje ostavlja navike',/Poveži/.test(await A.p.textContent('#main'))&&Object.keys(await docs(A)).length>5);
await A.p.click('#main [data-a=sync]');await A.p.click('.yh summary');await wait(200);await A.p.screenshot({path:'/tmp/s4.png'});
console.log('ERR',errs,'pogrešno',bad);await b.close();process.exit(bad||errs.length?1:0)})().catch(e=>{console.log(e.message.slice(0,600),errs);process.exit(1)});
