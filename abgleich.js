/* Abgleich: Kontoauszug gegen Buchungen (fehlt, doppelt, abweichend) und die Rechnung von „Noch frei verfügbar“ zum Kontostand.
   Bei monatlichen Kontoauszügen (aus.monat) nur der erste Teil, denn dort nennt die Bank beide Kontostände. Ohne Oberfläche, ändert und speichert nichts. */
const ABGLEICH=(()=>{
"use strict";
const{sum,mein,unter,tageSeit,haendler,monatVon}=KERN,TAGE=3;
const gemeinsam=(a,b)=>{for(const w of a)if(b.has(w))return true;return false};
/* aus: gelesener Auszug, konto: sein Name in der App, stand: Kontostand am Ende des Auszugs in Tausendstel Euro */
function pruefe(aus,bs,einst,konto,stand,heute,davor=null){const M=!!aus.monat;
 const T=KERN.baum(einst),art=x=>unter(T,x.u).art,voll=x=>art(x)==="ein"?x.g:-x.g,nah=(a,b)=>Math.abs(tageSeit(a,b))<=TAGE;
 const bis=aus.bis<heute?aus.bis:heute,m=bis.slice(0,7),m1=m+"-01",draussen=new Map((einst.draussen||[]).map(x=>[x.id,x]));
 /* 1. Zeilen des Auszugs und Buchungen einander zuordnen. Gruppen: {z: Zeilen, x: Buchungen} */
 const zeilen=M?aus.ums.map(u=>({u,b:u.b,art:"",treff:[],h:haendler(u.name,u.zweck)})):AUSZUG.ordne(aus,bs,einst,konto);
 const Z=zeilen.filter(e=>e.b).map(e=>({e,d:e.u.d,b:e.b,t:e.x?.t||e.u.name,h:e.h,x:null})),G=[],zu=new Map();
 const verbinde=(z,xs)=>{let g=xs.map(x=>zu.get(x.id)).find(Boolean);if(!g)G.push(g={z:[],x:[]});g.z.push(z);z.g=g;for(const x of xs)if(!zu.has(x.id)){zu.set(x.id,g);g.x.push(x)}};
 for(const z of Z)if(z.e.art==="bekannt"&&z.e.treff.length)verbinde(z,z.e.treff);
 /* gleicher Betrag, dann gleicher Händler mit anderem Betrag; nächster Tag zuerst */
 const hier=bs.filter(x=>x.k===konto&&x.g);
 /* Die Kennungen des monatlichen Auszugs sind andere als die der Umsatzliste: hier zählen Betrag und Tag, auch bei nicht Übernommenem */
 if(M){const p=[],weg=new Set(),frei=[...draussen.values()].filter(x=>x.k===konto);draussen.clear();
  for(const z of Z){for(const x of hier)if(x.id===z.e.u.id)p.push([-1,z,x,null]);else if(voll(x)===z.b&&nah(x.d,z.d))p.push([2*Math.abs(tageSeit(x.d,z.d))+(gemeinsam(haendler(x.t),z.h)?0:1),z,x,null]);
   for(const q of frei)if(q.id===z.e.u.id)p.push([-1,z,null,q]);else if(q.b===z.b&&nah(q.d,z.d))p.push([2*Math.abs(tageSeit(q.d,z.d))+(gemeinsam(haendler(q.n),z.h)?0:1),z,null,q])}
  for(const[,z,x,q]of p.sort((a,b)=>a[0]-b[0])){if(z.g||draussen.has(z.e.u.id))continue;if(x){if(!zu.has(x.id))verbinde(z,[x])}else if(!weg.has(q)){weg.add(q);draussen.set(z.e.u.id,q)}}}
 const paare=(xs,passt)=>{const p=[];for(const z of Z)if(!z.g&&!draussen.has(z.e.u.id))for(const x of xs)if(!zu.has(x.id)&&nah(x.d,z.d)&&passt(z,x))p.push([Math.abs(tageSeit(x.d,z.d)),z,x]);
  for(const[,z,x]of p.sort((a,b)=>a[0]-b[0]))if(!z.g&&!zu.has(x.id))verbinde(z,[x])};
 paare(hier,(z,x)=>voll(x)===z.b&&gemeinsam(haendler(x.t),z.h));paare(hier,(z,x)=>voll(x)===z.b);
 paare(hier,(z,x)=>Math.sign(voll(x))===Math.sign(z.b)&&gemeinsam(haendler(x.t),z.h));
 /* 2. Was nicht passt */
 /* Am ersten und letzten Tag kann eine Buchung im Auszug davor oder danach stehen. Kennt die App den davor, prüft sie den ersten Tag mit */
 const vorher=davor?davor.ums.filter(u=>u.d===aus.von).map(u=>u.b):[],erster=new Set();
 if(M&&davor)for(const x of hier)if(x.d===aus.von&&!zu.has(x.id)){const i=vorher.indexOf(voll(x));i<0?erster.add(x.id):vorher.splice(i,1)}
 const drin=x=>M?x.d>aus.von&&x.d<aus.bis||erster.has(x.id):x.d>=aus.von&&x.d<=aus.bis,fehlt=[],weg=[],anders=[],doppelt=[],nurApp=[],betrag=[];
 for(const z of Z)if(!z.g){const q=draussen.get(z.e.u.id);(q?q.da?anders:weg:z.e.da?anders:z.e.weg?weg:fehlt).push(z)}
 for(const g of G){const a=sum(g.z.map(z=>z.b)),b=sum(g.x.map(voll));if(a!==b)betrag.push({x:g.x[0],n:g.x.length,auszug:a,app:b})}
 /* vielleicht doppelt: eine weitere Buchung mit gleichem Betrag, ähnlichem Tag und gleichem Händler oder gleicher Kategorie */
 const vergeben=new Set(),zwilling=x=>{const h=haendler(x.t),z=Z.filter(z=>z.g&&!vergeben.has(z)&&z.b===voll(x)&&nah(x.d,z.d)&&(gemeinsam(h,z.h)||(x.hand||x.k===konto)&&z.g.x.some(y=>y.u===x.u))).sort((a,b)=>Math.abs(tageSeit(x.d,a.d))-Math.abs(tageSeit(x.d,b.d)))[0];if(z)vergeben.add(z);return z};
 const zw=new Set();for(const x of bs){if(!x.g||zu.has(x.id)||x.d<aus.von||x.d>aus.bis&&!nah(x.d,aus.bis)||M&&x.k===konto&&!drin(x))continue;const z=zwilling(x);
  if(z){doppelt.push({x,y:z.g.x[0]});zw.add(x.id)}else if(x.k===konto&&drin(x))nurApp.push(x)}
 if(M){const diff=sum(Z.map(z=>z.b)),app=diff-sum(fehlt.map(z=>z.b))+sum(betrag.map(q=>q.app-q.auszug))+sum([...nurApp,...doppelt.map(q=>q.x).filter(x=>x.k===konto)].map(voll));
  return{zeilen:Z.length,fehlt,draussen:weg,anders,doppelt,nurApp,betrag,diff,app,anf:aus.anf,end:aus.end}}
 /* 3. Rechnung für den Monat, in dem der Auszug endet */
 const F=KERN.feste(T,bs,einst,heute),f=KERN.frei(T,bs,F,m,heute),posten=new Map();
 const dazu=(k,b,t,d,x)=>{if(!b)return;const p=posten.get(k)||{k,b:0,l:[]};p.b+=b;if(t)p.l.push({t,d,b,x});posten.set(k,p)};
 /* so viel trägt eine Buchung zu „Noch frei verfügbar“ bei */
 const zaehlt=x=>monatVon(x)!==m||KERN.ungeklaert(x)||KERN.neutral(T,x)?0:art(x)==="ein"?mein(x):-mein(x);
 const imFenster=d=>d>=m1&&d<=aus.bis,fenster=Z.filter(z=>imFenster(z.d));let bewegt=sum(fenster.map(z=>z.b));
 const aufKonto=x=>{const v=voll(x),c=zaehlt(x);if(c||monatVon(x)===m&&!KERN.ungeklaert(x)&&!KERN.neutral(T,x))return dazu("anteil",v-c,x.t,x.d,x);
  dazu(KERN.ungeklaert(x)?"ungeklaert":KERN.neutral(T,x)?x.u==="Bargeld abgehoben"?"bargeld":"umbuchung":x.u==="Gehalt"?"gehaltNeu":"datum",v,x.t,x.d,x)};
 const nichtImMonat=(x,d)=>dazu(x.u==="Gehalt"&&d<m1?"gehaltAlt":"datum",-zaehlt(x),x.t,x.d,x);
 for(const g of G){const z=g.z.filter(z=>imFenster(z.d));if(!z.length){for(const x of g.x)nichtImMonat(x,g.z[0].d);continue}
  for(const x of g.x)aufKonto(x);dazu("betrag",sum(z.map(z=>z.b))-sum(g.x.map(voll)),g.x[0].t,g.x[0].d,g.x[0])}
 for(const x of bs)if(!zu.has(x.id)){const c=zaehlt(x);
  if(zw.has(x.id))dazu("doppelt",-c,x.t,x.d,x);
  else if(x.k!==konto)dazu("k:"+x.k,-c,x.t,x.d,x);
  /* Der Auszug beginnt erst im Lauf des Monats: davor gelten die Buchungen der App */
  else if(x.d>=m1&&x.d<aus.von){bewegt+=voll(x);aufKonto(x)}
  else if(x.d<m1)nichtImMonat(x,x.d);
  else dazu(x.d>aus.bis?"danach":"nurApp",-c,x.t,x.d,x)}
 for(const[k,l]of[["fehlt",fehlt],["draussen",weg],["anders",anders]])for(const z of l)if(imFenster(z.d))dazu(k,z.b,z.t,z.d);
 /* Erwartetes und anteilig Gerechnetes steht in keiner Buchung */
 const w=new Map([...f.ein,...f.aus].map(p=>[p.e,p.w]));
 for(const e of F.l){const s=sum(e.l.filter(x=>monatVon(x)===m).map(x=>Math.abs(mein(x)))),b=-e.f*((w.get(e)||0)-s);dazu(e.r>1?"anteilig":e.f>0?"erwartet":"ausstehend",b,e.x.t,"",null)}
 const anfang=stand-bewegt;
 /* Eingänge minus Ausgänge im Zeitraum des Auszugs: laut Bank und laut App. Zugeordnete Buchungen zählen mit, auch wenn ihr Tag knapp davor oder danach liegt */
 const diff=sum(Z.map(z=>z.b)),da=new Set(G.flatMap(g=>g.x).filter(x=>x.k===konto&&!drin(x)).map(x=>x.id)),app=sum(KERN.bewegungen(T,bs,einst,konto).filter(y=>drin(y)||da.has(y.x?.id)).map(y=>y.b));
 return{m,bis,m1,luecke:aus.von>m1,zeilen:Z.length,fehlt,draussen:weg,anders,doppelt,nurApp,betrag,frei:f.rest,anfang,diff,app,stand,posten:[...posten.values()].filter(p=>p.b||p.l.length),
  /* geht immer auf, sonst ist die Rechnung selbst falsch */offen:stand-f.rest-anfang-sum([...posten.values()].map(p=>p.b))}}
return{pruefe}})();
if(typeof module!=="undefined")module.exports=ABGLEICH;
