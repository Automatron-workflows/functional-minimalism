export const preferenceOptions={
 density:['More breathing room','Keep related facts closer'],
 typography:['Stronger type contrast','Quieter type contrast'],
 composition:['Asymmetric balance','Centered balance'],
 color:['Restrained color','Expressive color'],
 imagery:['More prominent imagery','More prominent information'],
 restraint:['Less decoration','Keep distinctive details'],
 interaction:['More explicit controls','Quieter controls']
};
export function preferenceRules(votes,brand,scope='demo'){
 const traits=new Map();
 for(const vote of votes){
  if(vote.scope!==scope||vote.brand!==brand||!vote.accepted||!['standard','free'].includes(vote.choice))continue;
  const match=Object.entries(preferenceOptions).find(([,values])=>values.includes(vote.rule));
  if(match)traits.set(match[0],{brand,scope,rule:vote.rule,accepted:true,source:vote.id});
 }
 return [...traits.values()];
}
export function calibrationPairs(galleries){
 const pairs=[];
 for(const gallery of galleries){
  for(const run of gallery.runs){
   const {before,after,first}=run.conditions;
   for(const row of [after,first]){
    if(!row||row.raw===before.raw||pairs.some(p=>p.standard===before.html&&p.free===row.html))continue;
    pairs.push({product:before.task,model:run.model.id,seed:before.seed,mode:'calibration-'+row.pass+'-'+(row.round??row.variant??0),
     standard:before.html,free:row.html,untrusted:true,revision:before.revision});
   }
  }
 }
 // Interleave categories, then prefer different models over additional revisions.
 const unique=[],extras=[];
 for(const p of pairs)(unique.some(o=>o.product===p.product&&o.model===p.model)?extras:unique).push(p);
 // Offset each product so all ten models appear before the 24-pair cutoff.
 const products=[...new Set(unique.map(p=>p.product))];
 const groups=products.map((product,i)=>{
  const primary=unique.filter(p=>p.product===product);
  const start=Math.floor(i*primary.length/products.length);
  return [...primary.slice(start),...primary.slice(0,start),...extras.filter(p=>p.product===product)];
 });
 const deck=[];
 while(deck.length<24&&groups.some(g=>g.length)){
  for(const group of groups)if(group.length&&deck.length<24)deck.push(group.shift());
 }
 return deck;
}
