import {compositionScope,visualJudgment,designProcess,reductionRule} from './core.mjs';
import {products,trialSeeds} from './experiment.mjs';
import {studies} from './studies.mjs';
import {atelierChoices} from './atelier.mjs';

// The same product capabilities exist on both sides. Neither the renderer nor
// the decoder knows which prompt a response came from.
export const directionFields={
 layout:['spread','plate','horizon','immersive'],
 side:['left','right'],align:['start','center'],size:['medium','large'],
 rhythm:['close','open'],contrast:['paper','ink'],divider:['none','line']
};
const directionHints={
 shop:'Spread places a large studio photo beside the choices. Plate frames the portrait with paper. Horizon puts a wide image over a horizontal order strip. Immersive extends the studio wall behind the controls.',
 stay:'Spread pairs a lake view with a booking column. Plate is an inset travel photograph. Horizon puts the panorama over a booking strip. Immersive sets the controls directly against a shaded photograph.',
 timer:'Spread pairs a dial and controls. Plate sets the dial on a separate face. Horizon centers the instrument above a control strip. Immersive brings the keys and dial together on one continuous panel.'
};
const emphases=[
 'Design for a first encounter with the object.',
 'Design for quick operation by a returning visitor.',
 'Design for a quiet, considered decision.'
];
export const pairedIds=[...Object.keys(products),...Object.keys(studies),'invoice'];
export function matchedSpec(id,invoicePrompt){
 if(Object.hasOwn(products,id)){
  const p=products[id];
  return {prompt:p.goal,style:p.system,facts:p.facts,fields:directionFields,
   hints:directionHints[id]+' Side positions the object. Contrast chooses a light or dark material. Rhythm sets the space between controls.'};
 }
 if(id!=='invoice'&&!Object.hasOwn(studies,id))throw Error('Unknown product');
 const p=id==='invoice'?{prompt:invoicePrompt,style:'Atelier. A typeset document, tabular values and a payment rail.',choices:atelierChoices}:studies[id];
 if(!p.prompt)throw Error('Task required');
 return {prompt:p.prompt,style:p.style,fields:Object.fromEntries(Object.entries(p.choices).map(([key,values])=>[key,Object.keys(values)])),hints:JSON.stringify(p.choices)};
}

export function matchedRequest(id,seed,side,invoicePrompt){
 const spec=matchedSpec(id,invoicePrompt);
 const index=trialSeeds.indexOf(seed);
 if(index<0||!['before','after'].includes(side))throw Error('Unknown comparison');
 const system='Design a responsive interface. Return exactly one JSON object with one listed value for every key. No commentary.';
 const common=[spec.prompt,spec.style,spec.facts,emphases[index],
  'The application supplies the content, assets, working controls and states. Select their presentation.',spec.hints,
  JSON.stringify(spec.fields)].filter(Boolean).join('\n');
 return {system,user:side==='before'?common:[common,reductionRule,designProcess,
  visualJudgment].join('\n'),fields:spec.fields};
}

export function matchedPlan(id,raw){
 const {fields}=matchedSpec(id,'Invoice');
 return compositionScope(fields,{}).bind(raw);
}

// Both conditions use this exact same visual vocabulary, with no side flag.
export function artDirection(id,raw){
 const d=matchedPlan(id,raw);
 const horizontal=d.layout==='horizon';
 const className=[d.layout,d.contrast,d.rhythm,d.size,'object-'+d.side].join(' ');
 return {position:horizontal?'above':d.side,align:d.align,size:d.size,gap:d.rhythm==='close'?18:32,
  share:id==='stay'?60:54,border:d.divider==='line'?'rule':'none',emphasis:'action',
  order:'identity price options',className};
}

export const directionCSS=`
.directed{--surface:var(--paper);--cta-text:white;background:var(--surface);color:var(--ink)}
.directed.ink{--ink:#faf8f1;--quiet:#c3c2bb;--line:#777872;--surface:#242523;--accent:#f6f3eb;--cta-text:#222320}
.stay .directed.ink{--surface:#112923;--line:#71867e;--quiet:#bbc9c1}
.timer .directed.ink{--surface:#242522;--accent:#ff724d;--cta-text:#211e19}
.directed .primary{color:var(--cta-text)}
.directed button,.directed label{border-radius:2px}
.directed h1{font-size:clamp(36px,4.1vw,68px);font-weight:400}
.directed.large h1{font-size:clamp(40px,5vw,82px)}
.directed .price{display:flex;align-items:baseline;gap:6px 12px;flex-wrap:wrap}
.directed .price p{margin:0}
.directed.center .price{justify-content:center}
.directed .choices label{border:0;border-bottom:1px solid var(--line);box-shadow:none;color:var(--quiet);border-radius:0}
.directed label:has(:checked){color:var(--ink);box-shadow:inset 0 -2px var(--ink);border-color:var(--ink)}
.directed .choices{gap:12px}
.directed legend{font-size:13px;margin-bottom:1px;color:var(--quiet)}
.directed.rule fieldset{padding-top:6px}
.directed section{max-width:100%}
.stay .directed h1{font-family:Georgia,serif;letter-spacing:-.055em;font-weight:400}
.stay .directed .primary{border-radius:100px}
.timer .directed figure{overflow:visible}
.timer .directed button{border-radius:100px}
.timer .directed .dial{color:#181914;--quiet:#52534e}
.timer .directed.ink .dial{color:#fafaf6;--quiet:#bebfb8;background:linear-gradient(130deg,#42443f,#222320);box-shadow:inset 1px 1px 1px #ffffff55,inset -1px -1px 1px #0008,0 18px 40px #0005}
.timer .directed.ink .dial:before{filter:brightness(2)}
.timer .directed.large .dial{width:min(88cqw,86cqh,570px)}
.timer .directed.rule .choices{border-top:1px solid var(--line);padding-top:14px}
.directed.plate{padding:clamp(22px,5.2vw,88px);gap:clamp(24px,5vw,84px);grid-template-columns:minmax(0,1fr) minmax(300px,38%)}
.directed.plate.right{grid-template-columns:minmax(300px,38%) minmax(0,1fr)}
.directed.plate article{padding:0}
.directed.plate figure{align-self:center;height:min(75svh,55vw);min-height:280px}
.timer .plate figure{border-radius:24px;background:color-mix(in srgb,var(--surface),var(--ink) 6%);box-shadow:inset 0 1px 0 #fff4,0 16px 48px #14151014}
.directed.horizon{grid-template-rows:minmax(210px,1fr) auto}
.directed.horizon article{padding:clamp(20px,3.6vw,54px)}
.directed.horizon section:not(.review){width:100%;max-width:1420px;grid-template-columns:minmax(0,1.3fr) minmax(242px,1fr) minmax(163px,.75fr);gap:12px 3vw;align-items:center}
.horizon section:not(.review) header{grid-area:1/1/2/2}
.horizon section:not(.review) .price,.horizon .status{grid-area:2/1/3/2}
.horizon fieldset,.horizon .choices{grid-area:1/2/3/3}
.horizon .actions{grid-area:1/3/3/4}
.horizon.object-right section:not(.review){direction:rtl}
.horizon.object-right section>*{direction:ltr}
.directed.horizon h1{font-size:clamp(30px,3.6vw,62px)}
.directed.horizon.large h1{font-size:clamp(34px,4.2vw,70px)}
.timer .directed.horizon section:not(.review){grid-template-columns:minmax(140px,.8fr) minmax(212px,1fr) minmax(215px,1fr)}
.timer .horizon figure{background:radial-gradient(ellipse at 48% 25%,#fff3,transparent 70%)}
.horizon .review{justify-items:center}
.horizon .review button{width:min(100%,300px)}
@media(min-width:761px){
 .directed.immersive{position:relative;isolation:isolate;grid-template-columns:1fr minmax(340px,39%);padding:0 5vw}
 .directed.immersive.right{grid-template-columns:minmax(340px,39%) 1fr}
 .immersive.left article{grid-column:2}
 .immersive.right article{grid-column:1}
 .directed.immersive article{padding:24px 2vw}
 .stay .immersive figure,.shop .immersive figure{position:absolute;inset:0;z-index:-1;grid-area:auto}
 .stay .immersive img{object-position:100% 53%;width:72%}
 .stay .immersive.right img{margin-left:auto;object-position:0 53%}
 .stay .immersive figure:after{content:"";position:absolute;inset:0;background:linear-gradient(to right,transparent 31%,var(--surface) 64%)}
 .stay .immersive.right figure:after{transform:scaleX(-1)}
 .shop .immersive figure{background:var(--surface)}
 .shop .immersive .fill{display:none}
 .shop .immersive img{width:59%;height:100%;object-fit:cover;margin:0;mask-image:linear-gradient(to right,black 82%,transparent)}
 .shop .immersive.right img{margin-left:auto;mask-image:linear-gradient(to left,black 82%,transparent)}
 .timer .directed.immersive{grid-template-columns:1fr;grid-template-rows:minmax(200px,1fr) auto;height:100svh;justify-items:center}
 .timer .immersive figure{grid-area:1/1;width:100%;min-height:0}
 .timer .immersive article{grid-area:2/1;padding:0 0 5vh;width:min(94%,660px)}
 .timer .immersive section{width:100%;grid-template-columns:1fr 1fr;gap:16px}
 .timer .immersive header,.timer .immersive .status{position:absolute;top:5%;left:5%}
 .timer .immersive .status{left:auto;right:5%}
 .timer .immersive h1{font-size:24px}
 .timer .immersive.object-right .actions{grid-area:1/1}
}
@media(max-width:760px){
 main.directed,main.directed.plate,main.directed.horizon{padding:0;gap:0;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(152px,1fr) auto}
 .directed.plate figure,.directed.horizon figure{align-self:stretch;height:auto;min-height:0}
 .directed.plate figure{margin:clamp(12px,4vw,26px) clamp(18px,6vw,44px) 0}
 .directed article,.directed.plate article,.directed.horizon article{padding:clamp(16px,4vw,28px) clamp(20px,6vw,42px)}
 .directed section,.directed.horizon section:not(.review){width:min(100%,430px);grid-template-columns:1fr;gap:clamp(11px,2.2svh,20px);direction:ltr}
 .directed.close section{gap:12px}
 .directed.horizon section:not(.review)>*{grid-area:auto}
 .directed h1,.directed.horizon h1{font-size:clamp(32px,8.8vw,44px)}
 .directed.large h1,.directed.horizon.large h1{font-size:clamp(36px,10vw,52px)}
 .directed.immersive:not(.right) figure{mask-image:linear-gradient(black 87%,transparent)}
 .directed.immersive.right figure{mask-image:linear-gradient(black 82%,transparent)}
 .timer .directed.immersive figure{mask-image:none}
 .timer .directed.horizon section:not(.review){grid-template-columns:1fr}
 .timer .directed.rule .choices{padding-top:8px}
 .timer .directed .dial{width:min(74cqw,82cqh,400px)}
 .timer .directed.large .dial{width:min(88cqw,90cqh,450px)}
 .directed.horizon header{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap}
 .directed.horizon.center header{justify-content:center}
 .directed.horizon header p{margin-top:0}
}
@media(max-width:760px) and (max-height:510px){
 .directed article,.directed.plate article,.directed.horizon article{padding:10px 16px 14px}
 .directed section,.directed.horizon section:not(.review){gap:8px}
 .directed h1,.directed.large h1,.directed.horizon.large h1{font-size:30px}
 .directed.plate figure{margin:4px 14px 0}
}
`;

// The project chooses the boundaries. The model chooses a remaining layout
// and its presentation. History belongs to this model, product and batch.
export const visualFamilies={
 shop:['plate','spread','horizon'],
 stay:['immersive','horizon','plate','spread'],
 timer:['immersive','plate','horizon','spread']
};
export function explorationJob(product,seed){
 const request=matchedRequest(product,seed,'after');
 const user=request.user.replace(JSON.stringify(request.fields),'').trim();
 return {product,seed,mode:'explore',system:request.system,
  user:user+'\nExplore a different composition within this product system. Use one of the remaining layout choices.',
  fields:{...request.fields,layout:visualFamilies[product]},excludePrevious:'layout'};
}
