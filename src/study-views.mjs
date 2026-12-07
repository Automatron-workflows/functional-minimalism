import {parseLayoutChoices,tokensToCSS} from './core.mjs';
import {sanitizeHTML} from './lab.mjs';
import {studies,studyPack} from './studies.mjs';

const baseStyles=`
*{box-sizing:border-box}
body,h1,p,fieldset,legend{margin:0;padding:0}
body{font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
label,summary{cursor:pointer;touch-action:manipulation}
input{margin:0}
summary{list-style:none}
summary::-webkit-details-marker{display:none}
:focus-visible{outline:3px solid currentColor;outline-offset:5px}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;

// Seeded coastlines and reflected light keep the printed landscape stable
// across recordings, offline use and the full-size viewer.
function seascape(blue){
 let seed=41;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 function ridge(color,points,roughness,base){
  let path='M0 '+points[0];
  for(let x=2;x<=1600;x+=2){
   const t=x/1600*(points.length-1),i=Math.floor(t);
   const y=points[i]+((points[i+1]??points[i])-points[i])*(t-i);
   path+='L'+x+' '+Math.min(base,Math.round(y+roughness*(random()-.5+Math.sin(x*.08)*.4+Math.cos(x*.03))));
  }
  return `<path fill="${color}" d="${path}L1600 ${base}H0Z"/>`;
 }
 const [top,glow,water,hills]=blue?['#223951','#c5c6bb','#587888','#687987']:['#675660','#ffba7d','#bc8066','#a46657'];
 const waves=Array.from({length:480},(_,i)=>{
  const y=random()*295,x=i%2?random()*1600:1127+(random()-.5)*(80+y*1.3);
  return `<path opacity="${(random()*(i%2?.23:.7)).toFixed(2)}" d="M${~~x} ${485+~~y}h${~~(random()*(14+y/7))+2}"/>`;
 }).join('');
 return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".53" stop-color="${glow}"/></linearGradient>
 <linearGradient id="sea" x2="0" y2="1"><stop stop-color="${water}"/><stop offset="1" stop-color="#132129"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="#fff7cc" stop-opacity=".48"/><stop offset="1" stop-color="#ffeabc" stop-opacity="0"/></radialGradient>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".57" numOctaves="3" stitchTiles="stitch"/></filter>
 </defs>
 <path fill="url(#sky)" d="M0 0H1600V900H0Z"/>
 <g class="sun"><circle fill="url(#halo)" cx="1127" cy="326" r="373"/><circle fill="#fff3cb" cx="1127" cy="326" r="63"/></g>
 ${ridge(hills,[350,282,320,348,317,381,405,427,414,460,473,448,440,385,332,315,267],5,493)}
 ${ridge('#514753',[318,333,374,382,428,438,456,486,489,498,489,470,460,424,378,356,332],4,490)}
 <path fill="url(#sea)" d="M0 482H1600V900H0Z"/><g stroke="#ffedc4" stroke-width="1.5">${waves}</g>
 ${ridge('#30343b',[361,347,371,432,451,474,485,499,526,570,584,576,574,536,496,480,422],5,528)}
 ${ridge('#192831',[413,457,477,536,561,608,659,704,738,739,726,685,660,650,590,581,549],7,900)}
 ${ridge('#101b22',[516,558,577,610,682,710,763,781,812,804,755,739,683,598,552,461,440],8,900)}
 <g fill="#fff5d6" transform="translate(1410 503)"><path d="M-8 0l4-50h8L9 0Z"/><path fill="#14242b" d="M-7-49h14v-13H-7zM-9-62L0-70 9-62Z"/><path d="M-4-60H4V-52H-4Z"/></g>
 <path class="birds" fill="none" stroke="#302e32" stroke-width="2.5" d="M700 240q12-3 19 5 6-11 17-11m-85 24q7-1 14 4 5-8 14-8m70-40q7-1 13 3 5-7 12-7"/>
 <path filter="url(#grain)" opacity=".19" d="M0 0H1600V900H0Z"/></svg>`;
}

function journalView({title,sky,type}){
 return [`
 body{color:var(--ink);background:var(--canvas)}
 main{position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:end;min-height:100svh;padding:8vmin 7vw}
 svg,main:before{position:absolute;inset:0;width:100%;height:100%;z-index:-2}
 main:before{content:"";background:linear-gradient(transparent 26%,#08141b99 63%,#071117c9);z-index:-1}
 .center{text-align:center}
 small{text-transform:uppercase;font-size:12px;letter-spacing:.21em}
 h1{font:${type==='italic'?'italic':'normal'} clamp(50px,9.6vw,150px)/1 var(--display);letter-spacing:-.046em;margin:12px 0 18px;text-wrap:balance}
 p{font-size:15px}
 summary{display:inline-flex;align-items:center;min-height:48px;border-bottom:1px solid;margin-top:22px;font-weight:500}
 summary:hover{color:var(--accent)}
 .return,details[open] .read,main:has([open]) header{display:none}
 details[open] .return{display:inline}
 main:has([open]){justify-content:center;background:#f6f0e5;color:#1e2a2e;text-align:left}
 details[open]{max-width:34em;margin:auto}
 details[open] summary{margin:0 0 32px}
 article p{font:normal clamp(20px,2.2vw,29px)/1.48 var(--display);margin:0 0 1em}
 @media(max-aspect-ratio:1/1){.sun{transform:translate(54px,-110px)}.birds{transform:translate(160px,-30px)}main:before{background:linear-gradient(transparent 20%,#08141b88 44%,#071117bf)}svg{width:calc(100% + 52svh);left:-52svh}main{padding-bottom:10svh}h1{font-size:15.7vw}}
 `,`<main class="${title}">${seascape(sky==='blue')}<header><small>Scotland</small><h1>The <span style="white-space:nowrap">Outer Isles</span></h1><p>Ada Moss &nbsp; · &nbsp; 6 min read</p></header><details><summary><span class="read">Read story</span><span class="return">Back to cover</span></summary><article><p>The ferry turns west. For a minute the sun rests on the rail, a bright coin rolling along the steel. Then the engine settles into its long, even note.</p><p>On the far shore a woman in a yellow coat waits beside a bicycle. She is the first person I can make out. From a mile away, it looks as though she has come to meet me.</p><small>Excerpt · Ada Moss</small></article></details></main>`];
}

function lightingView({control,shade,finish}){
 const enamel=finish==='clay'?'#bb5938':'#e7d6bd';
 return [`
 body{background:var(--canvas);color:var(--ink);font-family:var(--display)}
 main{--lamp:54%;--power:.63;--paint:${enamel};position:relative;isolation:isolate;min-height:100svh;display:grid;grid-template-columns:54% 46%;align-items:center;overflow:hidden;background:radial-gradient(ellipse at 28% 22%,#473535,transparent 70%)}
 main:has([value="25"]:checked){--power:.29}
 main:has([value="100"]:checked){--power:1}
 main:has(#power:not(:checked)){--power:0}
 .room{height:100%;position:relative;min-height:380px}
 .room:after{content:"";position:absolute;left:50%;top:43%;width:178%;height:115%;transform:translate(-50%,-40%);background:radial-gradient(ellipse at 50% 56%,#ffb752bb,transparent 58%);opacity:var(--power);z-index:-1;transition:opacity .55s}
 .shade{width:min(72%,45svh,462px);position:absolute;top:47%;left:50%;transform:translate(-50%,-100%);aspect-ratio:2.1;background:linear-gradient(100deg,#0009,transparent 25%,#ffffff26 44%,transparent 58%,#000a),var(--paint);border-radius:50% 50% 2% 2% / 100% 100% 3% 3%;box-shadow:inset 0 2px 2px #ffffff49}
 .cone .shade{border-radius:0;clip-path:polygon(37% 8%,63% 8%,100% 100%,0 100%);aspect-ratio:2.35}
 .cord{position:absolute;inset:0 auto 53% 50%;width:4px;transform:translateX(-50%);background:#120f13}
 .socket{position:absolute;left:50%;bottom:53%;width:min(14%,9svh,90px);height:min(37%,24svh,242px);transform:translateX(-50%);background:linear-gradient(90deg,#151316,#645349,#191415);border-radius:4px}
 .rim{position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);width:min(72%,45svh,462px);height:3.2%;border-radius:50%;background:#181516}
 .rim:after{content:"";display:block;height:100%;background:#fff5d6;border-radius:inherit;box-shadow:0 7px 30px #ffb146,0 0 8px #fff4bb;opacity:min(1,calc(var(--power)*1.5));transition:opacity .4s}
 .beam{position:absolute;top:47%;width:min(72%,45svh,462px);left:50%;transform:translateX(-50%);height:60%;opacity:var(--power);transition:opacity .5s}
 .beam:before{content:"";position:absolute;inset:0 -120% 0;background:radial-gradient(ellipse at top,#ffedc5 2%,#ffb85b70 34%,transparent 72%);clip-path:polygon(36% 0,64% 0,98% 100%,2% 100%)}
 .beam{filter:blur(13px)}
 section{position:relative;width:min(80%,340px);margin-left:8%}
 h1{font-size:clamp(33px,4.3vw,68px);font-weight:450;letter-spacing:-.055em;line-height:1.04}
 .switch{display:flex;align-items:center;justify-content:space-between;padding:22px 0;margin:14px 0 20px;border-bottom:1px solid #fff4df44}
 input{appearance:none;position:absolute;width:1px;height:1px;opacity:0}
 label:has(input:focus-visible){outline:2px solid #ffd996;outline-offset:3px}
 .switch:after{content:"";width:54px;height:32px;background:radial-gradient(circle at 16px,#231b1b 11px,transparent 12px),#afa293;border-radius:22px}
 .switch:has(:checked):after{background:radial-gradient(circle at 38px,#231b1b 11px,transparent 12px),#ffce88}
 .off,#power:not(:checked)~.on{display:none}
 #power:not(:checked)~.off{display:inline}
 fieldset{display:flex;border:0;gap:8px;min-width:0}
 legend{font-size:14px;margin-bottom:12px}
 fieldset label{flex:1;display:grid;place-items:center;min-height:46px;border:1px solid #fff4df61;border-radius:28px;font-variant-numeric:tabular-nums}
 fieldset label:has(:checked){color:#231b1b;background:var(--accent);border-color:transparent}
 .below{grid-template-columns:1fr;grid-template-rows:48svh auto}
 .below .room{min-height:0}
 .below .shade,.below .rim,.below .beam{width:min(68%,37svh)}
 .below .socket{height:19svh;width:7svh}
 .below section{margin:0 auto;padding-bottom:32px}
 .below h1{font-size:36px}
 .below .switch{margin-top:0;padding:14px 0}
 @media(max-width:680px){
 main,.below{grid-template-columns:1fr;grid-template-rows:minmax(222px,48svh) auto}
 .room{min-height:0}
 .shade,.rim,.beam,.below .shade,.below .rim,.below .beam{width:min(68%,37svh)}
 .socket,.below .socket{height:min(36vw,19svh);width:7svh}
 section,.below section{margin:0 auto;padding-bottom:28px}
 h1,.below h1{font-size:clamp(24px,8.7vw,38px)}
 .switch,.below .switch{margin:2px 0 16px;padding:14px 0}
 }
 `,`<main class="${control} ${shade}"><div aria-hidden="true" class="room"><div class="cord"></div><div class="socket"></div><div class="beam"></div><div class="shade"></div><div class="rim"></div></div>
 <section><h1>Studio pendant</h1><label class="switch"><input id="power" type="checkbox" role="switch" aria-label="Studio pendant power" checked><span class="on">On</span><span class="off">Off</span></label>
 <fieldset><legend>Brightness</legend>${[25,50,100].map(level=>`<label><input type="radio" name="level" value="${level}" ${level===50?'checked':''}>${level}%</label>`).join('')}</fieldset></section></main>`];
}

const productionTasks=[['Cover proofs','Mina','8 Dec'],['Photo credits','June','9 Dec'],['Final copy','Sam','10 Dec'],['Print files','Eli','11 Dec']];
function tasksView({heading,density,owner}){
 return [`
 body{background:var(--canvas);color:var(--ink);display:grid;place-items:center;min-height:100svh;padding:6vw;font-family:var(--display)}
 main{width:min(100%,940px)}
 h1{font-size:clamp(50px,7.8vw,96px);line-height:1;letter-spacing:-.058em;font-weight:500;margin-bottom:44px}
 h1 span{color:var(--accent)}
 section{border-top:2px solid}
 label{display:grid;grid-template-columns:24px 1fr 25% 70px;align-items:center;gap:16px;min-height:${density==='open'?84:64}px;border-bottom:1px solid #c7cbd5}
 input{appearance:none;border:1.5px solid #737987;border-radius:50%;width:23px;height:23px;cursor:pointer}
 input:checked{background:var(--accent);border-color:var(--accent)}
 input:checked:before{content:"";display:block;margin:4px 7px;width:5px;height:10px;border:solid white;border-width:0 2px 2px 0;transform:rotate(45deg)}
 input:checked+b{text-decoration:line-through;color:#5c6374}
 label:hover input{border-color:var(--accent);box-shadow:0 0 0 5px #224bdc12}
 b{font-weight:500;font-size:clamp(18px,2vw,25px);letter-spacing:-.035em}
 time{font:14px/1.3 ui-monospace,monospace;text-align:right}
 label span{display:flex;align-items:center;gap:9px;font-size:15px;color:#434b60}
 i{font:500 13px/28px Arial;text-align:center;width:28px;color:var(--accent);background:#e2e8ff;border-radius:50%}
 @media(min-width:880px){.rail{display:grid;grid-template-columns:30% 1fr;max-width:1100px}.rail h1{font-size:clamp(56px,6vw,76px)}.rail h1 span{display:block}}
 @media(max-width:620px){label{grid-template-columns:24px 1fr auto;gap:3px 12px;padding:12px 0}input,time{grid-row:1/3}time{grid-column:3}label span{grid-column:2;font-size:14px}i{width:20px;font-size:11px;line-height:20px}h1{margin-bottom:30px}}
 `,`<main class="${heading}"><h1>Issue <span>08</span></h1><section aria-label="Production tasks">${productionTasks.map(([task,name,due])=>`<label><input type="checkbox"><b>${task}</b><span>${owner==='monogram'?`<i aria-hidden="true">${name[0]}</i>`:''}${name}</span><time>${due}</time></label>`).join('')}</section></main>`];
}

const views={journal:journalView,light:lightingView,tasks:tasksView};
export function renderStudy(product,reply){
 if(!Object.hasOwn(views,product))throw Error('Unknown product');
 const study=studies[product],plan=parseLayoutChoices(reply,study.choices);
 const [css,body]=views[product](plan);
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${study.brand} · ${study.label}</title><style>${tokensToCSS(studyPack(product))}${baseStyles}${css}</style></head><body>${body}</body></html>`;
}
export function recordedStudy(product,recordings){
 const study=studies[product];
 const runs=recordings.runs.filter(run=>run.product===product).map(({model,draft,choice,retry,incomplete,rejectedChoice,selectionRetry})=>({
   model,retry,incomplete,constrained:!!(rejectedChoice||selectionRetry||incomplete),brand:study.brand,createdAt:recordings.createdAt,composed:true,
   conditions:{before:{html:sanitizeHTML(draft)},after:{html:renderStudy(product,choice)}}
 }));
 return {index:{models:runs.map(r=>r.model)},runs,local:true,study,referenceHTML:renderStudy(product,JSON.stringify(study.reference))};
}
