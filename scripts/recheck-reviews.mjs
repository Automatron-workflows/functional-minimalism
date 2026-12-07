import {readFile} from 'node:fs/promises';
import {renderChecks} from './review-render.mjs';
import {reviewSizes,findingsFor} from '../src/self-review.mjs';

const {runs}=JSON.parse(await readFile('demo/reviewed.json','utf8'));
const sample=process.argv.includes('--all')?runs:runs.filter(row=>!findingsFor(row).length);
if(!sample.length)throw Error('No samples to review');
const replay=structuredClone(sample);
await renderChecks(replay,'artifacts/reviewed');
for(const [i,row] of replay.entries()){
 for(const [width] of reviewSizes){
  const expected=sample[i].checks[width];
  if(JSON.stringify(row.checks[width])===JSON.stringify(expected))continue;
  console.error(row.model,row.task,row.pass,row.round??0,width,'expected',expected,'observed',row.checks[width]);
  process.exitCode=1;
 }
}
console.log('Replayed',sample.length,'documents at',reviewSizes.length,'widths');
