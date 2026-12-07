import {reductionRule,reduceSurface,compositionScope} from './core.mjs';

export const products={
 timer:{label:'Timer',brand:'Minute',goal:'Set a kitchen timer, start it, pause, resume and reset.',
  system:'Warm porcelain, black tabular time, a vermilion start key. A calibrated dial shows remaining time.',
  object:'Dial',facts:'5 min initially. Adjustable from 1 to 60 min. Keep minutes and seconds readable.',
  title:'Kitchen timer',guide:'Choose a duration and press Start.',repeat:'Timer controls'},
 shop:{label:'Shop',brand:'Still',goal:'Choose the width of a lounge chair and review the price before ordering.',
  system:'Quiet furniture catalogue. Warm daylight studio photograph, oat linen, natural oak, graphite Swiss type.',
  object:'Chair photograph',facts:'Alder lounge. Oak and linen. 72 cm €840 or 82 cm €980. Delivery included. Review only.',
  title:'Product details',guide:'Choose your preferred width to review the order.',repeat:'Select your size'},
 stay:{label:'Stay',brand:'Havn',goal:'Compare available dates for two people at a cabin and review the stay.',
  system:'Nordic lakeside retreat. Forest photograph, parchment, pine ink, book serif titles and restrained controls.',
  object:'Cabin photograph',facts:'Larch House, two guests, two nights. 7 to 9 May 2027 €360 or 14 to 16 May 2027 €420 total. Review only.',
  title:'Plan your stay',guide:'Choose available dates to review your stay.',repeat:'Available dates'}
};

// A grammar for arranging product primitives. Only controlled trials choose
// a complete preset. Open trials independently compose each property.
export const compositionFields={
 position:['left','right','above'],share:['42','50','58','66'],
 align:['start','center'],size:['small','medium','large'],gap:['16','24','32','40'],
 order:['identity price options','identity options price','price identity options'],
 border:['none','rule','card'],heading:['omit','show'],instructions:['omit','show'],
 subtitle:['omit','show'],emphasis:['action','all']
};
export const approvedLayouts={
 spread:['left','58','start','large','32','identity price options','none','omit','omit','omit','action'],
 reverse:['right','50','start','medium','24','identity options price','rule','omit','omit','omit','action'],
 poster:['above','50','center','medium','16','identity price options','none','omit','omit','omit','action']
};
export const trialSeeds=[11,37,83];
export const trialModes=['standard','free','controlled'];
// For these three tasks the name, state, value and controls are supplied.
// Keep the seven layout decisions open. Other products define their own scope.
const scope=compositionScope(compositionFields,{
 heading:['omit'],instructions:['omit'],subtitle:['omit'],border:['none','rule'],emphasis:['action']
});
export function scopedRequest(id){
 if(!Object.hasOwn(products,id))throw Error('Unknown product');
 const p=products[id],fields=scope.fields;
 return {
  system:'You are a product designer. Respond with a single JSON composition using one value per key.',
  user:[p.goal,p.system,p.facts,reductionRule,
   'Arrange the '+p.object+' and one group of controls. The host supplies the identity, price or state, options, action and behavior.',
   'Choose object position and percentage share, alignment, title size, spacing, reading order and whether a divider helps the options.',
   JSON.stringify(fields)].join('\n'),fields
 };
}
export function trialRequest(id,mode){
 if(!Object.hasOwn(products,id)||!trialModes.includes(mode))throw Error('Unknown product or mode');
 const p=products[id],controlled=mode==='controlled';
 const fields=controlled?{layout:Object.keys(approvedLayouts)}:compositionFields;
 const common=[p.goal,p.system,p.facts,
  'The host supplies the same artwork, facts, native controls and state in each design. Compose the screen.',
  'Object: '+p.object+'. Identity, current value or total, options and the action are required.',
  controlled?'Choose spread (object on left), reverse (object on right), or poster (object above controls).':
  `Position the object relative to controls. Share is its percentage of the layout. Choose alignment, type size, gap, reading order and border. Optional heading: "${p.title}". Optional instructions: "${p.guide}". Optional subtitle: "${p.repeat}". Emphasize the primary action or all controls.`
 ];
 if(mode!=='standard')common.push(reductionRule);
 if(mode==='free')common.push(
  'The product already has its name, value, labeled choices and action. There is one group. No other text is required.',
  'Default heading, instructions and subtitle to omit. Default border to none and emphasis to action. Only override a default to solve a missing need. Design through the position, proportion, alignment, reading order, size and spacing.'
 );
 return {system:'You are a product designer. Respond with a single JSON composition using one value per key.',user:common.join('\n')+'\n'+JSON.stringify(fields),fields};
}

export function decodePlan(mode,raw){
 if(mode==='scoped')return scope.bind(raw);
 if(![...trialModes,'original'].includes(mode))throw Error('Unknown mode');
 const value=JSON.parse(raw);
 const fields=mode==='controlled'?{layout:Object.keys(approvedLayouts)}:compositionFields;
 if(!value||Object.keys(fields).length!==Object.keys(value).length||
    Object.entries(fields).some(([k,list])=>!list.includes(value[k])))throw Error('Unsupported composition');
 return mode==='controlled'?Object.fromEntries(Object.keys(compositionFields).map((key,i)=>[key,approvedLayouts[value.layout][i]])):value;
}


export function subtractPlan(raw){
 const plan=decodePlan('free',raw);
 const regions=['identity','price','options','action','object'].map(id=>({id,kind:'essential',serves:[id]}));
 const candidates={heading:['identity'],instructions:['options','action'],subtitle:['options']};
 for(const [id,serves] of Object.entries(candidates))if(plan[id]==='show')regions.push({id,serves,kind:'optional'});
 const audit=reduceSurface(regions,['identity','price','options','action','object']);
 const edits=audit.removed.slice();
 for(const {id} of edits)plan[id]='omit';
 if(plan.border==='card'){
  edits.push({id:'border',reason:'A single group needs no enclosing card'});
  plan.border='none';
 }
 if(plan.emphasis==='all'){
  edits.push({id:'emphasis',reason:'Only the primary action needs emphasis'});
  plan.emphasis='action';
 }
 return {plan,edits};
}
