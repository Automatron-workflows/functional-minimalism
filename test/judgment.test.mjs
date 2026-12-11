import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {reviewDesign,visualDimensions,runJudgment} from '../src/judgment.mjs';
import {visionReviewer} from '../src/vision.mjs';
import {designTasks,trialBatch} from '../src/benchmark.mjs';
import {comparisonDeck,visualGallery,previewSide} from '../src/gallery.mjs';
import {preferenceRules} from '../src/preferences.mjs';
import {pairID,releaseReport} from '../src/release.mjs';
import {referenceStudies,selectedStudies} from '../src/reference-studies.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const contract={project:'example',goal:'Read a ticket',states:['ready','open'],viewports:[320,1280]};
const picture=id=>'data:image/png;base64,'+Buffer.from(id).toString('base64');
const entry=name=>({model:'generator',candidate:name,functional:true,frames:contract.viewports.flatMap(width=>contract.states.map(state=>({state,width,image:picture(name)})))});
const rating=n=>({...Object.fromEntries(visualDimensions.map(d=>[d,n])),critical:false,strength:'Legible sequence',observation:'Ticket date competes with the route'});
const original={...entry('original'),approved:true},candidate=entry('new');
const reviewer={id:'separate',review:({screens})=>{
 const preference=Object.keys(screens).find(k=>screens[k][0].image===picture('new'))??'tie';
 return {A:rating(preference==='A'?5:4),B:rating(preference==='B'?5:4),preference,reason:'The route is more legible'};
}};
const settings={contract,original,candidate,reviewer};
test('strict review reverses presentation without leaking authorship and requires two wins',async()=>{
 const orders=[];
 const result=await reviewDesign({...settings,reviewer:{...reviewer,review:input=>{
  assert.deepEqual(Object.keys(input.screens),['A','B']);
  assert.ok(!JSON.stringify(input).includes('generator'));
  orders.push(input.screens.A[0].image);return reviewer.review(input);
 }}});
 assert.equal(result.decision,'approve');assert.deepEqual(orders,[picture('original'),picture('new')]);
 for(const change of [
  {reviewer:null},{reviewer:{...reviewer,id:'generator'}},{candidate:entry('original')},
  {candidate:{...candidate,frames:candidate.frames.slice(1)}},{candidate:{...candidate,functional:false}},
  {reviewer:{id:'separate',review:()=>({})}},
  {reviewer:{id:'separate',review:input=>({...reviewer.review(input),preference:'A'})}},
  {reviewer:{id:'separate',review:input=>({...reviewer.review(input),A:rating(3)})}}
 ])assert.equal((await reviewDesign({...settings,...change})).decision,'retain');
 const held=await reviewDesign({...settings,original:{...original,approved:false},reviewer:null});
 assert.equal(held.decision,'hold');assert.ok(!('candidate' in held));
});
test('three directions, bounded repairs and separately identified rescue',async()=>{
 const result=await runJudgment({contract,reviewer,generate:i=>'broken'+i,inspect:async value=>value==='new'?{...entry(value),model:'rescuer'}:{...entry(value),functional:false,defects:['missing title']},
 repair:({draft})=>draft+'!',rescue:()=> 'new'});
 assert.equal(result.history.length,6);assert.equal(result.decision,'hold');
 assert.equal(result.rescue.verdict.decision,'approve');assert.ok(!result.candidate);
});
test('no external pictures without opt-in and no silent reviewer substitution',async()=>{
 const endpoint='https://example.invalid/completions';
 assert.throws(()=>visionReviewer({endpoint,model:'independent'}),/explicit sharing/);
 assert.throws(()=>visionReviewer({endpoint:'http://example.invalid',model:'m',shareScreenshots:true}));
 let calls=0;
 const adapter=visionReviewer({model:'vision',endpoint:'http://localhost:8080/v1/chat/completions',request:async(url,opts)=>{
  assert.equal(opts.redirect,'error');calls++;
  assert.equal(JSON.parse(opts.body).messages[1].content.filter(i=>i.type==='image_url').length,8);
  return {ok:true,json:async()=>({model:'wrong'})};
 }});
 assert.equal((await reviewDesign({...settings,reviewer:adapter})).decision,'retain');assert.equal(calls,1);
});
test('preference calibration is scoped, optional and reversible',()=>{
 const a={brand:'rail',scope:'demo',accepted:true,choice:'standard',rule:'More breathing room',id:'a'};
 assert.equal(preferenceRules([a],'record').length,0);
 assert.equal(preferenceRules([{...a,choice:'neither'}],'rail').length,0);
 assert.equal(preferenceRules([a,{...a,rule:'Keep related facts closer'}],'rail')[0].rule,'Keep related facts closer');
 assert.equal(referenceStudies.length,120);assert.equal(new Set(referenceStudies.map(r=>r.object+' '+r.fact)).size,120);
 assert.equal(selectedStudies('rail','demo',[]).length,0);
 assert.equal(selectedStudies('rail','demo',[{...a,id:'rail-1'}]).length,1);
});
test('the benchmark cannot pass on missing runs or absent human judgments',()=>{
 const models=read('examples/benchmark-models.json');
 assert.equal(models.length,11);assert.equal(Object.keys(designTasks).length,8);
 const plan=trialBatch({id:models[0].repository,sha:models[0].revision},42);
 assert.equal(plan.length,32);
 for(const task of Object.keys(designTasks)){
  const tasks=plan.filter(p=>p.task===task);
  assert.equal(new Set(tasks.map(t=>t.user)).size,1);
  assert.equal(new Set(tasks.map(t=>t.system)).size,4);
 }
 const report=releaseReport(models,[]);
 assert.equal(report.expected,264);assert.equal(report.status,'blocked');assert.equal(report.human.agreement,null);
 const args=['reviewed','freeform','explorations'].map(file=>read('demo/'+file+'.json'));
 const deck=comparisonDeck(...args);
 assert.equal(deck.length,24);
 assert.equal(new Set(deck.map(r=>r.model)).size,visualGallery('rail',...args).runs.length);
 assert.equal(new Set(deck.map(r=>r.product+r.model+r.mode)).size,24);
 assert.ok(deck.every(r=>r.standard!==r.free));
 const gallery=visualGallery('rail',...args);
 for(const run of gallery.runs.filter(r=>r.exploration)){
  assert.equal(run.options.filter(r=>!r.repair).length,3);
  assert.equal(run.conditions.before.variant,0);
  assert.equal(visualGallery('rail',...args,run.model.id,'d3').runs.find(r=>r.model.id===run.model.id).conditions.after.variant,3);
 }
});

import {repairJob} from '../src/benchmark.mjs';
import {blindStudy} from '../scripts/benchmark-blind.mjs';
import {pairID} from '../src/release.mjs';
test('repair uses the least defective guided draft, preserves settings and stops at a plateau',()=>{
 const m=read('examples/benchmark-models.json')[0];
 const rows=trialBatch({id:m.repository,sha:m.revision},42,['rail']).map((r,i)=>({...r,raw:'draft '+i,verdict:{defects:Array(i===2?1:3).fill('small action'),evidence:[]}}));
 const next=repairJob(rows);
 assert.equal(next.parent,'direction2');assert.equal(next.user,rows[0].user);
 assert.equal(next.previousDraft,'draft 2');assert.match(next.feedback,/small action/);
 assert.match(next.feedback,/Open code/);assert.match(next.feedback,/ZM 426/);
 assert.equal(repairJob([...rows,{...next,verdict:rows[2].verdict}]),null);
 assert.equal(repairJob([...rows,{...next,selected:true}]),null);
});
test('held-out votes are distinct from preferences and cannot inflate coverage',()=>{
 const models=read('examples/benchmark-models.json'),m=models[0];
 const rows=trialBatch({id:m.repository,sha:m.revision},42,['hotel']).map(r=>({...r,raw:'<p>Havn</p><script>alert(1)</script>',finish:'stop',checks:{320:[],390:[],1280:[]}}));
 const [before,after]=rows;
 after.verdict={decision:'approve',evidence:['A','B'].map(slot=>({reviewer:'critic',slot,result:{preference:slot,A:rating(4),B:rating(4)}}))};
 after.selected=true;
 const vote={choice:'guided',blind:true,human:true,rater:'one',pair:pairID(before),pass:after.pass};
 const report=releaseReport(models,[rows],[vote,vote,{...vote,rater:'other',pass:'direction3'}]);
 assert.equal(report.human.heldOut,1);assert.equal(report.human.agreement,1);
 assert.equal(report.status,'blocked');
 const html=blindStudy([rows]);
 assert.match(html,/sandbox=""/);assert.equal(html.match(/<\/script>/g).length,1);
 assert.throws(()=>blindStudy([]));
});
test('a second name for the same model is not independent',async()=>{
 const result=await reviewDesign({...settings,reviewer:{...reviewer,id:'mlx-community/Generator-4bit'}});
 assert.equal(result.decision,'retain');
});

test('a preference cannot override a flat scorecard, a generic critique or missing evidence',async()=>{
 for(const score of [()=>rating(5),()=>({...rating(5),observation:'Make it more modern.'})]){
  const r=await reviewDesign({...settings,reviewer:{...reviewer,review:input=>({...reviewer.review(input),A:score(),B:score()})}});
  assert.equal(r.decision,'retain');assert.ok(Array.isArray(r.corrections));
 }
 assert.equal((await reviewDesign({...settings,candidate:{...candidate,defects:['missing route']}})).decision,'retain');
});

test('one gallery offers every recorded category and respects the decision',()=>{
 const args=['reviewed','freeform','explorations'].map(file=>read('demo/'+file+'.json'));
 const rail=visualGallery('rail',...args);
 assert.equal(rail.available.length,8);
 for(const task of rail.available){
  const list=visualGallery(task,...args);
  assert.ok(list.runs.length);
  for(const run of list.runs){
   assert.equal(previewSide({...run,decision:'retain'}),'before');
   assert.equal(previewSide({...run,decision:'approve'}),'after');
   assert.equal(run.conditions.before.task,task);
   assert.equal(run.conditions.after.task,task);
  }
 }
});

test('generation receives approved context scoped to this project and brand',async()=>{
 const seen=[];
 await runJudgment({contract,brand:'rail',references:[
  {approved:true,scope:'example',brand:'rail',principle:'Align the two departure times'},
  {approved:true,scope:'other',brand:'rail',principle:'Other client'}
 ],preferences:[
  {accepted:true,scope:'example',brand:'rail',rule:'Quiet colors'},
  {accepted:true,scope:'example',brand:'hotel',rule:'Other brand'}
 ],generate:(n,ctx)=>{seen.push(ctx);return 'draft'+n;},inspect:name=>entry(name)});
 assert.equal(new Set(seen.map(v=>v.intent)).size,3);
 assert.deepEqual(seen.map(v=>v.avoidRepeating.length),[0,1,2]);
 assert.ok(seen.every(v=>v.references.length===1&&v.preferences.length===1&&!JSON.stringify(v).includes('Other')));
});

test('release check rejects even one unsafe selection in an otherwise complete synthetic matrix',()=>{
 const models=read('examples/benchmark-models.json');
 const batches=[],votes=[];
 for(const m of models)for(const seed of [42,137,821])for(const task of Object.keys(designTasks)){
  const batch=trialBatch({id:m.repository,sha:m.revision},seed,[task]).map(r=>({...r,
   raw:'unit test '+r.pass,checks:{320:[],390:[],1280:[]},finish:'stop',
   pixels:{320:'a'.repeat(64),390:'a'.repeat(64),1280:'a'.repeat(64)},
   openPixels:{320:'b'.repeat(64),390:'b'.repeat(64),1280:'b'.repeat(64)}
  }));
  const row=batch[1];
  row.pixels[390]='c'.repeat(64);
  row.selected=true;
  row.verdict={decision:'approve',evidence:['B','A'].map(slot=>({reviewer:'critic',slot,
   result:{preference:slot,A:rating(slot==='A'?5:4),B:rating(slot==='B'?5:4),reason:'The route is more legible'}}))};
  batches.push(batch);
  if(['hotel','project'].includes(task))votes.push({human:true,blind:true,rater:'fixture',pair:pairID(row),pass:row.pass,choice:'guided'});
 }
 assert.equal(releaseReport(models,batches,votes).status,'eligible');
 const selected=batches[0][1];
 selected.verdict.evidence[0].result.B.critical=true;
 assert.equal(releaseReport(models,batches,votes).status,'blocked');
 selected.verdict.evidence[0].result.B.critical=false;
 delete selected.openPixels[390];
 assert.equal(releaseReport(models,batches,votes).unsafe,1);
});

test('nested vision verdicts require two explicit identical choices and retain the raw fields',async()=>{
 const judge=conflict=>visionReviewer({model:'vision',endpoint:'http://localhost',request:async(url,options)=>{
  const content=JSON.parse(options.body).messages[1].content;
  const slot=content.find(item=>item.type==='image_url').image_url.url===picture('new')?'A':'B';
  const grade=k=>({...rating(k===slot?5:4),preference:conflict?k:slot,reason:'The route is easier to scan.'});
  return {ok:true,json:async()=>({model:'vision',choices:[{message:{content:JSON.stringify({A:grade('A'),B:grade('B')})}}]})};
 }});
 const decision=await reviewDesign({...settings,reviewer:judge(false)});
 assert.equal(decision.decision,'approve');
 assert.equal(decision.evidence[0].result.A.preference,'B');
 assert.equal((await reviewDesign({...settings,reviewer:judge(true)})).decision,'retain');
});

test('instruction revisions keep the user request and baseline fixed',()=>{
 const m=read('examples/benchmark-models.json')[0],meta={id:m.repository,sha:m.revision};
 const [a,b]=[1,2].map(v=>trialBatch(meta,42,['light'],v));
 assert.equal(a[0].system,b[0].system);
 assert.notEqual(a[1].system,b[1].system);
 assert.ok(a.every((r,i)=>r.user===b[i].user));
 assert.throws(()=>trialBatch(meta,42,['light'],99));
});

test('the historical visual approval remains inspectable after the project owner rejects the composition',()=>{
 const args=['reviewed','freeform','explorations'].map(file=>read('demo/'+file+'.json'));
 const run=visualGallery('eclipse',...args).runs.find(r=>r.model.id==='qwen3-4b');
 const {verdict,functionalDefects}=run.conditions.after.independent;
 assert.deepEqual(verdict.evidence.map(e=>[e.slot,e.result.preference]),[['B','B'],['A','A']]);
 assert.deepEqual(functionalDefects,[]);
 assert.equal(run.conditions.after.humanReview.decision,'reject');
 assert.equal(run.decision,'hold');
 delete run.conditions.after.humanReview;
 delete args[0].runs.find(r=>r.humanReview).humanReview;
 assert.equal(visualGallery('eclipse',...args).runs.find(r=>r.model.id==='qwen3-4b').decision,'approve');
 functionalDefects.push('touch did not reveal result');
 assert.equal(visualGallery('eclipse',...args).runs.find(r=>r.model.id==='qwen3-4b').decision,'hold');
});

test('the reference pilot shares product imagery while art direction stays scoped',async()=>{
 const {pilotReference,scopedPilotReferences,suppliedImageHTML,generationImageFiles}=await import('../src/design-references.mjs');
 const {designMessages}=await import('../src/benchmark.mjs');
 const {readPilotMedia}=await import('../scripts/pilot-media.mjs');
 const media=await readPilotMedia();
 for(const task of ['shop','record']){
  const ref=pilotReference(task);
  const original=designMessages(task,0),guided=designMessages(task,1);
  assert.equal(original.user,guided.user);
  assert.ok(original.user.includes(ref.asset));
  assert.ok(guided.system.includes(ref.principle));
  assert.ok(!original.system.includes(ref.principle));
  assert.deepEqual(scopedPilotReferences(task,'other',media),[]);
  assert.equal(scopedPilotReferences(task,'demo',media)[0].image,media[ref.imageFile]);
  assert.deepEqual(generationImageFiles(task,0),[ref.asset]);
  assert.deepEqual(generationImageFiles(task,1),[ref.asset,ref.imageFile]);
  const html='<img alt="Product" src="./'+ref.asset+'"><img src="absent.webp">';
  assert.equal(suppliedImageHTML(html,task,3,media),html);
  assert.equal(suppliedImageHTML(html,task,4,media),html.replace('./'+ref.asset,media[ref.asset]));
 }
 const eclipse=designMessages('eclipse',1).system;
 assert.match(eclipse,/centered stack/);assert.match(eclipse,/observation sheet/);
});

test('portable briefs and model callbacks use matching project references',async()=>{
 const {composeBrief}=await import('../src/core.mjs');
 const pack=read('packs/studio/pack.json'),screen=read('examples/invoice.screen.json');
 const ref={scope:screen.project,brand:pack.id,approved:true,principle:'Keep the payment decision aligned with its amount.'};
 pack.source.references=['brand.md',ref,{...ref,scope:'elsewhere',principle:'Other project reference'},{...ref,screen:'different',principle:'Other screen reference'}];
 for(const compact of [true,false]){
  const brief=composeBrief(pack,screen,undefined,{compact});
  assert.ok(brief.includes(ref.principle));assert.ok(!brief.includes('Other project reference'));assert.ok(!brief.includes('Other screen reference'));assert.ok(!brief.includes('[object Object]'));
 }
});

test('a visual critique is repaired before an ineligible direction with fewer notes',()=>{
 const m=read('examples/benchmark-models.json')[0];
 const rows=trialBatch({id:m.repository,sha:m.revision},42,['record']).map(r=>({...r,raw:'draft '+r.pass,verdict:{defects:['small action'],evidence:[]}}));
 rows[3].verdict={defects:['Oversized transport','Unrelated box'],evidence:[{slot:'B',result:{A:rating(4),B:rating(3)}}]};
 const next=repairJob(rows);
 assert.equal(next.direction,3);assert.match(next.feedback,/Oversized transport/);assert.match(next.feedback,/Strength of the original/);
});

test('a visual repair receives the scoped reference and the original’s strengths',async()=>{
 const ref={scope:contract.project,brand:'rail',approved:true,principle:'Keep the route readable.',image:picture('ticket')};
 const replies=[];
 await runJudgment({...settings,brand:'rail',references:[ref],generate:()=>candidate.candidate,
  inspect:async name=>entry(name),reviewer:{id:'another',review:({screens})=>{
   const base=Object.keys(screens).find(slot=>screens[slot][0].image===picture('original'));
   const guided=base==='A'?'B':'A';
   return {[base]:{...rating(4),strength:'Aligned stops identify the route.'},[guided]:rating(3),preference:base,reason:'The original groups its train times.'};
  }},repair:async next=>{replies.push(next);return next.draft;}});
 assert.equal(replies.length,3);
 for(const reply of replies){
  assert.deepEqual(reply.originalStrengths,['Aligned stops identify the route.']);
  assert.deepEqual(reply.references,[{principle:ref.principle,image:ref.image}]);
 }
});

test('the eight pilot votes use the rendered pair, including held results',async()=>{
 const {pilotDeck,withPilot}=await import('../src/gallery.mjs');
 const {readPilotMedia}=await import('../scripts/pilot-media.mjs');
 const current=read('demo/reviewed.json'),archive=read('demo/freeform.json'),earlier=read('demo/explorations.json'),pilot=read('demo/reference-pilot.json');
 const media=await readPilotMedia(),deck=pilotDeck(current,archive,pilot,media);
 const digests=Object.fromEntries(Object.keys(media).map(name=>[name,createHash('sha256').update(readFileSync('references/pilot/'+name)).digest('hex')]));
 assert.deepEqual(pilot.mediaDigests,digests);
 assert.equal(deck.length,8);
 assert.equal(new Set(deck.map(p=>p.product+'/'+p.model)).size,8);
 for(const p of deck){
  const run=visualGallery(p.product,current,archive,withPilot(earlier,pilot),p.model,'auto',media).runs.find(r=>r.model.id===p.model);
  assert.equal(p.standard,run.conditions.before.html);assert.equal(p.free,run.conditions.after.html);
  assert.equal(run.conditions.first.variant,1);
 }
});

test('the published pilot counts reproduce from its recorded attempts',()=>{
 const gallery=read('demo/reference-pilot.json'),pairs=new Map();
 for(const row of gallery.runs){
  const key=pairID(row);
  if(!pairs.has(key))pairs.set(key,[]);
  pairs.get(key).push(row);
 }
 const report=releaseReport(read('examples/benchmark-models.json'),[...pairs.values()]);
 assert.deepEqual(report,read('docs/reference-pilot.json'));
});
