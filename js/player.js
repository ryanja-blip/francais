/* ===== Player genérico de exercícios ===== */
const ACCENTS = ["é","è","ê","à","â","ç","ù","û","ô","î","ï","ë","œ","«","»"];
let P = null; // sessão atual

function runSession(cfg){
  // cfg: {title, type, questions | (count+next), xpMult, timer, onFinish, transcript}
  stopSpeak();
  P = {cfg, i:0, combo:0, maxCombo:0, ok:0, xp:0, log:[], q:null, answered:false, start:Date.now(),
       total: cfg.questions ? cfg.questions.length : cfg.count};
  if(cfg.timer){ P.deadline = Date.now()+cfg.timer*1000; P.tick = setInterval(tickTimer, 500); }
  nextQ();
}
function tickTimer(){
  if(!P || !P.deadline) return;
  const left = Math.max(0, Math.round((P.deadline-Date.now())/1000));
  const el = $("#ptimer"); if(el){ el.textContent = `⏱ ${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}`; el.classList.toggle("low", left<60); }
  if(left<=0){ toast("⏰ Tempo esgotado!"); finishSession(); }
}
function leaveSession(){ if(P && P.tick) clearInterval(P.tick); P=null; stopSpeak(); hideFeedback(); }

function nextQ(){
  hideFeedback();
  if(P.i >= P.total){ finishSession(); return; }
  P.q = P.cfg.questions ? P.cfg.questions[P.i] : P.cfg.next(P);
  P.answered = false;
  if(P.q.kind==="mcq" && !P.q._shuffled){
    const idx = shuffle(P.q.options.map((_,k)=>k));
    P.q.options = idx.map(k=>P.q.options[k]); P.q.answer = idx.indexOf(P.q.answer); P.q._shuffled = true;
  }
  renderQ();
}
function mult(){ return Math.min(3, 1 + 0.5*Math.floor(P.combo/5)); }

function renderQ(){
  const q = P.q, pct = Math.round(P.i/P.total*100);
  let body = "";
  if(q.passage) body += `<div class="passage">${q.gloss ? glossHtml(q.passage) : esc(q.passage)}</div>${q.gloss?`<p class="sub" style="margin:-6px 0 10px;font-size:.85rem">💡 Toque nas palavras sublinhadas para ver a tradução.</p>`:""}`;
  if(q.audio) body += `<div class="audio-ctl">
      <button class="bigplay" onclick="playQ()" title="Ouvir" aria-label="Ouvir o áudio">🔊</button>
      <button class="bigplay slow" onclick="speak(P.q.audio,0.65)" title="Ouvir devagar" aria-label="Ouvir devagar">🐢</button>
      <span class="sub">${q.audioHint||"Ouça quantas vezes quiser (no exame real você ouve 1–2 vezes)."}</span></div>${q.audioWord?`<p class="sub" id="natAttr" style="font-size:.8rem;margin:-6px 0 10px"></p>`:""}`;
  body += `<div class="qtitle">${esc(q.title||"")}${q.lvl?` · <span class="tag">${q.lvl}</span>`:""}</div>`;
  body += `<div class="prompt">${q.promptHtml || esc(q.prompt||"")}</div>`;

  if(q.kind==="mcq"){
    body += `<div class="choices">${q.options.map((o,k)=>`<button class="choice" data-k="${k}" onclick="answerMCQ(${k},event)"><kbd>${k+1}</kbd>${esc(o)}</button>`).join("")}</div>`;
  } else if(q.kind==="type"){
    body += `<input class="answer" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(q.placeholder||"Digite em francês…")}">
      <div class="accents">${ACCENTS.map(a=>`<button onclick="insAccent('${a}')">${a}</button>`).join("")}</div>
      <div class="actions"><button class="btn ghost" onclick="answerType(true,event)">Não sei</button><button class="btn ghost" onclick="giveHint()" title="Revela a próxima letra (vale meia resposta)">💡 Dica</button><button class="btn green" onclick="answerType(false,event)">Verificar</button></div>`;
  } else if(q.kind==="speak"){
    body += SR ? `<div class="actions" style="justify-content:center"><button class="btn red" id="micBtn" onclick="startMic(event)" style="font-size:1.1rem">🎙️ Gravar minha voz</button></div>
      <p class="sub" style="text-align:center" id="micStatus">Ouça, depois aperte e repita a frase em voz alta.</p>` :
      `<p class="sub">Seu navegador não reconhece voz (use Chrome ou Edge para a correção automática). Repita em voz alta e avalie-se:</p>`;
    body += `<div class="actions" style="justify-content:center">
      <button class="btn ghost sm" onclick="selfRate(0,event)">😵 Não consegui</button>
      <button class="btn ghost sm" onclick="selfRate(.5,event)">🤔 Mais ou menos</button>
      <button class="btn ghost sm" onclick="selfRate(1,event)">😎 Repeti bem</button></div>`;
  } else if(q.kind==="table"){
    body += renderTableQ(q);
  } else if(q.kind==="scramble"){
    q._picked = q._picked || [];
    body += `<div class="tiles" id="built"></div><div class="tiles" id="pool" style="border-style:solid"></div>
      <div class="actions"><button class="btn ghost" onclick="P.q._picked=[];drawTiles()">Limpar</button><button class="btn green" onclick="answerScramble(event)">Verificar</button></div>`;
  }
  document.body.classList.add("focus");
  $("#view").innerHTML = `<div class="player">
    <div class="phead">
      <button class="btn ghost sm" id="quitBtn" onclick="askQuit()" title="Sair" aria-label="Sair da sessão">✕</button>
      <div class="progress"><div style="width:${pct}%"></div></div>
      ${P.deadline?`<span class="timer" id="ptimer"></span>`:""}
      <span class="combo" id="combo">${P.combo>=3?`🔥${P.combo} ×${mult()}`:""}</span>
    </div>
    <div class="card">${body}</div>
    <p class="sub" style="text-align:center;margin-top:12px">${P.i+1} / ${P.total} · ${esc(P.cfg.title)}</p>
  </div>`;
  if(P.deadline) tickTimer();
  if(q.kind==="type"){ const a=$("#ans"); a.focus(); a.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); e.stopPropagation(); P.answered?nextQ():answerType(false,e);} }); }
  if(q.kind==="scramble") drawTiles();
  if(q.kind==="table") bindTableQ();
  if(q.audioWord) nativeAudio(q.audio);
  if(q.audio && q.autoplay!==false && audioUnlocked) setTimeout(playQ, 350);
}
function askQuit(){
  const back = (P && P.cfg.again) || "#/";
  if(!P || P.log.length===0){ leaveSession(); go(back==="#/desafio"?"#/":back); return; }
  const b = $("#quitBtn");
  if(b.dataset.armed){ leaveSession(); go(back==="#/desafio"?"#/":back); return; }
  b.dataset.armed = 1; b.textContent = "Sair? ✕"; b.classList.add("red"); b.classList.remove("ghost");
  toast("Toque de novo para sair. O XP já ganho fica salvo.");
  setTimeout(()=>{ if(b.isConnected){ delete b.dataset.armed; b.textContent="✕"; b.classList.remove("red"); b.classList.add("ghost"); } }, 3000);
}
function playQ(){ if(!P||!P.q||!P.q.audio) return; P.q.audioWord ? playWord(P.q.audio) : speak(P.q.audio); }
function insAccent(a){ const el = (typeof lastAns!=="undefined" && lastAns && lastAns.isConnected && !lastAns.disabled) ? lastAns : $("#ans"); if(!el) return; const s=el.selectionStart; el.value = el.value.slice(0,s)+a+el.value.slice(el.selectionEnd); el.focus(); el.selectionStart=el.selectionEnd=s+a.length; }

function drawTiles(){
  const q=P.q;
  if(!q._order) q._order = shuffle(q.words.map((_,k)=>k));
  $("#built").innerHTML = q._picked.map((k,pos)=>`<button class="tile" onclick="P.answered||(P.q._picked.splice(${pos},1),drawTiles())">${esc(q.words[k])}</button>`).join("") || `<span class="sub">Toque nas palavras abaixo na ordem certa…</span>`;
  $("#pool").innerHTML = q._order.map(k=>`<button class="tile ${q._picked.includes(k)?"used":""}" onclick="P.answered||(P.q._picked.push(${k}),drawTiles())">${esc(q.words[k])}</button>`).join("");
}

/* --- respostas --- */
function answerMCQ(k, evt){
  if(P.answered) return;
  const q=P.q, ok = k===q.answer;
  document.querySelectorAll(".choice").forEach((b,j)=>{ b.disabled=true; if(j===q.answer) b.classList.add("ok"); else if(j===k) b.classList.add("ko"); });
  grade(ok?1:0, evt, ok?"":`Resposta: <b>${esc(q.options[q.answer])}</b>`);
}
function giveHint(){
  if(P.answered) return;
  const el = $("#ans"), ans = P.q.answers[0], cur = el.value;
  // mantém o que está certo no começo e revela mais um caractere
  let k = 0; while(k < cur.length && k < ans.length && strip(cur[k].toLowerCase()) === strip(ans[k].toLowerCase())) k++;
  let next = ans.slice(0, k+1); if(ans[k] === " ") next = ans.slice(0, k+2);
  el.value = next; el.focus(); P.q.hinted = (P.q.hinted||0) + 1;
}
function answerType(giveUp, evt){
  if(P.answered) return;
  const q=P.q, val = giveUp ? "" : $("#ans").value;
  if(!giveUp && !val.trim()){ $("#ans").focus(); return; }
  $("#ans").disabled = true;
  const answers = q.answers.map(a=>a);
  const matchExact = a => q.match ? q.match(val, a, false) : norm(val)===norm(a);
  const matchLoose = a => q.match ? q.match(val, a, true) : strip(norm(val))===strip(norm(a));
  let score = 0;
  if(answers.some(matchExact)) score = 1;
  else if(answers.some(matchLoose)) score = .5;
  let extra = `Resposta: <b>${esc(answers[0])}</b>`;
  if(q.diff && val.trim()) extra = `<div class="diff">${wordDiff(answers[0], val)}</div>`;
  if(score===.5) extra = `Quase! Cuidado com os acentos: <b>${esc(answers[0])}</b>`;
  if(score===1 && q.hinted){ score = .5; extra = `Certo, com ${q.hinted} dica(s): vale meia resposta. <b>${esc(answers[0])}</b>`; }
  grade(score, evt, score===1 && !q.diff ? "" : extra);
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let recog = null;
function similarity(expected, heard){
  const A = strip(norm(expected)).split(" "), B = strip(norm(heard)).split(" ").filter(Boolean);
  const L = Array.from({length:A.length+1},()=>Array(B.length+1).fill(0));
  for(let i=A.length-1;i>=0;i--) for(let j=B.length-1;j>=0;j--) L[i][j] = A[i]===B[j] ? L[i+1][j+1]+1 : Math.max(L[i+1][j],L[i][j+1]);
  return L[0][0] / Math.max(A.length, B.length||1);
}
function startMic(evt){
  if(P.answered) return;
  stopSpeak();
  try{ recog && recog.abort(); }catch(e){}
  recog = new SR(); recog.lang = "fr-FR"; recog.interimResults = false; recog.maxAlternatives = 5;
  const btn = $("#micBtn"), st = $("#micStatus");
  btn.textContent = "🔴 Ouvindo… fale agora"; btn.disabled = true;
  recog.onresult = e => {
    const alts = Array.from(e.results[0]).map(a=>a.transcript);
    let best = alts[0], bs = 0;
    for(const a of alts){ const v = similarity(P.q.answers[0], a); if(v>bs){ bs=v; best=a; } }
    const sc = bs>=0.85 ? 1 : bs>=0.6 ? .5 : 0;
    grade(sc, {target:btn}, `Entendi: « ${esc(best)} » · <b>${Math.round(bs*100)}%</b> de correspondência<div class="diff">${wordDiff(P.q.answers[0], best)}</div>`);
  };
  recog.onerror = e => { btn.disabled=false; btn.textContent="🎙️ Tentar de novo"; st.textContent = micError(e.error); };
  recog.onend = () => { if(!P || !P.answered){ btn.disabled=false; if(btn.textContent.startsWith("🔴")) btn.textContent="🎙️ Gravar minha voz"; } };
  recog.start();
}
function micError(err){
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  if(err==="not-allowed"||err==="service-not-allowed") return ios ? "O iPhone bloqueou o reconhecimento de voz. Ative em Ajustes → Geral → Teclado → Ativar Ditado, permita o microfone para o site, ou use a autoavaliação abaixo." : "Permita o uso do microfone para este site (ícone de cadeado na barra de endereço) ou use a autoavaliação abaixo.";
  if(err==="audio-capture") return "O microfone está ocupado ou indisponível. Feche outros apps que usam o microfone e tente de novo.";
  if(err==="network") return "O reconhecimento de voz precisa de internet. Verifique a conexão.";
  if(err==="no-speech") return "Não ouvi nada. Fale logo depois de tocar no botão, perto do microfone.";
  return "Não consegui reconhecer. Tente de novo ou use a autoavaliação abaixo.";
}
function selfRate(sc, evt){ if(P.answered) return; try{ recog && recog.abort(); }catch(e){} grade(sc, evt, sc<1?`Ouça de novo e repita mais vezes: o shadowing funciona pela repetição.`:""); }
function answerScramble(evt){
  if(P.answered) return;
  const q=P.q, got = q._picked.map(k=>q.words[k]).join(" ");
  if(q._picked.length < q.words.length){ toast("Use todas as palavras 😉"); return; }
  const ok = norm(got)===norm(q.answer);
  grade(ok?1:0, evt, ok?"":`Ordem correta: <b>${esc(q.answer)}</b>`);
}

function grade(score, evt, extra){
  const q=P.q; P.answered = true;
  const ok = score===1;
  recordSkill(q.skill||P.cfg.type, score>0);
  if(q.lvl){ const ls = S.lvlStats[q.lvl] || (S.lvlStats[q.lvl]={ok:0,total:0}); ls.total++; if(score===1) ls.ok++; }
  P.log.push({q, score});
  if(q.onGrade) q.onGrade(score);
  revUpdate(q, score);
  questBump("answers"); if(ok) questBump("ok"); if(q.isReview) questBump("review");
  if(ok){ P.combo++; P.ok++; P.maxCombo=Math.max(P.maxCombo,P.combo); S.bestCombo=Math.max(S.bestCombo,P.combo); }
  else if(score===0) P.combo = 0;
  else P.ok += .5;
  questBump("combo", P.combo, "max");
  const gained = score * 10 * (ok?mult():1) * (P.cfg.xpMult||1) * (q.xpMult||1);
  P.xp += gained; addXP(gained, evt);
  const c = $("#combo"); if(c){ c.textContent = P.combo>=3?`🔥${P.combo} ×${mult()}`:""; if(ok && P.combo%5===0) {c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop");} }
  sfx(ok?"ok":score?"meh":"ko");
  const praise = ["Très bien !","Parfait !","Excellent !","Bravo !","Super !","Génial !","Impeccable !"];
  const oops = ["Pas tout à fait…","Oups !","Dommage…","Pas encore…"];
  showFeedback(ok?"ok":score?"meh":"ko",
    `<b>${ok?praise[Math.floor(Math.random()*praise.length)]:score?"Presque !":oops[Math.floor(Math.random()*oops.length)]}</b>
     ${extra?`<div class="expl">${extra}</div>`:""}
     ${q.expl?`<div class="expl">💡 ${esc(q.expl)}</div>`:""}
     ${q.after?`<div class="expl">${q.after}</div>`:""}
     ${score<1 && q.afterWrong?`<div class="expl">${q.afterWrong}</div>`:""}
     ${score<1 && q.rev?`<div class="expl" style="opacity:.8">📌 Vai para o caderno de erros: volta na revisão para você fixar.</div>`:""}`);
}
function showFeedback(cls, html){
  const f=$("#feedback"); f.className = "feedback show "+cls;
  f.innerHTML = `<div class="inner"><div>${html}</div><button class="btn ${cls==="ko"?"red":"green"}" id="contBtn" onclick="nextQ()">Continuar ⏎</button></div>`;
  document.body.classList.add("fb-open");
  setTimeout(()=>{ const b=$("#contBtn"); if(b && P && P.q && P.q.kind!=="type") b.focus(); }, 50);
  P.i++;
}
function hideFeedback(){ document.body.classList.remove("fb-open"); const f=$("#feedback"); if(f){ f.className="feedback"; f.innerHTML=""; } }

const NEXT = {vocab:"#/pares",pairs:"#/vocab",gram:"#/conjugacao",conj:"#/gramatica",ce:"#/escuta",co:"#/shadowing",dictee:"#/frases",scramble:"#/ditado",shadow:"#/oral",review:"#/desafio",daily:"#/leitura",exam:"#/escrita"};
function nextSuggestion(type){
  const due = revDue().length + vocabDue().length;
  let h = due >= 5 && type!=="review" ? "#/revisao" : NEXT[type];
  if(!h) return "";
  const m = MODES.find(x=>x.h===h) || {ico:"➡️",name:"Próximo"};
  return `<button class="btn green" onclick="go('${h}')">${m.ico} Próximo: ${m.name} →</button>`;
}
function transcriptHtml(text){
  const sents = text.replace(/\n/g," ").match(/[^.!?…]+[.!?…»]*\s*/g) || [text];
  return `<div class="passage transcript">${sents.filter(x=>x.trim()).map(x=>`<p><button class="btn ghost sm" aria-label="Ouvir frase" onclick="speak(${esc(JSON.stringify(x.trim()))})">▶</button> ${glossHtml(x.trim())}</p>`).join("")}</div>`;
}
function finishSession(){
  if(!P) return;
  if(P.tick) clearInterval(P.tick);
  hideFeedback(); stopSpeak();
  const done = P.log.length, acc = done ? Math.round(P.ok/done*100) : 0;
  const cfg = P.cfg;
  S.sessions++; S.types[cfg.type]=1;
  let bonus = 0;
  if(done>=5 && P.ok===done){ S.perfect++; bonus = 20; }
  if(cfg.daily && S.dailyBonus!==today()){ S.dailyBonus = today(); bonus += 30; }
  questBump("sess_"+cfg.type); if(done>=5 && acc>=90) questBump("acc90");
  let surprise = 0;
  if(done>=5 && Math.random() < 0.18){ surprise = [10,15,20,30,50][Math.floor(Math.random()*5)]; bonus += surprise; }
  if(bonus) addXP(bonus);
  save(); checkAch();
  if(acc>=80) confetti();
  const wrong = P.log.filter(l=>l.score<1);
  const extra = cfg.onFinish ? cfg.onFinish(P) : "";
  const total = Math.round(P.xp+bonus);
  const emoji = acc===100?"🏆":acc>=80?"🎉":acc>=50?"💪":"📖";
  const msg = acc===100?"Sans faute ! Incroyable.":acc>=80?"Excellent travail !":acc>=50?"Bon effort, continue !":"Chaque erreur est une leçon. On recommence ?";
  const again = cfg.again || location.hash;
  document.body.classList.remove("focus");
  $("#view").innerHTML = `<div class="player"><div class="card result">
    <div class="big">${emoji}</div><h2>${msg}</h2>
    <div class="kpis">
      <div class="kpi"><b>${acc}%</b>acertos</div>
      <div class="kpi"><b>+${total}</b>XP${bonus?` <small>(bônus ${bonus})</small>`:""}</div>
      <div class="kpi"><b>${P.maxCombo}</b>melhor combo</div>
    </div>
    ${surprise?`<div class="card" style="background:linear-gradient(135deg,#fff4d6,#ffe1e4);color:#5a3a00;margin-bottom:12px">🎁 <b>Baú surpresa!</b> +${surprise} XP de bônus</div>`:""}
    ${extra||""}
    ${wrong.length?`<details ${wrong.length<=4?"open":""} style="text-align:left"><summary>Revisar erros (${wrong.length})</summary><table>${wrong.map(w=>`<tr><td>${w.q.reviewHtml || esc(w.q.prompt||w.q.title||"")}</td><td><b>${esc(w.q.kind==="mcq"?w.q.options[w.q.answer]:w.q.kind==="scramble"?w.q.answer:w.q.kind==="table"?w.q.rows.map(r=>cjPlain(r.answer)).join(", "):w.q.answers[0])}</b></td></tr>`).join("")}</table></details>`:""}
    ${cfg.transcript?`<details open style="text-align:left"><summary>📜 Transcrição interativa</summary><p class="sub" style="font-size:.85rem">Toque ▶ para ouvir cada frase e nas palavras sublinhadas para traduzir. Repita em voz alta (shadowing)!</p>${transcriptHtml(cfg.transcript)}</details>`:""}
    <div class="actions" style="justify-content:center"><button class="btn ghost" onclick="go('#/')">Início</button><button class="btn ghost" onclick="go('${again}')">De novo ↻</button>${nextSuggestion(cfg.type)}</div>
  </div></div>`;
  P = null;
}

// teclado: 1–4 para opções, Enter para continuar
document.addEventListener("keydown", e=>{
  if(!P) return;
  if(e.target.tagName==="INPUT" || e.target.tagName==="TEXTAREA") return;
  if(!P.answered && P.q && P.q.kind==="speak" && e.key===" "){ e.preventDefault(); if(SR) startMic({}); return; }
  if(P.answered && (e.key==="Enter"||e.key===" ")){ e.preventDefault(); nextQ(); return; }
  if(!P.answered && P.q && P.q.kind==="mcq" && /^[1-6]$/.test(e.key)){ const k=+e.key-1; if(k<P.q.options.length) answerMCQ(k, {target:document.querySelectorAll(".choice")[k]}); }
});
