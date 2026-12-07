import {buildBaselineMessages,sanitizeHTML} from './lab.mjs';
import {freeformRepair,freeformBrief,freeformGuidance,reductionRule,designProcess,visualJudgment} from './core.mjs';

export const freeformTasks={
 record:{label:'Record',prompt:'Design a music player for the single “Phase Shift” by Noma. It is paused at 1:24 of 4:08. Include original geometric cover art inspired by Japanese electronic records, in vermilion, cream and black. Let me resume the track.'},
 eclipse:{label:'Eclipse',prompt:'Design a night-sky app screen for the total solar eclipse in Reykjavík on 12 August 2026 at 17:48 local time. Illustrate totality against a midnight sky with a luminous corona. Let me set a reminder.'},
 rail:{label:'Rail',prompt:'Design a mobile and desktop train ticket for a trip from Zürich to Milan on 18 May. Departure 08:33, arrival 11:50, coach 4, seat 26. The railway uses Swiss typography, signal red and ivory. Let me open the ticket code for inspection.'}
};

export const freeformContracts={
 record:{facts:['Phase Shift','Noma','1:24','4:08'],action:'Resume',
  character:'Make a bold large original abstract record sleeve in CSS geometry. Vermilion #ed3b19, ink #161512 and warm paper #fff5dc. Make the art the hero.'},
 eclipse:{facts:['Total solar eclipse','Reykjavík','12 August 2026','17:48'],action:'Set reminder',
  character:'Draw totality with CSS. A perfect dark circular moon, thin incandescent rim and soft pale radial glow fading into deep midnight #080b14. Quiet cinematic typography.'},
 rail:{facts:['Zürich','Milan','18 May','08:33','11:50','Coach 4','Seat 26'],action:'Open code',
  character:'Swiss international typography. Make the route and times unmistakable. Use black type, ivory #f6f4eb and signal red #db2014. Express the railway through rhythm and type.'}
};

export function freeformMessages(prompt,pass,findings){
 const base=buildBaselineMessages(prompt);
 if(pass==='before')return base;
 if(pass==='brief'||pass==='repair'){
  const task=Object.keys(freeformTasks).find(id=>freeformTasks[id].prompt===prompt);
  const brief=freeformBrief(freeformContracts[task],{archived:true});
  return {...base,system:base.system+'\n'+(pass==='repair'?freeformRepair(brief,findings):brief)};
 }
 if(pass==='after')return {...base,system:base.system+'\n'+freeformGuidance};
 if(pass==='initial')return {...base,system:[base.system,reductionRule,designProcess,visualJudgment].join('\n')};
 throw Error('Unknown trial pass');
}

export function freeformRuns(task,records,pass='auto',width=1280){
 if(!Object.hasOwn(freeformTasks,task))throw Error('Unknown study');
 const keys={polish:'polish',before:'before',brief:'after',initial:'initial',after:'generic',repair:'repair'};
 const runs=records.models.map(model=>{
  const conditions={};
  const replies=records.runs.filter(r=>r.model===model.repository&&r.task===task);
  for(const row of replies){
   const key=row.pass==='polish'&&row.round===5?'visual':row.pass==='repair'&&row.round===3?'third':row.pass==='repair'&&row.round===2?'final':keys[row.pass];
   if(!Object.hasOwn(keys,row.pass)||conditions[key]||row.revision!==model.revision)throw Error('Unexpected freeform recording');
   const inspection=row.checks?.[width]??[];
   conditions[key]={...row,issues:inspection,html:sanitizeHTML(row.raw)};
  }
  if(!conditions.before||!conditions.after)throw Error('Missing freeform pair');
  for(const field of ['user','temperature','maxTokens','seed','repetitionPenalty']){
   for(const candidate of Object.values(conditions)){
    if((conditions.before[field]??1)!==(candidate[field]??1))throw Error('Unmatched freeform pair');
   }
  }
  if(conditions.repair||conditions.polish){
   conditions.first=conditions.after;
   const attempts=[conditions.first,conditions.repair,conditions.final,conditions.third,conditions.polish,conditions.visual].filter(Boolean);
   const chosen=attempts.find(r=>(r.round?String(r.round):'first')===pass);
   conditions.after=chosen??chooseFreeform(attempts);
  }
  return {model,conditions,freeform:true,createdAt:records.createdAt};
 });
 return {index:{models:records.models},runs,study:freeformTasks[task],local:true,freeform:true};
}

// Keep the newest attempt only when the rendered task has not regressed.
export function chooseFreeform(attempts){
 function cost(r){
  return (r.finish==='stop'?0:100)+r.issues.reduce((sum,f)=>sum+(
   f.startsWith('missing ')?10:/overlapping|obscured/.test(f)?6:f==='horizontal overflow'?4:1),0);
 }
 return attempts.reduce((best,row)=>cost(row)<=cost(best)?row:best);
}

// Expectations come from the task. They never supply markup or layout.
export const freeformChecks={
 record:{facts:['Phase Shift','Noma','1:24','4:08'],action:/\b(?:play|resume)\b|▶/i},
 eclipse:{facts:['eclipse','Reykjavík','12','August','2026','17:48'],action:/remind|alert/i},
 rail:{facts:['Zürich','Milan','18','May','08:33','11:50','4','26'],action:/code|inspect|show ticket|open ticket/i}
};

export function reviewFreeform({text,controls,overlap,occluded,overflow,placeholder},checks){
 const defects=[];
 const clean=t=>t.normalize('NFD').replace(/\p{Mark}/gu,'').toLowerCase().replace(/\s+/g,' ');
 const copy=clean(text);
 for(const fact of checks.facts){
  const value=clean(fact);
  if(/^\d+$/.test(value)?!new RegExp('(^|\\D)'+value+'(\\D|$)').test(copy):!copy.includes(value))defects.push('missing '+fact);
 }
 const action=controls.find(c=>checks.action.test(c.label));
 if(!action)defects.push('missing action');
 else if(action.width<44||action.height<44)defects.push('small action');
 for(const fact of checks.facts){
  if(fact.length>=4&&copy.split(clean(fact)).length>2)defects.push('repeated '+fact);
 }
 for(const match of copy.matchAll(/\b(?:seat|coach)\s*:?\s*\d+\b/g)){
  if(copy.indexOf(match[0])!==match.index)defects.push('repeated '+match[0]);
 }
 if(action&&action.label.length>3&&copy.split(clean(action.label)).length>2)defects.push('repeated action');
 if(controls.length>1)defects.push('extra controls');
 if(overlap)defects.push('overlapping text');
 if(occluded)defects.push('potentially obscured text');
 if(overflow)defects.push('horizontal overflow');
 if(placeholder)defects.push('missing image');
 return defects;
}
