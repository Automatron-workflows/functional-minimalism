import {buildLayoutMessages,validatePack,designProcess} from './core.mjs';
import {contentOnlyHTML,buildBaselineMessages,sanitizeHTML} from './lab.mjs';

// The same selection protocol works with independent product vocabularies.
export const studies={
 journal:{
  label:'Journal',brand:'Passage',
  prompt:'Design the cover of a travel essay, The Outer Isles, by Ada Moss. Show Scotland, a 6 min read and a Read story action. The story opens with “The ferry turns west.” Allow a return to the cover.',
  style:'Passage is a cinematic travel journal. Give an illustrated Hebridean seascape at dusk the entire stage. Use pale ivory old-style serif display type, quiet sans-serif metadata and a fine rule.',
  choices:{title:{left:'lower left like a film credit',center:'centered like a book jacket'},sky:{copper:'warm copper sunset',blue:'blue twilight'},type:{roman:'upright serif',italic:'italic serif'}},
  reference:{title:'left',sky:'copper',type:'roman'}
 },
 light:{
  label:'Lighting',brand:'Forma',
  prompt:'Design a simulated lighting control for the Studio pendant. Show a sculptural pendant lamp, an On or Off switch, and brightness choices 25%, 50% and 100%. Start on at 50%. Remember the brightness when turned off and back on.',
  style:'Forma is a tactile industrial design system. Use a dark aubergine room, warm amber light, a spun metal shade, precise sans-serif controls and a single lit power indicator. The light itself should show the state.',
  choices:{control:{side:'controls beside lamp',below:'controls under lamp'},shade:{dome:'round enamel dome',cone:'wide aluminium cone'},finish:{clay:'deep terracotta lacquer',bone:'warm white lacquer'}},
  reference:{control:'side',shade:'dome',finish:'clay'}
 },
 tasks:{
  label:'Tasks',brand:'Index',
  prompt:'Design a working task list for Issue 08. Show these four tasks, their owners and deadlines. Cover proofs, Mina, 8 Dec. Photo credits, June, 9 Dec. Final copy, Sam, 10 Dec. Print files, Eli, 11 Dec. Mark tasks complete and allow reopening them. All start open.',
  style:'Index is a Swiss editorial production tool. Use a cool white sheet, black grotesk typography, aligned rows with fine rules, a restrained cobalt accent and monospaced dates. Keep owners and deadlines legible on phones.',
  choices:{density:{compact:'tight rows',open:'generous rows'},heading:{inline:'title over list',rail:'title beside list'},owner:{plain:'names only',monogram:'initial and name'}},
  reference:{density:'open',heading:'inline',owner:'plain'}
 }
};
export const studyDraft=study=>buildBaselineMessages(study.prompt+'\n'+study.style+'\n'+designProcess+'\nKeep the complete HTML under 2200 characters. Use a single compact style block, no external assets and no SVG. Finish with </html>.');
export function studySelection(study,draft){
 return buildLayoutMessages(study,contentOnlyHTML(sanitizeHTML(draft)));
}

// Demonstration systems are synthetic. Their variants and tokens are also
// available to clients that consume standard design-harness packs.
const palettes={
 journal:{ink:'#fff9e9',canvas:'#101b22',accent:'#ffcf96',display:'Georgia, serif'},
 light:{ink:'#fff4df',canvas:'#201a20',accent:'#ffdb9e',display:'Helvetica Neue, Arial, sans-serif'},
 tasks:{ink:'#10131c',canvas:'#f6f7fa',accent:'#224bdc',display:'Helvetica Neue, Arial, sans-serif'}
};
const studyStates={journal:['cover','reading'],light:['on','off'],tasks:['open','complete']};
export function studyPack(id){
 if(!Object.hasOwn(studies,id))throw Error('Unknown design system');
 const study=studies[id];
 return validatePack({
  schema:'design-harness.pack/1',id:study.brand.toLowerCase(),name:study.brand,version:'1.0.0',
  source:{kind:'synthetic',reference:'Functional Minimalism product study · '+study.label},
  tokens:Object.fromEntries(Object.entries(palettes[id]).map(([name,value])=>[name,{type:name==='display'?'font':'color',value}])),
  principles:[study.style],
  components:[{name:study.brand+'View',source:'src/study-views.mjs',export:'renderStudy',
    variants:Object.entries(study.choices).flatMap(([key,values])=>Object.keys(values).map(v=>key+'-'+v)),
    states:studyStates[id],rules:[study.prompt]}],
  choices:study.choices
 });
}
