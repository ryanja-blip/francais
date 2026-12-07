/* ===== Produção oral no formato dos exames ===== */
const ORAL_CHECKS = [
 "Respondi exatamente ao que a tarefa pedia",
 "Falei durante (quase) todo o tempo previsto",
 "Organizei a fala: introdução, desenvolvimento, conclusão",
 "Usei conectores (d'abord, ensuite, cependant, donc…)",
 "Dei exemplos concretos",
 "Usei o registro adequado (tu/vous)",
 "Variei o vocabulário e os tempos verbais",
 "Mantive um ritmo regular, sem hesitar muito",
];
let OR = null;
const fmtT = s => `${Math.floor(s/60)}:${String(Math.max(0,s)%60).padStart(2,"0")}`;
function vOral(arg){
  if(arg!==undefined && DATA.oral[+arg]) return oralTask(+arg);
  const groups = {};
  DATA.oral.forEach((t,i)=>{ (groups[t.exam]=groups[t.exam]||[]).push([t,i]); });
  $("#view").innerHTML = `<h1>🎤 Produção oral</h1>
  <p class="sub">Simule a prova oral: leia a tarefa, prepare-se com o cronômetro oficial, fale enquanto o site grava sua voz e transcreve o que você disse. No fim você ouve a gravação, vê estatísticas (palavras por minuto, conectores, hesitações) e pode copiar um pedido de correção para o Claude.</p>
  ${SR?"":`<div class="card" style="margin-bottom:14px">⚠️ A transcrição automática funciona no Chrome e no Edge. Neste navegador você ainda pode gravar e ouvir a sua voz.</div>`}
  ${Object.entries(groups).map(([ex,arr])=>`<h3>${ex}</h3><div class="grid">${arr.map(([t,i])=>`<a class="card" href="#/oral/${i}"><span class="tag">${t.lvl}</span><span class="tag">${t.prep?`prep. ${fmtT(t.prep)}`:"sem preparação"}</span><span class="tag">fala ${fmtT(t.talk)}</span><h3>${esc(t.title)}</h3><p>${esc(t.task.slice(0,100))}…</p></a>`).join("")}</div>`).join("")}
  ${(S.orals||[]).length?`<h2 style="margin-top:26px">Suas produções (${S.orals.length})</h2><div class="card"><table>${S.orals.slice().reverse().map(o=>`<tr><td>${o.date}</td><td><b>${esc(o.title)}</b><br><span class="sub">${esc(o.exam)}</span></td><td>${o.words} palavras · ${o.wpm} p/min</td><td><details><summary>ver</summary><div class="passage">${esc(o.text||"(sem transcrição)")}</div></details></td></tr>`).join("")}</table></div>`:""}`;
}
function oralTask(i){
  const t = DATA.oral[i];
  OR = {i, t, stage:"ready", final:"", interim:"", start:0, timer:null, rec:null, chunks:[], audioUrl:null, checks:new Set(), recog:null, spoken:0};
  drawOral();
}
function drawOral(){
  const {t, stage} = OR;
  const head = `<p><a href="#/oral" onclick="oralCleanup()">← Tarefas</a></p>
   <div class="card"><span class="tag">${t.exam}</span><span class="tag">${t.lvl}</span><h2 style="margin:.3em 0">${esc(t.title)}</h2><p style="font-size:1.08rem">${esc(t.task)}</p>
   <details><summary>Frases úteis</summary><div class="chips" style="margin-top:8px">${t.tips.map(x=>`<span class="chip">${esc(x)}</span>`).join("")}</div></details></div>`;
  let body = "";
  if(stage==="ready") body = `<div class="card" style="margin-top:12px;text-align:center">
     <p>${t.prep?`Preparação: <b>${fmtT(t.prep)}</b> · `:""}Fala: <b>${fmtT(t.talk)}</b></p>
     <div class="actions" style="justify-content:center">${t.prep?`<button class="btn" onclick="oralPrep()">⏱ Começar a preparação</button>`:""}<button class="btn red" onclick="oralTalk()">🎙️ ${t.prep?"Pular e falar agora":"Começar a falar"}</button></div>
     <p class="sub" style="font-size:.85rem">O navegador vai pedir permissão para usar o microfone. A gravação fica só no seu aparelho.</p>
     ${MOBILE && SR?`<label class="check" style="justify-content:center"><input type="checkbox" ${S.oralRecord?"checked":""} onchange="S.oralRecord=this.checked;save()">Gravar o áudio em vez de transcrever (no celular não dá para fazer os dois ao mesmo tempo)</label>`:""}</div>`;
  if(stage==="prep") body = `<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><b>📝 Preparação</b><span class="timer" id="otimer"></span></div>
     <textarea class="answer" id="onotes" style="min-height:160px;margin-top:10px" placeholder="Anote palavras-chave e o plano (no exame você pode usar rascunho)…">${esc(OR.notes||"")}</textarea>
     <div class="actions"><button class="btn red" onclick="OR.notes=$('#onotes').value;oralTalk()">🎙️ Estou pronto, começar a falar</button></div></div>`;
  if(stage==="talk") body = `<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><b class="rec-dot">🔴 Gravando</b><span class="timer" id="otimer"></span></div>
     ${OR.notes?`<details><summary>Suas anotações</summary><div class="passage">${esc(OR.notes)}</div></details>`:""}
     <div class="passage" id="olive" style="min-height:120px">${SR?"<span class='sub'>Comece a falar… a transcrição aparece aqui.</span>":"<span class='sub'>Transcrição indisponível neste navegador; a gravação continua.</span>"}</div>
     <div class="actions"><button class="btn green" onclick="oralStop()">⏹ Terminar</button></div></div>`;
  if(stage==="done") body = oralResult();
  $("#view").innerHTML = head + body;
  if(stage==="talk") updLive();
}
function tickOral(total, onEnd){
  clearInterval(OR.timer); OR.start = Date.now();
  const f = ()=>{ const el=$("#otimer"); if(!el || !OR){ clearInterval(OR&&OR.timer); return; }
    const left = total - Math.round((Date.now()-OR.start)/1000);
    el.textContent = left>=0 ? `⏱ ${fmtT(left)}` : `⏱ +${fmtT(-left)}`; el.classList.toggle("low", left<30);
    if(left===0 && onEnd){ onEnd(); } };
  f(); OR.timer = setInterval(f, 500);
}
function oralPrep(){ OR.stage="prep"; drawOral(); tickOral(OR.t.prep, ()=>{ toast("⏰ Fim da preparação: hora de falar!"); sfx("level"); OR.notes=$("#onotes")?$("#onotes").value:OR.notes; oralTalk(); }); }
async function oralTalk(){
  stopSpeak(); OR.stage="talk"; OR.final=""; OR.interim=""; drawOral(); sfx("ok");
  tickOral(OR.t.talk, ()=>{ toast("⏰ Tempo previsto atingido. Conclua sua ideia e termine."); });
  // gravação (no celular, gravar e transcrever ao mesmo tempo disputa o microfone: lá priorizamos a transcrição)
  OR.recordOnly = !SR; OR.transcribeOnly = SR && MOBILE && !S.oralRecord;
  if(!OR.transcribeOnly) try{
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    OR.stream = stream; OR.chunks = [];
    const mt = ["audio/mp4","audio/webm;codecs=opus","audio/webm"].find(t=>window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
    OR.rec = mt ? new MediaRecorder(stream,{mimeType:mt}) : new MediaRecorder(stream);
    OR.rec.ondataavailable = e => { if(e.data.size) OR.chunks.push(e.data); };
    OR.rec.onstop = () => { OR.audioUrl = URL.createObjectURL(new Blob(OR.chunks, {type: OR.rec.mimeType || "audio/webm"})); stream.getTracks().forEach(x=>x.stop()); if(OR.stage==="done") drawOral(); };
    OR.rec.start();
  }catch(e){ toast("🎙️ Não consegui acessar o microfone. Verifique a permissão do navegador."); }
  // transcrição
  if(SR){
    const r = new SR(); r.lang="fr-FR"; r.continuous=true; r.interimResults=true;
    r.onresult = e => { let interim=""; for(let k=e.resultIndex;k<e.results.length;k++){ const tr=e.results[k][0].transcript; if(e.results[k].isFinal) OR.final += tr.trim()+" "; else interim += tr; } OR.interim = interim; updLive(); };
    r.onend = () => { if(OR && OR.stage==="talk"){ try{ r.start(); }catch(e){} } };
    r.onerror = e => { if(e.error==="no-speech"||e.error==="aborted") return; const el=$("#olive"); if(el) el.innerHTML = `<span class="sub">⚠️ ${micError(e.error)}</span>`; };
    OR.recog = r; try{ r.start(); }catch(e){}
  }
}
function updLive(){ const el=$("#olive"); if(el && (OR.final||OR.interim)) el.innerHTML = esc(OR.final)+`<span class="sub">${esc(OR.interim)}</span>`; }
function oralStop(){
  OR.spoken = Math.max(1, Math.round((Date.now()-OR.start)/1000));
  OR.stage = "done"; clearInterval(OR.timer);
  if(OR.interim){ OR.final += OR.interim; OR.interim=""; }
  try{ OR.recog && OR.recog.stop(); }catch(e){}
  try{ OR.rec && OR.rec.state!=="inactive" ? OR.rec.stop() : null; }catch(e){}
  sfx("level"); drawOral();
}
function oralStats(text){
  const words = countWords(text), wpm = Math.round(words / (OR.spoken/60));
  const nt = " "+norm(text)+" ";
  const conn = Object.values(DATA.connectors).flat().filter(c=>nt.includes(" "+norm(c)+" "));
  const fill = DATA.fillers.reduce((n,f)=>n + (nt.split(" "+f+" ").length-1), 0);
  return {words, wpm, conn:[...new Set(conn)], fill};
}
function oralResult(){
  const text = OR.final.trim(), st = oralStats(text), t = OR.t;
  const pct = Math.min(100, Math.round(OR.spoken/t.talk*100));
  const tips = [];
  if(OR.spoken < t.talk*0.7) tips.push(`⏳ Você falou ${fmtT(OR.spoken)} de ${fmtT(t.talk)} previstos. Desenvolva mais: exemplos, causas e consequências.`);
  if(text && st.wpm < 70) tips.push("🐢 Ritmo lento (menos de 70 palavras/min). Faça shadowing para ganhar fluidez.");
  if(text && st.conn.length < 3) tips.push("🔗 Poucos conectores. Estruture com « d'abord, ensuite, cependant, donc, enfin ».");
  if(st.fill >= 5) tips.push(`🤔 ${st.fill} hesitações (« euh », « ben », « du coup »…). Prefira pausas curtas e silenciosas.`);
  return `<div class="card" style="margin-top:12px">
    <h3 style="margin-top:0">Resultado</h3>
    ${OR.audioUrl?`<audio controls playsinline src="${OR.audioUrl}" style="width:100%"></audio>`:`<p class="sub">${OR.rec?"Processando a gravação…":OR.transcribeOnly?"No celular ficou só a transcrição (marque « Gravar o áudio » antes de começar para ouvir sua voz).":"(sem gravação)"}</p>`}
    <div class="kpis" style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0">
      <div class="kpi"><b>${fmtT(OR.spoken)}</b>falados (${pct}%)</div>
      <div class="kpi"><b>${st.words}</b>palavras</div>
      <div class="kpi"><b>${text?st.wpm:"–"}</b>palavras/min</div>
      <div class="kpi"><b>${st.conn.length}</b>conectores</div>
      <div class="kpi"><b>${st.fill}</b>hesitações</div>
    </div>
    <p class="sub" style="margin-bottom:4px">Transcrição (corrija o que o reconhecimento entendeu errado):</p>
    <textarea class="answer" id="otext" style="min-height:140px">${esc(text)}</textarea>
    ${tips.length?`<div style="margin-top:10px">${tips.map(x=>`<p style="margin:6px 0">${x}</p>`).join("")}</div>`:""}
    ${st.conn.length?`<p class="sub">Conectores usados: ${st.conn.map(c=>`<span class="chip on">${esc(c)}</span>`).join(" ")}</p>`:""}
    <details open><summary>Autoavaliação (+5 XP cada)</summary>${ORAL_CHECKS.map((c,k)=>`<label class="check"><input type="checkbox" ${OR.checks.has(k)?"checked":""} onchange="this.checked?OR.checks.add(${k}):OR.checks.delete(${k})">${c}</label>`).join("")}</details>
    <div class="actions">
      <button class="btn ghost" onclick="oralTask(${OR.i})">↻ Refazer</button>
      <button class="btn ghost" onclick="copyOral()">📋 Copiar pedido de correção</button>
      <button class="btn green" onclick="saveOral(event)">Concluir ✓</button>
    </div></div>`;
}
function oralPrompt(){
  const t = OR.t, text = ($("#otext")||{}).value || OR.final;
  return `Você é um examinador oficial do ${t.exam} (nível ${t.lvl}). Avalie minha produção ORAL em francês. Abaixo está a transcrição automática da minha fala (pode conter erros de reconhecimento de voz; não penalize a ortografia).

TAREFA: ${t.title} — ${t.task}
Tempo previsto: ${fmtT(t.talk)} · Tempo que falei: ${fmtT(OR.spoken)}

TRANSCRIÇÃO:
"""
${text}
"""

Responda em português:
1. Nota estimada pela grade oficial de produção oral do ${t.exam}, critério a critério.
2. Erros de gramática, vocabulário e registro: trecho → correção → explicação.
3. Uma versão modelo do que um candidato nota máxima diria (em francês).
4. 5 expressões ou estruturas para eu usar na próxima vez.
5. Perguntas que o examinador provavelmente faria em seguida, para eu treinar.`;
}
function copyOral(){
  navigator.clipboard.writeText(oralPrompt()).then(()=>toast("📋 Copiado! Cole numa conversa com o Claude."),()=>toast("Não consegui copiar."));
}
function saveOral(evt){
  const text = ($("#otext")||{}).value || OR.final, st = oralStats(text);
  const xp = 20 + Math.min(40, Math.round(st.words/5)) + OR.checks.size*5;
  S.orals = S.orals || []; S.orals.push({date:today(), title:OR.t.title, exam:OR.t.exam, words:st.words, wpm:text?st.wpm:0, text});
  if(S.orals.length>60) S.orals.shift();
  S.types.oral = 1; recordSkill("po", OR.spoken >= OR.t.talk*0.7); questBump("oral");
  addXP(xp, evt); confetti();
  toast(`🎤 Produção oral salva! +${xp} XP`);
  oralCleanup(); go("#/oral");
}
function oralCleanup(){
  if(!OR) return; clearInterval(OR.timer);
  const st = OR.stage; OR.stage = "closed";
  try{ OR.recog && OR.recog.abort(); }catch(e){}
  try{ OR.rec && OR.rec.state!=="inactive" && OR.rec.stop(); }catch(e){}
  try{ OR.stream && OR.stream.getTracks().forEach(x=>x.stop()); }catch(e){}
}
window.addEventListener("hashchange", ()=>{ if(OR && !location.hash.startsWith("#/oral/")) oralCleanup(); });
