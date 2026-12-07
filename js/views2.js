/* ===== Produção escrita, simulado, guia, perfil ===== */
const STOP = new Set("le la les un une des de du et à au aux en est que qui pour pas ne il elle ils elles je tu nous vous on ce cette ces son sa ses mon ma mes ton ta tes leur leurs dans sur avec par plus mais ou se sont être avoir fait très bien aussi comme tout tous".split(" "));
const CHECKS = [
 "Respeitei a consigna: tipo de texto, destinatário e todos os pontos pedidos",
 "Respeitei o número de palavras",
 "Organizei em parágrafos (introdução, desenvolvimento, conclusão)",
 "Usei conectores variados para ligar as ideias",
 "Variei o vocabulário (evitei repetições)",
 "Revisei concordâncias de gênero/número e particípios",
 "Revisei tempos verbais e conjugações",
 "Revisei acentos, ortografia e pontuação",
 "Usei o registro adequado (tu/vous, fórmulas de carta)",
];
let W = null;
function vWriting(arg){
  if(arg!==undefined && DATA.writing[+arg]) return writingEditor(+arg);
  const groups = {};
  DATA.writing.forEach((w,i)=>{ (groups[w.exam] = groups[w.exam]||[]).push([w,i]); });
  const order = Object.keys(groups);
  $("#view").innerHTML = `<h1>✍️ Produção escrita</h1><p class="sub">Propostas no formato real dos exames, com cronômetro, contador de palavras, detector de conectores e autoavaliação pela grade do DELF. No fim, copie um pedido de correção pronto para colar no Claude.</p>
  ${order.map(ex=>`<h3>${ex}</h3><div class="grid">${groups[ex].map(([w,i])=>`<a class="card" href="#/escrita/${i}"><span class="tag">${w.lvl}</span><span class="tag">${w.min}–${w.max} palavras</span><span class="tag">${w.time} min</span><h3>${esc(w.title)}</h3><p>${esc(w.task.slice(0,110))}…</p>${S.drafts[i]?`<p>📝 rascunho salvo</p>`:""}</a>`).join("")}</div>`).join("")}
  ${S.writings.length?`<h2 style="margin-top:28px">Seus textos (${S.writings.length})</h2><div class="card"><table>${S.writings.slice().reverse().map((w,k)=>`<tr><td>${w.date}</td><td><b>${esc(w.title)}</b><br><span class="sub">${esc(w.exam)}</span></td><td>${w.words} palavras</td><td><details><summary>ver</summary><div class="passage">${esc(w.text)}</div></details></td></tr>`).join("")}</table></div>`:""}`;
}
function writingEditor(i){
  const w = DATA.writing[i];
  W = {i, w, start:null, timer:null, checks:new Set()};
  const conn = Object.entries(DATA.connectors).map(([k,arr])=>`<div style="margin:6px 0"><small class="sub">${k}</small><div class="chips">${arr.map(c=>`<span class="chip" data-c="${esc(c)}">${esc(c)}</span>`).join("")}</div></div>`).join("");
  $("#view").innerHTML = `<p><a href="#/escrita">← Propostas</a></p>
  <div class="wgrid">
   <div>
    <div class="card"><span class="tag">${w.exam}</span><span class="tag">${w.lvl}</span><h2 style="margin:.3em 0">${esc(w.title)}</h2><p>${esc(w.task)}</p>
      <p class="sub">${w.min}–${w.max} palavras · ${w.time} min sugeridos</p></div>
    <div style="margin-top:12px">
      <textarea class="answer" id="wtext" placeholder="Écrivez votre texte ici…" spellcheck="false">${esc(S.drafts[i]||"")}</textarea>
      <div class="accents">${ACCENTS.map(a=>`<button onclick="insW('${a}')">${a}</button>`).join("")}</div>
      <div class="meter"><span id="wcount"></span><span id="wstats"></span><span class="timer" id="wtimer"></span></div>
      <div class="actions">
        <button class="btn ghost" id="wstart" onclick="startWTimer()">⏱ Iniciar cronômetro</button>
        <button class="btn ghost" onclick="copyCorrection()">📋 Copiar pedido de correção</button>
        <button class="btn green" onclick="submitWriting(event)">Concluir texto ✓</button>
      </div>
    </div>
    <div class="card" style="margin-top:12px" id="wtips"></div>
   </div>
   <div>
    <div class="card"><b>Conectores</b> <span class="sub">(acendem quando usados)</span>${conn}</div>
    <div class="card" style="margin-top:12px"><b>Fórmulas úteis</b>${Object.entries(DATA.formules).map(([k,a])=>`<details><summary>${k}</summary>${a.map(x=>`<div class="sub" style="margin:4px 0">${esc(x)}</div>`).join("")}</details>`).join("")}</div>
    <div class="card" style="margin-top:12px"><b>Autoavaliação</b><p class="sub">Marque com honestidade antes de concluir (+5 XP cada).</p>${CHECKS.map((c,k)=>`<label class="check"><input type="checkbox" onchange="this.checked?W.checks.add(${k}):W.checks.delete(${k})">${c}</label>`).join("")}</div>
   </div>
  </div>`;
  const ta = $("#wtext");
  ta.addEventListener("input", analyzeW);
  analyzeW();
}
function insW(a){ const el=$("#wtext"); const s=el.selectionStart; el.value=el.value.slice(0,s)+a+el.value.slice(el.selectionEnd); el.focus(); el.selectionStart=el.selectionEnd=s+a.length; analyzeW(); }
const countWords = t => t.trim() ? t.trim().split(/\s+/).filter(x=>/[\p{L}\d]/u.test(x)).length : 0;
function analyzeW(){
  if(!W) return;
  const t = $("#wtext").value, w = W.w, n = countWords(t);
  S.drafts[W.i] = t; save();
  const c = $("#wcount");
  c.innerHTML = `<b style="color:${n<w.min?"var(--muted)":n<=w.max?"var(--vert)":"var(--or)"}">${n}</b> / ${w.min}–${w.max} palavras`;
  const sents = t.split(/[.!?…]+/).filter(s=>s.trim().length>2);
  const toks = norm(t).split(" ").filter(x=>x.length>1);
  const uniq = new Set(toks).size;
  $("#wstats").textContent = `${sents.length} frases · média ${sents.length?Math.round(n/sents.length):0} palavras/frase · variedade ${toks.length?Math.round(uniq/toks.length*100):0}%`;
  const nt = " "+norm(t)+" ";
  let used = 0;
  document.querySelectorAll(".chip[data-c]").forEach(ch=>{ const on = nt.includes(" "+norm(ch.dataset.c)+" "); ch.classList.toggle("on",on); if(on) used++; });
  // dicas
  const freq = {}; toks.forEach(x=>{ if(x.length>3 && !STOP.has(x)) freq[x]=(freq[x]||0)+1; });
  const rep = Object.entries(freq).filter(([,v])=>v>=3).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const tips = [];
  if(n < w.min) tips.push(`📏 Faltam <b>${w.min-n}</b> palavras para o mínimo. No DELF, abaixo do mínimo você perde pontos.`);
  if(n > w.max*1.1) tips.push("✂️ Você passou bastante do máximo. Seja mais conciso.");
  if(n>40 && used<3) tips.push("🔗 Use mais conectores (cependant, de plus, par conséquent…) para ganhar pontos em coerência.");
  if(rep.length) tips.push("🔁 Palavras repetidas: "+rep.map(([k,v])=>`<b>${esc(k)}</b> (${v}×)`).join(", ")+". Procure sinônimos.");
  if(sents.length && n/sents.length > 30) tips.push("📐 Frases longas demais: divida algumas para ganhar clareza.");
  if(/lettre|écrivez au|écrivez à|courrier/i.test(w.task) && /formelle|maire|directeur|journal/i.test(w.task) && n>20 && !/madame|monsieur/i.test(t)) tips.push("✉️ Carta formal: comece com « Madame, Monsieur, » e termine com uma fórmula de polidez.");
  if(/\btu\b/i.test(t) && /formelle|maire|directeur|journal/i.test(w.task)) tips.push("🎩 Registro formal: prefira « vous » a « tu ».");
  if(LEVELS.indexOf(w.lvl)>=2 && n>80 && !/(que je|qu'il|qu'elle|que nous|que vous|qu'ils) \S+(e|es|ent|ions|iez)\b/i.test(t) && !/il faut que|bien que|pour que|avant que/i.test(t)) tips.push("🌟 Nível "+w.lvl+": mostre estruturas variadas (subjuntivo com « il faut que / bien que », condicional, relativos « dont / où »).");
  $("#wtips").innerHTML = `<b>Dicas automáticas</b>${tips.length?tips.map(x=>`<p style="margin:6px 0">${x}</p>`).join(""):`<p class="sub">Continue escrevendo… as dicas aparecem aqui.</p>`}`;
}
function startWTimer(){
  if(W.timer){ clearInterval(W.timer); W.timer=null; $("#wstart").textContent="⏱ Reiniciar cronômetro"; return; }
  W.start = Date.now(); $("#wstart").textContent="⏸ Parar";
  const tot = W.w.time*60;
  W.timer = setInterval(()=>{
    const el = $("#wtimer"); if(!el){ clearInterval(W.timer); return; }
    const left = tot - Math.round((Date.now()-W.start)/1000);
    el.textContent = left>=0 ? `⏱ ${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}` : `⏱ +${Math.floor(-left/60)}:${String(-left%60).padStart(2,"0")} (tempo esgotado)`;
    el.classList.toggle("low", left<120);
  }, 500);
}
function correctionPrompt(){
  const w = W.w, t = $("#wtext").value.trim();
  return `Você é um examinador oficial do ${w.exam} (nível ${w.lvl}). Corrija minha produção escrita em francês.

CONSIGNA: ${w.task}
(${w.min}–${w.max} palavras)

MEU TEXTO (${countWords(t)} palavras):
"""
${t}
"""

Por favor, responda em português:
1. Nota estimada segundo a grade oficial do ${w.exam} (detalhe cada critério).
2. Lista de TODOS os erros: trecho original → correção → explicação curta.
3. Versão corrigida completa do texto.
4. Uma versão reescrita de nível ${LEVELS[Math.min(5,LEVELS.indexOf(w.lvl)+1)]} para eu ver como subir de nível.
5. 5 expressões ou conectores que eu deveria aprender a partir deste texto.`;
}
function copyCorrection(){
  if(countWords($("#wtext").value)<5){ toast("Escreva o texto primeiro 😉"); return; }
  const txt = correctionPrompt();
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(()=>toast("📋 Copiado! Cole numa conversa com o Claude para receber a correção."),()=>{
    const ta=document.createElement("textarea"); ta.value=txt; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast("📋 Copiado!");
  });
}
function submitWriting(evt){
  const t = $("#wtext").value.trim(), n = countWords(t), w = W.w;
  if(n < Math.min(20, w.min/2)){ toast("Escreva um pouco mais antes de concluir ✍️"); return; }
  const xp = Math.max(10, Math.round(Math.min(n, w.max)/3)) + W.checks.size*5 + (n>=w.min && n<=w.max*1.1 ? 20 : 0);
  S.writings.push({date:today(), title:w.title, exam:w.exam, words:n, text:t});
  if(S.writings.length>60) S.writings.shift();
  delete S.drafts[W.i]; S.types.write=1; recordSkill("pe", n>=w.min); questBump("write");
  addXP(xp, evt); confetti(); sfx("level");
  if(W.timer) clearInterval(W.timer);
  $("#view").innerHTML = `<div class="player"><div class="card result"><div class="big">✍️</div><h2>Texto concluído! +${xp} XP</h2>
   <p>${n} palavras · ${W.checks.size}/${CHECKS.length} critérios marcados</p>
   <p class="sub">Para uma correção detalhada (nota pela grade oficial, erros explicados e versão corrigida), copie o pedido e cole numa conversa com o Claude.</p>
   <div class="actions" style="justify-content:center"><button class="btn ghost" onclick="go('#/escrita')">Outras propostas</button><button class="btn" id="cpy">📋 Copiar pedido de correção</button></div></div></div>`;
  const prompt = `Você é um examinador oficial do ${w.exam} (nível ${w.lvl}). Corrija minha produção escrita em francês.\n\nCONSIGNA: ${w.task}\n(${w.min}–${w.max} palavras)\n\nMEU TEXTO (${n} palavras):\n"""\n${t}\n"""\n\nResponda em português: 1) nota estimada pela grade oficial, critério a critério; 2) todos os erros (original → correção → explicação); 3) versão corrigida; 4) versão de nível superior; 5) 5 expressões para aprender.`;
  $("#cpy").onclick = ()=>{ navigator.clipboard.writeText(prompt).then(()=>toast("📋 Copiado!")); };
  W = null;
}

/* --- Simulado adaptativo --- */
function examPool(lvl){
  const g = DATA.grammar[lvl].map((x,k)=>({id:"g"+lvl+k, mk:()=>grammarQ(lvl,k)}));
  const r = DATA.reading.map((t,ti)=>[t,ti]).filter(([t])=>t.lvl===lvl).flatMap(([t,ti])=>t.q.map((_,k)=>({id:"r"+ti+"_"+k, mk:()=>textQ(false,ti,k)})));
  const l = DATA.listening.map((t,ti)=>[t,ti]).filter(([t])=>t.lvl===lvl).flatMap(([t,ti])=>t.q.map((_,k)=>({id:"l"+ti+"_"+k, mk:()=>Object.assign(textQ(true,ti,k),{autoplay:true})})));
  return [...g, ...r, ...l];
}
function vExam(){
  const last = S.exams.slice(-5).reverse();
  $("#view").innerHTML = `<h1>🎓 Simulado adaptativo</h1>
  <p class="sub">Inspirado no TCF: as questões ficam mais difíceis quando você acerta e mais fáceis quando erra. 20 questões mistas (estruturas, leitura e escuta), 30 minutos. No final você recebe uma estimativa de nível CECR e de pontuação (escala 100–699). É um treino indicativo, não uma nota oficial.</p>
  <div class="card"><button class="btn" onclick="startExam()">Começar o simulado</button></div>
  ${last.length?`<h3>Últimos resultados</h3><div class="card"><table><tr><th>Data</th><th>Nível estimado</th><th>Pontuação</th><th>Acertos</th></tr>${last.map(e=>`<tr><td>${e.date}</td><td><b>${e.level}</b></td><td>≈ ${e.score}</td><td>${e.acc}%</td></tr>`).join("")}</table></div>`:""}`;
}
function startExam(){
  const used = new Set();
  let cur = 2; // começa no B1
  const hist = [];
  runSession({title:"Simulado adaptativo", type:"exam", count:20, timer:30*60, again:"#/simulado",
    next(){
      let li = cur, pool;
      for(let d=0; d<6; d++){ // procura nível com questões disponíveis
        for(const cand of [cur+d, cur-d]){ if(cand<0||cand>5) continue; pool = examPool(LEVELS[cand]).filter(x=>!used.has(x.id)); if(pool.length){ li=cand; break; } }
        if(pool && pool.length) break;
      }
      const it = pool[Math.floor(Math.random()*pool.length)]; used.add(it.id);
      const q = it.mk(); q.lvl = LEVELS[li]; q.xpMult = 1 + li*0.2;
      q.onGrade = s => { hist.push({li, ok:s===1}); cur = Math.max(0, Math.min(5, cur + (s===1?1:-1))); };
      return q;
    },
    onFinish(Pp){
      if(hist.length < 8) return `<p>Responda pelo menos 8 questões para obter uma estimativa.</p>`;
      const tail = hist.slice(-12);
      const e = Math.max(0, Math.min(5.99, tail.reduce((s,h)=>s+h.li+(h.ok?0.6:-0.4),0)/tail.length));
      const lvl = LEVELS[Math.floor(e)], score = Math.max(100, Math.min(699, Math.round(100+e*100)));
      const acc = Math.round(hist.filter(h=>h.ok).length/hist.length*100);
      S.exams.push({date:today(), level:lvl, score, acc}); save(); checkAch();
      return `<div class="card" style="background:var(--bg)"><div class="qtitle">Estimativa</div><div style="font-size:2.6rem;font-weight:900">${lvl}</div><p>≈ <b>${score}</b> pontos na escala 100–699 (referência TCF/TEF)</p>
       <p class="sub">${lvl===S.level?"Seu nível de estudo parece bem calibrado.":`Dica: ajuste seu nível de estudo no topo da página para <b>${lvl}</b>.`}</p>
       ${lvl!==S.level?`<button class="btn sm" onclick="S.level='${lvl}';save();renderTop();toast('Nível de estudo: ${lvl}')">Estudar no nível ${lvl}</button>`:""}</div>`;
    }});
}

/* --- Guia dos exames --- */
function vGuide(){
  $("#view").innerHTML = `<h1>🎓 Exames</h1>
  <div class="grid" style="margin-bottom:22px">
    <a class="card" href="#/simulado"><div class="ico">📊</div><h3>Simulado adaptativo</h3><p>20 questões, 30 min: estima seu nível e sua pontuação.</p></a>
    <a class="card" href="#/escrita"><div class="ico">✍️</div><h3>Produção escrita</h3><p>Propostas no formato de cada exame, com cronômetro.</p></a>
    <a class="card" href="#/oral"><div class="ico">🎤</div><h3>Produção oral</h3><p>Preparação cronometrada, gravação da sua voz e transcrição.</p></a>
    <a class="card" href="#guia" onclick="event.preventDefault();document.getElementById('guia').scrollIntoView({behavior:'smooth'})"><div class="ico">🗺️</div><h3>Guia dos exames</h3><p>Formato, duração e estratégias.</p></a>
  </div>
  <h2 id="guia">🗺️ Guia dos exames de francês</h2>
  <p class="sub">Resumo para orientar seus estudos. Durações e formatos são indicativos e mudam de tempos em tempos: confirme sempre no site oficial antes de se inscrever.</p>
  <div class="grid">
   <div class="card"><h3>🇫🇷 DELF / DALF</h3><p><b>Diplomas</b> do Ministério da Educação francês, <b>válidos para sempre</b>. Um exame por nível: DELF A1, A2, B1, B2; DALF C1, C2. Quatro competências, cada uma sobre 25 pontos. Aprovação: 50/100, com mínimo de 5/25 em cada prova.</p></div>
   <div class="card"><h3>📊 TCF</h3><p><b>Teste</b> de nível (France Éducation international), resultado de A1 a C2 numa escala de 100 a 699, <b>válido por 2 anos</b>. Versões: Tout Public, Canada, Québec, IRN (nacionalidade/residência), DAP (universidade).</p></div>
   <div class="card"><h3>🍁 TEF</h3><p><b>Teste</b> da CCI Paris Île-de-France, pontuação 0–699 por prova com equivalência CECR e NCLC (Canadá), <b>válido por 2 anos</b>. Versões: TEF Canada, TEFAQ (Québec), TEF IRN, TEF Études.</p></div>
  </div>

  <h2 style="margin-top:26px">DELF / DALF</h2>
  <div class="card" style="overflow-x:auto"><table>
   <tr><th>Nível</th><th>Provas coletivas (CO + CE + PE)</th><th>Produção escrita</th><th>Produção oral</th></tr>
   <tr><td><b>A1</b></td><td>≈ 1h20</td><td>Formulário + mensagem curta (≈ 40 palavras)</td><td>5–7 min (entrevista, troca de informações, diálogo simulado)</td></tr>
   <tr><td><b>A2</b></td><td>≈ 1h40</td><td>2 textos curtos: relato e carta/mensagem (≈ 60–80 palavras cada)</td><td>6–8 min</td></tr>
   <tr><td><b>B1</b></td><td>≈ 1h45</td><td>Texto de opinião: ensaio, carta ou artigo (≈ 160 palavras mín.)</td><td>≈ 15 min (entrevista, exercício em interação, monólogo sobre um documento)</td></tr>
   <tr><td><b>B2</b></td><td>≈ 2h30</td><td>Texto argumentado: carta formal, artigo, ensaio (≈ 250 palavras mín.)</td><td>≈ 20 min + 30 min de preparação (defender um ponto de vista a partir de um documento)</td></tr>
   <tr><td><b>C1</b></td><td>≈ 4h (CO, CE, PE)</td><td>Síntese de documentos (≈ 220 palavras) + ensaio argumentado (≈ 250 palavras)</td><td>≈ 30 min + 1h de preparação (exposé a partir de um dossiê)</td></tr>
   <tr><td><b>C2</b></td><td>CO+PO juntas; CE+PE ≈ 3h30</td><td>Texto estruturado (artigo, editorial, carta…) de ≈ 700 palavras a partir de um dossiê</td><td>Exposé e debate a partir de um documento oral</td></tr>
  </table></div>

  <h2 style="margin-top:26px">TCF Tout Public</h2>
  <div class="card" style="overflow-x:auto"><table>
   <tr><th>Prova</th><th>Formato</th><th>Duração</th></tr>
   <tr><td>Compreensão oral</td><td>29 questões de múltipla escolha, dificuldade crescente</td><td>25 min</td></tr>
   <tr><td>Domínio das estruturas da língua</td><td>18 questões (gramática e léxico)</td><td>15 min</td></tr>
   <tr><td>Compreensão escrita</td><td>29 questões, dificuldade crescente</td><td>45 min</td></tr>
   <tr><td>Expressão escrita (opcional)</td><td>3 tarefas: mensagem (60–120 palavras), artigo/relato (120–150), comparar dois pontos de vista e opinar (120–180)</td><td>60 min</td></tr>
   <tr><td>Expressão oral (opcional)</td><td>3 tarefas: entrevista dirigida, exercício em interação, expressão de um ponto de vista</td><td>12 min</td></tr>
  </table><p class="sub">No TCF Canada e TCF Québec, as provas de expressão fazem parte do exame.</p></div>

  <h2 style="margin-top:26px">TEF Canada</h2>
  <div class="card" style="overflow-x:auto"><table>
   <tr><th>Prova</th><th>Formato</th><th>Duração</th></tr>
   <tr><td>Compreensão escrita</td><td>40 questões</td><td>60 min</td></tr>
   <tr><td>Compreensão oral</td><td>40 questões</td><td>40 min</td></tr>
   <tr><td>Expressão escrita</td><td>Seção A: continuar um artigo (80 palavras mín.) · Seção B: dar e justificar seu ponto de vista (200 palavras mín.)</td><td>60 min</td></tr>
   <tr><td>Expressão oral</td><td>Seção A: obter informações (5 min) · Seção B: argumentar para convencer (10 min)</td><td>15 min</td></tr>
  </table></div>

  <h2 style="margin-top:26px">Estratégias que valem para todos</h2>
  <div class="grid">
   <div class="card"><h3>🎧 Compreensão oral</h3><p>Leia as perguntas antes do áudio. Anote palavras-chave, números e horários. Desconfie das opções que repetem palavras exatas do áudio: muitas vezes são armadilhas.</p></div>
   <div class="card"><h3>📰 Compreensão escrita</h3><p>Identifique o tipo de documento, o autor e o objetivo. Procure sinônimos das perguntas no texto. No TCF, gerencie o tempo: as últimas questões valem mais.</p></div>
   <div class="card"><h3>✍️ Produção escrita</h3><p>Siga a consigna à risca (destinatário, registro, pontos pedidos). Faça um plano em 3 minutos. Use conectores e reserve 5 minutos para revisar acentos, concordâncias e particípios.</p></div>
   <div class="card"><h3>🗣️ Produção oral</h3><p>Tenha uma introdução pronta, estruture com « d'abord / ensuite / enfin ». Use o ditado e o modo escuta daqui e repita as frases em voz alta (shadowing).</p></div>
  </div>
  <p style="margin-top:18px">Sites oficiais: <a href="https://www.france-education-international.fr/diplome/delf-tout-public" target="_blank" rel="noopener">DELF/DALF</a> · <a href="https://www.france-education-international.fr/test/tcf-tout-public" target="_blank" rel="noopener">TCF</a> · <a href="https://www.lefrancaisdesaffaires.fr/" target="_blank" rel="noopener">TEF (Le français des affaires, CCI Paris)</a></p>`;
}

/* --- Perfil --- */
function vProfile(){
  const lv = playerLevel(S.xp);
  const days = Array.from({length:28},(_,k)=>{ const d=new Date(); d.setDate(d.getDate()-27+k); const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); const x=S.days[key]||0; return `<div class="${x>=S.goal?"l3":x>=S.goal/2?"l2":x>0?"l1":""}" title="${key}: ${x} XP"></div>`; }).join("");
  const skills = Object.keys(SKILLN).map(k=>{ const s=S.skills[k]||{ok:0,total:0}; const p=s.total?Math.round(s.ok/s.total*100):0; return `<div class="skillbar"><span>${SKILLN[k]}</span><div class="bar"><div style="width:${p}%"></div></div><b>${s.total?p+"%":"–"}</b></div><div class="sub" style="font-size:.8rem;margin:-6px 0 4px 158px">${s.total} respostas</div>`; }).join("");
  $("#view").innerHTML = `<h1>👤 Perfil</h1>
  <div class="grid">
    <div class="card"><div class="qtitle">Jogador</div><h2 style="margin:.2em 0">Nível ${lv}</h2><p>« ${title(lv)} » · ${S.xp} XP<br>Próximo nível em ${xpForLevel(lv+1)-S.xp} XP</p></div>
    <div class="card"><div class="qtitle">Sequência</div><h2 style="margin:.2em 0">🔥 ${streakAlive()} dia(s)</h2><p>Recorde: ${S.streak.best} · Sessões: ${S.sessions}</p></div>
    <div class="card"><div class="qtitle">Meta diária</div><div class="row" style="margin-top:8px">${[20,50,100,200].map(g=>`<button class="btn ${S.goal===g?"":"ghost"} sm" onclick="S.goal=${g};save();vProfile();renderTop()">${g} XP</button>`).join("")}</div><p class="sub">20 leve · 50 regular · 100 sério · 200 intenso</p></div>
  </div>
  <h3>🗺️ Domínio por nível</h3><div class="card">${masteryHtml()}</div>
  <h3>Últimos 28 dias</h3><div class="card"><div class="heat">${days}</div></div>
  <h3>Competências</h3><div class="card skillbars">${skills}</div>
  <h3>Conquistas (${Object.keys(S.ach).length}/${ACH.length})</h3>
  <div class="badges">${ACH.map(([id,e,n,d])=>`<div class="badge ${S.ach[id]?"":"locked"}"><div class="e">${e}</div><b>${n}</b><small>${d}</small></div>`).join("")}</div>
  <h3>Configurações e dados</h3>
  <div class="card"><div class="row" style="margin-bottom:12px">
    <label>🎯 Objetivo: <select class="lvl-select" onchange="S.target=this.value;save()">${["DELF / DALF","TCF","TEF (Canadá / Québec)","Aprender por prazer"].map(o=>`<option ${S.target===o?"selected":""}>${o}</option>`).join("")}</select></label>
    <label>📅 Data da prova: <input type="date" class="lvl-select" value="${S.examDate||""}" onchange="S.examDate=this.value||null;save()"></label>
  </div><div style="margin-bottom:12px">${voicePanel()}</div>
  <div class="row" style="margin-bottom:12px"><span>📅 Lembrete diário às</span><input type="time" id="remTime" class="lvl-select" value="19:00"><button class="btn ghost sm" onclick="downloadReminder()">Adicionar ao calendário</button></div>
  <details style="margin-bottom:12px"><summary>🔧 Diagnóstico de áudio</summary>${audioDiag()}</details><div class="row">
    <button class="btn ghost sm" onclick="S.sound=!S.sound;save();vProfile()">${S.sound?"🔊 Som ligado":"🔇 Som desligado"}</button>
    <button class="btn ghost sm" onclick="exportData()">⬇️ Exportar progresso</button>
    <label class="btn ghost sm">⬆️ Importar<input type="file" accept=".json" class="hidden" onchange="importData(this.files[0])"></label>
    <button class="btn red sm" onclick="if(confirm('Apagar todo o progresso? Isso não pode ser desfeito.')){localStorage.removeItem(KEY);load();go('#/')}">Zerar progresso</button>
  </div><p class="sub">O progresso fica no armazenamento local deste navegador. Exporte para levar a outro aparelho.</p></div>`;
}
function exportData(){
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:"application/json"}));
  a.download = "francais-progresso-"+today()+".json"; a.click();
}
function importData(f){
  if(!f) return;
  f.text().then(t=>{ try{ const d=JSON.parse(t); if(typeof d.xp!=="number") throw 0; localStorage.setItem(KEY, JSON.stringify(d)); load(); toast("✅ Progresso importado!"); route(); }catch(e){ toast("❌ Arquivo inválido."); } });
}

/* --- Por que funciona (resumo da pesquisa) --- */
function vMethod(){
  const items = [
   ["📌","Repetição espaçada + prática de recuperação","Lembrar ativamente (responder em vez de reler) e espaçar as revisões é das técnicas mais sólidas da psicologia cognitiva. Uma meta-análise encontrou efeito forte da recuperação espaçada sobre a massiva (g = 0,74).","Flashcards com caixas de Leitner e o caderno de erros, que traz de volta cada erro depois de 1, 3, 7 e 16 dias.",[["Latimier, Peyre & Ramus (2021), Educational Psychology Review","https://link.springer.com/10.1007/s10648-020-09572-8"]]],
   ["🔀","Prática intercalada (interleaving)","Misturar tópicos numa mesma sessão é mais difícil na hora, mas fixa melhor. Em quatro experimentos com espanhol e francês, alternar tempos verbais melhorou a conjugação uma semana depois.","Desafio do dia, conjugação e revisão misturam tempos, habilidades e níveis.",[["Pan et al. (2024), Interleaving enhances Romance language grammar learning","https://sciety.org/articles/activity/10.31234/osf.io/bnky8"]]],
   ["🎮","Gamificação que ensina","Meta-análises mostram efeito positivo moderado da gamificação sobre a aprendizagem (g ≈ 0,49) e a motivação (g ≈ 0,36). Os melhores resultados vêm quando mecânica (pontos, níveis), dinâmica (desafios, metas) e estética (narrativa, prazer) aparecem juntas, e quando o uso dura semanas.","XP com combo, níveis, missões diárias, baú das missões e baús surpresa (recompensa variável), e a viagem pelas cidades francófonas.",[["Sailer & Homner (2020), Educational Psychology Review","https://link.springer.com/article/10.1007/s10648-019-09498-w"],["Li, Ma & Shi (2023), Frontiers in Psychology","https://pmc.ncbi.nlm.nih.gov/articles/PMC10591086/"]]],
   ["🔥","Hábito diário e sequências","Dados do Duolingo: quem chega a 7 dias seguidos tem 3,6 vezes mais chance de concluir o curso. A proteção de sequência aumentou o número de alunos ativos sem incentivar faltas. O medo de perder a sequência ajuda a voltar no dia seguinte.","Sequência, meta diária ajustável, marcos comemorados e proteções 🧊 ganhas a cada 7 dias.",[["Duolingo Blog: How the streak builds habit","https://blog.duolingo.com/how-duolingo-streak-builds-habit"],["Duolingo Engineering: streaks","https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals"]]],
   ["🗣️","Shadowing","Repetir a fala de um nativo quase em simultâneo melhora a percepção dos sons, a prosódia e a compreensão oral, sobretudo do nível básico ao intermediário.","Modo Shadowing com reconhecimento de voz e velocidade 🐢.",[["Hamada, Shadowing: What is it? How to use it. Where will it go? (RELC Journal)","https://journals.sagepub.com/doi/10.1177/0033688218771380"]]],
   ["📖","Insumo compreensível e cobertura lexical","Para entender um texto sem ajuda é preciso conhecer cerca de 95 a 98% das palavras. Por isso vale começar pelas palavras mais frequentes e ler e ouvir muito material um pouco acima do seu nível.","Vocabulário por nível do CECR, textos A1–C2 e glossário: toque numa palavra sublinhada para ver a tradução sem sair do texto.",[["Schmitt, Cobb et al. (2015)","https://www.lextutor.ca/cover/papers/schmitt_cobb_etal_2015.pdf"],["Nation: How much input do you need to learn the most frequent 9,000 words?","https://core.ac.uk/download/323110087.pdf"]]],
   ["✍️","Produção + feedback","Escrever e falar obriga a notar lacunas que a leitura esconde. O feedback específico (o erro, a correção e o porquê) acelera a correção.","Correção palavra por palavra no ditado, explicação em cada questão e pedido de correção pela grade oficial para colar no Claude.",[]],
  ];
  $("#view").innerHTML = `<h1>🔬 Por que funciona</h1><p class="sub">Cada recurso do site se apoia em pesquisas sobre memória, aquisição de línguas e motivação. Resumo prático:</p>
  <div style="display:grid;gap:14px">${items.map(([e,t,ev,app,src])=>`<div class="card"><h3 style="margin-top:0">${e} ${t}</h3><p>${ev}</p><p><b>No site:</b> ${app}</p>${src.length?`<p class="sub" style="font-size:.85rem">Fontes: ${src.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(" · ")}</p>`:""}</div>`).join("")}</div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0">🧭 Rotina recomendada (20–30 min/dia)</h3><ol>
   <li><b>Revisão inteligente</b> (5 min): o que venceu hoje.</li>
   <li><b>Desafio do dia</b> (5 min): tudo misturado, com bônus.</li>
   <li><b>Um insumo</b> (10 min): uma escuta ou uma leitura do seu nível, depois 3 frases de shadowing.</li>
   <li><b>Uma produção</b> 2–3× por semana: um texto do seu exame-alvo, com correção pelo Claude.</li>
   <li><b>Simulado</b> a cada 2 semanas para recalibrar o nível.</li></ol></div>`;
}

function audioDiag(){
  const vs = frVoices(), ok = b => b ? "✅" : "❌";
  return `<table style="margin:8px 0">
   <tr><td>Síntese de voz</td><td>${ok("speechSynthesis" in window)}</td></tr>
   <tr><td>Vozes francesas no aparelho</td><td>${vs.length ? "✅ "+vs.length+" ("+esc(vs.slice(0,3).map(v=>v.name).join(", "))+")" : "❌ nenhuma: instale uma voz francesa"}</td></tr>
   <tr><td>Reconhecimento de voz (transcrição)</td><td>${ok(!!SR)}</td></tr>
   <tr><td>Gravação de áudio</td><td>${ok(!!(navigator.mediaDevices && window.MediaRecorder))}</td></tr>
   <tr><td>Aparelho</td><td class="sub" style="font-size:.8rem">${esc(navigator.userAgent.slice(0,120))}</td></tr></table>
   <div class="row"><button class="btn ghost sm" onclick="speak('Bonjour ! Si vous m\\'entendez, la voix fonctionne.');diagOut('▶️ Tocando a voz sintetizada…')">🔊 Testar voz</button>
   <button class="btn ghost sm" onclick="diagNative()">🎙️ Testar voz nativa</button>
   <button class="btn ghost sm" onclick="diagMic()">🎤 Testar microfone</button></div>
   <p id="diagOut" class="sub" style="margin-top:8px"></p>`;
}
function diagOut(t){ const el=$("#diagOut"); if(el) el.innerHTML = t; }
function diagNative(){
  const r = ACACHE["bonjour"];
  if(r){ playNative(r,"bonjour"); diagOut("▶️ Tocando gravação nativa de « bonjour » ("+esc(r.artist)+")."); return; }
  diagOut("Buscando gravação no Lingua Libre…");
  nativeAudio("bonjour").then(x=>diagOut(x ? "✅ Gravação encontrada. Toque em « Testar voz nativa » de novo para ouvir." : "❌ Não consegui acessar o Lingua Libre (Wikimedia) a partir deste aparelho/rede."));
}
function diagMic(){
  if(!SR){ diagOut("❌ Este navegador não tem reconhecimento de voz. Use o Chrome (Android) ou o Safari (iPhone, com Ditado ativado)."); return; }
  const r = new SR(); r.lang = "fr-FR";
  diagOut("🎤 Diga « bonjour »…");
  r.onresult = e => diagOut("✅ Entendi: « "+esc(e.results[0][0].transcript)+" »");
  r.onerror = e => diagOut("❌ "+micError(e.error)+" <span class='sub'>(erro: "+esc(e.error)+")</span>");
  try{ r.start(); }catch(e){ diagOut("❌ "+esc(e.message)); }
}
