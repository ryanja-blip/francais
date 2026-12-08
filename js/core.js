/* ===== Núcleo: estado, XP, streak, conquistas, voz, som, utilidades ===== */
const LEVELS = ["A1","A2","B1","B2","C1","C2"];
const KEY = "francais.v1";
const today = () => { const d = new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const dayDiff = (a,b) => Math.round((new Date(b+"T12:00") - new Date(a+"T12:00"))/864e5);

const DEFAULT_STATE = () => ({
  xp:0, level:"A2", goal:50, sound:true, rate:0.9,
  streak:{count:0,best:0,last:null},
  days:{},            // "2026-12-07": xp do dia
  skills:{},          // skill: {ok, total}
  srs:{},             // "A1|bonjour": {box, due}
  ach:{},             // id: date
  types:{},           // tipos de exercício praticados
  bestCombo:0, sessions:0, perfect:0, dictPerfect:0,
  writings:[],        // {date, title, exam, words, text}
  drafts:{},
  exams:[],           // {date, level, score}
  dailyBonus:null,
  rev:{},             // caderno de erros (revisão espaçada)
  freezes:0, freezeEarned:0,
  quests:null,        // {date, ids, done:[], chest}
  qc:{date:null,c:{}},// contadores do dia para missões
  onboarded:false, target:null, examDate:null, voice:null, orals:[],
  lvlStats:{}, pairsBest:{},
  cj:{}, cjTk:"trilha", cjAuto:true, // ateliê de conjugação
});
let S;
function load(){ try{ S = Object.assign(DEFAULT_STATE(), JSON.parse(localStorage.getItem(KEY)||"{}")); }catch(e){ S = DEFAULT_STATE(); } if(S.xp>0 && !S.onboarded) S.onboarded = true; }
function save(){ localStorage.setItem(KEY, JSON.stringify(S)); }
load();

/* --- Níveis do jogador --- */
const TITLES = ["Touriste","Curieux","Apprenti","Baguette junior","Flâneur","Bavard","Parisien d'adoption","Lettré","Orateur","Philosophe","Académicien","Immortel"];
const playerLevel = xp => Math.floor(Math.sqrt(xp/60))+1;
const xpForLevel = l => 60*(l-1)*(l-1);
const title = l => TITLES[Math.min(TITLES.length-1, Math.floor((l-1)/2))];

/* --- Streak --- */
function touchStreak(){
  const t = today(), st = S.streak;
  if(st.last === t) return;
  const gap = st.last ? dayDiff(st.last,t) : 99;
  if(gap === 1) st.count++;
  else if(gap >= 2 && gap-1 <= S.freezes && st.count>0){ S.freezes -= gap-1; st.count++; toast(`🧊 Sua proteção salvou a sequência (${gap-1} dia(s) perdido(s))!`); }
  else st.count = 1;
  st.last = t; st.best = Math.max(st.best, st.count);
  // a cada 7 dias de sequência ganha uma proteção (máx. 2)
  if(st.count % 7 === 0 && S.freezeEarned !== t && S.freezes < 2){ S.freezes++; S.freezeEarned = t; toast("🧊 Você ganhou uma proteção de sequência!"); }
  if([3,7,14,21,30,50,100,150,200,365].includes(st.count)){ toast(`🔥 Marco: <b>${st.count} dias</b> seguidos! Incroyable !`); confetti(); }
}
function streakAlive(){
  if(!S.streak.last) return 0;
  const g = dayDiff(S.streak.last, today());
  return g <= 1 || g-1 <= S.freezes ? S.streak.count : 0;
}

/* --- XP --- */
function addXP(n, evt){
  n = Math.round(n);
  if(n<=0) return;
  const before = playerLevel(S.xp);
  const t = today();
  const wasBelowGoal = (S.days[t]||0) < S.goal;
  S.xp += n; S.days[t] = (S.days[t]||0) + n;
  touchStreak();
  if(evt) xpFloat("+"+n+" XP", evt);
  const after = playerLevel(S.xp);
  if(after > before){ toast(`⭐ Nível ${after}! Você agora é « ${title(after)} »`); confetti(); sfx("level"); }
  if(typeof questBump==="function") questBump("xp", n);
  if(wasBelowGoal && S.days[t] >= S.goal){ toast("🎯 Meta diária atingida! Bravo !"); confetti(); }
  checkAch(); save(); renderTop();
}
function recordSkill(skill, ok){
  const s = S.skills[skill] || (S.skills[skill] = {ok:0,total:0});
  s.total++; if(ok) s.ok++;
}

/* --- Conquistas --- */
const ACH = [
 ["first","👣","Premier pas","Primeira resposta certa",()=>S.xp>0],
 ["combo10","⚡","En feu","Combo de 10",()=>S.bestCombo>=10],
 ["combo25","🌋","Inarrêtable","Combo de 25",()=>S.bestCombo>=25],
 ["streak3","🔥","Trois jours","Sequência de 3 dias",()=>S.streak.best>=3],
 ["streak7","🗓️","Une semaine","Sequência de 7 dias",()=>S.streak.best>=7],
 ["streak30","🏆","Un mois !","Sequência de 30 dias",()=>S.streak.best>=30],
 ["xp1000","💎","Mille XP","1 000 XP acumulados",()=>S.xp>=1000],
 ["xp5000","👑","Cinq mille","5 000 XP acumulados",()=>S.xp>=5000],
 ["perfect","💯","Sans faute","Sessão sem erros",()=>S.perfect>=1],
 ["perfect10","🎖️","Perfectionniste","10 sessões sem erros",()=>S.perfect>=10],
 ["writer","✍️","Plume","Primeira produção escrita",()=>S.writings.length>=1],
 ["writer10","📚","Écrivain","10 produções escritas",()=>S.writings.length>=10],
 ["words50","🧠","Mémoire d'éléphant","50 palavras memorizadas (caixa 3+)",()=>Object.values(S.srs).filter(x=>x.box>=3).length>=50],
 ["poly","🎭","Touche-à-tout","Praticou os 8 tipos de exercício",()=>Object.keys(S.types).length>=8],
 ["dict10","🎧","Oreille fine","10 ditados perfeitos",()=>S.dictPerfect>=10],
 ["examB2","🎓","Niveau B2","Simulado estimou B2 ou mais",()=>S.exams.some(e=>LEVELS.indexOf(e.level)>=3)],
 ["examC1","🏛️","Niveau C1","Simulado estimou C1 ou mais",()=>S.exams.some(e=>LEVELS.indexOf(e.level)>=4)],
 ["orator","🎤","Orateur","Primeira produção oral gravada",()=>(S.orals||[]).length>=1],
 ["orator10","📣","Tribun","10 produções orais",()=>(S.orals||[]).length>=10],
 ["night","🦉","Oiseau de nuit","Praticou depois das 23h",()=>new Date().getHours()>=23 && (S.days[today()]||0)>0],
];
function checkAch(){
  for(const [id,e,name] of ACH){
    if(!S.ach[id] && ACH.find(a=>a[0]===id)[4]()){
      S.ach[id] = today();
      toast(`${e} Conquista: <b>${name}</b>`); sfx("level");
    }
  }
}

/* --- Voz (Web Speech API) --- */
let frVoice = null, frVoice2 = null;
function frVoices(){ return "speechSynthesis" in window ? speechSynthesis.getVoices().filter(v=>v.lang && v.lang.toLowerCase().startsWith("fr")) : []; }
function voiceScore(v){
  let s = 0;
  if(/natural|neural|online/i.test(v.name)) s += 5;      // vozes neurais (Edge, Windows)
  if(/premium|enhanced|siri/i.test(v.name)) s += 4;     // vozes de alta qualidade (Apple)
  if(/google/i.test(v.name)) s += 3;                    // Chrome
  if(/fr-FR/i.test(v.lang)) s += 1;
  return s;
}
function pickVoice(){
  const vs = frVoices().sort((a,b)=>voiceScore(b)-voiceScore(a));
  frVoice = (S.voice && vs.find(v=>v.name===S.voice)) || vs[0] || null;
  frVoice2 = vs.find(v=>v!==frVoice && voiceScore(v)>=voiceScore(frVoice||{name:"",lang:""})-3) || vs.find(v=>v!==frVoice) || null;
}
if("speechSynthesis" in window){ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
let nativeAudioEl = null;
const MOBILE = window.matchMedia && matchMedia("(pointer: coarse)").matches;
/* Navegadores de celular só liberam o som depois de um toque do usuário.
   No primeiro toque, "desbloqueamos" a voz e o áudio. */
let audioUnlocked = false;
function silentWavUrl(){
  // 0,1 s de silêncio em WAV: tocar isso no primeiro toque coloca o iPhone em modo "reprodução de mídia",
  // assim a voz sai mesmo com a chave de silencioso ligada
  const n = 800, buf = new ArrayBuffer(44+n*2), v = new DataView(buf), w = (o,str)=>{ for(let i=0;i<str.length;i++) v.setUint8(o+i,str.charCodeAt(i)); };
  w(0,"RIFF"); v.setUint32(4,36+n*2,true); w(8,"WAVE"); w(12,"fmt "); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
  v.setUint32(24,8000,true); v.setUint32(28,16000,true); v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,"data"); v.setUint32(40,n*2,true);
  return URL.createObjectURL(new Blob([buf],{type:"audio/wav"}));
}
function unlockAudio(){
  if(audioUnlocked) return; audioUnlocked = true;
  try{ if(navigator.audioSession) navigator.audioSession.type = "playback"; }catch(e){}
  try{ const a = new Audio(silentWavUrl()); a.setAttribute("playsinline",""); const pr = a.play(); if(pr && pr.catch) pr.catch(()=>{}); }catch(e){}
  try{ if("speechSynthesis" in window){ const u = new SpeechSynthesisUtterance(" "); u.volume = 0; u.lang = "fr-FR"; speechSynthesis.speak(u); } }catch(e){}
  try{ actx = actx || new (window.AudioContext||window.webkitAudioContext)(); actx.resume && actx.resume(); }catch(e){}
  pickVoice();
}
["pointerdown","touchend","keydown","click"].forEach(ev=>document.addEventListener(ev, unlockAudio, {capture:true, passive:true}));
let speakHintShown = false;
function speak(text, rate){
  if(!text) return;
  if(!("speechSynthesis" in window)){ toast("Seu navegador não tem síntese de voz. Tente o Chrome (Android) ou o Safari (iPhone)."); return; }
  if(nativeAudioEl){ nativeAudioEl.pause(); }
  if(!frVoice) pickVoice();
  const busy = speechSynthesis.speaking || speechSynthesis.pending;
  if(busy) speechSynthesis.cancel();
  const utts = [];
  // diálogos (linhas com « — »): alterna duas vozes para distinguir as pessoas
  const lines = text.split("\n").filter(l=>l.trim());
  const isDialog = lines.filter(l=>/^—\s/.test(l)).length >= 2;
  let turn = -1;
  lines.forEach(line=>{
    if(/^—\s/.test(line)) turn++;
    const second = isDialog && turn % 2 === 1;
    const clean = line.replace(/^—\s*/,"");
    const parts = clean.match(/[^.!?…]+[.!?…]*\s*/g) || [clean];
    parts.forEach(p=>{
      if(!p.trim()) return;
      const u = new SpeechSynthesisUtterance(p.trim());
      u.lang = "fr-FR"; u.rate = rate || S.rate; u.volume = 1;
      const v = second ? (frVoice2 || frVoice) : frVoice;
      if(v) u.voice = v;
      if(second && !frVoice2) u.pitch = 0.75;
      utts.push(u);
    });
  });
  if(!utts.length) return;
  let started = false;
  utts[0].onstart = ()=>{ started = true; };
  utts.forEach(u=>{ u.onerror = e=>{ if(e.error==="interrupted"||e.error==="canceled") return; audioHelp(e.error); }; });
  const go = ()=>{ try{ speechSynthesis.resume(); }catch(e){} utts.forEach(u=>speechSynthesis.speak(u)); };
  // no Android, falar logo depois de cancelar às vezes não sai som: espera um instante
  busy ? setTimeout(go, 120) : go();
  setTimeout(()=>{ if(!started && !speechSynthesis.speaking) audioHelp("silent"); }, 2500);
}
function audioHelp(err){
  if(speakHintShown) return; speakHintShown = true; setTimeout(()=>speakHintShown=false, 20000);
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const msg = err==="not-allowed" ? "O navegador bloqueou o som: toque no botão 🔊 para ouvir." :
    ios ? "Sem som? Aumente o volume, desligue o modo silencioso e confira em Ajustes → Acessibilidade → Conteúdo Falado → Vozes se há uma voz francesa." :
    "Sem som? Aumente o volume de mídia e confira se o celular tem voz francesa: Configurações → Conversão de texto em voz → Google → instale « Français »."
  toast("🔈 "+msg+" <a href='#/perfil'>Diagnóstico de áudio</a>");
}
const stopSpeak = ()=>{ if("speechSynthesis" in window) speechSynthesis.cancel(); if(nativeAudioEl) nativeAudioEl.pause(); };

/* --- Gravações de falantes nativos (Lingua Libre / Wikimedia Commons, CC BY-SA) --- */
const AKEY = "francais.audio";
let ACACHE = {}; try{ ACACHE = JSON.parse(localStorage.getItem(AKEY)||"{}"); }catch(e){}
function nativeAudio(word){
  word = word.trim();
  if(word in ACACHE) return Promise.resolve(ACACHE[word]);
  if(!navigator.onLine) return Promise.resolve(null);
  const noArt = word.replace(/^(le |la |les |l'|un |une |des |se |s')/i,"");
  const cands = [...new Set([word, noArt])];
  const q = `intitle:"LL-Q150 (fra)" intitle:"${noArt.replace(/"/g,"")}"`;
  const url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=30&prop=imageinfo&iiprop=url|extmetadata&iiextmetadatafilter=Artist|LicenseShortName&gsrsearch="+encodeURIComponent(q);
  const ctl = new AbortController(); setTimeout(()=>ctl.abort(), 6000);
  return fetch(url,{signal:ctl.signal}).then(r=>r.json()).then(d=>{
    const pages = Object.values((d.query||{}).pages||{});
    const low = s => s.toLowerCase().replace(/’/g,"'");
    let hit = null;
    for(const c of cands){
      hit = pages.find(p=>{ const m = p.title.match(/^File:LL-Q150 \(fra\)-.+?-(.+)\.(wav|ogg|mp3|flac)$/i); return m && low(m[1])===low(c); });
      if(hit) break;
    }
    let res = null;
    if(hit && hit.imageinfo){
      const ii = hit.imageinfo[0], md = ii.extmetadata||{};
      const artist = ((md.Artist||{}).value||"").replace(/<[^>]+>/g,"").trim() || hit.title.split("-")[2];
      res = {url: ii.url, artist, lic: (md.LicenseShortName||{}).value || "CC BY-SA", page: ii.descriptionurl || ""};
    }
    ACACHE[word] = res; try{ localStorage.setItem(AKEY, JSON.stringify(ACACHE)); }catch(e){}
    return res;
  }).catch(()=>null);
}
// toca a palavra com voz nativa quando houver gravação; senão usa a voz do navegador.
// Tudo acontece dentro do toque (exigência dos celulares): a gravação nativa é buscada antes, em segundo plano.
function playNative(res, word, then){
  stopSpeak();
  nativeAudioEl = new Audio(res.url);
  nativeAudioEl.onended = ()=>{ if(then) speak(then); };
  const pr = nativeAudioEl.play();
  if(pr && pr.catch) pr.catch(()=>speak(word + (then?". "+then:"")));
}
function playWord(word, then){
  const attr = document.getElementById("natAttr");
  const res = ACACHE[word.trim()];
  if(res){
    playNative(res, word, then);
    if(attr) attr.innerHTML = `🎙️ Voz nativa: ${esc(res.artist)} · <a href="https://lingualibre.org" target="_blank" rel="noopener">Lingua Libre</a> (${esc(res.lic)})`;
  } else {
    speak(word + (then?". "+then:""));
    if(attr && res===null) attr.textContent = "🔈 Voz sintetizada (sem gravação nativa para esta palavra)";
    if(res===undefined) nativeAudio(word).then(r=>{ if(attr && attr.isConnected) attr.innerHTML = r ? "🎙️ Gravação nativa encontrada: toque 🔊 de novo para ouvir." : "🔈 Voz sintetizada (sem gravação nativa para esta palavra)"; });
  }
}

/* --- Som --- */
let actx;
function sfx(kind){
  if(!S.sound || !audioUnlocked) return;
  try{
    actx = actx || new (window.AudioContext||window.webkitAudioContext)();
    const seq = {ok:[[660,.08],[880,.12]], ko:[[220,.18]], level:[[523,.1],[659,.1],[784,.1],[1047,.2]], meh:[[440,.1],[523,.12]]}[kind];
    let t = actx.currentTime;
    for(const [f,d] of seq){
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = kind==="ko"?"sawtooth":"triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(.12,t); g.gain.exponentialRampToValueAtTime(.001,t+d);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t+d); t+=d*.9;
    }
  }catch(e){}
}

/* --- Utilidades --- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const shuffle = a => { a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const pick = (a,n) => shuffle(a).slice(0,n);
const norm = s => s.normalize("NFC").toLowerCase().replace(/[’‘`´]/g,"'").replace(/[.,!?;:«»"“”()…–—-]/g," ").replace(/\s+/g," ").trim();
const strip = s => s.normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/œ/g,"oe").replace(/æ/g,"ae");
const lvlUpTo = l => LEVELS.slice(0, LEVELS.indexOf(l)+1);
const levelsAround = l => { const i = LEVELS.indexOf(l); return LEVELS.slice(Math.max(0,i-1), i+1); };

function toast(html){
  const t = document.createElement("div"); t.className="toast"; t.innerHTML = html;
  const tc=$("#toasts"); while(tc.children.length>=4) tc.firstChild.remove(); tc.appendChild(t); setTimeout(()=>t.remove(), 3800);
}
function xpFloat(txt, evt){
  const el = document.createElement("div"); el.className="xpfloat"; el.textContent=txt;
  const r = evt && evt.target && evt.target.getBoundingClientRect ? evt.target.getBoundingClientRect() : {left:innerWidth/2, top:innerHeight/2, width:0};
  el.style.left = (r.left + r.width/2 - 30)+"px"; el.style.top = (r.top - 10)+"px";
  document.body.appendChild(el); setTimeout(()=>el.remove(), 1000);
}
const REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
function confetti(){
  if(REDUCED) return;
  const c = document.createElement("canvas"); c.width=innerWidth; c.height=innerHeight;
  Object.assign(c.style,{position:"fixed",inset:0,pointerEvents:"none",zIndex:70});
  document.body.appendChild(c); const x = c.getContext("2d");
  const cols = ["#00c6ff","#ffffff","#ff7eb6","#a3e635","#ffb703","#b39cff"];
  const P = Array.from({length:140},()=>({x:innerWidth/2,y:innerHeight/3,vx:(Math.random()-.5)*14,vy:Math.random()*-12-3,s:Math.random()*7+4,c:cols[Math.floor(Math.random()*cols.length)],r:Math.random()*6}));
  let f=0; (function loop(){
    x.clearRect(0,0,c.width,c.height);
    for(const p of P){ p.vy+=.35; p.x+=p.vx; p.y+=p.vy; p.r+=.1; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle=p.c; x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); x.restore(); }
    if(++f<120) requestAnimationFrame(loop); else c.remove();
  })();
}
// diferença palavra a palavra (LCS) para ditados
function wordDiff(expected, got){
  const a = expected.split(/\s+/), b = got.trim().split(/\s+/).filter(Boolean);
  const A = a.map(w=>norm(w)), B = b.map(w=>norm(w));
  const m=a.length,n=b.length, L=Array.from({length:m+1},()=>Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--) for(let j=n-1;j>=0;j--) L[i][j] = A[i]===B[j] ? L[i+1][j+1]+1 : Math.max(L[i+1][j],L[i][j+1]);
  let i=0,j=0,out=[];
  while(i<m&&j<n){
    if(A[i]===B[j]){ out.push(esc(a[i])); i++; j++; }
    else if(L[i+1][j]>=L[i][j+1]){ out.push(`<ins title="faltou / correto">${esc(a[i])}</ins>`); i++; }
    else { out.push(`<del title="você escreveu">${esc(b[j])}</del>`); j++; }
  }
  while(i<m) out.push(`<ins>${esc(a[i++])}</ins>`);
  while(j<n) out.push(`<del>${esc(b[j++])}</del>`);
  return out.join(" ");
}

/* --- Missões diárias (metas curtas + recompensa variável) --- */
const QUESTS = {
 answers30:["Responda 30 questões","answers",30],
 ok20:["Acerte 20 questões","ok",20],
 combo10:["Faça um combo de 10","combo",10],
 combo5:["Faça um combo de 5","combo",5],
 review8:["Revise 8 itens do caderno de erros","review",8],
 dictee:["Complete 1 ditado","sess_dictee",1],
 listen:["Complete 1 compreensão oral","sess_co",1],
 read:["Complete 1 compreensão escrita","sess_ce",1],
 shadow:["Faça 1 sessão de shadowing","sess_shadow",1],
 flash:["Revise 15 flashcards","flash",15],
 pairs:["Jogue 1 partida de Pares relâmpago","sess_pairs",1],
 xp100:["Ganhe 100 XP hoje","xp",100],
 acc90:["Termine uma sessão com 90%+","acc90",1],
 conj:["Complete 1 sessão de conjugação","sess_conj",1],
 write:["Escreva 1 texto","write",1],
 oral:["Faça 1 produção oral","oral",1],
};
function hashStr(s){ let h=0; for(const c of s) h=(h*31+c.charCodeAt(0))|0; return Math.abs(h); }
function ensureQuests(){
  const t = today();
  if(S.qc.date !== t) S.qc = {date:t, c:{}};
  if(S.quests && S.quests.date === t) return S.quests;
  const keys = Object.keys(QUESTS), h = hashStr(t), ids = [];
  // 1 fácil de volume, 1 de habilidade, 1 surpresa
  const pools = [["answers30","ok20","xp100","combo5"],["dictee","listen","read","shadow","conj","flash","pairs"],["combo10","review8","acc90","write","oral","listen"]];
  pools.forEach((p,i)=>{ let k = p[(h>>(i*3)) % p.length]; if(ids.includes(k)) k = p.find(x=>!ids.includes(x)); ids.push(k); });
  S.quests = {date:t, ids, done:[], chest:false}; save();
  return S.quests;
}
function questBump(key, val, mode){
  ensureQuests();
  const c = S.qc.c;
  c[key] = mode==="max" ? Math.max(c[key]||0, val) : (c[key]||0) + (val===undefined?1:val);
  const Q = S.quests;
  for(const id of Q.ids){
    const [name, k, goal] = QUESTS[id];
    if(!Q.done.includes(id) && (c[k]||0) >= goal){
      Q.done.push(id); toast(`✅ Missão cumprida: <b>${name}</b> (+15 XP)`); sfx("level");
      setTimeout(()=>addXP(15), 50);
    }
  }
  if(!Q.chest && Q.done.length === Q.ids.length){
    Q.chest = true; const prize = 25 + Math.floor(Math.random()*6)*10;
    setTimeout(()=>{ toast(`🎁 Baú das missões aberto: <b>+${prize} XP</b>!`); confetti(); addXP(prize); }, 600);
  }
}

/* --- Viagem: cidades desbloqueadas pelo nível de jogador (narrativa) --- */
const CITIES = [
 [1,"🗼","Paris","A Torre Eiffel deveria ter sido desmontada em 1909."],
 [3,"🦁","Lyon","Capital gastronômica: experimente um « bouchon » lyonnais."],
 [5,"🍷","Bordeaux","O « Miroir d'eau » é o maior espelho d'água do mundo."],
 [7,"⛵","Marseille","Fundada pelos gregos há 2 600 anos: a cidade mais antiga da França."],
 [9,"🌴","Nice","A Promenade des Anglais tem 7 km à beira do Mediterrâneo."],
 [11,"🥨","Strasbourg","Sede do Parlamento Europeu, entre a França e a Alemanha."],
 [13,"🍁","Montréal","A segunda maior cidade francófona do mundo depois de Paris."],
 [15,"🍫","Bruxelles","Lá se diz « septante » e « nonante » para 70 e 90."],
 [17,"⌚","Genève","Na Suíça, o francês convive com o alemão, o italiano e o romanche."],
 [19,"🥁","Dakar","O francês é língua oficial do Senegal, ao lado de várias línguas nacionais."],
 [21,"🌺","Papeete","Na Polinésia Francesa, a 15 000 km de Paris."],
 [24,"🎓","Académie française","Os « Immortels » cuidam da língua desde 1635. Você chegou lá!"],
];

/* --- Glossário: traduz palavras do vocabulário nos textos ao tocar --- */
let GLOSS = null;
function glossMap(){
  if(GLOSS) return GLOSS;
  GLOSS = {};
  for(const l of LEVELS) for(const w of DATA.vocab[l]) for(const f of w[0].replace(/\s*\((m|f)\.\)/g,"").split(/\s*\/\s*/)){
    const core = f.trim().toLowerCase().replace(/^(le |la |les |l'|un |une |des |se |s')/,"");
    if(core && !core.includes(" ")) GLOSS[core] = w[1];
  }
  return GLOSS;
}
function glossHtml(text){
  const G = glossMap();
  return esc(text).replace(/[\p{L}'’-]+/gu, tok=>{
    const low = tok.toLowerCase().replace(/’/g,"'"), core = low.replace(/^(l'|d'|j'|qu'|n'|s'|c'|m'|t')/,"");
    const tr = G[core] || G[core.replace(/s$/,"")] || G[core.replace(/x$/,"")];
    return tr ? `<span class="gl" tabindex="0" data-t="${esc(tr)}">${tok}</span>` : tok;
  });
}
document.addEventListener("click", e=>{ const g = e.target.closest && e.target.closest(".gl"); if(g){ toast(`📖 <b>${g.textContent}</b> — ${g.dataset.t}`); } });

/* --- Brilhos seguindo o mouse (estilo internet anos 2000) --- */
if(!REDUCED && window.matchMedia && matchMedia("(pointer: fine)").matches){
  let last = 0; const glyphs = ["✦","✧","⋆","✨","·"], cols = ["#00c6ff","#ff7eb6","#a3e635","#ffb703","#b39cff"];
  document.addEventListener("pointermove", e=>{
    const t = performance.now(); if(t-last < 55) return; last = t;
    const s = document.createElement("span"); s.className="sparkle";
    s.textContent = glyphs[Math.floor(Math.random()*glyphs.length)]; s.style.color = cols[Math.floor(Math.random()*cols.length)];
    s.style.left = (e.clientX+6)+"px"; s.style.top = (e.clientY+6)+"px";
    document.body.appendChild(s); setTimeout(()=>s.remove(), 800);
  }, {passive:true});
}
