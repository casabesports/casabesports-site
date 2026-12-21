import { buildMatchDraft } from './match-express.mjs';

const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const error=(status,reason)=>reply(status,{ok:false,error:reason});
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const fields={id:180,date:10,sport:60,competition:100,home:120,away:120,scoreA:40,scoreB:40,sourceA:400,sourceB:400,notes:3500,quote:1000};
const safeInput=raw=>{
 if(raw===null||typeof raw!=='object'||Array.isArray(raw))return null;
 const o={};
 for(const [k,max] of Object.entries(fields)){
  if(raw[k]===undefined)continue;
  if(typeof raw[k]!=='string'||raw[k].length>max)return null;
  o[k]=raw[k].trim();
 }
 const q=raw.quoteSource;
 if(typeof q==='string' && q.length<=400) o.quoteSource=q.trim();
 else if(q && typeof q==='object' && !Array.isArray(q) && typeof q.speaker==='string' && q.speaker.length<=120 && typeof q.reference==='string' && q.reference.length<=400)
  o.quoteSource={speaker:q.speaker.trim(),reference:q.reference.trim()}; // never trust client verification
 return Object.keys(o).length?o:null;
};
// Same facts in another key order or with another proposed id give the same fingerprint (retry = same job).
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'
 ?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const fingerprint=async input=>{
 const copy={...input};delete copy.id;
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(canonical(copy))));
 return Array.from(new Uint8Array(bytes), x=>x.toString(16).padStart(2,'0')).join('');
};
const clean=row=>row?{id:row.id,status:row.state,result:row.result??null,createdAt:row.created_at??null}:null;

export function createMatchExpress({queue,authorize,isScheduler,dispatch,now=()=>Date.now()}){
 const process=async(limit=5)=>{
  let completed=0, failed=0;
  // Limit both count and wall-clock: this only produces private drafts.
  const seen=new Set(), end=now()+4000;
  for(let i=0;i<Math.min(limit,10)&&now()<end;i++){
   const lease=crypto.randomUUID();
   const job=await queue.claim(lease,[...seen]);
   if(!job)break;
   seen.add(job.id);
   try{
    const result=buildMatchDraft(job.input);
    if(job.input.quote && job.input.quoteSource){
     result.quoteReview={quote:job.input.quote,source:job.input.quoteSource};
    }
    await queue.finish(job.id,lease,result);
    completed++;
   }catch{
    try{await queue.fail(job.id,lease);}catch{/* lease recovery happens in the next scheduled run */}
    failed++;
   }
  }
  return {completed,failed};
 };
 return async request=>{
  if(request.method!=='POST')return error(405,'POST requis.');
  let body;
  try{
   if(Number(request.headers.get('content-length'))>24576)return error(413,'Requête trop grande.');
   const raw=await request.text();
   if(raw.length>24576)return error(413,'Requête trop grande.');
   body=JSON.parse(raw);
  }catch{return error(400,'JSON invalide.');}
  if(!body||typeof body!=='object'||Array.isArray(body))return error(400,'Requête invalide.');
  try{
   if(body.action==='work'){
    if(!(await isScheduler(request)))return error(403,'Interdit.');
    return reply(200,{ok:true,...await process()});
   }
   const owner=await authorize(request);
   if(!owner)return error(403,'Accès réservé au propriétaire (MFA).');
   if(body.action==='submit'){
    const input=safeInput(body.input);
    if(!input)return error(400,'Données du match invalides.');
    const row=await queue.enqueue(owner,input,await fingerprint(input));
    if(!row)return error(409,'File suspendue ou pleine.');
    if(row.state==='queued'&&dispatch)dispatch(()=>process());
    return reply(row.state==='queued'?202:200,{ok:true,...clean(row)});
   }
   if(body.action==='status'){
    if(typeof body.id!=='string'||!uuid.test(body.id))return error(400,'Identifiant invalide.');
    const row=await queue.get(owner,body.id);
    return row?reply(200,{ok:true,...clean(row)}):error(404,'Traitement introuvable.');
   }
   if(body.action==='list'){
    const [jobs, mode]=await Promise.all([queue.list(owner),queue.mode()]);
    return reply(200,{ok:true,jobs:jobs.map(clean),paused:mode?.paused !== false});
   }
   if(body.action==='pause'){
    if(typeof body.paused!=='boolean')return error(400,'État de pause invalide.');
    await queue.pause(owner,body.paused);
    if(!body.paused&&dispatch)dispatch(()=>process());
    return reply(200,{ok:true,paused:body.paused});
   }
   return error(400,'Action inconnue.');
  }catch{return error(503,'Service de brouillons indisponible.');}
 };
}
