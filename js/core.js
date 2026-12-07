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
});
let S;
function load(){ try{ S = Object.assign(DEFAULT_STATE(), JSON.parse(localStorage.getItem(KEY)||"{}")); }catch(e){ S = DEFAULT_STATE(); } }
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
  if(st.last && dayDiff(st.last,t) === 1) st.count++;
  else st.count = 1;
  st.last = t; st.best = Math.max(st.best, st.count);
  if([3,7,14,30,100].includes(st.count)) toast(`🔥 Sequência de ${st.count} dias!`);
}
function streakAlive(){ return S.streak.last && dayDiff(S.streak.last, today()) <= 1 ? S.streak.count : 0; }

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
let frVoice = null;
function pickVoice(){
  const vs = speechSynthesis.getVoices().filter(v=>v.lang && v.lang.toLowerCase().startsWith("fr"));
  frVoice = vs.find(v=>/fr-FR/i.test(v.lang) && /google|natural|premium|enhanced|amélie|thomas|audrey/i.test(v.name)) || vs.find(v=>/fr-FR/i.test(v.lang)) || vs[0] || null;
}
if("speechSynthesis" in window){ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text, rate){
  if(!("speechSynthesis" in window)){ toast("Seu navegador não suporta voz. Tente Chrome, Edge ou Safari."); return; }
  speechSynthesis.cancel();
  const clean = text.replace(/^— /gm,"").replace(/\n/g," ");
  // frases separadas para pausas naturais e evitar cortes em textos longos
  const parts = clean.match(/[^.!?…]+[.!?…]*\s*/g) || [clean];
  parts.forEach(p=>{
    const u = new SpeechSynthesisUtterance(p.trim());
    u.lang = "fr-FR"; if(frVoice) u.voice = frVoice;
    u.rate = rate || S.rate;
    speechSynthesis.speak(u);
  });
}
const stopSpeak = ()=>{ if("speechSynthesis" in window) speechSynthesis.cancel(); };

/* --- Som --- */
let actx;
function sfx(kind){
  if(!S.sound) return;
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
function confetti(){
  const c = document.createElement("canvas"); c.width=innerWidth; c.height=innerHeight;
  Object.assign(c.style,{position:"fixed",inset:0,pointerEvents:"none",zIndex:70});
  document.body.appendChild(c); const x = c.getContext("2d");
  const cols = ["#1f4fd1","#ffffff","#e63946","#f4a91f","#2a9d6f"];
  const P = Array.from({length:140},()=>({x:innerWidth/2,y:innerHeight/3,vx:(Math.random()-.5)*14,vy:Math.random()*-12-3,s:Math.random()*7+4,c:cols[Math.floor(Math.random()*5)],r:Math.random()*6}));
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
