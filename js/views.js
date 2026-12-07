/* ===== Páginas e roteamento ===== */
const MODES = [
 {h:"#/revisao",ico:"📌",name:"Revisão inteligente",desc:"Seus erros voltam no momento certo (repetição espaçada).",tags:["ls"]},
 {h:"#/vocab",ico:"🃏",name:"Vocabulário",desc:"Flashcards com repetição espaçada + quiz.",tags:["ls"]},
 {h:"#/pares",ico:"⚡",name:"Pares relâmpago",desc:"Jogo da memória contra o relógio. Bata seu recorde!",tags:["ls"]},
 {h:"#/gramatica",ico:"🧩",name:"Gramática",desc:"Estruturas da língua, estilo TCF.",tags:["ls"]},
 {h:"#/leitura",ico:"📰",name:"Compreensão escrita",desc:"Artigos, cartas e anúncios com perguntas.",tags:["ce"]},
 {h:"#/escuta",ico:"🎧",name:"Compreensão oral",desc:"Diálogos, anúncios e entrevistas em áudio.",tags:["co"]},
 {h:"#/ditado",ico:"✏️",name:"Ditado",desc:"Ouça e escreva. Treina ouvido e ortografia.",tags:["co","pe"]},
 {h:"#/shadowing",ico:"🗣️",name:"Shadowing",desc:"Ouça e repita em voz alta; o microfone confere sua pronúncia.",tags:["co","po"]},
 {h:"#/oral",ico:"🎤",name:"Produção oral",desc:"Tarefas de DELF, TCF e TEF: preparação, gravação e transcrição.",tags:["po"]},
 {h:"#/frases",ico:"🔀",name:"Monte a frase",desc:"Reordene as palavras, internalize a sintaxe.",tags:["pe"]},
 {h:"#/conjugacao",ico:"🔁",name:"Conjugação",desc:"Verbos essenciais em 6 tempos.",tags:["ls"]},
 {h:"#/escrita",ico:"✍️",name:"Produção escrita",desc:"Propostas DELF/DALF, TCF e TEF com cronômetro.",tags:["pe"]},
 {h:"#/simulado",ico:"🎓",name:"Simulado adaptativo",desc:"Teste de nível cronometrado, estima A1–C2.",tags:["ce","co","ls"]},
];
const TAGN = {co:"CO",ce:"CE",pe:"PE",po:"PO",ls:"LÍNGUA"};
const SKILLN = {vocab:"Vocabulário",gram:"Gramática",ce:"Compreensão escrita",co:"Compreensão oral",pe:"Produção escrita",po:"Produção oral"};

const SECTION = {pares:"treinar",treinar:"treinar",revisao:"treinar",vocab:"treinar",flash:"treinar",gramatica:"treinar",leitura:"treinar",escuta:"treinar",ditado:"treinar",frases:"treinar",conjugacao:"treinar",shadowing:"treinar",desafio:"treinar",metodo:"treinar",
  exames:"exames",simulado:"exames",escrita:"exames",oral:"exames", perfil:"perfil"};
function go(h){ if(location.hash===h) route(); else location.hash = h; }

function renderTop(){
  const lv = playerLevel(S.xp), a = xpForLevel(lv), b = xpForLevel(lv+1);
  const st = streakAlive(), td = S.days[today()]||0;
  $("#stats").innerHTML = `
    <span class="pill streak ${S.streak.last===today()?"hot":""}" title="Sequência de dias" aria-label="Sequência de ${st} dias">🔥 ${st}</span>
    ${S.freezes?`<span class="pill hide-sm" title="Proteções de sequência: salvam sua sequência se você faltar um dia">🧊 ${S.freezes}</span>`:""}
    <span class="pill hide-sm" title="Meta diária">🎯 ${Math.min(td,S.goal)}/${S.goal}</span>
    <span class="pill hide-sm" title="${title(lv)}">⭐ Nv ${lv}</span>
    <span class="pill" title="XP total">💎 ${S.xp}</span>
    <select class="lvl-select" aria-label="Nível de estudo (CECR)" title="Seu nível de estudo (CECR)" onchange="S.level=this.value;save();route()">${LEVELS.map(l=>`<option ${l===S.level?"selected":""}>${l}</option>`).join("")}</select>`;
  $("#xpbar").style.width = Math.round((S.xp-a)/(b-a)*100)+"%";
}

function route(){
  if(P) leaveSession();
  const h = location.hash || "#/";
  const [path, arg] = h.slice(2).split("/");
  const sec = SECTION[path] || "home";
  document.querySelectorAll("nav.tabs a").forEach(a=>a.classList.toggle("active", a.dataset.sec===sec));
  document.body.classList.remove("focus");
  const V = {pares:vPairs, oral:vOral, treinar:vTrain, revisao:vReview, shadowing:vShadow, metodo:vMethod, "":vHome, vocab:vVocab, flash:vFlash, gramatica:vGram, leitura:vReading, escuta:vListening, ditado:vDictee, frases:vScramble, conjugacao:vConj, escrita:vWriting, simulado:vExam, desafio:vDaily, exames:vGuide, perfil:vProfile};
  (V[path]||vHome)(arg ? decodeURIComponent(arg) : undefined);
  renderTop(); window.scrollTo(0,0);
}
window.addEventListener("hashchange", route);

const lvlPicker = (fn) => `<div class="levelpick">${LEVELS.map(l=>`<button class="${l===S.level?"on":""}" onclick="S.level='${l}';save();${fn||"route()"}">${l}</button>`).join("")}</div>`;
const tagsHtml = t => t.map(x=>`<span class="tag ${x}">${TAGN[x]}</span>`).join("");

/* --- Início --- */
function vHome(){
  if(!S.onboarded) return vOnboard();
  const lv = playerLevel(S.xp), td = S.days[today()]||0, pct = Math.min(100, Math.round(td/S.goal*100));
  const wl = DATA.vocab[S.level], wd = wl[Math.floor(Date.now()/864e5) % wl.length];
  const dailyDone = S.dailyBonus===today();
  const skills = Object.keys(SKILLN).map(k=>{ const s=S.skills[k]||{ok:0,total:0}; const p=s.total?Math.round(s.ok/s.total*100):0; return `<div class="skillbar"><span>${SKILLN[k]}</span><div class="bar"><div style="width:${p}%"></div></div><b>${s.total?p+"%":"–"}</b></div>`; }).join("");
  const hour = new Date().getHours(), hi = hour<12?"Bonjour":hour<18?"Bon après-midi":"Bonsoir";
  $("#view").innerHTML = `
  <div class="hero">
    <div class="card main">
      <h1>${hi} ! 👋</h1>
      <p>${S.target?`Objetivo: <b>${esc(S.target)}</b>${S.examDate?` · ${countdown()}`:""}<br>`:""}Nível de estudo <b>${S.level}</b> · Jogador nível ${lv}, « ${title(lv)} ».<br>${streakAlive()?`Sequência de <b>${streakAlive()} dia(s)</b>. Não quebre a corrente!`:"Comece hoje uma nova sequência de estudos!"}</p>
      <div class="row" style="margin-top:14px">
        ${nextAction(dailyDone)}
      </div>
    </div>
    <div class="card">
      <div class="row">
        <div class="ring" style="--p:${pct}"><span>${td}<br><small>/${S.goal} XP</small></span></div>
        <div><b>Meta diária</b><p>${pct>=100?"Concluída! 🎉 Cada XP extra conta.":`Faltam ${S.goal-td} XP para hoje.`}</p></div>
      </div>
      <hr style="border:none;border-top:1px solid var(--line);margin:14px 0">
      <div class="qtitle">Mot du jour · ${S.level}</div>
      <div class="row" style="justify-content:space-between"><div><b style="font-size:1.2rem">${esc(wd[0])}</b> — ${esc(wd[1])}<br><i class="sub">${esc(wd[2])}</i></div>
      <button class="btn ghost sm" aria-label="Ouvir" onclick="playWord(${esc(JSON.stringify(frForms(wd[0])[0]))}, ${esc(JSON.stringify(wd[2]))})">🔊</button></div>
    </div>
  </div>
  ${homeExtras()}
  <h2>Atalhos</h2>
  <div class="grid shortcuts">${MODES.filter(m=>["#/revisao","#/escuta","#/leitura","#/escrita","#/oral","#/vocab"].includes(m.h)).map(m=>`<a class="card" href="${m.h}"><div class="ico">${m.ico}</div><h3>${m.name}</h3></a>`).join("")}
    <a class="card" href="#/treinar"><div class="ico">➕</div><h3>Ver tudo</h3></a></div>
  <h2 style="margin-top:28px">Suas competências</h2>
  <div class="card skillbars">${skills}</div>
  <p class="footer"><a href="#/metodo">🔬 Por que funciona</a> · CO = compreensão oral · CE = compreensão escrita · PE = produção escrita · PO = produção oral. Seu progresso fica salvo neste navegador (exporte em Perfil).</p>`;
}

/* --- Desafio do dia --- */
function vDaily(){
  const l = S.level;
  const rv = reviewQuestions(3);
  const qs = shuffle([...rv, ...vocabQuestions(l,4-Math.min(2,rv.length)), ...grammarQuestions(l,3), ...dicteeQuestions(l,1), ...scrambleQuestions(l,1), ...shadowQuestions(l,1), ...conjQuestions(l,2)]);
  runSession({title:"Desafio do dia", type:"daily", questions:qs, daily:true, again:"#/desafio"});
}

/* --- Vocabulário --- */
function vVocab(){
  const pool = vocabPool(S.level), t=today();
  const due = pool.filter(x=>x.st && x.st.due<=t).length, fresh = pool.filter(x=>!x.st).length, known = pool.filter(x=>x.st && x.st.box>=3).length;
  $("#view").innerHTML = `<h1>🃏 Vocabulário</h1><p class="sub">Repetição espaçada: as palavras que você erra voltam antes; as que você domina aparecem cada vez menos.</p>
  ${lvlPicker()}
  <div class="grid">
    <div class="card"><h3>${S.level}</h3><p>${pool.length} palavras · <b>${due}</b> para revisar · <b>${fresh}</b> novas · <b>${known}</b> dominadas</p></div>
    <a class="card" href="#/flash"><div class="ico">🔄</div><h3>Flashcards</h3><p>Vire o cartão, ouça a pronúncia e avalie-se.</p></a>
    <a class="card" href="#" onclick="event.preventDefault();runSession({title:'Quiz de vocabulário',type:'vocab',questions:vocabQuestions(S.level,12),again:'#/vocab'})"><div class="ico">⚡</div><h3>Quiz rápido</h3><p>12 questões: significado, tradução, escuta e escrita.</p></a>
  </div>
  <details class="card" style="margin-top:16px"><summary>Lista completa (${S.level})</summary><table>${DATA.vocab[S.level].map(w=>{const s=S.srs[vkey(S.level,w)];return `<tr><td><b>${esc(w[0])}</b></td><td>${esc(w[1])}</td><td class="sub"><i>${esc(w[2])}</i></td><td>${s?"⭐".repeat(Math.min(5,s.box))||"·":"novo"}</td></tr>`}).join("")}</table></details>`;
}
let FC = null;
function vFlash(){
  FC = {cards: vocabPick(S.level, 15), i:0, flipped:false, good:0};
  drawFlash();
}
function drawFlash(){
  if(FC.i>=FC.cards.length){
    S.types.flash=1; save(); checkAch(); confetti();
    $("#view").innerHTML = `<div class="player"><div class="card result"><div class="big">🧠</div><h2>Revisão concluída!</h2><p>${FC.good} de ${FC.cards.length} lembradas com facilidade.</p><div class="actions" style="justify-content:center"><button class="btn ghost" onclick="go('#/vocab')">Voltar</button><button class="btn" onclick="vFlash()">Mais 15 ↻</button></div></div></div>`;
    return;
  }
  const c = FC.cards[FC.i], w = c.w;
  document.body.classList.add("focus");
  $("#view").innerHTML = `<div class="player">
   <div class="phead"><button class="btn ghost sm" onclick="go('#/vocab')" aria-label="Sair">✕</button><div class="progress"><div style="width:${FC.i/FC.cards.length*100}%"></div></div><span class="tag">${c.lvl}</span></div>
   <div class="flash ${FC.flipped?"flip":""}" onclick="flipCard()">
     <div class="flash-inner">
       <div class="face"><div class="w">${esc(w[0])}</div><div class="sub" style="margin-top:12px">toque para virar · espaço</div></div>
       <div class="face back"><div class="w" style="font-size:1.6rem">${esc(w[1])}</div><div class="ex">${esc(w[2])}</div></div>
     </div>
   </div>
   <div class="row" style="justify-content:center;margin-bottom:6px"><button class="btn ghost" onclick="playWord(${esc(JSON.stringify(frForms(w[0])[0]))}, ${esc(JSON.stringify(w[2]))})">🔊 Ouvir palavra + exemplo</button></div>
   <p class="sub" id="natAttr" style="text-align:center;font-size:.8rem;margin:0 0 12px"></p>
   <div class="srs-btns ${FC.flipped?"":"hidden"}">
     <button class="btn red" onclick="rateCard(0,event)">😵 Errei<br><small>1</small></button>
     <button class="btn ghost" onclick="rateCard(1,event)">🤔 Difícil<br><small>2</small></button>
     <button class="btn green" onclick="rateCard(2,event)">😎 Fácil<br><small>3</small></button>
   </div></div>`;
  const nxt = FC.cards[FC.i+1]; if(nxt) nativeAudio(frForms(nxt.w[0])[0]);
  nativeAudio(frForms(w[0])[0]);
  if(!FC.flipped && audioUnlocked) setTimeout(()=>playWord(frForms(w[0])[0]), 250);
}
function flipCard(){ FC.flipped = !FC.flipped; drawFlash(); }
function rateCard(g, evt){
  const c = FC.cards[FC.i]; srsUpdate(c.key, g); recordSkill("vocab", g>0); questBump("flash");
  if(g===2) FC.good++;
  addXP(g===0?1:g===1?3:4, evt);
  FC.i++; FC.flipped=false; drawFlash();
}
document.addEventListener("keydown", e=>{
  if(!FC || !location.hash.startsWith("#/flash") || e.target.tagName==="INPUT") return;
  if(e.key===" "){ e.preventDefault(); flipCard(); }
  if(FC.flipped && ["1","2","3"].includes(e.key)) rateCard(+e.key-1, null);
});

/* --- Gramática --- */
function vGram(){
  $("#view").innerHTML = `<h1>🧩 Gramática e estruturas</h1><p class="sub">Formato inspirado na prova "Maîtrise des structures de la langue" do TCF. Cada resposta traz explicação em português.</p>
  ${lvlPicker()}
  <div class="grid">
   <a class="card" href="#" onclick="event.preventDefault();runSession({title:'Gramática ${S.level}',type:'gram',questions:grammarQuestions(S.level,10),again:'#/gramatica'})"><div class="ico">🧩</div><h3>Sessão de 10 questões</h3><p>Nível ${S.level} + revisão do nível anterior.</p></a>
   <a class="card" href="#" onclick="event.preventDefault();runSession({title:'Contra o relógio',type:'gram',questions:grammarQuestions(S.level,15),timer:180,xpMult:1.5,again:'#/gramatica'})"><div class="ico">⏱️</div><h3>Contra o relógio</h3><p>15 questões em 3 minutos. XP ×1,5.</p></a>
  </div>`;
}

/* --- Leitura / Escuta --- */
function textList(listening){
  const list = listening ? DATA.listening : DATA.reading;
  const rows = LEVELS.map(l=>{
    const ts = list.map((t,i)=>[t,i]).filter(([t])=>t.lvl===l);
    if(!ts.length) return "";
    return `<h3>${l}</h3><div class="grid">${ts.map(([t,i])=>`<a class="card" href="#" onclick="event.preventDefault();startText(${listening},${i})"><span class="tag">${t.lvl}</span> ${t.genre?`<span class="tag">${esc(t.genre)}</span>`:""}<h3>${esc(t.title)}</h3><p>${t.q.length} perguntas</p></a>`).join("")}</div>`;
  }).join("");
  return rows;
}
function startText(listening, i){
  const t = (listening?DATA.listening:DATA.reading)[i];
  runSession({title:t.title, type:listening?"co":"ce", questions:textQuestions(t, listening), transcript: listening ? t.text : null, again: listening?"#/escuta":"#/leitura", xpMult:1.3});
}
function vReading(){
  $("#view").innerHTML = `<h1>📰 Compreensão escrita</h1><p class="sub">Leia o documento e responda. Dica de exame: leia as perguntas antes do texto e procure palavras-chave.</p>${textList(false)}`;
}
function vListening(){
  $("#view").innerHTML = `<h1>🎧 Compreensão oral</h1><p class="sub">O áudio é gerado pela voz francesa do seu navegador (melhor no Chrome, Edge ou Safari). Use 🐢 para ouvir devagar. A transcrição aparece no final.</p>
  <div class="card" style="margin-bottom:14px">${voicePanel()}
  ${"speechSynthesis" in window?"":"<p>⚠️ Seu navegador não tem síntese de voz.</p>"}</div>
  ${textList(true)}`;
}

/* --- Ditado / Frases / Conjugação --- */
function vDictee(){
  $("#view").innerHTML = `<h1>✏️ Ditado</h1><p class="sub">Clássico das aulas de francês: treina ouvido, ortografia, acentos e concordâncias. Erros de acento valem meia resposta.</p>${lvlPicker()}
  <div class="grid"><a class="card" href="#" onclick="event.preventDefault();runSession({title:'Ditado ${S.level}',type:'dictee',questions:dicteeQuestions(S.level,6),again:'#/ditado'})"><div class="ico">✏️</div><h3>6 frases · ${S.level}</h3><p>XP ×2 por frase. Correção palavra por palavra.</p></a></div>`;
}
function vScramble(){
  $("#view").innerHTML = `<h1>🔀 Monte a frase</h1><p class="sub">Coloque as palavras na ordem certa a partir da tradução. Ótimo para internalizar a ordem dos pronomes, negações e conectores.</p>${lvlPicker()}
  <div class="grid"><a class="card" href="#" onclick="event.preventDefault();runSession({title:'Monte a frase ${S.level}',type:'scramble',questions:scrambleQuestions(S.level,6),again:'#/frases'})"><div class="ico">🔀</div><h3>6 frases · ${S.level}</h3><p>Toque nas palavras na ordem.</p></a></div>`;
}
function vConj(){
  const tenses = Object.values(DATA.tenses).filter(t=>LEVELS.indexOf(t.lvl)<=Math.max(1,LEVELS.indexOf(S.level))).map(t=>t.name).join(", ");
  $("#view").innerHTML = `<h1>🔁 Conjugação</h1><p class="sub">${Object.keys(DATA.verbs).length} verbos essenciais. Digite só a forma verbal (o pronome é opcional). Tempos no nível ${S.level}: ${tenses}.</p>${lvlPicker()}
  <div class="grid"><a class="card" href="#" onclick="event.preventDefault();runSession({title:'Conjugação',type:'conj',questions:conjQuestions(S.level,12),again:'#/conjugacao'})"><div class="ico">🔁</div><h3>12 formas</h3><p>Combo de acertos multiplica o XP!</p></a>
  <a class="card" href="#" onclick="event.preventDefault();runSession({title:'Conjugação relâmpago',type:'conj',questions:conjQuestions(S.level,30),timer:150,xpMult:1.5,again:'#/conjugacao'})"><div class="ico">⚡</div><h3>Relâmpago</h3><p>Quantas em 2 min 30? XP ×1,5.</p></a></div>
  <details class="card" style="margin-top:16px"><summary>Tabela de referência</summary>${Object.entries(DATA.verbs).map(([v,d])=>`<h4>${esc(v)} <span class="sub">(${esc(d.pt)})</span></h4><div style="overflow-x:auto"><table><tr><th></th>${Object.values(DATA.tenses).map(t=>`<th>${t.name}</th>`).join("")}</tr>${DATA.persons.map((p,i)=>`<tr><td><b>${p}</b></td>${Object.keys(DATA.tenses).map(k=>`<td>${esc(d[k].split(",")[i])}</td>`).join("")}</tr>`).join("")}</table></div>`).join("")}</details>`;
}

/* --- Blocos extras da página inicial --- */
function weekXP(offset){
  let sum = 0; const d = new Date(); const dow = (d.getDay()+6)%7; // segunda = 0
  for(let k=0;k<7;k++){ const x = new Date(); x.setDate(x.getDate()-dow-7*offset+k); const key = x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0"); sum += S.days[key]||0; }
  return sum;
}
function homeExtras(){
  const Q = ensureQuests(), c = S.qc.c;
  const quests = Q.ids.map(id=>{ const [name,k,goal] = QUESTS[id], v = Math.min(goal, c[k]||0), done = Q.done.includes(id);
    return `<div class="quest ${done?"done":""}"><div class="row" style="justify-content:space-between"><span>${done?"✅":"🎯"} ${name}</span><b>${v}/${goal}</b></div><div class="bar"><div style="width:${v/goal*100}%"></div></div></div>`; }).join("");
  const rd = revDue().length, vd = vocabDue().length, totalRev = Object.keys(S.rev).length;
  const lv = playerLevel(S.xp), cur = CITIES.filter(x=>x[0]<=lv).pop(), nxt = CITIES.find(x=>x[0]>lv);
  const tw = weekXP(0), lw = weekXP(1), wmax = Math.max(tw, lw, 1);
  return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));margin-bottom:18px">
    <div class="card"><div class="row" style="justify-content:space-between"><b>Missões de hoje</b><span>${Q.chest?"🎁 aberto":"🎁 baú: complete as 3"}</span></div><div style="margin-top:10px;display:grid;gap:10px">${quests}</div></div>
    <div class="card"><b>📌 Revisão inteligente</b><p class="sub" style="margin:.3em 0 .8em">${rd+vd ? `<b>${rd}</b> erro(s) e <b>${vd}</b> palavra(s) prontos para revisar agora.` : totalRev ? `Nada vencido agora. ${totalRev} item(ns) agendados no caderno de erros.` : "Seus erros vão aparecer aqui para revisão no momento certo."}</p>
      <button class="btn ${rd+vd?"":"ghost"} sm" onclick="go('#/revisao')" ${rd+vd?"":"disabled"}>Revisar agora</button>
      <hr style="border:none;border-top:1px solid var(--line);margin:14px 0"><b>📈 Você vs. semana passada</b>
      <div class="skillbar" style="grid-template-columns:130px 1fr 56px;margin-top:8px"><span>Esta semana</span><div class="bar"><div style="width:${tw/wmax*100}%"></div></div><b>${tw}</b></div>
      <div class="skillbar" style="grid-template-columns:130px 1fr 56px"><span class="sub">Semana passada</span><div class="bar"><div style="width:${lw/wmax*100}%;background:var(--muted)"></div></div><b class="sub">${lw}</b></div>
      <p class="sub" style="font-size:.85rem;margin:.4em 0 0">${tw>lw?"🏅 Você já superou a semana passada!":`Faltam ${lw-tw+1} XP para superar.`}</p></div>
    <div class="card"><b>✈️ Votre voyage</b><div class="voyage">${CITIES.map(x=>`<span class="city ${x[0]<=lv?"on":""} ${x===cur?"cur":""}" title="Nível ${x[0]}: ${x[2]}">${x[1]}</span>`).join('<span class="road"></span>')}</div>
      <p style="margin:.5em 0 .2em">Você está em <b>${cur[2]}</b> ${cur[1]}</p><p class="sub" style="font-size:.88rem;margin:0">${esc(cur[3])}</p>
      ${nxt?`<p class="sub" style="font-size:.85rem">Próxima parada: ${nxt[1]} ${nxt[2]} no nível ${nxt[0]} (faltam ${xpForLevel(nxt[0])-S.xp} XP).</p>`:""}</div>
  </div>`;
}

/* --- Revisão inteligente --- */
function vReview(){
  const qs = reviewQuestions(15);
  if(!qs.length){
    $("#view").innerHTML = `<h1>📌 Revisão inteligente</h1><div class="card"><p>Nada para revisar agora. 🎉</p><p class="sub">Cada erro que você comete entra no caderno de erros e volta depois de 1, 3, 7 e 16 dias. Acertou 4 vezes seguidas espaçadas? Sai do caderno. As palavras dos flashcards seguem o mesmo princípio.</p>
    <p class="sub">${Object.keys(S.rev).length} item(ns) agendados.</p><button class="btn" onclick="go('#/desafio')">Fazer o desafio do dia</button></div>`;
    return;
  }
  runSession({title:"Revisão inteligente", type:"review", questions:qs, xpMult:1.2, again:"#/revisao"});
}

/* --- Shadowing --- */
function vShadow(){
  $("#view").innerHTML = `<h1>🗣️ Shadowing</h1><p class="sub">Técnica usada por intérpretes: ouça uma frase e repita junto, imitando ritmo, ligações (liaisons) e entonação. Melhora a compreensão oral e prepara para a produção oral dos exames. ${SR?"O microfone transcreve sua fala e compara com a frase original.":"No Chrome ou Edge o microfone corrige sua pronúncia automaticamente; aqui você se autoavalia."}</p>${lvlPicker()}
  <div class="grid"><a class="card" href="#" onclick="event.preventDefault();runSession({title:'Shadowing ${S.level}',type:'shadow',questions:shadowQuestions(S.level,6),again:'#/shadowing'})"><div class="ico">🗣️</div><h3>6 frases · ${S.level}</h3><p>Ouça → repita → compare. XP ×1,5.</p></a></div>
  <div class="card" style="margin-top:16px"><b>Como fazer bem</b><ol class="sub"><li>Ouça uma vez só prestando atenção.</li><li>Ouça de novo em 🐢 e repita junto, quase ao mesmo tempo.</li><li>Grave e compare. Repita até soar natural.</li></ol></div>`;
}

/* --- Próxima ação recomendada (evita a paralisia de escolha) --- */
function nextAction(dailyDone){
  const due = revDue().length + vocabDue().length;
  const btn = (h,txt,main) => `<button class="btn ${main?"white":"white outline"}" onclick="go('${h}')">${txt}</button>`;
  const weak = weakestSkill();
  let main;
  if(!dailyDone) main = btn("#/desafio","⚡ Desafio do dia (+30 XP)",1);
  else if(due >= 5) main = btn("#/revisao",`📌 Revisar ${due} itens`,1);
  else if(weak) main = btn(weak.h, `${weak.ico} Reforçar: ${weak.name}`,1);
  else main = btn("#/treinar","🎯 Escolher um treino",1);
  const second = dailyDone ? btn("#/simulado","🎓 Simulado") : due ? btn("#/revisao",`📌 Revisão (${due})`) : btn("#/simulado","🎓 Simulado");
  return main + second;
}
const SKILL_MODE = {vocab:"#/vocab",gram:"#/gramatica",ce:"#/leitura",co:"#/escuta",pe:"#/escrita",po:"#/shadowing"};
function weakestSkill(){
  let w=null, wp=2;
  for(const k of Object.keys(SKILL_MODE)){ const s=S.skills[k]; const p = s && s.total>=5 ? s.ok/s.total : null; if(p!==null && p<wp && p<0.75){ wp=p; w=k; } }
  if(!w) return null;
  const m = MODES.find(x=>x.h===SKILL_MODE[w]); return m;
}
function countdown(){
  const d = dayDiff(today(), S.examDate);
  return d>0 ? `faltam <b>${d}</b> dias` : d===0 ? "<b>é hoje! Bonne chance !</b>" : "data passada";
}

/* --- Treinar: hub organizado pelas competências dos exames --- */
const GROUPS = [
 ["📌 Revisar e aquecer","Comece por aqui: revisão espaçada e desafio misto.",["#/revisao","#/desafio"]],
 ["🎧 Compreensão oral (CO)","",["#/escuta","#/ditado"],"co"],
 ["📰 Compreensão escrita (CE)","",["#/leitura"],"ce"],
 ["✍️ Produção escrita (PE)","",["#/escrita","#/frases"],"pe"],
 ["🗣️ Produção oral (PO)","",["#/oral","#/shadowing"],"po"],
 ["🧩 Língua: vocabulário e gramática","A base de tudo, cobrada diretamente no TCF.",["#/vocab","#/pares","#/gramatica","#/conjugacao"],"gram"],
];
function vTrain(){
  const all = [...MODES, {h:"#/desafio",ico:"⚡",name:"Desafio do dia",desc:"Tudo misturado, com bônus de XP uma vez por dia.",tags:[]}];
  const weak = weakestSkill();
  $("#view").innerHTML = `<h1>🎯 Treinar</h1><p class="sub">Organizado pelas competências avaliadas no DELF/DALF, TCF e TEF. Nível atual: <b>${S.level}</b> (mude no topo).</p>
  ${GROUPS.map(([t,d,hs,sk])=>{ const s = sk && S.skills[sk]; const p = s && s.total ? Math.round(s.ok/s.total*100) : null;
    return `<section class="group"><div class="row" style="justify-content:space-between;align-items:baseline"><h2>${t}</h2>${p!==null?`<span class="sub">${p}% de acertos · ${s.total} respostas</span>`:""}</div>${d?`<p class="sub" style="margin-top:-8px">${d}</p>`:""}
    <div class="grid">${hs.map(h=>{ const m = all.find(x=>x.h===h); return `<a class="card" href="${h}">${weak && weak.h===h?`<span class="tag" style="float:right;color:var(--rouge)">recomendado</span>`:""}<div class="ico">${m.ico}</div><h3>${m.name}</h3><p>${m.desc}</p></a>`; }).join("")}</div></section>`; }).join("")}
  <p class="footer"><a href="#/metodo">🔬 Por que esses exercícios funcionam</a></p>`;
}

/* --- Boas-vindas (primeira visita) --- */
function vOnboard(step){
  step = step||1;
  const dots = [1,2,3].map(i=>`<span class="dot ${i<=step?"on":""}"></span>`).join("");
  let body = "";
  if(step===1) body = `<h1>Bienvenue ! 🥐</h1><p>Vamos personalizar seus estudos em 3 passos rápidos.</p><h3>Qual é o seu objetivo?</h3>
    <div class="choices">${["DELF / DALF","TCF","TEF (Canadá / Québec)","Aprender por prazer"].map(o=>`<button class="choice" onclick="S.target=${esc(JSON.stringify(o))};save();vOnboard(2)">${o}</button>`).join("")}</div>`;
  if(step===2) body = `<h3>Qual é o seu nível hoje?</h3><p class="sub">Se não souber, escolha um palpite: o simulado adaptativo ajusta depois.</p>
    <div class="levelpick">${LEVELS.map(l=>`<button class="${l===S.level?"on":""}" onclick="S.level='${l}';save();vOnboard(2)">${l}</button>`).join("")}</div>
    <p class="sub">A1–A2: iniciante · B1–B2: independente · C1–C2: avançado</p>
    <label class="sub">Data da prova (opcional): <input type="date" class="answer" style="font-size:1rem;padding:8px;max-width:220px" value="${S.examDate||""}" onchange="S.examDate=this.value||null;save()"></label>
    <div class="actions"><button class="btn ghost" onclick="vOnboard(1)">Voltar</button><button class="btn" onclick="vOnboard(3)">Continuar</button></div>`;
  if(step===3) body = `<h3>Quanto tempo por dia?</h3>
    <div class="choices">${[[20,"☕ Leve · ~5 min"],[50,"📘 Regular · ~15 min"],[100,"🔥 Sério · ~30 min"],[200,"🚀 Intenso · 1 h"]].map(([g,t])=>`<button class="choice ${S.goal===g?"sel":""}" onclick="S.goal=${g};S.onboarded=true;save();toast('Tudo pronto! Allez, on commence 💪');go('#/')">${t}</button>`).join("")}</div>
    <div class="actions"><button class="btn ghost" onclick="vOnboard(2)">Voltar</button></div>`;
  $("#view").innerHTML = `<div class="player"><div class="card onboard"><div class="dots">${dots}</div>${body}</div></div>`;
}

/* --- Escolha de voz --- */
function voicePanel(){
  const vs = frVoices().sort((a,b)=>voiceScore(b)-voiceScore(a));
  const best = vs.length && voiceScore(vs[0])>=3;
  return `<div class="row"><span>🔊 Voz:</span>
    <select class="lvl-select" style="max-width:260px" onchange="S.voice=this.value||null;save();pickVoice();speak('Bonjour ! Voici ma voix.')">${vs.length?vs.map(v=>`<option value="${esc(v.name)}" ${frVoice&&v.name===frVoice.name?"selected":""}>${esc(v.name)}${voiceScore(v)>=3?" ⭐":""}</option>`).join(""):"<option>nenhuma voz francesa</option>"}</select>
    <span>Velocidade:</span><select class="lvl-select" onchange="S.rate=+this.value;save()">${[0.75,0.9,1,1.1].map(r=>`<option value="${r}" ${S.rate===r?"selected":""}>${r}×</option>`).join("")}</select>
    <button class="btn ghost sm" onclick="speak('— Bonjour, vous allez bien ?\n— Très bien, merci, et vous ?')">▶️ Testar diálogo</button></div>
    <p class="sub" style="font-size:.85rem;margin:.5em 0 0">${best?"⭐ = voz neural (mais natural). Diálogos usam duas vozes diferentes.":"💡 Para vozes bem mais naturais, abra o site no <b>Microsoft Edge</b> (vozes « Natural ») ou no <b>Chrome</b> (« Google français »). No iPhone: Ajustes → Acessibilidade → Conteúdo Falado → Vozes → Francês → baixe uma voz « Premium »."} As palavras do vocabulário tocam gravações de falantes nativos do Lingua Libre quando disponíveis.</p>`;
}
