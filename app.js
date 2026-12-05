'use strict';
// Statsskicket – how Sweden and other countries are governed, for åk 7–9 (built for åk 8).
// core.js (stations, stars, sound, result) stays as it is. data.js holds the facts, gens.js the task
// generators, this file the round engine (levels, hints in three steps, repetition of missed tasks),
// the models to explore and the stations.

const LV = [null, ['Nivå 1', 'åk 7'], ['Nivå 2', 'åk 8'], ['Nivå 3', 'åk 9'], ['Kluring', 'gymnasiet']];
const lvName = (l) => `${LV[l][0]} · ${LV[l][1]}`;
const myStore = makeStore('statsskicket:');
const reached = myStore.get('reached', {});
const klar = myStore.get('klar', {});

// ---------- the number pad (touch first; digits, Backspace and Enter work on a keyboard too) ----------
let activePad = null;
document.addEventListener('keydown', (e) => {
  if (!activePad || activePad.off || !activePad.host.isConnected) return;
  if (/^[0-9]$/.test(e.key)) activePad.press(e.key);
  else if (e.key === 'Backspace') activePad.press('del');
  else if (e.key === 'Enter') { e.preventDefault(); activePad.press('ok'); }
});
function numpad(host, { onSubmit, maxLen = 3 }) {
  let val = '';
  host.innerHTML = `<div class="pad"><div class="padrow"><output class="padout">?</output></div>
    <div class="keys">${['1', '2', '3', '4', '5', 'del', '6', '7', '8', '9', '0', 'ok'].map((k) => `<button type="button" class="key${k === 'ok' ? ' ok' : ''}" data-k="${k}" aria-label="${k === 'del' ? 'Sudda' : k === 'ok' ? 'Svara' : k}">${k === 'del' ? '⌫' : k === 'ok' ? 'Svara' : k}</button>`).join('')}</div></div>`;
  const out = host.querySelector('.padout');
  const show = () => { out.textContent = val || '?'; };
  const pad = { host, off: false,
    press(k) {
      if (pad.off) return;
      if (k === 'del') val = val.slice(0, -1);
      else if (k === 'ok') { if (val !== '') onSubmit(+val); return; }
      else if (val.length < maxLen) val = (val === '0' ? '' : val) + k;
      show();
    },
    clear() { val = ''; show(); },
    lock() { pad.off = true; host.querySelectorAll('button').forEach((b) => { b.disabled = true; }); },
  };
  host.querySelector('.pad').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) pad.press(b.dataset.k); });
  activePad = pad; show();
  return pad;
}

// ---------- the station screens ----------
for (const s of document.querySelectorAll('section.st')) {
  s.innerHTML = `<div class="head"><h2>${s.dataset.title}</h2><span class="lvl" id="${s.id}-lvl"></span></div>
    <div class="prog" id="${s.id}-prog"></div>
    <div class="split"><div class="taskbox card" id="${s.id}-task"></div>${s.classList.contains('nomodel') ? '' : `<div class="model card" id="${s.id}-model"></div>`}</div>`;
}
const STATIONS = ['demokrati', 'skick', 'niva', 'riksdag', 'grundlag', 'quiz'];
function showReach() {
  for (const id of STATIONS) {
    const el = $('reach-' + id); if (!el) continue;
    el.textContent = reached[id] ? `Högsta nivå: ${LV[reached[id]][0]}${klar[id] ? ' · klar ✓' : ''}` : '';
  }
}

// ---------- drag with pointer events: a card follows the finger and lands where it is let go ----------
function draggable(el, onDrop) {
  // the move and the release are followed on the window, so the drag works whether or not the browser
  // hands the pointer to the card (touch does that by itself, a mouse does not always)
  let sx = 0, sy = 0, id = null, moved = false;
  const move = (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved && Math.hypot(dx, dy) > 8) { moved = true; el.classList.add('dragging'); try { el.setPointerCapture(id); } catch { /* not needed */ } }
    if (moved) { e.preventDefault(); el.style.transform = `translate(${dx}px,${dy}px)`; }
  };
  const stop = () => { id = null; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); el.style.transform = ''; el.classList.remove('dragging'); };
  const up = (e) => {
    if (e.pointerId !== id) return; const was = moved; stop(); if (!was) return;
    el.style.pointerEvents = 'none'; const under = document.elementFromPoint(e.clientX, e.clientY); el.style.pointerEvents = '';
    el.dataset.dragged = '1'; setTimeout(() => { delete el.dataset.dragged; }, 0);
    onDrop(under);
  };
  const cancel = (e) => { if (e.pointerId === id) stop(); };
  el.addEventListener('pointerdown', (e) => {
    if (el.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false;
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
  });
}

// ---------- the round: explore first, then six tasks that climb ----------
function round({ sid, gens, n = 6, model = null, explore = null, learned = '', opinion = false }) {
  const box = $(sid + '-task'), prog = $(sid + '-prog'), badge = $(sid + '-lvl');
  const startLevel = Math.max(1, Math.min(3, (reached[sid] || 1) - 1));
  let level = sid === 'quiz' ? Math.max(2, startLevel) : startLevel;
  let top = level, got = 0, hintsAll = 0, streak = 0, bestStreak = 0, idx = 0, extras = 0, lastGen = null, alive = true;
  const plan = Array.from({ length: n }, () => ({ scored: true, res: null }));
  if (opinion) plan.push({ scored: false, opinion: true, res: null });
  G.cleanups.push(() => { alive = false; activePad = null; });
  const setBadge = (l) => { badge.textContent = lvName(l); badge.classList.toggle('kluring', l === 4); };
  function drawProg() {
    const sym = { first: '✓', late: '↻', shown: '–', talk: '💬' };
    prog.innerHTML = plan.map((s, k) => {
      const cls = s.res || (k === idx ? 'cur' : 'todo');
      const kind = s.opinion ? 'Vad tycker du' : s.scored ? 'Uppgift' : 'Repetition';
      const label = `${kind} ${k + 1}: ${s.res === 'first' ? 'rätt på första försöket' : s.res === 'late' ? 'rätt efter flera försök' : s.res === 'shown' ? 'lösningen visades' : s.res === 'talk' ? 'besvarad' : k === idx ? 'nu' : 'kommer'}`;
      return `<span class="dot ${cls}${s.scored ? '' : ' rep'}" role="img" aria-label="${label}">${s.res ? sym[s.res] : k === idx ? '▸' : s.opinion ? '💬' : '·'}</span>`;
    }).join('') + (streak >= 2 ? `<span class="streak">🔥 ${streak} i rad</span>` : '');
  }
  function pickGen(lv) { const list = gens[lv]; let g = pick(list); if (list.length > 1 && g === lastGen) g = pick(list.filter((x) => x !== lastGen)); return g; }

  function showTask() {
    if (!alive) return;
    const slot = plan[idx];
    if (slot.opinion) return showOpinion(slot);
    if (!slot.level) slot.level = level;
    if (!slot.gen) slot.gen = pickGen(slot.level);
    lastGen = slot.gen;
    const lv = slot.level; const t = slot.gen(lv);
    if (window.__ssDebug) window.__ssDebug.t = t;   // read only by the automated test run
    top = Math.max(top, lv); setBadge(lv); drawProg();
    if (model) { if (t.model) t.model(model); else model.idle(); }
    const no = plan.slice(0, idx + 1).filter((s) => s.scored).length;
    box.innerHTML = `<p class="kicker">${slot.scored ? `Uppgift ${no} av ${n}` : '↻ Repetition: en liknande uppgift igen (räknas inte)'}${lv === 4 ? ' · <span class="klu">Kluring</span>' : ''}</p>
      <div class="prompt">${t.prompt}</div><div class="answer"></div><div class="hints"></div>
      <p class="feedback" aria-live="polite"></p>
      <div class="row actions"><button type="button" class="ghost hintbtn"></button><button type="button" class="primary next" hidden>Nästa</button></div>`;
    const ans = box.querySelector('.answer'), fb = box.querySelector('.feedback'), hb = box.querySelector('.hintbtn'), nx = box.querySelector('.next'), hl = box.querySelector('.hints');
    let attempts = 0, hints = 0, over = false, pad = null;
    const H = (h) => (typeof h === 'function' ? h() : h);
    const hintLabel = () => { hb.textContent = `💡 Ledtråd ${hints + 1} av ${t.hints.length}`; hb.hidden = hints >= t.hints.length; };
    hintLabel();
    hb.onclick = () => { if (over) return; hl.insertAdjacentHTML('beforeend', `<p class="hint"><b>Ledtråd ${hints + 1}:</b> ${H(t.hints[hints])}</p>`); hints++; hintsAll++; sk('hint'); hintLabel(); };
    function lockAll() { over = true; hb.hidden = true; pad?.lock(); ans.querySelectorAll('button').forEach((b) => { b.disabled = true; }); }
    function right() { if (over) return; lockAll(); G.feedback(fb, true, `<b>✓ Rätt!</b> ${H(t.why)}`); end(attempts === 0 ? 'first' : 'late'); }
    function wrong(msg) {
      if (over) return; attempts++; sk('hint');
      if (attempts >= 2) {
        lockAll(); t.reveal?.(ans);
        G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b><br>${t.solution ? `<b>Lösning:</b> ${H(t.solution)} ` : ''}${H(t.why)}`);
        end('shown');
      } else G.feedback(fb, false, `<b>✗ ${msg || 'Inte riktigt.'}</b> Prova igen – eller ta en ledtråd.`);
      pad?.clear();
    }
    function end(res) {
      slot.res = res;
      if (slot.scored && res === 'first') got++;
      if (res === 'first') { streak++; bestStreak = Math.max(bestStreak, streak); } else streak = 0;
      if (res === 'first' && hints <= 1) level = Math.min(4, lv + 1);
      else if (res === 'shown' || attempts >= 2) level = Math.max(1, lv - 1);
      else level = lv;
      // a missed task comes back later in the round (before the closing question, if there is one)
      if (slot.scored && res !== 'first' && extras < 2) {
        const at = plan[plan.length - 1].opinion ? plan.length - 1 : plan.length;
        plan.splice(at, 0, { scored: false, level: lv, gen: slot.gen, res: null }); extras++;
      }
      drawProg(); nextBtn();
    }
    function nextBtn() {
      nx.hidden = false; nx.textContent = idx < plan.length - 1 ? (plan[idx + 1].opinion ? 'Sista frågan →' : 'Nästa uppgift →') : 'Se resultatet';
      nx.onclick = () => { idx++; if (idx < plan.length) showTask(); else done(); };
      nx.focus({ preventScroll: true });
    }

    if (t.kind === 'num') pad = numpad(ans, { maxLen: t.maxLen || 3, onSubmit: (v) => { if (v < (t.min ?? 0)) return wrong(`Svara med ett tal som är minst ${t.min}.`); const r = t.check(v); return r === true ? right() : wrong(r); } });
    else if (t.kind === 'choice') {
      ans.innerHTML = '<div class="choices"></div>'; const c = ans.firstChild;
      const opts = t.options.map((o, k) => ({ ...(typeof o === 'string' ? { t: o } : o), ok: k === 0 }));
      for (const o of shuffle(opts)) {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o.t; b.dataset.ok = o.ok ? '1' : '';
        b.onclick = () => {
          if (over || b.classList.contains('wrong')) return;
          if (o.ok) { b.classList.add('right'); right(); } else { b.classList.add('wrong'); wrong(o.miss); if (over) c.querySelector('[data-ok="1"]').classList.add('right'); }
        };
        c.append(b);
      }
    } else if (t.kind === 'chips') {
      ans.innerHTML = `<div class="chips">${t.items.map((x, k) => `<button type="button" class="chip tog" data-k="${k}" aria-pressed="false">${x}</button>`).join('')}</div><button type="button" class="primary submit">Svara</button>`;
      ans.querySelectorAll('.tog').forEach((b) => { b.onclick = () => { if (!over) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); }; });
      ans.querySelector('.submit').onclick = () => {
        const sel = [...ans.querySelectorAll('.tog[aria-pressed="true"]')].map((b) => t.items[+b.dataset.k]);
        const r = t.check(sel); r === true ? right() : wrong(r);
      };
      t.reveal = () => ans.querySelectorAll('.tog').forEach((b) => b.setAttribute('aria-pressed', String(t.right.includes(t.items[+b.dataset.k]))));
    } else if (t.kind === 'sort') sortTask(t, ans, { right, wrong, over: () => over });
    else if (t.kind === 'order') orderTask(t, ans, { right, wrong, over: () => over });
  }

  // the closing question of the quiz: what do you think – and why? No right answer, nothing scored.
  function showOpinion(slot) {
    const d = pick(DILEMMAS); drawProg(); badge.textContent = 'Vad tycker du?'; badge.classList.remove('kluring');
    box.innerHTML = `<p class="kicker">💬 Vad tycker du – och varför? Här finns inget rätt svar, och frågan räknas inte.</p>
      <div class="prompt"><span class="scene">${d.q}</span></div><div class="choices"></div><div class="opinion" aria-live="polite"></div>
      <div class="row actions"><button type="button" class="primary next" hidden>Se resultatet</button></div>`;
    const c = box.querySelector('.choices'), out = box.querySelector('.opinion'), nx = box.querySelector('.next');
    d.o.forEach((o) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; b.textContent = o; b.setAttribute('aria-pressed', 'false');
      b.onclick = () => {
        c.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        out.innerHTML = `<p><b>Du valde:</b> ${o}</p><p><b>Ett skäl för:</b> ${d.pro}</p><p><b>Ett skäl emot:</b> ${d.con}</p><p class="law"><b>Det här säger lagen:</b> ${d.fact}</p>
          <p class="talk">Vad skulle du säga till någon som valde ett annat svar? Prata om det i klassen. Du kan byta svar och läsa igen.</p>`;
        if (!slot.res) { slot.res = 'talk'; drawProg(); }
        nx.hidden = false; nx.textContent = idx < plan.length - 1 ? 'Nästa →' : 'Se resultatet';
        nx.onclick = () => { idx++; if (idx < plan.length) showTask(); else done(); };
      };
      c.append(b);
    });
  }

  function done() {
    const bonus = hintsAll === 0 && got >= n - 2 ? 1 : 0;
    reached[sid] = Math.max(reached[sid] || 0, top); myStore.set('reached', reached);
    if (bestStreak >= 4) { klar[sid] = true; myStore.set('klar', klar); }
    badge.textContent = `Högsta nivå: ${LV[top][0]}`; drawProg();
    model?.free();
    G.finish(sid, got + bonus, n + 1, box, `stjärnor<br><span class="sub">${got} av ${n} rätt på första försöket${bonus ? ' + 1 ⭐ för att du klarade dig utan ledtrådar' : hintsAll ? ` · ${hintsAll} ${hintsAll === 1 ? 'ledtråd' : 'ledtrådar'}` : ''}. Högsta nivå: <b>${lvName(top)}</b>.${bestStreak >= 4 ? ' Stationen är klar ✓ (minst fyra rätt i rad).' : ' Fyra rätt i rad gör stationen klar.'}</span>
      <p class="learned"><b>Det här kan du nu:</b> ${learned}</p>`);
    showReach();
  }

  function startExplore() {
    model.free(); badge.textContent = 'Utforska'; badge.classList.remove('kluring'); prog.innerHTML = '';
    box.innerHTML = `<p class="kicker">Utforska först</p><div class="prompt">${explore.text}</div>
      <div class="predict"><p class="pq"><b>Gissa först:</b> ${explore.q}</p><div class="choices"></div><p class="feedback" aria-live="polite"></p></div>
      <button type="button" class="primary go">Starta uppgifterna →</button>`;
    const c = box.querySelector('.choices'), fb = box.querySelector('.feedback'); let said = false;
    explore.options.forEach((o, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o; b.dataset.ok = k ? '' : '1';
      b.onclick = () => {
        if (said) return; said = true;
        c.querySelectorAll('button').forEach((x) => { x.disabled = true; if (x.dataset.ok) x.classList.add('right'); });
        if (k) b.classList.add('wrong');
        fb.className = 'feedback ' + (k ? 'no' : 'ok');
        fb.innerHTML = `${k ? '<b>Inte riktigt – men bra att du gissade först.</b>' : '<b>✓ Bra gissning!</b>'} ${explore.why}`;
      };
      c.append(b);
    });
    shuffle([...c.children]).forEach((b) => c.append(b));
    box.querySelector('.go').onclick = () => showTask();
  }
  if (explore && model) startExplore(); else showTask();
}

// ---------- task kind: sort cards into boxes (tap a card, then a box – or drag it) ----------
function sortTask(t, ans, api) {
  const items = shuffle(t.items.map((x, id) => ({ ...x, id })));
  const place = {}; const locked = new Set(); let sel = null;
  ans.innerHTML = `<p class="tip">Tryck på ett kort och sedan på en ruta – eller dra kortet dit.</p><div class="pool" aria-label="Kort kvar att sortera"></div>
    <div class="bins b${t.bins.length}">${t.bins.map((b) => `<div class="bin" data-b="${b.k}"><button type="button" class="binh" data-b="${b.k}">${b.label}</button><div class="binl"></div></div>`).join('')}</div>
    <button type="button" class="primary submit" disabled>Kontrollera</button>`;
  const pool = ans.querySelector('.pool'), sub = ans.querySelector('.submit');
  const label = (k) => t.bins.find((b) => b.k === k).label.replace(/^\S+\s/, '');
  const cards = items.map((it) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'card2 drag'; b.innerHTML = it.t; b.dataset.id = it.id;
    b.onclick = () => { if (b.dataset.dragged || api.over() || locked.has(it.id)) return; sel = sel === it.id ? null : it.id; draw(); };
    draggable(b, (under) => { if (api.over() || locked.has(it.id)) return; const bin = under?.closest('.bin'); if (bin && ans.contains(bin)) move(it.id, bin.dataset.b); else if (under?.closest('.pool')) move(it.id, null); });
    return b;
  });
  function draw() {
    items.forEach((it, i) => {
      const c = cards[i]; const w = place[it.id];
      (w ? ans.querySelector(`.bin[data-b="${w}"] .binl`) : pool).append(c);
      c.setAttribute('aria-pressed', String(sel === it.id)); c.classList.toggle('ok', locked.has(it.id));
      c.setAttribute('aria-label', `${it.t.replace(/<[^>]+>/g, '')}${w ? ` – ligger i ${label(w)}` : ''}${locked.has(it.id) ? ', rätt' : ''}`);
    });
    pool.classList.toggle('empty', !pool.children.length);
    ans.querySelectorAll('.bin').forEach((b) => b.classList.toggle('target', sel !== null));
    sub.disabled = api.over() || items.some((it) => !place[it.id]);
  }
  function move(id, b) { if (b) place[id] = b; else delete place[id]; sel = null; draw(); }
  ans.querySelectorAll('.bin').forEach((bin) => bin.addEventListener('click', (e) => { if (sel === null || api.over() || e.target.closest('.card2')) return; move(sel, bin.dataset.b); }));
  pool.addEventListener('click', (e) => { if (sel !== null && !e.target.closest('.card2')) move(sel, null); });
  sub.onclick = () => {
    const bad = items.filter((it) => place[it.id] !== it.k);
    if (!bad.length) { items.forEach((it) => locked.add(it.id)); draw(); api.right(); return; }
    const w = bad[0];
    const msg = `${bad.length} av ${items.length} kort hamnade fel. ”${w.t}” hör inte till ${lc1(label(place[w.id]))}: ${w.why}`;
    items.forEach((it) => { if (place[it.id] === it.k) locked.add(it.id); else delete place[it.id]; });
    draw(); api.wrong(msg);
  };
  t.reveal = () => { items.forEach((it) => { place[it.id] = it.k; locked.add(it.id); }); sel = null; draw(); };
  draw();
}

// ---------- task kind: put steps in order (tap them in order; tap a placed one to take it back) ----------
function orderTask(t, ans, api) {
  const n = t.steps.length; let seq = []; let keep = 0;
  const order = shuffle(t.steps.map((_, i) => i));
  ans.innerHTML = `<p class="tip">Tryck på stegen i den ordning de kommer. Tryck på ett lagt steg för att ta tillbaka det.</p>
    <ol class="seq"></ol><div class="pool"></div><button type="button" class="primary submit" disabled>Kontrollera</button>`;
  const ol = ans.querySelector('.seq'), pool = ans.querySelector('.pool'), sub = ans.querySelector('.submit');
  function draw() {
    ol.innerHTML = seq.map((k, i) => `<li><button type="button" class="card2 placed${i < keep ? ' ok' : ''}" data-k="${k}" ${i < keep || api.over() ? 'disabled' : ''}>${i < keep ? '✓ ' : ''}${t.steps[k].t}</button></li>`).join('')
      + Array.from({ length: n - seq.length }, () => '<li class="slot" aria-hidden="true"></li>').join('');
    pool.innerHTML = order.filter((k) => !seq.includes(k)).map((k) => `<button type="button" class="card2" data-k="${k}" ${api.over() ? 'disabled' : ''}>${t.steps[k].t}</button>`).join('');
    pool.classList.toggle('empty', !pool.children.length);
    sub.disabled = api.over() || seq.length < n;
  }
  ol.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled || api.over()) return; seq = seq.filter((k) => k !== +b.dataset.k); draw(); });
  pool.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || api.over()) return; seq.push(+b.dataset.k); draw(); });
  sub.onclick = () => {
    const i = seq.findIndex((k, j) => k !== j);
    if (i < 0) { keep = n; draw(); api.right(); return; }
    const s = t.steps[seq[i]];
    const msg = `Plats ${i + 1} är fel: ”${s.t}” kommer senare. ${s.why}`;
    keep = i; seq = seq.slice(0, i); draw(); api.wrong(msg);
  };
  t.reveal = () => { seq = t.steps.map((_, i) => i); keep = n; draw(); };
  draw();
}

// =========================================================================================
// Model 1: the state with switches – from democracy to dictatorship
// =========================================================================================
function StateModel(el) {
  el.innerHTML = `<p class="tlabel">Landet Exempelland – slå av och på</p>
    <svg class="gauge" viewBox="0 0 240 132" role="img" aria-label="Mätare från demokrati till diktatur"></svg>
    <p class="verdict" aria-live="polite"></p>
    <div class="switches">${FEAT.map((f) => `<button type="button" class="sw" data-k="${f.k}" aria-pressed="true"><span class="swi" aria-hidden="true">${f.icon}</span><span class="swn">${f.name}</span><span class="swt"></span></button>`).join('')}</div>
    <div class="mnote" aria-live="polite"></div>
    <div class="row"><button type="button" class="chip ghost reset">↺ Allt på</button><span class="fine">En förenkling: i verkligheten finns många steg mellan demokrati och diktatur.</span></div>`;
  const svg = el.querySelector('svg'), note = el.querySelector('.mnote'), verdict = el.querySelector('.verdict');
  const on = Object.fromEntries(FEAT.map((f) => [f.k, true]));
  let last = null;
  function render() {
    const off = FEAT.filter((f) => !on[f.k]).length; const a = Math.PI * (1 - off / FEAT.length);
    const cx = 120, cy = 118, r = 96, x = cx + r * 0.86 * Math.cos(a), y = cy - r * 0.86 * Math.sin(a);
    let g = '';
    for (let i = 0; i < 7; i++) {
      const a0 = Math.PI * (1 - i / 7), a1 = Math.PI * (1 - (i + 1) / 7);
      const col = ['#2f8f6a', '#5e9e6a', '#8fab6a', '#c3a35a', '#c98548', '#c2683c', '#a94a33'][i];
      g += `<path d="M${cx + r * Math.cos(a0)} ${cy - r * Math.sin(a0)} A${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy - r * Math.sin(a1)} L${cx + 62 * Math.cos(a1)} ${cy - 62 * Math.sin(a1)} A62 62 0 0 0 ${cx + 62 * Math.cos(a0)} ${cy - 62 * Math.sin(a0)} Z" fill="${col}"/>`;
    }
    g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#1d2833" stroke-width="5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="8" fill="#1d2833"/>
      <text x="6" y="130" class="glab">Demokrati</text><text x="234" y="130" class="glab" text-anchor="end">Diktatur</text>`;
    svg.innerHTML = g;
    verdict.textContent = off === 0 ? '🗳️ Demokrati' : off <= 2 ? '⚠️ Demokratin har brister' : off <= 4 ? '⚠️ På väg mot diktatur' : '🔒 Diktatur';
    el.querySelectorAll('.sw').forEach((b) => { const k = b.dataset.k; b.setAttribute('aria-pressed', String(on[k])); b.querySelector('.swt').textContent = on[k] ? 'På' : 'Av'; });
    const extra = [];
    if (on.val && (!on.press || !on.yttrande)) extra.push('Valen finns kvar – men hur ska väljarna veta vad makthavarna gör, och säga vad de tycker? Då är valen inte fria på riktigt.');
    if (on.val && !on.partier) extra.push('Det hålls val, men med bara ett parti finns inget att välja mellan.');
    if (!on.domstol && off < FEAT.length) extra.push('Utan oberoende domstolar kan ingen stoppa makthavarna om de bryter mot lagen – och friheterna som är kvar kan tas bort.');
    note.innerHTML = last ? `<p><b>${last.name} ${on[last.k] ? 'på' : 'av'}:</b> ${on[last.k] ? last.on : last.off}</p>${extra.map((x) => `<p>${x}</p>`).join('')}`
      : '<p>Alla friheter är på: ett demokratiskt land. Tryck på en frihet för att stänga av den – vad händer?</p>';
  }
  el.querySelector('.switches').addEventListener('click', (e) => { const b = e.target.closest('.sw'); if (!b) return; const k = b.dataset.k; on[k] = !on[k]; last = featBy(k); G.tone(on[k] ? 660 : 300, 0.07, 0.1); render(); });
  el.querySelector('.reset').addEventListener('click', () => { FEAT.forEach((f) => { on[f.k] = true; }); last = null; render(); });
  return { free() { render(); }, idle() { render(); } };
}

// =========================================================================================
// Model 2: who is head of state, who forms the government, who can remove it
// =========================================================================================
function StyreModel(el) {
  el.innerHTML = `<div class="row countries">${COUNTRIES.map((c) => `<button type="button" class="chip" data-c="${c.n}" aria-pressed="false">${c.n}</button>`).join('')}</div>
    <div class="segs"><p class="tlabel">Statschef</p><div class="seg" data-s="head"><button type="button" data-v="m">👑 Ärver ämbetet</button><button type="button" data-v="p">🗳️ President</button></div>
      <p class="tlabel">Regeringen</p><div class="seg" data-s="gov"><button type="button" data-v="parl">Behöver parlamentet</button><button type="button" data-v="pres">Presidenten leder</button><button type="button" data-v="semi">Blandform</button></div></div>
    <svg class="flow" viewBox="0 0 340 214" role="img" aria-label="Hur makten går från folket"></svg>
    <div class="row"><button type="button" class="secondary vote">⚡ Parlamentet röstar för misstroende</button></div>
    <div class="mnote" aria-live="polite"></div>`;
  const svg = el.querySelector('svg'), note = el.querySelector('.mnote');
  let head = 'm', gov = 'parl', country = COUNTRIES[0], blind = false;
  const defs = '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#4a5a68"/></marker></defs>';
  const box = (x, y, w, h, t, sub, cls = '') => `<g class="fb ${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/><text x="${x + w / 2}" y="${y + (sub ? h / 2 - 3 : h / 2 + 5)}" text-anchor="middle" class="ft">${t}</text>${sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 13}" text-anchor="middle" class="fs">${sub}</text>` : ''}</g>`;
  const arrow = (x1, y1, x2, y2, lab, lx, ly, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="fa${dash ? ' dash' : ''}" marker-end="url(#ar)"/>${lab ? `<text x="${lx}" y="${ly}" class="fl" text-anchor="middle">${lab}</text>` : ''}`;
  function draw() {
    const pres = country && !blind ? country.pvote : null;
    let g = defs;
    if (gov === 'parl') {
      g += box(90, 172, 100, 36, '👥 Folket') + box(75, 92, 130, 40, '🏛️ Parlamentet', 'stiftar lagar') + box(70, 8, 140, 40, 'Regeringen', 'statsministern leder');
      g += arrow(140, 172, 140, 134, 'väljer', 166, 158) + arrow(140, 92, 140, 50, 'stödjer · kan avsätta', 140, 74);
      g += head === 'm' ? box(222, 8, 112, 40, '👑 Monark', 'statschef · ärver') : box(222, 8, 112, 40, '🗳️ President', 'statschef');
      if (head === 'p') g += pres && !pres.startsWith('folket') ? arrow(205, 100, 252, 50, 'väljer', 250, 84, true) : arrow(190, 182, 278, 50, 'väljer', 268, 128, true);
    } else if (gov === 'pres') {
      g += box(120, 172, 100, 36, '👥 Folket') + box(8, 92, 130, 40, '🏛️ Kongressen', 'lagar och budget') + box(202, 92, 130, 40, '🗳️ Presidenten', 'statschef + regering');
      g += arrow(150, 176, 73, 134, 'väljer', 92, 164) + arrow(190, 176, 267, 134, 'väljer', 248, 164);
      g += '<line x1="138" y1="112" x2="202" y2="112" class="fa dash"/><text x="170" y="74" class="fl" text-anchor="middle">✗ inget</text><text x="170" y="88" class="fl" text-anchor="middle">misstroende</text>';
      g += box(100, 8, 140, 40, 'Regeringen', 'utses av presidenten') + arrow(267, 92, 225, 50, '', 0, 0);
    } else {
      g += box(120, 172, 100, 36, '👥 Folket') + box(8, 92, 130, 40, '🏛️ Parlamentet', 'stiftar lagar') + box(202, 92, 130, 40, '🗳️ Presidenten', 'statschef');
      g += box(100, 8, 140, 40, 'Regeringen', 'premiärministern leder');
      g += arrow(150, 176, 73, 134, 'väljer', 92, 164) + arrow(190, 176, 267, 134, 'väljer', 248, 164);
      g += arrow(250, 92, 215, 50, 'utser', 262, 72) + arrow(90, 92, 125, 50, 'kan avsätta', 70, 72);
    }
    svg.innerHTML = g;
    el.querySelectorAll('.seg').forEach((s) => s.querySelectorAll('button').forEach((b) => {
      const v = s.dataset.s === 'head' ? head : gov; b.setAttribute('aria-pressed', String(b.dataset.v === v));
      if (s.dataset.s === 'gov') b.disabled = head === 'm' && b.dataset.v !== 'parl';
    }));
    el.querySelectorAll('.countries .chip').forEach((b) => b.setAttribute('aria-pressed', String(!!country && b.dataset.c === country.n)));
  }
  function describe() {
    const match = COUNTRIES.filter((c) => c.head === head && c.gov === gov).map((c) => c.n);
    const sys = `${head === 'm' ? 'Monarki' : 'Republik'} med ${govName(gov)}.`;
    if (country && !blind) return `<p><b>${country.n}:</b> ${country.note}</p>${country.head === 'p' && country.gov !== 'pres' ? `<p>Presidenten väljs av ${country.pvote}.</p>` : ''}`;
    return `<p><b>${sys}</b> ${GOVTXT[gov]}${head === 'p' && gov === 'parl' ? ' Presidenten väljs av folket eller av en församling.' : ''}</p>${blind ? '' : `<p>${match.length ? `Så styrs: ${match.join(', ')}.` : 'Inget av länderna här styrs så.'}</p>`}${head === 'm' ? '<p class="fine">En kung som själv styr kallas absolut monarki – det finns i några få länder, t.ex. Saudiarabien.</p>' : ''}`;
  }
  function vote() {
    const c = !blind && country;
    const out = gov === 'parl' ? (c && c.n === 'Tyskland' ? 'Förbundsdagen kan bara avsätta kanslern genom att samtidigt välja en ny (konstruktivt misstroende).'
      : `Regeringen måste avgå. ${c && c.n === 'Sverige' ? 'I Sverige kan statsministern i stället utlysa extra val inom en vecka.' : 'Parlamentet får sedan godkänna en ny regering.'}`)
      : gov === 'pres' ? 'Ingenting händer – presidenten sitter kvar till nästa val. Kongressen kan bara avsätta presidenten genom riksrätt, om hen anklagas för allvarliga brott.'
        : 'Premiärministern och regeringen måste avgå – men presidenten sitter kvar.';
    note.innerHTML = `<p><b>⚡ Misstroende:</b> ${out}</p>`; G.tone(gov === 'pres' ? 300 : 520, 0.08, 0.15);
  }
  el.querySelector('.countries').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; country = COUNTRIES.find((c) => c.n === b.dataset.c); head = country.head; gov = country.gov; draw(); note.innerHTML = describe(); });
  el.querySelectorAll('.seg').forEach((s) => s.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (s.dataset.s === 'head') { head = b.dataset.v; if (head === 'm') gov = 'parl'; } else gov = b.dataset.v; country = null; draw(); note.innerHTML = describe(); }));
  el.querySelector('.vote').addEventListener('click', vote);
  return {
    free() { blind = false; el.querySelector('.countries').hidden = false; country = COUNTRIES[0]; head = 'm'; gov = 'parl'; draw(); note.innerHTML = describe(); },
    idle() { blind = true; el.querySelector('.countries').hidden = true; country = null; draw(); note.innerHTML = describe() + '<p class="fine">Under uppgifterna visas inga länder – prova styrelseskicken med knapparna.</p>'; },
  };
}

// =========================================================================================
// Model 3: the levels – EU, the state, regions, municipalities and the Sami Parliament
// =========================================================================================
function LevelModel(el) {
  const L = (k) => levelBy(k);
  const h = (k, extra = '') => `<button type="button" class="lvh" data-k="${k}" aria-pressed="false">${L(k).icon ? `<span aria-hidden="true">${L(k).icon}</span> ` : ''}${L(k).name}${extra}</button>`;
  el.innerHTML = `<p class="tlabel">Tryck på en nivå</p>
    <div class="lv lv-eu">${h('eu', ' <small>27 länder</small>')}
      <div class="lv lv-stat">${h('stat', ' <small>Sverige</small>')}
        <div class="lvrow"><div class="lv lv-region">${h('region', ' <small>21 st</small>')}<div class="lv lv-kommun">${h('kommun', ' <small>290 st</small>')}</div></div>
          <div class="lv lv-same">${h('same')}</div></div></div></div>
    <div class="lvinfo" aria-live="polite"></div>`;
  const info = el.querySelector('.lvinfo'); let blind = false, cur = null;
  function show(k) {
    cur = k; const l = L(k);
    el.querySelectorAll('.lvh').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    info.innerHTML = `<p class="tlabel">${l.icon} ${l.name}</p><p>${l.elect}</p>${blind ? '<p class="fine">Vad nivån bestämmer visas när uppgifterna är klara.</p>' : `<p><b>Bestämmer bland annat om:</b></p><ul>${l.does.map((d) => `<li>${d}</li>`).join('')}</ul>`}`;
  }
  el.addEventListener('click', (e) => { const b = e.target.closest('.lvh'); if (b) { show(b.dataset.k); G.tone(560, 0.06, 0.08); } });
  return { free() { blind = false; show(cur || 'kommun'); }, idle() { blind = true; show(cur || 'kommun'); } };
}

// =========================================================================================
// Model 4: the Riksdag – an election with made-up parties, a prime minister, a vote of no confidence
// =========================================================================================
const PCOL = ['#3a6ea5', '#c2703d', '#5b8c5a', '#8a5a9e', '#b39a2e', '#3f9a9a', '#a34a6a'];
function hemiPoints(N) {
  const rows = 9, r0 = 0.42, r1 = 1; const radii = [...Array(rows)].map((_, i) => r0 + ((r1 - r0) * i) / (rows - 1));
  const tot = radii.reduce((a, b) => a + b, 0); const counts = radii.map((r) => Math.floor((N * r) / tot));
  let rest = N - counts.reduce((a, b) => a + b, 0); for (let i = rows - 1; rest > 0; i = (i - 1 + rows) % rows) { counts[i]++; rest--; }
  const pts = []; radii.forEach((r, i) => { const c = counts[i]; for (let j = 0; j < c; j++) { const a = Math.PI * (1 - j / (c - 1)); pts.push({ x: r * Math.cos(a), y: r * Math.sin(a), a }); } });
  return pts.sort((p, q) => q.a - p.a || p.y - q.y);
}
const HEMI = hemiPoints(349);
function RiksdagModel(el) {
  const votes = [30, 21, 17, 12, 9, 7, 3]; const vote = ['ja', 'ja', 'nej', 'nej', 'avstår', 'avstår', 'avstår'];
  let tab = 'val';
  el.innerHTML = `<div class="tabs" role="tablist">${[['val', 'Valet'], ['pm', 'Statsministern'], ['mt', 'Misstroende']].map(([k, t]) => `<button type="button" class="tab" role="tab" data-t="${k}">${t}</button>`).join('')}</div>
    <svg class="hemi" viewBox="-108 -106 216 112" role="img" aria-label="Riksdagens 349 platser"></svg>
    <p class="hres" aria-live="polite"></p>
    <div class="parties"></div>
    <p class="fine pnote"></p>`;
  const svg = el.querySelector('svg'), res = el.querySelector('.hres'), list = el.querySelector('.parties'), pnote = el.querySelector('.pnote');
  const share = () => { const t = votes.reduce((a, b) => a + b, 0); return votes.map((v) => (t ? (100 * v) / t : 0)); };
  const seats = () => { const p = share(); return seatsFor(p.map((x) => (x >= 4 ? x : 0))); };
  const VC = { ja: '#2f8f6a', nej: '#c0502a', avstår: '#c3c8ce' };
  // the seats and the result line; the list of parties is drawn separately so a slider keeps its grip
  function renderSeats() {
    const p = share(), s = seats();
    const order = []; s.forEach((n, i) => { for (let j = 0; j < n; j++) order.push(i); });
    svg.innerHTML = HEMI.map((pt, k) => { const i = order[k]; const col = i === undefined ? '#e4e7ea' : tab === 'val' ? PCOL[i] : VC[vote[i]]; return `<circle cx="${(pt.x * 100).toFixed(1)}" cy="${(-pt.y * 100).toFixed(1)}" r="2.6" fill="${col}"/>`; }).join('')
      + (tab === 'val' ? '<text x="0" y="-6" text-anchor="middle" class="hnum">349</text>' : '');
    const count = (v) => s.reduce((a, n, i) => a + (vote[i] === v ? n : 0), 0);
    if (tab === 'val') {
      list.querySelectorAll('.pval').forEach((v, i) => { v.innerHTML = `${pct(p[i])} % · <b>${s[i]}</b> platser${p[i] < 4 ? ' <em>under spärren</em>' : ''}`; });
      const big = s.map((n, i) => [n, i]).sort((a, b) => b[0] - a[0]);
      let acc = 0; const need = []; for (const [n, i] of big) { if (acc >= MAJ) break; acc += n; need.push(LETTERS[i]); }
      res.innerHTML = `Egen majoritet: <b>175</b> av 349. Största partiet har ${big[0][0]}. ${need.length === 1 ? 'Det har egen majoritet!' : `De största tillsammans: ${need.join(' + ')} = ${acc}.`}`;
    } else {
      const ja = count('ja'), nej = count('nej'), av = count('avstår');
      if (tab === 'pm') res.innerHTML = `Ja ${ja} · Nej ${nej} · Avstår ${av}<br>${nej >= MAJ ? `<b>✗ Förslaget faller</b> – ${nej} röstade nej, minst 175.` : `<b>✓ Personen blir statsminister</b> – ${nej} nej är färre än 175.${ja < nej ? ' Att fler röstade nej än ja spelar ingen roll.' : ''}`}`;
      else res.innerHTML = `För ${ja} · Emot ${nej} · Avstår ${av}<br>${ja >= MAJ ? `<b>⚡ Ministern måste avgå</b> – ${ja} röstade för, minst 175.` : `<b>Ministern sitter kvar</b> – ${ja} för misstroende räcker inte, det krävs 175.${ja > nej ? ' Fler för än emot räcker inte.' : ''}`}`;
    }
  }
  function render() {
    const s = seats();
    el.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.t === tab)));
    if (tab === 'val') {
      list.innerHTML = LETTERS.map((L, i) => `<label class="pslider"><span class="pname"><i style="background:${PCOL[i]}"></i>Parti ${L}</span><input type="range" min="0" max="40" step="0.5" value="${votes[i]}" data-i="${i}" aria-label="Röster för parti ${L}"><span class="pval"></span></label>`).join('');
      pnote.textContent = 'Påhittade partier. Förenklat: platserna fördelas efter andelen röster i hela landet, bland partierna med minst 4 %.';
    } else {
      list.innerHTML = LETTERS.map((L, i) => (s[i] ? `<button type="button" class="chip pv v-${vote[i]}" data-i="${i}"><i style="background:${PCOL[i]}"></i>Parti ${L} (${s[i]}): <b>${tab === 'mt' ? { ja: 'för', nej: 'emot', avstår: 'avstår' }[vote[i]] : vote[i]}</b></button>` : '')).join('');
      pnote.textContent = tab === 'pm' ? 'Tryck på ett parti för att byta: ja → nej → avstår. Talmannens förslag faller bara om minst 175 röstar nej (negativ parlamentarism).' : 'Tryck på ett parti för att byta: för → emot → avstår. Misstroende kräver att minst 175 av alla 349 röstar för.';
    }
    renderSeats();
  }
  list.addEventListener('input', (e) => { const r = e.target.closest('input[type=range]'); if (!r) return; votes[+r.dataset.i] = +r.value; renderSeats(); });
  list.addEventListener('click', (e) => { const b = e.target.closest('.pv'); if (!b) return; const i = +b.dataset.i; vote[i] = { ja: 'nej', nej: 'avstår', avstår: 'ja' }[vote[i]]; G.tone(500, 0.06, 0.08); render(); });
  el.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) { tab = b.dataset.t; render(); } });
  return { free() { render(); }, idle() { render(); } };
}

// =========================================================================================
// Model 5: the four fundamental laws – and how one is changed
// =========================================================================================
function LawModel(el) {
  el.innerHTML = `<div class="tabs" role="tablist"><button type="button" class="tab" role="tab" data-t="books">Fyra grundlagar</button><button type="button" class="tab" role="tab" data-t="change">Ändra en grundlag</button></div>
    <div class="books"><div class="shelf">${LAWS.map((l, i) => `<button type="button" class="book" data-k="${l.k}" style="--c:${l.c};--o:${[6, 0, 10, 3][i]}px" aria-pressed="false"><span class="bname">${l.n}</span><span class="byear">${l.y}</span></button>`).join('')}</div><div class="binfo" aria-live="polite"></div></div>
    <div class="change" hidden></div>`;
  const binfo = el.querySelector('.binfo'), books = el.querySelector('.books'), ch = el.querySelector('.change');
  let blind = false, tab = 'books', st = {};
  function showBook(k) {
    el.querySelectorAll('.book').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    const l = lawBy(k);
    binfo.innerHTML = blind ? `<p><b>${l.n}</b> (${l.y})</p><p class="fine">Vad lagen handlar om visas när uppgifterna är klara.</p>` : `<p><b>📖 ${l.n}</b> (${l.y})</p><ul>${l.about.map((a) => `<li>${a}</li>`).join('')}</ul>`;
  }
  function drawChange() {
    const s = st; const step = (on, t) => `<li class="${on}">${t}</li>`;
    const d1 = s.d1 ? `Riksdagen röstade <b>${s.d1}</b>` : '<span class="row">Riksdagen röstar första gången: <button type="button" class="chip" data-a="d1" data-v="ja">Ja</button><button type="button" class="chip" data-a="d1" data-v="nej">Nej</button></span>';
    const el2 = s.d1 === 'ja' ? (s.val ? '🗳️ Riksdagsval – väljarna kan rösta på partier som vill stoppa ändringen' : '<button type="button" class="secondary" data-a="val">🗳️ Håll ett riksdagsval</button>') : '🗳️ Riksdagsval';
    const d2 = s.val ? (s.d2 ? `Den nya riksdagen röstade <b>${s.d2}</b>` : '<span class="row">Den nya riksdagen röstar: <button type="button" class="chip" data-a="d2" data-v="ja">Ja</button><button type="button" class="chip" data-a="d2" data-v="nej">Nej</button></span>') : 'Den nya riksdagen röstar igen';
    const out = s.d1 === 'nej' ? '✗ Ingen ändring – redan första beslutet blev nej.' : s.d2 === 'nej' ? '✗ Ingen ändring – den nya riksdagen sa nej. Väljarna fick säga sitt.' : s.d2 === 'ja' ? '✓ Grundlagen är ändrad: två likadana beslut med ett val emellan.' : '';
    ch.innerHTML = `<p class="tlabel">Förslag: ändra i regeringsformen</p><ol class="csteps">${step(s.d1 ? 'done' : 'cur', d1)}${step(s.val ? 'done' : s.d1 === 'ja' ? 'cur' : 'todo', el2)}${step(s.d2 ? 'done' : s.val ? 'cur' : 'todo', d2)}</ol>
      <p class="cres" aria-live="polite">${out}</p><div class="row"><button type="button" class="chip ghost" data-a="reset">↺ Börja om</button></div>
      <p class="fine">Jämför: en vanlig lag ändras med ett enda beslut i riksdagen.</p>`;
  }
  ch.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'reset') st = {}; else if (a === 'val') st.val = true; else st[a] = b.dataset.v; G.tone(a === 'val' ? 440 : 600, 0.07, 0.1); drawChange(); });
  el.querySelector('.shelf').addEventListener('click', (e) => { const b = e.target.closest('.book'); if (b) { showBook(b.dataset.k); G.tone(520, 0.06, 0.08); } });
  el.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) setTab(b.dataset.t); });
  function setTab(t) { tab = t; books.hidden = t !== 'books'; ch.hidden = t !== 'change'; el.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.t === t))); if (t === 'change') drawChange(); }
  return {
    free() { blind = false; el.querySelector('.tabs').hidden = false; setTab(tab); showBook('rf'); },
    idle() { blind = true; el.querySelector('.tabs').hidden = false; st = {}; setTab('books'); showBook('rf'); },
  };
}

// =========================================================================================
// The stations
// =========================================================================================
const LEARN = {
  demokrati: 'skilja demokrati från diktatur och förklara varför fria val inte räcker utan fri press, yttrandefrihet och oberoende domstolar (SH.7-9.3.1).',
  skick: 'förklara monarki och republik, parlamentarism och presidentstyre, och jämföra hur t.ex. Sverige, Tyskland, Frankrike och USA styrs (SH.7-9.3.1).',
  niva: 'avgöra om ett beslut fattas i kommunen, regionen, riksdagen och regeringen, EU eller Sametinget – och hur du kan påverka redan innan du får rösta (SH.7-9.3.3, SH.7-9.3.4).',
  riksdag: 'förklara hur riksdagen väljs, hur en statsminister godkänns, vad misstroende betyder och hur ett förslag blir en lag (SH.7-9.3.3).',
  grundlag: 'namnge Sveriges fyra grundlagar, säga vad de skyddar och förklara hur en grundlag ändras (SH.7-9.3.3).',
  quiz: 'använda allt tillsammans – statsskick, beslutsnivåer, riksdag, grundlagar och ideologiernas kärna – och resonera om var yttrandefrihetens gräns går (SH.7-9.3.1, SH.7-9.3.3, SH.7-9.3.4).',
};
let M = {};
const G = game({ id: 'statsskicket', stations: [
  { id: 'demokrati', max: 7, start: () => round({ sid: 'demokrati', model: M.demokrati, gens: GENS.demokrati, learned: LEARN.demokrati,
    explore: { text: 'Landet Exempelland har alla friheter påslagna. Stäng av en i taget och se vad som händer med landet. <b>Exempel:</b> stäng av <b>Fri press</b> – valen finns kvar, men väljarna får inte veta vad makthavarna gör.',
      q: 'Exempelland behåller sina val men stänger av <b>fri press</b> och <b>yttrandefrihet</b>. Är det fortfarande en demokrati?', options: ['Nej – val räcker inte om man inte får veta och säga vad man vill', 'Ja – så länge det finns val är det en demokrati', 'Ja, om fler än hälften röstar'],
      why: 'Valen blir inte fria om väljarna inte kan få information och säga vad de tycker. Prova i modellen: vad står det när du stänger av dem?' } }) },
  { id: 'skick', max: 7, start: () => round({ sid: 'skick', model: M.skick, gens: GENS.skick, learned: LEARN.skick,
    explore: { text: 'Välj ett land och se hur makten går från folket. Ändra sedan statschef och regering med knapparna, och tryck på <b>⚡ misstroende</b>. <b>Exempel:</b> i Sverige väljer folket riksdagen, och riksdagen kan avsätta regeringen – kungen är statschef men styr inte.',
      q: 'Parlamentet i USA – kongressen – röstar för misstroende mot presidenten. Vad händer?', options: ['Ingenting – presidenten sitter kvar till nästa val', 'Presidenten måste avgå', 'Det blir nyval till kongressen'],
      why: 'Under presidentstyre väljs presidenten i ett eget val och kan inte avsättas med misstroende – bara genom riksrätt vid allvarliga brott. Prova knappen med USA och med Sverige!' } }) },
  { id: 'niva', max: 7, start: () => round({ sid: 'niva', model: M.niva, gens: GENS.niva, learned: LEARN.niva,
    explore: { text: 'Besluten fattas på olika nivåer: EU, riksdagen och regeringen, regionen och kommunen – och Sametinget. Tryck på en nivå och se vem som väljs och vad den bestämmer. <b>Exempel:</b> skolan du går i drivs (oftast) av kommunen.',
      q: 'Vem bestämmer hur ofta bussen går mellan orterna i ditt län?', options: ['Regionen', 'Kommunen', 'Riksdagen', 'EU'],
      why: 'Regionen ansvarar för kollektivtrafiken – och för sjukvården. Tryck på Region i modellen och se vad mer den gör.' } }) },
  { id: 'riksdag', max: 7, start: () => round({ sid: 'riksdag', model: M.riksdag, gens: GENS.riksdag, learned: LEARN.riksdag,
    explore: { text: 'Riksdagen har 349 platser. Dra i reglagen och se hur platserna fördelas – och vad som händer med ett parti under 4 %. Prova sedan flikarna <b>Statsministern</b> och <b>Misstroende</b>. <b>Exempel:</b> Parti G har 3 % av rösterna och får inga platser alls. Dra G över 4 % och se vad som händer med de andra.',
      q: 'Talmannen föreslår en statsminister. 150 röstar ja och 170 röstar nej. Blir personen statsminister?', options: ['Ja – förslaget faller bara om minst 175 röstar nej', 'Nej – fler röstade nej än ja', 'Nej – det krävs 175 ja-röster'],
      why: 'I Sverige räcker det att en majoritet inte röstar emot: 170 nej är färre än 175. Det kallas negativ parlamentarism. Prova i fliken Statsministern!' } }) },
  { id: 'grundlag', max: 7, start: () => round({ sid: 'grundlag', model: M.grundlag, gens: GENS.grundlag, learned: LEARN.grundlag,
    explore: { text: 'Sverige har fyra grundlagar – de står över alla andra lagar. Tryck på en bok och läs vad den skyddar. Prova sedan <b>Ändra en grundlag</b>. <b>Exempel:</b> tryckfrihetsförordningen ger dig rätt att läsa kommunens allmänna handlingar.',
      q: 'Riksdagen röstar ja till en grundlagsändring. Gäller den nu?', options: ['Nej – det krävs ett beslut till, efter ett riksdagsval', 'Ja – riksdagen har bestämt', 'Ja, när kungen har skrivit under'],
      why: 'En grundlag ändras med två likadana beslut och ett riksdagsval emellan. Prova i fliken Ändra en grundlag!' } }) },
  { id: 'quiz', max: 9, start: () => round({ sid: 'quiz', n: 8, gens: GENS.quiz, learned: LEARN.quiz, opinion: true }) },
] });
M = { demokrati: StateModel($('demokrati-model')), skick: StyreModel($('skick-model')), niva: LevelModel($('niva-model')), riksdag: RiksdagModel($('riksdag-model')), grundlag: LawModel($('grundlag-model')) };
showReach();
// the revision, as the last line of the grown-up section too (one source: the meta tags in <head>)
(() => { const at = $('version-adult'); const v = $('version'); if (at && v) at.textContent = v.textContent; })();
