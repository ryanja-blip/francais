/* ===== Ateliê de conjugação: trilha, mapa de domínio e 7 modos de jogo =====
   Cada forma (verbo × tempo × pessoa) tem sua própria caixa de repetição espaçada (S.cj).
   Formas novas aparecem primeiro em reconhecimento (escolher, certo/errado) e, conforme você acerta,
   passam a exigir produção (digitar, frase de contexto, detetive): dificuldade desejável. */
const CJ_DAYS = [0,1,3,7,16,35];
const cjKey = (v,tk,pi) => v+"|"+tk+"|"+pi;
const cjForm = (v,tk,pi) => DATA.verbs[v][tk].split(",")[pi];
const cjPlain = f => f.replace(/\(e\)|\(s\)/g,"");
function cjUpdate(v,tk,pi,score){
  const k = cjKey(v,tk,pi), c = S.cj[k] || {b:0,n:0,ok:0};
  c.n++;
  if(score===1){ c.ok++; c.b = Math.min(5, c.b+1); }
  else if(score>0) c.b = Math.max(1, Math.min(c.b, 2));
  else c.b = 0;
  c.due = addDays(CJ_DAYS[c.b]); S.cj[k] = c;
}
const cjCell = (v,tk,pi) => S.cj[cjKey(v,tk,pi)];
const cjM = (v,tk,pi) => { const c = cjCell(v,tk,pi); return c ? Math.min(c.b,4)/4 : 0; };
function cjStats(cells){
  let seen = 0, sum = 0;
  cells.forEach(([v,tk,pi])=>{ const c = cjCell(v,tk,pi); if(c){ seen++; sum += Math.min(c.b,4)/4; } });
  const avg = cells.length ? sum/cells.length : 0;
  return {seen, avg, stars: avg>=.9?3:avg>=.6?2:avg>=.25?1:0};
}
const cjCells = (verbs, tks) => verbs.flatMap(v=>tks.flatMap(tk=>[0,1,2,3,4,5].map(pi=>[v,tk,pi])));
const unitCells = u => cjCells(u.verbs, [u.tk]);
const starsHtml = n => "★".repeat(n)+"<span style='opacity:.3'>"+"★".repeat(3-n)+"</span>";
const cjDue = () => Object.entries(S.cj).filter(([k,c])=>c.due<=today() && c.b<5).map(([k])=>{ const [v,tk,pi] = k.split("|"); return [v,tk,+pi]; }).filter(([v,tk])=>DATA.verbs[v] && DATA.verbs[v][tk]);
// primeira lição que ainda não tem 2 estrelas
function cjFrontier(){
  const i = DATA.cjUnits.findIndex(u=>cjStats(unitCells(u)).stars<2);
  return i<0 ? DATA.cjUnits.length-1 : i;
}
function cjPool(){
  if(S.cjTk && S.cjTk!=="trilha") return cjCells(Object.keys(DATA.verbs), [S.cjTk]);
  const f = cjFrontier();
  return DATA.cjUnits.slice(0, f+1).flatMap(unitCells);
}
// escolhe formas: vencidas (mais fracas primeiro) > novas > resto
function cjPick(pool, n){
  const t = today(), due = [], fresh = [], rest = [];
  shuffle(pool).forEach(c=>{ const s = cjCell(...c); (!s ? fresh : s.due<=t ? due : rest).push(c); });
  due.sort((a,b)=>cjCell(...a).b - cjCell(...b).b);
  rest.sort((a,b)=>cjCell(...a).b - cjCell(...b).b);
  const out = [...due, ...fresh.slice(0, Math.max(4, n - due.length)), ...rest];
  return out.slice(0, n);
}

/* --- Pronomes e textos --- */
function cjPerson(pi){ const ps = DATA.persons[pi].split("/"); return ps[Math.floor(Math.random()*ps.length)]; }
const cjPron = (p, form) => pronoun(p, cjPlain(form)).replace("il/elle","il");
const cjFull = (p, form) => cjPron(p, form) + cjPlain(form);
function cjSay(text){ if(S.cjAuto!==false && audioUnlocked) setTimeout(()=>speak(text, 0.85), 250); }
const sayBtn = t => `<button class="btn ghost sm" onclick="speak(${esc(JSON.stringify(t))},0.85)">🔊 ${esc(t)}</button>`;
const tName = tk => DATA.tenses[tk].name;
const cjTipShort = tk => `<details class="cjtip"><summary>📐 Ver a regra do ${esc(tName(tk))}</summary>${DATA.cjTips[tk].rule}<br>${DATA.cjTips[tk].memo}</details>`;
// formas parecidas que servem de alternativas erradas (outras pessoas, outros tempos, auxiliar trocado)
function cjDistractors(v, tk, pi){
  const ans = norm(cjPlain(cjForm(v,tk,pi))), seen = new Set([ans]), out = [];
  const add = f => { const x = cjPlain(f), k = norm(x); if(!seen.has(k)){ seen.add(k); out.push(x); } };
  const others = shuffle([0,1,2,3,4,5].filter(k=>k!==pi)).map(k=>cjForm(v,tk,k));
  const tenses = shuffle(Object.keys(DATA.tenses).filter(k=>k!==tk)).map(k=>cjForm(v,k,pi));
  if(tk==="pc"){
    const m = cjPlain(cjForm(v,tk,pi)).match(/^(\S+) (.+)$/);
    const wrongAux = DATA.verbs[v].aux==="être" ? ["ai","as","a","avons","avez","ont"][pi] : ["suis","es","est","sommes","êtes","sont"][pi];
    if(m && !/^(me|te|se|nous|vous|t'|s')/.test(m[1]+" ")) add(wrongAux+" "+m[2]);
  }
  [others[0], tenses[0], others[1], tenses[1], others[2], tenses[2], others[3]].forEach(f=>f && add(f));
  return out;
}

/* --- Formatos de questão --- */
function cjBase(v,tk,pi,extra){
  const form = cjForm(v,tk,pi), p = cjPerson(pi), full = cjFull(p, form);
  return Object.assign({skill:"gram", cj:[v,tk,pi], xpMult:1.2, reviewHtml:`${esc(v)} · ${esc(tName(tk))} · ${esc(p)}`,
    after: sayBtn(full), afterWrong: cjTipShort(tk), _p:p, _full:full,
    onGrade: s=>{ cjUpdate(v,tk,pi,s); cjSay(full); }}, extra||{});
}
const verbLabel = v => `<b>${esc(v)}</b> <span class="sub">(${esc(DATA.verbs[v].pt)})</span>`;
const queP = (p, form, tk) => tk==="subjonctif" ? (/^[aeiouéèh]/i.test(cjPron(p,form)) || /^(il|elle|ils|elles)\b/.test(p) ? "qu'" : "que ") : "";
function cjQ(v,tk,pi,fmt){
  const form = cjForm(v,tk,pi);
  if(fmt==="mcq"){
    const q = cjBase(v,tk,pi), opts = [cjPlain(form), ...cjDistractors(v,tk,pi).slice(0,3)];
    return Object.assign(q, {kind:"mcq", title:`🧩 Escolha a forma · ${tName(tk)}`,
      promptHtml:`${verbLabel(v)}<br><span class="cjline">${esc(queP(q._p,form,tk))}${esc(cjPron(q._p,form))}<span class="blank">&nbsp;</span></span>`, prompt:`${v} — ${tName(tk)} — ${q._p}`, options:opts, answer:0, xpMult:1});
  }
  if(fmt==="tf"){
    const q = cjBase(v,tk,pi), truth = Math.random()<.5, d = cjDistractors(v,tk,pi)[0];
    const shown = truth || !d ? cjPlain(form) : d, real = truth || !d;
    return Object.assign(q, {kind:"mcq", title:`✅❌ Certo ou errado? · ${tName(tk)}`,
      promptHtml:`${verbLabel(v)} no <b>${esc(tName(tk))}</b><br><span class="cjline big">${esc(queP(q._p,shown,tk))}${esc(cjPron(q._p,shown))}${esc(shown)}</span>`, prompt:`${q._p} ${shown}`,
      options:["✅ Certo","❌ Errado"], answer: real?0:1, _shuffled:true, xpMult:.8,
      after: real ? q.after : `Correto: ${q.after}`});
  }
  if(fmt==="tense"){
    const q = cjBase(v,tk,pi), plain = norm(cjPlain(form));
    const alts = shuffle(Object.keys(DATA.tenses).filter(k=>k!==tk && norm(cjPlain(cjForm(v,k,pi)))!==plain)).slice(0,3);
    if(alts.length<2) return cjQ(v,tk,pi,"mcq");
    return Object.assign(q, {kind:"mcq", title:"🕵️ Detetive do tempo",
      promptHtml:`Em que tempo está <span class="cjline big">${esc(queP(q._p,form,tk))}${esc(q._full)}</span>? <span class="sub">(${esc(v)})</span>`, prompt:q._full,
      options:[tName(tk), ...alts.map(tName)], answer:0, xpMult:1});
  }
  if(fmt==="ctx"){
    const q = cjBase(v,tk,pi), mk = DATA.cjMarkers[tk][Math.floor(Math.random()*DATA.cjMarkers[tk].length)];
    let pron = cjPron(q._p, form);
    let lead = mk+" ";
    if(/que$/.test(mk) && (/^[aeiouéèh]/i.test(pron) || /^(il|elle|ils|elles)\b/.test(q._p))) lead = mk.replace(/que$/,"qu'");
    const obj = DATA.cjObj[v] || "";
    return Object.assign(q, {kind:"type", title:"📅 Qual tempo? Complete a frase", rev:{t:"c",v,tk,pi},
      promptHtml:`<span class="cjline">${esc(lead)}${esc(pron)}<span class="blank">&nbsp;</span> <span class="sub">(${esc(v)})</span> ${esc(obj)}.</span>`,
      prompt:`${mk} ${q._p} … (${v}) ${obj}`, answers:[form], match:conjMatch, placeholder:"só o verbo conjugado", xpMult:1.6,
      after: q.after + `<div class="sub" style="margin-top:4px">« ${esc(mk)} » pede o <b>${esc(tName(tk))}</b>.</div>`,
      onGrade: s=>{ cjUpdate(v,tk,pi,s); cjSay(`${lead}${pron}${cjPlain(form)} ${obj}`); }});
  }
  // digitar
  const q = cjBase(v,tk,pi);
  return Object.assign(q, {kind:"type", title:`✍️ Escreva · ${tName(tk)}`, rev:{t:"c",v,tk,pi},
    promptHtml:`${verbLabel(v)}<br><span class="cjline">${esc(queP(q._p,form,tk))}${esc(cjPron(q._p,form))}<span class="blank">&nbsp;</span></span>`,
    prompt:`${v} — ${tName(tk)} — ${q._p}`, answers:[form], match:conjMatch, placeholder:"só a forma verbal", xpMult:1.5});
}
function cjTableQ(v,tk){
  return {kind:"table", skill:"gram", title:`📋 Tabela completa · ${tName(tk)}`, xpMult:3, cjTable:[v,tk],
    promptHtml:`${verbLabel(v)} no <b>${esc(tName(tk))}</b>`, prompt:`${v} — ${tName(tk)}`, reviewHtml:`${esc(v)} · ${esc(tName(tk))} (tabela)`,
    rows:[0,1,2,3,4,5].map(pi=>{ const f = cjForm(v,tk,pi), p = DATA.persons[pi].split("/")[0]; return {label:(tk==="subjonctif"?queP(p,f,tk):"")+cjPron(p,f).trim(), answer:f, pi}; }),
    afterWrong: cjTipShort(tk),
    onRows: res=>res.forEach((s,pi)=>cjUpdate(v,tk,pi,s))};
}
// formato conforme o domínio: reconhecer primeiro, produzir depois
function cjAuto(v,tk,pi){
  const c = cjCell(v,tk,pi), b = c ? c.b : -1, r = Math.random();
  if(b<0) return cjQ(v,tk,pi, r<.7?"mcq":"tf");
  if(b===0) return cjQ(v,tk,pi, r<.5?"mcq":"type");
  if(b<=2) return cjQ(v,tk,pi, r<.55?"type":r<.85?"ctx":"mcq");
  return cjQ(v,tk,pi, r<.4?"type":r<.75?"ctx":"tense");
}

/* --- Sessões --- */
function cjEnd(extraHtml){
  return P => {
    const due = cjDue().length;
    return `${extraHtml?extraHtml():""}<p class="sub">🧠 ${Object.keys(S.cj).length} formas no seu caderno de verbos · ${due?`<b>${due}</b> para revisar agora`:"as erradas voltam amanhã"}.</p>`;
  };
}
function cjRun(title, questions, opts){
  runSession(Object.assign({title, type:"conj", questions, again:"#/conjugacao", onFinish:cjEnd()}, opts||{}));
}
function cjDaily(){
  const due = shuffle(cjDue()).slice(0,8);
  const fresh = cjPick(cjPool().filter(c=>!due.some(d=>d.join()===c.join())), 12-due.length);
  cjRun("Treino do dia · verbos", shuffle([...due, ...fresh]).map(c=>cjAuto(...c)));
}
function cjMode(fmt){
  const pool = cjPool();
  if(fmt==="tf") return cjRun("Certo ou errado", cjPick(pool, 40).map(c=>cjQ(...c,"tf")), {timer:60, xpMult:1.3});
  if(fmt==="flash") return cjRun("Relâmpago", cjPick(pool, 30).map(c=>cjQ(...c, Math.random()<.5?"mcq":"type")), {timer:150, xpMult:1.5});
  if(fmt==="table"){
    const pairs = [...new Set(cjPick(pool, 40).map(([v,tk])=>v+"|"+tk))].slice(0,3).map(s=>s.split("|"));
    return cjRun("Tabela completa", pairs.map(([v,tk])=>cjTableQ(v,tk)));
  }
  if(fmt==="tense" || fmt==="ctx"){
    // estes formatos comparam tempos: usa todos os tempos liberados
    const tks = Object.keys(DATA.tenses).filter(k=>LEVELS.indexOf(DATA.tenses[k].lvl)<=Math.max(1,LEVELS.indexOf(S.level)));
    const vs = [...new Set(pool.map(c=>c[0]))];
    const p2 = S.cjTk && S.cjTk!=="trilha" ? pool : cjCells(vs, tks);
    return cjRun(fmt==="ctx"?"Qual tempo?":"Detetive do tempo", cjPick(p2, 10).map(c=>cjQ(...c,fmt)));
  }
  cjRun(fmt==="mcq"?"Escolha a forma":"Escreva", cjPick(pool, 12).map(c=>cjQ(...c,fmt)));
}
function cjUnitRun(i){
  const u = DATA.cjUnits[i], cells = unitCells(u);
  const weak = u.verbs.filter(v=>cjStats(cjCells([v],[u.tk])).avg<.6);
  const tables = (weak.length?weak:u.verbs).slice(0,2).map(v=>cjTableQ(v,u.tk));
  const qs = cjPick(cells, 8).map(c=>cjAuto(...c));
  runSession({title:"Lição: "+u.name, type:"conj", questions:[...qs.slice(0,4), tables[0], ...qs.slice(4), tables[1]].filter(Boolean), again:"#/conjugacao/u"+i,
    onFinish:cjEnd(()=>{ const st = cjStats(cells); return `<div class="card" style="margin-bottom:12px"><b>${esc(u.name)}</b> <span class="stars">${starsHtml(st.stars)}</span><div class="bar" style="margin-top:6px"><div style="width:${Math.round(st.avg*100)}%"></div></div><p class="sub" style="margin:6px 0 0">${st.stars>=2?"Lição dominada! A próxima foi liberada na trilha.":"Repita amanhã para ganhar estrelas: a memória se fixa com intervalos."}</p></div>`; })});
}
function cjVerbRun(v){
  const tks = Object.keys(DATA.tenses).filter(k=>LEVELS.indexOf(DATA.tenses[k].lvl)<=Math.max(1,LEVELS.indexOf(S.level)));
  cjRun("Verbo: "+v, cjPick(cjCells([v],tks), 10).map(c=>cjAuto(...c)), {again:"#/conjugacao/v:"+encodeURIComponent(v)});
}

/* --- Tabela com terminações destacadas --- */
function cjTableHtml(v, tk, withMastery){
  const forms = [0,1,2,3,4,5].map(pi=>cjPlain(cjForm(v,tk,pi)));
  let pre = forms[0]; forms.forEach(f=>{ while(!f.startsWith(pre)) pre = pre.slice(0,-1); });
  const simple = tk!=="pc" && pre.length>=2 && !/ /.test(pre);
  return `<table class="cjtable">${forms.map((f,pi)=>{
    const p = DATA.persons[pi].split("/")[0], raw = cjForm(v,tk,pi), pr = (tk==="subjonctif"?queP(p,raw,tk):"")+cjPron(p,raw);
    let fh = esc(f);
    if(simple) fh = `${esc(f.slice(0,pre.length))}<b class="end">${esc(f.slice(pre.length))}</b>`;
    else if(tk==="pc"){ const m = raw.match(/^((?:me |te |se |nous |vous |t'|s')?[^ ']+) (.+)$/); if(m) fh = `<b class="aux">${esc(m[1])}</b> ${esc(m[2])}`; }
    const m = withMastery ? cjM(v,tk,pi) : null;
    return `<tr${m!==null?` style="--m:${m}"`:""} class="${m!==null?"mrow2":""}"><td class="sub">${esc(pr.trim())}</td><td>${fh}</td><td><button class="btn ghost sm" aria-label="Ouvir" onclick="speak(${esc(JSON.stringify(cjFull(p,raw)))},0.8)">🔊</button></td></tr>`; }).join("")}</table>`;
}

/* --- Páginas --- */
function vConj(arg){
  if(arg && /^u\d+$/.test(arg)) return vCjUnit(+arg.slice(1));
  if(arg && arg.startsWith("v:") && DATA.verbs[arg.slice(2)]) return vCjVerb(arg.slice(2));
  const f = cjFrontier(), due = cjDue().length, total = Object.keys(S.cj).length;
  const strong = Object.values(S.cj).filter(c=>c.b>=3).length;
  const sel = S.cjTk || "trilha";
  const chip = (k,l) => `<button class="${sel===k?"on":""}" onclick="S.cjTk='${k}';save();route()">${l}</button>`;
  const modes = [
   ["mcq","🧩","Escolha a forma","4 opções, sem digitar. Ideal no celular."],
   ["type","✍️","Escreva","Produzir a forma é o que mais fixa."],
   ["ctx","📅","Qual tempo?","« Hier », « demain »… a frase diz o tempo."],
   ["tense","🕵️","Detetive do tempo","Reconheça o tempo de uma forma."],
   ["tf","✅","Certo ou errado","60 segundos. Quantas você acerta?"],
   ["flash","⚡","Relâmpago","2 min 30, XP ×1,5."],
   ["table","📋","Tabela completa","As 6 pessoas de uma vez. XP ×3."],
  ];
  const mapVerbs = [...new Set(DATA.cjUnits.flatMap(u=>u.verbs))];
  const tks = Object.keys(DATA.tenses);
  $("#view").innerHTML = `<h1>🔁 Ateliê de conjugação</h1>
  <p class="sub">Uma trilha curta, lição por lição, e cada forma que você erra volta no dia certo até grudar. ${total?`Você já treinou <b>${total}</b> formas e domina <b>${strong}</b>.`:"Comece pelo treino do dia: leva 3 minutos."}</p>
  <div class="card cjhero">
    <div><div class="qtitle">🧠 Treino do dia</div>
    <h2 style="margin:.2em 0">${due?`${due} forma${due>1?"s":""} para revisar`:"Formas novas te esperando"}</h2>
    <p class="sub" style="margin:0">12 questões: primeiro as que você errou, depois a lição <b>${esc(DATA.cjUnits[f].name)}</b>. Começa fácil (escolher) e fica difícil (escrever) conforme você acerta.</p></div>
    <button class="btn green" style="font-size:1.1rem" onclick="cjDaily()">▶ Começar</button>
  </div>

  <h2>🗺️ Trilha</h2>
  <div class="cjpath">${DATA.cjUnits.map((u,i)=>{ const st = cjStats(unitCells(u)); const cur = i===f;
    return `<a class="card cjunit ${cur?"cur":""} ${i>f+1?"later":""}" href="#/conjugacao/u${i}"><span class="num">${i+1}</span><div><b>${esc(u.name)}</b><div class="sub">${esc(tName(u.tk))} · ${u.verbs.length} verbo${u.verbs.length>1?"s":""}</div></div><span class="stars">${cur&&!st.seen?"▶ comece aqui":starsHtml(st.stars)}</span></a>`; }).join("")}</div>

  <h2>🎮 Jogos rápidos</h2>
  <div class="levelpick cjchips">${chip("trilha","Minha trilha")}${tks.map(k=>chip(k,tName(k))).join("")}</div>
  <p class="sub" style="margin-top:-4px">${sel==="trilha"?`Usa os verbos das lições 1 a ${f+1}.`:`Todos os ${Object.keys(DATA.verbs).length} verbos no ${esc(tName(sel))}.`}</p>
  <div class="grid">${modes.map(([k,ico,n,d])=>`<a class="card" href="#" onclick="event.preventDefault();cjMode('${k}')"><div class="ico">${ico}</div><h3>${n}</h3><p>${d}</p></a>`).join("")}</div>

  <h2>🧭 Mapa de domínio</h2>
  <p class="sub">Cada quadrado é um verbo num tempo: quanto mais verde, mais você domina. Toque num verbo para ver e treinar.</p>
  <div class="card" style="overflow-x:auto;padding:10px"><table class="cjmap"><tr><th></th>${tks.map(k=>`<th title="${esc(tName(k))}">${DATA.cjTips[k].ico}<br><small>${esc(tName(k).split(" ")[0])}</small></th>`).join("")}</tr>
  ${mapVerbs.map(v=>`<tr><td><a href="#/conjugacao/v:${encodeURIComponent(v)}">${esc(v)}</a></td>${tks.map(k=>{ const st = cjStats(cjCells([v],[k])); return `<td><span class="cjdot" style="--m:${st.avg}" title="${esc(v)} · ${esc(tName(k))}: ${Math.round(st.avg*100)}%">${st.seen?"":"·"}</span></td>`; }).join("")}</tr>`).join("")}</table></div>

  <h2>📐 Regras de bolso</h2>
  ${tks.map(k=>`<details class="card cjrule"><summary>${DATA.cjTips[k].ico} <b>${esc(tName(k))}</b></summary><p>${DATA.cjTips[k].rule}</p><p>${DATA.cjTips[k].memo}</p></details>`).join("")}
  <label class="check" style="margin-top:14px"><input type="checkbox" ${S.cjAuto!==false?"checked":""} onchange="S.cjAuto=this.checked;save()"> 🔊 Falar a forma certa depois de cada resposta (liga o som à escrita)</label>`;
}
function vCjUnit(i){
  const u = DATA.cjUnits[i]; if(!u) return go("#/conjugacao");
  const st = cjStats(unitCells(u)), tip = DATA.cjTips[u.tk];
  $("#view").innerHTML = `<p><a href="#/conjugacao">← Ateliê de conjugação</a></p>
  <h1>${tip.ico} Lição ${i+1}: ${esc(u.name)}</h1>
  <p class="sub">${esc(tName(u.tk))} · ${esc(u.why)} <span class="stars">${starsHtml(st.stars)}</span></p>
  <div class="card cjrule" style="margin-bottom:14px"><p style="margin-top:0">${tip.rule}</p><p style="margin-bottom:0">${tip.memo}</p></div>
  <div class="actions" style="margin-bottom:12px"><button class="btn green" onclick="cjUnitRun(${i})">▶ Praticar esta lição</button></div>
  <p class="sub">Leia as tabelas em voz alta (🔊 para ouvir). As <b class="end">terminações</b> estão destacadas: elas são o padrão a memorizar.</p>
  <div class="cjgrid">${u.verbs.map(v=>`<div class="card"><h3 style="margin:0 0 6px">${esc(v)} <span class="sub">(${esc(DATA.verbs[v].pt)})</span></h3>${cjTableHtml(v,u.tk,true)}</div>`).join("")}</div>
  <div class="actions" style="justify-content:center;margin-top:16px">
    <button class="btn green" style="font-size:1.1rem" onclick="cjUnitRun(${i})">▶ Praticar esta lição (≈ 3 min)</button>
    ${DATA.cjUnits[i+1]?`<button class="btn ghost" onclick="go('#/conjugacao/u${i+1}')">Próxima lição →</button>`:""}</div>`;
}
function vCjVerb(v){
  const d = DATA.verbs[v], tks = Object.keys(DATA.tenses);
  $("#view").innerHTML = `<p><a href="#/conjugacao">← Ateliê de conjugação</a></p>
  <h1>${esc(v)} <span class="sub" style="font-size:1rem">(${esc(d.pt)})</span></h1>
  <p class="sub">${d.g==="irr"?"Irregular":"Regular em -"+d.g} · passé composé com <b>${esc(d.aux)}</b>. O fundo de cada linha fica verde conforme você domina a forma.</p>
  <div class="actions" style="margin-bottom:12px"><button class="btn green" onclick="cjVerbRun('${esc(v)}')">▶ Treinar ${esc(v)}</button></div>
  <div class="cjgrid">${tks.map(k=>`<div class="card"><h3 style="margin:0 0 6px">${DATA.cjTips[k].ico} ${esc(tName(k))} <span class="tag">${DATA.tenses[k].lvl}</span></h3>${cjTableHtml(v,k,true)}</div>`).join("")}</div>`;
}

/* --- Tipo de questão "tabela" no player --- */
let lastAns = null;
document.addEventListener("focusin", e=>{ if(e.target.classList && e.target.classList.contains("answer")) lastAns = e.target; });
function renderTableQ(q){
  return `<div class="cjfill">${q.rows.map((r,k)=>`<label class="cjrowin"><span>${esc(r.label)}</span><input class="answer" id="tb${k}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="${k<5?"next":"done"}"></label>`).join("")}</div>
    <div class="accents">${ACCENTS.slice(0,11).map(a=>`<button onclick="insAccent('${a}')">${a}</button>`).join("")}</div>
    <div class="actions"><button class="btn ghost" onclick="answerTable(true,event)">Não sei</button><button class="btn green" onclick="answerTable(false,event)">Verificar</button></div>`;
}
function bindTableQ(){
  const ins = [...document.querySelectorAll(".cjfill input")];
  ins.forEach((el,k)=>el.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); e.stopPropagation(); if(P.answered) nextQ(); else if(k<5) ins[k+1].focus(); else answerTable(false,e); } }));
  if(!MOBILE && ins[0]) ins[0].focus();
}
function answerTable(giveUp, evt){
  if(P.answered) return;
  const q = P.q, res = q.rows.map((r,k)=>{
    const el = $("#tb"+k), val = giveUp ? "" : el.value;
    el.disabled = true;
    const s = !val.trim() ? 0 : conjMatch(val, r.answer, false) ? 1 : conjMatch(val, r.answer, true) ? .5 : 0;
    el.classList.add(s===1?"okin":s?"mehin":"koin");
    if(s<1) el.insertAdjacentHTML("afterend", `<span class="fix">${esc(cjPlain(r.answer))}</span>`);
    return s;
  });
  if(q.onRows) q.onRows(res);
  const good = res.filter(s=>s===1).length, sum = res.reduce((a,b)=>a+b,0);
  const score = good===6 ? 1 : sum>=4 ? .5 : 0;
  grade(score, evt, score===1 ? "" : `${good}/6 certas. As correções estão na tabela acima.`);
  cjSay(q.rows.map((r,k)=>cjFull(DATA.persons[k].split("/")[0], r.answer)).join(". "));
}
