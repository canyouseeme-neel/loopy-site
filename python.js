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
    if (a.t === 'str' && b.t === 'str') {
      if (a.v.length + b.v.length > 16000) throw PyErr('RuntimeError', 'the resulting text is too long for this demo', line);
      return S(a.v + b.v);
    }
    throw PyErr('TypeError', 'can only join text with text. Use a comma in print, or str()', line);
  }
  if (op === '*' && (a.t === 'str' || b.t === 'str')) {
    const s = a.t === 'str' ? a : b, n = a.t === 'str' ? b : a;
    if (n.t !== 'int') throw PyErr('TypeError', "can't multiply text by a non-integer", line);
    const repeats = Math.max(0, n.v);
    if (!Number.isFinite(repeats) || repeats * s.v.length > 16000) {
      throw PyErr('RuntimeError', 'the resulting text is too long for this demo', line);
    }
    return S(s.v.repeat(repeats));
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
  if (name === 'print') {
    const text = args.map(pyStr).join(' ');
    env.outputLength += text.length + 1;
    if (env.outputLength > 24000) throw PyErr('RuntimeError', 'too much output for this demo', line);
    env.out.push(text);
    return NONE;
  }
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

export function runPy(src) {
  const env = { vars: Object.create(null), out: [], steps: 0, outputLength: 0 };
  try { exec(compile(src), env); return { out: env.out, err: null }; }
  catch (e) { return { out: env.out, err: e.py || { type: 'Error', msg: e.message, line: 0 } }; }
}
