// Identifiant de catalogue conservé pour les commandes et paniers existants.
window.CasaPatchwork = (function () {
  var ID = 'patchwork-ma-ville';
  var PALETTE = [
    ['NU', 'Bleu nuit', '#10283a'], ['OR', 'Or', '#f2b33d'], ['BL', 'Blanc', '#ffffff'], ['RO', 'Rouge', '#c8102e'],
    ['BO', 'Bordeaux', '#7a1f2b'], ['VE', 'Vert', '#0e7a3e'], ['CI', 'Ciel', '#7fb6e3'], ['MA', 'Marine', '#1f3f8f'],
    ['JA', 'Jaune', '#ffd23f'], ['OA', 'Orange', '#e8742a'], ['NO', 'Noir', '#141414'], ['GA', 'Gris galet', '#9aa3a8']
  ];

  var styles = ['Classique','Rayures','Diagonale'];
  var DEF = {open:false, club:'', custom:'', primary:'MA', trim:'BL', style:1, face:'avant', nom:'', num:'', size:null, err:''};
  var col = function (code) { return PALETTE.find(function (p) { return p[0] === code; }) || PALETTE[0]; };
  var clair = function (hex) { var n = parseInt(hex.slice(1), 16); var r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62; };

  function clubName(p) { return (p.club === '*' ? p.custom : p.club).trim().replace(/\s+/g,' '); }
  function config(p) { return [clubName(p), styles[p.style], 'Fond ' + col(p.primary)[1], 'Détails ' + col(p.trim)[1]].join(' · '); }
  function code(p) { return ('CLUB ' + p.primary + '/' + p.trim + ' ' + styles[p.style] + ' ' + clubName(p)).slice(0,60); }
  function vm(app,X) {
    var pw = Object.assign({},DEF,app.state.patch||{});
    var set = function(o){ app.setState({patch:Object.assign({},pw,o,{err:o.err||''})}); };
    var prod = (X.products||[]).find(function(p){return p.id===ID;});
    if(!prod) return {show:false};
    var prix=Number(prod.price), dos=pw.nom.trim()||pw.num ? 8:0, arriere=pw.face==='dos';
    var names=pw.open ? Array.from(new Set(app.data().clubs.map(function(c){return c.name;}).filter(Boolean))).sort(function(a,b){return a.localeCompare(b,'fr');}):[];
    var club=clubName(pw).toUpperCase()||'VOTRE CLUB';
    var split=club.split(' '), line1=club,line2='';
    if(club.length>17 && split.length>1){
      var cut=1;
      for(var i=1;i<split.length;i++) if(Math.abs(split.slice(0,i).join(' ').length-club.length/2)<Math.abs(split.slice(0,cut).join(' ').length-club.length/2)) cut=i;
      line1=split.slice(0,cut).join(' ');line2=split.slice(cut).join(' ');
    }
    function palette(key){return PALETTE.map(function(p){return {nom:p[1],hex:p[2],on:pw[key]===p[0]?'true':'false',pick:function(){var change={};change[key]=p[0];set(change);}};});}
    var front = pw.style===1?'M80 127H320 M80 163H320 M80 199H320 M80 322H320 M80 358H320 M80 394H320 M80 430H320 M80 466H320':pw.style===2?'M325 90L75 395':'M80 178H320';
    var ink=clair(col(pw.primary)[2])?'#10283a':'#ffffff';
    var backName=pw.nom.trim().toUpperCase() || (dos?'':'VOTRE NOM');
    var sizes=prod.sizes||[];
    return {
      show: !!prod, open: pw.open, cls: pw.open ? 'is-open' : '', ferme: !pw.open, prix: prix + ' €',
      toggle: function () { set({ open: !pw.open }); if (!pw.open) setTimeout(function () { try { document.getElementById('atelier-patchwork').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 120); },

      avant:!arriere, arriere:arriere,
      primary:col(pw.primary)[2],trim:col(pw.trim)[2],ink:ink,pattern:front,patternWidth:[5,13,46][pw.style],
      line1:line1,line2:line2,clubFont:Math.min(30,218/Math.max(line1.length,line2.length)*1.24).toFixed(1),
      clubs:[''].concat(names,['*']).map(function(n){return {v:n,l:n==='*'?'Autre club':n||'Choisir mon club',sel:n===pw.club};}),
      pickClub:function(e){var club=e.target.value;set({club:club,face:'avant'});},
      isCustom:pw.club==='*', custom:pw.custom, onCustom:function(e){set({custom:e.target.value.slice(0,36),face:'avant'});},
      styles:styles.map(function(n,i){return {label:n,on:pw.style===i?'true':'false',pick:function(){set({style:i,face:'avant'});}};}),
      mainColors:palette('primary'),trimColors:palette('trim'),
      mainLabel:col(pw.primary)[1],trimLabel:col(pw.trim)[1],
      faces: [['avant', 'Face'], ['dos', 'Dos']].map(function (f) { return { label: f[1], on: pw.face === f[0] ? 'true' : 'false', pick: function () { set({ face: f[0] }); } }; }),
      dosNom:backName,dosNum:pw.num||(dos?'':'10'),dosOp:dos?'1':'.55',nameFont:Math.min(34,220/Math.max(1,backName.length)*1.15).toFixed(1),
      nom: pw.nom, num: pw.num,
      onNom: function (e) { set({ nom: String(e.target.value || '').replace(/[^A-Za-zÀ-ÿ' -]/g, '').slice(0, 12), face: 'dos' }); },
      onNum: function (e) { set({ num: String(e.target.value || '').replace(/\D/g, '').slice(0, 2), face: 'dos' }); },
      tailles: sizes.map(function (t) { return { label: t, on: pw.size === t ? 'true' : 'false', pick: function () { set({ size: t }); } }; }),

      total:(prix+dos).toLocaleString('fr-FR')+' €',dosPrix:dos?'Flocage inclus (+8 €)':'Flocage facultatif (+8 €)',
      err:pw.err,
      ajouter:function(){
        if(!clubName(pw))return set({err:'Indiquez le nom de votre club.'});
        if(!sizes.includes(pw.size))return set({err:'Choisissez une taille.'});
        if(prod.disponibilite==='rupture')return set({err:'Ce maillot est en rupture de stock.'});
        var perso=[pw.nom.trim().toUpperCase(),pw.num].filter(Boolean).join(' ');
        app.addLine(prod,0,pw.size,1,perso,prix+dos,{config:config(pw),code:code(pw)});
        set({err:''});app.setState({cartOpen:true});
      }
    };
  }
  return {ID:ID,vm:vm,config:config,code:code,PALETTE:PALETTE};
})();
