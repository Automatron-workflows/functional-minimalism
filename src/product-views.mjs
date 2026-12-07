import {artDirection,directionCSS} from './directions.mjs';
import {products,decodePlan,subtractPlan,trialModes} from './experiment.mjs';

export const productData={
 timer:{name:'Timer',material:'',action:'Start'},
 shop:{name:'Alder lounge',material:'Natural oak · Linen',action:'Review order',option:'Width',options:['72 cm','82 cm'],prices:['€840','€980'],terms:'Delivery included',alt:'Oak lounge chair with natural linen cushions'},
 stay:{name:'Larch House',material:'2 guests · 2 nights',action:'Review stay',option:'May 2027',options:['7 to 9 May','14 to 16 May'],prices:['€360','€420'],terms:'Total including taxes',alt:'A timber cabin on a forest lake'}
};

const productCSS=`
*{box-sizing:border-box}body,h1,h2,p,figure,fieldset,legend{margin:0;padding:0}
body{--paper:#f6f4ef;--ink:#21211e;--quiet:#615f57;--line:#c7c4ba;--accent:#20211f;--serif:"Helvetica Neue",Arial,sans-serif;color:var(--ink);background:var(--paper);font:15px/1.42 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
body.stay{--paper:#f1f0e8;--accent:#1d3c33;--ink:#142d26;--quiet:#525e55;--serif:Georgia,serif}
body.timer{--paper:#e8e7e1;--ink:#181914;--accent:#ba3616;--quiet:#52534e}
main{display:grid;min-height:100svh;grid-template-columns: minmax(0,var(--share)) minmax(310px,1fr)}
.right{grid-template-columns:minmax(310px,1fr) minmax(0,var(--share))}
.right figure{grid-column:2;grid-row:1}
figure{position:relative;overflow:hidden;min-height:240px}
img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
/* Continue the studio wall at the edges without stretching the chair.
   Match the crop of the central image so the floor and shadows align. */
.shop figure{background:#c3ad96 var(--photo) center/100% 100%;container-type:size}
.shop img{margin:auto;width:min(100cqw,109cqh);height:min(100cqh,108cqw);mask-image:linear-gradient(90deg,transparent,#000 4%,#000 96%,transparent)}
.shop .fill:before,.shop .fill:after{content:"";position:absolute;inset:0 auto 0 0;width:max(0px,50cqw - 51cqh);background:var(--photo) left center/2000% 109%;filter:blur(1px)}
.shop .fill:after{left:auto;right:0;background-position:right center}
@container (aspect-ratio < 1){
 .shop .fill:before,.shop .fill:after{inset:0 0 auto;width:100%;height:max(0px,50cqh - 48cqw);background-size:108% 1800%;background-position:top}
 .shop .fill:after{top:auto;bottom:0;background-position:bottom}
 .shop img{mask-image:linear-gradient(transparent,#000 6%,#000 95%,transparent)}
}
@container (min-aspect-ratio: 100/108) and (max-aspect-ratio: 109/100){.shop img{mask-image:none}}
article{display:grid;place-items:center;padding:clamp(20px,4vw,72px);min-width:0}
section{display:grid;gap:var(--gap);width:min(100%,380px);min-width:0}
.center section{text-align:center}
.center legend{margin-inline:auto}
.card section{background:#ffffff70;border-radius:14px;padding:clamp(14px,2vw,26px);box-shadow:0 15px 42px #33230008}
.rule fieldset{border-top:1px solid var(--line);padding-top:14px}
h1{font:400 clamp(32px,var(--scale),72px)/1.03 var(--serif);letter-spacing:-.056em;text-wrap:balance}
h2{font-size:18px;letter-spacing:-.03em;font-weight:500}
p{font-size:14px;color:var(--quiet)}
h1+p{margin-top:10px}
.price{font-size:22px;letter-spacing:-.035em;font-variant-numeric:tabular-nums}
.price p{font-size:13px;letter-spacing:0;margin-top:3px}
fieldset{border:0;min-width:0}
legend{font-size:14px;margin-bottom:10px;padding-right:6px}
.choices,.actions{display:flex;gap:8px;align-items:center}
button,label{font:inherit;font-size:14px;font-weight:500;cursor:pointer;color:inherit;min-height:48px;padding:0 10px;border-radius:4px;background:none;border:1px solid var(--line);display:grid;place-items:center;flex:1;white-space:nowrap;touch-action:manipulation}
label{position:relative}
input{position:absolute;opacity:0;width:1px;height:1px}
label:has(:checked){border-color:var(--ink);box-shadow:inset 0 0 0 .5px var(--ink)}
button:hover:not(:disabled),label:hover{border-color:var(--ink);filter:brightness(1.15)}
button:focus-visible,label:has(:focus-visible){outline:3px solid var(--ink);outline-offset:4px}
button:disabled{opacity:.4;cursor:default}
.primary,.all label,.all button{background:var(--accent);border-color:var(--accent);color:white}
.all label:has(:checked){outline:2px solid var(--ink);outline-offset:2px}
[hidden]{display:none!important}
.review{display:grid;gap:16px}
.review p{color:var(--ink)}
.above{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(200px,calc(var(--share) * .72)) auto;min-height:100svh;height:100svh}
.above article{padding:22px}
.above section{gap:min(var(--gap),18px);max-width:430px}
.above h1{font-size:clamp(30px,4vw,44px)}
.timer figure{display:grid;place-items:center;min-height:215px;container-type:size}
.dial{display:grid;place-items:center;position:relative;width:min(80cqw,76cqh,490px);aspect-ratio:1;border-radius:50%;background:linear-gradient(145deg,#fdfdf9,#d4d3cb);box-shadow:inset 1px 2px 2px #fff,inset -2px -3px 3px #17150930,0 18px 34px #423e3225,0 3px 5px #423e3224}
.dial:before,.dial:after{content:"";position:absolute;inset:7%;background:repeating-conic-gradient(#6f716a 0 .45deg,transparent .45deg 6deg);border-radius:50%;mask:radial-gradient(closest-side,transparent 94%,black 95%)}
.dial:after{inset:5.5%;background:conic-gradient(var(--accent) var(--progress,0%),transparent 0);mask:radial-gradient(closest-side,transparent 97%,black 98%)}
.dial i{width:2.5%;height:2.5%;border-radius:50%;background:var(--accent);position:absolute;top:15%}
.dial output{font:500 min(16cqw,15cqh,96px)/1 "Helvetica Neue",Arial,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.06em}
.dial small{position:absolute;top:66%;font-size:clamp(11px,3cqw,15px);color:var(--quiet)}
.timer button{border-radius:999px}
.timer .actions{gap:12px}
.timer .actions button{min-height:52px;font-size:16px}
.timer .actions .primary{flex:1.6}
.timer .status{font-size:15px;color:var(--quiet);margin-top:6px}
.timer .above figure{min-height:176px}
@media(max-width:760px){
 main,main.above,main.right{grid-template-columns:minmax(0,1fr);height:100svh;min-height:0;grid-template-rows:minmax(156px,1fr) auto}
 .right figure,figure,.timer figure,.timer .above figure{grid-column:1;grid-row:1;min-height:0}
 article,.above article{padding:clamp(18px,5vw,32px)}
 section,.above section{gap:clamp(12px,2.4svh,20px)}
 .card section{padding:14px}
 h1,.above h1{font-size:clamp(30px,8.4vw,40px)}
 h1+p,.timer .status{margin-top:5px}
 .price{font-size:19px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
 .center .price{justify-content:center}
 .price p{margin:0}
 .rule fieldset{padding-top:3px}
 legend{margin-bottom:6px}
 .timer .actions button{min-height:48px}
 .timer .dial{width:min(76cqw,85cqh,370px)}
 .timer .dial output{font-size:min(15cqw,17cqh,74px)}
}
@media(max-height:540px) and (max-width:760px){
 article,.above article{padding:14px 18px}
 section,.above section{gap:10px}
 button,label{min-height:44px}
}
@media(prefers-reduced-motion:no-preference){button,label{transition:background .18s,border-color .18s}}
`;

export function productHTML(id,mode,raw,asset=''){
 if(!Object.hasOwn(productData,id)||![...trialModes,'original','scoped','paired'].includes(mode))throw Error('Unknown product or mode');
 const plan=mode==='paired'?artDirection(id,raw):mode==='free'?subtractPlan(raw).plan:decodePlan(mode,raw);
 const p=products[id],d=productData[id],timer=id==='timer';
 if(!timer&&!/^data:image\/webp;base64,[a-zA-Z0-9+/=]+$/.test(asset))throw Error('Missing product photography');
 const figure=timer?'<div class="dial"><i></i><output aria-live="off">05:00</output><small>min : sec</small></div>':`<img src="${asset}" alt="${d.alt}">`;
 const parts={
  identity:`<header><h1>${d.name}</h1>${timer?'':`<p>${d.material}</p>`}</header>`,
  price:timer?'<div role="status" class="status">Ready</div>':`<div class="price"><output>${d.prices[0]}</output><p>${d.terms}</p></div>`,
  options:timer?'<div class="choices"><button data-minus aria-label="Subtract one minute">− 1 min</button><button data-plus aria-label="Add one minute">+ 1 min</button></div>':
   `<fieldset><legend>${d.option}</legend><div class="choices">${d.options.map((v,i)=>`<label><input type="radio" name="choice" value="${i}" ${i?'':'checked'}>${v}</label>`).join('')}</div></fieldset>`
 };
 const body=plan.order.split(' ').map(k=>(k==='options'&&plan.subtitle==='show'?`<p>${p.repeat}</p>`:'')+parts[k]).join('');
 const scale={small:'3.7vw',medium:'4.4vw',large:'5.2vw'}[plan.size];
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${d.name}</title><style>${productCSS}${mode==='paired'?directionCSS:''}</style><body class="${id}">
 <main class="${plan.className?'directed '+plan.className+' ':''}${plan.position} ${plan.align} ${plan.border} ${plan.emphasis}" style="--gap:${plan.gap}px;--share:${plan.share}%;--scale:${scale}">
 <figure${id==='shop'?` style="--photo:url('${asset}')"`:''}>${id==='shop'?'<div class="fill"></div>':''}${figure}</figure><article><section>
 ${plan.heading==='show'?`<h2>${p.title}</h2>`:''}${body}
 ${plan.instructions==='show'?`<p>${p.guide}</p>`:''}
 <div class="actions"><button class="primary">${d.action}</button>${timer?'<button data-reset>Reset</button>':''}</div>
 </section>${timer?'':'<section class="review" hidden><h1>'+d.name+'</h1><p data-summary></p><div class="price"></div><p>'+(id==='shop'?'Preview only. No order placed.':'Preview only. No reservation made.')+'</p><button class="primary">Back</button></section>'}
 </article></main></body></html>`;
}

// Only called on our closed vocabulary of trusted product components.
export function mountProduct(doc){
 const id=doc.body.className,d=productData[id],q=s=>doc.querySelector(s);
 const win=doc.defaultView;
 if(!Object.hasOwn(productData,id)||!q('main')||doc.body.dataset.bound)return;
 doc.body.dataset.bound='true';
 const action=q('.primary'),out=q('output');
 if(id!=='timer'){
  const selected=()=>Number(q(':checked').value);
  doc.addEventListener('change',()=>{out.textContent=d.prices[selected()];});
  const form=q('section'),review=q('.review'),back=q('.review button');
  action.onclick=()=>{
   const choice=selected();
   q('[data-summary]').textContent=[d.material,d.option,d.options[choice]].join(' · ');
   q('.review .price').textContent=d.prices[choice]+' · '+d.terms;
   form.hidden=true;review.hidden=false;back.focus();
  };
  back.onclick=()=>{review.hidden=true;form.hidden=false;action.focus();};
  return;
 }
 let minutes=5,remaining=300000,deadline=0,interval,paused=false;
 const minus=q('[data-minus]'),plus=q('[data-plus]'),status=q('.status');
 function paint(){
  const seconds=Math.ceil(remaining/1000);
  out.textContent=[Math.floor(seconds/60),seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
  q('.dial').style.setProperty('--progress',(100-remaining/(minutes*600))+'%');
  const active=deadline>0;
  const label=active?'Running':paused?'Paused':remaining?'Ready':'Complete';
  if(status.textContent!==label)status.textContent=label;
  action.textContent=active?'Pause':paused?'Resume':remaining?'Start':'Restart';
  minus.disabled=active||paused||minutes===1;
  plus.disabled=active||paused||minutes===60;
 }
 function stop(){window.clearInterval(interval);interval=undefined;}
 function tick(){
  if(!win.frameElement?.isConnected||win.frameElement.contentDocument!==doc){stop();return;}
  if(!deadline)return;
  remaining=Math.max(0,deadline-Date.now());
  if(!remaining){deadline=0;stop();}
  paint();
 }
 function schedule(){
  stop();tick();
  if(deadline&&!doc.hidden&&!win.frameElement?.inert&&!win.frameElement?.closest("[hidden]"))interval=window.setInterval(tick,250);
 }
 function reset(){stop();paused=false;deadline=0;remaining=minutes*60000;paint();}
 minus.onclick=()=>{minutes--;reset();};
 plus.onclick=()=>{minutes++;reset();};
 q('[data-reset]').onclick=reset;
 action.onclick=()=>{
  if(deadline){tick();paused=remaining>0;deadline=0;stop();paint();}
  else{if(!remaining)reset();paused=false;deadline=Date.now()+remaining;schedule();}
 };
 doc.addEventListener('visibilitychange',schedule);
 doc.addEventListener('productvisibility',schedule);
 win.addEventListener('pagehide',stop);
 paint();
}

// Authored examples are independent of the selected model, trial and prompt.
export function productReference(id,asset){
 const layout={timer:'reverse',shop:'spread',stay:'reverse'}[id];
 return productHTML(id,'controlled',JSON.stringify({layout}),asset);
}

export function experimentRuns(id,records,seed,mode,asset){
 const study={...products[id],prompt:products[id].goal};
 const runs=records.models.map(model=>{
  const raw=key=>(key==='scoped'?records.scoped:records.runs).find(r=>r.product===id&&r.seed===seed&&r.mode===key&&r.model===model.id)?.raw;
  const free=raw('free');
  const standard=productHTML(id,'standard',raw('standard'),asset);
  const after=productHTML(id,mode,mode==='controlled'||mode==='scoped'?raw(mode):free,asset);
  return {model,seed,mode,brand:study.brand,createdAt:records.createdAt,composed:true,interactive:true,
   edits:subtractPlan(free).edits,conditions:{before:{html:standard},after:{html:after}}};
 });
 return {index:{models:records.models},runs,local:true,experiment:true,study,asset,records,referenceHTML:productReference(id,asset)};
}
