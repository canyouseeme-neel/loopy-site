{
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- a small Python subset: variables, arithmetic, print, if / elif / else ---------- */
const KW = new Set(['if', 'elif', 'else', 'for', 'while', 'def', 'return', 'import', 'class', 'in', 'is', 'lambda', 'try', 'except', 'with', 'pass', 'break', 'continue', 'and', 'or', 'not']);
const PyErr = (type, msg, line) => { const e = new Error(msg); e.py = { type, msg, line }; return e; };
const I = (v) => ({ t: 'int', v }), F = (v) => ({ t: 'float', v }), S = (v) => ({ t: 'str', v }), B = (v) => ({ t: 'bool', v }), NONE = { t: 'none', v: null };
const isNum = (x) => x.t === 'int' || x.t === 'float' || x.t === 'bool';
const num = (x) => (x.t === 'bool' ? (x.v ? 1 : 0) : x.v);
const tname = (x) => ({ int: 'int', float: 'float', str: 'str', bool: 'bool', none: 'NoneType' })[x.t];
const pyStr = (x) => x.t === 'str' ? x.v : x.t === 'float' ? (Number.isInteger(x.v) ? x.v.toFixed(1) : String(x.v)) : x.t === 'bool' ? (x.v ? 'True' : 'False') : x.t === 'none' ? 'None' : String(x.v);
const truthy = (x) => x.t === 'str' ? x.v.length > 0 : x.t === 'none' ? false : num(x) !== 0;

function stripComment(s) {
  let q = null;
  for (let j = 0; j < s.length; j++) {
    const c = s[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; }
    else if (c === '"' || c === "'") q = c;
    else if (c === '#') return s.slice(0, j);
  }
  return s;
}

function tokenize(src, line) {
  const toks = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ' ') { i++; continue; }
    if (/[0-9]/.test(c)) { let j = i; while (j < src.length && /[0-9._]/.test(src[j])) j++; toks.push({ k: 'num', v: src.slice(i, j).replace(/_/g, '') }); i = j; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== c) { if (src[j] === '\\' && j + 1 < src.length) { const n = src[j + 1]; s += n === 'n' ? '\n' : n; j += 2; continue; } s += src[j++]; }
      if (j >= src.length) throw PyErr('SyntaxError', 'unterminated string literal', line);
      toks.push({ k: 'str', v: s }); i = j + 1; continue;
    }
    if (/[A-Za-z_]/.test(c)) { let j = i; while (j < src.length && /\w/.test(src[j])) j++; toks.push({ k: 'name', v: src.slice(i, j) }); i = j; continue; }
    const two = src.slice(i, i + 2);
    if (['//', '**', '==', '!=', '<=', '>=', '+=', '-=', '*='].includes(two)) { toks.push({ k: 'op', v: two }); i += 2; continue; }
    if ('+-*/%()<>,=:'.includes(c)) { toks.push({ k: 'op', v: c }); i++; continue; }
    throw PyErr('SyntaxError', `invalid character '${c}'`, line);
  }
  return toks;
}

function binop(op, a, b, line) {
  if (op === '+' && (a.t === 'str' || b.t === 'str')) {
    if (a.t === 'str' && b.t === 'str') return S(a.v + b.v);
    throw PyErr('TypeError', 'can only join text with text. Use a comma in print, or str()', line);
  }
  if (op === '*' && (a.t === 'str' || b.t === 'str')) {
    const s = a.t === 'str' ? a : b, n = a.t === 'str' ? b : a;
    if (n.t !== 'int') throw PyErr('TypeError', "can't multiply text by a non-integer", line);
    return S(s.v.repeat(Math.max(0, n.v)));
  }
  if (op === '==' || op === '!=') { const eq = isNum(a) && isNum(b) ? num(a) === num(b) : a.t === b.t && a.v === b.v; return B(op === '==' ? eq : !eq); }
  if (!isNum(a) || !isNum(b)) throw PyErr('TypeError', `unsupported operand type(s) for ${op}: '${tname(a)}' and '${tname(b)}'`, line);
  const x = num(a), y = num(b), fl = a.t === 'float' || b.t === 'float';
  switch (op) {
    case '+': return fl ? F(x + y) : I(x + y);
    case '-': return fl ? F(x - y) : I(x - y);
    case '*': return fl ? F(x * y) : I(x * y);
    case '/': if (y === 0) throw PyErr('ZeroDivisionError', 'division by zero', line); return F(x / y);
    case '//': if (y === 0) throw PyErr('ZeroDivisionError', 'integer division or modulo by zero', line); return fl ? F(Math.floor(x / y)) : I(Math.floor(x / y));
    case '%': if (y === 0) throw PyErr('ZeroDivisionError', 'integer division or modulo by zero', line); { const r = x - Math.floor(x / y) * y; return fl ? F(r) : I(r); }
    case '**': return fl || y < 0 ? F(x ** y) : I(x ** y);
    case '<': return B(x < y); case '>': return B(x > y); case '<=': return B(x <= y); case '>=': return B(x >= y);
  }
}

function callFn(name, args, env, line) {
  if (name === 'print') { env.out.push(args.map(pyStr).join(' ')); return NONE; }
  if (name === 'str' && args.length === 1) return S(pyStr(args[0]));
  if (name === 'int' && args.length === 1) {
    const a = args[0];
    if (a.t === 'str') { if (!/^\s*-?\d+\s*$/.test(a.v)) throw PyErr('ValueError', `invalid literal for int(): '${a.v}'`, line); return I(parseInt(a.v, 10)); }
    return I(Math.trunc(num(a)));
  }
  if (name === 'abs' && args.length === 1 && isNum(args[0])) return args[0].t === 'float' ? F(Math.abs(args[0].v)) : I(Math.abs(num(args[0])));
  if (name in env.vars) throw PyErr('TypeError', `'${tname(env.vars[name])}' object is not callable`, line);
  if (['input', 'len', 'range', 'float', 'max', 'min', 'round'].includes(name)) throw PyErr('NotSupported', `${name}() is not part of this short demo`, line);
  throw PyErr('NameError', `name '${name}' is not defined`, line);
}

function parseExpr(toks, line) {
  let p = 0;
  const peek = () => toks[p], next = () => toks[p++], isOp = (v) => toks[p] && toks[p].k === 'op' && toks[p].v === v;
  const prec = { or: 1, and: 2, '==': 4, '!=': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '//': 6, '%': 6, '**': 8 };
  function primary() {
    const t = next();
    if (!t) throw PyErr('SyntaxError', 'invalid syntax', line);
    if (t.k === 'num') return /[.eE]/.test(t.v) ? () => F(parseFloat(t.v)) : () => I(parseInt(t.v, 10));
    if (t.k === 'str') return () => S(t.v);
    if (t.k === 'op' && t.v === '(') { const e = expr(0); if (!isOp(')')) throw PyErr('SyntaxError', "'(' was never closed", line); next(); return e; }
    if (t.k === 'op' && t.v === '-') { const e = expr(7); return (env) => { const x = e(env); if (!isNum(x)) throw PyErr('TypeError', 'bad operand for unary -', line); return x.t === 'float' ? F(-x.v) : I(-num(x)); }; }
    if (t.k === 'name') {
      if (t.v === 'not') { const e = expr(3); return (env) => B(!truthy(e(env))); }
      if (t.v === 'True') return () => B(true);
      if (t.v === 'False') return () => B(false);
      if (t.v === 'None') return () => NONE;
      if (KW.has(t.v)) throw PyErr('SyntaxError', 'invalid syntax', line);
      const name = t.v;
      if (isOp('(')) {
        next(); const args = [];
        while (!isOp(')')) {
          if (!peek()) throw PyErr('SyntaxError', "'(' was never closed", line);
          args.push(expr(0));
          if (isOp(',')) next(); else if (!isOp(')')) throw PyErr('SyntaxError', 'invalid syntax. Perhaps you forgot a comma?', line);
        }
        next();
        return (env) => callFn(name, args.map((a) => a(env)), env, line);
      }
      return (env) => { if (!(name in env.vars)) throw PyErr('NameError', `name '${name}' is not defined`, line); return env.vars[name]; };
    }
    throw PyErr('SyntaxError', 'invalid syntax', line);
  }
  function expr(min) {
    let left = primary();
    for (;;) {
      const t = peek(); if (!t) break;
      const op = t.k === 'op' ? t.v : (t.k === 'name' && (t.v === 'and' || t.v === 'or')) ? t.v : null;
      if (!op || !(op in prec) || prec[op] < min) break;
      next();
      const pr = prec[op], right = expr(op === '**' ? pr : pr + 1), l = left;
      if (op === 'and') left = (env) => { const a = l(env); return truthy(a) ? right(env) : a; };
      else if (op === 'or') left = (env) => { const a = l(env); return truthy(a) ? a : right(env); };
      else left = (env) => binop(op, l(env), right(env), line);
    }
    return left;
  }
  const e = expr(0);
  if (p < toks.length) throw PyErr('SyntaxError', 'invalid syntax', line);
  return e;
}

function compile(src) {
  const lines = [];
  src.replace(/\t/g, '    ').split('\n').forEach((t, i) => { const s = stripComment(t); if (!s.trim()) return; lines.push({ ind: s.match(/^ */)[0].length, text: s.trim(), no: i + 1 }); });
  let i = 0;
  const first = (L) => (L.text.match(/^[A-Za-z_]+/) || [''])[0];
  const head = (L, kw) => { if (!L.text.endsWith(':')) throw PyErr('SyntaxError', "expected ':'", L.no); return L.text.slice(kw.length, -1).trim(); };
  const body = (L) => { i++; if (i >= lines.length || lines[i].ind <= L.ind) throw PyErr('IndentationError', `expected an indented block after line ${L.no}`, L.no); return block(lines[i].ind); };
  function block(ind) { const out = []; while (i < lines.length) { const L = lines[i]; if (L.ind < ind) break; if (L.ind > ind) throw PyErr('IndentationError', 'unexpected indent', L.no); out.push(stmt()); } return out; }
  function stmt() {
    const L = lines[i], f = first(L);
    if (f === 'if') {
      const br = [{ cond: parseExpr(tokenize(head(L, 'if'), L.no), L.no), body: body(L) }]; let els = null;
      while (i < lines.length && lines[i].ind === L.ind) {
        const M = lines[i], g = first(M);
        if (g === 'elif') br.push({ cond: parseExpr(tokenize(head(M, 'elif'), M.no), M.no), body: body(M) });
        else if (g === 'else') { if (M.text.replace(/\s/g, '') !== 'else:') throw PyErr('SyntaxError', "expected ':'", M.no); els = body(M); break; }
        else break;
      }
      return { k: 'if', br, els, no: L.no };
    }
    if (f === 'elif' || f === 'else') throw PyErr('SyntaxError', 'invalid syntax', L.no);
    if (['for', 'while', 'def', 'import', 'class', 'try', 'return'].includes(f)) throw PyErr('NotSupported', `'${f}' is not part of this short demo`, L.no);
    if (f === 'pass') { i++; return { k: 'pass' }; }
    const toks = tokenize(L.text, L.no), ai = toks.findIndex((t) => t.k === 'op' && ['=', '+=', '-=', '*='].includes(t.v));
    if (ai === 1 && toks[0].k === 'name' && !KW.has(toks[0].v)) { const e = parseExpr(toks.slice(2), L.no); i++; return { k: 'set', name: toks[0].v, op: toks[1].v, e, no: L.no }; }
    if (ai >= 0) throw PyErr('SyntaxError', "cannot assign here. Maybe you meant '==' instead of '='?", L.no);
    const e = parseExpr(toks, L.no); i++; return { k: 'expr', e, no: L.no };
  }
  return block(0);
}

function exec(stmts, env) {
  for (const s of stmts) {
    if (++env.steps > 5000) throw PyErr('RuntimeError', 'too many steps', s.no);
    if (s.k === 'set') {
      let v = s.e(env);
      if (s.op !== '=') { if (!(s.name in env.vars)) throw PyErr('NameError', `name '${s.name}' is not defined`, s.no); v = binop(s.op[0], env.vars[s.name], v, s.no); }
      env.vars[s.name] = v;
    } else if (s.k === 'expr') s.e(env);
    else if (s.k === 'if') { let hit = false; for (const b of s.br) { if (truthy(b.cond(env))) { exec(b.body, env); hit = true; break; } } if (!hit && s.els) exec(s.els, env); }
  }
}

function runPy(src) {
  const env = { vars: {}, out: [], steps: 0 };
  try { exec(compile(src), env); return { out: env.out, err: null }; }
  catch (e) { return { out: env.out, err: e.py || { type: 'Error', msg: e.message, line: 0 } }; }
}

const HELP = {
  ZeroDivisionError: 'You divided by zero. A program should check before it divides. Press Add a check to see one way.',
  NameError: 'Python does not know that name yet. Check the spelling, or give it a value on an earlier line.',
  SyntaxError: 'Python could not read that line. Check the quotes, the brackets and the colon after if or else.',
  IndentationError: 'The spaces at the start of a line are off. Lines inside if or else need the same extra indent.',
  TypeError: 'Two kinds of value got mixed. In print, separate text and numbers with a comma.',
  ValueError: 'That value cannot be converted. Check what is inside int().',
  NotSupported: 'This short demo runs a small part of Python. The full product runs all of it.'
};

/* ---------- the ask box: three sample lessons ---------- */
const SCENES = {
  money: {
    q: 'Why does money grow faster the longer I leave it invested?',
    steps: ['Each year, interest is added to your money.', 'The next year you also earn interest on that interest.', 'So the curve bends upward. Drag the sliders to see it.']
  },
  circuit: {
    q: 'What happens to the current if I double the resistance?',
    steps: ['Voltage pushes charge around the loop.', 'Resistance holds it back.', 'Current is voltage divided by resistance. Double the resistance and watch.']
  },
  code: {
    q: 'How do I split a bill equally in Python?',
    steps: ['Store the bill and the number of people.', 'Two slashes divide and drop the remainder.', 'Your turn. Change a value and press Run.']
  }
};
const picks = $$('.ask-pick [role="tab"]');
const askQ = $('#askQ'), askSteps = $('#askSteps');
let current = null, timers = [];
const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
const money = (n) => Math.round(n).toLocaleString();

/* money */
const chart = $('#chart'), rate = $('#rate'), years = $('#years');
function drawMoney(animate) {
  const r = Number(rate.value) / 100, n = Number(years.value), P = 10000;
  const end = P * (1 + r) ** n, simple = P * (1 + r * n);
  $('#rateOut').textContent = rate.value + '%';
  $('#yearsOut').textContent = years.value;
  const bars = [];
  for (let t = 0; t <= n; t++) {
    const s = P * (1 + r * t), c = P * (1 + r) ** t;
    bars.push(`<div class="bar"><i class="top" style="height:${(((c - s) / end) * 100).toFixed(2)}%"></i><i class="base" style="height:${((s / end) * 100).toFixed(2)}%"></i></div>`);
  }
  chart.innerHTML = bars.join('');
  $('#moneyRead').innerHTML = `Put in ${money(P)} of any currency. It grows to <b>${money(end)}</b> in ${n} years, and <b>${money(end - simple)}</b> of that is interest earned on interest.`;
  if (animate && !reduced) {
    [...chart.children].forEach((b, i) => {
      b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 520, delay: i * 26, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
      b.style.transformOrigin = 'bottom';
    });
  }
}
rate.addEventListener('input', () => drawMoney(false));
years.addEventListener('input', () => drawMoney(false));

/* circuit */
const wire = $('#wire'), charges = $('#charges'), volts = $('#volts'), ohms = $('#ohms');
const NS = 'http://www.w3.org/2000/svg';
const DOTS = 12;
let wireLen = 0, offset = 0, amps = 2, circuitRaf = 0, lastTs = 0;
function placeCharges() {
  [...charges.children].forEach((dot, i) => {
    const p = wire.getPointAtLength((offset + (i / DOTS) * wireLen) % wireLen);
    dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
  });
}
function drawCircuit() {
  amps = Number(volts.value) / Number(ohms.value);
  $('#voltsOut').textContent = volts.value + ' V';
  $('#ohmsOut').textContent = ohms.value + ' Ω';
  $('#circuitRead').innerHTML = `Current = ${volts.value} V ÷ ${ohms.value} Ω = <b>${amps.toFixed(amps < 10 ? 2 : 1)} A</b>. The dots move faster when more current flows.`;
}
function spin(ts) {
  if (current !== 'circuit') return;
  const dt = lastTs ? Math.min(60, ts - lastTs) : 16;
  lastTs = ts;
  offset = (offset + amps * dt * 0.035) % wireLen;
  placeCharges();
  circuitRaf = requestAnimationFrame(spin);
}
if (wire && wire.getTotalLength) {
  wireLen = wire.getTotalLength();
  for (let i = 0; i < DOTS; i++) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', 5.5); c.setAttribute('fill', '#d9ff00');
    charges.append(c);
  }
  placeCharges();
}
volts.addEventListener('input', drawCircuit);
ohms.addEventListener('input', drawCircuit);

/* code */
const TEACHER = 'total = 1250\npeople = 4\nshare = total // people\nprint("Each person pays", share)\n';
const code = $('#code'), out = $('#out'), gutter = $('#gutter');
let taught = false;
const drawGutter = () => { gutter.textContent = Array.from({ length: Math.max(1, code.value.split('\n').length) }, (_, i) => i + 1).join('\n'); };
function run() {
  const res = runPy(code.value);
  out.className = res.err ? 'err' : '';
  out.textContent = (res.out.join('\n') + (res.err ? `${res.out.length ? '\n' : ''}${res.err.type}: ${res.err.msg}${res.err.line ? ` (line ${res.err.line})` : ''}` : '')) || '(the program printed nothing)';
  $('#loopSays').hidden = !res.err;
  if (res.err) $('#loopText').textContent = HELP[res.err.type] || 'Something went wrong. Read the line number, then look only at that line.';
}
function handOver() {
  taught = true;
  code.readOnly = false;
  $$('#scene-code button').forEach((b) => { b.disabled = false; });
}
function teach() {
  if (taught) return;
  if (reduced) { code.value = TEACHER; drawGutter(); run(); handOver(); return; }
  let n = code.value.length;
  const tick = () => {
    if (current !== 'code') return;
    n += 1;
    code.value = TEACHER.slice(0, n);
    drawGutter();
    if (n < TEACHER.length) { later(tick, TEACHER[n - 1] === '\n' ? 240 : 24); return; }
    later(() => { run(); handOver(); }, 300);
  };
  later(tick, 500);
}
code.addEventListener('input', drawGutter);
code.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
$('#run').addEventListener('click', run);
$('#reset').addEventListener('click', () => { code.value = TEACHER; drawGutter(); run(); });
$('#breakBtn').addEventListener('click', (e) => {
  const line = e.currentTarget.dataset.line;
  code.value = /^people\s*=.*$/m.test(code.value) ? code.value.replace(/^people\s*=.*$/m, line) : `${line}\n${code.value}`;
  drawGutter(); run();
});

const peopleNow = () => { const m = code.value.match(/^people\s*=\s*(.+)$/m); return m ? m[1].trim() : '0'; };
$('#fixBtn').addEventListener('click', () => {
  code.value = `total = 1250\npeople = ${peopleNow()}\nif people == 0:\n    print("Add at least one person")\nelse:\n    share = total // people\n    print("Each person pays", share)\n`;
  drawGutter(); run();
});

/* choosing a question */
function choose(name, focus) {
  timers.forEach(clearTimeout); timers = [];
  cancelAnimationFrame(circuitRaf); lastTs = 0;
  current = name;
  const scene = SCENES[name];
  picks.forEach((p) => {
    const on = p.dataset.scene === name;
    p.setAttribute('aria-selected', String(on));
    p.tabIndex = on ? 0 : -1;
    document.getElementById(p.getAttribute('aria-controls')).hidden = !on;
    if (on && focus) p.focus();
  });
  askSteps.innerHTML = scene.steps.map((s) => `<li>${s}</li>`).join('');
  const lis = [...askSteps.children];
  const say = (i) => lis.forEach((li, k) => { li.className = k < i ? 'said' : k === i ? 'now' : ''; });
  if (reduced) {
    askQ.textContent = scene.q;
    lis.forEach((li) => { li.className = 'said'; });
  } else {
    let n = 0;
    const type = () => { n += 2; askQ.textContent = scene.q.slice(0, n); if (n < scene.q.length) later(type, 22); };
    type();
    say(0); later(() => say(1), 2600); later(() => say(2), 5200); later(() => say(3), 9000);
  }
  if (name === 'money') drawMoney(true);
  if (name === 'circuit') { drawCircuit(); if (!reduced) circuitRaf = requestAnimationFrame(spin); }
  if (name === 'code') teach();
}
picks.forEach((p, i) => {
  p.addEventListener('click', () => choose(p.dataset.scene));
  p.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); choose(picks[(i + (e.key === 'ArrowRight' ? 1 : picks.length - 1)) % picks.length].dataset.scene, true); }
  });
});
$$('.q-cloud button').forEach((b) => b.addEventListener('click', () => {
  choose(b.dataset.scene);
  $('#ask').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
}));
drawCircuit();
choose('money');

/* ---------- the loop ribbon ---------- */
const track = $('#track'), token = $('#token');
if (track && track.getTotalLength) {
  const len = track.getTotalLength();
  const STATIONS = [['Ask', 0.625, -44], ['Try', 0.875, 66], ['Build', 0.125, -44], ['Prove', 0.375, 66], ['Share', 0, 104]];
  STATIONS.forEach(([name, at, dy]) => {
    const p = track.getPointAtLength(len * at);
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 9); c.setAttribute('class', 'st');
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', p.x); t.setAttribute('y', p.y + dy); t.setAttribute('text-anchor', 'middle'); t.textContent = name;
    $('#stations').append(c, t);
  });
  if (!reduced) {
    let visible = false, start = null, raf = 0;
    const LAP = 16000;
    const step = (ts) => {
      if (start === null) start = ts;
      const p = track.getPointAtLength(len * ((0.5 + ((ts - start) % LAP) / LAP) % 1));
      token.setAttribute('cx', p.x); token.setAttribute('cy', p.y);
      if (visible) raf = requestAnimationFrame(step);
    };
    const ribbonWatch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(step);
    });
    ribbonWatch.observe($('#ribbon'));
  }
}
}
