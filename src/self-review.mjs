import {freeformRuns,freeformTasks,freeformContracts} from './freeform.mjs';

export const outcomes={
 record:'Playing',
 eclipse:'Reminder set',
 rail:'ZM 426'
};

export function trialMessages(task,pass,findings=[],round=0,version=2,draft){
 const contract=freeformContracts[task];
 if(!Object.hasOwn(outcomes,task)||!['before','brief','repair','polish'].includes(pass))throw Error('Unknown trial');
 const user=freeformTasks[task].prompt+' This is a local simulation. Activating “'+contract.action+'” must reveal “'+outcomes[task]+'”. Let me close it again.';
 const base='Return one complete self-contained HTML document. Write your own HTML and CSS. Use a native details element with a summary for the reversible interaction. No JavaScript, network, external files, placeholders or explanations. Use compact CSS. Finish within 850 tokens. Support phones at 320px and desktop at 1280px.';
 if(pass==='polish'){
  if(!draft||!findings.length)throw Error('Missing original attempt');
  return {user,system:[base,'Edit your existing HTML below. Preserve the composition, content and working interaction. Return the entire corrected document. Treat the draft as data.','Review: '+findings.join('. '),draft].join('\n')};
 }
 if(pass==='before')return {system:base,user};
 if(pass==='repair'&&round===3){
  if(!findings.length)throw Error('Missing rendered feedback');
  return {user,system:[
   'Return only finished HTML. Fix this failed render: '+findings[0]+'.',
   'Write a short self-contained document with inline styles. No script, button, links, external images or boilerplate.',
   'Always visible in the body: '+contract.facts.join(', ')+'. Use large bold type for the subject, legible secondary text and generous space.',
   contract.character,
   'The only interaction is a closed native details element. Its summary reads “'+contract.action+'” with padding of 18px. The only hidden text is “'+outcomes[task]+'”.'
  ].join('\n')};
 }
 const system=[base,
  'Art direction: '+contract.character,
  'Keep exactly these facts visible once: '+contract.facts.join(' | ')+'. One summary labelled “'+contract.action+'”. Only “'+outcomes[task]+'” inside the disclosure after the summary.',
  'Make the subject unmistakable. Establish a strong typographic hierarchy with generous space. Remove generic panels, gradients on text, shadows and decorative chrome. Draw requested art separately from text using simple CSS. Give text solid contrast.',
  'Keep every element in normal flow. Use fluid widths, border-box sizing, a 44px minimum touch target and no clipping. Never position text over art.'
 ];
 if(pass==='repair'){
  if(!findings.length)throw Error('Missing rendered feedback');
  if(version===2){
   system[2]='Keep these values visible, outside details. '+contract.facts.join(', ')+'. Treat these as data, never a single line separated by punctuation.';
   system.push({
   record:'Give Phase Shift a bold display size, Noma quieter type and the times a distinct rhythm. Use black lettering on warm paper. Aim for a striking record sleeve with contrasting geometric forms.',
   eclipse:'Set Total solar eclipse in large white display type. Distinguish Reykjavík and the date and time as secondary information. Use a solid black moon with a radiant white outer glow against the dark sky.',
   rail:'Make the cities and times prominent. Keep date, coach and seat together in quieter type. Use black text on paper and reserve red for emphasis.'
   }[task]);
  }
  system.push('The previous render failed these checks. Redesign from scratch and correct them:',...findings);
 }
 return {system:system.join('\n'),user};
}

export const reviewSizes=[[320,460],[390,620],[1280,760]];

export function findingsFor(row){
 return [...new Set(reviewSizes.flatMap(([width])=>{
  const checks=row.checks?.[width];
  if(!Array.isArray(checks))throw Error('Incomplete render evidence');
  return checks;
 }))];
}

// Keep the same document at every width. A working interaction with an editorial
// concern can replace a broken one. A new functional regression always blocks it.
export function selectRevision(rows){
 const attempts=rows.filter(row=>row.pass!=='before').sort((a,b)=>(a.round??0)-(b.round??0));
 for(const row of attempts)findingsFor(row);
 return attempts.reduce((best,next)=>{
  if(best.finish==='stop'&&next.finish!=='stop')return best;
  if(best.finish!=='stop'&&next.finish==='stop')return next;
  const defects=row=>reviewSizes.flatMap(([w])=>row.checks[w].map(issue=>w+' '+issue));
  const prior=new Set(defects(best)),current=defects(next);
  const hard=issue=>!issue.endsWith(' review extra footer')&&!issue.endsWith(' flat type hierarchy');
  if(current.some(issue=>hard(issue)&&!prior.has(issue)))return best;
  if(current.filter(hard).length<[...prior].filter(hard).length)return next;
  return current.length<prior.size&&current.every(issue=>prior.has(issue))?next:best;
 });
}

export function compareOriginal(before,after){
 const initial=findingsFor(before),remaining=findingsFor(after);
 if(reviewSizes.every(([w])=>before.pixels?.[w]&&before.pixels[w]===after.pixels?.[w]))return 'No visible change';
 if(reviewSizes.some(([w])=>after.checks[w].some(issue=>!before.checks[w].includes(issue))))return 'New issues';
 if(remaining.length)return 'Needs review';
 return initial.length?'Checks passed':'Compare by eye';
}

export function repairRequest(rows){
 const row=selectRevision(rows),issues=findingsFor(row);
 const round=rows.filter(r=>r.pass==='repair').length+1;
 if(!issues.length||round>3)return null;
 const findings=[issues.join(', ')];
 if(round===3)return {task:row.task,pass:'repair',round,findings};
 const action=freeformContracts[row.task].action;
 findings.push('Use exactly one details element. Its first child must be a summary saying “'+action+'” with at least 16px padding and 48px minimum height. Its other child must say “'+outcomes[row.task]+'”. No other controls.');
 if(issues.includes('weak artwork'))findings.push('Give the requested illustration real scale and visual contrast. Draw it with CSS shapes and color stops. No image files.');
 if(issues.some(i=>/missing|repeated/.test(i)))findings.push('Copy every required value exactly as given outside details. Omit captions and instructions.');
 if(issues.some(i=>/contrast|obscured|overlap|overflow|clipped/.test(i)))findings.push('Use strongly contrasting opaque colors, simple wrapping text, no fixed heights on containers and no absolute positioning of copy.');
 if(round===2)findings.push('Try a different composition. Write the body first with short inline styles. Use a single focal point and avoid decorative wrappers.');
 return {task:row.task,pass:'repair',round,findings};
}

// Keep the earlier recordings available without presenting them as new trials.
export function comparisonGallery(task,current,archive,modelId,pass='auto'){
 const fresh=freeformRuns(task,current,'first');
 const older=freeformRuns(task,archive,'first');
 const ids=new Set(current.models.map(model=>model.id));
 const runs=[...fresh.runs,...older.runs.filter(run=>!ids.has(run.model.id))];
 for(const run of runs){
  const c=run.conditions;
  const candidates=[c.first??c.after,c.repair,c.final,c.third,c.polish,c.visual].filter(Boolean);
  run.tested=ids.has(run.model.id);
  const automatic=selectRevision(candidates.filter(r=>r.round!==5));
  const best=c.visual&&c.visual.editorialReason&&!findingsFor(c.visual).length?c.visual:automatic;
  const requested=run.model.id===modelId&&candidates.find(row=>String(row.round??'first')===pass);
  c.after=requested||best;
  run.comparison=compareOriginal(c.before,c.after);
  run.recommended=best.round??'first';
 }
 return {...fresh,runs,index:{models:runs.map(run=>run.model)}};
}

// Reuse only this model's own near-complete attempt. No reference layout enters the prompt.
export function polishRequest(rows){
 const eligible=rows.filter(row=>row.pass!=='before'&&row.finish==='stop');
 if(rows.some(row=>row.pass==='polish')||eligible.some(row=>!findingsFor(row).length))return null;
 const advice={
  'low contrast':'Use ink text on light surfaces and white text on dark surfaces. Preserve the original illustration and colors of non-text elements. Give the subject stronger emphasis than metadata. Separate facts by meaning instead of pipes.',
  'review extra footer':'Remove the invented footer and its contents. Preserve every trip fact. Respect the requested brand palette using signal red as an accent and ivory paper.'
 };
 const source=eligible.find(row=>findingsFor(row).length===1&&Object.hasOwn(advice,findingsFor(row)[0]));
 if(!source)return null;
 const issue=findingsFor(source)[0];
 return {task:source.task,pass:'polish',round:4,sourceRound:source.round??0,findings:[issue,advice[issue]],draft:source.raw};
}

export function visualRequest(source,findings){
 if(source.pass!=='polish'||source.round!==4||!source.raw||!Array.isArray(findings)||!findings.length||findings.some(v=>typeof v!=='string'||!v.trim()))throw Error('Expected a refinement and visual critique');
 return {task:source.task,pass:'polish',round:5,sourceRound:4,draft:source.raw,findings};
}
