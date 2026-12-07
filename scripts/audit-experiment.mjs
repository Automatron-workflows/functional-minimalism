import {collectSnapshot,designSignals} from '../src/browser.mjs';
import {reviewSignals} from '../src/core.mjs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {productReference,productHTML,productData,mountProduct} from '../src/product-views.mjs';
import {subtractPlan} from '../src/experiment.mjs';

const chrome=process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome');
const dir=await mkdtemp(path.join(tmpdir(),'fm-trials-'));
const {runs,scoped}=JSON.parse(await readFile('demo/experiment.json','utf8'));
const photos={};
for(const [id,file] of [['shop','alder'],['stay','havn']])photos[id]='data:image/webp;base64,'+(await readFile('demo/assets/'+file+'.webp')).toString('base64');

async function inspect(){
 const timers=[];
 const results=[];
 for(const frame of document.querySelectorAll('iframe')){
  const doc=frame.contentDocument,win=doc.defaultView;
  const q=sel=>doc.querySelector(sel);
  const errors=[];
  const {signals}=collectSnapshot(doc.body,{screen:'product'});
  const check=(ok,key)=>{if(!ok)errors.push(key);};
  const fit=()=>doc.documentElement.scrollWidth<=frame.clientWidth&&
   [...doc.querySelectorAll('h1,h2,p,label,button,output')].every(el=>!el.clientWidth||el.scrollWidth<=el.clientWidth+1);
  const id=doc.body.className;
  mountProduct(doc);
  const action=q('.primary'),price=q('output'),rect=action.getBoundingClientRect();
  check(fit(),'overflow');
  check(rect.height>=44&&rect.width>=44,'action size');
  check(rect.bottom<=frame.clientHeight+1,'action reach');
  check(q('figure').getBoundingClientRect().height>=145,'object');
  if(id==='timer'){
   const minus=q('[data-minus]'),plus=q('[data-plus]');
   plus.click();check(price.value==='06:00','increment');minus.click();
   action.click();check(action.textContent==='Pause'&&plus.disabled,'start');
   action.click();check(action.textContent==='Resume','pause');
   action.click();check(action.textContent==='Pause','resume');
   q('[data-reset]').click();check(action.textContent==='Start'&&price.value==='05:00','reset');
   for(let i=0;i<6;i++)minus.click();
   check(minus.disabled&&price.value==='01:00','minimum');
   timers.push({start:()=>action.click(),verify:()=>{
    check(/^00:\d{2}$/.test(price.value)&&price.value!=='00:00','countdown');action.click();
   }});
  }else{
   check(q('img').naturalWidth>0,'photo');
   const facts=productData[id];
   for(const i of [1,0]){
    q('input[value="'+i+'"]').click();
    check(price.value===facts.prices[i],'price');
    action.click();
    const review=q('.review');
    check(!review.hidden&&[facts.name,facts.options[i],facts.prices[i],facts.terms].every(v=>review.innerText.includes(v))&&fit(),'review');
    q('.review button').click();
    check(review.hidden&&q(':checked').value===String(i),'return');
   }
  }
  results.push({signals,errors,bottom:Math.ceil(rect.bottom)});
 }
 timers.forEach(timer=>timer.start());
 await new Promise(resolve=>setTimeout(resolve,1600));
 timers.forEach(timer=>timer.verify());
 document.body.textContent=encodeURIComponent(JSON.stringify(results));
}

const report=[];
const paired=process.argv.includes('--pairs');
const records=paired?JSON.parse(await readFile('demo/pairs.json','utf8')):null;
const samples=paired?[...records.runs,...records.explore].filter(r=>Object.hasOwn(productData,r.product))
 .map(({product,raw,seed,model,mode})=>({product,raw,seed,model,condition:mode,mode:'paired'})):[...runs,...scoped,...runs.filter(r=>r.mode==='free').map(r=>({...r,mode:'original'})),...Object.keys(productData).map(product=>({product,mode:'reference',model:'author'}))];
try{
 for(const width of [320,390,760,761,1024,1440]){
  const height=width===320?430:width===390?560:width===1440?760:610;
  const frames=samples.map(({product,mode,raw})=>{
   const html=mode==='reference'?productReference(product,photos[product]):productHTML(product,mode,raw,photos[product]);
   return `<iframe width="${width}" height="${height}" sandbox="allow-same-origin" srcdoc="${html.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')}"></iframe>`;
  });
  const file=path.join(dir,'check.html');
  await writeFile(file,`<!doctype html><meta charset="utf-8"><body>${frames.join('')}<script>${designSignals.toString()};${collectSnapshot.toString()};const productData=${JSON.stringify(productData)};${mountProduct.toString()};window.onload=${inspect.toString()}</script>`);
  const {stdout}=await promisify(execFile)(chrome,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--hide-scrollbars',`--user-data-dir=${dir}/chrome`,'--virtual-time-budget=6000','--dump-dom',pathToFileURL(file).href],{timeout:100000,maxBuffer:35e6});
  const result=JSON.parse(decodeURIComponent(stdout.match(/<body>([^<]+)<\/body>/)?.[1]??''));
  if(result.length!==samples.length)throw Error('Incomplete evidence');
  result.forEach((r,i)=>{
   const {raw,finish,...run}=samples[i];
   if(!['standard','original'].includes(run.mode))r.errors.push(...reviewSignals(r.signals).map(f=>f.code));
   delete r.signals;
   report.push({...run,width,...r,edits:run.mode==='free'?subtractPlan(raw).edits.map(e=>e.id):[]});
  });
 }
 await mkdir('artifacts',{recursive:true});
 await writeFile(paired?'artifacts/paired-experiment-audit.json':'artifacts/experiment-audit.json',JSON.stringify(report,null,2)+'\n');
 const failed=report.filter(r=>r.errors.length);
 console.log(report.length+' checks, '+failed.length+' failures');
 // Standard drafts are evidence. Keep their reach failures measurable.
 const regressions=failed.filter(r=>!['standard','original'].includes(r.mode)||r.errors.some(e=>e!=='action reach'));
 console.log(failed.filter(r=>r.mode==='standard').length+' standard and '+failed.filter(r=>r.mode==='original').length+' guided drafts need scrolling. '+regressions.length+' regressions.');
 if(regressions.length){console.table(regressions.slice(0,12));process.exitCode=1;}
}finally{await rm(dir,{recursive:true,force:true});}
