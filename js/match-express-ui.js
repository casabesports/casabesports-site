(function () {
  'use strict';
  let live=false;
  const script = document.currentScript.src;
  const W = [
    ['date','Date du match','date',true],['sport','Discipline','text',true,60],['competition','Compétition','text',true,100],
    ['home','Équipe à domicile','text',true,80],['away','Équipe à l’extérieur','text',true,80],
    ['scoreA','Score final (domicile – extérieur)','text',true,15],['sourceA','Première référence du score','text',true,200],
    ['scoreB','Score confirmé par la seconde source','text',true,15],['sourceB','Seconde référence indépendante','text',true,200]
  ];
  const sample = {date:'2026-12-20',sport:'Football',competition:'Coupe départementale',home:'FC des Falaises',away:'AS du Port',scoreA:'2–1',sourceA:'Feuille officielle, exemple',scoreB:'2-1',sourceB:'Correspondant présent, exemple'};
  const fields = W.map(([k,label,type,required,max]) =>
    '<label class="lbl">'+label+'<input '+(max?'maxlength="'+max+'" ':'')+(required?'required ':'')+'class="field" type="'+type+'" name="'+k+'"></label>').join('');
  const view = `<style>[data-match-express] [hidden]{display:none!important}.mx-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.65rem}@media(max-width:850px){.mx-fields{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:550px){.mx-fields{grid-template-columns:1fr}}.mx-article-title{font:700 clamp(1.7rem,4vw,2.7rem)/1.07 'Cormorant Garamond',Georgia,serif;margin:.3rem 0 .45rem}.mx-article-text{font:400 1rem/1.55 'Source Serif 4',Georgia,serif;margin:.5rem 0}</style><details class="glass rx-card" style="margin-bottom:1rem">
    <summary class="ttl" style="cursor:pointer;min-height:44px;display:list-item;padding:.45rem 0">BE+ Match Express</summary>
    <p class="rx-muted" data-mode></p>
    <div data-control hidden style="margin-bottom:.75rem;display:flex;flex-wrap:wrap;gap:.45rem;align-items:center">
      <button type="button" class="btn btn-ghost" data-pause disabled>Mettre en pause</button>
      <span data-state class="rx-muted" role="status"></span>
    </div>
    <form aria-label="Déposer une fiche Match Express">
      <div class="mx-fields">${fields}</div>
      <label class="lbl" style="margin-top:.65rem">Notes privées<textarea class="field" name="notes" maxlength="2000" rows="2"></textarea></label>
      <details style="margin-top:.5rem"><summary>Ajouter une citation vérifiée</summary>
      <label class="lbl">Extrait exact<textarea class="field" name="quote" maxlength="1000" rows="2"></textarea></label>
      <label class="lbl">Personne citée<input class="field" name="speaker" maxlength="120"></label>
      <label class="lbl">Référence de l’extrait<input class="field" name="reference" maxlength="200"></label>
      <label class="rx-check"><input type="checkbox" name="verified">J’ai vérifié ces mots dans la source</label>
      </details>
      <div style="display:flex;flex-wrap:wrap;gap:.45rem;margin-top:.7rem">
        <button type="submit" class="btn btn-dark">Déposer pour relecture</button>
        <button type="button" class="btn btn-ghost" data-sample hidden>Charger un match fictif</button>
        <button type="button" class="btn btn-ghost" data-refresh hidden>Actualiser le statut</button>
      </div>
    </form>
    <p class="rx-muted" data-status role="status" aria-live="polite" style="margin:.7rem 0 0"></p>
    <section data-draft hidden aria-label="Aperçu du brouillon privé" style="background:var(--surface);border:1px solid var(--line);padding:.8rem;margin-top:.65rem;overflow-wrap:anywhere">
      <div class="eb">Brouillon privé · À relire</div><h2 class="mx-article-title" data-title></h2><p class="mx-article-text" data-dek></p><p class="mx-article-text" data-body style="white-space:pre-wrap"></p>
      <p class="rx-muted" data-quote hidden></p>
    </section>
    <details data-history hidden style="margin-top:.7rem"><summary>Derniers dossiers traités</summary><div data-jobs style="display:grid;gap:.35rem;margin-top:.4rem"></div></details>
  </details>`;
  function mount(host) {
    if (host.dataset.matchExpressReady) return;
    host.dataset.matchExpressReady = '1';
    host.innerHTML = view;
    host.hidden = false;
    const find = (s) => host.querySelector(s);
    const form=find('form'), feedback=find('[data-status]'), panel=find('[data-draft]'), refresh=find('[data-refresh]'), replay=find('[data-sample]'), submit=find('[type=submit]');
    const labels={queued:'Fiche enregistrée, en attente de traitement.',running:'Préparation du brouillon.',processing:'Préparation du brouillon.',review:'Brouillon prêt pour la relecture. Rien n’est publié.',blocked:'Dossier bloqué. Aucun brouillon préparé.',error:'Le traitement n’a pas abouti.',failed:'Le traitement n’a pas abouti.',paused:'Pilote en pause.'};
    let id='', pending=false, timer=0, polls=0, paused=false, loadingList=false;
    const switcher=find('[data-pause]');
    find('[data-mode]').textContent=live?'La fiche est traitée même si tu fermes cette page. Aucun envoi ni publication.':'Aperçu de test avec dossiers fictifs. Rien n’est envoyé ni enregistré sur BE+.';
    replay.hidden=live;
    async function ask(payload) {
      if (!live) {
        const path = new URL('./match-express-core.mjs', script);
        path.search = new URL(script).search;
        const {buildMatchDraft}=await import(path.href);
        const result=buildMatchDraft(payload.input);
        return {ok:true,status:result.kind,result};
      }
      const A=window.CasaAuth;
      if (!A?.user || typeof A.appel!=='function') throw new Error('Une session administrateur est nécessaire.');
      return A.appel('match-express-agent',payload);
    }
    function pauseState(value) {
      paused=value;find('[data-control]').hidden=!live;
      switcher.disabled=false;switcher.textContent=paused?'Réactiver le traitement':'Mettre en pause';
      submit.disabled=paused||pending;
      find('[data-state]').textContent=paused?'Pilote en pause':'Traitement autonome actif';
    }
    async function list() {
      if(!live||loadingList) return;
      loadingList=true;
      try{
        const r=await ask({action:'list'});
        if(!host.isConnected || !r?.ok || !Array.isArray(r.jobs) || typeof r.paused!=='boolean')return;
        pauseState(r.paused);
        const box=find('[data-jobs]');find('[data-history]').hidden=false;
        box.replaceChildren(...r.jobs.slice(0,30).map(job=>{
          const b=document.createElement('button');b.type='button';b.className='btn btn-ghost';
          const date=new Date(job.createdAt);const when=Number.isFinite(date.valueOf())?date.toLocaleString('fr-FR'):'';
          b.textContent=(job.result?.draft?.title||when||'Dossier')+' · '+(labels[job.status]||'État inconnu');
          b.onclick=()=>{polls=0;run({action:'status',id:job.id});};return b;
        }));
        if(!box.childElementCount)box.textContent='Aucun dossier.';
      } catch {
        if(host.isConnected)find('[data-state]').textContent='Connexion propriétaire requise pour le suivi des dossiers.';
      } finally {loadingList=false;}
    }
    function render(info) {
      if (!info || info.ok!==true || !Object.hasOwn(labels,info.status)) throw new Error('Réponse de suivi invalide.');
      if (typeof info.id==='string' && info.id) id=info.id;
      const r=info.result||{}, d=r.draft||null;
      const reasons=Array.isArray(r.reasons)?r.reasons.filter((x)=>typeof x==='string').slice(0,8):[];
      feedback.textContent=labels[info.status]+(reasons.length?' '+reasons.join(' '):'');
      panel.hidden=info.status!=='review'||!d;
      for (const k of ['title','dek','body']) find('[data-'+k+']').textContent=panel.hidden?'':String(d[k]||'');
      const quote=find('[data-quote]'), q=r.quoteReview;
      quote.hidden=panel.hidden||!q?.quote;quote.textContent=quote.hidden?'':'Citation à vérifier : '+q.quote+(q.source?.speaker?' · '+q.source.speaker:'');
      const working=['queued','running','processing','paused'].includes(info.status);
      refresh.hidden=!live||!id||!working;
      if (live && id && working && polls++<12) timer=setTimeout(()=>{if(host.isConnected)run({action:'status',id});},4000);
    }
    async function run(payload) {
      if (pending) return;
      clearTimeout(timer);
      pending=true;submit.disabled=true;refresh.disabled=true;
      try {const info=await ask(payload);if(host.isConnected){render(info);if(live)void list();}}
      catch(error) {
        if (!host.isConnected) return;
        feedback.textContent=error?.pasActive?'Service indisponible : aucun brouillon confirmé.':'Impossible de confirmer la demande. Vérifie ta session administrateur et réessaie.';
        refresh.hidden=!live||!id;
      } finally {pending=false;submit.disabled=paused;refresh.disabled=false;}
    }
    form.addEventListener('submit',e=>{
      e.preventDefault();
      if (pending||paused) return;
      const f=Object.fromEntries(new FormData(form));
      const {speaker,reference,verified,...raw}=f;
      const input=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,String(v).trim()]));
      input.quoteSource={speaker:String(speaker||'').trim(),reference:String(reference||'').trim(),verified:verified==='on'};
      id='';polls=0;refresh.hidden=true;panel.hidden=true;feedback.textContent='Préparation de la fiche…';
      run({action:'submit',input});
    });
    switcher.onclick=async()=>{
      switcher.disabled=true;
      try{const r=await ask({action:'pause',paused:!paused});if(!r?.ok||typeof r.paused!=='boolean')throw new Error();pauseState(r.paused);void list();}
      catch{find('[data-state]').textContent='Le changement de pause n’a pas été confirmé.';switcher.disabled=false;}
    };
    if(live){find('[data-control]').hidden=false;void list();}
    refresh.onclick=()=>{if(id){polls=0;run({action:'status',id});}};
    replay.onclick=()=>{form.reset();for(const [k,v] of Object.entries(sample)) form.elements[k].value=v;panel.hidden=true;feedback.textContent='Exemple fictif chargé. Dépose la fiche pour le tester.';};
  }
  const scan=()=>document.querySelectorAll('[data-match-express]:not([data-match-express-ready])').forEach(mount);
  function start(){const env=window.CASA_MATCH_EXPRESS_MODE;if(!['preview','staging'].includes(env))return;live=env==='staging';scan();new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
