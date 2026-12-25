(() => {
'use strict';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const NS = 'http://www.w3.org/2000/svg';

/* Systems under pressure */
const systems = $('#systems');
const traffic = $('#traffic');
const addServer = $('#add-server');
const removeServer = $('#remove-server');
const challenge = $('#challenge');
const serverUnits = $$('[data-server]');
const serverPaths = $$('[data-server-line]');
const perServer = 800;
const initialSystem = { traffic: 650, servers: 1, challenge: 'ready', outage: false };
const system = { ...initialSystem };
let recoveryTimer;
const routes = $$('[data-request-route]').map((path) => ({ path, length: path.getTotalLength() }));

// The diagram condenses many requests into a few visible packets, distributed round-robin.
const packetLayer = $('#request-dots');
const dots = Array.from({ length: 40 }, () => {
  const dot = document.createElementNS(NS, 'circle');
  dot.setAttribute('r', '1.85');
  dot.setAttribute('hidden', '');
  packetLayer.append(dot);
  return dot;
});
let lastDotCount = 0;

function paintPackets(visiblePackets) {
  const points = visiblePackets.map(({ route, distance }) => routes[route].path.getPointAtLength(distance));
  points.forEach((point, i) => {
    const dot = dots[i];
    dot.setAttribute('cx', point.x);
    dot.setAttribute('cy', point.y);
    if (i >= lastDotCount) dot.removeAttribute('hidden');
  });
  for (let i = visiblePackets.length; i < lastDotCount; i++) dots[i].setAttribute('hidden', '');
  lastDotCount = visiblePackets.length;
}

function showPacketDistribution() {
  const count = 2 + Math.round(system.traffic / 360);
  const diagram = Array.from({ length: count }, (_, index) => ({
    route: 0, distance: routes[0].length * (index + 1) / (count + 1)
  }));
  for (let route = 1; route <= system.servers; route++) {
    diagram.push({ route, distance: routes[route].length * .66 });
  }
  paintPackets(diagram);
}

function updateSystem(action) {
  const wasOverloaded = systems.dataset.state === 'over';
  const capacity = system.servers * perServer;
  const utilization = system.traffic / capacity;
  const overloaded = utilization > 1;
  const busy = utilization > .9;
  const latency = Math.round(30 + 90 * utilization ** 3 + Math.max(0, utilization - 1) * 1000);
  systems.dataset.state = overloaded ? 'over' : busy ? 'busy' : 'steady';
  $('#capacity').textContent = capacity + ' req/s';
  $('#latency').textContent = latency + ' ms';
  $('#load').textContent = Math.round(utilization * 100) + '%';
  $('#traffic-value').textContent = system.traffic + ' req/s';
  traffic.setAttribute('aria-valuetext', system.traffic + ' requests per second');
  $('#server-value').textContent = system.servers;
  serverUnits.forEach((unit, i) => unit.toggleAttribute('data-offline', i >= system.servers));
  serverPaths.forEach((path, i) => path.toggleAttribute('data-offline', i >= system.servers));

  showPacketDistribution();
  const recovered = action !== 'reset' && wasOverloaded && !overloaded;
  clearTimeout(recoveryTimer);
  systems.toggleAttribute('data-recovered', recovered);
  if (recovered) recoveryTimer = setTimeout(() => systems.removeAttribute('data-recovered'), 1100);
  if (system.challenge === 'active' && !overloaded) system.challenge = 'solved';
  addServer.disabled = system.servers >= serverUnits.length;
  removeServer.disabled = system.servers <= 1;
  challenge.disabled = system.challenge === 'active' || overloaded;
  $('#system-hint').hidden = !overloaded;

  let message = 'Your system is handling the traffic.';
  if (overloaded) message = 'Demand is exceeding available capacity.';
  else if (busy) message = 'The system is nearing capacity. Response time is rising.';
  if (system.challenge === 'active') {
    const event = system.outage ? 'A server went offline during the spike.' : 'Traffic spiked to 2,200 requests per second.';
    message = event + ' Add capacity or reduce traffic to recover.';
  } else if (system.challenge === 'solved' && recovered) {
    message = action === 'traffic'
      ? 'Reducing traffic brought response time down. The system has recovered.'
      : 'Extra capacity brought response time down. The system can handle the spike.';
  } else if (recovered) {
    message = 'The system recovered. Test a traffic spike to see how it handles a sudden change.';
  }

  const feedback = $('#system-status');
  if (feedback.textContent !== message) feedback.textContent = message;
}

traffic.addEventListener('input', () => {
  system.traffic = traffic.valueAsNumber;
  updateSystem('traffic');
});
function changeServers(amount) {
  system.servers += amount;
  updateSystem();
  const control = amount > 0 ? addServer : removeServer;
  if (control.disabled) (amount > 0 ? removeServer : addServer).focus();
}
addServer.addEventListener('click', () => changeServers(1));
removeServer.addEventListener('click', () => changeServers(-1));
challenge.addEventListener('click', () => {
  system.outage = system.servers === serverUnits.length;
  if (system.outage) system.servers -= 1;
  system.challenge = 'active';
  system.traffic = 2200;
  traffic.value = system.traffic;
  updateSystem();
  addServer.focus();
});
systems.addEventListener('reset', (event) => {
  event.preventDefault();
  Object.assign(system, initialSystem);
  traffic.value = system.traffic;
  updateSystem('reset');
});
$('.system-controls').disabled = false;
$('#system-reset').disabled = false;
updateSystem();

/* Prepared lessons */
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
let current = null;
const money = (number) => Math.round(number).toLocaleString();

/* money */
const chart = $('#chart'), rate = $('#rate'), years = $('#years');
const bars = Array.from({ length: Number(years.max) + 1 }, () => {
  const bar = document.createElement('div');
  bar.className = 'bar';
  bar.append(document.createElement('i'));
  chart.append(bar);
  return bar;
});

function drawMoney() {
  const r = Number(rate.value) / 100, n = Number(years.value), P = 10000;
  const end = P * (1 + r) ** n, simple = P * (1 + r * n);
  $('#rateOut').textContent = rate.value + '%';
  $('#yearsOut').textContent = years.value;
  bars.forEach((bar, year) => {
    bar.hidden = year > n;
    if (bar.hidden) return;
    const base = P * (1 + r * year);
    const total = P * (1 + r) ** year;
    bar.style.setProperty('--bar-height', (total / end).toFixed(4));
    bar.style.setProperty('--bar-base', (base / total * 100).toFixed(2) + '%');
  });
  $('#moneyRead').innerHTML = `Put in ${money(P)} of any currency. It grows to <b>${money(end)}</b> in ${n} years, and <b>${money(end - simple)}</b> of that is interest earned on interest.`;
}
rate.addEventListener('input', drawMoney);
years.addEventListener('input', drawMoney);

/* circuit */
const wire = $('#wire'), charges = $('#charges'), volts = $('#volts'), ohms = $('#ohms');
const chargeDots = Array.from({ length: 12 }, () => {
  const dot = document.createElementNS(NS, 'circle');
  dot.setAttribute('r', 4.5);
  charges.append(dot);
  return dot;
});
let circuitPoints;

function drawCircuit() {
  const amps = Number(volts.value) / Number(ohms.value);
  const count = Math.max(1, Math.min(chargeDots.length, Math.ceil(amps * 2)));
  if (!circuitPoints) {
    const length = wire.getTotalLength();
    circuitPoints = Array.from({ length: 60 }, (_, i) => wire.getPointAtLength(i * length / 60));
  }
  chargeDots.forEach((dot, i) => {
    dot.toggleAttribute('hidden', i >= count);
    if (i >= count) return;
    const point = circuitPoints[Math.floor(i * circuitPoints.length / count)];
    dot.setAttribute('cx', point.x);
    dot.setAttribute('cy', point.y);
  });
  $('#voltsOut').textContent = volts.value + ' V';
  $('#ohmsOut').textContent = ohms.value + ' Ω';
  $('#circuitRead').innerHTML = `Current = ${volts.value} V ÷ ${ohms.value} Ω = <b>${amps.toFixed(amps < 10 ? 2 : 1)} A</b>. More current means more charge passes a point each second.`;
}
volts.addEventListener('input', drawCircuit);
ohms.addEventListener('input', drawCircuit);

/* Load the existing Python subset on first use. */
const HELP = {
  ZeroDivisionError: 'You divided by zero. A program should check before it divides. Press Add a check to see one way.',
  NameError: 'Python does not know that name yet. Check the spelling, or give it a value on an earlier line.',
  SyntaxError: 'Python could not read that line. Check the quotes, the brackets and the colon after if or else.',
  IndentationError: 'The spaces at the start of a line are off. Lines inside if or else need the same extra indent.',
  TypeError: 'Two kinds of value got mixed. In print, separate text and numbers with a comma.',
  ValueError: 'That value cannot be converted. Check what is inside int().',
  NotSupported: 'This short demo runs a small part of Python. Try using the statements in the example.'
};


const TEACHER = 'total = 1250\npeople = 4\nshare = total // people\nprint("Each person pays", share)\n';
const code = $('#code'), out = $('#out'), gutter = $('#gutter');
let interpreter, interpreterRequest;
function syncEditorScroll() { gutter.scrollTop = code.scrollTop; }
function drawGutter() {
  gutter.textContent = code.value.split('\n').map((line, index) => index + 1).join('\n');
  syncEditorScroll();
}

function run() {
  if (!interpreter) {
    teach();
    return;
  }
  const res = interpreter(code.value);
  out.className = res.err ? 'err' : '';
  const error = res.err;
  const output = res.out.slice();
  if (error) output.push(error.type + ': ' + error.msg + (error.line ? ' (line ' + error.line + ')' : ''));
  out.textContent = output.join('\n') || '(the program printed nothing)';
  $('#loopSays').hidden = !error;
  if (error) $('#loopText').textContent = HELP[error.type] || 'Read the line number, then look at what happened on that line.';
}
function teach() {
  if (interpreter || interpreterRequest) return;
  code.value = TEACHER;
  drawGutter();
  out.textContent = 'Loading the Python demo…';
  $('#run').disabled = true;
  interpreterRequest = import('./python.js?v=frontier-3')
    .then(({ runPy }) => {
      interpreter = runPy;
      code.readOnly = false;
      $$('#scene-code button').forEach((button) => { button.disabled = false; });
      run();
    })
    .catch(() => {
      out.textContent = 'The Python demo could not load. Press Run to try again.';
      $('#run').disabled = false;
    })
    .finally(() => { interpreterRequest = null; });
}
code.addEventListener('input', drawGutter);
code.addEventListener('scroll', syncEditorScroll);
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


const lessonPanels = new Map(picks.map((pick) => [
  pick.dataset.scene, document.getElementById(pick.getAttribute('aria-controls'))
]));
function choose(name, focus = false) {
  if (current === name) {
    if (focus) picks.find((pick) => pick.dataset.scene === name).focus();
    return;
  }
  const next = lessonPanels.get(name);
  current = name;
  $('#ask').dataset.lesson = name;
  picks.forEach((pick) => {
    const selected = pick.dataset.scene === name;
    pick.setAttribute('aria-selected', String(selected));
    pick.tabIndex = selected ? 0 : -1;
    if (selected && focus) pick.focus();
  });
  lessonPanels.forEach((panel) => {
    panel.hidden = panel !== next;
    panel.inert = panel !== next;
  });
  const scene = SCENES[name];
  askQ.textContent = scene.q;
  askSteps.replaceChildren(...scene.steps.map((step) => {
    const item = document.createElement('li');
    item.textContent = step;
    return item;
  }));
  if (name === 'code') teach();
  if (name === 'circuit') drawCircuit();
}

picks.forEach((pick, index) => {
  pick.addEventListener('click', () => choose(pick.dataset.scene));
  pick.addEventListener('keydown', (event) => {
    const destinations = {
      ArrowRight: (index + 1) % picks.length,
      ArrowLeft: (index + picks.length - 1) % picks.length,
      Home: 0,
      End: picks.length - 1
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    choose(picks[destinations[event.key]].dataset.scene, true);
  });
});
drawMoney();
choose('money');

})();
