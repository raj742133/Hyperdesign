{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icon = (id, style = '') => `<svg class="icon" style="${style}"><use href="#i-${id}"/></svg>`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* Sample data */
const queue = [
  { id: 4482, who: 'Mara Lindqvist', carrier: 'Royal Mail', st: 'ready' },
  { id: 4481, who: 'Theo Okafor', carrier: 'Evri', st: 'printed' },
  { id: 4480, who: 'Ines Duarte', carrier: 'DPD', st: 'printed' }
];
const orders = [
  { id: 4482, who: 'Mara Lindqvist', items: 2, carrier: 'Royal Mail', st: 'Ready', total: 48.0 },
  { id: 4481, who: 'Theo Okafor', items: 1, carrier: 'Evri', st: 'Printed', total: 22.5 },
  { id: 4480, who: 'Ines Duarte', items: 3, carrier: 'DPD', st: 'Printed', total: 91.2 },
  { id: 4479, who: 'Priya Raman', items: 1, carrier: 'DPD', st: 'In transit', total: 35.0 },
  { id: 4478, who: 'Jonas Becker', items: 4, carrier: 'Royal Mail', st: 'Delivered', total: 126.4 },
  { id: 4477, who: 'Aiko Tanaka', items: 2, carrier: 'Evri', st: 'Late', total: 54.9 },
  { id: 4476, who: 'Sam Whitfield', items: 1, carrier: 'Royal Mail', st: 'Delivered', total: 19.0 },
  { id: 4475, who: 'Lena Moreau', items: 2, carrier: 'DPD', st: 'Delivered', total: 63.3 }
];
const stTone = { Ready: 'primary', Printed: 'neutral', 'In transit': 'info', Delivered: 'success', Late: 'warning' };
const weeks = ['Oct 6', 'Oct 13', 'Oct 20', 'Oct 27', 'Nov 3', 'Nov 10', 'Nov 17', 'Nov 24', 'Dec 1', 'Dec 8', 'Dec 15', 'Dec 22'];
const total = [380, 402, 395, 420, 431, 455, 470, 512, 560, 590, 610, 642];
const same = [232, 257, 261, 298, 318, 355, 381, 440, 498, 543, 568, 603];

/* Theme: light, dark or system, with a one-step cross-fade */
const root = document.documentElement;
const themeSeg = $('#theme');
let theme = 'system';
try { theme = localStorage.getItem('waybill-theme') || 'system'; } catch (e) {}
const applyTheme = v => {
  theme = v;
  if (v === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', v);
  $$('button', themeSeg).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  glide(themeSeg);
  try { localStorage.setItem('waybill-theme', v); } catch (e) {}
};

/* Sliding highlight for every .seg */
function glide(seg) {
  const on = seg.querySelector('[aria-selected="true"],[aria-pressed="true"]');
  const g = seg.querySelector('.glide');
  if (!on || !g || !on.offsetWidth) return;
  g.style.width = on.offsetWidth + 'px';
  g.style.transform = `translateX(${on.offsetLeft}px)`;
}
const glideAll = () => $$('.seg').forEach(glide);
const segRO = new ResizeObserver(glideAll);
$$('.seg').forEach(s => segRO.observe(s));
themeSeg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) applyTheme(b.dataset.v); });

/* Toasts: stay 5s, pause while hovered */
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = `<span class="dot"></span><span>${esc(msg)}</span>`;
  $('#toasts').append(t);
  let left = 5000, start = Date.now(), timer;
  const go = () => { start = Date.now(); timer = setTimeout(() => t.remove(), left); };
  t.addEventListener('mouseenter', () => { clearTimeout(timer); left -= Date.now() - start; });
  t.addEventListener('mouseleave', go);
  go();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-toast]'); if (b) toast(b.dataset.toast); });

/* Count-up, once, on first view */
const counted = new WeakSet();
function countUp(el) {
  if (counted.has(el)) return; counted.add(el);
  const end = +el.dataset.to, pre = el.dataset.pre || '', suf = el.dataset.suf || '', dec = +(el.dataset.dec || 0);
  const fmt = v => pre + v.toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
  if (reduced.matches) { el.textContent = fmt(end); return; }
  const t0 = performance.now(), dur = 450;
  const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - (1 - p) ** 3; el.textContent = fmt(end * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const countIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countUp(e.target); countIO.unobserve(e.target); } }), { threshold: 0.4 });
const watchCounts = scope => $$('[data-to]', scope).forEach(el => countIO.observe(el));
const stat = (label, to, opt = {}) => `<div class="stat"><span class="label muted">${label}</span><span class="n num" data-to="${to}" data-pre="${opt.pre || ''}" data-suf="${opt.suf || ''}" data-dec="${opt.dec || 0}">${opt.pre || ''}0${opt.suf || ''}</span>${opt.chg ? `<span class="chg ${opt.down ? 'down' : 'up'}">${opt.chg.replace(/^([↑↓]) /, (m, a) => icon(a === '↑' ? 'arrow-up' : 'arrow-down', 'width:var(--icon-sm);height:var(--icon-sm);stroke-width:var(--icon-stroke-sm)'))}</span>` : ''}</div>`;

/* Home */
$('#hero-rows').innerHTML = queue.map(q => `<div style="display:flex;align-items:center;gap:var(--space-3);padding:var(--space-2) var(--space-3);border-radius:var(--radius-md);background:var(--color-surface-sunken)"><span class="small num" style="font-weight:var(--weight-medium)">#${q.id}</span><span class="small muted" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(q.who)} · ${esc(q.carrier)}</span><span class="badge ${q.st === 'ready' ? 'primary' : 'neutral'}">${q.st === 'ready' ? 'Ready' : 'Printed'}</span></div>`).join('');
const how = [
  ['Orders come in', 'From Shopify, WooCommerce or a CSV, every few minutes.'],
  ['Rates are picked', 'The cheapest carrier that still meets your promised date.'],
  ['Labels print', 'One click prints the batch and books the pickup.'],
  ['Customers follow along', 'Tracking emails in your voice, returns on their own.']
];
/* Animated steps: each dot holds its number and a check that draws in; the line fills with the spring. */
const pip = i => `<span class="pip" aria-hidden="true"><span class="n">${i + 1}</span><svg class="icon tick" viewBox="0 0 24 24"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>`;
function setSteps(list, at, stagger = 0) {
  [...list.children].forEach((li, i) => {
    const was = li.classList.contains('done');
    li.classList.toggle('done', i < at);
    li.style.setProperty('--d', stagger && i < at && !was ? (i * stagger) + 'ms' : '0ms');
    li.querySelector('.sr').textContent = i < at ? ' (done)' : '';
    if (i === at) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
}
$('#how').innerHTML = how.map(([h, p], i) => `<li>${pip(i)}<strong>${h}<span class="sr"></span></strong><span class="small muted">${p}</span></li>`).join('');
if (reduced.matches || !('IntersectionObserver' in window)) setSteps($('#how'), 3);
else {
  setSteps($('#how'), 0);
  const howIO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { howIO.disconnect(); setSteps($('#how'), 3, 140); } }, { threshold: 0.35 });
  howIO.observe($('#how'));
}
const feats = [
  ['truck', 'Cheapest on-time rate', 'Compares every carrier you connect, per parcel, against the delivery date you showed at checkout.', 'features'],
  ['undo-2', 'Returns without email', 'A returns page in your colours. Customers print their own label, you approve with one tap.', 'features'],
  ['map-pin', 'Tracking that sounds like you', 'One page for every carrier, with emails that use your words instead of the carrier’s.', 'features']
];
$('#feature-cards').innerHTML = feats.map(([i, h, p, href]) => `<a class="card" href="#${href}"><span class="icon-tile">${icon(i)}</span><h3 class="h4">${h}</h3><p class="small muted">${p}</p><span class="label" style="color:var(--color-primary-text);display:inline-flex;gap:var(--space-1);align-items:center">Try it ${icon('arrow-right', 'width:16px;height:16px')}</span></a>`).join('');
$('#band-stats').innerHTML = [
  stat('Labels printed', 1812),
  stat('Shipped the same day', 94, { suf: '%' }),
  stat('Saved on postage', 412, { pre: '$' }),
  stat('Hours back each week', 6)
].join('');

/* Features: tabs with arrow keys */
const ftabs = $('#ftabs');
const tabs = $$('[role="tab"]', ftabs);
function selectTab(t, focus) {
  tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
  if (focus) t.focus();
  glide(ftabs);
}
ftabs.addEventListener('click', e => { const t = e.target.closest('[role="tab"]'); if (t) selectTab(t); });
ftabs.addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement); if (i < 0) return;
  const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!n) return;
  e.preventDefault(); selectTab(tabs[(i + n + tabs.length) % tabs.length], true);
});

const rates = [
  ['Evri', '2 to 3 days', 3.49, 'Arrives Thu'],
  ['Royal Mail Tracked 48', '2 days', 3.95, 'Arrives Wed', true],
  ['DPD Next Day', '1 day', 6.80, 'Arrives Tue']
];
$('#rates').insertAdjacentHTML('beforeend', rates.map(([c, d, p, a, best], i) => `<label class="rate"><span class="check"><input type="radio" name="rate" ${best ? 'checked' : ''}></span><span><span class="label">${c}</span>${best ? ' <span class="badge success">Best on time</span>' : ''}<br><span class="caption subtle">${d} · ${a}</span></span><span class="label num">£${p.toFixed(2)}</span></label>`).join(''));
$('#buy-label').addEventListener('click', async e => {
  const b = e.currentTarget; const lbl = b.querySelector('span');
  b.disabled = true; b.setAttribute('aria-busy', 'true'); b.querySelector('svg').outerHTML = '<span class="spinner"></span>';
  await new Promise(r => setTimeout(r, 900));
  b.disabled = false; b.removeAttribute('aria-busy'); b.querySelector('.spinner').outerHTML = icon('printer');
  toast(`Label for order 4482 printed. ${lbl.textContent === 'Buy and print' ? 'Pickup booked for 4 PM.' : ''}`);
});
const hold = $('#void'); let holdT;
const holdOn = () => { hold.classList.add('holding'); holdT = setTimeout(() => { hold.classList.remove('holding'); toast('Label voided. The £3.95 goes back to your balance.'); }, 1200); };
const holdOff = () => { clearTimeout(holdT); hold.classList.remove('holding'); };
hold.addEventListener('pointerdown', holdOn); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hold.addEventListener(ev, holdOff));
hold.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); holdOn(); } });
hold.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') holdOff(); });

/* Live feedback: check on blur, then on every key once a field has been wrong */
function live(input, test, msgs) {
  const out = $('#' + input.getAttribute('aria-describedby'));
  let wrong = false;
  const check = show => {
    const err = test(input.value.trim());
    if (err && show) { wrong = true; input.setAttribute('aria-invalid', 'true'); out.className = 'err'; out.innerHTML = icon('circle-alert', 'width:14px;height:14px') + esc(err); }
    else if (!err && wrong) { input.removeAttribute('aria-invalid'); out.className = 'ok'; out.textContent = msgs.ok; }
    return !err;
  };
  input.addEventListener('blur', () => input.value && check(true));
  input.addEventListener('input', () => wrong && check(true));
  return () => check(true);
}
const emailErr = v => !v ? 'Enter your email' : !/^[^@\s]+@[^@\s]+$/.test(v) ? 'Add the @ and the part after it' : !/\.[a-z]{2,}$/i.test(v) ? 'Add the part after the dot, like .com' : '';
const rOrder = live($('#r-order'), v => !v ? 'Enter your order number' : !/^\d{4}$/.test(v) ? 'Order numbers are four digits' : '', { ok: 'Looks right' });
const rEmail = live($('#r-email'), emailErr, { ok: 'Looks right' });
$('#return-form').addEventListener('submit', e => {
  e.preventDefault();
  if ([rOrder(), rEmail()].every(Boolean)) toast(`Return label for order ${$('#r-order').value.trim()} sent to ${$('#r-email').value.trim()}.`);
});

const trackSteps = ['Label made', 'Picked up', 'In transit', 'Out for delivery', 'Delivered'];
let trackAt = 2;
function drawTrack() {
  $('#track').style.gridTemplateColumns = window.innerWidth > 640 ? `repeat(${trackSteps.length}, minmax(0, 1fr))` : '';
  if (!$('#track').children.length) $('#track').innerHTML = trackSteps.map((s, i) => `<li>${pip(i)}<span class="small">${s}<span class="sr"></span></span></li>`).join('');
  setSteps($('#track'), trackAt);
  const b = $('#track-badge'); const done = trackAt >= trackSteps.length;
  b.className = 'badge ' + (done ? 'success' : 'info'); b.textContent = done ? 'Delivered' : trackSteps[trackAt];
  $('#advance').textContent = done ? 'Start over' : 'Move parcel forward';
}
$('#advance').addEventListener('click', () => { trackAt = trackAt >= trackSteps.length ? 0 : trackAt + 1; drawTrack(); });
addEventListener('resize', drawTrack);
drawTrack();

/* Pricing */
const plans = [
  { name: 'Starter', m: 0, y: 0, for: 'Trying it out', labels: 'First 100 labels free, then 12p each', ticks: ['Every carrier', 'Returns page', 'Tracking emails'] },
  { name: 'Shop', m: 29, y: 24, for: 'Up to 2,000 labels a month', labels: '2,000 labels included', ticks: ['Everything in Starter', 'Rate rules and automations', 'Branded tracking page', 'Batch printing'], pick: true },
  { name: 'Warehouse', m: 99, y: 82, for: 'Up to 10,000 labels a month', labels: '10,000 labels included', ticks: ['Everything in Shop', 'Several pickup addresses', 'Team roles', 'Phone support'] }
];
let period = 'm';
function drawPlans() {
  $('#plans').innerHTML = plans.map(p => `<div class="card plan ${p.pick ? 'pick' : ''}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:var(--space-2)"><h2 class="h4">${p.name}</h2>${p.pick ? '<span class="badge primary">Most shops pick this</span>' : ''}</div>
    <div class="price"><span class="n">$${p[period]}</span><span class="muted small">${p[period] ? '/ month' : ''}${p[period] && period === 'y' ? ', billed yearly' : ''}</span></div>
    <p class="small muted">${p.for}. ${p.labels}.</p>
    <a class="btn ${p.pick ? 'btn-primary' : 'btn-secondary'}" href="#sign-in">${p.m ? 'Start 14-day trial' : 'Start free'}</a>
    <ul class="ticks">${p.ticks.map(t => `<li>${icon('check', 'width:16px;height:16px')}${t}</li>`).join('')}</ul>
  </div>`).join('');
}
const billing = $('#billing');
billing.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; period = b.dataset.v; $$('button', billing).forEach(x => x.setAttribute('aria-pressed', x === b)); glide(billing); drawPlans(); });
drawPlans();
const yes = icon('check', 'width:16px;height:16px;color:var(--color-success)'), no = '<span class="subtle">–</span>';
const rows = [['Labels included each month', '100 once', '2,000', '10,000'], ['Extra labels', '12p', '6p', '4p'], ['Carriers', 'All', 'All', 'All'], ['Branded tracking page', no, yes, yes], ['Rate rules', no, yes, yes], ['Pickup addresses', '1', '1', 'Up to 10'], ['Team members', '1', '3', 'No limit'], ['Phone support', no, no, yes]];
$('#cmp').innerHTML = `<thead><tr><th>Feature</th><th>Starter</th><th>Shop</th><th>Warehouse</th></tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${i ? ['', 'Starter', 'Shop', 'Warehouse'][i] : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody>`;
const faq = [
  ['Do I need a carrier account of my own?', 'No. You can print with Waybill’s rates from day one, or connect your own accounts to use the rates you already have.'],
  ['What counts as a label?', 'Any shipping or return label you print. Voided labels within 24 hours don’t count.'],
  ['Can I change plans later?', 'Yes, at any time. Moving up takes effect at once; moving down takes effect at your next billing date.'],
  ['What happens after the trial?', 'You choose a plan or stay on Starter. Nothing is charged unless you pick a paid plan.']
];
$('#faq').innerHTML = faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');

/* Sign in */
const sEmail = live($('#s-email'), emailErr, { ok: 'Looks right' });
const sPass = live($('#s-pass'), v => !v ? 'Enter your password' : v.length < 8 ? `Add ${8 - v.length} more character${8 - v.length === 1 ? '' : 's'}` : '', { ok: 'Long enough' });
$('#signin').addEventListener('submit', async e => {
  e.preventDefault();
  $('#signin-err').hidden = true;
  if (![sEmail(), sPass()].every(Boolean)) return;
  const b = $('#s-go'); b.disabled = true; b.setAttribute('aria-busy', 'true'); b.innerHTML = '<span class="spinner"></span>Sign in';
  await new Promise(r => setTimeout(r, 900));
  b.disabled = false; b.removeAttribute('aria-busy'); b.textContent = 'Sign in';
  if ($('#s-pass').value === 'wrongpass') { $('#signin-err').hidden = false; return; }
  location.hash = 'dashboard';
});
$('#s-demo').addEventListener('click', () => { location.hash = 'dashboard'; });

/* Dashboard */
let dtab = 'overview', sortKey = 'id', sortDir = -1, picked = new Set(), returnsDone = false;
function setDTab(t) {
  dtab = t; picked.clear(); $('.selbar')?.remove();
  $$('[data-tab]').forEach(b => { if (b.dataset.tab === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  drawDash();
}
$$('[data-tab]').forEach(b => b.addEventListener('click', () => setDTab(b.dataset.tab)));

function ordersTable(list, loading) {
  const cols = [['id', 'Order'], ['who', 'Customer'], ['items', 'Items', 'r'], ['carrier', 'Carrier'], ['st', 'Status'], ['total', 'Total', 'r']];
  const head = `<thead><tr><th style="width:44px"><label class="check" style="min-height:0"><input type="checkbox" id="pick-all" aria-label="Select all orders"></label></th>${cols.map(([k, l, c]) => `<th class="${c || ''}" aria-sort="${sortKey === k ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'}"><button data-sort="${k}">${l}${sortKey === k ? `<span aria-hidden="true">${sortDir > 0 ? '↑' : '↓'}</span>` : ''}</button></th>`).join('')}</tr></thead>`;
  if (loading) return `<table class="stack">${head}<tbody>${Array.from({ length: 6 }, () => `<tr><td></td>${cols.map((_, i) => `<td><div class="skel" style="width:${[48, 110, 24, 70, 64, 52][i]}px;${cols[i][2] ? 'margin-inline-start:auto' : ''}"></div></td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const sorted = [...list].sort((a, b) => (a[sortKey] > b[sortKey] ? 1 : a[sortKey] < b[sortKey] ? -1 : 0) * sortDir);
  return `<table class="stack loaded">${head}<tbody>${sorted.map(o => `<tr class="${picked.has(o.id) ? 'sel' : ''}"><td><label class="check" style="min-height:0"><input type="checkbox" data-pick="${o.id}" ${picked.has(o.id) ? 'checked' : ''} aria-label="Select order ${o.id}"></label></td><td data-l="Order" class="num">#${o.id}</td><td data-l="Customer">${esc(o.who)}</td><td data-l="Items" class="r">${o.items}</td><td data-l="Carrier">${esc(o.carrier)}</td><td data-l="Status"><span class="badge ${stTone[o.st]}">${o.st}</span></td><td data-l="Total" class="r">$${o.total.toFixed(2)}</td></tr>`).join('')}</tbody></table>`;
}
function selbar() {
  $('.selbar')?.remove();
  if (!picked.size) return;
  const bar = document.createElement('div'); bar.className = 'selbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Selected orders');
  bar.innerHTML = `<span class="label num">${picked.size} selected</span><button class="btn btn-ghost" data-act="print">${icon('printer')}Print</button><button class="btn btn-ghost" data-act="clear">Clear</button>`;
  bar.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'print') toast(`Printed ${picked.size} label${picked.size > 1 ? 's' : ''}.`); if (a) { picked.clear(); selbar(); drawDash(true); } });
  document.body.append(bar);
}
function bindTable(scope) {
  $$('[data-sort]', scope).forEach(b => b.addEventListener('click', () => { const k = b.dataset.sort; sortDir = sortKey === k ? -sortDir : 1; sortKey = k; drawDash(true); }));
  $$('[data-pick]', scope).forEach(c => c.addEventListener('change', () => { const id = +c.dataset.pick; c.checked ? picked.add(id) : picked.delete(id); c.closest('tr').classList.toggle('sel', c.checked); syncAll(); selbar(); }));
  const all = $('#pick-all', scope);
  const syncAll = () => { if (!all) return; all.checked = picked.size === orders.length; all.indeterminate = picked.size > 0 && picked.size < orders.length; };
  if (all) { syncAll(); all.addEventListener('change', () => { orders.forEach(o => all.checked ? picked.add(o.id) : picked.delete(o.id)); drawDash(true); selbar(); }); }
}

function drawChart(svg) {
  const w = svg.clientWidth, h = 240, pl = 8, pr = 104, pt = 12, pb = 28;
  if (!w) return;
  const max = 700, x = i => pl + i * (w - pl - pr) / (weeks.length - 1), y = v => pt + (1 - v / max) * (h - pt - pb);
  const line = a => a.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const ticks = [0, 200, 400, 600];
  const every = w < 480 ? 3 : 2;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<g class="grid">${ticks.map(t => `<line x1="${pl}" x2="${w - pr}" y1="${y(t)}" y2="${y(t)}"/><text x="${w - pr + 8}" y="${y(t) + 4}">${t}</text>`).join('')}</g>
    <path class="area" d="${line(same)}L${x(weeks.length - 1)},${y(0)}L${x(0)},${y(0)}Z"/>
    <path class="total" d="${line(total)}"/><path class="same" d="${line(same)}"/>
    <circle cx="${x(weeks.length - 1)}" cy="${y(same.at(-1))}" r="4" fill="var(--color-primary)"/>
    <text class="lbl-total" x="${x(weeks.length - 1) + 8}" y="${y(total.at(-1)) - 8}">All orders</text>
    <text class="lbl-same" x="${x(weeks.length - 1) + 8}" y="${y(same.at(-1)) + 16}">Same day</text>
    ${weeks.map((wk, i) => i % every === 0 ? `<text x="${x(i)}" y="${h - 6}" text-anchor="${i ? 'middle' : 'start'}">${wk}</text>` : '').join('')}`;
}
let chartRO;
function drawDash(fast) {
  const d = $('#dash');
  chartRO?.disconnect();
  if (dtab === 'overview') {
    d.innerHTML = `<div class="main-head"><div style="display:grid;gap:var(--space-1)"><h1 class="h2">Good afternoon, Northline Goods</h1><p class="muted small">Sample shop and figures, for testing the design system.</p></div>
      <div class="seg sm" id="range" role="group" aria-label="Date range"><span class="glide"></span>${['7 days', '30 days', '12 weeks'].map((r, i) => `<button type="button" aria-pressed="${i === 2}">${r}</button>`).join('')}</div></div>
      <div class="stats4">${[stat('Orders shipped', 642, { chg: '↑ 5.2% vs last week' }), stat('Same-day rate', 94, { suf: '%', chg: '↑ 33 points since Oct 6' }), stat('Average label', 3.71, { pre: '$', dec: 2, chg: '↓ $0.42 vs October' }), stat('Late parcels', 3, { chg: '↑ 1 vs last week', down: true })].map(s => `<div class="card">${s}</div>`).join('')}</div>
      <div class="card chart-card"><div style="display:grid;gap:var(--space-1)"><h2 class="h4">Same-day shipping rose from 61% to 94% in twelve weeks</h2><p class="small muted">Weekly orders, all versus shipped the day they came in</p></div><svg id="chart" role="img" aria-label="Line chart: same-day shipments rose from 232 of 380 orders in the week of Oct 6 to 603 of 642 in the week of Dec 22."></svg></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);flex-wrap:wrap"><h2 class="h4">Latest orders</h2><button class="btn btn-ghost" data-go="orders">See all 142 ${icon('arrow-right')}</button></div>
      <div class="table-wrap" id="otable">${ordersTable(orders.slice(0, 5), !fast)}</div>`;
    const svg = $('#chart', d); chartRO = new ResizeObserver(() => drawChart(svg)); chartRO.observe(svg);
    watchCounts(d);
  } else if (dtab === 'orders') {
    d.innerHTML = `<div class="main-head"><div style="display:grid;gap:var(--space-1)"><h1 class="h2">Orders</h1><p class="muted small">Tick orders to print their labels together.</p></div><div style="display:flex;gap:var(--space-2)"><button class="btn btn-secondary">Import CSV</button><button class="btn btn-primary" data-toast="Printed 1 label for order 4482.">${icon('printer')}Print ready (1)</button></div></div>
      <div class="table-wrap" id="otable">${ordersTable(orders, !fast)}</div>`;
  } else if (dtab === 'returns') {
    d.innerHTML = `<div class="main-head"><h1 class="h2">Returns</h1></div>` + (returnsDone
      ? `<div class="card loaded" style="grid-template-columns:auto minmax(0,1fr) auto;align-items:center"><span class="icon-tile">${icon('undo-2')}</span><div><strong>Order 4471, Aiko Tanaka</strong><br><span class="small muted">Too small · label sent just now</span></div><span class="badge info">Awaiting parcel</span></div>`
      : `<div class="empty"><span class="icon-tile">${icon('undo-2', 'width:26px;height:26px')}</span><h2 class="h4">No returns yet</h2><p class="muted small" style="max-width:26rem">When a customer starts a return on your returns page, it shows up here with its label and status.</p><button class="btn btn-primary" id="mk-return">Make a test return</button></div>`);
    $('#mk-return', d)?.addEventListener('click', () => { returnsDone = true; drawDash(); });
  } else {
    d.innerHTML = `<div class="main-head"><h1 class="h2">Settings</h1></div>
      <div class="card" style="max-width:40rem;gap:var(--space-5)">
        <div class="field"><label for="st-name">Shop name</label><input class="input" id="st-name" value="Northline Goods"></div>
        <div class="field"><label for="st-cut">Same-day cut-off</label><select class="input" id="st-cut"><option>1 PM</option><option selected>2 PM</option><option>3 PM</option></select><span class="hint">Orders after this time ship the next working day</span></div>
        <label class="check" style="display:flex;justify-content:space-between"><span>Email me a daily summary</span><input type="checkbox" role="switch" class="switch" checked></label>
        <label class="check" style="display:flex;justify-content:space-between"><span>Ask before buying any rate over $10</span><input type="checkbox" role="switch" class="switch"></label>
        <div class="banner info">${icon('circle-alert')}<span>Changes save as you make them in this sample.</span></div>
      </div>`;
  }
  $$('[data-go]', d).forEach(b => b.addEventListener('click', () => setDTab(b.dataset.go)));
  $$('.seg', d).forEach(s => { segRO.observe(s); glide(s); s.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', s).forEach(x => x.setAttribute('aria-pressed', x === b)); glide(s); }); });
  const tw = $('#otable', d);
  if (tw) {
    if (!fast) setTimeout(() => { if (!document.body.contains(tw)) return; tw.innerHTML = ordersTable(dtab === 'overview' ? orders.slice(0, 5) : orders); bindTable(tw); }, 650);
    else bindTable(tw);
  }
}

/* Mobile menu: a sheet that traps focus and closes on Esc */
const menuBtn = $('#menu-open');
function openSheet() {
  const r = $('#sheet-root');
  r.innerHTML = `<div class="overlay" data-close></div><div class="sheet" role="dialog" aria-modal="true" aria-label="Menu"><span class="grab"></span>${[['features', 'Features', 'sparkles'], ['pricing', 'Pricing', 'tag'], ['dashboard', 'Dashboard', 'layout-dashboard'], ['sign-in', 'Sign in', 'log-in']].map(([h, l, i]) => `<a href="#${h}" data-close>${icon(i)}${l}</a>`).join('')}<div class="seg" id="theme-m" role="group" aria-label="Theme" style="justify-self:start;margin-top:var(--space-4)"><span class="glide"></span>${['light', 'dark', 'system'].map(v => `<button type="button" data-v="${v}" aria-pressed="${theme === v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div><a class="btn btn-primary btn-lg" href="#pricing" data-close style="color:var(--color-on-primary);font-size:var(--text-body-size)">Start free</a></div>`;
  document.body.style.overflow = 'hidden'; menuBtn.setAttribute('aria-expanded', 'true');
  const tm = $('#theme-m'); glide(tm);
  tm.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; applyTheme(b.dataset.v); $$('button', tm).forEach(x => x.setAttribute('aria-pressed', x === b)); glide(tm); });
  r.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
  $('.sheet a', r).focus();
}
function closeSheet() { $('#sheet-root').innerHTML = ''; document.body.style.overflow = ''; menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); }
menuBtn.addEventListener('click', openSheet);
document.addEventListener('keydown', e => {
  const sh = $('.sheet'); if (!sh) return;
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Tab') { const f = $$('a,button', sh), first = f[0], last = f.at(-1); if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
});

/* Effects, from Hyperdesign's effects layer. Everything here is decoration: with less motion asked, nothing moves. */
const fine = matchMedia('(hover: hover) and (pointer: fine)');
// Follows a mouse over an element once per frame; touch has no hover, so it is left alone.
function follow(host, move, leave) {
  let raf = 0, last = null;
  host.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    last = e;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (last) { host.dataset.hover = 'true'; move(last); } });
  });
  host.addEventListener('pointerleave', () => { last = null; host.dataset.hover = 'false'; leave?.(); });
}
// The headline rises in word by word; screen readers keep the sentence whole.
$$('[data-reveal]').forEach(h => {
  const text = h.textContent.trim(), hl = (h.dataset.highlight || '').split(' ').filter(Boolean);
  const words = text.split(/\s+/);
  const at = words.findIndex((w, i) => hl.length && hl.every((x, k) => words[i + k] === x));
  h.innerHTML = `<span class="sr">${esc(text)}</span><span aria-hidden="true">${words.map((w, i) =>
    `<span class="fx-word${at >= 0 && i >= at && i < at + hl.length ? ' fx-paint' : ''}" style="--i:${i}">${esc(w)}</span>`).join(' ')}</span>`;
  if (reduced.matches) return;
  h.classList.add('is-armed');
  requestAnimationFrame(() => requestAnimationFrame(() => h.classList.remove('is-armed')));
});
if (!reduced.matches && fine.matches) {
  const hero = $('#hero');
  follow(hero, e => { const r = hero.getBoundingClientRect(); hero.style.setProperty('--fx-x', `${e.clientX - r.left}px`); hero.style.setProperty('--fx-y', `${e.clientY - r.top}px`); });
  $$('.fx-tilt').forEach(el => follow(el, e => {
    const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', ((0.5 - py) * 10).toFixed(2)); el.style.setProperty('--ry', ((px - 0.5) * 10).toFixed(2));
  }, () => { el.style.setProperty('--rx', 0); el.style.setProperty('--ry', 0); }));
  const cards = $('#feature-cards');
  follow(cards, e => $$('.card', cards).forEach(c => { const r = c.getBoundingClientRect(); c.style.setProperty('--fx-x', `${e.clientX - r.left}px`); c.style.setProperty('--fx-y', `${e.clientY - r.top}px`); }));
}
// The row of shops pauses off screen, on hover, and for good with its button.
{
  const m = $('#logos'), btn = $('.marquee-toggle', m);
  btn.addEventListener('click', () => { const p = m.dataset.paused !== 'true'; m.dataset.paused = p; btn.setAttribute('aria-pressed', p); btn.textContent = p ? 'Play' : 'Pause'; });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { m.dataset.offscreen = !es[0].isIntersecting; }).observe(m);
}

/* Routing on #names */
const views = ['home', 'features', 'pricing', 'sign-in', 'dashboard'];
function route() {
  const v = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  $$('[data-view]').forEach(el => { el.hidden = el.dataset.view !== v; });
  $$('.nav a').forEach(a => { if (a.getAttribute('href') === '#' + v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('#foot').hidden = v === 'dashboard' || v === 'sign-in';
  if (v !== 'dashboard') $('.selbar')?.remove(); else drawDash();
  document.title = (v === 'home' ? 'Waybill' : v[0].toUpperCase() + v.slice(1).replace('-', ' ') + ' · Waybill') + ', built with Hyperdesign';
  scrollTo(0, 0);
  requestAnimationFrame(() => { glideAll(); watchCounts(document); });
}
addEventListener('hashchange', route);
applyTheme(theme);
route();
}
