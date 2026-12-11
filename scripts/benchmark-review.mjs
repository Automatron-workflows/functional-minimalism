import {createHash} from 'node:crypto';
import {scopedPilotReferences} from '../src/design-references.mjs';
import {readPilotMedia} from './pilot-media.mjs';
import {localReviewer} from './vision-mlx.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {captureName,renderChecks,launchReviewBrowser} from './review-render.mjs';
import {reviewDesign} from '../src/judgment.mjs';
import {visionReviewer} from '../src/vision.mjs';
import {designTasks,trialBatch,benchmarkSeeds} from '../src/benchmark.mjs';
import {reviewSizes,findingsFor} from '../src/self-review.mjs';

const root=process.argv[2]??'artifacts/v3';
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const reviewer=process.env.VISION_MLX?await localReviewer(process.env.VISION_MLX,undefined,join(root,'vision-replies')):process.env.VISION_ENDPOINT?visionReviewer({endpoint:process.env.VISION_ENDPOINT,model:process.env.VISION_MODEL,key:process.env.VISION_KEY,shareScreenshots:process.argv.includes('--share-screenshots')}):null;
const pilotGallery=process.argv.includes('--pilot-gallery');
const fromCaptures=process.argv.includes('--from-captures');
if(fromCaptures&&(!reviewer||process.argv.includes('--refresh')))throw Error('Review saved captures with a reviewer and without --refresh');
const pilotModels=['qwen3-4b','qwen2.5-coder-1.5b'];
const pilotTasks=['record','eclipse','rail','shop'];
const gallery={createdAt:new Date().toISOString(),models:[],runs:[]};
let browser,media;
try{
for(const model of read('examples/benchmark-models.json')){
 for(const seed of benchmarkSeeds)for(const [task,spec] of Object.entries(designTasks)){
  if(pilotGallery&&(!pilotModels.includes(model.id)||!pilotTasks.includes(task)||seed!==42))continue;
  const base=join(root,model.repository.split('/')[1],model.revision,task+'-'+seed);
  if(!existsSync(base+'.json'))continue;
  const filter=process.env.REVIEW_ONLY?.split(',');
  if(filter&&!filter.includes(model.id+'/'+task))continue;
  const rows=read(base+'.json').sort((a,b)=>a.variant-b.variant);
  const expected=trialBatch({id:model.repository,sha:model.revision},seed,[task],rows[0]?.recipe??1);
  if(rows.length!==4||rows.some((r,i)=>Object.entries(expected[i]).some(([k,v])=>v!==r[k])||!r.raw))throw Error('Unmatched pair '+base);
  for(let i=1;i<=3;i++){
   const path=base+'.repair'+i+'.json';
   if(!existsSync(path))continue;
   const r=read(path),source=expected[r.direction];
   if(r.feedback&&r.previousDraft!==rows.find(p=>p.pass===r.parent)?.raw)throw Error('Revision refers to the wrong draft');
   if(!source||!r.direction||!r.raw||!rows.some(p=>p.pass===r.parent&&p.variant>0)||r.repair!==i||
    rows.length!==r.variant||r.variant!==3+i||r.pass!=='repair'+i||!r.system.startsWith(source.system)||
    Object.keys(source).some(k=>!['system','variant','pass'].includes(k)&&r[k]!==source[k]))throw Error('Unmatched revision');
   rows.push(r);
  }
  const file=base+'.review.json';
  if(!existsSync(file)||read(file).length!==rows.length||process.argv.includes('--refresh')||reviewer){
   const cached=existsSync(file)&&!reviewer&&!process.argv.includes('--refresh')?read(file):[];
   const reuse=cached.length>0;
   if(reuse){
    if(cached.some((row,i)=>!rows[i]||Object.entries(rows[i]).some(([key,value])=>JSON.stringify(row[key])!==JSON.stringify(value))))throw Error('Stale partial review');
    rows.splice(0,cached.length,...cached);
   }
   const renderDir=join(dirname(base),'renders-'+seed);
   if(fromCaptures){
    const saved=read(file);
    if(saved.length!==rows.length)throw Error('Capture each new revision before judging it');
    for(const [index,row] of rows.entries()){
     const prior=saved[index];
     if(Object.entries(row).some(([k,v])=>JSON.stringify(prior[k])!==JSON.stringify(v)))throw Error('Saved capture belongs to a different generation');
     for(const key of ['checks','observations','layout','pixels','openPixels'])row[key]=prior[key];
     row.frames=reviewSizes.flatMap(([width])=>['ready','open'].map(state=>{
      const open=state==='open',name=captureName(row,width)+(open?'-open':'')+'.png';
      const bytes=readFileSync(join(renderDir,name));
      const digest=createHash('sha256').update(bytes).digest('hex');
      if(digest!==(open?row.openPixels:row.pixels)?.[width])throw Error('Screenshot changed after browser verification: '+name);
      return {width,state,image:'data:image/png;base64,'+bytes.toString('base64')};
     }));
    }
   }else await renderChecks(reuse?rows.slice(cached.length):rows,renderDir,designTasks,browser??=await launchReviewBrowser());
   const entry=row=>({candidate:row.raw,model:row.model,frames:row.frames,functional:findingsFor(row).length===0,defects:findingsFor(row)});
   const contract={goal:spec.prompt,viewports:reviewSizes.map(([width])=>width),states:['ready','open'],project:'demo'};
   const references=rows[0].recipe>=4?scopedPilotReferences(task,contract.project,media??=await readPilotMedia()):[];
   const original=entry(rows[0]);
   if(original.functional&&reviewer){
    const {candidate,...assessment}=await reviewDesign({candidate:original,contract,brand:task,references,reviewer});
    rows[0].verdict=assessment;
    rows[0].approved=original.approved=assessment.decision==='approve';
   }
   let best=original;
   for(const row of rows.slice(Math.max(1,cached.length))){
    const review=against=>reviewDesign({original:against,candidate:entry(row),contract,brand:task,references,reviewer});
    const result=await review(original);
    const {candidate,...verdict}=result;
    row.verdict=verdict;
    if(verdict.decision==='approve'){
     if(best!==original){
      const {candidate:ignored,...comparison}=await review(best);
      row.comparison=comparison;
      if(comparison.decision!=='approve')continue;
     }
     best={...entry(row),approved:true};
    }
   }
   for(const row of rows.slice(cached.length)){
    row.selected=best!==original&&row.frames===best.frames&&row.variant!==0;
    delete row.frames;
   }
   writeFileSync(file,JSON.stringify(rows,null,2)+'\n');
  }
  const reviewed=read(file);
  if(reviewed.length!==rows.length||reviewed.some((r,i)=>Object.entries(rows[i]).some(([k,v])=>typeof v!=='object'&&r[k]!==v)))throw Error('Stale render evidence');
  console.log(model.label,task,seed,reviewed.map(r=>findingsFor(r).length),reviewed.some(r=>r.selected)?'approved':'hold');
  if(seed===benchmarkSeeds[0]){
   if(!gallery.models.includes(model))gallery.models.push(model);
   gallery.runs.push(...reviewed);
  }
 }
}
}finally{await browser?.close();}
if(process.argv.includes('--gallery')||process.argv.includes('--pilot-gallery')){
 if(process.env.REVIEW_ONLY)throw Error('Build the gallery from the full evidence directory');
 if(pilotGallery){
  media??=await readPilotMedia();
  gallery.mediaDigests=Object.fromEntries(Object.entries(media).map(([name,url])=>[name,createHash('sha256').update(Buffer.from(url.split(',')[1],'base64')).digest('hex')]));
  for(const id of pilotModels)for(const task of pilotTasks){
   const model=gallery.models.find(m=>m.id===id);
   if(!gallery.runs.some(r=>r.model===model?.repository&&r.task===task&&r.recipe===4&&r.variant===0))throw Error('Incomplete reference pilot');
  }
 }
 writeFileSync(pilotGallery?'demo/reference-pilot.json':'demo/explorations.json',JSON.stringify(gallery,null,2)+'\n');
}
