// Render each layout at real iframe widths. Never execute model scripts.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {designSignals,collectSnapshot} from '../src/browser.mjs';
import {reviewSignals,auditRestraint,layoutCandidates} from '../src/core.mjs';
import {studies} from '../src/studies.mjs';
import {renderStudy,recordedStudy} from '../src/study-views.mjs';

const chrome=process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome');
const folder=await mkdtemp(path.join(tmpdir(),'fm-products-'));
const recordings=JSON.parse(await readFile('demo/studies.json','utf8'));
const samples=[];
for(const [product,study] of Object.entries(studies)){
 for(const reply of layoutCandidates(study.choices)){
  samples.push({product,model:Object.values(JSON.parse(reply)).join('/'),side:'variant',html:renderStudy(product,reply)});
 }
 for(const run of recordedStudy(product,recordings).runs){
  for(const [side,pass] of Object.entries(run.conditions))samples.push({product,model:run.model.id,side,html:pass.html});
 }
}

function inspect(collect){
 const rows=[];
 for(const frame of document.querySelectorAll('iframe')){
  const doc=frame.contentDocument,{product,side,model}=frame.dataset;
  const width=frame.clientWidth;
  const text=doc.body.innerText.replace(/\s+/g,' ').trim();
  const failures=[];
  const check=(ok,message)=>{if(!ok)failures.push(message);};
  const all=selector=>[...doc.querySelectorAll(selector)];
  const one=selector=>doc.querySelector(selector);
  const overflow=()=>doc.documentElement.scrollWidth>width;
  check(doc.documentElement.clientWidth===width&&!overflow(),'width');
  const facts={
   journal:['The Outer Isles','Scotland','Ada Moss','6 min read','Read story'],
   light:['Studio pendant','On','25%','50%','100%'],
   tasks:['Issue 08','Cover proofs','Mina','8 Dec','Photo credits','June','9 Dec','Final copy','Sam','10 Dec','Print files','Eli','11 Dec']
  }[product];
  for(const fact of facts){
   const count=text.toLowerCase().split(fact.toLowerCase()).length-1;
   check(count===1,fact+' × '+count);
  }
  if(side!=='before'){
   check(all('h1').length===1,'heading');
   for(const control of all('summary,label')){
    const box=control.getBoundingClientRect();
    check(box.height>=44&&box.left>=0&&box.right<=width+1&&box.top>=0,'target');
   }
   check(one('summary,label').getBoundingClientRect().bottom<=frame.clientHeight,'action below fold');
   if(product==='journal'){
    one('summary').click();
    check(doc.body.innerText.includes('The ferry turns west.')&&doc.body.innerText.includes('Back to cover')&&!overflow(),'read');
    one('summary').click();
   }else if(product==='light'){
    const level=()=>doc.defaultView.getComputedStyle(one('main')).getPropertyValue('--power').trim();
    const dim=level();
    one('[value="100"]').click();
    check(level()==='1'&&dim!=='1','brighten');
    one('#power').click();
    check(level()==='0'&&doc.body.innerText.includes('Off'),'turn off');
    one('#power').click();
    check(level()==='1'&&one('[value="100"]').checked,'remember');
    one('[value="25"]').click();
    check(+level()>0&&+level()<+dim,'dim');
    one('[value="50"]').click();
   }else{
    const expected=[['Cover proofs','Mina','8 Dec'],['Photo credits','June','9 Dec'],['Final copy','Sam','10 Dec'],['Print files','Eli','11 Dec']];
    check(all('label').length===4,'task count');
    all('label').forEach((row,i)=>{
     check(expected[i].every(value=>row.innerText.includes(value)),'task assignment');
     row.click();
     check(row.querySelector('input').checked&&all(':checked').length===1&&expected[i].every(value=>row.innerText.includes(value)),'complete');
     row.click();
     check(!all(':checked').length,'reopen');
    });
   }
   check(!overflow()&&doc.body.innerText.replace(/\s+/g,' ').trim()===text,'restore');
  }
  const {copy,sections,signals}=collect(doc.body,{screen:product});
  rows.push({product,side,model,width,failures,copy,sections,signals});
 }
 document.body.textContent=encodeURIComponent(JSON.stringify(rows));
}

try{
 const rows=[];
 for(const width of [320,390,680,681,880,1280]){
  const frames=samples.map(({product,model,side,html})=>{
   const safe=html.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
   return `<iframe width="${width}" height="${width===320?470:620}" data-product="${product}" data-model="${model}" data-side="${side}" sandbox="allow-same-origin" srcdoc="${safe}"></iframe>`;
  });
  const file=path.join(folder,'audit.html');
  await writeFile(file,`<!doctype html><meta charset="utf-8"><body>${frames.join('')}<script>${designSignals.toString()};window.onload=()=>{(${inspect.toString()})(${collectSnapshot.toString()})}</script>`);
  const {stdout}=await promisify(execFile)(chrome,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--hide-scrollbars',`--user-data-dir=${folder}/chrome`,'--virtual-time-budget=8000','--dump-dom',pathToFileURL(file).href],{timeout:90000,maxBuffer:10e6});
  const results=JSON.parse(decodeURIComponent(stdout.match(/<body>([^<]+)<\/body>/)?.[1]??''));
  if(results.length!==samples.length)throw Error('Incomplete evidence');
  for(const {copy,sections,signals,...row} of results){
   row.failures.push(...new Set([...auditRestraint({copy,sections}),...reviewSignals(signals)].map(f=>f.code)));
   rows.push(row);
  }
 }
 await mkdir('artifacts',{recursive:true});
 await writeFile('artifacts/study-audit.json',JSON.stringify(rows,null,2)+'\n');
 if(!rows.some(row=>row.side==='before'&&row.product==='tasks'&&row.model==='llama-3.2-1b'&&row.failures.includes('visible-brief'))){
  throw Error('The known planning-copy regression went undetected');
 }
 const failures=rows.filter(row=>row.side!=='before'&&row.failures.length);
 console.log(rows.length,'rendered cases.',failures.length,'component failures.');
 if(failures.length){console.table(failures.slice(0,12));process.exitCode=1;}
}finally{await rm(folder,{recursive:true,force:true});}
