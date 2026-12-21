import { createMatchExpress } from './handler.mjs';

// Deploy with platform JWT gateway preserved unless the scheduler uses the custom secret.
// This endpoint independently verifies owner JWTs with Supabase Auth; workers have a separate credential.
const env=(key:string)=>Deno.env.get(key) || '';
const root=env('SUPABASE_URL').replace(/\/$/,'');
// Projet autorisé, déclaré à part : la fonction ne sert que le projet nommé ici.
const allowedProject=(env('BE_MATCH_EXPRESS_PROJECT_URL')||env('BE_MATCH_EXPRESS_STAGING_URL')).replace(/\/$/,'');
const anon=env('SUPABASE_ANON_KEY');
const service=env('SUPABASE_SERVICE_ROLE_KEY');
const owner=env('BE_MATCH_EXPRESS_OWNER_UID').toLowerCase();
const cron=env('BE_MATCH_EXPRESS_WORKER_SECRET');
const origin=env('BE_MATCH_EXPRESS_PREVIEW_ORIGIN');
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const productionUrl='https://kexofvitykxrjknnlyvf.supabase.co';
// Deux clés pour la production : l'adresse du projet ET BE_MATCH_EXPRESS_STAGE=production.
// Un projet de test ne peut pas se déclarer « production », et la production ne tourne pas en mode « staging ».
const stage=env('BE_MATCH_EXPRESS_STAGE');
const stageOk=root===productionUrl ? stage==='production' : stage==='staging';
const configured=stageOk && root===allowedProject && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(root)
  && uuid.test(owner) && !!anon && !!service && cron.length>=32 && !!origin;
async function rpc(cmd:string,args:Record<string,unknown>){
 const r=await fetch(root+'/rest/v1/rpc/be_match_express_queue',{method:'POST',
  headers:{apikey:service,authorization:'Bearer '+service,'content-type':'application/json'},
  body:JSON.stringify({cmd,args})});
 if(!r.ok)throw new Error('RPC');
 return r.json();
}
function aal(token:string):string|null{
 try{
  const arr=token.split('.');if(arr.length!==3)return null;
  let p=arr[1].replace(/-/g,'+').replace(/_/g,'/');p+='='.repeat((4-p.length%4)%4);
  return JSON.parse(atob(p)).aal??null;
 }catch{return null;}
}
async function authorize(req:Request){
 const header=req.headers.get('authorization')||'';
 if(!header.startsWith('Bearer '))return null;
 const token=header.slice(7);
 if(aal(token)!=='aal2')return null;
 const res=await fetch(root+'/auth/v1/user',{headers:{authorization:header,apikey:anon}});
 if(!res.ok)return null;
 const user=await res.json();
 return typeof user.id==='string' && user.id.toLowerCase()===owner ? owner : null;
}
function isScheduler(req:Request){
 const value=req.headers.get('x-be-worker')||'';
 if(value.length !== cron.length)return false;
 let delta=0;
 for(let i=0;i<cron.length;i++)delta|=value.charCodeAt(i)^cron.charCodeAt(i);
 return delta===0;
}
const tl=createMatchExpress({
 queue:{
  enqueue:(owner:string,input:unknown,fingerprint:string)=>rpc('enqueue',{owner,input,fingerprint}),
  claim:(lease:string,skip:string[])=>rpc('claim',{lease,skip}),
  finish:(id:string,lease:string,result:unknown)=>rpc('finish',{id,lease,result}),
  fail:(id:string,lease:string)=>rpc('fail',{id,lease}),
  get:(owner:string,id:string)=>rpc('status',{owner,id}),
  list:(owner:string)=>rpc('list',{owner}),
  mode:()=>rpc('mode',{}),
  pause:(owner:string,paused:boolean)=>rpc('pause',{owner,paused})
 },
 authorize,isScheduler,
 dispatch:(f:()=>Promise<unknown>)=>{
  const runtime=(globalThis as Record<string,unknown>).EdgeRuntime as {waitUntil:(p:Promise<unknown>)=>void}|undefined;
  if(runtime?.waitUntil)runtime.waitUntil(f().catch(()=>{}));
 }
});
Deno.serve(async req=>{
 if(!configured)return new Response('Indisponible', {status:503});
 const from=req.headers.get('origin');
 if(from && from!==origin)return new Response('Interdit',{status:403});
 const cors={'access-control-allow-origin':origin,'access-control-allow-methods':'POST, OPTIONS',
              'access-control-allow-headers':'authorization, apikey, content-type, x-client-info','vary':'Origin','cache-control':'no-store'};
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 const r=await tl(req);
 const headers=new Headers(r.headers);
 for(const [key,value] of Object.entries(cors))headers.set(key,value);
 return new Response(r.body,{status:r.status,headers});
});
