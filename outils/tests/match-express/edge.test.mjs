import test from 'node:test';
import assert from 'node:assert/strict';
import {stripTypeScriptTypes} from 'node:module';
import {readFile} from 'node:fs/promises';

test('Edge adapter denies production outright and verifies owner identity before invoking the queue',async()=>{
 const production='https://kexofvitykxrjknnlyvf.supabase.co', stage='https://test-branch.supabase.co', origin='https://preview.invalid';
 const uid='84b1891c-c9e0-4379-8be8-a8549b6dc722';
 const header=uid+'-test-owner';
 const env={BE_MATCH_EXPRESS_STAGE:'staging',BE_MATCH_EXPRESS_OWNER_UID:uid,BE_MATCH_EXPRESS_WORKER_SECRET:'s'.repeat(48),BE_MATCH_EXPRESS_PREVIEW_ORIGIN:origin,SUPABASE_ANON_KEY:'test-public',SUPABASE_SERVICE_ROLE_KEY:'test-not-live'};
 const build=async root=>{
  env.SUPABASE_URL=root;env.BE_MATCH_EXPRESS_STAGING_URL=root;
  let fun;
  globalThis.Deno={env:{get:k=>env[k]},serve:f=>{fun=f}};
  let source=await readFile(new URL('../../../supabase/functions/match-express-agent/index.ts',import.meta.url),'utf8');
  source=source.replace("'./handler.mjs'",JSON.stringify(new URL('../../../supabase/functions/match-express-agent/handler.mjs',import.meta.url).href));
  await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source,{mode:'transform'})+'\n// '+root).toString('base64'));
  return fun;
 };
 const call=(fun,body,headers={})=>fun(new Request(stage,{method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(body)}));
 const token=(aal,tag)=>'a.'+Buffer.from(JSON.stringify({aal,tag})).toString('base64url')+'.b';
 const restore=globalThis.fetch;
 try{
  let calls=[];
  globalThis.fetch=async (url,args)=>{
   calls.push([url,args]);
   if(url.endsWith('/auth/v1/user')){
    const valid=args.headers.authorization==='Bearer '+token('aal2',header);
    return Response.json(valid?{id:uid}:{id:crypto.randomUUID()});
   }
   if(url.endsWith('/rest/v1/rpc/be_match_express_queue')){
    const {cmd}=JSON.parse(args.body);
    return Response.json(cmd==='list'?[]:{paused:true});
   }
   throw new Error('Any unexpected URL must fail');
  };
  const denied=await build(production);
  assert.equal((await call(denied,{action:'list'})).status,503);
  assert.equal(calls.length,0);
  // Deux clés : la production n'ouvre qu'avec STAGE=production, un projet de test ne peut pas se dire production.
  env.BE_MATCH_EXPRESS_STAGE='production';
  const prod=await build(production+'/');
  assert.equal((await call(prod,{action:'list'})).status,403);
  const fakeProd=await build('https://test-branch2.supabase.co');
  assert.equal((await call(fakeProd,{action:'list'})).status,503);
  env.BE_MATCH_EXPRESS_STAGE='staging';
  calls=[];
  const fn=await build(stage);
  assert.equal((await call(fn,{action:'list'},{origin:'https://other.invalid'})).status,403);
  assert.equal((await call(fn,{action:'list'},{authorization:'Bearer '+token('aal1',header)})).status,403);
  assert.equal(calls.length,0);
  assert.equal((await call(fn,{action:'list'},{authorization:'Bearer '+token('aal2','different-user')})).status,403);
  assert.equal(calls.length,1);
  assert.deepEqual(await (await call(fn,{action:'list'},{authorization:'Bearer '+token('aal2',header)})).json(),{ok:true,jobs:[],paused:true});
  assert.equal(calls.length,4);
 }finally{
  globalThis.fetch=restore;
  delete globalThis.Deno;
 }
});
