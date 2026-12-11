import {reviewDesign,judgmentContext} from './judgment.mjs';
// Pure, browser-compatible contracts and checks. No model or service dependency.
const keyPattern = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const strings = value => Array.isArray(value) && value.every(text);
const unique = values => new Set(values).size === values.length;
export function invariant(condition, message) { if (!condition) throw new Error(message); }

export function validatePack(pack) {
  invariant(object(pack) && pack.schema === 'design-harness.pack/1', 'Unsupported pack schema');
  invariant(keyPattern.test(pack.id ?? ''), 'Pack id must be a lowercase slug');
  invariant(text(pack.name) && /^\d+\.\d+\.\d+$/.test(pack.version ?? ''), 'Pack name/version required');
  invariant(object(pack.source) && ['synthetic', 'repository', 'figma', 'export'].includes(pack.source.kind) && text(pack.source.reference), 'Pack source and provenance required');
  invariant(object(pack.tokens) && Object.keys(pack.tokens).length > 0, 'At least one token required');
  invariant(strings(pack.principles) && pack.principles.length > 0, 'Design principles required');
  invariant(Array.isArray(pack.components) && pack.components.length > 0, 'Component registry required');
  const names = [];
  for (const component of pack.components) {
    invariant(object(component) && /^[A-Z][A-Za-z0-9]*$/.test(component.name ?? ''), 'Invalid component name');
    invariant(text(component.source) && text(component.export), `${component.name}: source and export required`);
    invariant(strings(component.variants) && component.variants.length && unique(component.variants), `${component.name}: unique variants required`);
    invariant(strings(component.states) && component.states.length && strings(component.rules), `${component.name}: states and rules required`);
    names.push(component.name);
  }
  invariant(unique(names), 'Duplicate component name');
  const patterns = pack.patterns ?? [];
  invariant(Array.isArray(patterns), 'Pack patterns must be an array');
  const patternNames = [];
  for (const pattern of patterns) {
    invariant(object(pattern) && keyPattern.test(pattern.id ?? ''), 'Invalid pattern id');
    invariant(text(pattern.object) && strings(pattern.structure) && pattern.structure.length && strings(pattern.rules) && pattern.rules.length, `${pattern.id}: pattern object, structure and rules required`);
    patternNames.push(pattern.id);
  }
  invariant(unique(patternNames), 'Duplicate pattern id');
  if(pack.choices!==undefined)validateChoices(pack.choices);
  resolveTokens(pack.tokens);
  return pack;
}

export function resolveTokens(tokens) {
  const result = Object.create(null);
  const visiting = new Set();
  function resolve(name) {
    invariant(Object.hasOwn(tokens, name), `Missing token: ${name}`);
    if (Object.hasOwn(result, name)) return result[name];
    invariant(keyPattern.test(name), `Unsafe token name: ${name}`);
    invariant(!visiting.has(name), `Token cycle: ${name}`);
    const token = tokens[name];
    invariant(object(token) && text(token.type), `Invalid token: ${name}`);
    visiting.add(name);
    const alias = typeof token.value === 'string' && token.value.match(/^\{([^{}]+)\}$/);
    let value = alias ? resolve(alias[1]) : token.value;
    if (alias) invariant(tokens[alias[1]].type === token.type, `Token type mismatch: ${name}`);
    const valid = {
      color: v => typeof v === 'string' && /^(#[0-9a-f]{3,8}|transparent|currentColor)$/i.test(v) && (!v.startsWith('#') || [4,5,7,9].includes(v.length)),
      dimension: v => typeof v === 'string' && /^(0|\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw))$/.test(v),
      duration: v => typeof v === 'string' && /^\d+(?:\.\d+)?m?s$/.test(v),
      number: v => typeof v === 'number' && Number.isFinite(v),
      font: v => typeof v === 'string' && /^[a-zA-Z0-9 ,"'\-]+$/.test(v),
    }[token.type];
    invariant(valid && valid(value), `Unsupported or unsafe ${token.type} value for ${name}`);
    visiting.delete(name); result[name] = value; return value;
  }
  Object.keys(tokens).forEach(resolve);
  const cssNames = Object.keys(tokens).map(name => name.replaceAll('.', '-'));
  invariant(unique(cssNames), 'Token names collide after CSS normalization');
  return result;
}

export function tokensToCSS(pack, selector = ':root') {
  validatePack(pack);
  invariant(/^(:root|\[data-theme="[a-z-]+"\])$/.test(selector), 'Unsupported CSS selector');
  const tokens = resolveTokens(pack.tokens);
  return `/* Generated from ${pack.id}@${pack.version}; do not hand edit. */\n${selector} {\n${Object.entries(tokens).map(([name,value]) => `  --${name.replaceAll('.', '-')}: ${value};`).join('\n')}\n}\n`;
}

export function validateContract(contract) {
  invariant(object(contract) && contract.schema === 'design-harness.screen/1', 'Unsupported screen schema');
  for (const field of ['id', 'project', 'goal', 'object', 'primaryAction', 'composition']) invariant(text(contract[field]), `Screen ${field} required`);
  invariant(keyPattern.test(contract.id) && keyPattern.test(contract.project),'Screen and project identifiers must be lowercase slugs');
  invariant(strings(contract.essential) && contract.essential.length && unique(contract.essential), 'Unique essential information IDs required');
  invariant(strings(contract.states) && contract.states.includes('ready') && unique(contract.states), 'Unique states including ready required');
  invariant(Array.isArray(contract.viewports) && contract.viewports.length > 0 && unique(contract.viewports) && contract.viewports.every(v => Number.isInteger(v) && v >= 280), 'Unique viewport widths required');
  invariant(strings(contract.components) && unique(contract.components), 'Component names required');
  invariant(Number.isInteger(contract.maxPrimaryActions) && contract.maxPrimaryActions >= 1, 'Primary-action limit required');
  if(contract.outcome!==undefined)invariant(text(contract.outcome),'Expected a visible outcome');
  if(contract.explanationBudget!==undefined)invariant(Number.isInteger(contract.explanationBudget)&&contract.explanationBudget>=0,'Explanation budget must be a nonnegative integer');
  if(contract.pattern!==undefined)invariant(keyPattern.test(contract.pattern),'Screen pattern must be a lowercase slug');
  if(contract.consequential) invariant(contract.states.includes('confirmation') && contract.essential.includes('consequence'), 'Consequential actions require confirmation and consequence information');
  if(contract.information!==undefined){
    invariant(Array.isArray(contract.information),'Expected information list');
    for(const item of contract.information)invariant(object(item)&&text(item.id)&&['primary','secondary','supporting'].includes(item.priority)&&text(item.placement)&&text(item.purpose)&&[undefined,true,false].includes(item.repeat),'Invalid information decision');
    invariant(unique(contract.information.map(item=>item.id)),'Duplicate information decision');
  }
  if(contract.essentialByState!==undefined){
    invariant(object(contract.essentialByState),'State information must be an object');
    for(const [state,ids] of Object.entries(contract.essentialByState))invariant(contract.states.includes(state)&&strings(ids)&&unique(ids),'State information must name declared states and unique IDs');
  }
  if(contract.restraint!==undefined){
    const policy=contract.restraint;
    invariant(object(policy)&&object(policy.actions)&&Object.keys(policy.actions).length===contract.states.length,'Declare action scope for every state');
    for(const state of contract.states){
      const ids=policy.actions[state];
      invariant(strings(ids)&&unique(ids)&&ids.every(id=>/^[a-zA-Z][\w.-]*(?::[\w.-]+|:\*)?$/.test(id)),'Expected scoped action IDs for '+state);
    }
    if(policy.instances!==undefined){
      invariant(object(policy.instances),'Expected repeated action rules by state');
      for(const [state,exceptions] of Object.entries(policy.instances)){
        invariant(contract.states.includes(state)&&object(exceptions),'Unknown repeated action state');
        for(const [id,rule] of Object.entries(exceptions)){
          invariant(policy.actions[state].includes(id)&&!id.endsWith(':*'),'Unknown repeated action');
          invariant(rule==='rows'||(strings(rule)&&rule.length>0&&unique(rule)),'Provide distinct approved names or row identities');
        }
      }
    }
    for(const key of ['nested','navigation'])if(policy[key]!==undefined)invariant(Number.isInteger(policy[key])&&policy[key]>=0,'Invalid '+key+' allowance');
    if(policy.introduction!==undefined)invariant(typeof policy.introduction==='boolean','Invalid introduction allowance');
    if(policy.nested||policy.navigation||policy.introduction)invariant(text(policy.reason),'Explain why the exception serves the task');
  }
  if(contract.surface!==undefined){
    const surface=contract.surface;
    invariant(object(surface)&&Array.isArray(surface.features)&&Array.isArray(surface.controls),'Surface features and controls required');
    invariant(unique(surface.features.map(f=>f.id))&&unique(surface.controls.map(c=>c.id)),'Duplicate surface identifiers');
    invariant(surface.features.some(f=>f.placement==='primary'),'Surface needs a primary task feature');
    for(const f of surface.features)invariant(keyPattern.test(f.id??'')&&text(f.reason)&&['primary','secondary','omit'].includes(f.placement),'Every feature needs an ID, placement and task reason');
    for(const c of surface.controls){
      invariant(keyPattern.test(c.id??'')&&text(c.label)&&['text','icon'].includes(c.presentation),'Every control needs a meaningful label and presentation');
      invariant(strings(c.states)&&c.states.length&&unique(c.states)&&c.states.every(s=>contract.states.includes(s)),'Control states must be declared by the screen');
      invariant(c.risk===undefined||['ordinary','consequential'].includes(c.risk),'Unknown control risk');
      if(c.presentation==='icon')invariant(text(c.familiarity)&&c.risk!=='consequential','Icon-only controls need a familiarity rationale; consequential actions need text');
    }
    if(surface.regionsByState!==undefined){
      invariant(object(surface.regionsByState),'Expected region plans by state');
      for(const [state,plan] of Object.entries(surface.regionsByState)){
        invariant(contract.states.includes(state)&&object(plan),'Unknown region state');
        const result=reduceSurface(plan.regions,plan.required);
        invariant(result.status==='pass','Uncovered tasks in '+state+': '+result.missing.join(', '));
      }
    }
    if(surface.maxVisibleFeatures!==undefined)invariant(Number.isInteger(surface.maxVisibleFeatures)&&surface.maxVisibleFeatures>=1,'Visible feature limit must be positive');
  }
  return contract;
}

function surfaceBrief(contract){
  const stateRules=Object.entries(contract.essentialByState??{}).map(([state,ids])=>`${state}: preserve ${ids.join(', ')}`);
  if(!contract.surface)return stateRules.length?`State information: ${stateRules.join('; ')}`:'';
  const {features,controls,maxVisibleFeatures}=contract.surface;
  return ['Surface decisions:',...features.map(f=>`${f.placement}: ${f.id} — ${f.reason}`),
    ...controls.map(c=>`${c.id}: ${c.presentation} "${c.label}" in ${c.states.join('/')} ${c.familiarity?`(${c.familiarity}; verify with people)`:''}`),
    ...Object.entries(contract.surface.regionsByState??{}).map(([state,plan])=>{
      const result=reduceSurface(plan.regions,plan.required);
      return `${state} visible data-region markers: ${result.keep.join(', ')}. Omit other regions.`;
    }),
    ...stateRules,...(maxVisibleFeatures?[`Visible feature limit: ${maxVisibleFeatures}.`]:[]),
    'Make the object and action apparent through composition. Remove duplicate introductions first. Keep useful labels, values, units, feedback and recovery. Never replace visible labels with tooltips to meet a text budget.'
  ].join('\n');
}

export function validateMemory(memory) {
  invariant(object(memory) && memory.schema === 'design-harness.memory/1' && Array.isArray(memory.decisions), 'Unsupported memory schema');
  invariant(unique(memory.decisions.map(d => d.id)), 'Duplicate decision id');
  for(const d of memory.decisions) {
    invariant(text(d.id) && ['global','pack','project','screen'].includes(d.scope) && text(d.target), 'Decision scope and target required');
    invariant(['proposed','accepted','rejected'].includes(d.status) && text(d.rule) && text(d.reason) && text(d.createdAt), 'Decision status, rule, reason and date required');
    invariant(d.scope !== 'global' || d.target === '*', 'Global decisions must target *');
    if(d.scope==='screen')invariant(d.target.split('/').length===2 && d.target.split('/').every(x=>keyPattern.test(x)),'Screen decisions target project-id/screen-id');
    if(d.supersedes) {
      const previous = memory.decisions.find(p=>p.id===d.supersedes);
      invariant(previous && previous.id !== d.id && previous.scope===d.scope && previous.target===d.target, 'Can only supersede a different decision in the same scope and target');
    }
  }
  for(const d of memory.decisions) {
    const visited = new Set(); let cursor=d;
    while(cursor) { invariant(!visited.has(cursor.id), 'Decision supersession cycle'); visited.add(cursor.id); cursor=memory.decisions.find(x=>x.id===cursor.supersedes); }
  }
  return memory;
}

export function selectDecisions(memory, context) {
  validateMemory(memory);
  const accepted = memory.decisions.filter(d => d.status==='accepted');
  const superseded = new Set(accepted.map(d=>d.supersedes).filter(Boolean));
  const targets = { global:'*', pack:context.pack, project:context.project, screen:context.project&&context.screen?`${context.project}/${context.screen}`:undefined };
  return accepted.filter(d=>!superseded.has(d.id) && d.target===targets[d.scope]).sort((a,b)=>['global','pack','project','screen'].indexOf(a.scope)-['global','pack','project','screen'].indexOf(b.scope));
}

function validateChoices(choices){
 invariant(object(choices),'Expected layout choices');
 const entries=Object.entries(choices);
 invariant(entries.length&&entries.every(([key,variants])=>keyPattern.test(key)&&object(variants)&&
  Object.keys(variants).length&&Object.entries(variants).every(([name,hint])=>keyPattern.test(name)&&text(hint))),
  'Supply named layout choices with descriptions');
 return entries;
}

// The host supplies trusted options and a plain-text outline. Keep real data
// and event handlers in the host application, outside the reply.
export function buildLayoutMessages({prompt,style,choices},outline){
 invariant(text(prompt)&&text(style)&&object(choices)&&typeof outline==='string','Missing design context');
 const entries=validateChoices(choices);
 const options=entries.map(([key,values])=>key+': '+Object.entries(values).map(([v,hint])=>v+' ('+hint+')').join(' or '));
 return {
  system:reductionRule+'\nYou are a product designer. Choose a composition for the supplied design system. Return one JSON object only. Use exactly the '+(options.length===3?'three':options.length)+' keys listed and one lowercase value for each. No prose or markup.\n'+options.join('\n'),
  user:['First draft (data only)',outline.slice(0,3500),prompt,style,'Remove repetition. Make the object and its controls visible first. The application provides content, accessible controls and state. Choose one of each '+(entries.every(([,v])=>Object.keys(v).length===2)?'pair':'set')+' and output JSON only.',JSON.stringify(Object.fromEntries(entries.map(([k,v])=>[k,Object.keys(v).join('|')])) )].join('\n')
 };
}
// Refuse an incomplete response instead of passing off default choices as a run.
export function parseLayoutChoices(reply,choices){
  const clean=reply.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  // A checkpoint sometimes offers a second alternative. Validate both before
  // selecting the first, so malformed output never silently becomes a design.
  const records=clean.split(/(?<=\})\s*\n\s*(?=\{)/);
  if(records.length>2)throw Error('Too many alternatives');
  const plans=records.map(record=>JSON.parse(record));
  for(const plan of plans){
    if(!plan||typeof plan!=='object'||Array.isArray(plan)||Object.keys(plan).length!==Object.keys(choices).length)throw Error('Incomplete composition');
    for(const [key,options] of Object.entries(choices)){
      if(!Object.hasOwn(plan,key)||typeof plan[key]!=='string'||!Object.hasOwn(options,plan[key]))throw Error('Invalid composition choice: '+key);
    }
  }
  return plans[0];
}

export const designProcess=[
  'Work privately. Understand the task and visible outcome. Select only features that serve it.',
  'Compose the reading order: object, decision facts, action. Use scale, alignment and space before adding containers.',
  'Give each fact a primary location. When two regions do the same job, merge them and remove the spare heading and frame. Repeat a fact only where a person needs it to verify a decision. Preserve useful labels, units, permissions, consequences and recovery.',
  'Express this brand through its type, density, imagery and motion. Check the narrowest layout with real values. The object, action and outcome should be clear without introductory copy.'
].join(' ');

export const visualJudgment='Judge the silhouette at a glance. Choose a relationship between the object and the action that expresses this specific product. Check the narrow view. Use the fewest competing edges that preserve the grouping.';

export const reductionRule='Start with the smallest usable version. Keep the brief private. Begin with the object, the facts needed to decide and the direct action. Default every extra to absent. Add it only if its removal breaks the task, understanding, access, recovery or a specific approved brand requirement. Give each purpose one home. Subtract repeated copy and its wrapper. Preserve meaningful content, labels, units, consequences and state. Stop once the task works.';

function designContext(pack,contract){
  const references=Array.isArray(pack.source.references)?pack.source.references.filter(r=>typeof r==='string'):[];
  const tokens=Object.entries(pack.tokens);
  const resolved=resolveTokens(pack.tokens);
  const examples=new Map();
  for(const [key,token] of tokens)if(!examples.has(token.type))examples.set(token.type,key);
  // Include type, spacing and the action color even when the palette was declared first.
  const landmarks=[/accent|primary|brand/i,/space|spacing|gap|gutter/i,/display|heading/i,/canvas|background/i,/ink|foreground|text/i];
  const keys=Object.keys(pack.tokens);
  const names=[...new Set([...examples.values(),...landmarks.map(re=>keys.find(key=>re.test(key))).filter(Boolean),...keys])].slice(0,12);
  return [
    contract.outcome?`Visible outcome: ${contract.outcome}`:'Define a visible success state before building.',
    reductionRule,
    ...(contract.restraint?.instances?['One control per exact action ID. Repeated controls require the listed names or a unique data-item-id per row. Mark the primary control itself. Exceptions by state: '+JSON.stringify(contract.restraint.instances)]:[]),
    ...(contract.restraint?['Strict review. Mark the main object data-object. Bind every visible control via data-action or data-control. Bind metrics to approved data-fact or data-essential IDs. Required action IDs per state (* is a row ID): '+JSON.stringify(contract.restraint.actions)+'. No extra actions, navigation, nested frames or introductory copy.'+(contract.restraint.reason?' Approved exceptions: '+JSON.stringify(contract.restraint):'')]:[]),
    ...(pack.choices?['Use only these layout options. Bind values and controls in the application. '+JSON.stringify(pack.choices)]:[]),
    designProcess,visualJudgment,
    'Compare with the original at every width. Preserve its strongest feature. Group facts by role and importance. Test the action and recovery. Keep a working original on a tie. A redesign earns its place only through a visible gain in clarity, character or usability.',
    ...(contract.information??[]).map(i=>`${i.priority} ${i.id} (${i.placement}): ${i.purpose}${i.repeat?' (repeat when useful)':''}`),
    ...(references.length?[`Check local references for approval: ${references.join(', ')}`]:[]),
    `Use ${pack.id} tokens from the pinned pack. ${names.map(key=>key+'='+resolved[key]).join(', ')}`
  ].join('\n');
}

export function composeBrief(pack, contract, memory={schema:'design-harness.memory/1',decisions:[]}, options={}) {
  validatePack(pack); validateContract(contract);
  const components=contract.components.map(name=>{ const c=pack.components.find(c=>c.name===name); invariant(c, `Unknown contract component: ${name}`); return c; });
  const pattern=contract.pattern?(pack.patterns??[]).find(p=>p.id===contract.pattern):null;
  invariant(!contract.pattern||pattern,`Unknown contract pattern: ${contract.pattern}`);
  const decisions=selectDecisions(memory,{pack:pack.id,project:contract.project,screen:contract.id});
  const context=judgmentContext({contract,brand:pack.id,references:options.references??pack.source.references??[],preferences:options.preferences});
  const guidance=[...context.references.map(r=>r.principle),...context.preferences];
  if(options.compact)return [
    `# ${contract.id} | ${pack.id}@${pack.version}`,
    `Task: ${contract.goal}\nObject: ${contract.object}\nAction: ${contract.primaryAction}\nLayout: ${contract.composition}${pattern?`\nPattern: ${pattern.id} (${pattern.object}) · ${pattern.structure.join(" → ")}`:''}`,
    `Preserve: ${contract.essential.join('; ')}`,
    designContext(pack,contract),...guidance,
    ...(surfaceBrief(contract)?[surfaceBrief(contract)]:[]),
    `Rules:\n${[...pack.principles,...(pattern?.rules??[])].join('\n')}`,
    `Components:\n${components.map(c=>`${c.name}=${c.source}#${c.export} [${c.variants.join('|')}] ${c.rules.join(' ')}`).join('\n')}`,
    ...(decisions.length?[`Accepted:\n${decisions.map(d=>`${d.scope}:${d.target}: ${d.rule} (${d.reason})`).join('\n')}`]:[]),
    `Verify: ${contract.viewports.join('/')}px; ${contract.states.join(', ')}. Exercise the task, keyboard, focus, contrast, enlarged text and reduced motion. Capture evidence; repair up to three passes, then report limits. Current instructions and task requirements override older preferences. Preserve function, access and consequences.`
  ].join('\n\n')+'\n';
  return [
    `# ${contract.id} · ${pack.name} ${pack.version}`,
    `Goal: ${contract.goal}\nObject: ${contract.object}\nPrimary action: ${contract.primaryAction}\nComposition: ${contract.composition}${pattern?`\nPattern: ${pattern.id} (${pattern.object})`:''}`,
    `## Preserve\n${contract.essential.map(x=>`- ${x}`).join('\n')}`,
    designContext(pack,contract),
    ...(surfaceBrief(contract)?[`## Interface decisions\n${surfaceBrief(contract)}`]:[]),
    ...(pattern?[`## Composition pattern\n${pattern.structure.map(x=>`- ${x}`).join('\n')}\n${pattern.rules.map(x=>`- ${x}`).join('\n')}`]:[]),
    `## Design judgment\n${[...pack.principles,...guidance].map(x=>`- ${x}`).join('\n')}`,
    `## Components\n${components.map(c=>`- ${c.name}: ${c.source} → ${c.export}; variants: ${c.variants.join(', ')}. ${c.rules.join(' ')}`).join('\n')}`,
    `## Accepted decisions\n${decisions.length?decisions.map(d=>`- [${d.scope}:${d.target}] ${d.rule} Reason: ${d.reason}`).join('\n'):'No accepted scoped decisions yet.'}`,
    `## Evidence before delivery\nRender ${contract.viewports.join(', ')}px widths. Exercise: ${contract.states.join(', ')}. Keep essential information visible in ready and confirmation states. Check keyboard, focus, contrast, enlarged text, and reduced motion. Record actual evidence; a model opinion is not a test.`,
    '## Work loop\nBuild → render → interact → inspect → repair. At most three repair passes before reporting unresolved findings. Current user instructions and the screen contract take priority over older taste preferences. Never trade function, accessibility, or consequences for fewer words.',
  ].join('\n\n')+'\n';
}

// Only high-confidence structural failures block delivery. Isolated wording
// and similarity signals remain advisory in reviewCopy.
export function auditRestraint(snapshot,contract={}){
  const findings=[];
  const plan=contract.surface?.regionsByState?.[snapshot.state];
  if(plan){
    const {keep}=reduceSurface(plan.regions,plan.required);
    if(!strings(snapshot.regions))findings.push({severity:'error',code:'missing-region-evidence',message:'Capture visible data-region markers.'});
    else{
      const seen=new Set();
      for(const id of snapshot.regions){
        if(!keep.includes(id)||seen.has(id))findings.push({severity:'error',code:'extra-region',message:'Remove or justify region '+id});
        seen.add(id);
      }
      for(const id of keep)if(!seen.has(id))findings.push({severity:'error',code:'missing-region',message:'Restore region '+id});
    }
  }
  const allowed=new Set((contract.information??[]).filter(i=>i.repeat).map(i=>i.id));
  const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const labels=new Set(),sections=new Set();
  let privateInstruction=false;
  for(const item of snapshot.copy??[]){
    if(!item||!text(item.text)||allowed.has(item.id)||item.protected)continue;
    const phrase=normalize(item.text);
    if(item.role==='heading'&&['object','decision facts','primary action','action','visible outcome','outcome','screen contract','essential information','design judgment'].includes(phrase))labels.add(phrase);
    if(['heading','explanation','lead'].includes(item.role)&&
       /^(?:work privately understand the task|select only features that serve it|compose the reading order|keep the brief private|never print its headings|default every extra to absent|give each purpose one home|subtract repeated copy and its wrapper)/.test(phrase))privateInstruction=true;
  }
  if(privateInstruction||labels.size>=3||labels.has('decision facts')&&labels.size>=2){
    findings.push({severity:'error',code:'visible-brief',message:'The screen displays planning instructions. Remove the scaffolding and keep the actual task, values and controls.'});
  }
  invariant(snapshot.sections===undefined||strings(snapshot.sections),'Invalid section evidence');
  for(const section of snapshot.sections??[]){
    const key=section.normalize('NFKC').replace(/\s+/g,' ').trim();
    if(!key)continue;
    if(sections.has(key)){
      findings.push({severity:'error',code:'duplicate-section',message:'Two visible sections repeat the same heading and content. Merge them or mark a required verification fact in the contract.'});
      break;
    }
    sections.add(key);
  }
  return findings;
}

// Compare visible wording within a single state. Never rewrite the copy.
// A repeated control in a list is expected. A heading echoing it deserves review.
function reviewCopy(contract,snapshot,add){
  const permitted=new Set((contract.information??[]).filter(i=>i.repeat).map(i=>i.id));
  invariant(snapshot.otherFacts===undefined||strings(snapshot.otherFacts),'Invalid fact evidence');
  const counts=new Map();
  for(const id of [...snapshot.essential,...(snapshot.otherFacts??[])])counts.set(id,(counts.get(id)??0)+1);
  for(const [id,count] of counts)if(!permitted.has(id)&&count>1){
    add('warning','repeated-fact',`Review repeated ${id} within ${snapshot.state}. Keep necessary decision context.`);
  }
  if(snapshot.introBeforeObject===true&&!contract.restraint?.introduction)add('warning','intro-before-object','An explanation precedes the primary object. Check whether the object and its controls can lead.');
  invariant(snapshot.copy===undefined||Array.isArray(snapshot.copy),'Invalid copy evidence');
  const seen=new Map(),reported=new Set();
  const filler=new Set(['the','your','our','this','that','please','you','can','here','for','and','with','from']);
  let previous;
  for(const item of snapshot.copy??[]){
    const adjacent=previous;
    previous=undefined;
    invariant(object(item)&&text(item.text)&&['heading','explanation','control','lead'].includes(item.role),'Invalid copy evidence');
    if(item.protected||permitted.has(item.id))continue;
    const normalized=item.text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    if(!normalized)continue;
    const terms=new Set(normalized.split(' ').filter(w=>w.length>2&&!filler.has(w)));
    const local=item.role==='lead';
    if(local&&adjacent?.role!=='heading')continue;
    const exact=local?(adjacent.normalized===normalized?adjacent:null):seen.get(normalized);
    if(exact){
      if(item.role==='control'&&exact.role==='control')continue;
      const code=item.role==='heading'&&exact.role==='heading'?'redundant-heading':'duplicate-copy';
      const key=code+' '+normalized;
      if(!reported.has(key))add('warning',code,`Review repeated wording: ${item.text}`);
      reported.add(key);
    }else if(terms.size>=2){
      for(const entry of local?[adjacent]:seen.values()){
        if(item.role==='control'&&entry.role==='control')continue;
        const shared=[...terms].filter(w=>entry.terms.has(w)).length;
        if(shared>=2&&shared/Math.min(terms.size,entry.terms.size)>=0.75){
          add('warning','similar-copy',`Check whether “${entry.text}” and “${item.text}” explain the same action.`);
          break;
        }
      }
    }
    if(local)continue;
    previous={...item,terms,normalized};
    if(!exact||item.role==='heading'||exact.role==='control')seen.set(normalized,previous);
  }
}

export function auditSnapshot(pack, contract, snapshot) {
  validatePack(pack); validateContract(contract);
  invariant(object(snapshot) && snapshot.schema==='design-harness.snapshot/1', 'Unsupported snapshot schema');
  invariant(snapshot.screen===contract.id && contract.states.includes(snapshot.state), 'Snapshot screen/state does not match contract');
  invariant(Number.isFinite(snapshot.width) && snapshot.width>0 && Number.isFinite(snapshot.scrollWidth) && snapshot.scrollWidth>0, 'Snapshot dimensions required');
  invariant(Array.isArray(snapshot.controls) && Array.isArray(snapshot.components) && strings(snapshot.essential) && Number.isInteger(snapshot.primaryActions) && snapshot.primaryActions>=0 && object(snapshot.words), 'Incomplete snapshot');
  const findings=[];
  const add=(severity,code,message)=>findings.push({severity,code,message});
  reviewCopy(contract,snapshot,add);
  findings.push(...auditRestraint(snapshot,contract));
  if(contract.restraint){
    const policy=contract.restraint,s=snapshot.signals;
    if(!object(s)||!strings(s.lines)||!strings(s.actions)||!strings(s.sections)||
       !Array.isArray(s.metrics)||!s.metrics.every(id=>typeof id==='string')||
       ![s.nested,s.navigation,s.peers].every(n=>Number.isInteger(n)&&n>=0)||
       typeof s.lead!=='boolean'||typeof s.object!=='boolean'){
      add('error','missing-design-evidence','Capture the rendered screen with the current browser collector.');
    }else{
      if(snapshot.state==='ready'&&!s.object)add('error','missing-object','The primary object must be visible.');
      const facts=new Set([...contract.essential,...(contract.essentialByState?.[snapshot.state]??[]),...(contract.information??[]).map(f=>f.id)]);
      for(const metric of s.metrics)if(!metric.trim()||!metric.trim().split(/\s+/).every(id=>facts.has(id)))add('error','unplanned-metric','Remove the statistic or bind it to an approved decision fact.');
      if(s.peers>contract.maxPrimaryActions)add('error','competing-emphasis','A sibling control has the same visual emphasis as the primary action.');
      for(const finding of reviewSignals(s,policy))if(!findings.some(f=>f.code===finding.code))findings.push(finding);
    }
    const ids=policy.actions[snapshot.state];
    const matches=(key,id)=>key.endsWith(':*')?typeof id==='string'&&id.startsWith(key.slice(0,-1))&&id.length>=key.length:key===id;
    for(const control of snapshot.controls)if(!ids.some(key=>matches(key,control.id)))add('error','unplanned-control','Unexpected control in '+snapshot.state+': '+(control.id||control.name));
    for(const key of ids)if(!snapshot.controls.some(c=>matches(key,c.id)))add('error','missing-task-control','Restore '+key);
    if(policy.instances){
      const exceptions=policy.instances[snapshot.state]??{};
      const seen=new Set();
      for(const control of snapshot.controls){
        const id=control.id;
        const rule=Object.hasOwn(exceptions,id)?exceptions[id]:null;
        const key=rule==='rows'?control.itemId:Array.isArray(rule)?control.name:null;
        if(rule==='rows'&&!text(key))add('error','missing-row-identity','Bind '+id+' to its task item.');
        if(Array.isArray(rule)&&!rule.includes(key))add('error','unapproved-choice','Unexpected choice for '+id);
        const identity=JSON.stringify([id,key]);
        if(seen.has(identity))add('error','duplicate-control','Keep one instance of '+id+' per purpose.');
        seen.add(identity);
      }
      for(const [id,names] of Object.entries(exceptions))if(Array.isArray(names)){
        for(const name of names)if(!seen.has(JSON.stringify([id,name])))add('error','missing-choice','Restore '+name+' in '+id);
      }
      if(snapshot.controls.filter(c=>c.primary===true).length!==snapshot.primaryActions)add('error','unbound-primary','Place data-primary on the working control.');
    }
  }
  if(snapshot.scrollWidth>snapshot.width+2) add('error','horizontal-overflow',`Content overflows ${snapshot.width}px viewport by ${snapshot.scrollWidth-snapshot.width}px`);
  if(snapshot.primaryActions>contract.maxPrimaryActions) add('warning','competing-actions',`${snapshot.primaryActions} equally primary actions; expected at most ${contract.maxPrimaryActions}`);
  if(snapshot.state==='ready' && !snapshot.primaryActions) add('error','missing-primary','The ready state has no primary action');
  if(['ready','confirmation'].includes(snapshot.state)) for(const id of contract.essential) if(!snapshot.essential.includes(id)) add('error','missing-information',`Essential information is not visible: ${id}`);
  for(const id of contract.essentialByState?.[snapshot.state]??[])if(!snapshot.essential.includes(id))add('error','missing-state-information',`${snapshot.state} must preserve ${id}`);
  if(contract.surface){
    if(!strings(snapshot.features))add('error','missing-feature-evidence','Capture data-feature markers before auditing the surface');
    else {
      const visible=[...new Set(snapshot.features)];
      for(const id of visible){const feature=contract.surface.features.find(f=>f.id===id);if(!feature||feature.placement==='omit')add('error','unplanned-feature',`Visible feature is outside the accepted task: ${id}`);}
      if(snapshot.state==='ready')for(const f of contract.surface.features.filter(f=>f.placement==='primary'))if(!visible.includes(f.id))add('error','missing-task-feature',`Primary task feature missing: ${f.id}`);
      if(visible.length>(contract.surface.maxVisibleFeatures??Infinity))add('warning','feature-budget','Review competing visible features without hiding required task information');
    }
    for(const c of contract.surface.controls.filter(c=>c.states.includes(snapshot.state)))if(!snapshot.controls.some(control=>control.id===c.id))add('error','missing-task-control',`Required control missing: ${c.id}`);
  }
  for(const c of snapshot.components) {
    invariant(object(c) && text(c.name) && text(c.variant), 'Malformed component evidence');
    const definition=pack.components.find(d=>d.name===c.name);
    if(!definition) add('error','unknown-component',`${c.name} is not in ${pack.id}`);
    else if(!definition.variants.includes(c.variant)) add('error','unknown-variant',`${c.name}.${c.variant} is not supported`);
  }
  for(const c of snapshot.controls) {
    invariant(object(c) && typeof c.name==='string' && Number.isFinite(c.width) && Number.isFinite(c.height), 'Malformed control evidence');
    if(!c.name.trim()) add('error','unnamed-control',`${c.tag??'Control'} has no accessible name`);
    if(c.width<24 || c.height<24) add('warning','small-target',`${c.name||c.tag} is ${Math.round(c.width)}×${Math.round(c.height)}px; review target spacing and exceptions`);
    if(c.clipped) add('error','clipped-control',`${c.name||c.tag} is clipped`);
  }
  for(const value of Object.values(snapshot.words)) invariant(Number.isInteger(value) && value>=0, 'Invalid word count');
  if((snapshot.words.explanation??0) > (contract.explanationBudget??40)) add('warning','explanation-budget',`${snapshot.words.explanation} explanatory words; review redundancy without removing essential information`);
  if(contract.restraint){
    const blocking=['competing-actions','feature-budget','duplicate-copy','intro-before-object','redundant-heading'];
    for(const f of findings)if(blocking.includes(f.code))f.severity='error';
  }
  return {status:findings.some(f=>f.severity==='error')?'fail':'pass',findings,words:snapshot.words};
}

export function auditEvidence(pack, contract, evidence) {
  validatePack(pack); validateContract(contract);
  invariant(object(evidence) && evidence.schema==='design-harness.evidence/1' && Array.isArray(evidence.snapshots), 'Unsupported evidence schema');
  const results=evidence.snapshots.map(s=>({state:s.state,width:s.width,...auditSnapshot(pack,contract,s)}));
  const missing=[];
  for(const width of contract.viewports) for(const state of contract.states) if(!evidence.snapshots.some(s=>s.width===width && s.state===state)) missing.push(`${state}@${width}`);
  const failures=results.flatMap(r=>r.findings.filter(f=>f.severity==='error'));
  return {status:failures.length?'fail':missing.length?'incomplete':'pass',missing,results,limitations:['Evidence is supplied by the caller; this does not prove authenticity, aesthetics, task completion, or full accessibility.']};
}

export function checkCSS(pack, css, file='styles.css') {
  validatePack(pack);
  const findings=[];
  const clean=css.replace(/\/\*[\s\S]*?\*\//g,'');
  const known=new Set(Object.keys(pack.tokens).map(k=>'--'+k.replaceAll('.','-')));
  for(const match of clean.matchAll(/var\(\s*(--[\w-]+)/g)) if(!known.has(match[1])) findings.push({severity:'error',code:'unknown-token',message:`${file}: ${match[1]} is not in ${pack.id}`});
  for(const match of clean.matchAll(/(?:^|[;{])\s*([\w-]+)\s*:\s*([^;{}]+)/g)) {
    if(match[1].startsWith('--')) { findings.push({severity:'error',code:'token-override',message:`${file}: token declarations belong in the pack`}); continue; }
    if(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch|lab)a?\(/i.test(match[2])) findings.push({severity:'error',code:'raw-color',message:`${file}: raw color in ${match[1]}; use a semantic token`});
  }
  return findings;
}

// For runtimes with constrained decoding. Bound the cross product so a large
// application cannot accidentally materialize an unbounded list of layouts.
export function layoutCandidates(choices){
 let plans=[{}];
 for(const [key,options] of validateChoices(choices)){
  invariant(plans.length*Object.keys(options).length<=64,'Invalid or excessive layout options');
  plans=plans.flatMap(plan=>Object.keys(options).map(value=>({...plan,[key]:value})));
 }
 return plans.map(plan=>JSON.stringify(plan));
}

// The host owns the task requirements. A model cannot grant its own additions
// a new purpose or remove a binding that the current state needs.
export function reduceSurface(regions,required){
 invariant(Array.isArray(regions)&&regions.every(object)&&strings(required)&&required.length&&unique(required),'Invalid surface requirements');
 const ids=regions.map(r=>r.id);
 invariant(unique(ids)&&regions.every(r=>text(r.id)&&strings(r.serves)&&unique(r.serves)&&['essential','optional','protected'].includes(r.kind)),'Invalid region');
 const keep=new Set(),covered=new Set(),removed=[];
 function retain(region){
  keep.add(region.id);
  for(const fact of region.serves)covered.add(fact);
 }
 for(const region of regions)if(region.kind!=='optional')retain(region);
 for(const region of regions){
  if(keep.has(region.id))continue;
  if(region.serves.some(id=>required.includes(id)&&!covered.has(id)))retain(region);
  else removed.push({id:region.id,reason:region.serves.some(id=>covered.has(id))?'already covered':'outside task'});
 }
 // A later region may already provide everything an earlier optional one added.
 const counts=new Map();
 for(const r of regions)if(keep.has(r.id))for(const id of r.serves)counts.set(id,(counts.get(id)??0)+1);
 for(const r of regions){
  if(r.kind!=='optional'||!keep.has(r.id)||r.serves.some(id=>required.includes(id)&&counts.get(id)===1))continue;
  keep.delete(r.id);
  for(const id of r.serves)counts.set(id,counts.get(id)-1);
  removed.push({id:r.id,reason:'already covered'});
 }
 const missing=required.filter(id=>!covered.has(id));
 return {status:missing.length?'fail':'pass',missing,removed,keep:ids.filter(id=>keep.has(id))};
}

// State-specific action vocabularies belong to the application, never the reply.
export function starterRestraint(template){
 const plans={
  invoice:{ready:['review-payment'],confirmation:['close-dialog','confirm-payment'],success:['retry'],error:['retry'],loading:[]},
  discovery:{ready:['mood','save:*','play:*'],empty:['mood','retry'],error:['mood','retry'],loading:['mood'],preview:['close-dialog','save-dialog:*']},
  project:{ready:['new-task','task-filter','toggle-task'],empty:['new-task'],editing:['close-dialog','taskName','add-task'],error:['retry'],loading:[]}
 };
 invariant(Object.hasOwn(plans,template),'Unknown starter');
 const mood=['For you','Slow','Adventure'];
 const instances={
  invoice:{confirmation:{'close-dialog':['Close dialog','Cancel']}},
  discovery:{ready:{mood},empty:{mood},error:{mood},loading:{mood}},
  project:{ready:{'task-filter':['All tasks','Open','Done'],'toggle-task':'rows'}}
 };
 return {actions:plans[template],instances:instances[template]};
}

// Conservative comparisons only. Numbers, negation and additional qualifiers
// survive normalization. Never remove arbitrary prose from a live document.
export function reviewSignals(signals,policy={}){
 const findings=[];
 const report=(code,message)=>{if(!findings.some(f=>f.code===code))findings.push({severity:'error',code,message});};
 const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const actionKey=value=>normalize(value).replace(/^(?:please )?(?:click|tap|press|hit)(?: on)? (?:the )?/,'').replace(/ button$/,'');
 const labels=new Set(signals.actions.map(normalize).filter(Boolean));
 const instruction=value=>normalize(value).replace(/^(?:please )?(?:select|pick|choose) (?:a |an |the |your )?/,'choose ');
 const seen=new Set(),commands=new Set();
 for(const line of signals.lines){
  const words=normalize(line);
  if(/^(?:keep the brief private|work privately|never print its headings|compose the reading order|start with the smallest usable version|default every extra to absent|give each purpose one home|subtract repeated copy and its wrapper|remove the entire region if nothing fails|stop once the task works|decision facts|screen contract|essential information|design judgment|primary action|visible outcome)(?: |$)/.test(words))
   report('visible-brief','Keep planning and review instructions outside the interface.');
  const command=instruction(line);
  if(/^choose [a-z]+(?: [a-z]+){0,3}$/.test(command)){
   if(commands.has(command))report('duplicate-instruction','Two prompts ask for the same choice. Keep the label nearest the control.');
   commands.add(command);
  }
  if(actionKey(line)!==words&&labels.has(actionKey(line)))report('obvious-instruction','The instruction repeats a visible control. Keep the control and remove the instruction.');
 }
 for(const section of signals.sections){
  const key=normalize(section);
  if(key&&seen.has(key))report('duplicate-section','Merge the repeated section and its heading.');
  seen.add(key);
 }
 if(signals.nested>(policy.nested??0))report('nested-frame','Remove the redundant enclosing panel or document why the grouping is needed.');
 if(signals.navigation>(policy.navigation??0))report('unplanned-navigation','Navigation is outside this task.');
 if(signals.lead&&!policy.introduction)report('intro-before-object','Lead with the object. Keep required context attached to it.');
 return findings;
}

// An adapter supplies the model and renders its candidate in the real host.
// Rejected candidates stay in history and never occupy the deliverable slot.
export async function verifyDesign({pack,contract,memory,compose,render,exercise,repair,original,judge,visual}){
 const references=visual?.references??pack.source.references??[];
 const context=visual&&judgmentContext({...visual,references,brand:pack.id,contract});
 const brief=composeBrief(pack,contract,memory,{compact:true,references,preferences:visual?.preferences});
 invariant(contract.restraint&&typeof compose==='function'&&typeof render==='function'&&typeof exercise==='function','Verification requires a scoped contract, composition, rendered evidence and interaction checks');
 const history=[];
 async function inspect(candidate,pass){
  const evidence=await render(candidate);
  const audit=auditEvidence(pack,contract,evidence);
  const failures=[];
  for(const width of contract.viewports){
   const result=await exercise(candidate,width);
   if(result!==true)failures.push({width,reason:text(result)?result:'Essential interaction not verified'});
  }
  const entry={pass,candidate,audit,failures};
  history.push(entry);
  return {entry,evidence,valid:audit.status==='pass'&&!failures.length};
 }
 const baseline=original===undefined?null:await inspect(original,'original');
 const keep=()=>({status:'pass',candidate:original,source:'original',history});
 const priorApproved=baseline?.valid&&(!visual||visual.originalApproved===true);
 const visualEntry=check=>check&&({candidate:check.entry.candidate,model:check.evidence.model??visual.generator,
  functional:check.valid,frames:check.evidence.frames,approved:check===baseline&&priorApproved});
 let candidate=await compose(brief,context);
 for(let pass=0;pass<=3;pass++){
  const check=await inspect(candidate,pass);
  const {entry,evidence,valid}=check;
  if(valid&&visual){
   const verdict=await reviewDesign({...visual,references,brand:pack.id,contract,original:visualEntry(baseline),candidate:visualEntry(check)});
   entry.review=verdict;
   if(verdict.decision==='approve')return {status:'pass',candidate,source:'guided',history};
   if(!verdict.defects.length)break;
  }else if(valid){
   if(baseline?.valid&&Object.is(candidate,original))return keep();
   if(judge){
    const review=await judge({contract,pack,baseline,candidate,evidence,pass});
    invariant(['accept','keep','revise','tie'].includes(review?.decision)&&text(review.reason),'Visual review needs a decision and a reason');
    entry.review=review;
    if(review.decision==='accept')return {status:'pass',candidate,source:'guided',history};
    if(baseline?.valid&&['tie','keep'].includes(review.decision))return keep();
   }else if(baseline?.valid)return keep();
   else return {status:'pass',candidate,source:'guided',history};
  }
  if(pass===3||typeof repair!=='function')break;
  candidate=await repair({brief,context,...entry,pass:pass+1});
 }
 return priorApproved?keep():{status:'blocked',history};
}

// Give providers only the decisions the host has left open. A provider with
// no constrained decoder still has to pass the same local boundary.
export function compositionScope(fields,allowed){
 invariant(object(fields)&&object(allowed)&&Object.keys(fields).length>0,'Missing composition fields');
 invariant(Object.keys(allowed).every(key=>Object.hasOwn(fields,key)),'Unknown composition field');
 const open=[],fixed=[];
 for(const [key,values] of Object.entries(fields)){
  const choices=Object.hasOwn(allowed,key)?allowed[key]:values;
  invariant(keyPattern.test(key)&&strings(values)&&unique(values)&&strings(choices)&&choices.length&&unique(choices)&&choices.every(v=>values.includes(v)),'Invalid choices for '+key);
  if(choices.length===1)fixed.push([key,choices[0]]);
  else open.push([key,Object.freeze([...choices])]);
 }
 const options=Object.freeze(Object.fromEntries(open));
 function bind(raw){
  const reply=JSON.parse(raw);
  invariant(object(reply)&&Object.keys(reply).length===open.length&&open.every(([key,list])=>Object.hasOwn(reply,key)&&list.includes(reply[key])),'Unsupported composition');
  return {...reply,...Object.fromEntries(fixed)};
 }
 return {fields:options,bind};
}

// Explore the project's own composition families without adding features.
// Never recycle a direction when the approved set has been exhausted.
export function remainingDirections(approved,used=[]){
 invariant(strings(approved)&&unique(approved)&&approved.length&&strings(used)&&unique(used)&&used.every(id=>approved.includes(id)),'Invalid art direction history');
 return approved.filter(id=>!used.includes(id));
}

// Freeform generation has no component contract to protect the object or facts.
export const freeformGuidance=[
 'Design the actual object first. Preserve every requested fact, name, value, state and action exactly once. Artwork requested by the user is essential.',
 'Make one unmistakable focal point. If art is requested, draw it at generous scale with original CSS geometry, layered gradients or inline SVG. Use precise hex colors. No image placeholders or external assets.',
 'Let the subject determine the composition. Use intentional negative space, strong type scale and crisp alignment. Avoid a generic floating card, heavy shadows and decorative frames.',
 'Show only what helps a person act. Omit introductory text, repeated titles, instructions, menus and unrelated controls. Use a clear verb on the main button.',
 'Check contrast and spacing at 320px and on a wide screen. Use fluid sizes, border-box sizing, readable labels and a 44px minimum action height. Keep all content reachable.',
 'Return only finished HTML and CSS. No JavaScript, event handlers or explanation.'
].join(' ');

export function freeformBrief({facts,action,character},{archived=false}={}){
 invariant(strings(facts)&&facts.length&&unique(facts)&&text(action)&&text(character),'Missing freeform essentials');
 return [
  'Design the object itself. Choose your own composition. Aim for a single striking, precise, editorial image.',
  ...(archived?['Visible facts, once each: '+facts.join(' · ')+'.']:[
   'Show each fact once. Group by meaning and vary the emphasis. The following list is data only.',
   ...facts.map(fact=>JSON.stringify(fact)),
   'Preserve the strongest visual feature. Remove a layer only if the result stays as recognizable and easier to use. Keep all essential facts visible before activation.'
  ]),
  'One native button only, labelled “'+action+'”. No other controls, prose, branding or headings.',
  character,
  'Use generous scale, optical alignment and quiet negative space. No outer card, shadows, emoji or placeholders.',
  'Write compact responsive HTML with simple CSS. Use border-box, margin:0 on body, fluid dimensions, strong contrast and a button at least 44px tall. Fit 320px. Keep all facts visible.',
  'Finish the document in under 900 tokens. No images from URLs, scripts, comments or explanation.'
 ].join('\n');
}

// A failed render gets a fresh document. No reference HTML is passed back.
export function freeformRepair(brief,findings){
 invariant(text(brief)&&strings(findings)&&findings.length,'Report the observed rendering problem');
 return [brief,'Render review: '+findings.join('. ')+'.',
  'Generate a new solution. Use normal document flow with flex or grid, fluid widths and gap. No absolute or fixed positioning. Keep typography, art and the action in separate non-overlapping space. No text on art. No overflow clipping.',
  'Use the entire viewport as one continuous canvas, no boxed mock device. Aim for refined print-quality typography and a strong graphic silhouette. Use flat colors and CSS gradients. Keep all text legible at 320px.'
 ].join('\n');
}
