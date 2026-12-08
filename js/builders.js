/* ===== Geradores de questões ===== */
const SRS_DAYS = [0,1,2,4,8,16,32];
const addDays = n => { const d=new Date(); d.setDate(d.getDate()+n); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
function srsUpdate(key, grade){ // grade: 0 errei, 1 difícil, 2 fácil
  const c = S.srs[key] || {box:0};
  c.box = grade===0 ? 0 : grade===1 ? Math.max(1,c.box) : Math.min(6, c.box+1);
  c.due = addDays(SRS_DAYS[c.box]); S.srs[key] = c;
}
const vkey = (lvl,w) => lvl+"|"+w[0];
function vocabPool(lvl){
  return DATA.vocab[lvl].map(w=>({w, lvl, key:vkey(lvl,w), st:S.srs[vkey(lvl,w)]}));
}
// prioriza: vencidas > novas > resto
function vocabPick(lvl, n){
  const pool = vocabPool(lvl), t = today();
  const due = shuffle(pool.filter(x=>x.st && x.st.due<=t));
  const fresh = shuffle(pool.filter(x=>!x.st));
  const rest = shuffle(pool.filter(x=>x.st && x.st.due>t));
  return [...due, ...fresh, ...rest].slice(0,n);
}
const frForms = fr => fr.replace(/\s*\((m|f)\.\)/g,"").split(/\s*\/\s*/).map(s=>s.trim());

function vocabQuestions(lvl, n){
  return vocabPick(lvl, n).map(({w})=>vocabQ(lvl,w));
}
function vocabQ(lvl, w){ const q = vocabQ0(lvl,w); q.lvl = lvl; return q; }
function vocabQ0(lvl, w){
  { const all = DATA.vocab[lvl], key = vkey(lvl,w);
    const others = pick(all.filter(x=>x!==w), 3);
    const r = Math.random(), onGrade = s => srsUpdate(key, s===1?2:s?1:0);
    const ex = `<span class="sub">Ex.: <i>${esc(w[2])}</i> <button class="btn ghost sm" onclick="speak(${esc(JSON.stringify(w[2]))})">🔊</button></span>`;
    if(r<.3) return {kind:"mcq", skill:"vocab", title:"Vocabulário · significado", promptHtml:`O que significa <b>« ${esc(w[0])} »</b>? <button class="btn ghost sm" aria-label="Ouvir" onclick="playWord(${esc(JSON.stringify(frForms(w[0])[0]))})">🔊</button>`, prompt:w[0], options:[w[1],...others.map(o=>o[1])], answer:0, after:ex, onGrade};
    if(r<.55) return {kind:"mcq", skill:"vocab", title:"Vocabulário · tradução", promptHtml:`Como se diz <b>« ${esc(w[1])} »</b> em francês?`, prompt:w[1], options:[w[0],...others.map(o=>o[0])], answer:0, after:ex, onGrade};
    if(r<.75) return {kind:"mcq", skill:"co", title:"Vocabulário · escuta", prompt:"Ouça e escolha o significado", audio:frForms(w[0])[0], audioWord:true, audioHint:"Ouça a palavra.", options:[w[1],...others.map(o=>o[1])], answer:0, after:`<b>${esc(w[0])}</b> — ${ex}`, reviewHtml:esc(w[0]), onGrade};
    return {kind:"type", skill:"vocab", title:"Vocabulário · escreva", promptHtml:`Escreva em francês: <b>« ${esc(w[1])} »</b>`, prompt:w[1], answers:frForms(w[0]), placeholder:"ex.: la maison", after:ex, onGrade, xpMult:1.5};
  }
}

function grammarQuestions(lvl, n){
  const i = LEVELS.indexOf(lvl);
  const main = DATA.grammar[lvl].map((g,k)=>[lvl,k]);
  const lower = i>0 ? DATA.grammar[LEVELS[i-1]].map((g,k)=>[LEVELS[i-1],k]) : [];
  const sel = [...pick(main, Math.min(main.length, Math.ceil(n*.75))), ...pick(lower, Math.floor(n*.25))];
  return shuffle(sel).slice(0,n).map(([l,k])=>grammarQ(l,k));
}
function grammarQ(l,k){
  const g = DATA.grammar[l][k];
  return {kind:"mcq", skill:"gram", lvl:l, title:"Estruturas da língua", promptHtml:esc(g[0]).replace("___",'<span class="blank">&nbsp;</span>'), prompt:g[0], options:[...g[1]], answer:g[2], expl:g[3], rev:{t:"g",l,k}};
}
function textQ(listening, ti, k){
  const t = (listening?DATA.listening:DATA.reading)[ti], q = t.q[k];
  return {kind:"mcq", skill:listening?"co":"ce", lvl:t.lvl, title:(listening?"Compreensão oral · ":"Compreensão escrita · ")+t.title,
    passage: listening ? null : t.text, gloss: !listening, audio: listening ? t.text : null, autoplay: listening && k===0,
    prompt:q[0], options:[...q[1]], answer:q[2], expl:q[3], rev:{t:listening?"l":"r",ti,k}};
}
function textQuestions(t, listening){
  const ti = (listening?DATA.listening:DATA.reading).indexOf(t);
  return t.q.map((_,k)=>textQ(listening, ti, k));
}
function dicteeQ(l,k){
  const s = DATA.sentences[l][k];
  return {lvl:l, kind:"type", skill:"co", title:"Ditado", prompt:"Escreva exatamente o que você ouve.", audio:s[0], audioHint:"Ouça, escreva com acentos e pontuação. 🐢 = devagar.", answers:[s[0]], diff:true, xpMult:2,
    placeholder:"Escreva a frase…", after:`🇧🇷 ${esc(s[1])}`, reviewHtml:"Ditado", rev:{t:"d",l,k}, onGrade:sc=>{ if(sc===1) S.dictPerfect++; }};
}
function scrambleQ(l,k){
  const s = DATA.sentences[l][k];
  return {lvl:l, kind:"scramble", skill:"pe", title:"Monte a frase", promptHtml:`🇧🇷 ${esc(s[1])}`, prompt:s[1], words:s[0].split(" "), answer:s[0], xpMult:1.5, rev:{t:"s",l,k},
    after:`<button class="btn ghost sm" onclick="speak(${esc(JSON.stringify(s[0]))})">🔊 Ouvir a frase</button>`};
}
function shadowQ(l,k){
  const s = DATA.sentences[l][k];
  return {lvl:l, kind:"speak", skill:"po", title:"Shadowing · repita em voz alta", promptHtml:`<span style="font-size:1.15rem">${esc(s[0])}</span><br><span class="sub">🇧🇷 ${esc(s[1])}</span>`, prompt:s[0], audio:s[0], answers:[s[0]], xpMult:1.5, rev:{t:"p",l,k},
    audioHint:"Ouça e repita junto, imitando o ritmo e a entonação."};
}
const idxs = (arr,n) => pick(arr.map((_,k)=>k), n);
const dicteeQuestions = (lvl,n) => idxs(DATA.sentences[lvl],n).map(k=>dicteeQ(lvl,k));
const scrambleQuestions = (lvl,n) => idxs(DATA.sentences[lvl],n).map(k=>scrambleQ(lvl,k));
const shadowQuestions = (lvl,n) => idxs(DATA.sentences[lvl],n).map(k=>shadowQ(lvl,k));

/* Conjugação */
const PRON_RE = /^(j'|(je|tu|il|elle|on|nous|vous|ils|elles)\s+)/i;
function conjMatch(val, expected, loose){
  const f = x => loose ? strip(norm(x)) : norm(x);
  const vals = [f(val), f(val).replace(PRON_RE,"")];
  // aceita "allé(e)" → allé / allée ; "allé(e)s" → allés / allées
  const variants = [expected, expected.replace(/\(e\)/g,""), expected.replace(/\(e\)/g,"e")].map(x=>x.replace(/\(s\)/g,""))
    .concat([expected.replace(/\(e\)/g,"").replace(/\(s\)/g,"s"), expected.replace(/\(e\)/g,"e").replace(/\(s\)/g,"s")]);
  variants.push(expected);
  return variants.some(x => { const e = f(x); return vals.includes(e); });
}
function pronoun(p, form){
  if(p==="je" && /^[aeéèêiîoôuûh]/i.test(form) && !/^(me|te|se) /.test(form)) return "j'";
  return p+" ";
}
function conjQuestions(lvl, n){
  const tenses = Object.entries(DATA.tenses).filter(([k,t])=>LEVELS.indexOf(t.lvl)<=Math.max(1,LEVELS.indexOf(lvl)));
  const verbs = Object.keys(DATA.verbs);
  return Array.from({length:n},()=>conjQ(verbs[Math.floor(Math.random()*verbs.length)], tenses[Math.floor(Math.random()*tenses.length)][0], Math.floor(Math.random()*6)));
}
function conjQ(v, tk, pi){
  { const t = DATA.tenses[tk], form = DATA.verbs[v][tk].split(",")[pi];
    const ps = DATA.persons[pi].split("/"), p = ps[Math.floor(Math.random()*ps.length)];
    const pre = tk==="subjonctif" ? (p.match(/^[aeiou]/)?"qu'":"que ") : "";
    const pr = pronoun(p.split("/")[0], form).replace("il/elle","il");
    return {kind:"type", skill:"gram", title:`Conjugação · ${t.name}`,
      promptHtml:`<b>${esc(v)}</b> <span class="sub">(${esc(DATA.verbs[v].pt)})</span><br>${esc(pre)}${esc(pr)}<span class="blank">&nbsp;</span>`,
      prompt:`${v} — ${t.name} — ${p}`, answers:[form], match:conjMatch, placeholder:"só a forma verbal", xpMult:1.2,
      reviewHtml:`${esc(v)} · ${esc(t.name)} · ${esc(p)}`, rev:{t:"c",v,tk,pi}, onGrade:s=>{ if(typeof cjUpdate==="function") cjUpdate(v,tk,pi,s); }};
  }
}

/* ===== Caderno de erros: revisão espaçada de tudo que você errou ===== */
const REV_DAYS = [1,3,7,16];
const revId = r => JSON.stringify(r);
function buildFromRev(r){
  try{
    switch(r.t){
      case "g": return grammarQ(r.l,r.k);
      case "r": return textQ(false,r.ti,r.k);
      case "l": return Object.assign(textQ(true,r.ti,r.k),{autoplay:true});
      case "d": return dicteeQ(r.l,r.k);
      case "s": return scrambleQ(r.l,r.k);
      case "p": return shadowQ(r.l,r.k);
      case "c": return conjQ(r.v,r.tk,r.pi);
    }
  }catch(e){ return null; }
}
function revUpdate(q, score){
  if(!q.rev) return;
  const id = revId(q.rev), e = S.rev[id];
  if(score<1){ S.rev[id] = {r:q.rev, box:0, due: e ? addDays(1) : today(), n:(e?e.n:0)+1}; }
  else if(e){ e.box++; if(e.box>=REV_DAYS.length) delete S.rev[id]; else e.due = addDays(REV_DAYS[e.box]); }
}
const revDue = () => Object.values(S.rev).filter(e=>e.due<=today());
const vocabDue = () => Object.entries(S.srs).filter(([k,c])=>c.due<=today()).map(([k])=>k);
function reviewQuestions(n){
  const items = shuffle(revDue()).slice(0,n).map(e=>{ const q = buildFromRev(e.r); if(q){ q.isReview = true; q.title = "🔁 Revisão · "+q.title; } return q; }).filter(Boolean);
  // completa com palavras vencidas do vocabulário (todas os níveis)
  const vk = shuffle(vocabDue()).slice(0, Math.max(0, n-items.length));
  const vq = vk.map(key=>{ const [l,fr] = key.split("|"); const w = (DATA.vocab[l]||[]).find(x=>x[0]===fr); return w ? vocabQ(l,w) : null; }).filter(Boolean);
  return shuffle([...items, ...vq]); // alternado (interleaving)
}
