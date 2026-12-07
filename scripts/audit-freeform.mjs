import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {sanitizeHTML} from '../src/lab.mjs';
import {freeformChecks,reviewFreeform} from '../src/freeform.mjs';
import {designSignals,freeformSnapshot} from '../src/browser.mjs';
import {reviewSignals} from '../src/core.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const {runs}=JSON.parse(await readFile(process.argv[2]||'demo/freeform.json','utf8'));
const browser=await chromium.launch({channel:'chrome',timeout:90000});
const dir='artifacts/freeform';
await mkdir(dir,{recursive:true});
const report=[];
try{
 const page=await browser.newPage({reducedMotion:'reduce'});
 await page.route('**/*',route=>route.abort());
 await page.route('https://audit.invalid/',route=>route.fulfill({contentType:'text/html',body:'<body></body>'}));
 await page.goto('https://audit.invalid/');
 for(const [width,height] of [[320,460],[390,620],[1280,760]]){
  await page.setViewportSize({width,height});
  for(const {model,task,pass,raw,finish,round} of runs){
   const html=sanitizeHTML(raw);
   const src=html.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
   await page.setContent(`<style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:none}</style><iframe sandbox="" srcdoc="${src}"></iframe>`);
   const frame=page.frames()[1];
   const snapshot=await frame.evaluate(`(${freeformSnapshot.toString()})(document)`);
   const signals=await frame.evaluate(`(${designSignals.toString()})(document.body,el=>el.checkVisibility({opacityProperty:true,visibilityProperty:true}))`);
   const defects=[...reviewFreeform(snapshot,freeformChecks[task]),...reviewSignals(signals).map(f=>f.code)];
   if(finish!=='stop')defects.push('token limit');
   const file=model.split('/').at(-1).replace(/[^a-z0-9.-]/gi,'_')+'-'+task+'-'+pass+(round??'')+'-'+width+'.png';
   await page.screenshot({path:dir+'/'+file,animations:'disabled'});
   report.push({model,task,pass,round,width,defects,...snapshot,file});
  }
 }
}finally{await browser.close();}
await writeFile(dir+'/report.json',JSON.stringify(report,null,2)+'\n');
for(const pass of ['before','initial','after','brief','repair']){
 const rows=report.filter(r=>r.pass===pass);
 console.log(pass,rows.length,'screens,',rows.filter(r=>r.defects.length).length,'with findings');
}

// Store findings separately from generation fields, preserving each raw reply.
if(process.argv.includes('--save-checks')){
 const file=process.argv[2];
 const data=JSON.parse(await readFile(file,'utf8'));
 for(const row of data.runs){
  const hits=report.filter(r=>r.task===row.task&&r.pass===row.pass&&r.round===row.round&&r.model===row.model);
  if(hits.length!==3)throw Error('Incomplete audit');
  row.checks=Object.fromEntries(hits.map(r=>[r.width,r.defects]));
 }
 await writeFile(file,JSON.stringify(data,null,2)+'\n');
}
