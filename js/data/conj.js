/* ===== Ateliê de conjugação: mais verbos, regras, trilha e frases de contexto ===== */
// Gera as formas de verbos regulares (-er, -ir tipo finir, -re tipo attendre) nos 6 tempos do site.
function regularVerb(inf, pt, etre){
  const g = inf.endsWith("er") ? "er" : inf.endsWith("ir") ? "ir" : "re";
  const r = inf.slice(0,-2);
  // radical do "nous": manger → mange-, commencer → commenç-
  const soft = g==="er" && /g$/.test(r) ? r+"e" : g==="er" && /c$/.test(r) ? r.slice(0,-1)+"ç" : r;
  let pres, nous, ils;
  if(g==="er"){ pres = [r+"e",r+"es",r+"e",soft+"ons",r+"ez",r+"ent"]; nous = soft; ils = r; }
  else if(g==="ir"){ pres = [r+"is",r+"is",r+"it",r+"issons",r+"issez",r+"issent"]; nous = r+"iss"; ils = r+"iss"; }
  else { pres = [r+"s",r+"s",r,r+"ons",r+"ez",r+"ent"]; nous = r; ils = r; }
  // imparfait: radical do nous; antes de -ions/-iez volta a forma sem cedilha/e (mangions, commencions)
  const imp = ["ais","ais","ait","ions","iez","aient"].map((e,k)=> ((k===3||k===4) && g==="er" ? r : nous)+e);
  const fut = g==="re" ? inf.slice(0,-1) : inf;
  const pp = g==="er" ? r+"é" : g==="ir" ? r+"i" : r+"u";
  const pc = etre ? ["suis","es","est","sommes","êtes","sont"].map((a,k)=>a+" "+pp+["(e)","(e)","(e)","(e)s","(e)(s)","(e)s"][k])
                  : ["ai","as","a","avons","avez","ont"].map(a=>a+" "+pp);
  return {pt, g, aux:etre?"être":"avoir", present:pres.join(","), pc:pc.join(","), imparfait:imp.join(","),
    futur:["ai","as","a","ons","ez","ont"].map(e=>fut+e).join(","), conditionnel:["ais","ais","ait","ions","iez","aient"].map(e=>fut+e).join(","),
    subjonctif:["e","es","e","ions","iez","ent"].map(e=>ils+e).join(",")};
}
[
 ["aimer","amar/gostar"],["habiter","morar"],["travailler","trabalhar"],["manger","comer"],["commencer","começar"],
 ["regarder","olhar/assistir"],["écouter","escutar"],["jouer","jogar/brincar"],["donner","dar"],["chercher","procurar"],
 ["arriver","chegar",1],["rester","ficar",1],["entrer","entrar",1],["tomber","cair",1],
 ["choisir","escolher"],["réussir","conseguir/passar"],["attendre","esperar"],["vendre","vender"],["répondre","responder"],["entendre","ouvir"],["perdre","perder"],
].forEach(([v,pt,e])=>{ if(!DATA.verbs[v]) DATA.verbs[v] = regularVerb(v,pt,!!e); });
Object.assign(DATA.verbs, {
 "sortir":{pt:"sair",present:"sors,sors,sort,sortons,sortez,sortent",pc:"suis sorti(e),es sorti(e),est sorti(e),sommes sorti(e)s,êtes sorti(e)(s),sont sorti(e)s",imparfait:"sortais,sortais,sortait,sortions,sortiez,sortaient",futur:"sortirai,sortiras,sortira,sortirons,sortirez,sortiront",conditionnel:"sortirais,sortirais,sortirait,sortirions,sortiriez,sortiraient",subjonctif:"sorte,sortes,sorte,sortions,sortiez,sortent"},
 "écrire":{pt:"escrever",present:"écris,écris,écrit,écrivons,écrivez,écrivent",pc:"ai écrit,as écrit,a écrit,avons écrit,avez écrit,ont écrit",imparfait:"écrivais,écrivais,écrivait,écrivions,écriviez,écrivaient",futur:"écrirai,écriras,écrira,écrirons,écrirez,écriront",conditionnel:"écrirais,écrirais,écrirait,écririons,écririez,écriraient",subjonctif:"écrive,écrives,écrive,écrivions,écriviez,écrivent"},
 "lire":{pt:"ler",present:"lis,lis,lit,lisons,lisez,lisent",pc:"ai lu,as lu,a lu,avons lu,avez lu,ont lu",imparfait:"lisais,lisais,lisait,lisions,lisiez,lisaient",futur:"lirai,liras,lira,lirons,lirez,liront",conditionnel:"lirais,lirais,lirait,lirions,liriez,liraient",subjonctif:"lise,lises,lise,lisions,lisiez,lisent"},
 "boire":{pt:"beber",present:"bois,bois,boit,buvons,buvez,boivent",pc:"ai bu,as bu,a bu,avons bu,avez bu,ont bu",imparfait:"buvais,buvais,buvait,buvions,buviez,buvaient",futur:"boirai,boiras,boira,boirons,boirez,boiront",conditionnel:"boirais,boirais,boirait,boirions,boiriez,boiraient",subjonctif:"boive,boives,boive,buvions,buviez,boivent"},
});
// grupo e auxiliar de cada verbo
const CJ_ETRE = new Set(["aller","venir","partir","sortir","arriver","rester","entrer","tomber","se lever"]);
for(const [v,d] of Object.entries(DATA.verbs)){
  if(!d.g) d.g = ["parler"].includes(v) ? "er" : v==="finir" ? "ir" : "irr";
  if(!d.aux) d.aux = CJ_ETRE.has(v) ? "être" : "avoir";
}

/* Regras de cada tempo, com comparações com o português */
DATA.cjTips = {
 present:{ico:"⏺️",rule:"Presente. Verbos em -er: tire o -er e some <b>-e, -es, -e, -ons, -ez, -ent</b>. Em -ir (finir): <b>-is, -is, -it, -issons, -issez, -issent</b>. Em -re (attendre): <b>-s, -s, —, -ons, -ez, -ent</b>.",
  memo:"👢 <b>Regra da bota</b>: nos verbos em -er, je, tu, il e ils <i>soam igual</i> (« parl »). O -e, -es e o -ent final são mudos! Só nous (-ons) e vous (-ez) mudam o som. Ou seja: na fala, você só precisa acertar 3 sons."},
 pc:{ico:"⏮️",rule:"Passé composé = <b>avoir ou être no presente + particípio</b>. Particípio: -er → <b>é</b> (parlé), -ir → <b>i</b> (fini), -re → <b>u</b> (attendu).",
  memo:"🏠 <b>A casa do être</b>: verbos de movimento ou mudança de estado (aller/venir, arriver/partir, entrer/sortir, monter/descendre, naître/mourir, tomber, rester, retourner) e todos os pronominais (se lever) usam <b>être</b> — e o particípio concorda: elle est allé<b>e</b>, nous sommes allé<b>s</b>. É como o português « ela está cansad<b>a</b> »."},
 imparfait:{ico:"🎞️",rule:"Imparfait = radical do <b>nous</b> no presente (nous <b>parl</b>ons, nous <b>finiss</b>ons) + <b>-ais, -ais, -ait, -ions, -iez, -aient</b>.",
  memo:"🇧🇷 É o nosso <b>« -ava / -ia »</b>: je parlais = eu falava; quand j'étais petit = quando eu era pequeno. Use para hábitos, descrições e cenário no passado. Única exceção: être → <b>ét</b>ais."},
 futur:{ico:"🚀",rule:"Futur simple = <b>infinitivo + -ai, -as, -a, -ons, -ez, -ont</b> (as terminações são o presente de avoir!). Verbos em -re perdem o e: attendr<b>ai</b>.",
  memo:"🇧🇷 <b>Igualzinho ao português</b>: falar + <b>ei</b> = falarei → parler + <b>ai</b> = parlerai. Os irregulares só mudam o radical, sempre terminando em -r: <b>ser</b>ai, <b>aur</b>ai, <b>ir</b>ai, <b>fer</b>ai, <b>pourr</b>ai, <b>voudr</b>ai, <b>devr</b>ai, <b>saur</b>ai, <b>viendr</b>ai, <b>verr</b>ai."},
 conditionnel:{ico:"💭",rule:"Conditionnel = <b>radical do futuro + terminações do imparfait</b> (-ais, -ais, -ait, -ions, -iez, -aient).",
  memo:"🇧🇷 É o nosso <b>« -ria »</b>: je parlerais = eu falaria; je voudrais = eu gostaria. Se você sabe o futuro e o imparfait, já sabe o condicional: fut<b>ur</b> + imparf<b>ait</b>."},
 subjonctif:{ico:"🌀",rule:"Subjonctif = radical do <b>ils</b> no presente (ils <b>parl</b>ent, ils <b>finiss</b>ent) + <b>-e, -es, -e, -ions, -iez, -ent</b>.",
  memo:"🇧🇷 Como o nosso <b>« que eu fale »</b>: vem depois de <i>il faut que, je veux que, bien que, pour que, avant que</i>. Decore os 7 irregulares: <b>sois, aie, aille, fasse, puisse, veuille, sache</b>."},
};

/* Trilha: lições curtas em ordem de utilidade */
DATA.cjUnits = [
 {name:"être & avoir", tk:"present", verbs:["être","avoir"], why:"Os dois verbos mais usados da língua e a base do passé composé."},
 {name:"Verbos em -er", tk:"present", verbs:["parler","aimer","habiter","travailler","manger","commencer"], why:"90% dos verbos franceses são -er e seguem esta regra."},
 {name:"aller & faire", tk:"present", verbs:["aller","faire"], why:"Aller + infinitivo já dá o futuro próximo: je vais manger."},
 {name:"Verbos em -ir e -re", tk:"present", verbs:["finir","choisir","attendre","vendre","répondre"], why:"Os outros dois grupos regulares."},
 {name:"pouvoir, vouloir, devoir", tk:"present", verbs:["pouvoir","vouloir","devoir"], why:"Os modais: com eles + infinitivo você diz quase tudo."},
 {name:"venir, prendre, voir, savoir", tk:"present", verbs:["venir","prendre","voir","savoir","dire","mettre"], why:"Irregulares do dia a dia."},
 {name:"Passé composé com avoir", tk:"pc", verbs:["parler","manger","finir","attendre","faire","avoir","être","prendre","voir"], why:"O passado das ações: o tempo mais cobrado em A2/B1."},
 {name:"Passé composé com être", tk:"pc", verbs:["aller","venir","partir","arriver","rester","sortir","tomber","se lever"], why:"A casa do être: movimento + pronominais."},
 {name:"Imparfait", tk:"imparfait", verbs:["être","avoir","faire","aller","parler","finir","prendre"], why:"Descrever e contar como as coisas eram."},
 {name:"Futur simple", tk:"futur", verbs:["parler","finir","attendre","être","avoir","aller","faire","venir","pouvoir","voir"], why:"Planos e promessas. Igual ao futuro do português."},
 {name:"Conditionnel", tk:"conditionnel", verbs:["vouloir","pouvoir","aimer","être","avoir","devoir","faire"], why:"Pedir com educação e fazer hipóteses (essencial no oral)."},
 {name:"Subjonctif", tk:"subjonctif", verbs:["être","avoir","aller","faire","pouvoir","parler","finir","vouloir","savoir"], why:"Obrigatório em B1+: il faut que, bien que…"},
];

/* Frases de contexto: o marcador de tempo diz qual tempo usar */
DATA.cjMarkers = {
 present:["Tous les jours,","En ce moment,","D'habitude,","Aujourd'hui,"],
 pc:["Hier,","La semaine dernière,","Ce matin,","L'année dernière,"],
 imparfait:["Quand j'étais petit,","Autrefois,","Avant,","À cette époque-là,"],
 futur:["Demain,","L'année prochaine,","Dans dix ans,","Bientôt,"],
 conditionnel:["Si c'était possible,","Avec plus de temps,","Dans un monde idéal,"],
 subjonctif:["Il faut que","Il est important que","Bien que"],
};
DATA.cjObj = {"être":"à la maison","avoir":"faim","aller":"au cinéma","faire":"du sport","parler":"avec des amis","finir":"le travail","pouvoir":"venir","vouloir":"partir","devoir":"travailler","savoir":"la réponse","venir":"à la fête","prendre":"le bus","voir":"un film","mettre":"un manteau","dire":"la vérité","partir":"en vacances","connaître":"Paris","se lever":"tôt","aimer":"le chocolat","manger":"une pizza","habiter":"à Lyon","travailler":"beaucoup","commencer":"le cours","regarder":"la télé","écouter":"de la musique","jouer":"au foot","donner":"un cadeau","chercher":"les clés","arriver":"à l'heure","rester":"à la maison","entrer":"dans la salle","tomber":"dans la rue","choisir":"un livre","réussir":"l'examen","attendre":"le train","vendre":"la voiture","répondre":"au message","entendre":"un bruit","perdre":"les clés","sortir":"avec des amis","écrire":"une lettre","lire":"le journal","boire":"un café"};
