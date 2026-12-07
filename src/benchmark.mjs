import {freeformTasks,freeformContracts} from './freeform.mjs';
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

export function designMessages(task,variant,context=[],recipe=2){
 const spec=designTasks[task];
 if(!Object.hasOwn(designTasks,task)||!Number.isInteger(variant)||variant<0||variant>3)throw Error('Unknown design trial');
 const user=spec.prompt+' This is a local simulation. Activating “'+spec.action+'” must reveal “'+spec.result+'”. Let me close it again. Keep these facts visible before activation:\n'+spec.facts.join('\n');
 const system=['Return a complete responsive HTML document with your own CSS. No explanations, scripts, network, placeholder assets or external resources. Use a native closed details with summary for the interaction. Support 320px to desktop. Finish within 900 tokens.'];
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

export function trialBatch(meta,seed,tasks=Object.keys(designTasks),recipe=2){
 if(![1,2].includes(recipe))throw Error("Unknown instruction version");
 if(!benchmarkSeeds.includes(seed)||!meta.id||!/^[a-f0-9]{40}$/.test(meta.sha))throw Error('Expected a pinned checkpoint and trial seed');
 return tasks.flatMap((task,i)=>(i%2?[3,2,1,0]:[0,1,2,3]).map(variant=>({
  model:meta.id,revision:meta.sha,seed,temperature:0.35,maxTokens:1400,repetitionPenalty:1.1,task,variant,
  pass:variant?'direction'+variant:'before',...(recipe===2?{recipe}:{}),...designMessages(task,variant,[],recipe)
 })));
}

// Reuse the brief and sampling settings. Never replace a failed recording.
export function repairJob(rows){
 const prior=rows.filter(r=>r.repair);
 if(prior.length>=3||rows.some(r=>r.selected))return null;
 const defects=r=>r.verdict?.defects??[];
 const best=rows.slice(1).sort((a,b)=>defects(a).length-defects(b).length)[0];
 if(!best||!defects(best).length||prior.length&&best!==prior.at(-1))return null;
 const repair=prior.length+1;
 const base=trialBatch({id:best.model,sha:best.revision},best.seed,[best.task],best.recipe??1)[best.direction??best.variant];
 const keep=best.verdict.evidence.map(e=>e.result[e.slot].strength);
 const spec=designTasks[best.task];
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
