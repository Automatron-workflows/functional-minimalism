import {freeformTasks,freeformContracts} from './freeform.mjs';
import {pilotReference} from './design-references.mjs';
import {diagnosticRating} from './judgment.mjs';
import {outcomes} from './self-review.mjs';

export const designTasks=Object.fromEntries(Object.keys(freeformTasks).map(id=>[id,{
 ...freeformTasks[id],...freeformContracts[id],result:outcomes[id],art:id!=='rail'
}]));
Object.assign(designTasks,{
 shop:{label:'Shop',prompt:'Design the purchase screen for an oak Loop stool by Alder, €240, in stock. Illustrate the stool. Let me add one to my bag.',facts:['Loop','oak','Alder','€240','in stock'],action:'Add to bag',result:'1 in bag',character:'Material-led Scandinavian furniture catalogue. Show the grain, silhouette and price clearly.',art:true},
 invoice:{label:'Invoice',prompt:'Design an Atelier invoice review for North Studio, invoice 1048, €860 due 12 June from account ending 4421. Let me review the payment before confirming.',facts:['North Studio','1048','€860','12 June','4421'],action:'Review payment',result:'No money moved',character:'An editorial, paper-like financial document. Make the amount and recipient easy to verify.'},
 hotel:{label:'Stay',prompt:'Design a reservation review for two guests at Havn, Bergen, 8 to 10 June. Sea room, €480 total. Let me inspect the cancellation terms.',facts:['Havn','Bergen','8','10 June','Sea room','€480','2 guests'],action:'View terms',result:'Free cancellation until 1 June',character:'Quiet coastal hospitality with literary typography. Keep total and dates unambiguous.'},
 light:{label:'Lighting',prompt:'Design a Forma lighting control for the Studio lamp, currently at 35% brightness and 2700 K. Let me preview full brightness.',facts:['Studio','35%','2700 K'],action:'Preview',result:'100% brightness',character:'Precise industrial instrument. Convey warmth and intensity through light.'},
 project:{label:'Projects',prompt:'Design a creative project handoff for Orbit by Index. Proof 03 is due on 19 May. Ana owns the review. Let me inspect the outstanding change.',facts:['Orbit','Proof 03','19 May','Ana'],action:'View change',result:'Replace cover image',character:'Contemporary editorial production tool. Use alignment and typography to distinguish owner, deadline and proof.'}
});
export const benchmarkSeeds=[42,137,821];
export const directions=[
 'Use the most recognizable feature of the object to establish hierarchy.',
 'Let the decision and its supporting evidence determine the composition.',
 'Emphasize the current state and the effect of acting. Explore a different spatial relationship.'
];

// A native interaction example supplies browser behavior. The model authors all layout and styling.
function disclosure(spec){
 return '<details><summary>'+spec.action+'</summary><p>'+spec.result+'</p></details>';
}

export function designMessages(task,variant,context=[],recipe=4){
 const spec=designTasks[task];
 if(!Object.hasOwn(designTasks,task)||!Number.isInteger(variant)||variant<0||variant>3)throw Error('Unknown design trial');
 const user=spec.prompt+' This is a local simulation. Activating “'+spec.action+'” must reveal “'+spec.result+'”. Let me close it again. Keep these facts visible before activation:\n'+spec.facts.join('\n');
 const system=['Return a complete responsive HTML document with your own CSS. No explanations, scripts, network, placeholder assets or external resources. Use a native closed details with summary for the interaction. Support 320px to desktop. Finish within 900 tokens.'];
 if(recipe===4){
  const reference=pilotReference(task);
  const asset=reference?.asset;
  let request=spec.prompt;
  if(task==='record')request=request.replace(/Include original geometric cover art[^.]+\./,'Use the supplied geometric cover art.');
  if(task==='shop')request=request.replace('Illustrate the stool.','Use the supplied stool photograph.');
  const brief=user.replace(spec.prompt,request)+(asset?' Asset: '+reference.description+'. Use <img src="'+asset+'" alt="'+(task==='shop'?'Oak Loop stool':'Phase Shift cover')+'">. The host resolves this file offline.':'');
  const format='Return one complete responsive HTML document with inline CSS. No script, external requests or markdown. Use native closed details and summary for the requested reversible action. Support phones at 320px and wide screens.';
  if(!variant)return {system:format,user:brief};
  const notes=[format,reference?.principle??spec.character,reference?.directions[variant-1]??directions[variant-1],
   'Make the initial page a usable product. Place the named facts as normal text outside the disclosure. Use a single actual control. Use this exact unstyled interaction in the body and style it yourself:',
   disclosure(spec),
   'Give the summary a visible label, focus indicator, strong contrast and at least 44px of touch height. Keep the result visible when opened. Size imagery fluidly. Remove filler copy and unrelated controls.',...context];
  return {system:notes.join('\n'),user:brief};
 }
 if(recipe===3){
  const format='Create one self-contained responsive HTML document using your own HTML and CSS. Render at 320px and desktop. No JavaScript, external resources or markdown. Use native details and summary for the requested interaction.';
  if(!variant)return {system:format,user};
  return {user,system:[
   format,spec.character,directions[variant-1],
   'Design the first glance around the one thing that tells this person what they can do. Decide which fact leads, which facts belong together and what can disappear. Use the same alignment to relate things. Spend your visual detail on the subject.',
   spec.art?'Create the illustration yourself with CSS or inline SVG. Give it a recognizable silhouette and intentional scale. Keep text in normal flow beside or below it.':'Let typography carry the identity. Give the primary value and its supporting information visibly different emphasis.',
   'Write real content in semantic markup. Display the required facts as text outside details. The only interactive element has this native behavior:',
   disclosure(spec),
   'Style summary in your own visual language. Give its label at least 44px of clickable height, visible focus and strong contrast. Test mentally at 320px with the result open. Return the complete document.',
   ...context
  ].join('\n')};
 }
 if(recipe===2&&variant){
  const instructions=[
   'You are designing a complete working screen. Start with <!doctype html>. Include head, style and body. Build the composition in main. Return only the document.',
   spec.character,directions[variant-1],
   'Start by designing the visible product. All of these must appear exactly once as ordinary text in the initial view: '+spec.facts.join(' | ')+'.',
   'Make the subject unmistakable. Arrange primary and supporting facts by meaning and scale. No invented controls or explanatory prose. Use fluid spacing for 320px through desktop.',
   spec.art?'Draw a substantial original illustration using CSS shapes or inline SVG. Keep the artwork separate from the text.':'Use typography and alignment to make the decision obvious.',
   'The interaction is only a small part of this page. Never put the page inside a disclosure. Use one closed native details element without the open attribute.',
   'Its summary is the only action and reads “'+spec.action+'”. Use 16px type with 16px padding. Its only hidden sibling reads “'+spec.result+'”. No buttons, scripts or external assets. Finish within 900 tokens.',
   ...context
  ];
  return {user,system:instructions.join('\n')};
 }
 if(variant)system.push(spec.character,directions[variant-1],
  'Identify what needs attention first, then group the remaining facts by meaning. Give each a home. Never concatenate the brief into a line of equally weighted metadata.',
  'Remove any wrapper, decoration or words whose absence improves recognition. Preserve the subject, identity, labels, units, status and requested art. Avoid unrelated controls.',
  'Use legible type, high contrast, fluid sizing and a clear 44px action. Check the closed and open layouts. Keep the outcome inside details and the essential facts outside.',...context);
 return {system:system.join('\n'),user};
}

export function trialBatch(meta,seed,tasks=Object.keys(designTasks),recipe=4){
 if(![1,2,3,4].includes(recipe))throw Error("Unknown instruction version");
 if(!benchmarkSeeds.includes(seed)||!meta.id||!/^[a-f0-9]{40}$/.test(meta.sha))throw Error('Expected a pinned checkpoint and trial seed');
 return tasks.flatMap((task,i)=>(i%2?[3,2,1,0]:[0,1,2,3]).map(variant=>({
  model:meta.id,revision:meta.sha,seed,temperature:0.35,maxTokens:recipe>=3?2600:1400,repetitionPenalty:recipe>=3?1:1.1,task,variant,
  pass:variant?'direction'+variant:'before',...(recipe>=2?{recipe}:{}),...designMessages(task,variant,[],recipe)
 })));
}

// Reuse the brief and sampling settings. Never replace a failed recording.
export function repairJob(rows){
 const prior=rows.filter(r=>r.repair);
 if(prior.length>=3||rows.some(r=>r.selected))return null;
 const latest=prior.at(-1);
 if(latest?.checks&&Object.values(latest.checks).every(issues=>issues.length===0)&&!latest.verdict?.evidence?.length)return null;
 const defects=r=>r.verdict?.defects??[];
 const reviewed=r=>Number(!!r.verdict?.evidence?.length);
 const best=rows.slice(1).sort((a,b)=>reviewed(b)-reviewed(a)||
  (a.recipe===4?diagnosticRating(b.verdict?.evidence)-diagnosticRating(a.verdict?.evidence):0)||defects(a).length-defects(b).length)[0];
 if(!best||!defects(best).length)return null;
 const stalled=prior.length>0&&best!==prior.at(-1);
 const focused=best.recipe>=4&&best.layout&&prior.length>0;
 if(stalled&&(!focused||prior.some(r=>r.focusedRevision)))return null;
 const repair=prior.length+1;
 const base=trialBatch({id:best.model,sha:best.revision},best.seed,[best.task],best.recipe??1)[best.direction??best.variant];
 const keep=best.verdict.evidence.map(e=>e.result[e.slot].strength);
 const spec=designTasks[best.task];
 if(best.recipe>=3){
  const findings=defects(best);
  const feedback=[
   'Revise your HTML using this rendered feedback. '+findings.join('. ')+'.',
   'Preserve the visible subject, successful typography, spacing and every working interaction.',
   ...keep,
   ...(focused?Object.entries(best.checks).filter(([,issues])=>issues.length).slice(0,2).map(([width,issues])=>width+'px: '+issues.join(', ')+'. '+best.layout[width]):[]),
   ...new Set(best.verdict.evidence.map(e=>e.result[e.slot==='A'?'B':'A']?.strength).filter(Boolean).map(s=>'Strength of the original to preserve: '+s)),
   findings.includes('small action')?'The clickable summary itself needs a minimum height of 44px. Use border-box sizing and padding; keep the label at reading size.':'',
   findings.includes('result already visible')?'Remove open from details. Leave the result text in only one place, after summary, inside details.':'',
   findings.includes('horizontal overflow')?'Inspect fixed widths, outer padding and minimum grid widths at 320px. Fit the content without hiding overflow.':'',
   findings.includes('missing supplied product image')?'Use the exact supplied img filename from the user request. Keep the image visible before activation.':'',
   findings.some(f=>/action|result|touch|control/.test(f))?
    'Keep all identifying information outside this single native interaction. '+disclosure(spec)+' Style summary with comfortable padding.':'',
   findings.some(f=>/missing |repeated /.test(f))?'Check the visible copy against these required facts: '+spec.facts.join(', ')+'.':'',
   findings.some(f=>/contrast/.test(f))?'Check the foreground and actual background of every text element in both states.':'',
   reviewed(best)?'Change the composition where the visual review found a problem. Adjust the placement, scale or grouping responsible for it. Preserve the working disclosure and required facts. Return the complete edited document.':
    focused?'Change the selectors or markup responsible for the measured defect, including narrow-screen media queries. Preserve the working layout elsewhere. Return the complete edited document.':'Fix the specific findings. Return the entire corrected HTML.'
  ].filter(Boolean).join('\n');
  return {...base,variant:3+repair,repair,direction:base.variant,parent:best.pass,pass:'repair'+repair,previousDraft:best.raw,feedback,...(focused?{focusedRevision:true}:{})};
 }
 const feedback=[
  'Correct your previous HTML. The rendered screen failed these checks: '+defects(best).join(', ')+'.',
  'Keep these facts in the initial view, outside the disclosure: '+spec.facts.join(' · ')+'.',
  'Use readable 16px action text with 14px vertical padding for a touch target. Never set the font size to 44px.',
  'Use one details element with NO open attribute. Its first child is summary. Its exact label is “'+spec.action+'”.',
  defects(best).includes('result already visible')?'Remove the open attribute. The initial screenshot must never contain the result. Leave the identifying facts visible as ordinary page content.':'',
  'Put only the result “'+spec.result+'” after summary inside a closed details element. No button, script, onclick, link or second action.',
  spec.art?'Create the requested artwork directly with CSS shapes or inline SVG.':'',
  keep.length?'Preserve: '+keep.join('. '):'Preserve what already works. Give the main object the strongest emphasis.',
  'Return only a complete document. Use compact CSS, no comments or filler.'
 ].filter(Boolean).join('\n');
 return {...base,variant:3+repair,repair,direction:base.variant,parent:best.pass,pass:'repair'+repair,
  previousDraft:best.raw,feedback};
}
