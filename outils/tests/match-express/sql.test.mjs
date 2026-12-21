import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
test('real PostgreSQL schema, roles, paused default, stale lease, dedup and private outcomes',async()=>{
 const db=new PGlite();
 try{
  await db.exec("CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;");
  await db.exec(await readFile(new URL('../../../supabase/match-express-staging.sql',import.meta.url),'utf8'));
  const rpc=async(cmd,args)=> (await db.query('SELECT public.be_match_express_queue($1,$2::jsonb) AS answer',[cmd,JSON.stringify(args)])).rows[0].answer;
  for(const role of ['anon','authenticated']){
   await db.exec('SET ROLE '+role);
   await assert.rejects(rpc('list',{}),/permission denied/);
   await assert.rejects(db.query('SELECT * FROM be_match_express.jobs'),/permission denied/);
   await db.exec('RESET ROLE');
  }
  await db.exec('SET ROLE service_role');
  const owner=crypto.randomUUID(), owner2=crypto.randomUUID(), input={sport:'Football'}, fingerprint='a'.repeat(64), lease=crypto.randomUUID();
  assert.equal(await rpc('enqueue',{owner,input,fingerprint}),null);
  await rpc('pause',{owner,paused:false});
  const first=await rpc('enqueue',{owner,input,fingerprint});
  assert.equal(first.state,'queued');
  assert.equal((await rpc('enqueue',{owner,input,fingerprint})).id,first.id);
  assert.equal(await rpc('status',{owner:owner2,id:first.id}),null);
  const c=await rpc('claim',{lease,skip:[]});
  assert.equal(c.id,first.id);
  assert.equal(c.state,'running');
  await assert.rejects(rpc('finish',{lease:crypto.randomUUID(),id:first.id,result:{kind:'review'}}),/obsolète/);
  await assert.rejects(rpc('finish',{lease,id:first.id,result:{kind:'published'}}),/invalide/);
  await rpc('pause',{owner,paused:true});
  assert.deepEqual(await rpc('finish',{lease,id:first.id,result:{kind:'review'}}),{state:'queued'});
  assert.equal(await rpc('claim',{lease,skip:[]}),null);
  await rpc('pause',{owner,paused:false});
  const n=await rpc('claim',{lease,skip:[]});
  assert.equal(n.attempts,1);
  assert.deepEqual(await rpc('finish',{lease,id:first.id,result:{kind:'review'}}),{state:'review'});
  assert.equal((await rpc('status',{owner,id:first.id})).result.kind,'review');
  assert.equal(await rpc('claim',{lease,skip:[]}),null);
 } finally {await db.close()}
});
