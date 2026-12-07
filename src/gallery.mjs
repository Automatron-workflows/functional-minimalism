import {designTasks} from './benchmark.mjs';
import {freeformTasks} from './freeform.mjs';
import {comparisonGallery,findingsFor,compareOriginal} from './self-review.mjs';
import {sanitizeHTML} from './lab.mjs';
import {calibrationPairs} from './preferences.mjs';

// A held pair has no deliverable. Preview the complete side if only one is usable.
export function previewSide(run){
 if(!run?.decision||run.decision==='approve')return 'after';
 if(run.decision==='retain')return 'before';
 const {before,after}=run.conditions;
 const clean=row=>row.finish==='stop'&&!findingsFor(row).length;
 return run.tested&&clean(after)&&!clean(before)?'after':'before';
}

export function visualGallery(task,current,archive,experiments,modelId,pass='auto'){
 const base=Object.hasOwn(freeformTasks,task)?comparisonGallery(task,current,archive,modelId,pass):
  {runs:[],study:designTasks[task],local:true,freeform:true};
 // Legacy technical checks alone never establish visual approval.
 for(const run of base.runs){
  const guided=run.conditions.after;
  const verdict=guided.independent?.verdict;
  run.decision=run.tested&&verdict?.decision==='approve'&&verdict.evidence.length===2&&guided.independent.functionalDefects?.length===0&&!findingsFor(guided).length?'approve':'hold';
 }
 const runs=[...base.runs];
 for(const model of experiments.models){
  const replies=experiments.runs.filter(r=>r.task===task&&r.model===model.repository).sort((a,b)=>a.variant-b.variant);
  if(!replies.length)continue;
  if(replies.length<4||replies.length>7||replies.some((row,i)=>row.variant!==i||row.revision!==model.revision||
   ['seed','temperature','user','maxTokens','repetitionPenalty'].some(k=>row[k]!==replies[0][k])))throw Error('Unmatched exploration');
  const [before,...options]=replies.map(row=>({...row,html:sanitizeHTML(row.raw),issues:findingsFor(row)}));
  const approved=options.find(row=>row.selected&&row.verdict?.decision==='approve'&&!row.issues.length);
  const diagnostic=[...options].sort((a,b)=>(b.finish==='stop')-(a.finish==='stop')||a.issues.length-b.issues.length)[0];
  const best=approved??diagnostic;
  const after=(modelId===model.id&&options.find(row=>'d'+row.variant===pass))||best;
  const item={model,freeform:true,tested:true,exploration:true,createdAt:experiments.createdAt,
   conditions:{before,after,first:options[0]},options,recommended:'d'+best.variant,
   decision:approved===after?'approve':!approved&&before.approved===true&&!before.issues.length?'retain':'hold',comparison:compareOriginal(before,after)};
  const index=runs.findIndex(run=>run.model.repository===model.repository);
  if(index<0)runs.push(item);else runs[index]=item;
 }
 const available=Object.keys(designTasks).filter(id=>Object.hasOwn(freeformTasks,id)||experiments.runs.some(r=>r.task===id));
 return {...base,available,index:{models:runs.map(r=>r.model)},runs};
}

export function comparisonDeck(current,archive,experiments){
 return calibrationPairs(['record','eclipse','rail'].map(task=>visualGallery(task,current,archive,experiments)));
}
