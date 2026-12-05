// Replay the shipped HTML with networking and model scripts disabled.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {readJSON} from '../src/node.mjs';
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
samples.push({model:'Atelier',side:'reference',html:await readFile(path.join('demo',preset.reference),'utf8')});

// Read rendered text rather than markup. Hidden labels never count as visible facts.
function measure(){
  const rows=[...document.querySelectorAll('iframe')].map(frame=>{
    const doc=frame.contentDocument;
    const action=[...doc.querySelectorAll('button,a,summary,[role="button"]')].find(el=>el.getBoundingClientRect().width&&/^review payment$/i.test(el.innerText.trim()));
    return {width:doc.documentElement.clientWidth,overflow:doc.documentElement.scrollWidth-frame.clientWidth,
      actionBottom:action?Math.round(action.getBoundingClientRect().bottom):null,text:doc.body.innerText};
  });
  document.body.replaceChildren();
  document.body.textContent=encodeURIComponent(JSON.stringify(rows));
}
try{
  const rows=[];
  for(const width of [320,390,1280]){
    const frames=samples.map(({html})=>{
      const safe=sanitizeHTML(html).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
      return `<iframe width="${width}" height="${width===1280?800:844}" sandbox="allow-same-origin" srcdoc="${safe}"></iframe>`;
    });
    const file=path.join(folder,'check.html');
    await writeFile(file,`<!doctype html><meta charset="utf-8"><body>${frames.join('')}<script>window.onload=${measure.toString()}</script>`);
    const {stdout}=await promisify(execFile)(chrome,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--hide-scrollbars',`--user-data-dir=${folder}/chrome`,'--virtual-time-budget=5000','--dump-dom',pathToFileURL(file).href],{timeout:60000,maxBuffer:5e6});
    const evidence=JSON.parse(decodeURIComponent(stdout.match(/<body>([^<]+)<\/body>/)?.[1]??''));
    if(evidence.length!==samples.length)throw new Error('Incomplete browser evidence');
    evidence.forEach(({text,...metrics},i)=>{
      if(metrics.width!==width||!text.trim())throw new Error('Missing viewport evidence');
      const {model,side}=samples[i];
      const findings=draftFindings(text,preset).map(f=>f.id+'='+f.count);
      rows.push({model,side,...metrics,findings:findings.join(', ')});
      if(side==='reference'&&(metrics.overflow||!metrics.actionBottom||metrics.actionBottom>600||findings.length))process.exitCode=1;
    });
  }
  console.table(rows);
  await mkdir('artifacts',{recursive:true});
  await writeFile('artifacts/model-audit.json',JSON.stringify(rows,null,2)+'\n');
}finally{await rm(folder,{recursive:true,force:true});}
