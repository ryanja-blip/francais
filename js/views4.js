/* ===== Pares relâmpago, domínio por nível, lembrete no calendário ===== */
let PG = null;
function vPairs(){
  const n = MOBILE ? 6 : 8;
  const items = vocabPick(S.level, n);
  const tiles = shuffle([
    ...items.map((it,k)=>({k, side:"fr", text:frForms(it.w[0])[0], it})),
    ...items.map((it,k)=>({k, side:"pt", text:it.w[1], it}))]);
  PG = {tiles, sel:null, done:new Set(), miss:0, missed:new Set(), start:Date.now(), n, timer:null};
  document.body.classList.add("focus");
  const best = S.pairsBest[S.level];
  $("#view").innerHTML = `<div class="player" style="max-width:860px">
    <div class="phead"><button class="btn ghost sm" onclick="clearInterval(PG.timer);go('#/treinar')" aria-label="Sair">✕</button>
      <div class="progress"><div id="pgprog" style="width:0%"></div></div><span class="timer" id="pgtime">0,0 s</span></div>
    <div class="row" style="justify-content:space-between;margin-bottom:10px"><b>⚡ Pares relâmpago · ${S.level}</b><span class="sub">${best?`Recorde: ${best.toFixed(1)} s`:"Faça seu primeiro recorde!"}</span></div>
    <div class="pairs" style="grid-template-columns:repeat(${MOBILE?3:4},1fr)">${tiles.map((t,i)=>`<button class="ptile ${t.side}" id="pt${i}" onclick="pairTap(${i})">${t.side==="fr"?"🇫🇷 ":""}${esc(t.text)}</button>`).join("")}</div>
    <p class="sub" style="text-align:center;margin-top:12px">Toque numa palavra em francês e na tradução correspondente. Rápido!</p></div>`;
  PG.timer = setInterval(()=>{ const el=$("#pgtime"); if(!el){ clearInterval(PG.timer); return; } el.textContent = ((Date.now()-PG.start)/1000).toFixed(1).replace(".",",")+" s"; }, 100);
}
function pairTap(i){
  const t = PG.tiles[i]; if(PG.done.has(t.k)) return;
  const el = $("#pt"+i);
  if(t.side==="fr") playWord(t.text);
  if(PG.sel===null){ PG.sel = i; el.classList.add("sel"); return; }
  if(PG.sel===i){ el.classList.remove("sel"); PG.sel=null; return; }
  const a = PG.tiles[PG.sel], ael = $("#pt"+PG.sel);
  if(a.side===t.side){ ael.classList.remove("sel"); PG.sel=i; el.classList.add("sel"); return; }
  if(a.k===t.k){
    PG.done.add(t.k); [el,ael].forEach(x=>{ x.classList.remove("sel"); x.classList.add("ok"); x.disabled=true; });
    sfx("ok"); recordSkill("vocab", true);
    $("#pgprog").style.width = (PG.done.size/PG.n*100)+"%";
    if(PG.done.size===PG.n) setTimeout(pairsEnd, 350);
  } else {
    PG.miss++; PG.missed.add(a.k); PG.missed.add(t.k); sfx("ko"); recordSkill("vocab", false);
    [el,ael].forEach(x=>{ x.classList.remove("sel"); x.classList.add("shake"); setTimeout(()=>x.classList.remove("shake"), 450); });
  }
  PG.sel = null;
}
function pairsEnd(){
  clearInterval(PG.timer);
  const secs = (Date.now()-PG.start)/1000 + PG.miss*2; // cada erro = +2 s
  const best = S.pairsBest[S.level], record = !best || secs < best;
  if(record) S.pairsBest[S.level] = secs;
  PG.tiles.filter(t=>t.side==="fr").forEach(t=>srsUpdate(t.it.key, PG.missed.has(t.k) ? 0 : 2));
  const xp = Math.max(10, Math.round(PG.n*6 - PG.miss*3 + (record?15:0)));
  S.types.pairs = 1; questBump("sess_pairs"); save();
  addXP(xp); confetti(); if(record) sfx("level");
  document.body.classList.remove("focus");
  $("#view").innerHTML = `<div class="player"><div class="card result"><div class="big">${record?"🏆":"⚡"}</div>
    <h2>${record?"Novo recorde!":"Bien joué !"}</h2>
    <div class="kpis"><div class="kpi"><b>${secs.toFixed(1).replace(".",",")} s</b>tempo${PG.miss?` (+${PG.miss*2} s de erros)`:""}</div><div class="kpi"><b>${PG.miss}</b>erros</div><div class="kpi"><b>+${xp}</b>XP</div></div>
    <div class="actions" style="justify-content:center"><button class="btn ghost" onclick="go('#/treinar')">Treinar</button><button class="btn green" onclick="vPairs()">Jogar de novo ↻</button>${nextSuggestion("pairs")}</div></div></div>`;
}

/* --- Domínio por nível CECR --- */
function levelMastery(l){
  const vs = DATA.vocab[l], known = vs.filter(w=>{ const c=S.srs[vkey(l,w)]; return c && c.box>=3; }).length;
  const st = S.lvlStats[l] || {ok:0,total:0};
  const acc = st.total >= 10 ? st.ok/st.total : null;
  const vocabPct = known/vs.length;
  const score = acc===null ? vocabPct*0.5 : vocabPct*0.4 + acc*0.6;
  return {known, total:vs.length, acc, answers:st.total, pct:Math.round(score*100)};
}
function masteryHtml(){
  return `<div class="mastery">${LEVELS.map(l=>{ const m = levelMastery(l);
    const tag = m.pct>=80 ? "✅ pronto" : m.pct>=50 ? "📈 avançando" : m.answers ? "🌱 começando" : "🔒 não iniciado";
    return `<div class="mrow"><b class="mlvl">${l}</b><div class="bar"><div style="width:${m.pct}%"></div></div><span class="mpct">${m.pct}%</span>
      <span class="sub mdet">${tag} · ${m.known}/${m.total} palavras dominadas${m.acc!==null?` · ${Math.round(m.acc*100)}% de acertos (${m.answers})`:` · responda ${Math.max(0,10-m.answers)} questões para medir`}</span></div>`; }).join("")}</div>
    <p class="sub" style="font-size:.85rem">Domínio = 40% vocabulário memorizado + 60% acertos em questões do nível. A partir de 80% no seu nível-alvo, é um bom sinal de que você está pronto para a prova.</p>`;
}

/* --- Lembrete diário no calendário (.ics) --- */
function downloadReminder(){
  const t = ($("#remTime")||{}).value || "19:00", [hh,mm] = t.split(":");
  const d = new Date(); const ymd = d.getFullYear()+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0");
  const url = location.href.split("#")[0];
  const ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Francais//PT-BR","BEGIN:VEVENT",
    "UID:francais-daily-"+ymd+"@site","DTSTAMP:"+ymd+"T000000Z",
    `DTSTART:${ymd}T${hh}${mm}00`,`DTEND:${ymd}T${hh}${String((+mm+20)%60).padStart(2,"0")}00`.replace(/T(\d\d)(\d\d)00$/,(m0,h,mi)=> (+mm+20>=60? "T"+String((+hh+1)%24).padStart(2,"0")+mi+"00" : m0)),
    "RRULE:FREQ=DAILY","SUMMARY:🥐 Français ! 15 min de francês","DESCRIPTION:Desafio do dia + revisão: "+url,"URL:"+url,
    "BEGIN:VALARM","TRIGGER:-PT0M","ACTION:DISPLAY","DESCRIPTION:Hora do francês! 🔥","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics],{type:"text/calendar"})); a.download = "lembrete-frances.ics"; a.click();
  toast("📅 Abra o arquivo baixado para adicionar o lembrete diário ao calendário.");
}

/* --- Sequência em risco (à noite, sem estudo hoje) --- */
setTimeout(()=>{
  const h = new Date().getHours(), st = streakAlive();
  if(h >= 18 && st > 0 && !(S.days[today()]>0)) toast(`🔥 Sua sequência de <b>${st} dia(s)</b> está em risco! Faça o desafio do dia.`);
}, 1500);
