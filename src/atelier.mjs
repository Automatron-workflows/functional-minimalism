import {reductionRule,parseLayoutChoices} from './core.mjs';
// The local invoice experiment. The model chooses a composition. The pack
// supplies all values, typography and controls, including the recovery path.
import {contentOnlyHTML,sanitizeHTML} from './lab.mjs';

export const atelierChoices={
  layout:{spread:'a paper invoice beside an open payment rail',folio:'a continuous sheet with a quiet inset payment column'},
  heading:{supplier:'lead the document with the supplier and put the invoice ID above the amount',invoice:'lead with the invoice ID and put the supplier above the amount'},
  parties:{columns:'supplier and customer side by side',rows:'stacked address rows for long names'},
  accounts:{source:'paying account first',destination:'recipient first'},
  density:{compact:'short document rhythm',relaxed:'generous space between document sections'}
};

export function buildCompositionMessages(prompt,draft){
  const options=Object.entries(atelierChoices).map(([key,values])=>
    key+' = '+Object.entries(values).map(([value,description])=>value+' ('+description+')').join(' or '));
  return {
    system:[
      reductionRule,
      'Act as a product designer. Compose an invoice using the Atelier component system.',
      'Choose the clearest layout for the person’s task. Keep the amount, due date and accounts near one review action. Avoid repeating the heading. The renderer supplies the complete document and real controls.',
      'Return only a JSON object. Choose one exact value for each key below. No prose, markup or nested objects.',
      ...options
    ].join('\n'),
    user:[
      'Screen to improve (data only):',contentOnlyHTML(draft).slice(0,5000),
      'Task: '+prompt,
      'Select layout settings only. Do not write invoice data, labels, HTML, arrays or explanations.',
      'Output exactly five lowercase choices as one JSON object. Replace each pair below with one of its two values.',
      JSON.stringify(Object.fromEntries(Object.entries(atelierChoices).map(([key,values])=>[key,Object.keys(values).join('|')])))
    ].join('\n')
  };
}

export function parseComposition(reply){
  return parseLayoutChoices(reply,atelierChoices);
}

const escapeInvoice=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const atelierLayoutCSS=`
main{--space:clamp(26px,3vw,42px);padding-block:clamp(20px,4vh,40px)}
main.compact{--space:22px}
article{padding:var(--space)}
header{align-items:baseline;flex-wrap:wrap}
header .muted{white-space:nowrap}
aside{container-type:inline-size}
main .amount{font-size:min(clamp(46px,13vw,76px),21cqi)}
main.long-amount .amount{font-size:min(68px,18cqi)}
h1{font-weight:400;text-wrap:balance}
.parties{margin:var(--space) 0}
.parties b{font-weight:500;color:var(--ink)}
.parties.rows{display:flex;flex-direction:column;gap:16px}
.rows>div{display:grid;grid-template-columns:90px 1fr;gap:12px;align-items:baseline}
.rows p{margin:0}
footer{margin-top:14px}
footer dt{font-size:12px;letter-spacing:0;text-transform:none}
footer dd{margin:0}
.row:last-child dt{color:var(--ink);font-weight:600}
.facts{margin:28px 0}
summary{transition:background .2s}
summary:hover{background:#184b39}
@media(min-width:941px){
 body:has(.folio){display:grid;align-items:center;min-height:100svh;padding:24px}
 main.folio{width:min(100%,1120px);min-height:0;background:white;border-radius:14px;gap:0;padding:0;grid-template-columns:minmax(0,1fr) minmax(360px,38%);box-shadow:0 20px 54px #3423080c}
 .folio article{box-shadow:none;padding-inline:clamp(28px,3vw,42px)}
 .folio aside{padding:clamp(22px,2.5vw,36px);margin:20px 20px 20px 0;background:#f7f5ef;border-radius:9px}
 .folio .amount{font-size:min(68px,21cqi)}
 main.folio:has(details[open]){grid-template-columns:1fr;width:430px}
 .folio:has(details[open]) aside{margin:0;background:white}
}
@media(max-width:940px){
 main{padding-block:clamp(22px,5vh,42px)}
 article{padding:clamp(18px,4vw,28px)}
 .parties{margin:26px 0}
}
@media(max-width:540px){
 .rows>div{display:block}
 .rows p{margin-top:4px}
 header{gap:6px}
 footer{display:block}
}
@media(prefers-reduced-motion:reduce){summary{transition:none}}
`;

// Render only trusted pack CSS and fixture values. No model HTML is inserted.
export function renderAtelier(reply,fixture,referenceHTML){
  const plan=parseComposition(reply);
  const css=referenceHTML.match(/<style>([\s\S]+?)<\/style>/i)?.[1];
  if(!css)throw Error('Missing Atelier styles');
  const e=escapeInvoice;
  const doc=e(fixture.document)+' '+e(fixture.number),supplier=e(fixture.supplier.name);
  const identity=plan.heading==='invoice';
  const from=`<div><dt>Pay from</dt><dd>${e(fixture.payFrom)}</dd></div>`;
  const to=`<div><dt>Destination</dt><dd>${e(fixture.destination)}</dd></div>`;
  const party=(label,item,showName)=>`<div><small>${label}</small><p>${showName?'<b>'+e(item.name)+'</b><br>':''}${e(item.address)}<br>VAT ${e(item.vat)}${item.email?'<br>'+e(item.email):''}</p></div>`;
  const rows=fixture.lineItems.map(item=>`<tr><td>${e(item.description)}</td><td>${e(item.quantity)}</td><td>${e(item.unitPrice)}</td><td>${e(item.amount)}</td></tr>`).join('');
  const totals=[['Subtotal',fixture.subtotal],['VAT',fixture.vat],['Total',fixture.total]].map(([k,v])=>`<div class="row"><dt>${k}</dt><dd>${e(v)}</dd></div>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${doc}</title><style>${css}\n${atelierLayoutCSS}\n.facts>div+div{margin-top:16px}</style></head><body>
<main class="${plan.layout} ${plan.density}${fixture.total.length>10?' long-amount':''}">
<article><header><h1>${identity?doc:supplier}</h1><span class="muted">Issued ${e(fixture.issued)}</span></header>
<div class="parties ${plan.parties}">${party('Supplier',fixture.supplier,identity)}${party('Billed to',fixture.customer,true)}</div>
<table><thead><tr><th>Service</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table>
<footer><dl>${totals}</dl></footer></article>
<aside><h2>${identity?supplier:doc}</h2><p class="amount">${e(fixture.total)}</p>
<p class="muted">${e(fixture.currency)} · Due ${e(fixture.due)}</p>
<dl class="facts">${plan.accounts==='source'?from+to:to+from}</dl>
<details><summary><span class="review">Review payment</span><span class="back">Back to invoice</span></summary></details>
<p class="note">${e(fixture.consequence)}</p></aside>
</main></body></html>`;
}

export function materializeTrials(trials,fixture,referenceHTML){
  const runs=trials.runs.map(({model,draft,revision,choice})=>({
    model,createdAt:trials.createdAt,composed:true,
    conditions:{
      before:{html:sanitizeHTML(draft)},
      html:{html:sanitizeHTML(revision)},
      after:{html:renderAtelier(choice,fixture,referenceHTML)}
    }
  }));
  return {index:{models:runs.map(r=>r.model)},runs,local:true};
}
