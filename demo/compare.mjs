import {setupStudies} from './studies.mjs';
import {designTasks,designMessages} from '../src/benchmark.mjs';
import {findingsFor} from '../src/self-review.mjs';
import {freeformTasks,freeformRuns,freeformMessages} from '../src/freeform.mjs';
import {matchedRequest} from '../src/directions.mjs';
import {pairedRuns,renderPair} from '../src/pairs.mjs';
import {designSignals} from '../src/browser.mjs';
import {products,trialRequest,trialSeeds,scopedRequest} from '../src/experiment.mjs';
import {experimentRuns,mountProduct,productHTML} from '../src/product-views.mjs';
import {pilotReference,generationImageFiles,loadPilotMedia,suppliedImageHTML} from '../src/design-references.mjs';
import {visualGallery,comparisonDeck,previewSide,withPilot,pilotDeck} from '../src/gallery.mjs';
import {setupPreference,applyPreferences} from './preferences.mjs';
import {studies,studyDraft,studySelection} from '../src/studies.mjs';
import {renderStudy,recordedStudy} from '../src/study-views.mjs';
import {buildCompositionMessages,renderAtelier,materializeTrials} from '../src/atelier.mjs';
import {presetContext,PROVIDERS,buildBaselineMessages,extractHTML,sanitizeHTML,requestProvider,listProviderModels} from '../src/lab.mjs?v=2026-12-05-2';
import {reviewSignals,designProcess,composeBrief,validatePack,validateContract} from '../src/core.mjs?v=2026-12-05-2';

const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const fmtDate=value=>{if(!value)return'Date not recorded';const date=new Date(value);if(Number.isNaN(date.valueOf()))return'Date not recorded';return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'}).format(date);};
const emptyMemory={schema:'design-harness.memory/1',decisions:[]};
const STORE_KEY='functional-minimalism.lab.connection.v1';
const state={prompt:'',busy:false,connection:null,connector:null,abort:null,results:new Map(),targets:[],liveCards:new Map(),side:'after',viewer:null};
let data=null;
let observationSheetURL;

const prompt=$('#prompt'),grid=$('#models-grid'),runButton=$('#run'),runLabel=$('#run-label'),runStatus=$('#run-status'),liveModel=$('#live-model'),showRecordedButton=$('#show-recorded'),recordedNote=$('#recorded-note');
const connectorNote=$('#connector-note');
const viewer=$('#viewer'),viewerFrame=$('#viewer-frame'),viewerTitle=$('#viewer-title'),viewerMeta=$('#viewer-meta');
const cardUpdaters=new WeakMap();
const LOCAL_NOTE='5 Dec 2026 · MLX · Atelier components';
const RECORDED_NOTE='Recorded 18 November 2026 · OpenCode Go';
const startSide=()=>new URLSearchParams(location.search).get('view')==='before'?'before':'after';
const stateDate=()=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'}).format(new Date());
function setProvenance(text){if(recordedNote)recordedNote.textContent=text;}
function conditionFor(run,side){return side==='reviewed'?run.review:run.conditions[side];}

function readStore(storage){try{const raw=storage.getItem(STORE_KEY);return raw?JSON.parse(raw):null;}catch{return null;}}
function writeStore(connection,remember){try{if(remember){localStorage.setItem(STORE_KEY,JSON.stringify(connection));sessionStorage.removeItem(STORE_KEY);}else{localStorage.removeItem(STORE_KEY);sessionStorage.setItem(STORE_KEY,JSON.stringify(connection));}}catch{}}
function clearStore(){try{localStorage.removeItem(STORE_KEY);sessionStorage.removeItem(STORE_KEY);}catch{}}
function restoreConnection(){let stored;try{stored=readStore(localStorage)??readStore(sessionStorage);}catch{return;}if(stored&&PROVIDERS[stored.provider]&&stored.key&&Array.isArray(stored.models)&&stored.models.length)state.connection=stored;}
function preset(){return data?.presets?.presets[0]??null;}

async function fetchJSON(url){const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw new Error(`${url} returned ${response.status}`);return response.json();}
async function loadRecordings(playground){
 if(freeform){
  const [current,archive,experiments]=await Promise.all([globalThis.__labData?.reviewedArchive??fetchJSON('./reviewed.json'),globalThis.__labData?.freeformArchive??fetchJSON('./freeform.json'),globalThis.__labData?.experimentsV3??fetchJSON('./explorations.json')]);
  if(params.get('series')==='original')return freeformRuns(product,archive,params.get('pass')??'auto');
  if(params.get('series')==='previous-pilot')return {...visualGallery(product,current,archive,experiments,selected,params.get('pass')??'auto'),deck:comparisonDeck(current,archive,experiments)};
  const [pilot,media]=await Promise.all([
   globalThis.__labData?.referencePilot??fetchJSON('./reference-pilot.json'),
   globalThis.__labData?.pilotMedia??loadPilotMedia(async name=>{
    const response=await fetch('../references/pilot/'+name);
    if(!response.ok)throw Error('Reference image unavailable');
    const blob=await response.blob();
    return new Promise((resolve,reject)=>{
     const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob.slice(0,blob.size,'image/webp'));
    });
   })
  ]);
  return {...visualGallery(product,current,archive,withPilot(experiments,pilot),selected,params.get('pass')??'auto',media),
   media,deck:pilotDeck(current,archive,pilot,media)};
 }
 const archive=params.get('series')==='archive'||params.get('view')==='reviewed'||['beam-free','claude-haiku-5-5','longcat-2.5-free','qwen3.8-flash'].includes(selected);
 if(!archive){
  if(!previous){
   const [records,asset,resources]=await Promise.all([globalThis.__labData?.pairs??fetchJSON('./pairs.json'),
    Object.hasOwn(products,product)?photo(product):'',playground]);
   const item=resources?.presets.presets[0];
   const context={asset,prompt:item?.prompt,reference:item?.referenceHTML,fixture:resources?.fixtures[item?.id]};
   if(product==='invoice'&&!item){
    const [preset,fixture,reference]=await Promise.all([fetchJSON('./presets.json'),fetchJSON('./fixtures/invoice.json'),fetch('./fixtures/atelier.html')]);
    Object.assign(context,{prompt:preset.presets[0].prompt,fixture,reference:await reference.text()});
   }
   return pairedRuns(product,records,seed,comparison,context);
  }
  if(Object.hasOwn(products,product)){
   const [records,asset]=await Promise.all([globalThis.__labData?.experiment??fetchJSON('./experiment.json'),photo(product)]);
   return experimentRuns(product,records,seed,composition,asset);
  }
  if(Object.hasOwn(studies,product)){
   return recordedStudy(product,globalThis.__labData?.recordings??await fetchJSON('./studies.json'));
  }
  const [resources,trials]=await Promise.all([playground,globalThis.__labData?.trials??fetchJSON('./trials.json')]);
  if(!resources){
   // The recordings only need the document and its styles, even if the
   // optional generation pack or a different contract failed to load.
   const [fixture,reference]=await Promise.all([fetchJSON('./fixtures/invoice.json'),fetch('./fixtures/atelier.html')]);
   if(!reference.ok)throw Error('Atelier unavailable');
   return materializeTrials(trials,fixture,await reference.text());
  }
  const item=resources.presets.presets[0];
  return materializeTrials(trials,resources.fixtures[item.id],item.referenceHTML);
 }
 if(globalThis.__labData)return globalThis.__labData;
 const index=await fetchJSON('./runs/index.json');
 const settled=await Promise.allSettled(index.runs.map(row=>fetchJSON(`./runs/${row.id}.json`)));
 const runs=settled.filter(result=>result.status==='fulfilled').map(result=>result.value);
 return {index,runs};
}

// The recorded comparison can run even when the optional playground is unavailable.
async function loadPlayground(){
 if(globalThis.__labData)return globalThis.__labData;
 const [presets,pack]=await Promise.all([
  fetchJSON('./presets.json'),fetchJSON('../packs/atelier/pack.json').then(validatePack)
 ]);
 const contracts={},fixtures={};
 await Promise.all(presets.presets.map(async item=>{
  const [contract,fixture]=await Promise.all([fetchJSON(item.contract),item.fixture?fetchJSON(item.fixture):null]);
  if(item.reference){
   const response=await fetch(item.reference,{cache:'no-store'});
   if(!response.ok)throw new Error('Design reference unavailable');
   item.referenceHTML=await response.text();
  }
  contracts[item.id]=validateContract(contract);
  if(fixture)fixtures[item.id]=fixture;
 }));
 return {presets,pack,contracts,fixtures};
}
async function detectConnector(){
 if(location.protocol==='file:')return;
 let config=null;
 try{config=await fetchJSON('./lab-config.json');}catch{}
 const endpoints=[];
 if(config?.endpoint)endpoints.push({kind:'remote',endpoint:String(config.endpoint).replace(/\/$/,'')});
 if(['localhost','127.0.0.1','[::1]'].includes(location.hostname))endpoints.push({kind:'local',endpoint:'/api/lab'});
 for(const candidate of endpoints){
  try{
   const response=await fetch(`${candidate.endpoint}/health`,{cache:'no-store'});
   if(!response.ok)continue;
   const health=await response.json();
   if(!health.ok||!Array.isArray(health.models)||!health.models.length)continue;
   state.connector={...candidate,models:health.models};
   return;
  }catch{}
 }
}
function providerLabel(){return PROVIDERS[state.connection?.provider]?.label??state.connection?.provider??'';}
function renderLiveModelLine(){
 renderRunButton();
 liveModel.replaceChildren();
 if(state.connection){
  const strong=document.createElement('strong');strong.textContent=`${providerLabel()} · ${liveTargetsFor(state.connection).length} models`;
  const change=document.createElement('button');change.type='button';change.className='connect-link';change.textContent='Change';
  change.addEventListener('click',()=>openDialog('connect'));
  liveModel.append('Run with ',strong,' · ',change);
 }else if(state.connector){
  const strong=document.createElement('strong');strong.textContent=`${state.connector.models.length} models`;
  liveModel.append(state.connector.kind==='local'?'Free local connector · ':'Free public connector · ',strong,' · no key');
 }else{
  liveModel.textContent='Your provider may charge for generation.';
 }
}
function renderRunButton(){
 const count=liveTargetsFor(state.connection??(state.connector?{provider:'connector'}:null)).length;
 runLabel.textContent=state.busy?'Generating…':count?`Generate ${count} ${count===1?'design':'designs'}`:state.connection?'Change provider':'Connect a model';
 runButton.disabled=state.busy;
 runButton.setAttribute('aria-busy',String(state.busy));
 runButton.title=runLabel.textContent;
}

const stage=$('#stage'),picker=$('#model'),overview=$('#overview'),review=$('#review'),expand=$('#expand');
const params=new URLSearchParams(location.search);
// Old invoice bookmarks (including the reference) keep their original target.
const freeform=['freeform','previous-pilot'].includes(params.get('series'))||Object.hasOwn(freeformTasks,params.get('product'))||
 !['product','series','model','view','mode','layout','selftest'].some(key=>params.has(key));
const product=freeform?(Object.hasOwn(designTasks,params.get('product'))?params.get('product'):'eclipse'):Object.hasOwn(products,params.get('product'))||Object.hasOwn(studies,params.get('product'))?params.get('product'):params.has('product')?'invoice':(['view','model','series','layout'].some(key=>params.has(key))?'invoice':'shop');
const seed=trialSeeds.find(n=>n===Number(params.get('seed')))??trialSeeds[0];
const previous=params.get('series')==='previous'||['free','scoped','controlled','original'].includes(params.get('mode'))||params.get('view')==='html';
const comparison=params.get('mode')==='prompt'?'prompt':'explore';
const composition=['free','original','controlled'].includes(params.get('mode'))?params.get('mode'):'scoped';
const modeNames={scoped:'Free composition',free:'After subtraction',original:'Guided draft',controlled:'Controlled layout'};
async function photo(id){
 if(id==='timer')return '';
 if(globalThis.__labData?.photos)return globalThis.__labData.photos[id];
 const response=await fetch('./assets/'+(id==='shop'?'alder':'havn')+'.webp');
 if(!response.ok)throw Error('Photo unavailable');
 const blob=await response.blob();
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);
  reader.onerror=reject;
  reader.readAsDataURL(blob.slice(0,blob.size,'image/webp'));
 });
}
function initFreeformInfo(){
 $('#revision').onchange=()=>{
  const url=new URL(location.href);
  url.searchParams.set('pass',$('#revision').value);
  url.searchParams.set('product',product);url.searchParams.set('model',selected);url.searchParams.set('view','after');
  location.assign(url.href);
 };
 setupPreference(()=>{
  const r=activeRun();
  const mode=r.conditions.before.recipe>=4?'reference-pilot-'+r.conditions.after.pass:(r.exploration?'direction-':r.tested?'reviewed-':'freeform-')+(r.conditions.after.variant??r.conditions.after.round??0);
  return {product,model:r.model.id,revision:r.model.revision,mode,untrusted:true,seed:r.conditions.before.seed,standard:r.conditions.before.html,free:r.conditions.after.html};
 },data.deck);
 $('#about-title').textContent='How to compare';
 $('#about p').textContent='Both screens use the same model, task and settings. Each was written from scratch. Scripts and external resources are blocked.';
 $('#about .key').innerHTML='<dt>Before</dt><dd>Task only</dd><dt>After</dt><dd>Task and a written design brief</dd>';
 const evidence=document.createElement('div');
 evidence.className='evidence';
 $('#experiment-links').before(evidence);
 $('[data-open="about"]').addEventListener('click',()=>{
  const run=activeRun();
  $('#about .key + p').textContent=run.model.label+' · Seed '+run.conditions.before.seed+' · '+fmtDate(run.createdAt);
  const guided=run.conditions.after;
  if(guided.recipe>=4){
   $('#about p').textContent='Both screens use the same checkpoint, request, batch seed and sampling settings. The model chose the layout and wrote the HTML. Each revision edits a recorded draft.';
   $('#about .key').innerHTML='<dt>Before</dt><dd>Task and any supplied product image</dd><dt>After</dt><dd>Same inputs with reference guidance and review</dd>';
  }else{
   $('#about p').textContent='Both screens use the same model, task and settings. The original replies are available below.';
   $('#about .key').innerHTML='<dt>Before</dt><dd>Task only</dd><dt>After</dt><dd>Task and a written design brief</dd>';
  }
  evidence.replaceChildren();
  if(run.tested){
   const p=document.createElement('p');
   const verdict=run.conditions.after.independent?.verdict??run.conditions.after.verdict;
   const blocked=run.conditions.after.independent?.functionalDefects;
   p.textContent=run.conditions.after.humanReview?.reason??(blocked?.length?'Interaction check failed. '+blocked.join(' · '):run.decision==='approve'?'Independent visual and functional checks passed.':(verdict?.reason??'This recording has no independent visual approval.')+' The action is simulated.');
   evidence.append(p);
   if(verdict?.evidence?.length){
    const details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent='Visual review';details.append(summary);
    for(const item of verdict.evidence){
     const note=document.createElement('p');
     note.textContent=item.reviewer+' · Guided screen '+item.slot+' · '+item.result.reason;
     details.append(note);
    }
    evidence.append(details);
   }
  }else if(run.conditions.repair){
   const p=document.createElement('p');
   p.textContent='Earlier recording. Checks cover layout and content only.';
   evidence.append(p);
  }
  const reference=run.conditions.after.recipe===4&&pilotReference(product);
  if(reference){
   const details=document.createElement('details'),summary=document.createElement('summary'),img=new Image(),p=document.createElement('p');
   summary.textContent='Reference · '+reference.title;
   img.src=data.media[reference.imageFile];img.alt='Authored composition study: '+reference.title;img.style.maxWidth='100%';
   p.textContent=reference.principle;details.append(summary,img,p);
   if(product==='eclipse'){
    const sheet=document.createElement('a');
    const embedded=globalThis.__labData?.observationSheet;
    observationSheetURL??=embedded?URL.createObjectURL(new Blob([embedded],{type:'text/html'})):'../references/pilot/observation-sheet.html';
    sheet.href=observationSheetURL;sheet.target='_blank';sheet.rel='noopener';sheet.textContent='Try the authored observation sheet';details.append(sheet);
   }
   for(const url of [reference.source,reference.related].filter(Boolean)){
    const a=document.createElement('a');a.href=url;a.textContent='Research on '+new URL(url).hostname;a.target='_blank';a.rel='noopener';details.append(a);
   }
   evidence.append(details);
  }
  const notes=findingsFor(run.conditions[state.side]);
  if(run.conditions.after.pass==='polish'){
   const p=document.createElement('p');
   p.textContent=run.conditions.after.round===5?('This edit includes editorial feedback. '+(run.conditions.after.editorialReason??'')):'Refinement edits this model’s own '+(run.conditions.after.sourceRound?'revision '+run.conditions.after.sourceRound:'first pass')+'.';
   evidence.append(p);
  }
  if(notes?.length){
   const p=document.createElement('p');p.textContent=(state.side==='before'?'Before':'After')+' · '+notes.join(' · ');
   evidence.append(p);
  }
  const versions=[['before','Before'],['after',run.conditions.after.round===5?'Visual edit':run.conditions.after.pass==='polish'?'Refinement':run.conditions.after.round?'Revision '+run.conditions.after.round:'First pass']];
  for(const [key,title] of [['first','First pass'],['repair','Revision 1'],['final','Revision 2'],['third','Revision 3'],['polish','Refinement'],['visual','Visual edit']]){
   if(run.conditions[key]!==run.conditions.after)versions.push([key,title]);
  }
  versions.push(['initial','Original rules'],['generic','Revised rules']);
  if(run.options)versions.splice(1,versions.length,...run.options.map(r=>[r,r.repair?'Revision '+r.repair:'Direction '+r.variant]));
  for(const [pass,title] of versions){
   const row=typeof pass==='string'?run.conditions[pass]:pass;
   if(!row)continue;
   const detail=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');
   summary.textContent=title+' · Prompt and reply'+(row.finish==='stop'?'':' · Token limit');
   const checks=Object.entries(row.checks).map(([width,issues])=>width+' px · '+(issues.join(', ')||'Checks passed')+(row.observations?.[width]?.length?' · Inspect '+row.observations[width].join(', '):'')).join('\n');
   pre.textContent=[checks,row.model+' @ '+row.revision,'Temperature '+row.temperature+' · Token limit '+row.maxTokens+' · Repetition penalty '+(row.repetitionPenalty??1),row.system,row.user,...(row.feedback?[row.previousDraft,row.feedback]:[]),row.raw].join('\n\n');
   detail.append(summary,pre);evidence.append(detail);
  }
  if(params.get('series')!=='original'){
   const link=document.createElement('a');link.href='?series=original&product='+product;
   if(reference)link.href='?series=previous-pilot&product='+product+'&model='+selected;
   link.textContent='Previous recordings';evidence.append(link);
  }
 });
}
function initPairs(){
 const mode=$('#composition'),trial=$('#trial');
 const explore=Object.hasOwn(products,product);
 mode.replaceChildren(new Option('Prompt only','prompt'));
 if(explore)mode.prepend(new Option('Art direction','explore'));
 mode.value=explore?comparison:'prompt';
 mode.closest('label').hidden=!explore;
 trial.value=String(seed);
 function describe(){
  $('#reductions').textContent=mode.value==='explore'?'The harness limits layouts to this product’s shortlist and skips earlier choices.':'Only the design instructions change.';
 }
 $('#settings').addEventListener('click',describe);mode.onchange=describe;
 $('#trial-settings').onsubmit=event=>{
  event.preventDefault();
  const u=new URL(location.href);
  u.search=new URLSearchParams({product,model:selected,view:'after',mode:mode.value,seed:trial.value});
  location.assign(u.href);
 };
 setupPreference(()=>{
  const r=activeRun();
  return {product,model:r.model.id,seed:r.seed,mode:r.mode,standard:r.conditions.before.html,free:r.conditions.after.html};
 });
 const about=$('#about');
 $('#study-title').firstChild.textContent=data.study.brand+' ';
 $('#study iframe').title=data.study.brand+' authored reference';
 $('#experiment-links').hidden=false;
 $('#experiment-links').append($('#reference'));
 $('#about-title').textContent='Model comparison';
 $('#about p').textContent='Both runs use the same model, seed, task and components. The model chooses the layout. The app supplies the content, artwork and controls.';
 $('#about .key').innerHTML='<dt>Before</dt><dd>No harness instructions</dd><dt>After</dt><dd></dd>';
 const detail=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');
 summary.textContent='Prompts and raw replies';detail.className='evidence';detail.append(summary,pre);
 $('#experiment-links').before(detail);
 $('[data-open="about"]').addEventListener('click',()=>{
  const r=activeRun(),{before,after}=r.conditions;
  $('dd:last-child',about).textContent=r.mode==='explore'?'Design rules and a list of unused layouts approved for this product':'Design rules only';
  $('#about .key + p').textContent=r.model.label+' · Seed '+seed+' · MLX · '+fmtDate(r.createdAt)+(r.same?' · Identical result':'');
  detail.open=false;
  pre.textContent=['Before',before.system,before.user,before.raw,'After',after.system,after.user,after.raw].join('\n\n');
 });
 const earlier=document.createElement('a');earlier.href='?series=previous&product='+product;earlier.textContent='Earlier studies';
 $('#series').before(earlier);
}
function initExperiment(){
 const mode=$('#composition'),trial=$('#trial');
 mode.value=composition;trial.value=String(seed);
 function describe(){
  const run=experimentRuns(product,data.records,Number(trial.value),'free',data.asset).runs.find(r=>r.model.id===selected);
  const names={heading:'heading',subtitle:'subtitle',instructions:'instructions',border:'card',emphasis:'extra emphasis'};
  $('#reductions').textContent=mode.value==='scoped'?'The model arranges the essential elements.':
   mode.value==='controlled'?'The model chose one of three layouts.':
   mode.value==='original'?'The guided prompt allows optional elements.':run.edits.length?'Removed '+run.edits.map(e=>names[e.id]).join(', ')+'.':'No edits needed.';
 }
 $('#settings').addEventListener('click',describe);
 mode.onchange=trial.onchange=describe;
 $('#trial-settings').onsubmit=event=>{
  event.preventDefault();
  const u=new URL(location.href);
  u.search=new URLSearchParams({product,model:selected,view:'after',mode:mode.value,seed:trial.value});
  location.assign(u.href);
 };
 setupPreference(()=>{
  const pairs=trialSeeds.flatMap(n=>experimentRuns(product,data.records,n,'scoped',data.asset).runs);
  const different=pairs.filter(r=>r.conditions.before.html!==r.conditions.after.html);
  const choices=different.length?different:pairs;
  const r=choices[Math.floor(Math.random()*choices.length)];
  return {product,model:r.model.id,seed:r.seed,standard:r.conditions.before.html,free:r.conditions.after.html};
 });
}
const compactScreen=matchMedia('(max-width:640px)');
function positionPickers(){
 const mobile=compactScreen.matches&&!live&&data.local;
 const target=mobile?$('.provenance'):$('.compare-bar');
 if(picker.parentElement!==target){
  if(mobile)target.prepend(picker);
  else $('#single').after(picker);
 }
 $('#product-picker').hidden=!(mobile||data.freeform&&!live);
}
function productLinks(){
 const nav=$('#products');
 nav.hidden=live||!data.local||!!data.freeform;
 for(const link of $$('a',nav)){
  const target=new URL(link.href).searchParams.get('product');
  if(target===product)link.setAttribute('aria-current','page');
  const query=new URLSearchParams({product:target,model:selected,view:state.side==='before'?'before':'after'});
  if(data.freeform)query.delete('view');
  else query.set('seed',seed);
  if(data.freeform)query.set('series',['original','previous-pilot'].includes(params.get('series'))?params.get('series'):'freeform');
  else if(data.paired)query.set('mode',comparison);
  else if(data.local){query.set('series','previous');if(Object.hasOwn(products,target))query.set('mode',composition);}
  if(all)query.set('layout','all');
  link.href='?'+query;
 }
 const compact=$('#product-picker');
 if(!compact.options.length){
  for(const link of $$('a',nav))compact.add(new Option(link.textContent,new URL(link.href).searchParams.get('product')));
  compact.onchange=()=>$$('a',nav)[compact.selectedIndex].click();
  compactScreen.addEventListener('change',positionPickers);
 }
 compact.value=product;
 positionPickers();
}
let selected=params.get('model')??(freeform?'qwen3-4b':params.get('series')==='archive'?'qwen3.8-flash':'qwen3-1.7b'),all=params.get('layout')==='all',live=false;
const activeRun=()=>data.runs.find(run=>run.model.id===selected);
function recordingStatus(run,side){
 const row=run.conditions[side];
 if(side==='before'&&run.decision==='hold')return 'Needs review';
 if(row.finish!=='stop')return 'Incomplete';
 if(!run.tested)return 'Earlier recording';
 if(side==='after'&&run.decision==='approve')return 'Reviewed';
 if(side==='before'&&run.decision==='retain')return 'Original retained';
 if(side==='after'&&run.decision==='hold'&&!findingsFor(row).length)return 'Needs review';
 if(side==='after'&&run.comparison==='Checks passed')return 'Visual review pending';
 if(side==='before')return findingsFor(row).length?'Needs review':'Original';
 return run.comparison;
}
function renderStage(){
 productLinks();
 $('.compare-bar').hidden=!live&&!data.runs.length;
 $('.stage-tools').hidden=live||all||!data.runs.length;
 stage.hidden=all||live||!data.runs.length;
 grid.hidden=!stage.hidden;
 picker.hidden=live||all||!data.runs.length;
 $('#single').hidden=!all||live;
 overview.hidden=live||all||!data.runs.length;
 overview.textContent=data.runs.length===4?'All four models':data.runs.length===3?'All three models':'All models';
 grid.classList.toggle('local-grid',!!data.local&&!live);
 $('#settings').hidden=$('#blind').hidden=!data.experiment||stage.hidden;
 if(data.freeform){
  $('#blind').hidden=stage.hidden;
  $('#versions').hidden=$('#revision').hidden=stage.hidden||!activeRun()?.conditions.first;
  const options=[new Option('First pass','first')];
  if(activeRun()?.conditions.repair)options.push(new Option('Revision 1','1'));
  if(activeRun()?.conditions.final)options.push(new Option('Revision 2','2'));
  if(activeRun()?.conditions.third)options.push(new Option('Revision 3','3'));
  if(activeRun()?.conditions.polish)options.push(new Option('Refinement','4'));
  if(activeRun()?.conditions.visual)options.push(new Option('Visual edit','5'));
  if(activeRun()?.options)options.splice(0,options.length,...activeRun().options.map(row=>new Option(row.repair?'Revision '+row.repair:'Direction '+row.variant,'d'+row.variant)));
  $('#revision').replaceChildren(...options);
  $('#revision').value=activeRun()?.options?'d'+activeRun().conditions.after.variant:String(activeRun()?.conditions.after.round??'first');
 }
 $('#settings').textContent=data.paired?'Run '+(trialSeeds.indexOf(seed)+1)+(activeRun()?.same?' · Same':''):modeNames[composition];
 for(const child of stage.children)child.contentDocument?.dispatchEvent(new Event('productvisibility'));
 if(!live){
  let note=RECORDED_NOTE;
  if(data.local)note=state.side==='after'?LOCAL_NOTE:'5 Dec 2026 · MLX · Model HTML';
  if(data.study){
   const incomplete=all?data.runs.some(r=>r.incomplete):activeRun()?.incomplete;
   const source=state.side==='after'?data.study.brand+' components':incomplete?(all?'Includes incomplete draft':'Incomplete draft'):'Model HTML';
   note='7 Dec 2026 · MLX · '+source;
  }
  if(data.experiment)note=data.study.brand+' · Run '+(trialSeeds.indexOf(seed)+1);
  if(data.paired)note=data.study.brand+' · '+(state.side==='before'?'Without harness':activeRun()?.mode==='explore'?'With art direction':'With design rules');
  if(data.freeform){
   const row=activeRun().conditions[state.side]??activeRun().conditions.after;
   note=all?'Recorded designs':'Freeform HTML · '+(row.finish==='stop'?'Static preview':'Token limit');
   if(!all&&activeRun().comparison)note=recordingStatus(activeRun(),state.side);
   stage.querySelector('.unfinished')?.remove();
   if(!all&&row.finish!=='stop'&&!/<body[\s>]/i.test(row.raw)){
    const status=document.createElement('div');status.className='unfinished';
    status.textContent='Generation stopped before the screen was drawn.';stage.append(status);
   }
  }
  setProvenance(note);
 }
 $('[data-all-side="after"]').title=data.freeform?'Model HTML with design guidance':(!live&&data.local)?'Model composition with '+(data.study?.brand??'Atelier')+' components':'Harness output';
 expand.hidden=stage.hidden;
 const run=activeRun();
 review.hidden=stage.hidden||(!run?.review&&!run?.conditions.html);
 review.textContent=run?.composed?'HTML pass':'Reviewed';
 review.setAttribute('aria-pressed',String(state.side==='reviewed'||state.side==='html'));
 const note=$('#review-note');
 note.hidden=stage.hidden||state.side!=='reviewed';
 if(!note.hidden)note.textContent=run.review.notes.join(' ');
 if(stage.hidden||!run)return;
 if(stage.dataset.model!==selected){
  for(const frame of stage.querySelectorAll("iframe"))frame.remove();
  stage.dataset.model=selected;
 }
 let frame=stage.querySelector(`[data-pass="${state.side}"]`);
 if(!frame){
  frame=document.createElement('iframe');
  frame.dataset.pass=state.side;
  frame.title=`${run.model.label} · ${state.side} · fictional design`;
  frame.setAttribute('sandbox',run.interactive?'allow-same-origin':'');
  if(run.interactive)frame.addEventListener('load',()=>mountProduct(frame.contentDocument));
  frame.srcdoc=conditionFor(run,state.side).html;
  stage.append(frame);
  // Commit the hidden start style so the first switch transitions too.
  frame.getBoundingClientRect();
 }
 for(const child of stage.children){
  child.inert=child!==frame;
  if(run.interactive)child.contentDocument?.dispatchEvent(new Event('productvisibility'));
  child.classList.toggle('current',child===frame);
 }
}
function syncURL(){
 if(live)return;
 try{
  const url=new URL(location.href);
  if(data.local)url.searchParams.set('product',product);
  if(data.freeform){
   if(!Object.hasOwn(freeformTasks,product)&&!url.searchParams.has('series'))url.searchParams.set('series','freeform');
   if(activeRun()?.conditions.first&&$('#revision').value!==String(activeRun().recommended))url.searchParams.set('pass',$('#revision').value);
   else url.searchParams.delete('pass');
  }
  url.searchParams.set('model',selected);
  url.searchParams.set('view',state.side);
  if(all)url.searchParams.set('layout','all');else url.searchParams.delete('layout');
  history.replaceState(null,'',url);
 }catch{}
}
function switchButtons(card,side){
 card.dataset.side=side;
 cardUpdaters.get(card)?.(side);
}
function setAllSides(side,{sync=true}={}){
 if(side==='html'&&(all||live||!activeRun()?.conditions.html))side='after';
 if(side==='reviewed'&&(all||live||!activeRun()?.review))side='after';
 state.side=side;
 renderStage();
 for(const card of $$('.model-card'))switchButtons(card,side);
 const selectedSide=side==='reviewed'?'after':side;
 for(const button of $$('[data-all-side]'))button.setAttribute('aria-pressed',String(button.dataset.allSide===selectedSide));
 for(const button of $$('[data-viewer-side]'))button.setAttribute('aria-pressed',String(button.dataset.viewerSide===selectedSide));
 if(viewer.open)renderViewer();
 if(all)scaleCardFrames();
 if(sync)syncURL();
}
function cardShell(label,meta,{openable=false}={}){
 const card=document.createElement('article');card.className='model-card';card.dataset.side='after';
 const head=document.createElement('header');head.className='card-head';
 const identity=document.createElement('div');
 const title=document.createElement('h3');title.className='card-title';title.textContent=label;
 const subtitle=document.createElement('p');subtitle.className='card-meta';subtitle.textContent=meta;
 identity.append(title);if(meta)identity.append(subtitle);
 head.append(identity);
 const view=document.createElement(openable?'button':'div');view.className='card-view';
 if(openable){view.type='button';view.title='Open at full size';view.setAttribute('aria-label',`Open ${label} comparison`);view.setAttribute('aria-haspopup','dialog');}
 card.append(head,view);
 return {card,view};
}
function renderRecordedCards(){
 live=false;
 picker.replaceChildren();
 for(const run of data.runs)picker.add(new Option(run.model.label,run.model.id));
 if(!activeRun())selected=data.runs[0]?.model.id;
 picker.disabled=data.runs.length===1;
 picker.value=selected;
 runStatus.textContent='';
 $('#reload').hidden=data.runs.length===data.index.models.length;
 grid.replaceChildren();
 if(showRecordedButton)showRecordedButton.hidden=true;
 state.liveCards.clear();
 const models=(data?.index.models??[]).slice();
 if(!data.runs.length){
  $('.compare-bar').hidden=$('.stage-tools').hidden=true;
  grid.hidden=false;stage.hidden=true;
  picker.hidden=overview.hidden=review.hidden=expand.hidden=true;
  runStatus.textContent='Recordings unavailable.';return;
 }
 if(data.runs.length!==models.length)runStatus.textContent='Some recordings could not load.';
 if(!models.length){const empty=document.createElement('p');empty.className='rail-empty';empty.textContent='No recorded designs loaded.';grid.append(empty);return;}
 let count=0;
 for(const model of models){
  const run=data.runs.find(item=>item.model.id===model.id);
  if(!run)continue;
  count+=1;
  const meta=run.comparison?recordingStatus(run,'after'):run.composed||run.freeform?'':model.free?'Free':model.via??'Open model';
  const {card,view}=cardShell(model.label,meta,{openable:true});
  if(run.composed||run.freeform){
   const frame=document.createElement('iframe');
   frame.className='card-live';frame.inert=true;frame.tabIndex=-1;
   frame.setAttribute('sandbox','');frame.setAttribute('aria-hidden','true');
   view.append(frame);
   cardUpdaters.set(card,side=>{
    if(run.comparison)$('.card-meta',card).textContent=recordingStatus(run,side);
    if(run.incomplete)$('.card-title',card).textContent=model.label+(side==='before'?' · Incomplete':'');
    if(grid.hidden)return;
    const html=conditionFor(run,side).html;
    if(frame.srcdoc!==html)frame.srcdoc=html;
   });
  }else for(const side of ['before','after']){
   const condition=conditionFor(run,side);
   const image=document.createElement('img');image.className=`card-shot ${side}`;image.src=condition.screenshot;image.alt=side==='before'?`${model.label} first draft`:`${model.label} with the harness`;image.loading='eager';image.fetchPriority='low';
   image.addEventListener('error',()=>{
    const fallback=document.createElement('span');
    fallback.className=`card-shot ${side} preview-failure`;
    fallback.textContent='Preview unavailable. Open the design.';
    image.replaceWith(fallback);
   });
   view.append(image);
  }
  view.addEventListener('click',()=>openViewer({run,model}));

  grid.append(card);
 }
 const view=new URLSearchParams(location.search).get('view');
 const preferred=previewSide(activeRun());
 setAllSides(view?(['reviewed','html'].includes(view)?view:startSide()):preferred,{sync:false});
 if(!count){const empty=document.createElement('p');empty.className='rail-empty';empty.textContent='No recorded designs loaded.';grid.append(empty);}
}
function liveCard(target){
 const {card,view}=cardShell(target.label??target.id,target.free?'Free':providerLabel()||'Connector',{openable:true});
 view.disabled=true;
 view.addEventListener('click',()=>{
  const result=state.results.get(target.id);
  if(!result)return;
  const run={live:true,paired:result.paired,interactive:result.interactive,composed:result.composed,brand:result.brand,createdAt:result.createdAt,conditions:{before:{html:result.beforeHTML},after:{html:result.afterHTML}}};
  openViewer({run,model:{label:target.label??target.id}});
 });
 const status=document.createElement('p');status.className='card-status';status.textContent='Queued';
 view.append(status);
 cardUpdaters.set(card,side=>{
  const result=state.results.get(target.id);
  const frame=$('.card-live',view);
  if(!result||!frame)return;
  const html=side==='after'?result.afterHTML:result.beforeHTML;
  if(frame.srcdoc!==html)frame.srcdoc=html;
  frame.title=`${target.label??target.id} ${side==='after'?'with the harness':'first draft'}`;
  scaleCardFrames();
 });
 switchButtons(card,'after');
 return {card,view,status};
}
function renderLiveCards(targets){
 live=true;
 $('#reload').hidden=true;
 grid.replaceChildren();
 if(showRecordedButton)showRecordedButton.hidden=false;
 state.liveCards.clear();
 for(const target of targets){
  const item=liveCard(target);
  state.liveCards.set(target.id,item);
  grid.append(item.card);
 }
 setAllSides(startSide(),{sync:false});
 setProvenance(`Live · ${state.connector&&!state.connection?`${state.connector.kind==='local'?'local':'public'} connector`:providerLabel()} · ${stateDate()}`);
}
function updateLiveCard(target,result){
 const item=state.liveCards.get(target.id);if(!item)return;
 item.card.classList.add('is-ready');
 item.status.remove();
 const frame=document.createElement('iframe');frame.className='card-live';frame.title=`${target.label??target.id} with the harness`;frame.setAttribute('sandbox','');frame.setAttribute('tabindex','-1');frame.inert=true;frame.setAttribute('aria-hidden','true');
 item.view.disabled=false;
 item.view.append(frame);
 switchButtons(item.card,item.card.dataset.side||'after');
 scaleCardFrames();
}
function markLiveCard(target,statusText){
 const item=state.liveCards.get(target.id);if(!item)return;
 item.status.textContent=statusText;
}
function scaleCardFrames(){
 for(const frame of $$('.card-live')){
  const view=frame.closest('.card-view');if(!view)continue;
  frame.style.transform=`scale(${Math.max(.1,(view.clientWidth-12)/1280)})`;
 }
}
function openViewer({run,model}){
 if(!viewer||!run)return;
 state.viewer={run,model};
 if(!viewer.open)viewer.showModal();
 renderViewer();
}
function renderViewer(){
 if(!state.viewer)return;
 const {run,model}=state.viewer,side=state.side,condition=conditionFor(run,side);
 viewerTitle.textContent=model.label;
 const name=run.paired||run.freeform?(side==='before'?'Without harness':'With harness'):{before:run.incomplete?'Incomplete draft':'First draft',after:run.composed?(run.brand??'Atelier')+' components':'Static preview',reviewed:'Reviewed',html:'HTML pass'}[side];
 viewerMeta.textContent=`${run.live?'Live · ':''}${name} · ${fmtDate(side==='reviewed'?run.review.reviewedAt:run.createdAt)}`;
 const note=$('.viewer-note');
 note.hidden=!!run.live||!!run.composed||!!run.freeform;
 note.textContent=run.live?'':side==='reviewed'?run.review.notes.join(' '):'Recorded model output. No payment occurs.';
 viewerFrame.title=`${model.label} ${name}`;
 if(viewerFrame.srcdoc!==condition.html){
  // Only the renderer's own markup can participate in parent keyboard handling.
  viewerFrame.setAttribute('sandbox',run.interactive||run.paired||run.composed&&side==='after'?'allow-same-origin':'');
  viewerFrame.srcdoc=condition.html;
 }
}

function genericBrief(){
 return designProcess;
}
function briefFor(promptText){
 const item=preset();
 if(item&&promptText.trim()===item.prompt.trim()){
  return composeBrief(data.pack,data.contracts[item.id],emptyMemory,{compact:true});
 }
 return genericBrief();
}
function guidedHTML(request){
 return freeformMessages(request,data.freeform&&request===data.study.prompt?'brief':'after');
}
function requestForPrompt(promptText){
 const item=preset(),fixture=data?.fixtures?.[item?.id];
 if(!item||!fixture||promptText.trim()!==item.prompt.trim())return promptText;
 return `${promptText}\n\nUse this fictional data exactly. Do not invent or change facts:\n\`\`\`json\n${JSON.stringify(fixture,null,2)}\n\`\`\``;
}
async function requestConnector(endpoint,{model,messages,maxTokens=16000,signal}={}){
 const response=await fetch(`${endpoint}/generate`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,messages,maxTokens}),signal});
 const text=await response.text();
 let json=null;try{json=JSON.parse(text);}catch{}
 if(!response.ok)throw new Error(json?.error??text.slice(0,300)??`Free connector returned ${response.status}`);
 if(!json?.text?.trim())throw new Error('The free connector returned an empty response.');
 return {text:json.text,model:json.model??model,finishReason:json.finishReason??null,usage:json.usage??null};
}
function freeModelsFor(connection){
 if(!connection||connection.provider!=='openrouter')return[];
 return (connection.models??[]).filter(model=>model.free);
}
function preferredModels(connection){
 if(connection.provider==='openrouter'){
  const free=freeModelsFor(connection);
  const families=[/deepseek/i,/qwen/i,/gemma/i,/llama/i,/nemotron/i,/glm/i,/ernie/i,/dots/i,/cohere/i,/liquid/i,/mistral/i];
  const picked=[];
  for(const family of families){const model=free.find(candidate=>family.test(candidate.id)&&!picked.includes(candidate));if(model)picked.push(model);if(picked.length>=4)break;}
  for(const model of free){if(picked.length>=4)break;if(!picked.includes(model))picked.push(model);}
  return picked;
 }
 const patterns=connection.provider==='anthropic'?[/haiku/i,/sonnet/i,/opus/i,/fable/i]:[/gpt-5\.4-nano/i,/gpt-5\.4-mini/i,/gpt-5\.3-codex-spark/i,/gpt-6-luna/i,/gpt-5\.3-codex/i];
 const picked=[];
 for(const pattern of patterns){const model=(connection.models??[]).find(candidate=>pattern.test(candidate.id)&&!picked.includes(candidate));if(model)picked.push(model);}
 for(const model of connection.models??[]){if(picked.length>=4)break;if(!picked.includes(model))picked.push(model);}
 return picked;
}
function liveTargetsFor(connection){
 if(!connection)return[];
 if(connection.provider==='connector')return state.connector?.models??[];
 return preferredModels(connection).slice(0,4).map(model=>({id:model.id,label:model.label,free:!!model.free,visionInput:!!model.visionInput}));
}
function setBusy(busy){state.busy=busy;$('[data-open="playground"]').disabled=busy;$('#cancel').hidden=!busy;showRecordedButton.disabled=busy;renderRunButton();}
// Inspect untrusted markup in an inert template. Never mount it in the host
// or grant a generated document same-origin access for review.
function previewDefects(html,prompt){
 const template=document.createElement('template');
 template.innerHTML=html;
 const root=template.content;
 const visible=el=>!el.closest('[hidden],script,style,template,noscript');
 const signals=designSignals(root,visible,false);
 const navigation=/\b(nav(?:igation|bar)?|menu|sidebar|tabs?|site|website)\b/i.test(prompt)?signals.navigation:0;
 const defects=reviewSignals(signals,{navigation});
 if(!root.querySelector('main,article,section,div,form,h1,button,canvas,svg'))defects.push({code:'empty-preview'});
 return defects;
}
async function runComparison(){
 if(state.busy)return;
 const connection=state.connection??(state.connector?{provider:'connector'}:null);
 if(!connection||!liveTargetsFor(connection).length){openDialog('connect');return;}
 const promptText=prompt.value.trim();
 if(!promptText){$('#prompt-error').textContent='Write a prompt first.';prompt.focus();return;}
 state.prompt=promptText;
 const targets=liveTargetsFor(connection);
 closeDialog($('#playground'));$('#prompt-error').textContent='';
 state.results=new Map();state.targets=targets;
 renderLiveCards(targets);
 setBusy(true);
 runStatus.textContent=`Generating ${targets.length} designs. Comparing runs with and without design guidance.`;
 const controller=new AbortController();state.abort=controller;
 try{
  let completed=0;
  const results=await mapLimit(targets,2,async target=>{
   try{
    if(controller.signal.aborted)throw new Error('Cancelled');
    markLiveCard(target,'Drafting');
    const local=new AbortController();
    const forward=()=>local.abort();
    controller.signal.addEventListener('abort',forward);
    const timer=setTimeout(()=>local.abort(),300000);
    const connector=connection.provider==='connector';
    const maxTokens=connector?24000:connection.provider==='openrouter'?32000:16000;
    const reasoningEffort=connection.provider==='openrouter'?'low':null;
    const request=requestForPrompt(promptText);
    const call=messages=>connector
      ?requestConnector(state.connector.endpoint,{model:target.id,messages,maxTokens,signal:local.signal})
      :requestProvider(connection.provider,{key:connection.key,model:target.id,messages,maxTokens,temperature:0.3,reasoningEffort,signal:local.signal});
    try{
     const exact=!data.freeform&&data.study&&promptText===data.study.prompt;
     const paired=exact&&data.paired;
     const experiment=exact&&data.experiment&&!paired;
     const matched=side=>{const {system,user}=matchedRequest(product,seed,side,data.context.prompt);return {system,user};};
     const pairedHTML=text=>{
      try{return renderPair(product,text.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''),data.context);}
      catch{throw new Error('Invalid layout response');}
     };
     const messages=mode=>{const {system,user}=mode==='scoped'?scopedRequest(product):trialRequest(product,mode);return {system,user};};
     function draw(mode,raw){
      try{return productHTML(product,mode,raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''),data.asset);}
      catch{throw new Error('Invalid layout response');}
     }
     const nativeTask=data.freeform&&promptText===data.study.prompt;
     const nativeMessages=variant=>{
      let messages=designMessages(product,variant);
      if(variant)messages=applyPreferences(messages,product);
      if(!connector&&target.visionInput&&data.media){
       messages.images=generationImageFiles(product,variant).map(name=>({label:name.endsWith('-study.webp')?'Composition reference':'Supplied product image',url:data.media[name]}));
      }
      return messages;
     };
     const baseline=await call(nativeTask?nativeMessages(0):paired?matched('before'):experiment?messages('standard'):exact?studyDraft(data.study):buildBaselineMessages(request));
     const nativeHTML=text=>suppliedImageHTML(sanitizeHTML(extractHTML(text)),product,nativeTask?4:0,data.media);
     const beforeHTML=paired?pairedHTML(baseline.text):experiment?draw('standard',baseline.text):nativeHTML(baseline.text);
     markLiveCard(target,'Harness');
     const context=presetContext(promptText,preset(),data.gallery);
     const composed=!!(exact||!data.paired&&!data.freeform&&context.preset?.referenceHTML);
     const harness=await call(nativeTask?nativeMessages(activeRun()?.conditions.after.direction??([1,2,3].includes(activeRun()?.conditions.after.variant)?activeRun().conditions.after.variant:1)):paired?matched('after'):experiment?messages('scoped'):exact?studySelection(data.study,baseline.text):composed?buildCompositionMessages(promptText,baseline.text):guidedHTML(request));
     let afterHTML;
     try{
      afterHTML=paired?pairedHTML(harness.text):experiment?draw('scoped',harness.text):exact?renderStudy(product,harness.text):composed?renderAtelier(harness.text,data.fixtures[context.preset.id],context.preset.referenceHTML):nativeHTML(harness.text);
     }catch{throw new Error('Invalid layout response');}
     if(!composed){
      const defects=previewDefects(afterHTML,promptText);
      if(defects.length)throw new Error('Review: '+defects[0].code);
     }
     const result={target,paired:!!paired,interactive:!!experiment||!!paired&&Object.hasOwn(products,product),beforeHTML,afterHTML,composed,brand:exact?data.study.brand:undefined,createdAt:new Date().toISOString()};
     state.results.set(target.id,result);
     updateLiveCard(target,result);
     completed+=1;
     runStatus.textContent=`${completed} of ${targets.length} previews ready.`;
     return result;
    }finally{clearTimeout(timer);controller.signal.removeEventListener('abort',forward);}
   }catch(error){
    markLiveCard(target,error.message.startsWith('Review: ')?'Needs revision · '+error.message.slice(8).replaceAll('-',' '):error.message==='Invalid layout response'?'Invalid layout. Try again.':controller.signal.aborted?'Cancelled':error.name==='AbortError'?'Timed out. Try again.':'Failed. Check the connection and retry.');
    throw error;
   }
  });
  const successes=results.filter(result=>result.status==='fulfilled').length;
  runStatus.textContent=controller.signal.aborted?`Cancelled. ${successes} of ${targets.length} designs finished.`:`${successes} of ${targets.length} previews ready. `;
 }finally{
  state.abort=null;setBusy(false);
 }
}
async function mapLimit(items,limit,worker){
 const results=new Array(items.length);let index=0;
 async function run(){while(index<items.length){const current=index++;try{results[current]={status:'fulfilled',value:await worker(items[current])};}catch(error){results[current]={status:'rejected',reason:error};}}}
 await Promise.all(Array.from({length:Math.min(limit,items.length)},run));
 return results;
}

function openDialog(id){const dialog=document.getElementById(id);if(!dialog||dialog.open)return;if(id==='connect')prepareConnect();dialog.showModal();}
function closeDialog(dialog){if(dialog?.open)dialog.close();}
function syncProviderFields(){
 const provider=PROVIDERS[$('#provider').value]??PROVIDERS.openrouter;
 $('#key-link').href=provider.keyURL;$('#key-link').textContent=provider.label;
 $('#provider-docs').href=provider.docs;
 $('#api-key').placeholder=`Paste an ${provider.label} key`;

 $('#connect-help').firstChild.textContent='Create a key at ';
}
function prepareConnect(){
 syncProviderFields();
 $('#api-key').value='';
 $('#connect-status').textContent=state.connection?'Connected to '+providerLabel():'';
 connectorNote.hidden=!state.connector;
 if(state.connector)connectorNote.textContent=`Free ${state.connector.kind==='local'?'local':'public'} connector active: ${state.connector.models.map(model=>model.label).join(', ')}. No key is needed.`;
 $('#disconnect-button').hidden=!state.connection;
}
async function connectProvider(){
 const providerId=$('#provider').value,key=$('#api-key').value.trim(),status=$('#connect-status');
 if(!key){status.textContent='Paste an API key first.';$('#api-key').focus();return;}
 const button=$('#connect-button');button.disabled=true;status.textContent='Checking the key and loading models…';
 try{
  let models=await listProviderModels(providerId,{key});
  if(providerId==='openai')models=models.filter(model=>!/(embedding|moderation|tts|whisper|transcribe|image|dall-e|audio|realtime|search|computer-use|codex-mini)/i.test(model.id));
  if(!models.length)throw new Error('This key has no chat models available.');
  if(providerId==='openrouter'&&!models.some(model=>model.free))throw new Error('No free models available. Choose another provider.');
  state.connection={provider:providerId,key,models};
  writeStore(state.connection,$('#remember').checked);
  status.textContent='Connected. Close this panel and generate.';
  $('#api-key').value='';$('#disconnect-button').hidden=false;
  renderLiveModelLine();closeDialog($('#connect'));
 }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
}
function disconnectProvider(){state.connection=null;clearStore();$('#connect-status').textContent='Disconnected. The key was removed from this browser.';$('#disconnect-button').hidden=true;renderLiveModelLine();}

async function runSelfTest(){
 const results=[];const check=(name,pass,detail='')=>results.push({name,pass,detail});
 const cards=$$('.model-card');
 check('freeform previews reject redundant directions',previewDefects('<main><p>Tap the Start button.</p><button>Start</button></main>','Timer').some(d=>d.code==='obvious-instruction'));
 check('freeform previews preserve consequential wording',!previewDefects('<main><p>Press Start to erase all drafts.</p><button>Start</button></main>','Timer').length);
 check('generic prompts exclude invoice styling',!genericBrief('Set a timer').includes('atelier')&&!Object.keys(presetContext('Set a timer',preset(),data.gallery)).length);
 const invoiceBrief=briefFor(preset().prompt);
 check('preview brief stops at review',invoiceBrief.includes('No payment is made or scheduled.')&&!invoiceBrief.includes('After explicit confirmation'));
 check('playground has a keyless workshop link',!!$('#playground .workshop-link')?.href);
 if(data.local&&matchMedia('(max-width:640px)').matches){
  const menu=$('#product-picker');
  check('phone product menu has all choices',!menu.hidden&&menu.options.length===(data.freeform?(data.available?.length??3):7)&&menu.value===product);
 }
 check('recorded cards',cards.length===data.index.models.length,`${cards.length} cards`);
 check('each card has before and after',cards.every(card=>data.local?!!card.querySelector('.card-live'):card.querySelectorAll('img.card-shot').length===2));
 check('prompt prefilled',prompt.value===(data.study?.prompt??preset().prompt));
 const before=document.querySelector('[data-all-side="before"]'),after=document.querySelector('[data-all-side="after"]');
 if(before&&after){
  before.click();
  check('before switch reaches every card',cards.every(card=>card.dataset.side==='before')&&before.getAttribute('aria-pressed')==='true');
  after.click();
  check('after switch reaches every card',cards.every(card=>card.dataset.side==='after')&&after.getAttribute('aria-pressed')==='true');
 }
 check('recorded provenance is visible',data.freeform?!!recordedNote.textContent:data.experiment?recordedNote.textContent.includes(data.study.brand):data.study?recordedNote.textContent.includes(data.study.brand+' components'):recordedNote.textContent===(data.local?LOCAL_NOTE:RECORDED_NOTE));
 check('default stage shows the correct result',stage.querySelector('.current')?.srcdoc===activeRun().conditions.after.html);
 if(data.study){
  check('product selected',$('#products [aria-current]')?.textContent===data.study.label);
  check('no extra HTML pass',review.hidden);
 }else{
 review.click();
 check('only the appropriate comparison is selected',after.getAttribute('aria-pressed')===String(!data.local)&&review.getAttribute('aria-pressed')==='true');
 check('revision stays separate',stage.querySelector('.current')?.srcdoc===conditionFor(activeRun(),data.local?'html':'reviewed').html&&$('#review-note').hidden===!!data.local);
 review.click();
 }
 if(data.experiment)check('comparison settings',!$('#settings').hidden&&!$('#blind').hidden);
 if(data.freeform){
  if(activeRun().comparison)check('the model status stays visible',recordedNote.getClientRects().length>0&&recordedNote.textContent===recordingStatus(activeRun(),state.side));
  check('component archive is outside the main controls',$('#about').contains($('#collection')));
  check('one picker contains every recording',picker.options.length===data.runs.length);
  check('independent document stays isolated',stage.querySelector('.current').getAttribute('sandbox')==='');
  $('[data-open="about"]').click();
  check('original replies available',$('#about .evidence').textContent.includes(activeRun().conditions.after.raw));
  $('#about').close();
 }else{
 $('#reference').click();
 check('reference is separate from the comparison',$('#study').open&&$('#study iframe').srcdoc===(data.referenceHTML??preset().referenceHTML)&&stage.querySelector('.current').srcdoc===activeRun().conditions.after.html);
 $('#study [data-close]').click();
 }
 check('no shell overflow',document.documentElement.scrollWidth<=innerWidth);
 overview.click();
 check('all models visible',!grid.hidden&&stage.hidden);
 const previews=$$('.card-shot',grid);
 await Promise.all(previews.map(img=>img.complete?undefined:new Promise(resolve=>{
  img.addEventListener('load',resolve,{once:true});
  img.addEventListener('error',resolve,{once:true});
 })));
 check('model previews loaded',data.local?cards.every(card=>$('.card-live',card).srcdoc.length>0):previews.length===8&&previews.every(img=>img.naturalWidth>0));
 if(data.freeform&&activeRun().comparison)check('each preview identifies its condition',cards.every((card,i)=>$('.card-meta',card).textContent===recordingStatus(data.runs[i],'after')));
 check('only the selected preview is visible',data.local?cards.every(card=>card.dataset.side==='after'):cards.every(card=>getComputedStyle($('.card-shot.after',card)).visibility==='visible'&&getComputedStyle($('.card-shot.before',card)).visibility==='hidden'));
 const openButton=cards[0]?.querySelector('button.card-view');
 if(openButton){
  openButton.click();
  check('recorded run opens at full size',viewer.open&&viewerTitle.textContent===data.runs[0].model.label);
  check('viewer renders the recorded run',viewerFrame.srcdoc===data.runs[0].conditions.after.html);
  const viewBefore=document.querySelector('[data-viewer-side="before"]'),viewAfter=document.querySelector('[data-viewer-side="after"]');
  if(viewBefore&&viewAfter){
   viewBefore.click();
   check('viewer switch stays in sync',/First draft|Without harness/.test(viewerMeta.textContent)&&cards.every(card=>card.dataset.side==='before'));
   viewAfter.click();
  }
  viewer.querySelector('[data-close]').click();
  check('viewer closes',!viewer.open);
 }
 // Exercise generated previews locally without connecting to a provider.
 const target={id:'fixture',label:'Sample'};
 renderLiveCards([target]);
 const {view}=state.liveCards.get(target.id);
 check('pending designs cannot open',view.disabled);
 const result={beforeHTML:'<p>Draft</p>',afterHTML:'<p>Result</p>',createdAt:new Date().toISOString()};
 state.results.set(target.id,result);
 updateLiveCard(target,result);
 view.click();
 check('generated designs open at full size',viewer.open&&viewerFrame.srcdoc===result.afterHTML&&viewerMeta.textContent.startsWith('Live')&&$('.viewer-note').hidden);
 $('[data-viewer-side="before"]').click();
 check('live comparison follows the viewer',viewerFrame.srcdoc===result.beforeHTML&&$('.card-live').srcdoc===result.beforeHTML);
 check('both views remain sandboxed',[viewerFrame,$('.card-live')].every(frame=>frame.getAttribute('sandbox')===''));
 viewer.close();
 showRecordedButton.click();
 const passed=results.filter(result=>result.pass).length,failed=results.length-passed;
 const output=document.createElement('script');output.id='lab-test-results';output.type='application/json';output.textContent=JSON.stringify({width:innerWidth,passed,failed,results});document.body.append(output);
 if(failed)document.documentElement.dataset.labTest='fail';
}

function wire(){
 $('#reload').addEventListener('click',()=>location.reload());
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)for(const frame of stage.children)for(const motion of frame.getAnimations())motion.finish();
 });
 prompt.addEventListener('input',()=>{state.prompt=prompt.value;});
 $('#prompt-form').addEventListener('submit',event=>{event.preventDefault();runComparison();});
 for(const button of $$('[data-open]'))button.addEventListener('click',()=>openDialog(button.dataset.open));
 for(const button of $$('[data-close]'))button.addEventListener('click',()=>closeDialog(button.closest('dialog')));
 for(const button of $$('[data-all-side]'))button.addEventListener('click',()=>setAllSides(button.dataset.allSide));
 for(const button of $$('[data-viewer-side]'))button.addEventListener('click',()=>setAllSides(button.dataset.viewerSide));
 for(const dialog of $$('dialog'))dialog.addEventListener('click',event=>{if(event.target===dialog)closeDialog(dialog);});
 viewerFrame.addEventListener('load',()=>{
  if(!viewer.open||!viewerFrame.sandbox.contains('allow-same-origin'))return;
  if(state.viewer?.run.interactive)mountProduct(viewerFrame.contentDocument);
  viewerFrame.contentDocument?.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.preventDefault();viewer.close();}
  });
 });
 viewer.addEventListener('close',()=>{if(!viewer.open){state.viewer=null;viewerFrame.setAttribute('sandbox','');viewerFrame.removeAttribute('srcdoc');}});
 $('#provider').addEventListener('change',syncProviderFields);
 $('#connect-button').addEventListener('click',connectProvider);
 $('#disconnect-button').addEventListener('click',disconnectProvider);
 showRecordedButton.addEventListener('click',()=>{state.results=new Map();renderRecordedCards();});
 window.addEventListener('resize',()=>{scaleCardFrames();});
 picker.addEventListener('change',()=>{selected=picker.value;all=false;
  const decision=activeRun()?.decision;
  setAllSides(decision?previewSide(activeRun()):state.side);});
 overview.addEventListener('click',()=>{all=true;setAllSides(state.side);$('#single').focus();});
 $('#single').addEventListener('click',()=>{all=false;setAllSides(state.side);picker.focus();});
 review.addEventListener('click',()=>setAllSides(['reviewed','html'].includes(state.side)?'after':data.local?'html':'reviewed'));
 expand.addEventListener('click',()=>openViewer({run:activeRun(),model:activeRun().model}));
 $('#cancel').addEventListener('click',()=>state.abort?.abort());
 const command=()=>`node bin/functional-minimalism.mjs setup ../my-app --template ${$('#template').value} --client ${$('#client').value}\nnode bin/functional-minimalism.mjs doctor --project ../my-app`;
 const updateCommand=()=>{$('#command').textContent=command();$('#copy-status').textContent='';};
 for(const select of $$('.setup-fields select'))select.addEventListener('change',updateCommand);
 $('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(command());$('#copy-status').textContent='Copied. Run inside the extracted source folder.';}catch{const range=document.createRange();range.selectNodeContents($('#command'));const selection=getSelection();selection.removeAllRanges();selection.addRange(range);$('#copy-status').textContent='Commands selected. Use your browser’s Copy command.';}});
 updateCommand();
}

async function boot(){
 restoreConnection();
 wire();
 const playground=loadPlayground().catch(()=>null);
 try{data=await loadRecordings(playground);}catch{
  runStatus.textContent='Could not load the designs.';
  $('#reload').hidden=false;
  return;
 }
 stage.classList.toggle('model-document',!!data.freeform);
 setupStudies(product);
 const switcher=$('#collection');
 switcher.href=data.freeform?'?product=shop':'?series=freeform';
 switcher.textContent=data.freeform?'Earlier component studies':'Back to model comparisons';
 if(data.freeform){
  const nav=$('#products');
  nav.replaceChildren(...(data.available??Object.keys(freeformTasks)).map(id=>{
   const task=designTasks[id];
   const link=document.createElement('a');link.href='?product='+id;link.textContent=task.label;return link;
  }));
 }
 renderRecordedCards();
 if(data.local&&!data.study){
  $('#about-title').textContent='Three local models';
  $('#about p').textContent='Each model drafted the same fictional invoice. We tested two ways to revise it. No money moves.';
  $('#about .key').innerHTML='<dt>Before</dt><dd>First draft</dd><dt>HTML pass</dt><dd>The model rewrites the page freely.</dd><dt>After</dt><dd>The model selects a layout. Atelier renders the components and invoice data.</dd><dt>Reference</dt><dd>The authored design study</dd>';
  $('#about .key + p').textContent='One 4-bit MLX run per model on 5 December 2026. Generated HTML is sandboxed.';
 }
 if(data.freeform){initFreeformInfo();}else if(data.paired){initPairs();}else if(data.experiment){
  initExperiment();
  $('#study-title').firstChild.textContent=data.study.brand+' ';
  $('#study iframe').title=data.study.brand+' authored reference';
  $('#experiment-links').hidden=false;
  $('#experiment-links').append($('#reference'));
  $('#about-title').textContent=data.study.brand+' · '+data.study.label;
  $('#about p').textContent='Each model arranged the same components. The design system supplies the image, type, facts and interactions.';
  $('#about .key').innerHTML='<dt>Before</dt><dd>Standard prompt</dd><dt>Free composition</dt><dd>The model arranges only the essentials.</dd><dt>Guided draft</dt><dd>A separate run allows optional elements.</dd><dt>After subtraction</dt><dd>The guided draft with redundant elements removed.</dd><dt>Controlled layout</dt><dd>The model selects a preset.</dd>';
  $('#about .key + p').textContent='Run '+(trialSeeds.indexOf(seed)+1)+' of 3 · MLX · 7 December 2026. Votes stay on this device. The reference is an authored example.';
 }else if(data.study){
  $('#about-title').textContent=data.study.brand+' · '+data.study.label;
  $('#about p').textContent='Three local models tried the same task in '+data.study.brand+'. Each draft and layout choice is recorded.';
  $('#about .key').innerHTML='<dt>Before</dt><dd>The model’s HTML draft</dd><dt>After</dt><dd>The model chooses a layout. The design system supplies the artwork, controls and content.</dd><dt>Reference</dt><dd>A layout chosen by the author</dd>';
  const retried=data.runs.filter(run=>run.retry).map(run=>run.model.label);
  const constrained=data.runs.filter(run=>run.constrained).map(run=>run.model.label);
  $('#about .key + p').textContent=[
   '7 Dec 2026. Simulated interactions.',
   data.runs.some(r=>r.incomplete)?'Llama’s draft reached the output limit.':'',
   retried.length?retried.join(', ')+ ' needed draft retries.':'',
   constrained.length?constrained.join(', ')+' used constrained layout selection.':''
  ].filter(Boolean).join(' ');
  $('#study-title').firstChild.textContent=data.study.brand+' ';
  $('#study iframe').title=data.study.brand+' reference';
 }
 if(!data.paired&&!data.freeform){
  $('#about-title').textContent='Earlier study';
  $('#about p').prepend('These drafts and revisions use different instructions or formats. ');
  $('[data-all-side="before"]').textContent='Draft';
  $('[data-all-side="after"]').textContent='Revision';
 }
 const switchSeries=$('#series');
 switchSeries.textContent=data.local?'November archive':'Latest runs';
 switchSeries.href=data.local?'?series=archive':'?product=journal';
 const resources=await playground;
 if(!resources){
  // The workshop remains usable without generation, a provider or a key.
  $('#playground .prompt-row').hidden=true;
  liveModel.textContent='Prompt generation unavailable.';
  $('#try-title').textContent='Interactive examples';
  $('[data-open="playground"]').disabled=false;
  return;
 }
 const {presets,contracts,fixtures,pack,gallery}=resources;
 Object.assign(data,{presets,contracts,fixtures,pack,gallery});
 $('[data-open="playground"]').disabled=false;
 const item=preset();
 const reference=$('#reference'),study=$('#study');
 const referenceHTML=data.freeform?null:data.referenceHTML??item?.referenceHTML;
 if(referenceHTML){
  reference.hidden=false;
  // Only this local study permits same-origin reads. Model frames stay opaque.
  $('iframe',study).addEventListener('load',event=>{
   if(!study.open)return;
   if(data.experiment)mountProduct(event.target.contentDocument);
   event.target.contentDocument?.addEventListener('keydown',key=>{
    if(key.key==='Escape'){key.preventDefault();study.close();}
   });
  });
  reference.addEventListener('click',()=>{
   $('iframe',study).srcdoc=referenceHTML;
   openDialog('study');
  });
  study.addEventListener('close',()=>{
   $('iframe',study).removeAttribute('srcdoc');
   if(new URLSearchParams(location.search).get('view')==='reference')syncURL();
   if(!reference.closest('[hidden]')&&(!data.experiment||$('#about').open))reference.focus({preventScroll:true});
  });
  if(params.get('view')==='reference')reference.click();
 }
 state.prompt=data.study?.prompt??item?.prompt??data.runs[0]?.prompt??'';
 prompt.value=state.prompt;
 renderLiveModelLine();
 detectConnector().then(renderLiveModelLine);
 if(new URLSearchParams(location.search).has('selftest')||window.frameElement?.hasAttribute('data-selftest'))await runSelfTest();
}
window.__lab={state,get data(){return data;},runComparison};
try{await boot();}catch(error){runStatus.textContent='Could not open the comparison.';$('#reload').hidden=false;runButton.disabled=true;console.error(error);}
