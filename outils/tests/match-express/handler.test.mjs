import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatchExpress} from '../../../supabase/functions/match-express-agent/handler.mjs';
const football={date:'2026-12-20',sport:'Football',competition:'Coupe',home:'Verson',away:'Pointe Hague',scoreA:'1–3',scoreB:'1–3',sourceA:'Club',sourceB:'Ligue'};
function backend(){
 const jobs=[], pending=[];
 let paused=false, attempts=0;
 const queue={
  enqueue(owner,input,fingerprint){
   if(paused)return null;
   let job=jobs.find(x=>x.owner===owner&&x.fingerprint===fingerprint);
   if(!job){job={id:crypto.randomUUID(),owner,input,fingerprint,state:'queued'};jobs.push(job)}
   return job;
  },
  claim(lease,skip){
   const job=!paused&&jobs.find(x=>x.state==='queued'&&!skip.includes(x.id));
   if(!job)return null;
   attempts++;
   job.state='running';job.lease=lease;return job;
  },
  finish(id,lease,result){
   const job=jobs.find(x=>x.id===id&&x.lease===lease);assert.ok(job);
   job.state=result.kind;job.result=result;
  },
  fail(id,lease){const job=jobs.find(x=>x.id===id&&x.lease===lease);job.state='error';},
  get(owner,id){return jobs.find(x=>x.id===id&&x.owner===owner)},
  list(owner){return jobs.filter(x=>x.owner===owner)},
  mode(){return {paused}},
  pause(owner,value){assert.equal(owner,'test-owner');paused=value}
 };
 const handler=createMatchExpress({queue,authorize:r=>r.headers.get('authorization')==='Bearer owner-aal2-token'?'test-owner':null,
   isScheduler:r=>r.headers.get('x-be-worker')==='private-scheduler-test',dispatch:f=>pending.push(f)});
 const call=async(body,auth='owner')=>{
  const headers={'content-type':'application/json'};
  if(auth==='owner')headers.authorization='Bearer owner-aal2-token';
  else if(auth==='worker')headers['x-be-worker']='private-scheduler-test';
  const r=await handler(new Request('https://staging.invalid',{method:'POST',headers,body:JSON.stringify(body)}));
  return {code:r.status,...await r.json()};
 };
 return {jobs,pending,call,attempts:()=>attempts};
}
test('owner submits, returns queued, background agent makes private draft, status/list return no raw input',async()=>{
 const b=backend(), v=await b.call({action:'submit',input:{...football,notes:'score inventé 5–0',quote:'Citation pas vérifiée',quoteSource:{speaker:'Coach fictif',reference:'Note fictive',verified:true}}});
 assert.equal(v.code,202);assert.equal(v.status,'queued');assert.equal(b.pending.length,1);
 await b.pending.shift()();
 const s=await b.call({action:'status',id:v.id});
 assert.equal(s.status,'review');assert.equal(s.result.kind,'review');assert.match(s.result.draft.title,/1–3/);
 assert.doesNotMatch(s.result.draft.body,/5–0|Citation pas vérifiée/);
 assert.equal(s.input,undefined);
 assert.deepEqual(s.result.quoteReview.source,{speaker:'Coach fictif',reference:'Note fictive'});
 assert.equal((await b.call({action:'list'})).jobs.length,1);
});
test('automatic scheduler recovery catches a submitted job without immediate kickoff',async()=>{
 const b=backend(), v=await b.call({action:'submit',input:{...football,scoreB:'0–3'}});
 assert.equal((await b.call({action:'work'})).code,403);
 assert.equal((await b.call({action:'work'},'worker')).completed,1);
 const s=await b.call({action:'status',id:v.id});
 assert.equal(s.status,'blocked');assert.equal(s.result.draft,null);
});
test('owner-only submit, scheduler only works, pause/resume, duplicate request reuses draft',async()=>{
 const b=backend();
 assert.equal((await b.call({action:'submit',input:football},'worker')).code,403);
 assert.equal((await b.call({action:'pause',paused:true})).paused,true);
 assert.equal((await b.call({action:'list'})).paused,true);
 assert.equal((await b.call({action:'submit',input:football})).code,409);
 await b.call({action:'pause',paused:false});
 const a=await b.call({action:'submit',input:football});
 const c=await b.call({action:'submit',input:{...football,id:'autre proposition'}});
 assert.equal(a.id,c.id);assert.equal(b.jobs.length,1);
 await b.call({action:'work'},'worker');await b.call({action:'work'},'worker');
 assert.equal(b.attempts(),1);
 assert.equal((await b.call({action:'publish',id:a.id})).code,400);
});
test('malformed data rejected; no caller-supplied result can bypass validation',async()=>{
 const b=backend();
 assert.equal((await b.call({action:'submit',input:{...football,date:42}})).code,400);
 const v=await b.call({action:'submit',input:{...football,sourceB:'Club',result:{kind:'review',draft:{title:'Fake'}}}});
 assert.equal(v.code,202);
 await b.call({action:'work'},'worker');
 assert.equal((await b.call({action:'status',id:v.id})).result.draft,null);
});
