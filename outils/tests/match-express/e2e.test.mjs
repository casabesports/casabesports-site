// Bout en bout hors production : vrai handler + vraie procédure SQL dans PostgreSQL embarqué (PGlite).
// Aucun réseau, aucun projet Supabase, aucune notification. Les comptes sont fictifs.
// npm install --no-save --no-package-lock @electric-sql/pglite@0.3.14 && node --test outils/tests/match-express/e2e.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createMatchExpress} from '../../../supabase/functions/match-express-agent/handler.mjs';

const OWNER='84b1891c-c9e0-4379-8be8-a8549b6dc722';
const match={date:'2026-12-20',sport:'Football',competition:'Coupe de Normandie',home:'US Verson',away:'Pointe Hague',
 scoreA:'1–3',sourceA:'https://lfnormandie.fff.fr/exemple',scoreB:'1-3',sourceB:'Correspondant présent (fictif)'};

async function stack(){
 const db=new PGlite();
 await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;');
 await db.exec(await readFile(new URL('../../../supabase/match-express-staging.sql',import.meta.url),'utf8'));
 await db.exec('SET ROLE service_role');
 const rpc=async(cmd,args)=>(await db.query('SELECT public.be_match_express_queue($1,$2::jsonb) AS a',[cmd,JSON.stringify(args)])).rows[0].a;
 const kicks=[];
 const handler=createMatchExpress({
  queue:{enqueue:(owner,input,fingerprint)=>rpc('enqueue',{owner,input,fingerprint}),claim:(lease,skip)=>rpc('claim',{lease,skip}),
   finish:(id,lease,result)=>rpc('finish',{id,lease,result}),fail:(id,lease)=>rpc('fail',{id,lease}),
   get:(owner,id)=>rpc('status',{owner,id}),list:owner=>rpc('list',{owner}),mode:()=>rpc('mode',{}),pause:(owner,paused)=>rpc('pause',{owner,paused})},
  // Identités simulées : seul le jeton du propriétaire en double authentification passe.
  authorize:r=>r.headers.get('authorization')==='Bearer proprietaire-aal2'?OWNER:null,
  isScheduler:r=>r.headers.get('x-be-worker')==='relance-planifiee-fictive',
  // Page fermée : le lancement immédiat est perdu, seule la relance planifiée traitera la fiche.
  dispatch:f=>kicks.push(f)
 });
 const call=async(body,who='owner')=>{
  const headers={'content-type':'application/json'};
  if(who==='owner')headers.authorization='Bearer proprietaire-aal2';
  if(who==='owner-aal1')headers.authorization='Bearer proprietaire-aal1';
  if(who==='redacteur')headers.authorization='Bearer redacteur-aal2';
  if(who==='worker')headers['x-be-worker']='relance-planifiee-fictive';
  const r=await handler(new Request('https://preprod.invalid/functions/v1/match-express-agent',{method:'POST',headers,body:JSON.stringify(body)}));
  return {code:r.status,...await r.json()};
 };
 return {db,rpc,call,kicks};
}

test('parcours complet hors production : page fermée, relance, doublons, scores contradictoires, pause, autres comptes',async()=>{
 const {db,call,kicks}=await stack();
 try{
  // File en pause à l'installation : rien n'entre.
  assert.equal((await call({action:'list'})).paused,true);
  assert.equal((await call({action:'submit',input:match})).code,409);
  assert.equal((await call({action:'pause',paused:false})).paused,false);
  kicks.length=0;

  // Tout autre compte (rédacteur, propriétaire sans 2FA, anonyme) est refusé, y compris pour la pause.
  for(const who of ['redacteur','owner-aal1','anonyme']){
   assert.equal((await call({action:'list'},who)).code,403);
   assert.equal((await call({action:'submit',input:match},who)).code,403);
   assert.equal((await call({action:'pause',paused:true},who)).code,403);
  }
  // Le secret de relance ne permet pas de déposer ni de lire.
  assert.equal((await call({action:'submit',input:match},'worker')).code,403);
  assert.equal((await call({action:'list'},'worker')).code,403);

  // Dépôt puis page fermée : on n'exécute PAS le lancement immédiat.
  const a=await call({action:'submit',input:match});
  assert.equal(a.code,202);assert.equal(a.status,'queued');
  kicks.length=0;
  const w=await call({action:'work'},'worker');
  assert.equal(w.completed,1);
  const sa=await call({action:'status',id:a.id});
  assert.equal(sa.status,'review');
  assert.equal(sa.result.draft.title,'US Verson – Pointe Hague : 1–3');
  assert.equal(sa.input,undefined);

  // Même fiche réessayée (ordre des champs différent, autre id proposé) : même dossier, aucun second traitement.
  const reordered=Object.fromEntries(Object.entries({...match,id:'autre-id'}).reverse());
  const again=await call({action:'submit',input:reordered});
  assert.equal(again.id,a.id);assert.equal(again.code,200);

  // Même match avec d'autres notes : second dossier, mais bloqué comme doublon (un seul brouillon par match).
  const twin=await call({action:'submit',input:{...match,notes:'Notes privées différentes'}});
  assert.notEqual(twin.id,a.id);
  await call({action:'work'},'worker');
  const st=await call({action:'status',id:twin.id});
  assert.equal(st.status,'blocked');assert.equal(st.result.draft,null);assert.equal(st.result.duplicateOf,a.id);
  assert.match(st.result.reasons.join(' '),/Doublon/);
  assert.equal(st.result.label,'US Verson – Pointe Hague : 1–3');

  // Deux scores contradictoires : bloqué, aucun brouillon.
  const clash=await call({action:'submit',input:{...match,competition:'Amical',scoreB:'1–2'}});
  await call({action:'work'},'worker');
  const sc=await call({action:'status',id:clash.id});
  assert.equal(sc.status,'blocked');assert.equal(sc.result.draft,null);
  assert.match(sc.result.reasons.join(' '),/même score/);

  // Pause : dépôt refusé, relance sans effet ; les dossiers en attente ne repartent qu'à la reprise décidée par le propriétaire.
  const before=await call({action:'submit',input:{...match,competition:'Championnat R2'}});
  await call({action:'pause',paused:true});
  assert.equal((await call({action:'submit',input:{...match,competition:'Coupe de la Manche'}})).code,409);
  assert.equal((await call({action:'work'},'worker')).completed,0);
  assert.equal((await call({action:'status',id:before.id})).status,'queued');
  kicks.length=0;
  await call({action:'pause',paused:false});
  assert.equal(kicks.length,1,'la reprise propose un seul lancement, exécuté par le serveur');
  kicks.length=0;
  assert.equal((await call({action:'work'},'worker')).completed,1);
  assert.equal((await call({action:'status',id:before.id})).status,'review');

  // Interruption en plein traitement : bail expiré, la relance suivante reprend le dossier.
  const crash=await call({action:'submit',input:{...match,competition:'Coupe U19'}});
  await db.query("UPDATE be_match_express.jobs SET state='running',attempts=1,lease=gen_random_uuid(),lease_until=now()-interval '1 minute' WHERE id=$1",[crash.id]);
  assert.equal((await call({action:'work'},'worker')).completed,1);
  assert.equal((await call({action:'status',id:crash.id})).status,'review');

  // Aucun état « publié » possible, aucune action de publication ou d'envoi.
  for(const action of ['publish','notify','send']) assert.equal((await call({action,id:a.id})).code,400);
  const states=(await db.query('SELECT DISTINCT state FROM be_match_express.jobs')).rows.map(r=>r.state).sort();
  assert.deepEqual(states,['blocked','queued','review'].filter(s=>states.includes(s)));
  assert.ok(!states.includes('published'));
 }finally{await db.close();}
});

test('le moteur servi à Rédaction et celui de la fonction serveur sont identiques',async()=>{
 const a=await readFile(new URL('../../../js/match-express-core.mjs',import.meta.url),'utf8');
 const b=await readFile(new URL('../../../supabase/functions/match-express-agent/match-express.mjs',import.meta.url),'utf8');
 assert.equal(a,b,'Recopier js/match-express-core.mjs vers supabase/functions/match-express-agent/match-express.mjs');
});
