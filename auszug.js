/* Kontoauszug: Text mit Position -> Umsätze -> Vorschlag. Ohne Oberfläche, liest und speichert selbst nichts.
   seiten: je Seite [{s, x, y, w}], y wächst nach oben (wie pdf.js). */
const AUSZUG=(()=>{
"use strict";
const{Fehler,sauber}=KERN,NAH=3;
/* kurzer Prüfwert: zum Wiedererkennen genug, aus 6 Stellen lässt sich keine IBAN zurückrechnen */
const wert=(t,n=14)=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return((b>>>0).toString(16).padStart(8,"0")+(a>>>0).toString(16).padStart(8,"0")).slice(0,n)};
const isoTag=t=>{const m=/^(\d\d)\.(\d\d)\.(\d{4})$/.exec(t),d=m&&`${m[3]}-${m[2]}-${m[1]}`;return d&&KERN.istTag(d)?d:null};
const GELD=/^[-−+]?\d{1,3}(?:\.\d{3})*,\d\d$/;
/* Zeilen aus Stücken: Buchstabenpaare wie „ft“ liefert die Schrift einzeln, der Abstand entscheidet über das Leerzeichen */
function zeilen(st,nah=2){const l=[];for(const t of [...st].sort((a,b)=>b.y-a.y||a.x-b.x)){const z=l.at(-1);z&&Math.abs(z.y-t.y)<nah?z.t.push(t):l.push({y:t.y,t:[t]})}
 return l.map(z=>{let s="",e=null;for(const t of z.t.sort((a,b)=>a.x-b.x)){s+=(e!==null&&t.x-e>.8?" ":"")+t.s;e=t.x+t.w}return{y:z.y,x:z.t[0].x,s:s.replace(/\s+/g," ").trim()}})}
function liesDkb(seiten){
 const fremd=()=>new Fehler("Diese PDF kenne ich nicht. Es gehen Auszüge von DKB, Trade Republic, Scalable und easybank.");
 const S=seiten.map(p=>p.filter(t=>t.s.trim())),oben=(S[0]||[]).find(t=>t.s.trim()==="Datum")?.y??1e9,kopf=zeilen((S[0]||[]).filter(t=>t.y>oben+2)).map(z=>z.s),alles=kopf.join("\n");
 if(!S.some(p=>p.some(t=>/Deutsche Kreditbank/.test(t.s))))throw fremd();
 const n=/Anzahl der Transaktionen:\s*(\d+)/.exec(alles),zr=/Zeitraum:\s*(\S+)\s*[–-]\s*(\S+)/.exec(alles),ib=/\bDE\d{2}(?:\s?\d{4}){4}\s?\d{2}\b/.exec(alles);
 const von=zr&&isoTag(zr[1]),bis=zr&&isoTag(zr[2]);if(!n||!von||!bis||!ib)throw fremd();
 const ums=[];
 for(const p of S){
  const sp=w=>p.find(t=>t.s.trim()===w),d=sp("Datum"),e=sp("Erläuterung"),b=p.find(t=>/^Betrag/.test(t.s.trim()));if(!d||!e||!b)continue;
  const fuss=p.find(t=>/^Deutsche Kreditbank AG$/.test(t.s.trim())&&t.x<e.x),unten=fuss?fuss.y+4:0,f=p.filter(t=>t.y<d.y-2&&t.y>unten),
   betr=f.filter(t=>t.x>b.x-25&&GELD.test(t.s.trim())),neu=[];
  for(const t of f)if(t.x<e.x-20){const tag=isoTag(t.s.trim()),g=betr.find(q=>Math.abs(q.y-t.y)<2);if(!tag||!g)throw new Fehler("Eine Zeile im Auszug ist nicht lesbar. Es wurde nichts übernommen.");neu.push({d:tag,b:KERN.betrag(g.s.trim()),y:t.y,z:[]})}
  neu.sort((a,c)=>c.y-a.y);
  for(const z of zeilen(f.filter(t=>t.x>=e.x-20&&!betr.includes(t)))){const u=neu.filter(q=>q.y>z.y-2).at(-1)||ums.at(-1);if(u)u.z.push(z.s)}
  ums.push(...neu);
 }
 if(ums.length!==+n[1])throw new Fehler(`Im Auszug stehen ${n[1]} Umsätze, lesbar waren ${ums.length}. Es wurde nichts übernommen.`);
 if(ums.some(u=>u.d<von||u.d>bis||!u.z.length||u.b===null))throw new Fehler("Der Auszug ist nicht vollständig lesbar. Es wurde nichts übernommen.");
 /* Inhaber: Zeilen über der IBAN bis zur Straße (erste Ziffer) */
 const li=zeilen(S[0].filter(t=>t.x<300&&t.y>oben+2)).map(z=>z.s),inh=[];for(const z of li){if(/\d/.test(z)||/^Auszug/.test(z)){if(inh.length)break;continue}inh.push(...z.split(/\s+und\s+|\s*&\s*/))}
 const zahl=new Map(),kz=wert(ib[0].replace(/\s/g,""),6);
 /* Kontostand, falls der Auszug einen für das Ende des Zeitraums nennt. Er ist nur ein Vorschlag, der Nutzer bestätigt ihn */
 const st=[...alles.matchAll(/\b(?:Kontostand|Saldo)\b(?: (?:am|vom|zum|per))?:? ?(\d\d\.\d\d\.\d{4})?[^\d\n+−-]{0,20}([-−+]?\d{1,3}(?:\.\d{3})*,\d\d)(?!\d)/g)].filter(q=>!q[1]||isoTag(q[1])===bis);
 return{kennung:kz,stand:st.length===1?KERN.betrag(st[0][2].replace("+","")):null,von,bis,inhaber:inh.map(t=>t.replace(/\b(?:Herrn?|Frau|Eheleute|Dr\.|Prof\.)\s*/g,"").trim()).filter(Boolean),
  ums:ums.map(({d,b,z})=>{const r=[kz,d,b,...z].join("|"),i=(zahl.get(r)||0)+1;zahl.set(r,i);return{id:wert(r+"|"+i),d,b,name:sauber(z[0]),zweck:z.slice(1).filter(q=>!/^(?:IBAN\b|[A-Z]{2}\d{2}[A-Z0-9]{8,})/.test(q)).join(" ")}})};
}
/* Monatlicher Kontoauszug der DKB: Alter und neuer Kontostand stehen dabei, die erste Zeile je Umsatz ist die Buchungsart. Der Auszug endet mitten am Tag,
   Umsätze vom ersten Tag stehen meist im Auszug davor. Kennungen beginnen mit M: Die Umsatzliste vergibt für denselben Umsatz andere */
function liesMonat(seiten){
 const kaputt=()=>new Fehler("Der Kontoauszug ist nicht vollständig lesbar. Es wurde nichts übernommen."),S=seiten.map(p=>p.filter(t=>t.s.trim())),kopf=zeilen(S[0]||[]).map(z=>z.s),alles=kopf.join("\n"),
  nr=/^Kontoauszug (\d+\/\d{4})/m.exec(alles),ib=/\bDE\d{2}(?:\s?\d{4}){4}\s?\d{2}\b/.exec(alles),GELD1=/([-−]?\d{1,3}(?:\.\d{3})*,\d\d)$/;
 if(!nr||!ib)throw kaputt();let anf=null,end=null;const roh=[];
 for(const p of S){if(end)break;const sp=re=>p.find(t=>re.test(t.s.trim())),d=sp(/^Datum$/),e=d&&p.find(t=>t.s.trim()==="Erläuterung"&&Math.abs(t.y-d.y)<2),b=d&&p.find(t=>/^Betrag/.test(t.s.trim())&&Math.abs(t.y-d.y)<2);if(!e||!b)continue;
  const fuss=p.filter(t=>/^Deutsche Kreditbank AG$/.test(t.s.trim())&&t.y<d.y).sort((x,y)=>y.y-x.y)[0],f=p.filter(t=>t.y<d.y-2&&t.y>(fuss?fuss.y+4:0));
  for(const z of zeilen(f)){const st=/^Kontostand am (\d\d\.\d\d\.\d{4})/.exec(z.s),g=GELD1.exec(z.s),u=z.x<e.x-20&&/^(\d\d\.\d\d\.\d{4}) (.*)$/.exec(z.s);
   if(st){const tag=isoTag(st[1]),n=g&&KERN.betrag(g[1]);if(!tag||g===null||n===null)throw kaputt();if(!anf)anf={d:tag,b:n};else{end={d:tag,b:n};break}}
   else if(u){const tag=isoTag(u[1]),n=g&&KERN.betrag(g[1]);if(!anf||!tag||g===null||n===null)throw kaputt();roh.push({d:tag,b:n,art:u[2].slice(0,-g[1].length).trim(),z:[]})}
   else if(roh.length&&z.x>=e.x-20)roh.at(-1).z.push(z.s)}}
 if(!anf||!end)throw kaputt();
 if(anf.b+roh.reduce((n,u)=>n+u.b,0)!==end.b)throw new Fehler("Alter Kontostand, Umsätze und neuer Kontostand passen nicht zusammen. Es wurde nichts übernommen.");
 const i=ib[0].replace(/\s/g,""),kz=wert(i,6),li=zeilen(S[0].filter(t=>t.x<300)).map(z=>z.s),ab=li.findIndex(s=>/^Deutsche Kreditbank AG/.test(s)),inh=[];
 for(const s of li.slice(ab+1)){if(/\d/.test(s))break;inh.push(...s.replace(/\b(?:Herrn?|Frau|Eheleute|Dr\.|Prof\.)\s*/g,"").split(/\s+und\s+|\s*&\s*/))}
 /* Die Bank bricht lange Texte mitten im Wort um; Kennnummern helfen nicht beim Erkennen */
 const rein=t=>sauber(t.replace(/Gläubiger-ID:?\s*\S*/g," ").replace(/PP\.\d+\.PP(?: PAYPAL)?|Agt\(\S+/g," ").replace(/I ?h ?r ?E ?i ?n ?k ?a ?u ?f ?b ?e ?i\b/gi,"Ihr Einkauf bei").split(" ").filter(w=>!(w.length>9&&/\d/.test(w)&&/^[A-Z\d]+$/.test(w))).join(" ")).slice(0,160),zahl=new Map();
 return{monat:nr[1],kennung:kz,von:anf.d,bis:end.d,anf:anf.b,end:end.b,stand:end.b,inhaber:inh.map(t=>t.trim()).filter(Boolean),
  ums:roh.map(({d,b,art,z})=>{const r=[kz,d,b,art,...z].join("|"),n=(zahl.get(r)||0)+1;zahl.set(r,n);return{id:"M"+wert(r+"|"+n,13),d,b,name:sauber(z[0]||art)||art||"Ohne Text",zweck:rein(z.slice(1).join(" ")+(/Geldautomat/.test(art)?" Geldautomat":""))}})}}
/* Trade Republic: Tag, Monat und Jahr stehen übereinander, Betrag und Saldo auf Höhe des Monats. Vorzeichen und Vollständigkeit kommen aus dem Saldo */
const MONATE=["jan","feb","mär|mar","apr","mai|may","jun","jul","aug","sep","okt|oct","nov","dez|dec"],TYP=/^(Kartentransaktion|Überweisung|Handel|Zinsen|Bonus|Erträge|Lastschrift|Empfehlung|Prämie|Gebühren?|Steuern?|Card Transaction|Transfer|Trade|Interest Payment|Interest|Reward)\b\s*/i;
const wortTag=t=>{const m=/^(\d\d?)\.? ([A-Za-zä]{3,9})\.? (\d{4})$/.exec(t.trim()),i=m?MONATE.findIndex(x=>new RegExp(`^(?:${x})`,"i").test(m[2])):-1,d=i>=0&&`${m[3]}-${String(i+1).padStart(2,"0")}-${m[1].padStart(2,"0")}`;return d&&KERN.istTag(d)?d:null};
function liesTr(seiten){
 const kaputt=()=>new Fehler("Der Auszug von Trade Republic ist nicht vollständig lesbar. Es wurde nichts übernommen."),S=seiten.map(p=>p.filter(t=>t.s.trim())),Z0=zeilen(S[0]||[]),E="(-?[\\d.]+,\\d\\d) €";
 const zr=/(\d\d? \S+ \d{4}) [–-] (\d\d? \S+ \d{4})/.exec(Z0.map(z=>z.s).join("\n")),von=zr&&wortTag(zr[1]),bis=zr&&wortTag(zr[2]),kto=Z0.map(z=>new RegExp(`^Cashkonto ${E} ${E} ${E} ${E}$`).exec(z.s)).find(Boolean);
 if(!von||!bis||!kto)throw new Fehler("Diese PDF ist kein Kontoauszug von Trade Republic mit deutschen Überschriften.");
 const[anf,ein,aus,end]=kto.slice(1).map(KERN.betrag),ums=[],zahl=new Map(),paar=new RegExp(`^(.*?)\\s*${E} ${E}$`);let saldo=anf,sEin=0,sAus=0;
 for(const p of S){const l=zeilen(p),k=l.find(z=>/BESCHREIBUNG.*SALDO/.test(z.s));if(!k)continue;const ende=l.find(z=>z.y<k.y&&/^BARMITTELÜBERSICHT/.test(z.s)),fuss=l.find(z=>z.y<k.y&&/^Trade Republic Bank GmbH/i.test(z.s)),unten=Math.max(ende?.y??0,fuss?.y??0)+2,f=p.filter(t=>t.y<k.y-2&&t.y>unten),links=f.filter(t=>t.x<95),
   T=zeilen(f.filter(t=>t.x>=95)).map(z=>({...z,m:paar.exec(z.s)})),A=T.filter(z=>z.m);
  if(links.length!==A.length*3)throw kaputt();
  for(const a of A){a.d=wortTag(links.filter(t=>Math.abs(t.y-a.y)<12).sort((x,y)=>y.y-x.y).map(t=>t.s.trim()).join(" "));a.typ=(TYP.exec(a.m[1])||[])[1]||"";a.z=[{y:a.y,s:a.m[1].replace(TYP,"")}];if(!a.d)throw kaputt()}
  for(const z of T)if(!z.m){const a=A.reduce((x,y)=>Math.abs(y.y-z.y)<Math.abs(x.y-z.y)?y:x,A[0]);if(!a)throw kaputt();a.z.push(z)}
  for(const a of A){const g=KERN.betrag(a.m[2]),neu=KERN.betrag(a.m[3]),b=neu-saldo;if(g===null||neu===null||Math.abs(b)!==Math.abs(g)||a.d<von||a.d>bis)throw kaputt();saldo=neu;b>0?sEin+=b:sAus-=b;
   const voll=a.z.sort((x,y)=>y.y-x.y).map(z=>z.s).filter(Boolean).join(" "),i=[a.d,b,a.typ,voll].join("|"),n=(zahl.get(i)||0)+1;zahl.set(i,n);
   const plan=/savings plan|sparplan/i.test(voll),zins=/^(Zinsen|Bonus|Interest|Reward)/i.test(a.typ),name=plan?"Wertpapiere & ETF":zins?"Zinsen & Kapitalerträge":voll.replace(/\s*\([^()]*\)\s*$/,"").replace(/^(?:Incoming transfer from|Outgoing transfer (?:for|to)|Eingehende Überweisung von|Ausgehende Überweisung an)\s+/i,"").replace(/,\s*exchange rate:.*$/i,"").replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{8,}\b/g,"");
   ums.push({id:wert(`TR|${i}|${n}`),d:a.d,b,name:sauber(name)||a.typ||"Ohne Text",zweck:"",fest:plan&&b<0?"Wertpapiere & ETF":zins&&b>0?"Zinsen & Kapitalerträge":""})}}
 if(saldo!==end||sEin!==ein||sAus!==aus)throw new Fehler("Anfangssaldo, Umsätze und Endsaldo passen nicht zusammen. Es wurde nichts übernommen.");
 const y1=Z0.find(z=>/TRADE REPUBLIC BANK/i.test(z.s))?.y??1e9,inh=[];for(const z of zeilen(S[0].filter(t=>t.x<300&&t.y<y1-2))){if(/\d/.test(z.s))break;inh.push(...z.s.split(/\s+und\s+|\s*&\s*/))}
 return{konto:"Trade Republic",von,bis,inhaber:inh.map(t=>t.trim()).filter(Boolean),ums};
}
/* Kreditkarte easybank (früher Barclays): Beleg- und Buchungstag, Beschreibung, Betrag mit nachgestelltem Vorzeichen, Folgezeilen darunter */
const KARTENKONTO="easybank";
function liesKarte(seiten){
 const kaputt=()=>new Fehler("Der Kartenauszug ist nicht vollständig lesbar. Es wurde nichts übernommen."),S=seiten.map(p=>p.filter(t=>t.s.trim())),kopf=zeilen(S[0]||[]).map(z=>z.s).join("\n"),zr=/(\d\d\.\d\d\.\d{4}) [–-] (\d\d\.\d\d\.\d{4})/.exec(kopf),von=zr&&isoTag(zr[1]),bis=zr&&isoTag(zr[2]);
 const geld=t=>{const m=/^(\d{1,3}(?:\.\d{3})*,\d\d)\s*([+-]?)$/.exec(t.trim()),n=m?KERN.betrag(m[1]):null;return n===null||n&&!m[2]?null:m[2]==="-"?-n:n};
 let sp=null,alt=null,neu=null;const roh=[];
 for(const p of S){const f=w=>p.find(t=>t.s.trim()===w),b=f("Beschreibung"),g=p.find(t=>/^Betrag/.test(t.s.trim())&&b&&Math.abs(t.y-b.y)<2),k=p.find(t=>t.s.trim()==="Karte"&&b&&Math.abs(t.y-b.y)<2),oben=b&&g?b.y-2:1e9;if(b&&g)sp={b:b.x-5,k:(k?.x??g.x)-5,g:g.x-10};if(!sp||neu!==null)continue;
  const fuss=p.find(t=>/^Seite \d+ von \d+$/.test(t.s.trim()))?.y??66;
  const l=[];for(const t of p.filter(t=>t.y<oben&&t.y>fuss+2).sort((a,b)=>b.y-a.y||a.x-b.x)){const z=l.at(-1);z&&Math.abs(z.y-t.y)<2?z.t.push(t):l.push({y:t.y,t:[t]})}
  for(const{t}of l){if(neu!==null)break;const tage=t.filter(q=>q.x<sp.b).map(q=>q.s.trim()).join(" "),text=zeilen(t.filter(q=>q.x>=sp.b&&q.x<sp.k)).map(z=>z.s).join(" "),betr=t.filter(q=>q.x>=sp.g&&/\d,\d\d/.test(q.s)),v=betr.length?geld(betr.map(q=>q.s).join("")):null;
   if(betr.length&&v===null)throw kaputt();
   if(/^Alter Saldo\b/.test(text)){if(v===null||alt!==null)throw kaputt();alt=v}else if(/^Neuer Saldo\b/.test(text)){if(v===null)throw kaputt();neu=v}
   else if(/^\d\d\./.test(tage)){const d=isoTag(tage.slice(0,10));if(!d||v===null||!text)throw kaputt();roh.push({d,b:v,z:[text]})}
   else if(betr.length)throw kaputt();else if(text&&!/^(Beschreibung|Umsatzübersicht)/.test(text))roh.at(-1)?.z.push(text)}}
 if(!von||!bis||alt===null||neu===null)throw kaputt();
 if(alt+roh.reduce((n,u)=>n+u.b,0)!==neu)throw new Fehler("Alter Saldo, Umsätze und neuer Saldo der Karte passen nicht zusammen. Es wurde nichts übernommen.");
 const zahl=new Map();return{konto:KARTENKONTO,von,bis,inhaber:[],saldo:neu,ums:roh.map(({d,b,z})=>{const a=z.join(" "),i=[d,b,...z].join("|"),n=(zahl.get(i)||0)+1;zahl.set(i,n);
  const karte=/gebühr|sollzins|entgelt|jahresbeitrag/i.test(a)?"geb":b>0&&/lastschrift|\bzahlung\b|rückzahlung|überweisung|einzug/i.test(a)?"rueck":/barabhebung|bargeld|geldautomat|\batm\b/i.test(a)?"bar":"";
  return{id:wert(`EB|${i}|${n}`),d,b,name:sauber(z[0].replace(/^Gutschrift\s+/i,"").split(" ").filter(w=>!/^[A-Z]*\d{6,}$|^[A-Z]{2}\d{2}[A-Z0-9]{8,}$/.test(w)).join(" "))||"Ohne Text",zweck:"",karte}})};
}
/* Scalable Capital: Buchung, Wertstellung, Beschreibung, Betrag; unter Käufen und Verkäufen eine Zeile mit Stückzahl, Fonds und ISIN.
   Die Kontostände gelten nach Wertstellung: Nur Umsätze, deren Wertstellung im Zeitraum liegt, führen vom Anfangs- zum Endstand. */
const SCALABLE="Scalable",istSc=seiten=>{const l=zeilen(seiten[0]||[]).map(z=>z.s);return l.some(s=>/^Scalable Capital\b/.test(s))&&l.some(s=>/^Verrechnungskonto\b/.test(s))};
function liesSc(seiten){
 const kaputt=()=>new Fehler("Der Auszug von Scalable ist nicht vollständig lesbar. Es wurde nichts übernommen."),D="(\\d\\d\\.\\d\\d\\.\\d{4})",E="([+−–-]?\\s?[\\d.]+,\\d\\d) ?(?:EUR|€)",geld=t=>KERN.betrag(t.replace(/\s/g,"").replace(/[−–]/,"-").replace("+","")),
  REIHE=new RegExp(`^${D} ?${D} ?(.+?) ?${E}$`),ISIN=/\(?\b[A-Z]{2}[A-Z0-9]{9}\d\b\)?/;
 if(zeilen(seiten[0]||[]).some(z=>/^Rechnungsabschluss\b/.test(z.s)))throw new Fehler("Das ist der Rechnungsabschluss. Lies bitte den monatlichen Kontoauszug von Scalable ein.");
 const lies=nah=>{const S=seiten.map(p=>zeilen(p.filter(t=>t.s.trim()),nah).map(z=>z.s)),kopf=S[0]||[],finde=re=>kopf.map(s=>re.exec(s)).find(Boolean),zr=finde(new RegExp(`Zeitraum ${D} ?[–-] ?${D}`)),von=zr&&isoTag(zr[1]),bis=zr&&isoTag(zr[2]),
   st=kopf.map(s=>new RegExp(`^Kontostand am ${D} ${E}$`).exec(s)).filter(Boolean),stand=d=>{const m=st.find(m=>isoTag(m[1])===d);return m?geld(m[2]):null},R=[];
  if(!von||!bis||von>bis)throw kaputt();const anf=stand(von),end=von===bis&&st[1]?geld(st[1][2]):stand(bis);if(anf===null||end===null)throw kaputt();
  for(const l of S){let r=null;for(const s of l){
   if(new RegExp(`^${D} ?${D}`).test(s)){const m=REIHE.exec(s),d=m&&isoTag(m[1]),v=m&&isoTag(m[2]),b=m?geld(m[4]):null;if(!d||!v||b===null)throw kaputt();R.push(r={d,v,b,art:m[3].trim(),det:""})}
   else if(r&&!r.det&&/^[\d.,]+ ?Stk\b/.test(s))r.det=s;
   else if(r?.det&&!ISIN.test(r.det)&&ISIN.test(s)&&s.length<60)r.det+=" "+s;
   else r=null}}
  return{von,bis,R,diff:anf+R.reduce((n,r)=>n+(r.v>=von&&r.v<=bis?r.b:0),0)-end}};
 /* Spalten können in der Höhe leicht versetzt sein: genommen wird die Lesart, bei der der Kontostand aufgeht */
 let g=null;for(const nah of[2,4,7]){try{const x=lies(nah);if(!g||!x.diff)g=x;if(!x.diff)break}catch(f){if(!(f instanceof Fehler))throw f}}
 if(!g||g.diff&&!g.R.length)throw kaputt();
 const zahl=new Map(),ums=g.R.map(({d,v,b,art,det})=>{const i=[d,v,b,art,det].join("|"),n=(zahl.get(i)||0)+1;zahl.set(i,n);
  const kauf=/^(?:Kauf|Sparplan)/i.test(art),verk=/^Verkauf/i.test(art),steuer=/steuer|solidaritätszuschlag/i.test(art),zins=/zins|dividende|ausschüttung/i.test(art),fonds=det.replace(/^[\d.,]+ ?Stk\.?\s*/,"").replace(ISIN,"").trim();
  return{id:wert(`SC|${i}|${n}`),d,b,name:sauber(kauf||verk?`${kauf?"Kauf":"Verkauf"} ${fonds||"Wertpapier"}`:steuer?"Steuer auf Kapitalerträge":zins?`${art.replace(/^Erhaltene /,"")} Scalable`:art)||"Ohne Text",zweck:"",
   fest:kauf&&b<0||verk&&b>0?"Wertpapiere & ETF":steuer||zins&&b>0?"Zinsen & Kapitalerträge":"",pruef:verk?"Verkauf, zieht den Betrag beim Sparen ab":"",karte:/gebühr/i.test(art)?"geb":"",eigen:/^(?:Überweisung|Lastschrift|Neue Einzahlung|Einzahlung|Abhebung|Auszahlung)\b/i.test(art)}});
 return{konto:SCALABLE,von:g.von,bis:g.bis,inhaber:[],ums,warn:g.diff?"Der Kontostand geht nicht ganz auf. Vergleiche die Liste bitte mit deinem Auszug.":""};
}
/* Überschrift statt Bankname: der Name einer anderen Bank kann auch in einem Umsatz stehen */
const liesPdf=seiten=>{const hat=re=>(seiten[0]||[]).some(t=>re.test(t.s.trim()));return hat(/^Kontoauszug zu Ihrer .*Kreditkarte/)?liesKarte(seiten):hat(/^Cashkonto/)?liesTr(seiten):istSc(seiten)?liesSc(seiten):hat(/^Kontoauszug \d+\/\d{4}$/)&&hat(/^Deutsche Kreditbank AG$/)?liesMonat(seiten):liesDkb(seiten)};
/* CSV mit Anführungszeichen: Zeilen aus Feldern */
function csv(t){const l=[[""]];let q=false;for(let i=0;i<t.length;i++){const c=t[i],z=l.at(-1);if(q){if(c!=='"')z[z.length-1]+=c;else if(t[i+1]==='"'){z[z.length-1]+=c;i++}else q=false}
 else if(c==='"')q=true;else if(c===",")z.push("");else if(c==="\n")l.push([""]);else if(c!=="\r")z[z.length-1]+=c}
 return l.filter(z=>z.length>1||z[0].trim())}
/* PayPal-Aktivitätsbericht. Zahlungen werden Umsätze, Bewegungen zwischen PayPal und Bank nur gezählt */
const SPALTEN=["Datum","Beschreibung","Währung","Netto","Guthaben","Transaktionscode","Name","Zugehöriger Transaktionscode"];
function liesPaypal(t){
 const l=csv(String(t).replace(/^\ufeff/,"")),kopf=(l.shift()||[]).map(k=>k.trim()),sp=SPALTEN.map(k=>kopf.indexOf(k)),kaputt=()=>new Fehler("Der PayPal-Bericht ist nicht vollständig lesbar. Es wurde nichts übernommen.");
 if(sp.includes(-1))throw new Fehler("Diese Datei ist kein PayPal-Bericht mit deutschen Spalten.");
 const Z=l.map(z=>{if(z.length!==kopf.length)throw kaputt();const[d,art,w,n,g,code,name,zu]=sp.map(i=>z[i].trim()),o={d:isoTag(d),art,w,b:KERN.betrag(n),g:KERN.betrag(g),code,name,zu};if(!o.d||o.b===null||o.g===null||!code||!w)throw kaputt();return o});
 if(!Z.length)throw new Fehler("Der PayPal-Bericht enthält keine Zeilen.");if(new Set(Z.map(z=>z.code)).size!==Z.length)throw kaputt();
 /* Kontrolle: Das Guthaben muss je Währung Zeile für Zeile aufgehen, in der einen oder anderen Reihenfolge */
 for(const w of new Set(Z.map(z=>z.w))){const k=Z.filter(z=>z.w===w),geht=k=>k.every((z,i)=>!i||k[i-1].g+z.b===z.g);if(!geht(k)&&!geht([...k].reverse()))throw new Fehler("Das Guthaben im PayPal-Bericht geht nicht auf, vermutlich fehlen Zeilen. Es wurde nichts übernommen.")}
 const INTERN=/interne kontobewegung|bankgutschrift|eingeleitete abbuchung|währungsumrechnung/i,ums=[];let intern=0;
 for(const z of Z){if(INTERN.test(z.art)||!z.b){intern++;continue}let b=z.b;
  if(z.w!=="EUR"){const u=Z.filter(y=>y.w==="EUR"&&/währungsumrechnung/i.test(y.art)&&(y.zu===z.code||z.zu&&y.zu===z.zu)&&Math.sign(y.b)===Math.sign(z.b));if(u.length!==1)throw new Fehler(`Für eine Zahlung in ${z.w.slice(0,3)} fehlt der Euro-Betrag. Es wurde nichts übernommen.`);b=u[0].b}
  ums.push({id:wert("PayPal|"+z.code),d:z.d,b,name:sauber(z.name||z.art),zweck:""})}
 const tage=Z.map(z=>z.d).sort();return{konto:"PayPal",von:tage[0],bis:tage.at(-1),inhaber:[],intern,ums};
}
/* Namensvergleich */
const norm=KERN.norm;
const worte=KERN.worte;
const schnitt=(a,b)=>{let n=0;for(const w of a)if(b.has(w))n++;return n};
const KARTE=/visa debit|debitk\.|zahl\.system/i;
const text=u=>{const z=KARTE.test(u.zweck)?"":u.zweck.split(" ").filter(w=>!/\d(?:[.,-]?\d){3}|\d,\d\d/.test(w)&&!(w.length>7&&/\d/.test(w)&&/[A-Z]/.test(w))).join(" ");return sauber(`${u.name} ${z}`).slice(0,90).trim()};
/* allgemeine Muster, falls es noch keine passende frühere Buchung gibt */
const MUSTER=[[1,/\b(gehalt|lohn|bezuge|entgelt)/,"Gehalt"],[1,/\bzinsen\b/,"Zinsen & Kapitalerträge"],[1,/\bfinanzamt|steuererstattung/,"Steuererstattung"],...KERN.HAENDLER.map(([re,u])=>[-1,re,u])];
const ONLINE=KERN.ONLINE,KARTENBANK=/\b(easybank|bawag|barclays|barclaycard)\b/,BANK=/bank|sparkasse|\bvr\b/;

/* PayPal-Zahlung auf Konto oder Karte: der Händler steht im Verwendungszweck oder hinter „PAYPAL *“. Ohne Händler bleibt nur „PayPal“ */
const PP=/\bpaypal\b/,ppHaendler=u=>{const m=/ihr\s+einkauf\s+bei\s+(.+)/i.exec(u.zweck)||/\/\.\s*([^,]{2,}),\s*ihr\b/i.exec(u.zweck),k=/^paypal\s*[.*][\s.*]*([^/]+)/i.exec(u.name),
 t=m?m[1].replace(/\s*\b(?:Gläubiger|Mandat|Kundenref|End-to-End|EREF|MREF|CRED|IBAN|BIC)[\s\S]*$/i,""):k?k[1].replace(/[.*]+/g," "):"";return sauber(t).slice(0,80).replace(/[\s,;]+$/,"").trim()};
/* Eingelesene Berichte (PayPal, Kreditkarte) mit Zeitraum. Ältere Bestände ohne diese Liste: Zeitraum aus den Buchungen */
const berichte=(einst,bs,k)=>{const l=(einst.berichte||[]).filter(b=>b.k===k);if(l.length)return l;const d=bs.filter(x=>x.k===k&&!x.hand).map(x=>x.d).sort();return d.length?[{k,von:d[0],bis:d.at(-1),alt:true}]:[]};
const merkeBericht=(einst,aus,k)=>{if(k!=="PayPal"&&k!==KARTENKONTO&&k!==SCALABLE)return einst;const n={k,von:aus.von,bis:aus.bis};if(aus.saldo!=null)n.saldo=aus.saldo;return{...einst,berichte:[...(einst.berichte||[]).filter(b=>!(b.k===k&&b.von===n.von&&b.bis===n.bis)),n]}};
/* Rechnung zum Kartenauszug: gleicher Betrag bis 45 Tage danach, sonst (Teilzahlung) die nächste Abbuchung bis 35 Tage danach */
const passtRechnung=(b,d,g)=>{if(b.saldo>=0)return false;const t=KERN.tageSeit(b.bis,d);return b.alt?d>=b.von&&t<=75:t>=0&&(t<=35||t<=45&&g===b.saldo)};

/* Teile von l, deren Beträge zusammen z ergeben (2 bis 4 Stück) */
function teile(l,z,wahl){for(let i=0;i<l.length;i++){const w=[...wahl,l[i]],r=z-l[i].b;if(r===0&&w.length>1)return w;if(w.length<4){const t=teile(l.slice(i+1),r,w);if(t)return t}}return null}
/* art: neu, pruefen, umbuchung, bekannt, info. an: wird übernommen. x: Buchung. alt: von Hand eingetragene Buchung, die ersetzt wird.
   doppel: gleicher Betrag von Hand unter einem anderen Konto; der Nutzer entscheidet (gleich, andere) */
function ordne(aus,bs,einst,konto){
 const T=KERN.baum(einst),kopf=new Map(bs.map(x=>[x.id,x])),R=bs.map(x=>({x,b:T.U.get(x.u)?.art==="ein"?x.g:-x.g,w:worte(x.t),h:KERN.haendler(x.t)})),frei=new Set(R.filter(r=>r.x.k===konto||(r.x.hand&&!r.x.k))),
  fremd=new Set(R.filter(r=>r.x.hand&&r.x.k&&r.x.k!==konto)),
  inh=aus.inhaber.map(n=>[...worte(n)]).filter(w=>w.length>1),nah=(a,b,n=NAH)=>Math.abs(KERN.tageSeit(a,b))<=n;
 /* Still als bekannt gilt nur, was im Zeitraum des Auszugs liegt und nicht selbst aus einem Auszug stammt (Kennung mit 14 Stellen, wird genau erkannt) */
 const ausAuszug=r=>/^[0-9a-f]{14}$/.test(r.x.id),vonBank=r=>/^M?[0-9a-f]{13,14}$/.test(r.x.id),drin=r=>r.x.d>=aus.von&&r.x.d<=aus.bis,still=r=>!ausAuszug(r)&&(drin(r)||r.x.hand);
 const E=aus.ums.map(v=>{const pp=konto!=="PayPal"&&PP.test(norm(v.name)),m=pp?ppHaendler(v):"",u=pp?{...v,name:m||"PayPal",zweck:""}:v;return{u,pp,b:u.b,w:worte(v.name+" "+(KARTE.test(v.zweck)?"":v.zweck)),h:KERN.haendler(u.name,KARTE.test(u.zweck)?"":u.zweck),art:null,an:false,hin:"",treff:[],alt:null,x:null}});
 const bekannt=(e,r)=>{e.art="bekannt";e.treff=r.map(q=>q.x);for(const q of r)frei.delete(q)};
 for(const e of E)if(e.b===0)e.art="info";else if(kopf.has(e.u.id))bekannt(e,R.filter(r=>r.x.id===e.u.id));
 /* Bekannte: nächstes Datum zuerst, dann Aufteilungen, dann von Hand Eingetragenes */
 const paare=[];for(const e of E)if(!e.art)for(const r of frei)if(still(r)&&r.b===e.b&&nah(r.x.d,e.u.d)&&schnitt(r.w,e.w))paare.push([Math.abs(KERN.tageSeit(r.x.d,e.u.d)),-schnitt(r.w,e.w),e,r]);
 for(const[,,e,r]of paare.sort((a,b)=>a[0]-b[0]||a[1]-b[1]))if(!e.art&&frei.has(r))bekannt(e,[r]);
 for(const e of E)if(!e.art){const je=new Map();for(const r of frei)if(still(r)&&r.b&&Math.sign(r.b)===Math.sign(e.b)&&Math.abs(r.b)<Math.abs(e.b)&&nah(r.x.d,e.u.d))je.set(r.x.d,[...(je.get(r.x.d)||[]),r]);
  for(const l of je.values()){const an=l.filter(r=>schnitt(r.w,e.w));for(const a of an){const t=teile(l.filter(r=>r!==a),e.b-a.b,[a]);if(t){bekannt(e,t);break}}if(e.art)break}}
 /* Kartenrechnung: ältere Rechnungen stehen als eine Summe „Kreditkarte: …“ beim Bankkonto */
 const KR=R.filter(r=>/^kreditkarte\b/i.test(r.x.t)&&r.x.k!==KARTENKONTO&&r.b<0&&!vonBank(r));
 if(konto===KARTENKONTO&&aus.saldo<0){const r=KR.find(r=>r.b===aus.saldo&&r.x.d>=aus.bis&&KERN.tageSeit(aus.bis,r.x.d)<=45);if(r)for(const e of E)if(!e.art&&e.u.karte!=="rueck"){e.art="bekannt";e.treff=[r.x];e.hin="In der Kartenrechnung enthalten"}}
 if(konto!==KARTENKONTO)for(const e of E)if(!e.art&&e.b<0&&KARTENBANK.test(norm(e.u.name))){const r=KR.find(r=>frei.has(r)&&r.b===e.b&&nah(r.x.d,e.u.d));if(r)bekannt(e,[r])}
 /* Vom Bankkonto schon gezählte PayPal-Zahlungen und Kartenrechnungen: der genauere Bericht löst sie ab, nichts zählt doppelt */
 const gezaehlt=re=>R.filter(r=>r.x.k!==konto&&!r.x.hand&&vonBank(r)&&re.test(r.x.a||norm(r.x.t)));
 if(konto==="PayPal"){const l=gezaehlt(/\bpaypal\b/),p=[];for(const e of E)if(!e.art)for(const r of l){const t=KERN.tageSeit(e.u.d,r.x.d),n=schnitt(r.h,e.h);if(t>=-3&&t<=(r.b>0?31:10)&&Math.sign(r.b)===Math.sign(e.b)&&(r.b===e.b||n&&Math.abs(r.b)<Math.abs(e.b)))p.push([r.b===e.b?n?0:1:2,Math.abs(t),e,r])}
  const weg=new Set();for(const[,,e,r]of p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]))if(!e.abl&&!weg.has(r)){e.abl=r;weg.add(r)}}
 if(konto===KARTENKONTO&&aus.saldo<0){const b={bis:aus.bis,saldo:aus.saldo},l=gezaehlt(/^kreditkarte\b|\b(easybank|bawag|barclays|barclaycard)\b/).filter(r=>r.b<0&&passtRechnung(b,r.x.d,r.b)).sort((a,c)=>(c.b===b.saldo)-(a.b===b.saldo)||(a.x.d<c.x.d?-1:1));if(l.length)E.weg=[l[0].x]}
 /* Überweisungen auf das eigene Sparkonto oder an Scalable zählen vom Bankkonto als gespart. Kommt der Auszug des Zielkontos dazu, zählen die Käufe dort,
    die Überweisung ist dann nur noch Umbuchung. Beide Seiten finden sich über Betrag und Tag */
 const ZIEL=new Set([SCALABLE,"Trade Republic","Gemeinschaftskonto"]),
  /* eigenes Konto: Vor- und Nachname des Inhabers (weitere Vornamen und Reihenfolge egal) oder ein Name, den der Nutzer schon einmal als Sparkonto oder eigenes Konto eingeordnet hat */
  meine=R.filter(r=>!r.x.o&&(r.x.u==="Sparkonto"||r.x.u==="Eigenes Konto")).map(r=>r.w),
  eigenes=e=>{const w=worte(e.u.name);return !!e.u.eigen||inh.some(n=>w.has(n[0])&&w.has(n.at(-1)))||w.size>1&&meine.some(m=>[...w].every(x=>m.has(x)))},
  gegen=(E,l)=>{const p=[],frei=new Set(l),m=new Map();for(const e of E)for(const r of frei)if(r.b===-e.b&&nah(r.x.d,e.u.d,5))p.push([Math.abs(KERN.tageSeit(r.x.d,e.u.d)),e,r]);
   for(const[,e,r]of p.sort((a,b)=>a[0]-b[0]))if(!m.has(e)&&frei.delete(r))m.set(e,r);return m};
 if(ZIEL.has(konto))E.um=[...gegen(E.filter(e=>e.b&&eigenes(e)),gezaehlt(/\bscalable\b|^eigen$/).filter(r=>T.U.get(r.x.u)?.art==="spar")).values()].map(r=>r.x);
 const drueben=gegen(E.filter(e=>!e.art&&!ZIEL.has(konto)&&(eigenes(e)||/\bscalable\b/.test(norm(e.u.name)))),R.filter(r=>ZIEL.has(r.x.k)&&r.x.k!==konto&&T.U.get(r.x.u)?.art==="um"));
 /* Verkauf und Porto stehen in der App netto als eine Buchung ohne Konto */
 if(konto==="PayPal")for(const r of R)if(!r.x.k&&!r.x.hand&&drin(r)&&r.b){const l=E.filter(e=>!e.art&&nah(e.u.d,r.x.d));let t=l.filter(e=>e.b===r.b).slice(0,1);
  if(!t.length)for(const a of l)for(const c of l)if(!t.length&&a.b>0&&c.b<0&&a.b+c.b===r.b)t=[a,c];
  for(const e of t){e.art="bekannt";e.treff=[r.x];e.hin="Netto in einer Buchung enthalten"}}
 /* Zinsen und Sparplan stehen in älteren Daten als eine Summe je Monat ohne Konto. Sie decken alles bis zum letzten alten Eintrag dieses Kontos ab */
 const altBis=R.reduce((d,r)=>r.x.k===konto&&!r.x.hand&&!vonBank(r)&&r.x.d>d?r.x.d:d,"");
 for(const r of R)if(!r.x.k&&!r.x.hand&&altBis){const m=r.x.d.slice(0,7),l=E.filter(e=>!e.art&&e.u.fest===r.x.u&&e.u.d.startsWith(m)&&e.u.d<=altBis),s=l.reduce((n,e)=>n+e.b,0),ganz=aus.von<=m+"-01"&&aus.bis>=(altBis.startsWith(m)?altBis:m+"-28");
  for(const e of l){e.art="bekannt";e.treff=[r.x];e.fehlt=ganz&&s!==r.b;e.hin=e.fehlt?"Die Monatssumme in der App weicht ab":"In der Monatssumme enthalten"}}
 /* Vorschlag aus früheren Buchungen: ähnlichster Name, gleicher Betrag und gleiches Konto zählen mit */
 const lern=R.filter(r=>r.x.u!=="Offen"&&!r.x.o&&r.h.size&&T.U.has(r.x.u)&&T.U.get(r.x.u).art!=="um"&&!(r.x.hand&&r.x.k));
 const rate=e=>{const l=[];for(const r of lern)if(Math.sign(r.b)===Math.sign(e.b)){const n=schnitt(r.h,e.h);if(n&&n/Math.min(r.h.size,e.h.size)>=.5)l.push([n/(r.h.size+e.h.size-n)+(r.b===e.b?.3:0)+(r.x.k===konto?.1:0),r])}
  l.sort((a,b)=>b[0]-a[0]||(a[1].x.d<b[1].x.d?1:-1));if(!l.length||l[0][0]<.34)return null;const o=l.filter(q=>q[0]>l[0][0]-.05).slice(0,3);return{r:l[0][1],klar:o.every(q=>q[1].x.u===o[0][1].x.u)}};
 /* Ohne passenden Verwendungszweck zählt nur der Name. War er schon verschieden einsortiert, bleibt es ein Vorschlag, ebenso bei Reisen, Auslagen für andere und nicht Zugeordnetem */
 const eindeutig=(e,r)=>{const n=KERN.haendler(e.u.name),zusatz=[...e.h].filter(w=>!n.has(w));if(!n.size||zusatz.some(w=>r.h.has(w)))return true;const l=lern.filter(q=>[...n].every(w=>q.h.has(w))),je={};for(const q of l)je[q.x.u]=(je[q.x.u]||0)+1;return!l.length||(je[r.x.u]||0)>=.8*l.length};
 const merk=KERN.lernbar(T,bs);
 /* Steht die Zahlung schon beim Konto PayPal? Jeder Kauf dort deckt nur eine Abbuchung */
 const ppB=berichte(einst,bs,"PayPal"),kaB=berichte(einst,bs,KARTENKONTO),ppDa=new Map(),ppP=[],ppR=konto==="PayPal"?[]:R.filter(r=>r.x.k==="PayPal"&&r.b);
 for(const e of E)if(!e.art&&e.pp)for(const r of ppR){const t=KERN.tageSeit(r.x.d,e.u.d),n=schnitt(r.h,e.h);if(t>=-3&&t<=(e.b>0?31:10)&&Math.sign(r.b)===Math.sign(e.b)&&(r.b===e.b||n&&Math.abs(e.b)<Math.abs(r.b)))ppP.push([r.b===e.b?n?0:1:2,Math.abs(t),e,r])}
 {const weg=new Set();for(const[,,e,r]of ppP.sort((a,b)=>a[0]-b[0]||a[1]-b[1]))if(!ppDa.has(e)&&!weg.has(r)){ppDa.set(e,r);weg.add(r)}}
 for(const e of E){if(e.art==="info"||e.art==="bekannt")continue;
  if(e.abl){const o=e.abl.x;e.alt=o;e.an=true;e.art=o.o?"pruefen":"neu";e.hin="Ersetzt die Abbuchung auf dem Konto";e.t=text(e.u)||"Ohne Text";e.x=KERN.buchung({...o,id:e.u.id,d:e.u.d,k:konto,a:"",t:e.t,g:T.U.get(o.u)?.art==="ein"?e.b:-e.b});continue}
  const na=norm(e.u.name),nz=norm(e.u.zweck);let u="Offen",ok=false,t=text(e.u)||"Ohne Text";
  const karte=konto!==KARTENKONTO&&e.b<0&&KARTENBANK.test(na);if(e.pp&&na!=="paypal")t="PayPal: "+t;if(karte){t="Kreditkarte: "+t;e.karte=true}
  const v=rate(e),g=KERN.gelernt(T,merk,e.h,Math.sign(e.b));
  if(e.u.karte==="geb"&&konto!==SCALABLE)e.hin="Gebühr oder Zinsen der Karte";
  else if(e.u.fest&&T.U.has(e.u.fest)){u=e.u.fest;ok=!e.u.pruef;e.hin=e.u.pruef||""}
  else if(ONLINE.test(na)&&!T.U.get("Online-Einkauf").aus){u="Online-Einkauf";ok=true}
  else if(v){u=v.r.x.u;ok=v.klar&&eindeutig(e,v.r)&&u!=="Barauszahlung"&&!["Reisen","Auslagen"].includes(T.U.get(u).h);if(g){u=g;ok=true}if(schnitt(v.r.w,e.w)===v.r.w.size&&!/ (?:fl|fi|ff|ft|tt) /.test(v.r.x.t)&&!e.pp&&!karte)t=v.r.x.t}
  else{const m=MUSTER.find(([s,re,k])=>s===Math.sign(e.b)&&re.test(na+" "+nz)&&T.U.has(k));if(m){u=m[2];/* ein Wort nur im Verwendungszweck, etwa „Strom“ an eine Person, ist nur ein Vorschlag */ok=T.U.get(u).h!=="Reisen"&&(m[0]>0||m[1].test(na))}
   else if(e.b<0)u=KERN.passt(KERN.VERMUTUNG,na+" "+nz)||u}
  e.t=t;setze(e,u,ok,T,einst,konto);
  const um=h=>{e.art="umbuchung";e.hin=h;e.t=e.x.t=e.pp||karte?t:text(e.u)||"Ohne Text";setze(e,"Offen",false,T,einst,konto)};
  const anlegen=()=>{e.an=true;const h=[...frei].filter(r=>r.b===e.b&&nah(r.x.d,e.u.d)&&(drin(r)||!ausAuszug(r))),hand=h.find(r=>r.x.hand);
   if(hand){frei.delete(hand);e.alt=hand.x;e.art="neu";e.hin="Mit deinem Eintrag zusammengeführt";e.x=KERN.buchung({...hand.x,id:e.u.id,k:konto,hand:false,t:hand.x.t===T.U.get(hand.x.u)?.name?e.t:hand.x.t})}
   else if(h.length){e.x.o=true;e.art="pruefen";e.hin=`Vielleicht schon da: ${h[0].x.t}`}
   else{e.art=e.x.o?"pruefen":"neu";const d=[...fremd].filter(r=>r.b===e.b&&nah(r.x.d,e.u.d)).sort((a,c)=>Math.abs(KERN.tageSeit(a.x.d,e.u.d))-Math.abs(KERN.tageSeit(c.x.d,e.u.d)))[0];
    if(d){fremd.delete(d);e.doppel=d.x;e.eigen=e.x;e.art="pruefen";e.an=false;e.hin=`Vielleicht dein Eintrag unter „${d.x.k}“`}}};
  /* PayPal und Kartenrechnung zählen vom Bankkonto, solange der eigene Bericht dafür fehlt */
  const nw=worte(e.u.name),ppZeit=e.pp&&ppB.some(b=>e.u.d>=b.von&&e.u.d<=b.bis),zaehlt=e.pp&&!ppDa.has(e)&&!ppZeit||karte&&!kaB.some(b=>passtRechnung(b,e.u.d,e.b));
  /* sichtbar übernehmen, ohne dass es als Ausgabe zählt; eine frühere eigene Wahl für dieselbe Gegenseite geht vor */
  const zeige=(k,h)=>{setze(e,k,true,T,einst,konto);anlegen();const a=T.U.get(k).art;if(e.an&&!e.alt&&!e.hin)e.hin=h||(a==="um"?"Umbuchung, zählt nicht als Ausgabe":a==="spar"?e.b<0?"Zählt als gespart":"Verringert das Gesparte":"")};
  const scalable=konto!==SCALABLE&&/\bscalable\b/.test(na),scB=scalable?berichte(einst,bs,SCALABLE):[],selbst=!e.u.eigen&&!scalable&&eigenes(e),
   scDa=scalable&&(drueben.has(e)||scB.some(b=>nah(b.von,e.u.d)||e.u.d>=b.von&&e.u.d<=b.bis)),ppNah=e.pp&&ppR.some(r=>Math.abs(KERN.tageSeit(r.x.d,e.u.d))<=7&&schnitt(r.h,e.h));
  /* da: steht schon anders in der App. Dann ändert eine gemerkte Entscheidung nichts, sonst zählte es doppelt */
  e.da=!!(e.pp&&!zaehlt&&(ppDa.has(e)||ppNah||e.b>0)||karte&&!zaehlt||e.u.karte==="rueck"||e.u.eigen||drueben.has(e)||scDa||selbst&&ZIEL.has(konto));
  if(scalable)e.scalable=true;if(selbst)e.selbst=true;
  const rg=e.da?undefined:KERN.regelFuer(einst,e.u.name,Math.sign(e.b)),ru=rg&&(rg.u===null?null:g||(T.U.has(rg.u)&&!T.U.get(rg.u).aus?rg.u:undefined));
  if(ru===null){um("Bleibt draußen, wie du entschieden hast");e.weg=true}
  else if(ru){e.hin="";zeige(ru)}
  else if(zaehlt)anlegen();
  else if(e.pp&&e.b<0){const da=ppDa.has(e)||ppNah;um(da?"Kauf steht beim Konto PayPal":"Kauf beim Konto PayPal nicht gefunden");e.fehlt=!da}
  else if(e.pp)um("Auszahlung von PayPal");
  else if(e.u.karte==="rueck")um("Rückzahlung der Kartenrechnung");
  else if(e.u.karte==="bar")zeige("Bargeld abgehoben","Zählt nicht als Ausgabe, Bargeld trägst du einzeln ein");
  else if(karte)um("Kartenrechnung, Einkäufe stehen beim Konto easybank");
  else if(e.u.eigen)zeige("Eigenes Konto","Umbuchung mit deinem Bankkonto");
  else if(scalable)zeige(scDa?"Eigenes Konto":g&&!(scB.length&&T.U.get(g).art==="um")?g:"Wertpapiere & ETF",scDa?"Umbuchung, Käufe stehen beim Konto Scalable":"");
  else if(selbst){const da=ZIEL.has(konto)||drueben.has(e);zeige(da?"Eigenes Konto":g&&!(T.U.get(g).art==="um"&&R.some(r=>ZIEL.has(r.x.k)))?g:"Sparkonto")}
  else if(e.b>0&&KERN.anteil(einst,konto,e.u.d)<100&&inh.some(n=>nw.size>1&&nw.has(n.at(-1))))zeige("Eigenes Konto","Beitrag zum Gemeinschaftskonto, zählt nicht als Einnahme");
  else if(e.b<0&&/geldautomat|bargeldauszahlung|\batm\b/.test(na+" "+nz)||e.b<0&&BANK.test(na)&&KARTE.test(e.u.zweck))zeige("Bargeld abgehoben","Zählt nicht als Ausgabe, Bargeld trägst du einzeln ein");
  else anlegen();
 }
 return E;
}
/* Kategorie setzen; bei Einnahmen zählt der Eingang positiv, bei allem anderen der Ausgang */
function setze(e,u,ok,T,einst,konto){const a=T.U.get(u).art;e.x=KERN.buchung({id:e.u.id,d:e.u.d,t:e.x?.t||e.t,u,g:a==="ein"?e.b:-e.b,q:a==="aus"?KERN.anteil(einst,konto,e.u.d):100,k:konto,n:e.x?.n||"",o:!ok,hand:false})}
/* Entscheidung bei doppel: dieselbe Buchung ersetzt den Eintrag von Hand und behält Kategorie, Datum und Notiz; der Anteil folgt dem Konto, wenn er nicht von Hand geändert war */
function gleich(e,T,einst,konto){const h=e.doppel,q=T.U.get(h.u).art==="aus"&&h.q===KERN.anteil(einst,h.k,h.d)?KERN.anteil(einst,konto,h.d):h.q;e.alt=h;e.an=true;e.hin="Mit deinem Eintrag zusammengeführt";e.x=KERN.buchung({...h,id:e.u.id,k:konto,q,hand:false,t:h.t===T.U.get(h.u).name?e.t:h.t})}
function andere(e){e.alt=null;e.an=true;e.hin="";e.x=e.eigen}
/* Wahl für e auf die übrigen unsicheren Umsätze desselben Händlers im Auszug übertragen; mögliche Doppelte bleiben zu prüfen */
function uebertrage(E,e,u,T,einst,konto){if(ONLINE.test(norm(e.u.name)))return 0;let n=0;for(const y of E)if(y!==e&&y.an&&y.x?.o&&!y.alt&&!y.doppel&&!/^Vielleicht/.test(y.hin)&&Math.sign(y.b)===Math.sign(e.b)&&KERN.gleicherHaendler(e.h,y.h)){setze(y,u,true,T,einst,konto);if(y.art==="pruefen")y.art="neu";n++}return n}
const paare=E=>[...(E.weg||[]).filter(()=>E.some(e=>e.an)).map(x=>[x,null]),...(E.um||[]).map(x=>[x,{...x,u:"Eigenes Konto",o:false}]),...paareNeu(E)];
const herkunft=e=>e.pp?"paypal":e.karte?"kreditkarte":e.scalable?"scalable":e.selbst?"eigen":"";
/* Einstellungen nach dem Einlesen: nicht Übernommenes bleibt mit Grund sichtbar, Freigaben gelten künftig für denselben Empfänger */
function merkeDraussen(einst,aus,E,konto){const ids=new Set(aus.ums.map(u=>u.id)),alt=new Map((einst.draussen||[]).map(x=>[x.id,x]));let e=einst;
 const neu=E.filter(q=>!q.an&&q.x&&(q.art==="umbuchung"||q.doppel||q.weg)).map(q=>({id:q.u.id,d:q.u.d,b:q.b,n:q.u.name,t:q.x.t,k:konto,h:q.art==="umbuchung"||q.doppel?q.hin:"Von dir weggelassen",a:herkunft(q),da:!!q.da,nur:!!q.doppel||!KERN.merkbar(q.u.name),ok:!!q.weg||!!alt.get(q.u.id)?.ok}));
 /* Derselbe Umsatz kann schon aus dem monatlichen Kontoauszug vermerkt sein, dort mit anderer Kennung */
 for(const n of neu)if(!alt.has(n.id)&&!/^M/.test(n.id)){const m=[...alt.values()].filter(x=>/^M/.test(x.id)&&x.k===n.k&&x.b===n.b&&Math.abs(KERN.tageSeit(x.d,n.d))<=NAH).sort((a,b)=>Math.abs(KERN.tageSeit(a.d,n.d))-Math.abs(KERN.tageSeit(b.d,n.d)))[0];if(m){alt.delete(m.id);n.ok=n.ok||!!m.ok}}
 /* Löst ein PayPal- oder Kartenbericht eine Abbuchung ab, bleibt sie als Bewegung des Bankkontos vermerkt */
 const T=KERN.baum(einst),ab=E.some(q=>q.an)?[...(E.weg||[]),...E.filter(q=>q.an&&q.abl).map(q=>q.abl.x)]:[];
 for(const x of ab)if(!alt.has(x.id))neu.push({id:x.id,d:x.d,b:T.U.get(x.u)?.art==="ein"?x.g:-x.g,n:x.t,t:x.t,k:x.k,h:`Einkäufe stehen beim Konto ${konto}`,a:x.a||"",da:true,nur:true,ok:false});
 for(const q of E)if(q.an&&q.x&&q.art==="umbuchung"&&!q.da)e=KERN.merkeRegel({...e,regeln:e.regeln||[]},q.u.name,Math.sign(q.b),q.x.u);
 return{...e,draussen:[...[...alt.values()].filter(x=>!ids.has(x.id)),...neu]}}
/* Herkunft bleibt vermerkt (a), auch wenn der Text später geändert wird: daran erkennt ein späterer Bericht die Zahlung */
const paareNeu=E=>E.filter(e=>e.an&&e.x).map(e=>herkunft(e)?{...e,x:{...e.x,a:herkunft(e)}}:e).flatMap(e=>e.alt?[[e.alt,null],[null,e.x]]:[[null,e.x]]);
return{liesDkb,liesMonat,liesTr,liesSc,liesKarte,liesPdf,liesPaypal,ordne,setze,uebertrage,gleich,andere,paare,merkeBericht,merkeDraussen,worte};
})();
if(typeof module!=="undefined")module.exports=AUSZUG;
