/* Rechenkern ohne Oberfläche: Kategorien, Beträge (Tausendstel Euro), Auswertung, Sicherungsdatei. Läuft im Browser und in Node. */
const KERN=(()=>{
"use strict";
/* Name, Farbe, Symbol, Unterkategorien, Art. Schlüssel einer Unterkategorie ist ihr erster Name, Umbenennen ändert nur die Anzeige. */
const GRUND=[
["Lebenshaltung","essen","korb",["Lebensmittel & Getränke","Bäcker","Kantine","Drogerie","Haushaltsbedarf","Internet & Rundfunk","Handy","Haustier"]],
["Wohnen","wohnen","haus",["Kreditzinsen","Miete & Wohngeld","Strom","Gas & Heizung","Wasser & Abgaben","Möbel & Haushaltsgeräte","Heimwerken & Garten","Wartung & Reparatur","Haushaltshilfe","Sonstige Hauskosten"]],
["Mobilität","mob","auto",["Tanken & Laden","Kfz-Versicherung","Kfz-Kredit & Leasing","Werkstatt & Kfz-Kosten","Parken","Bahn & ÖPNV","Taxi & Sharing","Fahrrad"]],
["Versicherung","vers","schild",["Krankenversicherung","Krankenzusatz","Berufsunfähigkeit","Wohngebäude","Hausrat","Haftpflicht","Rechtsschutz","Unfall","Sonstige Versicherung"]],
["Gesundheit & Wellness","ges","herz",["Arzt & Krankenhaus","Apotheke & Arznei","Friseur & Kosmetik","Wellness & Massage"]],
["Freizeit & Soziales","frei","glas",["Restaurant & Café","Sport & Fitness","Events & Ausflüge","Hobby & Foto","Bildung & Kurse","Geschenke","Spenden"]],
["Shopping & Unterhaltung","shop","tasche",["Bekleidung & Schuhe","Schmuck & Accessoires","Elektronik","Apps & Software","TV, Video & Musik","Spiele","Bücher & Zeitschriften","Bürobedarf","Online-Einkauf"]],
["Reisen","reisen","flug",["Flug & Transport","Hotel & Unterkunft","Pauschalreise","Essen auf Reisen","Aktivitäten & Eintritt","Einkäufe auf Reisen","Anteile Mitreisender","Sonstige Reisekosten"]],
["Bank & Gebühren","bar","bank",["Barauszahlung","Bankgebühren","Ämter & Bußgelder"]],
["Auslagen","ausl","tausch",["Dienstreisen","Eltern","Freunde & Familie"]],
["Unklar","unk","frage",["Offen"]],
["Einnahmen","ein","eingang",["Gehalt","Steuererstattung","Zinsen & Kapitalerträge","Verkäufe","Staatliche Leistungen","Mieteinnahmen","Geldgeschenke","Sonstiger Eingang"],"ein"],
["Sparen","spar","spar",["Wertpapiere & ETF","Kredittilgung","Tagesgeld & Festgeld","Altersvorsorge","Bausparen","Sparkonto","ETFs VWL"],"spar"],
/* Geld, das nur den Ort wechselt: sichtbar, zählt aber in keiner Summe */
["Umbuchungen","unk","tausch",["Eigenes Konto","Bargeld abgehoben"],"um"]];
/* Stufe 1 -> 2: alte Gruppen und Unterkategorien. Die erste neue gilt, die weiteren nur, wenn ein Händlermuster dafür spricht */
const GRUPPE_ALT={"Essen & Trinken":"Lebenshaltung",Versicherungen:"Versicherung","Gesundheit & Pflege":"Gesundheit & Wellness",Freizeit:"Freizeit & Soziales",Shopping:"Shopping & Unterhaltung","Abos & Handy":"Shopping & Unterhaltung",Bargeld:"Bank & Gebühren"};
const REISEN=["Sonstige Reisekosten","Flug & Transport","Hotel & Unterkunft","Essen auf Reisen","Aktivitäten & Eintritt","Einkäufe auf Reisen"];
const ALT={Supermarkt:["Lebensmittel & Getränke"],Energie:["Strom","Gas & Heizung"],Hausversicherung:["Wohngebäude","Hausrat","Haftpflicht"],"Einrichtung & Garten":["Möbel & Haushaltsgeräte","Heimwerken & Garten"],PKV:["Krankenversicherung"],Sonstige:["Sonstige Versicherung","Krankenzusatz","Haftpflicht","Rechtsschutz","Unfall","Kfz-Versicherung"],
 "Arzt & Apotheke":["Arzt & Krankenhaus","Apotheke & Arznei"],"Friseur & Pflege":["Friseur & Kosmetik","Wellness & Massage"],"Sonstige Reisen":REISEN,Sport:["Sport & Fitness"],"Events & Spiele":["Events & Ausflüge","Spiele"],"Bildung & Bücher":["Bildung & Kurse","Bücher & Zeitschriften"],"Elektronik & Foto":["Elektronik","Hobby & Foto"],Kleidung:["Bekleidung & Schuhe"],
 "Streaming & Apps":["Apps & Software","TV, Video & Musik"],Tanken:["Tanken & Laden"],Bahn:["Bahn & ÖPNV"],Auto:["Werkstatt & Kfz-Kosten","Kfz-Versicherung","Kfz-Kredit & Leasing"],"Nicht zugeordnet":["Barauszahlung"],"Zinsen & Bonus":["Zinsen & Kapitalerträge"],"ETF-Sparplan":["Wertpapiere & ETF"]};
/* Allgemein bekannte Händler und Wörter, auf norm(text). Der erste Treffer gilt. Auch für neue Kontoauszüge */
const HAENDLER=[
[/vermogenswirks|\bvwl\b|\bfnz\b/,"ETFs VWL"],[/\briester|\brurup|basisrente|altersvorsorge/,"Altersvorsorge"],[/\bcongstar\b|\bklarmobil|\baldi ?talk|\bo2\b|telefonica/,"Handy"],[/zahnzusatz|krankenzusatz|auslandsreisekranken|zusatzvers|auslandssc|ausl\.? ?kv/,"Krankenzusatz"],[/hausr(at|\b)/,"Hausrat"],[/haftpflicht/,"Haftpflicht"],[/rechtsschutz/,"Rechtsschutz"],[/unfallvers/,"Unfall"],[/kfz-?vers|autovers/,"Kfz-Versicherung"],[/wohngeb(au|aeu)de/,"Wohngebäude"],[/berufsunf/,"Berufsunfähigkeit"],[/krankenvers/,"Krankenversicherung"],
[/\b(netflix|spotify|disney|dazn|rtl|sky|wow|paramount|deezer|apple music|youtube|joyn|audible|waipu|zattoo)\b/,"TV, Video & Musik"],[/\b(playstation|nintendo|steam|steampowered|xbox|epic games|gamestop)\b/,"Spiele"],[/\b(github|google|apple|itunes|icloud|microsoft|adobe|dropbox|surfshark|nordvpn|openai|anthropic)\b/,"Apps & Software"],
[/\b(about you|zalando|snocks|c&a|peek|uniqlo|asos|deichmann|primark|esprit|breuninger|bonprix|tk maxx|zara)\b|\bh ?& ?m\b/,"Bekleidung & Schuhe"],[/\b(media ?markt|saturn|mms e-commerce|cyberport|notebooksbilliger|alternate|conrad electronic)\b/,"Elektronik"],[/\bfoto|calumet|\bkamera/,"Hobby & Foto"],
[/\b(bauhaus|obi|hornbach|toom|hagebau\w*|dehner|raiffeisenmarkt)\b|baumarkt|garten-?center/,"Heimwerken & Garten"],[/\b(ikea|xxxlutz|hoffner|segmuller|poco|jysk|westwing|s(o|oe)strene)\b|\bmobel/,"Möbel & Haushaltsgeräte"],[/\b(thalia|hugendubel|osiander)\b|buchhand|bucher(ei)?\b|zeitung/,"Bücher & Zeitschriften"],
[/apotheke(?!r)|docmorris/,"Apotheke & Arznei"],[/\bpraxis\b|zahnarzt|\barzt(?!ebank)|krankenhaus|\bklinik/,"Arzt & Krankenhaus"],[/friseur|coiffeur|\bbarber|kosmetik|\b(douglas|rituals)\b/,"Friseur & Kosmetik"],[/massage|\btherme|\bsauna/,"Wellness & Massage"],
[/\brossmann|drogerie|^dm\b/,"Drogerie"],[/\b(fressnapf|zooplus|futterhaus)\b/,"Haustier"],[/\b(rewe|edeka|aldi|lidl|penny|netto|kaufland|tegut|supermarkt|wasgau|nahkauf|alnatura|denns)\b|scheck-?in.center|^(globus|norma|hit)\b/,"Lebensmittel & Getränke"],[/back(erei|haus|stube|werk)|baecker|\bbacker/,"Bäcker"],
[/\b(aral|shell|esso|totalenergies|tankstelle|ionity)\b|^jet\b/,"Tanken & Laden"],[/parkhaus|\bparken|parkplatz/,"Parken"],[/deutsche bahn|\bdb vertrieb|\bbahnhof|flixbus|verkehrsverbund|\b(rmv|bvg|mvg|hvv)\b/,"Bahn & ÖPNV"],[/\btaxi\b|\buber (trip|bv)|nextbike/,"Taxi & Sharing"],[/fahrrad/,"Fahrrad"],
[/fitness|\b(decathlon|fitx|mcfit|urban sports)\b/,"Sport & Fitness"],[/eventim|cinestar|cinemaxx|\bkino\b/,"Events & Ausflüge"],[/\b(lufthansa|ryanair|eurowings|easyjet|condor)\b|\bairlines?\b/,"Flug & Transport"],[/\bhotel|\bbooking\.com|\bairbnb|\bhostel/,"Hotel & Unterkunft"],
[/restaurant|\bcafe\b|pizzeria|gasthaus|lieferando|\b(mcdonalds?|burger king)\b/,"Restaurant & Café"],[/\b(tibber|ostrom)\b|\bstrom\b/,"Strom"],[/\b(erd)?gas\b|fernwarme|\bheizol/,"Gas & Heizung"],[/rundfunk/,"Internet & Rundfunk"]];
/* Schwache Hinweise: ergeben nur einen Vorschlag zum Bestätigen */
const VERMUTUNG=[[/\bdr\. ?(med\b)?|arztebank/,"Arzt & Krankenhaus"],[/\bvodafone\b/,"Handy"],[/\btelekom\b|\b1&1\b/,"Internet & Rundfunk"],[/^ph[. ]/,"Parken"],[/(hallen|frei|schwimm)bad\b/,"Events & Ausflüge"],[/\bdoner|keba[bp]|\bpizz|gastro|brauerei|catering|coffee|kaffee|ice\.cream|eiscafe|raststa/,"Restaurant & Café"]];
/* Händler mit gemischtem Sortiment: Sammelkategorie, eine Einzelwahl gilt nie für die übrigen */
const ONLINE=/\b(amazon|amzn|ebay|aliexpress|temu)/;
const UNTERWEGS=[[/hotel|booking|airbnb|hostel|resort|expedia|\binn\b/,"Hotel & Unterkunft"],[/airlines?|lufthansa|ryanair|eurowings|easyjet|condor|\bflug|scoot|mietwagen|\btaxi|\buber\b|\bbahn|parken|\b(sixt|europcar|hertz|aral|shell|esso)\b/,"Flug & Transport"],[/museum|ticket|\bspa\b|\btour|eintritt/,"Aktivitäten & Eintritt"],
[/coffee|caff?e|kaffee|restaurant|ristorante|\bbar\b|wirtshaus|gasthaus|sushi|pizz|gelato|helado|panader|baecker|backer/,"Essen auf Reisen"],[/\b(lidl|aldi|rewe|edeka|mercadona|delhaize|7-eleven)\b|supermer|duty free|\bshop\b/,"Einkäufe auf Reisen"]];
/* wählbar für Gruppen; Pfade der Symbole stehen in ui.js, Farben in index.html */
const FARBEN={essen:"Grün",lim:"Limette",abo:"Gelb",frei:"Orange",shop:"Koralle",rot:"Rot",ges:"Pink",beere:"Beere",wohnen:"Violett",vers:"Blau",reisen:"Hellblau",bar:"Türkis",mob:"Schiefer",ausl:"Sand"};
const SYMBOLE={besteck:"Besteck",korb:"Einkaufswagen",brot:"Brot",cafe:"Tasse",haus:"Haus",werkzeug:"Werkzeug",pflanze:"Pflanze",schild:"Schild",herz:"Herz",kind:"Kind",pfote:"Haustier",flug:"Reise",auto:"Auto",rad:"Fahrrad",ball:"Sport",kamera:"Kamera",musik:"Musik",buch:"Buch",tasche:"Tasche",geschenk:"Geschenk",handy:"Handy",schein:"Geld",tausch:"Tausch",stern:"Stern",glas:"Glas",bank:"Bank"};
/* Gehalt trägt die Sparquoten, Offen die Prüfliste */
const FEST=new Set(["Gehalt","Offen"]),SCHNELLMAX=7;
const EINST0={kontostand:null,auszuege:[],fix:[],raten:[],aufteilung:[],toepfe:{rente:null,etf:null,vwl:null,tag:null},berichte:[],draussen:[],regeln:[],auszug:{},neu:[],gruppen:[],ort:{},folge:{},aussehen:{},stufe:2,schnell:["Kantine","Bäcker","Lebensmittel & Getränke","Restaurant & Café","Drogerie","Parken","Geschenke"],namen:{},aus:[],konten:["Bar","Karte","Giro"],anteile:[],sich:"",sichOrt:"",stand:""};
const FORMAT="haushaltsbuch",VERSION=1;
class Fehler extends Error{}
const sum=l=>l.reduce((a,x)=>a+x,0),kopie=x=>JSON.parse(JSON.stringify(x));

const norm=t=>String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss").replace(/(\w) (ffi|ffl|fft|fl|fi|ff|ft|tt) (?=\w)/g,"$1$2");
const passt=(l,t,nur)=>l.find(([re,u])=>(!nur||nur.includes(u))&&re.test(t))?.[1];

/* Wörter eines Buchungstextes ohne Füllwörter und Nummern */
const FUELL=new Set("und gmbh mbh der die das von vom fur bei ihr ihre visa debit debitk debitkartenumsatz zahl system ecom eur www com deutschland niederlassung europe sarl cie sca kundennummer rechnung bit".split(" "));
const worte=t=>new Set(norm(t).split(/[^a-z0-9]+/).filter(w=>w.length>2&&!/\d{3}/.test(w)&&!/^\d+$/.test(w)&&!(w.length>7&&/\d/.test(w))&&!FUELL.has(w)));
/* Woran ein Händler wiedererkannt wird. „PayPal“ ohne Händler gehört zu niemandem. Kartenzahlungen heißen „HÄNDLER/ORT“: der Ort zählt nicht, ebenso Zahlungsdienst und Monat */
const KARTENTEXT=/^[^\s/]+\/\S/,EGAL=new Set("sumup zettle paypal januar februar marz april mai juni juli august september oktober november dezember".split(" "));
function haendler(name,zweck=""){let s=String(name).trim(),ort=new Set();if(KARTENTEXT.test(s)){const i=s.indexOf("/");ort=worte(s.slice(i+1));s=s.slice(0,i)}
 const alle=[...worte(s)],w=alle.filter(x=>!EGAL.has(x)&&!ort.has(x));if(!w.length&&alle.length===1&&alle[0]==="paypal"&&!worte(zweck).size)return new Set();const r=new Set(w.length?w:alle.length?alle:s?[norm(s)]:[]);for(const x of worte(zweck))if(!EGAL.has(x))r.add(x);return r}
const gleicherHaendler=(a,b)=>{let n=0;for(const w of a)if(b.has(w))n++;return n>0&&n/(a.size+b.size-n)>=.75};

const nachFolge=(l,f=[])=>[...f.filter((x,i)=>l.includes(x)&&f.indexOf(x)===i),...l.filter(x=>!f.includes(x))];
/* Grundbestand plus eigene Gruppen, Umzüge, Reihenfolge und Aussehen */
function baum(einst){
 const e={...EINST0,...einst},aus=new Set(e.aus),K=new Map(),U=new Map(),roh=new Map(),i=GRUND.findIndex(g=>g[0]==="Unklar"),da=new Set(GRUND.map(g=>g[0]));
 const eigen=[...new Set(e.gruppen)].filter(h=>!da.has(h)).map(h=>[h,"mob","stern",[],"aus",true]);
 const frei=[...GRUND.slice(0,i),...eigen],ord=nachFolge(frei.map(g=>g[0]),e.folge["*"]);
 for(const[h,f,ic,,art="aus",eg=false]of[...ord.map(h=>frei.find(g=>g[0]===h)),...GRUND.slice(i)]){const l=e.aussehen[h]||{};K.set(h,{h,name:e.namen[h]||h,f:FARBEN[l.f]?l.f:f,ic:SYMBOLE[l.ic]?l.ic:ic,art,eigen:eg,fest:h==="Unklar",unter:[]})}
 for(const[h,,,us]of GRUND)for(const u of us)roh.set(u,[h,false]);for(const n of e.neu)if(!roh.has(n.u)&&K.has(n.h))roh.set(n.u,[n.h,true]);
 const je=new Map([...K.keys()].map(h=>[h,[]]));for(const[u,[h]]of roh){const z=K.get(e.ort[u]);je.get(z&&!z.fest&&!FEST.has(u)&&z.art===K.get(h).art?z.h:h).push(u)}
 for(const[h,l]of je)for(const u of nachFolge(l,e.folge[h])){const g=K.get(h),x={u,h,name:e.namen[u]||u,art:g.art,aus:aus.has(u),eigen:roh.get(u)[1],fest:FEST.has(u)};U.set(u,x);g.unter.push(x)}
 return{K,U};
}
/* Kategorien ändern: liefert neue Einstellungen, wirft Fehler mit Text für den Nutzer */
const name=t=>{const n=String(t).trim().replace(/\s+/g," ");if(!n)throw new Fehler("Bitte einen Namen eingeben");if(n.length>40)throw new Fehler("Der Name ist zu lang");return n};
const dopp=(l,n,k)=>{if([...l.values()].some(x=>(x.u??x.h)!==k&&x.name.toLowerCase()===n.toLowerCase()))throw new Fehler(`„${n}“ gibt es schon`)};
const schluessel=(T,n)=>{let k=n,i=2;while(T.K.has(k)||T.U.has(k)||k==="*")k=`${n} #${i++}`;return k};
const benannt=(e,k,n)=>{n===k?delete e.namen[k]:e.namen[k]=n};
const muss=(m,k)=>{const x=m.get(k);if(!x)throw new Fehler("Diese Kategorie gibt es nicht mehr");return x};
const ganz=e=>({...kopie(EINST0),...kopie(e)});
function legeAn(einst,h,t){const T=baum(einst),n=name(t),g=muss(T.K,h),e=ganz(einst);if(g.fest)throw new Fehler("Hier geht keine neue Kategorie");dopp(T.U,n);const u=schluessel(T,n);e.neu.push({u,h});benannt(e,u,n);return{einst:e,u}}
function legeGruppe(einst,t,f,ic){const T=baum(einst),n=name(t),e=ganz(einst);dopp(T.K,n);const h=schluessel(T,n);e.gruppen.push(h);e.aussehen[h]={f,ic};benannt(e,h,n);return{einst:e,h}}
function benenne(einst,k,t){const T=baum(einst),n=name(t),e=ganz(einst);T.K.has(k)?dopp(T.K,n,k):(muss(T.U,k),dopp(T.U,n,k));benannt(e,k,n);return e}
function verschiebe(einst,u,h){const T=baum(einst),x=muss(T.U,u),g=muss(T.K,h),e=ganz(einst);if(x.h===h)return e;
 if(x.fest||g.fest||g.art!==x.art)throw new Fehler("Dorthin lässt sich diese Kategorie nicht verschieben, sonst ändern sich die Summen");
 delete e.ort[u];const n=e.neu.find(y=>y.u===u);if(n)n.h=h;else if(GRUND.find(y=>y[0]===h)?.[3].includes(u)!==true)e.ort[u]=h;return e}
/* k: Unterkategorie oder Gruppe, d: -1 nach oben, 1 nach unten */
function sortiere(einst,k,d){const T=baum(einst),e=ganz(einst),x=T.U.get(k),f=x?x.h:"*",l=x?T.K.get(x.h).unter.map(y=>y.u):[...T.K.values()].filter(g=>g.art==="aus"&&!g.fest).map(g=>g.h),i=l.indexOf(k),j=i+d;if(i<0||j<0||j>=l.length)return e;[l[i],l[j]]=[l[j],l[i]];e.folge[f]=l;return e}
const weg=(e,k)=>{e.neu=e.neu.filter(n=>n.u!==k);e.gruppen=e.gruppen.filter(h=>h!==k);e.aus=e.aus.filter(u=>u!==k);e.schnell=e.schnell.filter(u=>u!==k);for(const f of["namen","ort","aussehen","folge"])delete e[f][k];for(const f in e.folge)e.folge[f]=e.folge[f].filter(x=>x!==k)};
/* eigene Kategorie verschwindet danach, eine vorgegebene wird ausgeblendet */
function fuehreZusammen(einst,bs,von,nach){const T=baum(einst),a=muss(T.U,von),b=muss(T.U,nach),e=ganz(einst);
 if(von===nach||a.fest||b.fest||a.art!==b.art)throw new Fehler("Diese beiden Kategorien lassen sich nicht zusammenführen");
 if(a.eigen)weg(e,von);else{if(!e.aus.includes(von))e.aus.push(von);e.schnell=e.schnell.filter(u=>u!==von)}
 return{einst:e,paare:bs.filter(x=>x.u===von).map(x=>[x,{...x,u:nach}])}}
function loesche(einst,bs,k){const T=baum(einst),e=ganz(einst),x=T.U.get(k)||muss(T.K,k);
 if(!x.eigen)throw new Fehler("Vorgegebene Kategorien lassen sich nur ausblenden");
 if(x.unter?.length)throw new Fehler("Die Gruppe ist noch nicht leer");if(bs.some(b=>b.u===k))throw new Fehler("Es gibt noch Buchungen in dieser Kategorie");weg(e,k);return e}
/* auch für Kategorien, die (noch) nicht bekannt sind, z. B. weil ein anderes Gerät sie gerade angelegt hat */
const unter=(B,u)=>B.U.get(u)||{u,h:"Unklar",name:u,art:"aus"};

/* Alter Stand (stufe unter 2) auf den neuen Baum: Einstellungen und Buchungen. Eigene Kategorien unter Reisen waren einzelne Reisen und werden zu Tags.
   Beträge, Datum, Anteil und Art bleiben unberührt, ein zweiter Lauf ändert nichts */
function hebe(einst,bs){const e={...ganz(einst),stufe:einst.stufe||1};if(e.stufe>=2)return{einst:e,buchungen:bs};
 const G=h=>GRUPPE_ALT[h]||h,V=u=>ALT[u]?.[0]||u,ort=new Map(GRUND.flatMap(([h,,,us,art="aus"])=>us.map(u=>[u,{h,art}]))),artVon=h=>GRUND.find(g=>g[0]===h)?.[4]||"aus",paar=(o,k,v)=>{const n={};for(const x in o)if(!(k(x)in n))n[k(x)]=v(o[x]);return n};
 const reise=new Map(e.neu.filter(n=>n.h==="Reisen"&&!ort.has(n.u)).map(n=>[n.u,tags([e.namen[n.u]||n.u])]));
 const umzug=paar(e.ort,V,G),neu=[];for(const n of e.neu){if(reise.has(n.u))continue;const h=G(n.h),fest=ort.get(n.u);if(!fest)neu.push({u:n.u,h});else if(fest.h!==h)umzug[n.u]=h}
 for(const[u,h]of Object.entries(umzug)){const z=ort.get(u);if(!z||z.h===h||z.art!==artVon(h))delete umzug[u]}
 const weg=u=>!reise.has(u),liste=l=>[...new Set(l.filter(weg).map(V))],namen={};
 for(const[k,n]of Object.entries(e.namen)){const z=V(G(k));if(weg(k)&&!(z in namen)&&![...ort.keys()].some(u=>u!==z&&u.toLowerCase()===n.toLowerCase()))namen[z]=n}
 const folge={};for(const[k,l]of Object.entries(e.folge)){const z=k==="*"?k:G(k);folge[z]??=[...new Set(l.filter(weg).map(u=>k==="*"?G(u):V(u)))]}
 const x={...e,stufe:2,neu,namen,ort:umzug,folge,aussehen:paar(e.aussehen,G,a=>a),aus:liste(e.aus),schnell:liste(e.schnell)};
 return{einst:x,buchungen:bs.map(b=>{const t=norm(b.t),r=reise.get(b.u);if(r)return{...b,u:passt(UNTERWEGS,t)||(b.g<0?"Anteile Mitreisender":REISEN[0]),tags:tags([...(b.tags||[]),...r])};const z=ALT[b.u];return z?{...b,u:z.length>1&&passt(z===REISEN?UNTERWEGS:HAENDLER,t,z)||z[0]}:b})}}
/* Zuordnen nach Händler. Von Hand Eingetragenes bleibt außen vor: dort ist der Text nur der Name der Kategorie.
   Fluss: negativ, wenn Geld abging; nur gleiche Richtung wird übernommen, eine Rückzahlung ist kein Einkauf */
const fluss1=(B,x)=>Math.sign(unter(B,x.u).art==="ein"?x.g:-x.g);
const mitKat=(B,x,u,o=false)=>({...x,u,o,g:(unter(B,x.u).art==="ein")!==(unter(B,u).art==="ein")?-x.g:x.g});
/* „PayPal: Händler“ zählt wie der Händler selbst */
const ohnePp=t=>norm(t).replace(/^paypal: /,"");
const online=t=>{const n=ohnePp(t),i=n.search(ONLINE);return i===0||i>0&&KARTENTEXT.test(t)};
/* übrige Buchungen desselben Händlers */
function vomHaendler(B,bs,x){if(x.hand||online(x.t))return[];const h=haendler(x.t),f=fluss1(B,x);return bs.filter(y=>y.id!==x.id&&!y.hand&&fluss1(B,y)===f&&!online(y.t)&&gleicherHaendler(h,haendler(y.t)))}
/* Entscheidung für x auf alle noch unsicheren Buchungen desselben Händlers übertragen; Paare zum Schreiben */
const uebertrage=(B,bs,x,u)=>u==="Offen"?[]:vomHaendler(B,bs,x).filter(y=>y.o).map(y=>[y,mitKat(B,y,u)]);
/* Kategorie, die dieser Händler bisher in mindestens vier von fünf Fällen hatte. Reisen, Auslagen und Bargeld wechseln zu oft */
const lernbar=(B,bs)=>bs.filter(x=>!x.o&&!x.hand&&x.u!=="Offen"&&B.U.has(x.u)).map(x=>({u:x.u,f:fluss1(B,x),h:haendler(x.t)}));
function gelernt(B,l,h,f){const je={};let n=0;for(const y of l)if(y.f===f&&gleicherHaendler(h,y.h)){je[y.u]=(je[y.u]||0)+1;n++}
 const[u,z]=Object.entries(je).sort((a,b)=>b[1]-a[1])[0]||[];return u&&z>=.8*n&&u!=="Barauszahlung"&&!["Reisen","Auslagen"].includes(B.U.get(u).h)&&!B.U.get(u).aus?u:null}
/* Unsichere Buchungen selbst einsortieren: Online-Händler, dann gelernt, dann bekannte Händler. Was nur vermutet ist, bleibt zu prüfen */
function sortiereEin(B,bs){const l=lernbar(B,bs),da=u=>u&&B.U.has(u)&&!B.U.get(u).aus,r=[];
 for(const x of bs){if(!x.o||x.hand)continue;const f=fluss1(B,x),t=ohnePp(x.t);let u=online(x.t)?"Online-Einkauf":gelernt(B,l,haendler(x.t),f),o=false;
  if(!da(u)&&x.u==="Offen"&&f<0){const m=HAENDLER.find(([re,k])=>re.test(t)&&da(k));u=m?m[1]:passt(VERMUTUNG,t);o=!m||B.U.get(u).h==="Reisen"||!(KARTENTEXT.test(x.t)||t.search(m[0])===0)}
  if(da(u))r.push([x,mitKat(B,x,u,o)])}
 return r}
/* Einmalig je Datenbestand: Zuordnungen, die ein altes, falsches Muster gesetzt hat. Die Arztrechnung ist nur vermutet und bleibt zu prüfen */
const IRRTUM=[["Krankenversicherung",/zusatzvers|auslandssc/,"Krankenzusatz",false],["Apotheke & Arznei",/arztebank/,"Arzt & Krankenhaus",true]];
const berichtige=(B,bs)=>bs.flatMap(x=>{const r=!x.hand&&IRRTUM.find(([u,re,z])=>x.u===u&&re.test(norm(x.t))&&B.U.has(z)&&!B.U.get(z).aus);return r?[[x,mitKat(B,x,r[2],r[3])]]:[]});
/* Zu Prüfendes je Händler gebündelt, größte Bündel zuerst */
function buendel(B,l){const r=[];for(const x of l){const h=haendler(x.t),f=fluss1(B,x),g=!x.hand&&!online(x.t)&&r.find(g=>g.f===f&&g.l[0].u===x.u&&!g.l[0].hand&&!online(g.l[0].t)&&gleicherHaendler(g.h,h));g?g.l.push(x):r.push({h,f,l:[x]})}return r.map(g=>g.l).sort((a,b)=>b.length-a.length)}
/* Regelmäßige Zahlungen. Eigene Festlegungen stehen in einst.fix: {t: Buchungstext, f: Fluss, g: nur Beträge um g (null: alle), r: alle r Monate, 0 = nicht regelmäßig, b: eigener Betrag je Zahlung oder null}.
   Alles Übrige erkennt die App selbst: gleicher Händler, ähnlicher Betrag, fast jeden Monat oder im festen Abstand von 3 oder 6 Monaten */
const ALLTAG=new Set(["Lebensmittel & Getränke","Bäcker","Kantine","Drogerie","Haushaltsbedarf","Restaurant & Café","Tanken & Laden","Parken","Barauszahlung"]),RHYTHMEN=[1,3,6,12];
const mz=m=>+m.slice(0,4)*12+ +m.slice(5,7)-1,mitte=l=>[...l].sort((a,b)=>a-b)[l.length>>1],nahe=(a,g,q=.15)=>Math.abs(a-g)<=q*g;
const regelGilt=(r,h,f,b)=>r.f===f&&gleicherHaendler(haendler(r.t),h)&&(r.g==null||nahe(b,r.g,online(r.t)?.02:.15));
/* Einnahme mit Zufluss oder Ausgabe/Sparen mit Abfluss; Erstattungen und ungeklärte Eingänge sind nie regelmäßig */
const festbar=(B,x)=>!ungeklaert(x)&&!neutral(B,x)&&mein(x)!==0&&fluss1(B,x)===(unter(B,x.u).art==="ein"?1:-1);
const jeMonat=l=>{const m=new Map();for(const x of l)m.set(mz(monatVon(x)),(m.get(mz(monatVon(x)))||0)+Math.abs(mein(x)));return[...m].sort((a,b)=>a[0]-b[0])};
function abstand(l){const m=jeMonat(l).map(x=>x[0]);if(m.length<3||l.length>1.25*m.length)return 0;const v=l.map(x=>Math.abs(mein(x)));if(Math.max(...v)>1.6*Math.min(...v))return 0;
 if(m.length>=.8*(m.at(-1)-m[0]+1))return 1;const d=m[1]-m[0];return(d===3||d===6)&&m.every((x,i)=>!i||x-m[i-1]===d)?d:0}
/* Die Rate fürs Altersvorsorgedepot aus dem Sparplan (einst.toepfe.avd) gehört zu den Fixkosten, auch bevor eine Abbuchung eingelesen ist. Dann steht sie im laufenden Monat noch aus.
   Als Abbuchung gilt, was „Altersvorsorge“ im Text oder als Kategorie hat oder als Sparen mit genau diesem Betrag gebucht ist, auch unter den nicht übernommenen. Erkennt die App die Zahlung schon selbst, entfällt der Eintrag, damit nichts doppelt zählt */
function avdRate(B,bs,einst,heute,l){const t=einst.toepfe?.avd,m=heute.slice(0,7);if(!t?.raten.length)return null;const R=[...t.raten].sort((a,b)=>a.ab<b.ab?-1:1),g=R.filter(r=>r.ab.slice(0,7)<=m).at(-1)?.g||0,wort=s=>/altersvorsorge/.test(norm(s||""));
 /* Was schon vor dem Beginn regelmäßig in ähnlicher Höhe kam, ist eine andere Zahlung, auch beim selben Anbieter */
 const ab=R[0].ab.slice(0,7),vorher=new Set(l.flatMap(e=>{const v=e.l.filter(x=>x.d<ab).map(mein);return e.l.filter(x=>v.some(w=>nahe(mein(x),w))).map(x=>x.id)}));
 const ist=x=>!vorher.has(x.id)&&festbar(B,x)&&unter(B,x.u).art!=="ein"&&x.d>=ab&&(x.u==="Altersvorsorge"||wort(x.t)||unter(B,x.u).art==="spar"&&x.u!=="Kredittilgung"&&R.some(r=>r.g===mein(x)));
 const da=bs.filter(ist),weg=new Set(da.map(x=>x.id));if(l.some(e=>e.aktiv&&e.r===1&&e.l.some(x=>weg.has(x.id))))return null;
 const frei=da.filter(x=>!l.some(e=>e.l.includes(x))),fort=(einst.draussen||[]).some(x=>x.d.startsWith(m)&&x.b<0&&(x.b===-g||wort(x.t)||wort(x.n)));
 return g||frei.length?{x:{id:"topf:avd",d:R[0].ab,t:t.n||"Altersvorsorgedepot",u:"Altersvorsorge",g,q:100,k:"",n:"",tags:[]},l:frei,f:-1,r:1,typ:g,mehrfach:false,g:null,regel:null,aktiv:g>0&&!fort,topf:"avd"}:null}
function feste(B,bs,einst,heute){const jetzt=mz(heute),r=[],offen=[],regeln=[...(einst.fix||[])].sort((a,b)=>(a.g==null)-(b.g==null)),je=new Map();
 const neu=bs.reduce((a,x)=>!x.hand&&x.d>a?x.d:a,""),ref=neu?Math.min(jetzt,mz(neu)):jetzt;
 const dazu=(l,n,o={})=>{l=[...l].sort((a,b)=>a.d<b.d?-1:1);const x=l.at(-1),alle=jeMonat(l),vor=alle.filter(([m])=>m<jetzt),m=(vor.length?vor:alle).slice(-3).map(y=>y[1]),a=m.at(-1),b=m.at(-2);
  const typ=o.regel?.b??(n>1?Math.abs(mein(x)):b&&Math.abs(a-b)<=.01*a?a:mitte(m)),tol=o.regel||x.u==="Gehalt"?Math.max(n,3):n;
  r.push({x,l,f:fluss1(B,x),r:n,typ,mehrfach:l.length>1.25*alle.length,g:null,regel:null,aktiv:mz(monatVon(x))>=ref-tol,...o})};
 for(const x of bs){if(!festbar(B,x))continue;const h=haendler(x.t),f=fluss1(B,x),v=regeln.find(y=>regelGilt(y,h,f,Math.abs(mein(x))));
  if(v){if(v.r)je.has(v)?je.get(v).push(x):je.set(v,[x]);continue}
  if(x.u!=="Gehalt"&&(x.hand||online(x.t)))continue;const g=offen.find(g=>g.f===f&&g.geh===(x.u==="Gehalt")&&gleicherHaendler(g.h,h));g?g.l.push(x):offen.push({h,f,geh:x.u==="Gehalt",l:[x]})}
 for(const[v,l]of je)dazu(l,v.r,{regel:v,g:v.g});
 const vielleicht=[];
 for(const{l,geh}of offen){if(geh){dazu(l,1);continue}if(ALLTAG.has(l.at(-1).u))continue;
  const n=abstand(l);if(n){dazu(l,n);continue}
  let rest=l,fund=false;for(;;){let best=null;for(const g of new Set(rest.map(x=>Math.abs(mein(x))))){const t=rest.filter(x=>nahe(Math.abs(mein(x)),g)),n=abstand(t);if(n&&(!best||t.length>best.t.length))best={t,n,g}}
   if(!best)break;fund=true;dazu(best.t,best.n,{g:best.g});rest=rest.filter(x=>!best.t.includes(x))}
  /* oft, aber mit wechselndem Betrag: nur als Vorschlag */
  const nah=l.filter(x=>mz(monatVon(x))>ref-6),k=jeMonat(nah).length;if(!fund&&k>=4&&nah.length<=1.3*k)vielleicht.push([...l].sort((a,b)=>a.d<b.d?-1:1).at(-1))}
 const avd=avdRate(B,bs,einst,heute,r);if(avd)r.push(avd);
 return{l:r.sort((a,b)=>b.typ/b.r-a.typ/a.r),ids:new Set(r.flatMap(e=>e.l.map(x=>x.id))),vielleicht}}
/* Ein Monat: regelmäßige Einnahmen minus regelmäßige Ausgaben = frei verfügbar. Im laufenden Monat zählt noch Ausstehendes mit dem üblichen Betrag (offen).
   Was nur alle paar Monate kommt, zählt jeden Monat anteilig. Sparen zählt immer zu den festen Ausgaben (A). weiter: einmalig Gespartes, das in aus nicht einzeln steht. flex: übrige Ausgaben, extra: einmalige Einnahmen und was unterm Strich vom Gesparten entnommen wurde */
function frei(B,bs,F,m,heute){const z=mz(m),lauf=z===mz(heute),ein=[],aus=[],kat={},je={};let flex=0,extra=0,fs=0;
 for(const e of F.l){const da=e.l.filter(x=>mz(monatVon(x))===z),s=sum(da.map(x=>Math.abs(mein(x))));let w=0,offen=false;
  if(e.r>1){if(lauf?e.aktiv:e.l.some(x=>Math.abs(mz(monatVon(x))-z)<e.r))w=e.typ/e.r}
  else if(e.x.u==="Gehalt"&&!da.length&&m===ersterMonat(bs,heute)){const n=e.l.filter(x=>mz(monatVon(x))===z+1);if(n.length){w=sum(n.map(mein));offen=true}}
  else if(!lauf)w=s;else if(da.length)w=e.mehrfach&&e.aktiv?Math.max(s,e.typ):s;else if(e.aktiv){w=e.typ;offen=true}
  if(w)(e.f>0?ein:aus).push({e,w:Math.round(w),offen})}
 for(const x of imMonat(bs,m)){const c=unter(B,x.u),b=mein(x);if(c.art==="spar"){je[x.u]=(je[x.u]||0)+b;if(F.ids.has(x.id))fs+=b;continue}if(F.ids.has(x.id)||ungeklaert(x)||neutral(B,x))continue;if(c.art==="ein")extra+=b;else{flex+=b;kat[c.h]=(kat[c.h]||0)+b}}
 const gs=Object.values(je),weiter=sum(gs.map(v=>Math.max(0,v)))-fs;extra-=sum(gs.map(v=>Math.min(0,v)));
 const E=sum(ein.map(p=>p.w)),A=sum(aus.map(p=>p.w))+weiter,o=l=>l.sort((a,b)=>b.w-a.w);
 return{E,A,weiter,frei:E-A,flex,extra,rest:E-A+extra-flex,ein:o(ein),aus:o(aus),kat:Object.entries(kat).filter(([,v])=>v).sort((a,b)=>b[1]-a[1])}}
/* Fixkosten einer Periode: regelmäßige Ausgaben, soweit wirklich bezahlt (aus, je Gruppe in kat), und alles Gesparte (spar, Einzahlungen je Kategorie, Entnahmen mindern sie bis höchstens null). s = beides.
   Ausgaben − aus = variable Ausgaben. rest: Gespartes, das keiner Zahlung in l zugeordnet ist. offen: im laufenden Monat noch ausstehend, zählt nicht mit */
const gespart=(B,bs,p)=>{const je={};for(const x of imMonat(bs,p))if(unter(B,x.u).art==="spar")je[x.u]=(je[x.u]||0)+mein(x);return je};
function fixkosten(B,bs,F,p,heute){const fix=x=>["aus","spar"].includes(unter(B,x.u).art),aus=x=>unter(B,x.u).art==="aus",im=new Set(imMonat(bs,p).filter(fix).map(x=>x.id)),kat={},l=F.l.filter(e=>fix(e.x)).map(e=>{const da=e.l.filter(x=>im.has(x.id));for(const x of da.filter(aus)){const h=unter(B,x.u).h;kat[h]=(kat[h]||0)+mein(x)}return{e,n:da.length,b:sum(da.map(mein))}}).filter(x=>x.n).sort((a,b)=>b.b-a.b);
 const a=sum(Object.values(kat)),spar=sum(Object.values(gespart(B,bs,p)).map(v=>Math.max(0,v)));
 return{s:a+spar,aus:a,spar,kat,l,rest:a+spar-sum(l.map(x=>x.b)),offen:p===heute.slice(0,7)?frei(B,bs,F,p,heute).aus.filter(x=>x.offen&&fix(x.e.x)).map(x=>({e:x.e,b:x.w})):[]}}
/* Das Girokonto 1:1 wie bei der Bank: jede Bewegung am Buchungstag mit vollem Betrag, auch Umbuchungen, Bargeld und nicht Übernommenes. Nichts Geschätztes.
   einst.kontostand = {k: Konto, d: Tag, b: Stand am Ende dieses Tages, vor: der Eintrag davor {d, b} oder null}. Davor rechnet die App zurück, danach weiter.
   Was am Stichtag oder früher gebucht ist, steckt im Stand schon drin, auch wenn es erst später in die App kommt */
const kontoName=(einst,bs=[])=>{const k=einst.kontostand?.k||Object.values(einst.auszug||{}).find(k=>k!=="Gemeinschaftskonto");if(k)return k;const z={};for(const x of bs)if(x.k&&!["Bar","PayPal","Gemeinschaftskonto"].includes(x.k))z[x.k]=(z[x.k]||0)+1;return Object.entries(z).sort((a,b)=>b[1]-a[1])[0]?.[0]||null};
function bewegungen(B,bs,einst,k){const ids=new Set(bs.map(x=>x.id));return[...bs.filter(x=>x.k===k&&x.g).map(x=>({d:x.d,b:unter(B,x.u).art==="ein"?x.g:-x.g,t:x.t,x})),...(einst.draussen||[]).filter(x=>x.k===k&&!ids.has(x.id)).map(x=>({d:x.d,b:x.b,t:x.t}))]}
const standAm=(l,s,d)=>!s?null:d>=s.d?s.b+sum(l.filter(y=>y.d>s.d&&y.d<=d).map(y=>y.b)):s.b-sum(l.filter(y=>y.d>d&&y.d<=s.d).map(y=>y.b));
/* Neuer Eintrag: der jüngste gilt, der davor bleibt zur Kontrolle. Derselbe Tag wird berichtigt */
function setzeStand(einst,k,d,b){const e=ganz(einst),a=e.kontostand?.k===k?e.kontostand:null,[n,v]=[{d,b},a&&{d:a.d,b:a.b},a?.vor].filter((x,i)=>x&&(!i||x.d!==d)).sort((x,y)=>x.d<y.d?1:-1);e.kontostand={k,d:n.d,b:n.b,vor:v||null};return e}
/* So viel liegt der letzte Eintrag über dem, was die App vom Eintrag davor weitergerechnet hätte */
const abweichung=(l,s)=>s?.vor?s.b-standAm(l,s.vor,s.d):0;
/* Woraus der Kontostand besteht: gehalt (zählt für diesen Monat, meist Ende des Vormonats gezahlt) + andere Eingänge − ausgaben − gespart − neben = rest, rest + uebertrag = summe.
   ausgaben: wie in den Kategorien, Erstattungen mindern sie. neben: Bargeld, Umbuchungen und nicht Übernommenes, zählt in keiner Kategorie.
   Dazu folge, das Gehalt für den nächsten Monat, ergibt den Stand. Die summe ist der uebertrag des Folgemonats */
function teile(B,l,m,anfang){const g=y=>y.x?.u==="Gehalt"?monatVon(y.x):"",art=y=>g(y)?"gehalt":!y.x?y.b>0?"ein":"um":ungeklaert(y.x)||y.b>0&&neutral(B,y.x)?"ein":unter(B,y.x.u).art,
  im=l.filter(y=>y.d.startsWith(m)),s=a=>sum(im.filter(y=>art(y)===a).map(y=>y.b)),gs=f=>sum(l.filter(f).map(y=>y.b)),
  gehalt=gs(y=>g(y)===m),andere=s("ein"),ausgaben=0-s("aus"),gespart=0-s("spar"),neben=0-s("um"),rest=gehalt+andere-ausgaben-gespart-neben,uebertrag=anfang-gs(y=>g(y)===m&&!y.d.startsWith(m));
 return{gehalt,andere,ausgaben,gespart,neben,rest,uebertrag,summe:rest+uebertrag,folge:gs(y=>g(y)>m&&y.d.startsWith(m))}}
/* Ein Monat auf dem Konto. frei (nur laufender Monat): Kontostand ohne ausstehende regelmäßige Zahlungen und ohne Gehalt, das für den Folgemonat zählt */
function kontomonat(B,bs,einst,F,m,heute){const k=kontoName(einst,bs);if(!k)return null;const l=bewegungen(B,bs,einst,k),s=einst.kontostand,im=l.filter(y=>y.d.startsWith(m)),ein=sum(im.filter(y=>y.b>0).map(y=>y.b)),aus=-sum(im.filter(y=>y.b<0).map(y=>y.b)),
  stand=standAm(l,s,m+"-31"),lauf=m===heute.slice(0,7),r={k,l:im,ein,aus,diff:ein-aus,stand,anfang:stand===null?null:stand-ein+aus,abw:abweichung(l,s),bis:l.reduce((a,y)=>y.d>a?y.d:a,"")};
 if(stand!==null)r.teile=teile(B,l,m,r.anfang);
 if(!lauf||stand===null)return r;
 const f=frei(B,bs,F,m,heute),offen=sum(f.aus.filter(p=>p.e.r===1).map(p=>Math.max(0,p.w-sum(p.e.l.filter(x=>monatVon(x)===m).map(x=>Math.abs(mein(x))))))),
  gehalt=sum(im.filter(y=>y.x?.u==="Gehalt"&&monatVon(y.x)>m).map(y=>y.b));
 return{...r,offen,gehalt,frei:stand-offen-gehalt}}
/* einst.auszuege: gelesene monatliche Kontoauszüge zum späteren Prüfen {k, nr, von, bis, anf, end, ums: [{id, d, b, name, zweck}]}. Der jüngste Endstand gilt als Kontostand */
function merkeAuszug(einst,a,k){const e=ganz(einst);e.auszuege=[...e.auszuege.filter(x=>!(x.k===k&&x.nr===a.monat)),{k,nr:a.monat,von:a.von,bis:a.bis,anf:a.anf,end:a.end,inhaber:a.inhaber,ums:a.ums.map(({id,d,b,name,zweck})=>({id,d,b,name,zweck}))}].sort((x,y)=>x.bis<y.bis?-1:1);return setzeStand(e,k,a.bis,a.end)}
const auszuegeOk=l=>Array.isArray(l)&&l.every(a=>a&&typeof a.k==="string"&&typeof a.nr==="string"&&istTag(a.von)&&istTag(a.bis)&&[a.anf,a.end].every(Number.isSafeInteger)&&Array.isArray(a.inhaber)&&Array.isArray(a.ums)&&a.ums.every(u=>u&&[u.id,u.name,u.zweck].every(t=>typeof t==="string")&&istTag(u.d)&&Number.isSafeInteger(u.b)));
const standOk=s=>s==null||typeof s==="object"&&typeof s.k==="string"&&[s,s.vor].every((x,i)=>i&&x==null||istTag(x.d)&&Number.isSafeInteger(x.b));
/* Sparplan: Ziele mit ihren Kategorien, alles Übrige der Gruppe Sparen heißt rest */
const SPARZIELE=[["etf",["Wertpapiere & ETF"]],["vwl",["ETFs VWL"]],["rente",["Altersvorsorge"]],["tag",["Tagesgeld & Festgeld","Sparkonto"]]],sparziel=u=>SPARZIELE.find(([,l])=>l.includes(u))?.[0]||"rest";
/* einst.raten: von Hand eingetragene Raten, die auf keinem eingelesenen Konto stehen, z. B. VWL vom Arbeitgeber: {id, u, n: Name, g: je Monat, ab, bis: Monate, bis null = läuft weiter}.
   Sie zählen nur im Sparplan, nie in Ausgaben, Sparquote oder „Frei verfügbar“, und erst ab dem ersten erfassten Monat */
const istMonat=m=>typeof m==="string"&&istTag(m+"-01"),ratenOk=l=>Array.isArray(l)&&l.every(r=>r&&typeof r.id==="string"&&typeof r.u==="string"&&typeof r.n==="string"&&Number.isSafeInteger(r.g)&&r.g>0&&istMonat(r.ab)&&(r.bis===null||istMonat(r.bis)));
/* einst.aufteilung: wie viel der Überweisungen aufs eigene Konto (Sparkonto) in ETFs geht, der Rest ist Tagesgeld: {ab: Monat, g: Betrag im Monat}. Es gilt der jüngste Eintrag bis zum Monat.
   Geteilt wird die Monatssumme, höchstens bis zu ihrer Höhe. Die Gesamtsumme ändert sich nie */
const aufteilungOk=l=>Array.isArray(l)&&l.every(a=>a&&istMonat(a.ab)&&Number.isSafeInteger(a.g)&&a.g>=0),aufteilungFuer=(l,m)=>l.reduce((a,x)=>x.ab<=m&&(!a||x.ab>a.ab)?x:a,null);
/* einst.toepfe: Stand und Raten je Topf, von Hand gepflegt: {n: Name oder "", raten: [{ab: Tag der ersten Zahlung, g}], stand: {d, b} oder null, ab: Abzüge, z. B. Gebühren, die nie investiert wurden (freiwillig), mehr: Einzahlungen außerhalb der Raten (freiwillig), zus: Zuschüsse vom Staat bisher, nur avd (freiwillig)}. Unabhängig von den Buchungen.
   Hat die Rente keinen eigenen Stand, liegt sie auf dem Tagesgeld: ihr Betrag ist die Summe der Raten, beim Tagesgeld bleibt der Rest.
   rente.etf (freiwillig) sind Raten wie raten, die in den ETFs stecken: Teil der ETF-Raten, nicht zusätzlich. Dann zählt die Rente nur das Eingezahlte, Gewinne bleiben bei den ETFs.
   avd ist das Altersvorsorgedepot. Zuschüsse zählen zum Wert, aber weder als eingezahlt noch als Gewinn.
   kredit ist für eine Sondertilgung auf dem Tagesgeld beiseitegelegt */
const ratenGut=l=>Array.isArray(l)&&l.every(r=>r&&istTag(r.ab)&&Number.isSafeInteger(r.g)&&r.g>=0);
const TOEPFE=["rente","avd","etf","vwl","tag","kredit"],toepfeOk=t=>t&&typeof t==="object"&&!Array.isArray(t)&&Object.entries(t).every(([k,x])=>TOEPFE.includes(k)&&(x===null||typeof x==="object"&&typeof x.n==="string"&&ratenGut(x.raten)&&(x.etf==null||k==="rente"&&ratenGut(x.etf))&&(x.stand===null||x.stand&&istTag(x.stand.d)&&Number.isSafeInteger(x.stand.b))&&[x.ab,x.mehr,x.zus].every(v=>v==null||Number.isSafeInteger(v)&&v>=0)));
const ratenFolge=l=>[...l].sort((a,b)=>a.ab<b.ab?-1:1);
/* eingezahlt bis einschließlich Tag d: eine Zahlung je Monat am Tag des Beginns, in kürzeren Monaten am letzten. Ab dem Monat einer neuen Rate gilt nur noch diese */
function eingezahlt(raten,d){const l=ratenFolge(raten),letzter=new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).getUTCDate();let s=0;
 l.forEach((r,i)=>{if(r.ab>d)return;const tag=Math.min(+r.ab.slice(8),letzter);let bis=mz(d)-(+d.slice(8)<tag?1:0);if(l[i+1])bis=Math.min(bis,mz(l[i+1].ab)-1);s+=Math.max(0,bis-mz(r.ab)+1)*r.g});return s}
/* einzelne Zahlungen nach derselben Regel wie eingezahlt, neueste zuerst: l bis einschließlich Tag d, n: die nächste danach oder null */
function zahlungen(raten,d){const f=ratenFolge(raten),l=[];let n=null;if(!f.length)return{l,n};
 for(let m=mz(f[0].ab),e=mz(d)+1;m<=e;m++){const r=f.filter(x=>mz(x.ab)<=m).at(-1),j=Math.floor(m/12),letzter=mo=>new Date(Date.UTC(j,mo+1,0)).getUTCDate(),mo=m-j*12,t=`${j}-${String(mo+1).padStart(2,"0")}-${String(Math.min(+r.ab.slice(8),letzter(mo))).padStart(2,"0")}`;if(!r.g)continue;if(t<=d)l.unshift({d:t,g:r.g});else n??={d:t,g:r.g}}
 return{l,n}}
/* Übersicht der Töpfe. w: letzter Stand plus alle Raten seitdem, ein: eingezahlt bis heute, plus: Gewinn zum Tag des Stands, rate: heutige Rate, d: Datum des Stands. gesamt zählt jeden Euro einmal */
function topfstand(einst,heute){const t=einst.toepfe||{},r={},rate=x=>ratenFolge(x.raten).filter(y=>y.ab<=heute).at(-1)?.g||0;
 for(const k of TOEPFE){const x=t[k];if(!x||!x.raten.length&&!x.stand)continue;const zu=d=>Math.max(0,eingezahlt(x.raten,d)-(x.ab||0)+(x.mehr||0)),ein=zu(heute),seit=x.stand?ein-zu(x.stand.d):0,zus=k==="avd"&&x.zus||0;r[k]={n:x.n,zus,w:x.stand?x.stand.b+seit:ein+zus,ein,plus:x.stand&&x.raten.length&&["etf","vwl","avd"].includes(k)?x.stand.b+seit-ein-zus:null,rate:rate(x),d:x.stand?.d||null,raten:ratenFolge(x.raten)}}
 /* Rente ohne eigenen Stand: rest liegt auf dem Tagesgeld, inEtf steckt in den ETFs. voll ist jeweils der ganze Betrag dort, w das, was nicht verplant ist */
 const auf=r.rente&&!t.rente.stand,inEtf=!!(auf&&r.etf&&t.rente.etf?.length),teilRate=inEtf?rate({raten:t.rente.etf}):0;
 if(auf)r.rente.rest=r.rente.w;
 if(inEtf){const x=r.rente;x.inEtf=eingezahlt(t.rente.etf,heute);x.w=x.ein=x.rest+x.inEtf;x.rate+=teilRate;r.etf.voll=r.etf.w;r.etf.w-=x.inEtf}
 if(r.tag&&t.tag.stand&&(auf||r.kredit)){const seit=k=>eingezahlt(t[k].raten,heute)-eingezahlt(t[k].raten,t.tag.stand.d);if(auf&&!inEtf)r.rente.auf=true;
  r.tag.voll=r.tag.w+(auf?seit("rente"):0)+(r.kredit&&!t.kredit.stand?seit("kredit"):0);r.tag.w=r.tag.voll-(auf?r.rente.rest:0)-(r.kredit?.w||0)}
 const folge=(k,l,teil)=>l.map((x,i,a)=>({k,ab:x.ab,g:x.g,vor:i?a[i-1].g:null,teil})),l=TOEPFE.filter(k=>r[k]),aend=[...l.flatMap(k=>folge(k,r[k].raten,k==="rente"&&inEtf?"tag":null)),...(inEtf?folge("rente",ratenFolge(t.rente.etf),"etf"):[])].sort((a,b)=>a.ab<b.ab?1:a.ab>b.ab?-1:0);
 return{l,r,aend,inEtf,gesamt:sum(l.map(k=>r[k].w)),rate:sum(l.map(k=>r[k].rate))-teilRate}}
/* Grundzulage zum Altersvorsorgedepot im Jahr (§ 84 EStG ab 2027): 50 % auf die ersten 360 € Eigenbeitrag, 25 % auf den Rest bis 1.800 €, erst ab 120 €. Ohne Kinderzulage und Bonus */
const grundzulage=b=>b<120000?0:Math.round(Math.min(b,360000)*.5+Math.max(0,Math.min(b,1800000)-360000)*.25);
/* Datei nur mit Töpfen, zum einmaligen Einlesen: {format, toepfe} */
function liesToepfe(text){let j;try{j=JSON.parse(text)}catch{return null}if(j?.format!=="haushaltsbuch-sparplan")return null;if(!toepfeOk(j.toepfe)||!Object.values(j.toepfe).some(Boolean))throw new Fehler("Die Sparplan-Datei ist beschädigt.");return j.toepfe}
/* Ein Monat: je Ziel (je), regelmäßige Raten vom Konto (plan, im laufenden Monat auch ausstehende), Raten von Hand (hand), Anteil vom Konto (konto).
   monate: Verlauf je Ziel. Zählt Einzahlungen minus Entnahmen, nicht den Wert eines Depots. schnitt: nur abgeschlossene Monate */
function sparplan(B,bs,F,m,heute,raten=[],aufteilung=[]){const sk={};const monate={},jetzt=heute.slice(0,7),erster=ersterMonat(bs,heute),da=new Set();let ges=0,jahr=0,vorher=0,konto=0,seit=null;
 const dazu=(k,s,b)=>{const z=monate[k]??={};z[s]=(z[s]||0)+b;ges+=b;if(k.slice(0,4)===m.slice(0,4))jahr+=b;if(k<jetzt)vorher+=b;if(!seit||k<seit)seit=k};
 for(const x of bs){if(ungeklaert(x)||unter(B,x.u).art!=="spar")continue;const b=mein(x),k=monatVon(x);if(x.u==="Sparkonto")sk[k]=(sk[k]||0)+b;else dazu(k,sparziel(x.u),b);if(k===m){konto+=b;da.add(sparziel(x.u))}}
 for(const[k,b]of Object.entries(sk)){const e=Math.min(aufteilungFuer(aufteilung,k)?.g||0,Math.max(0,b));if(e)dazu(k,"etfk",e);if(b-e||!e)dazu(k,"tag",b-e)}
 for(const r of raten)for(let k=r.ab>erster?r.ab:erster;k<=jetzt&&(!r.bis||k<=r.bis);k=folgemonat(k))dazu(k,sparziel(r.u),r.g);
 const n=seit?mz(jetzt)-mz(seit):0,je=monate[m]||{},plan=frei(B,bs,F,m,heute).aus.filter(p=>unter(B,p.e.x.u).art==="spar"),hand=raten.filter(r=>r.ab<=m&&(!r.bis||m<=r.bis));
 return{sk:m in sk?sk[m]:null,eigen:Object.keys(sk).length>0,s:sum(Object.values(je)),je,da,konto,monate,jahr,ges,seit,schnitt:n>0?Math.round(vorher/n):null,plan,hand,soll:sum(plan.map(p=>p.w))+sum(hand.map(r=>r.g)),offen:sum(plan.filter(p=>p.offen).map(p=>p.w))}}
/* Festlegung für die Zahlungen wie x; ersetzt frühere, die dasselbe meinen. r=null: wieder selbst erkennen */
function legeFest(B,einst,x,{r,g=null,b=null}){const e=ganz(einst),h=haendler(x.t),f=fluss1(B,x),w=Math.abs(mein(x));e.fix=e.fix.filter(y=>!(regelGilt(y,h,f,w)||g==null&&y.f===f&&gleicherHaendler(haendler(y.t),h)));if(r!=null)e.fix.push({t:x.t,f,g,r,b});return e}
const fixOk=l=>Array.isArray(l)&&l.every(y=>y&&typeof y.t==="string"&&(y.f===1||y.f===-1)&&(y.r===0||RHYTHMEN.includes(y.r))&&[y.g,y.b].every(v=>v==null||Number.isSafeInteger(v)&&v>0));
/* Umsätze aus Auszügen, die nicht übernommen wurden: einst.draussen = [{id, d, b: Betrag mit Vorzeichen, n: Name, t: Text, k: Konto, h: Grund, a: Herkunft, da: anders erfasst, nur: gilt nur für diesen Umsatz, ok: geprüft}].
   einst.regeln = [{t: Name, f: Richtung, u: Kategorie, null = immer draußen}] merkt sich die Entscheidung je Empfänger */
const merkbar=n=>haendler(n).size>0&&!ONLINE.test(norm(n));
const regelFuer=(einst,n,f)=>merkbar(n)?(einst.regeln||[]).find(r=>r.f===f&&gleicherHaendler(haendler(r.t),haendler(n))):undefined;
const zuPruefen=x=>!x.ok&&!x.da;
const gleichDraussen=(einst,x)=>x.nur||x.da?[x]:einst.draussen.filter(y=>y.id===x.id||!y.nur&&!y.da&&Math.sign(y.b)===Math.sign(x.b)&&gleicherHaendler(haendler(y.n),haendler(x.n)));
function merkeRegel(einst,n,f,u){if(!merkbar(n))return einst;const alt=regelFuer(einst,n,f);return{...einst,regeln:[...einst.regeln.filter(r=>r!==alt),{t:n,f,u}]}}
/* u: Kategorie = übernehmen, null = draußen lassen. Gilt auch für die übrigen Umsätze desselben Empfängers */
function entscheide(B,einst,x,u){const l=gleichDraussen(einst,x),ids=new Set(l.map(y=>y.id));let e=ganz(einst);if(!x.nur&&!x.da)e=merkeRegel(e,x.n,Math.sign(x.b),u);
 e.draussen=u===null?e.draussen.map(y=>ids.has(y.id)?{...y,ok:true}:y):e.draussen.filter(y=>!ids.has(y.id));
 const art=unter(B,u).art;return{einst:e,paare:u===null?[]:l.map(y=>[null,buchung({id:y.id,d:y.d,t:y.t,u,g:art==="ein"?y.b:-y.b,q:art==="aus"?anteil(einst,y.k,y.d):100,k:y.k,a:y.a})]),n:l.length}}
const draussenOk=e=>Array.isArray(e.draussen)&&e.draussen.every(x=>x&&["id","n","t","k"].every(f=>typeof x[f]==="string")&&istTag(x.d)&&Number.isSafeInteger(x.b))&&Array.isArray(e.regeln)&&e.regeln.every(r=>r&&typeof r.t==="string"&&(r.f===1||r.f===-1)&&(r.u===null||typeof r.u==="string"));
/* Tags: freie Stichworte, z. B. für eine Reise */
const tags=l=>{const r=[];for(const x of Array.isArray(l)?l:[]){const t=sauber(typeof x==="string"?x:"").replace(/^#+\s*/,"").slice(0,30).trim();if(t&&!r.some(y=>y.toLowerCase()===t.toLowerCase()))r.push(t)}return r.slice(0,8)};
/* je Tag: Anzahl, Ausgaben, Zeitraum und Aufteilung; neueste zuerst */
function tagliste(B,bs){const m=new Map();for(const x of bs)for(const t of x.tags||[]){const z=m.get(t)||{t,n:0,s:0,von:x.d,bis:x.d,u:{}};z.n++;if(x.d<z.von)z.von=x.d;if(x.d>z.bis)z.bis=x.d;if(unter(B,x.u).art==="aus"){const v=mein(x);z.s+=v;z.u[x.u]=(z.u[x.u]||0)+v}m.set(t,z)}return[...m.values()].sort((a,b)=>a.bis<b.bis?1:a.bis>b.bis?-1:a.t<b.t?-1:1)}
/* Tag umbenennen (nach leer: entfernen); Paare zum Schreiben */
const tagAendern=(bs,von,nach)=>bs.filter(x=>x.tags?.includes(von)).map(x=>[x,{...x,tags:tags(x.tags.flatMap(t=>t===von?nach?[nach]:[]:[t]))}]);
/* Zuordnungsdatei: {Kennung: [bisher, neu]}. Ändert nur Buchungen, die noch in der erwarteten Kategorie stehen */
const ZUORD="haushaltsbuch-zuordnung";
function liesZuordnung(text){let j;try{j=JSON.parse(text)}catch{return null}if(j?.format!==ZUORD)return null;
 const l=j.z&&typeof j.z==="object"&&!Array.isArray(j.z)?Object.entries(j.z):[];if(!l.length||!l.every(([,p])=>Array.isArray(p)&&p.length===2&&p.every(u=>typeof u==="string")))throw new Fehler("Die Zuordnungsdatei ist beschädigt.");return new Map(l)}
const ordneZu=(B,bs,z)=>bs.filter(x=>{const p=z.get(x.id);return p&&p[0]===x.u&&p[1]!==x.u&&B.U.get(p[1])?.art===unter(B,x.u).art}).map(x=>[x,{...x,u:z.get(x.id)[1]}]);

/* halbe Werte zur geraden Zahl, wie in Python */
const teil=(g,q)=>{const p=g*q,r=Math.floor(p/100),z=p-r*100;return r+(z>50||(z===50&&r%2!==0)?1:0)};
const mein=x=>x.q===100?x.g:teil(x.g,x.q);
/* Eingabe wie 12,50 oder -1.234,5 oder 12.50; null, wenn ungültig */
function betrag(t){
 const s=String(t).replace(/[\s\u00a0€]/g,"").replace(/^[−–]/,"-");
 let m=s.match(/^(-?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/)||s.match(/^(-?)(\d+)\.(\d{1,2})$/);if(!m)return null;
 const g=(+m[2].replace(/\./g,"")*100+ +((m[3]||"")+"00").slice(0,2))*10;return Number.isSafeInteger(g)&&g<=1e10?(m[1]&&g?-g:g):null;
}
const anteil=(einst,k,d)=>{let p=100;for(const a of[...(einst.anteile||[])].sort((a,b)=>a.ab<b.ab?-1:1))if(a.konto===k&&a.ab<=d)p=a.prozent;return p};
const neueId=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(b=>b.toString(16).padStart(2,"0")).join("");
const istTag=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const t=new Date(d+"T12:00:00Z");return!isNaN(t)&&t.toISOString().slice(0,10)===d};
const tag=(t=new Date())=>`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`;
const tageSeit=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
/* IBAN, Karten-, Kunden- und Vertragsnummern entfernen, wie sauber() in finanz/modell.py */
const sauber=t=>String(t).replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g," ").replace(/\b(?:\d{4}[ -]){3}\d{1,4}\b/g," ").replace(/\b\d{3}\.\d{3}\.\d{3}-\d\b/g," ").replace(/\b\d{7,}\b/g," ").replace(/\s+/g," ").trim();

/* immer alle Felder, damit beim Zusammenführen in der Datenbank nichts Altes stehen bleibt */
function buchung(x){
 const b={id:String(x.id||""),d:String(x.d||""),t:sauber(x.t||"").slice(0,200),u:String(x.u||""),g:x.g,q:x.q??100,k:String(x.k||""),n:sauber(x.n||"").slice(0,200),o:!!x.o,hand:!!x.hand,a:String(x.a||""),tags:tags(x.tags)};
 if(!/^[\w-]{4,40}$/.test(b.id))throw new Fehler("Buchung ohne gültige Kennung");
 if(!istTag(b.d))throw new Fehler(`Ungültiges Datum: ${b.d}`);
 if(!Number.isSafeInteger(b.g))throw new Fehler(`Ungültiger Betrag am ${b.d}`);
 if(!Number.isInteger(b.q)||b.q<0||b.q>100)throw new Fehler(`Ungültiger Anteil am ${b.d}`);
 if(!b.u)throw new Fehler(`Buchung ohne Kategorie am ${b.d}`);
 return b;
}
const gleich=(a,b)=>["d","t","u","g","q","k","n","o","hand"].every(f=>a[f]===b[f])&&(a.tags||[]).join("\n")===(b.tags||[]).join("\n");

/* p: "2026" oder "2026-11" */
const imZeitraum=(bs,p)=>bs.filter(x=>x.d.startsWith(p));
/* Gehalt ab dem 15. ist das Geld für den Folgemonat und zählt in allen Auswertungen dort. Das Buchungsdatum bleibt */
const folgemonat=(m,n=1)=>{const z=+m.slice(0,4)*12+ +m.slice(5,7)-1+n;return`${Math.floor(z/12)}-${String(z%12+1).padStart(2,"0")}`};
const monatVon=x=>x.u==="Gehalt"&&x.d.slice(8)>="15"?folgemonat(x.d.slice(0,7)):x.d.slice(0,7);
const imMonat=(bs,p)=>bs.filter(x=>monatVon(x).startsWith(p)),ersterMonat=(bs,heute)=>bs.reduce((a,x)=>x.d<a?x.d:a,heute).slice(0,7);
function monate(p,erster,heute){const a=p.length===7?[p]:Array.from({length:12},(_,i)=>`${p}-${String(i+1).padStart(2,"0")}`);return a.filter(m=>m>=erster&&m<=heute.slice(0,7))}
/* Geldeingang, von dem noch niemand gesagt hat, was er war: weder Einnahme noch Abzug von den Ausgaben */
const ungeklaert=x=>x.u==="Offen"&&x.g<0;
const neutral=(B,x)=>unter(B,x.u).art==="um";
function periode(B,bs,p,heute){
 const eing={n:0,s:0},ein={},spar={},kat={};let E=0,A=0,S=0;const erster=bs.length?bs.reduce((a,x)=>x.d<a?x.d:a,"9999").slice(0,7):heute.slice(0,7),mit=new Set();
 for(const x of imMonat(bs,p)){const c=unter(B,x.u),b=mein(x);
  if(ungeklaert(x)){eing.n++;eing.s-=b;continue}
  if(c.art==="um")continue;
  if(c.art==="ein"){E+=b;ein[x.u]=(ein[x.u]||0)+b;if(x.u==="Gehalt")mit.add(monatVon(x))}
  else if(c.art==="spar"){S+=b;spar[x.u]=(spar[x.u]||0)+b}
  else{A+=b;const k=kat[c.h]??={s:0,u:{}};k.s+=b;k.u[x.u]=(k.u[x.u]||0)+b}}
 const ms=monate(p,erster,heute),fehlt=ms.filter(m=>!mit.has(m)),ok=E>0&&fehlt.length<ms.length;
 /* Fehlt das Gehalt im laufenden Monat, gilt vorläufig das des Monats davor. Im ersten erfassten Monat das des Monats danach, denn die Zahlung davor liegt vor dem Beginn */
 let vor=null;if(p.length===7&&!mit.size&&(p===heute.slice(0,7)||p===erster)){const g=m=>sum(imMonat(bs,m).filter(x=>x.u==="Gehalt").map(mein));let m=folgemonat(p,-1),b=g(m);if(!b&&p===erster){m=folgemonat(p);b=g(m)}if(b>0&&E+b>0)vor={m,b,E:E+b,vsq:S/(E+b),gsq:(E+b-A)/(E+b)}}
 return{E,A,S,eing,vor,rest:E+eing.s-A-S,ein,spar,kat:Object.entries(kat).sort((a,b)=>b[1].s-a[1].s),fehlt,vsq:ok?S/E:null,gsq:ok?(E-A)/E:null};
}
/* Zusammenfassung für das iPhone-Widget: nur Monatssumme und Gruppen in ganzen Euro, nie einzelne Buchungen */
const GRUPPENMAX=14;
function kurzstand(B,bs,heute){
 const p=periode(B,bs,heute.slice(0,7),heute),eu=v=>Math.round(v/1000)||0,l=p.kat.filter(([,x])=>eu(x.s)>0),g=(l.length>GRUPPENMAX?l.slice(0,GRUPPENMAX-1):l).map(([h,x])=>{const k=B.K.get(h);return{name:k.name.length>20?k.name.slice(0,19).trim()+"…":k.name,farbe:k.f,betrag:eu(x.s)}});
 if(l.length>GRUPPENMAX)g.push({name:"Übrige",farbe:"unk",betrag:eu(sum(l.slice(GRUPPENMAX-1).map(([,x])=>x.s)))});
 return{stand:heute,summe:eu(p.A),gruppen:g};
}
/* Geldfluss: links Zuflüsse (li), rechts Fixkosten samt Sparen (fix), variable Ausgaben (vari) und was übrig ist (rest). Beide Seiten sind gleich groß.
   Jeder Zweig {n: Name, v: Betrag, f: Farbe, l: Buchungen dahinter}. p: Periode, z: ihr Zeitraum */
function fluss(B,bs,F,p,z){const li=[],fix=[],vari=[],g=new Map(),dazu=(k,x)=>g.has(k)?g.get(k).push(x):g.set(k,[x]),s=l=>sum(l.map(mein)),zweig=(n,v,f,l)=>({n,v,f,l});
 for(const x of imMonat(bs,z)){const c=unter(B,x.u);if(c.art==="um")continue;dazu(ungeklaert(x)?"?":c.art==="aus"?(F.ids.has(x.id)?"f:":"v:")+c.h:c.art+":"+x.u,x)}
 const sp=[];for(const[k,l]of g){const v=s(l),a=k.slice(k.indexOf(":")+1);
  if(k==="?")li.push(zweig("Ungeklärt",-v,"unk",l));
  else if(k.startsWith("ein:"))(v>=0?li:vari).push(zweig(unter(B,a).name,Math.abs(v),"ein",l));
  else if(k.startsWith("spar:"))v>=0?sp.push(...l):li.push(zweig(unter(B,a).name,-v,"spar",l));
  else{const G=B.K.get(a);(v<0?li:k[0]==="f"?fix:vari).push(zweig(G.name,Math.abs(v),G.f,l))}}
 if(sp.length)fix.push(zweig(B.K.get("Sparen").name,s(sp),"spar",sp));
 if(p.vor)li.push(zweig("Vorläufig",p.vor.b,"ein",[]));const rest=p.rest+(p.vor?.b||0);if(rest<0)li.push(zweig("Rücklage",-rest,"rest",[]));
 const o=l=>l.filter(x=>x.v>0).sort((a,b)=>b.v-a.v);return{li:o(li),fix:o(fix),vari:o(vari),rest:Math.max(0,rest)}}
/* Sicherung */
const packe=(bs,einst,jetzt)=>JSON.stringify({format:FORMAT,version:VERSION,erstellt:jetzt,einst:{...EINST0,...einst},buchungen:[...bs].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.id<b.id?-1:1)});
function lies(text){
 let j;try{j=JSON.parse(text)}catch{throw new Fehler("Das ist keine Sicherungsdatei dieser App.")}
 if(j?.format!==FORMAT||!Array.isArray(j.buchungen))throw new Fehler("Das ist keine Sicherungsdatei dieser App.");
 if(j.version!==VERSION)throw new Fehler("Diese Datei stammt aus einer anderen Version der App.");
 const e={...kopie(EINST0),stufe:1,...(j.einst||{})},ob=x=>x&&typeof x==="object"&&!Array.isArray(x),txt=l=>Array.isArray(l)&&l.every(x=>typeof x==="string");
 if(![e.gruppen,e.aus,e.schnell,e.konten].every(txt)||![e.ort,e.folge,e.aussehen,e.namen,e.auszug].every(ob)||!Object.values(e.auszug).every(x=>typeof x==="string")||!Object.values(e.folge).every(txt)||!Object.values(e.namen).every(x=>typeof x==="string")||!fixOk(e.fix)||!standOk(e.kontostand)||!auszuegeOk(e.auszuege)||!draussenOk(e)||!ratenOk(e.raten)||!aufteilungOk(e.aufteilung)||!toepfeOk(e.toepfe)||!Array.isArray(e.berichte)||!e.berichte.every(b=>typeof b?.k==="string"&&istTag(b.von)&&istTag(b.bis))||!Array.isArray(e.anteile)||!Array.isArray(e.neu)||!e.neu.every(n=>typeof n?.u==="string"&&(GRUND.some(g=>g[0]===n.h)||GRUPPE_ALT[n.h]||e.gruppen.includes(n.h))))throw new Fehler("Die Einstellungen in der Datei sind beschädigt.");
 const H=hebe(e,j.buchungen.map(buchung)),B=baum(H.einst),bs=H.buchungen,ids=new Set(bs.map(x=>x.id));
 if(ids.size!==bs.length)throw new Fehler("Die Datei enthält doppelte Kennungen.");
 const x=bs.find(x=>!B.U.has(x.u));if(x)throw new Fehler(`Unbekannte Kategorie in der Datei: ${x.u}`);
 return{einst:H.einst,buchungen:bs,erstellt:String(j.erstellt||"")};
}
/* Änderungen als Paare [alt|null, neu|null] */
function vergleiche(ist,datei){const a=new Map(ist.map(x=>[x.id,x])),neu=[],anders=[],gl=[];for(const x of datei){const y=a.get(x.id);if(!y)neu.push([null,x]);else{gleich(x,y)?gl.push(x):anders.push([y,x]);a.delete(x.id)}}return{neu,anders,gleich:gl.length,nurApp:[...a.values()].map(y=>[y,null])}}
/* Paare -> je Monat {id: Buchung|null}; das Schreiben kommt vor dem Löschen im alten Monat */
function flicken(paare){const s={},l={};for(const[a,n]of paare){if(n)(s[n.d.slice(0,7)]??={})[n.id]=n;if(a&&(!n||n.d.slice(0,7)!==a.d.slice(0,7)))(l[a.d.slice(0,7)]??={})[a.id]=null}return[...Object.entries(s),...Object.entries(l)].map(([m,b])=>({m,b}))}
/* Kategorien der App bleiben; aus der Datei kommt nur, was fehlt. Eine noch unveränderte App übernimmt alles. */
function vereinige(ist,neu){const e=ganz(ist),leer=!e.neu.length&&!e.gruppen.length&&!Object.keys(e.ort).length&&!Object.keys(e.folge).length&&!Object.keys(e.namen).length&&!Object.keys(e.aussehen).length;
 if(leer)for(const f of["ort","folge","aussehen","schnell","namen","aus"])e[f]=kopie(neu[f]);
 for(const n of neu.neu)if(!e.neu.some(x=>x.u===n.u)){e.neu.push(n);if(neu.namen[n.u])e.namen[n.u]=neu.namen[n.u]}
 for(const h of neu.gruppen)if(!e.gruppen.includes(h)&&(leer||e.neu.some(n=>n.h===h))){e.gruppen.push(h);if(neu.aussehen[h])e.aussehen[h]=neu.aussehen[h];if(neu.namen[h])e.namen[h]=neu.namen[h]}
 for(const k of neu.konten)if(!e.konten.includes(k))e.konten.push(k);if(!e.anteile.length)e.anteile=neu.anteile;if(!e.fix.length)e.fix=neu.fix||[];if(!e.kontostand)e.kontostand=neu.kontostand||null;if(!e.auszuege.length)e.auszuege=neu.auszuege||[];if(!e.raten.length)e.raten=neu.raten||[];if(!e.aufteilung.length)e.aufteilung=neu.aufteilung||[];if(neu.toepfe)for(const k of TOEPFE)if(!e.toepfe[k])e.toepfe[k]=kopie(neu.toepfe[k]||null);if(!e.berichte.length)e.berichte=neu.berichte||[];if(!e.regeln.length)e.regeln=neu.regeln||[];if(!e.draussen.length)e.draussen=neu.draussen||[];e.auszug={...neu.auszug,...e.auszug};return e}
return{GRUND,HAENDLER,VERMUTUNG,ONLINE,worte,haendler,gleicherHaendler,vomHaendler,uebertrage,mitKat,lernbar,gelernt,sortiereEin,berichtige,feste,festbar,fixkosten,frei,bewegungen,standAm,setzeStand,abweichung,kontoName,merkeAuszug,kontomonat,sparplan,sparziel,aufteilungFuer,TOEPFE,topfstand,grundzulage,eingezahlt,zahlungen,liesToepfe,SPARZIELE,legeFest,online,ungeklaert,neutral,merkbar,regelFuer,merkeRegel,zuPruefen,gleichDraussen,entscheide,buendel,norm,passt,hebe,tags,tagliste,tagAendern,liesZuordnung,ordneZu,EINST0,FARBEN,SYMBOLE,SCHNELLMAX,legeAn,legeGruppe,benenne,verschiebe,sortiere,fuehreZusammen,loesche,Fehler,sum,kopie,baum,unter,teil,mein,betrag,anteil,neueId,istTag,tag,tageSeit,sauber,buchung,gleich,imZeitraum,monatVon,imMonat,periode,kurzstand,fluss,packe,lies,vergleiche,flicken,vereinige};
})();
if(typeof module!=="undefined")module.exports=KERN;
