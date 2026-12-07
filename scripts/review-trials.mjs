import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {spawnSync} from 'node:child_process';
import {trialMessages,outcomes} from '../src/self-review.mjs';

const [folder,log,feedback]=process.argv.slice(2);
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const meta=read(folder+'.json');
if(!meta.id.endsWith('/'+basename(folder))||!/^[a-f0-9]{40}$/.test(meta.sha))throw Error('Expected pinned checkpoint');
const trials=feedback?read(feedback):Object.keys(outcomes).flatMap((task,i)=>
 (i%2?['brief','before']:['before','brief']).map(pass=>({task,pass})));
const jobs=trials.map(({task,pass,round,findings,draft,sourceRound})=>({
 model:meta.id,revision:meta.sha,task,pass,round,findings,sourceRound,seed:42,temperature:0,maxTokens:1400,
 repetitionPenalty:1.1,...trialMessages(task,pass,findings,round,2,draft)
}));
if(jobs.length){
 const result=spawnSync(process.env.PYTHON??'python3',['scripts/review-mlx.py',folder,log],{
  input:JSON.stringify(jobs),stdio:['pipe','inherit','inherit'],env:{...process.env,HF_HUB_OFFLINE:'1'}
 });
 if(result.status!==0)throw result.error??Error('Generation failed');
}
