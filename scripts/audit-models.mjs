import {collectSnapshot,designSignals} from '../src/browser.mjs';
import {reviewSignals} from '../src/core.mjs';
// Replay the shipped HTML with networking and model scripts disabled.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readJSON} from '../src/node.mjs';
import {atelierChoices,renderAtelier,materializeTrials} from '../src/atelier.mjs';
import {draftFindings,sanitizeHTML} from '../src/lab.mjs';

const chrome=process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome');
const folder=await mkdtemp(path.join(tmpdir(),'fm-audit-'));
const preset=(await readJSON('demo/presets.json')).presets[0];
const samples=[];
for(const {id} of (await readJSON('demo/runs/index.json')).runs){
  const run=await readJSON('demo/runs/'+id+'.json');
  for(const side of ['before','after']){
    samples.push({model:run.model.label,side,html:run.conditions[side].html});
  }
}
const reference=await readFile(path.join('demo',preset.reference),'utf8');
const fixture=await readJSON(path.join('demo',preset.fixture));
const trials=await readJSON('demo/trials.json');
const local=materializeTrials(trials,fixture,reference);
for(const run of local.runs){
  for(const [side,pass] of Object.entries(run.conditions)){
    samples.push({model:run.model.label,side:side==='after'?'composed':side,html:pass.html});
  }
}
const long=await readJSON('demo/fixtures/long-invoice-trial.json');
for(const run of long.runs){
  samples.push({model:run.model.label,side:'long',html:renderAtelier(run.choice,long.fixture,reference)});
}
samples.push({model:'Atelier',side:'reference',html:reference});
const exhaustive=process.argv.includes('--layouts');
if(exhaustive){
  samples.length=0;
  const plans=Object.entries(atelierChoices).reduce((items,[key,options])=>
    items.flatMap(item=>Object.keys(options).map(value=>({...item,[key]:value}))),[{}]);
  for(const plan of plans){
    for(const [side,data] of [['composed',fixture],['long',long.fixture]]){
      samples.push({model:Object.values(plan).join('/'),side,html:renderAtelier(JSON.stringify(plan),data,reference)});
    }
  }
}

// Read rendered text rather than markup. Hidden labels never count as visible facts.
function measure(){
  const rows=[...document.querySelectorAll('iframe')].map(frame=>{
    const doc=frame.contentDocument;
    const controls=[...doc.querySelectorAll('button,a,summary,[role="button"]')].filter(el=>el.getBoundingClientRect().width&&/^review payment$/i.test(el.innerText.trim()));
    const action=controls[0],button=action?.getBoundingClientRect();
    const amount=doc.querySelector('.amount');
    const amountSize=amount?parseFloat(doc.defaultView.getComputedStyle(amount).fontSize):0;
    return {signals:collectSnapshot(doc.body,{screen:'invoice'}).signals,amountOverflow:amount?amount.scrollWidth-amount.clientWidth:0,actionCount:controls.length,actionHeight:button?.height??0,amountSize,width:doc.documentElement.clientWidth,overflow:doc.documentElement.scrollWidth-frame.clientWidth,
      actionBottom:action?Math.round(action.getBoundingClientRect().bottom):null,text:doc.body.innerText};
  });
  document.body.replaceChildren();
  document.body.textContent=encodeURIComponent(JSON.stringify(rows));
}
try{
  const rows=[];
  for(const width of (exhaustive?[320,390,540,541,940,941,1024,1280]:[320,390,1280])){
    const frames=samples.map(({html})=>{
      const safe=sanitizeHTML(html).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
      return `<iframe width="${width}" height="${width===1280?800:844}" sandbox="allow-same-origin" srcdoc="${safe}"></iframe>`;
    });
    const file=path.join(folder,'check.html');
    await writeFile(file,`<!doctype html><meta charset="utf-8"><body>${frames.join('')}<script>${designSignals.toString()};${collectSnapshot.toString()};window.onload=${measure.toString()}</script>`);
    const {stdout}=await promisify(execFile)(chrome,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--hide-scrollbars',`--user-data-dir=${folder}/chrome`,'--virtual-time-budget=5000','--dump-dom',pathToFileURL(file).href],{timeout:60000,maxBuffer:5e6});
    const evidence=JSON.parse(decodeURIComponent(stdout.match(/<body>([^<]+)<\/body>/)?.[1]??''));
    if(evidence.length!==samples.length)throw new Error('Incomplete browser evidence');
    evidence.forEach(({text,signals,...metrics},i)=>{
      if(metrics.width!==width||!text.trim())throw new Error('Missing viewport evidence');
      const {model,side}=samples[i];
      const data=side==='long'?long.fixture:fixture;
      const flat=text.replace(/\s+/g,' ');
      const findings=side==='long'?[data.due,data.total].filter((value,i)=>flat.split(value).length!==i+2):draftFindings(text,preset).map(f=>f.id+'='+f.count);
      findings.push(...reviewSignals(signals).map(f=>f.code));
      rows.push({model,side,...metrics,findings:findings.join(', ')});
      if(['reference','composed','long'].includes(side)){
        const required=[data.supplier.name,data.supplier.email,data.customer.name,data.payFrom,data.destination,data.consequence,...data.lineItems.map(item=>item.description)];
        if(metrics.overflow||metrics.actionCount!==1||metrics.actionHeight<44||metrics.amountOverflow>0||metrics.amountSize<46||
           metrics.actionBottom>600||findings.length||required.some(value=>!flat.includes(value))){
          console.error('Layout failed',model,width,metrics,findings,required.filter(value=>!flat.includes(value)));
          process.exitCode=1;
        }
      }
    });
  }
  if(exhaustive)console.log(rows.length+' layout checks');else console.table(rows);
  await mkdir('artifacts',{recursive:true});
  await writeFile(exhaustive?'artifacts/atelier-layouts.json':'artifacts/model-audit.json',JSON.stringify(rows,null,2)+'\n');
}finally{await rm(folder,{recursive:true,force:true});}
