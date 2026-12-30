// Génère contenus/carte-monde.js (fond de carte de « Devine le joueur ») à partir du paquet npm world-atlas (Natural Earth).
// Usage : npm pack world-atlas@2 topojson-client@3, extraire dans /tmp/geo/wa et /tmp/geo/tjc, puis
//   node outils/carte-monde.js 50m 0.05 0.02 contenus/carte-monde.js
const tj=require('/tmp/geo/tjc/dist/topojson-client.js');const fs=require('fs');
const [res,tol,minA,outf]=[process.argv[2],+process.argv[3],+process.argv[4],process.argv[5]||'/tmp/geo/carte.js'];
const topo=JSON.parse(fs.readFileSync('/tmp/geo/wa/package/countries-'+res+'.json'));
const fc=tj.feature(topo,topo.objects.countries);const R=Math.PI/180;
const P=([lo,la])=>{la=Math.max(-80,Math.min(84,la));return [lo*10, -Math.log(Math.tan(Math.PI/4+la*R/2))/R*10];};
function dp(pts,t){if(pts.length<3)return pts;const keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1;const st=[[0,pts.length-1]];
 while(st.length){const[a,b]=st.pop();let md=0,mi=-1;const[ax,ay]=pts[a],[bx,by]=pts[b];const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)||1e-9;
 for(let i=a+1;i<b;i++){const d=L<1e-6?Math.hypot(pts[i][0]-ax,pts[i][1]-ay):Math.abs(dy*pts[i][0]-dx*pts[i][1]+bx*ay-by*ax)/L;if(d>md){md=d;mi=i;}}
 if(md>t){keep[mi]=1;st.push([a,mi],[mi,b]);}}return pts.filter((_,i)=>keep[i]);}
const out=[];let n=0;
for(const f of fc.features){if(f.properties.name==='Antarctica'||!f.geometry)continue;const g=f.geometry;
 const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;let d='';
 for(const poly of polys)for(const ring of poly){
  // longitudes rendues continues (Russie, Fidji…) : pas de trait d'un bout à l'autre de la carte
  let lo0=null;const un=ring.map(([a,b])=>{if(lo0!==null){while(a-lo0>180)a-=360;while(a-lo0<-180)a+=360;}lo0=a;return [a,b];});
  let pts=dp(un.map(P),tol*10).map(([x,y])=>[Math.round(x),Math.round(y)]);
  pts=pts.filter((p,i)=>i===0||p[0]!==pts[i-1][0]||p[1]!==pts[i-1][1]);if(pts.length<4){continue;}
  let A=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];A+=p[0]*q[1]-q[0]*p[1];}
  if(Math.abs(A/2)<minA*100)continue;
  d+='M'+pts[0][0]+' '+pts[0][1]+'l'+pts.slice(1).map((p,i)=>(p[0]-pts[i][0])+' '+(p[1]-pts[i][1])).join(' ').replace(/ -/g,'-')+'z';n++;}
 if(d)out.push(d);}
const js='/*! Casa Besports — fond de carte du monde pour « Devine le joueur » (js/jeux.js). Tracés : Natural Earth 1:'+res.replace('m','')+' millions, domaine public (paquet npm world-atlas 2). Projection de Mercator, unité = 1/10 de degré : x = 10 × longitude, y = 10 × latitude de Mercator (vers le bas). Fichier généré par outils/carte-monde.js. */\nwindow.CASA_CARTE_MONDE = '+JSON.stringify(out)+';\n';
fs.writeFileSync(outf,js);console.log(res,tol,minA,'rings',n,'bytes',js.length);
