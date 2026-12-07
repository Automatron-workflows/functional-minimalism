import {readFile,writeFile} from 'node:fs/promises';
import {freeformRuns,freeformMessages,freeformTasks} from '../src/freeform.mjs';
import assert from 'node:assert/strict';

const [out,...logs]=process.argv.slice(2);
if(!out||!logs.length)throw Error('Supply a new recording path and one or more MLX JSONL logs');
const runs=[];
for(const file of logs){
 for(const line of (await readFile(file,'utf8')).trim().split('\n')){
  const row=JSON.parse(line);
  const {system,user}=freeformMessages(freeformTasks[row.task].prompt,row.pass,row.findings);
  assert.equal(row.user,user);
  assert.equal(row.system,system);
  assert.ok(row.raw&&['stop','length'].includes(row.finish));
  if(row.pass==='repair')row.round=1+runs.filter(prev=>prev.model===row.model&&prev.task===row.task&&prev.pass==='repair').length;
  runs.push(row);
 }
}
const names={
 'Qwen3-4B-Instruct-2507-4bit':['qwen3-4b','Qwen3 4B'],
 'Qwen3-1.7B-4bit':['qwen3-1.7b','Qwen3 1.7B'],
 'granite-3.3-2b-instruct-4bit':['granite-2b','Granite 3.3 2B'],
 'Qwen3.5-0.8B-4bit':['qwen3.5-0.8b','Qwen3.5 0.8B']
};
const models=[...new Set(runs.map(row=>row.model))].map(repository=>{
 const name=repository.split('/').at(-1);
 const [id,label]=names[name]??[name.toLowerCase(),name];
 return {id,label,repository,revision:runs.find(r=>r.model===repository).revision};
});
const data={schema:'functional-minimalism.freeform/1',createdAt:new Date().toISOString().slice(0,10),
 runtime:'mlx-lm 0.32.2',models,runs};
for(const task of Object.keys(freeformTasks))freeformRuns(task,data);
await writeFile(out,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
