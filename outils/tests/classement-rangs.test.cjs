/* Régression : le vrai chemin Admin > Résultats > Lire > Mettre > Publier,
 * avec DOM et sauvegarde simulés. Aucune connexion réseau ou écriture en production.
 * Exécution : node outils/tests/classement-rangs.test.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const IR = require('../../js/import-resultats.js');
const src = fs.readFileSync(path.join(__dirname, '../../js/admin.js'), 'utf8');
const app = fs.readFileSync(path.join(__dirname, '../../js/app.js'), 'utf8');
new Function(src); // syntaxe de tout le module
const from = src.indexOf('  var SP_SPORTS');
const to = src.indexOf('  // Aide :', from);
assert(from >= 0 && to > from, 'module Résultats');
const bloc = src.slice(from, to);
const raw = '# Club Pts J G N P BP BC Diff\n1  FC Leader  12  4  4  0  0  15  3  12  VVVV\n2  AS Alpha  8  4  3  1  0  8  7  1  VVVN\n3  FC Beta  8  4  2  2  0  18  3  15  VVNN';
const expected = ['FC Leader', 'AS Alpha', 'FC Beta'];
const standard = ['FC Leader', 'FC Beta', 'AS Alpha'];
const mapStart = app.indexOf('    const T = (team, j, g, n, p, diff, pts, form)');
const mapEnd = app.indexOf('    (SP.matches || [])', mapStart);
const viewStart = app.indexOf('    const tableRows = (tbl || []).map((r, i) =>');
const viewEnd = app.indexOf('    // calendrier complet', viewStart);
assert(mapStart >= 0 && mapEnd > mapStart && viewStart >= 0 && viewEnd > viewStart);
const publicView = new Function('window', app.slice(mapStart,mapEnd) +
  "\nconst tbl = tables.test, X = {teamClub:{}}, s={follows:[],dSport:'Football'}, accent='blue', cbNomEquipe=(x)=>x, openClubByTeam=()=>()=>{};\n" +
  app.slice(viewStart,viewEnd) + '\nreturn tableRows;');
const tests = new Function('IR','raw','expected','standard','assert','publicView',`
var S={sp:null,spComp:'test',dirty:false}, saved, last, preview, bar, errors=[];
var cur={id:'test',label:'Poule test',sport:'Football'};
var window={CasaImportRes:IR,CasaImportCal:{cle:t=>String(t||'').toLowerCase(),lire:()=>({matches:[]})},CasaSite:{data:()=>({clubs:[]})}};
var document={getElementById:()=>null};
var A={saveContent:(k,v)=>{ saved=clone(v);window.CASA_SPORT=clone(saved);return Promise.resolve(); }};
function clone(x){return JSON.parse(JSON.stringify(x));}
function E(tag,attrs,...children){return {tag,attrs,children};}
function toast(x,b){if(b)errors.push(x);}
function err(e){throw e}
function slug(t){return String(t).toLowerCase().replace(/\\W+/g,'-')}
function draftDel(){} function draftLater(){} function dirtyUi(){} function render(){last=spImport(cur);}
function startPreview(k,v){assert.equal(k,'CASA_SPORT');preview=clone(v);}
function actionBar(x){bar=x;return null;} function howTo(){} function draftNote(){} function fmtDate(x){return x;} function pickAttrs(x){return x;}
`+bloc+`
function find(n,p){if(!n||typeof n!=='object')return null;if(Array.isArray(n)){for(const x of n){const y=find(x,p);if(y)return y;}return null;}if(p(n))return n;return find(n.children,p);}
function btn(prefix){const n=find(last,e=>e.tag==='button'&&e.children.some(x=>typeof x==='string'&&x.startsWith(prefix)));assert(n,'button '+prefix);n.attrs.onclick();}
function setup(rows=[],other=[]){S.sp={comps:{Football:[cur],Basketball:[{id:'other',label:'Other'}]},tables:{test:clone(rows),other:clone(other)},matches:[],buteurs:{},teamClub:{},clubs:[],sources:[]};S.spComp='test';S.spImp=null;S.dirty=false;saved=null;preview=null;render();}
function read(txt){const f=find(last,e=>e.tag==='textarea'&&e.attrs['aria-label']==='Texte à importer');f.attrs.oninput({target:{value:txt}});btn('Lire');S.spImp.creerClubs=false;}
function names(rows){return rows.map(r=>r.team);}
function add(){btn('Mettre ')}
function publish(){btn('Publier maintenant');return saved;}
function noRanks(rows){assert(rows.every(r=>r.rangSource==null&&r.rangSourceTotal==null));}
return async function(){
 setup([], [{team:'Manual A',pts:12,diff:1},{team:'Manual B',pts:12,diff:7}]);read(raw);
 assert.deepEqual(S.spImp.res.cl.rows.map(r=>r.rangSource),[1,2,3]);add();
 assert.equal(saved,null,'aucune écriture au stade brouillon');
 viewSport();bar.preview();assert.equal(saved,null,'aperçu sans écriture');
 assert.deepEqual(names(preview.tables.test),expected);
 let data=publish();assert.deepEqual(data.tables.test,preview.tables.test,'aperçu = publié');
 assert.deepEqual(data.tables.test.map(r=>r.pts),[12,8,8],'points nets préservés (dont pénalité)');
 assert.deepEqual(data.tables.test.map(r=>r.rangSourceTotal),[3,3,3]);
 assert.equal(data.tables.other[0].team,'Manual B','autre sport non marqué : tri historique');
 assert.deepEqual(publicView({CASA_SPORT:data}).map(r=>[r.rank,r.team]),[['1','FC Leader'],['2','AS Alpha'],['3','FC Beta']]);
 const baseline=data.tables.test;await Promise.resolve();
 setup(baseline);read(raw);S.spImp.res.mode='completer';add();data=publish();noRanks(data.tables.test);assert.deepEqual(names(data.tables.test),standard);await Promise.resolve();
 setup(baseline);read(raw);S.spImp.res.cl.rows[2].ok=false;add();data=publish();noRanks(data.tables.test);assert.equal(data.tables.test.length,2);await Promise.resolve();
 setup(baseline);read(raw.split('\\n').slice(0,3).join('\\n'));add();data=publish();noRanks(data.tables.test);await Promise.resolve();
 setup();read(raw.replace('2  AS Alpha','1  AS Alpha'));add();data=publish();noRanks(data.tables.test);assert.deepEqual(names(data.tables.test),standard);await Promise.resolve();
 setup();read(raw.replace('2  AS Alpha','4  AS Alpha'));add();data=publish();noRanks(data.tables.test);await Promise.resolve();
 setup();read(raw.replace('2  AS Alpha','AS Alpha'));add();data=publish();noRanks(data.tables.test);await Promise.resolve();
 setup(baseline);S.sp.tables.test.pop();noRanks(spNormaliserClassement(S.sp.tables.test));
 setup(baseline);const ui=viewSport();const points=find(ui,e=>e.tag==='input'&&e.attrs['aria-label']==='Points');assert(points);
 points.attrs.oninput({target:{value:'13'}});noRanks(S.sp.tables.test);viewSport();bar.preview();assert.deepEqual(names(preview.tables.test),standard);
 setup(baseline);const ui2=viewSport();const form=find(ui2,e=>e.tag==='input'&&e.attrs['aria-label']==='Forme');form.attrs.oninput({target:{value:'VVVNN'}});assert.deepEqual(names(spNormaliserClassement(S.sp.tables.test)),expected);
 setup();S.spImp.creerClubs=false;const file=find(last,e=>e.tag==='input'&&e.attrs.type==='file'&&e.attrs.accept);assert(file);
 file.attrs.onchange({target:{value:null,files:[{name:'classement.json',text:()=>Promise.resolve(JSON.stringify({classement:baseline.map(({rangSourceTotal,...r})=>r)}))}]}});
 await new Promise(resolve=>setTimeout(resolve,0));data=publish();assert.deepEqual(names(data.tables.test),expected);await Promise.resolve();
 setup();S.spImp.creerClubs=false;const file2=find(last,e=>e.tag==='input'&&e.attrs.type==='file'&&e.attrs.accept);
 file2.attrs.onchange({target:{value:null,files:[{name:'classement.json',text:()=>Promise.resolve(JSON.stringify({classement:baseline.slice(0,2)}))}]}});
 await new Promise(resolve=>setTimeout(resolve,0));data=publish();noRanks(data.tables.test);await Promise.resolve();
 assert.deepEqual(errors,[]);
};
`)(IR,raw,expected,standard,assert,publicView);
tests().then(()=>console.log('OK : import classé, aperçu, publication simulée, rangs publics, partiel, incomplet, saisie, autres sports, JSON'),e=>{console.error(e);process.exitCode=1;});
