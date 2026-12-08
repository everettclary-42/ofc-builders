// Family Commons public demo. Single-page app, no backend, no external calls.
// All data comes from data/fixtures.json (fictional) and lives in this browser's localStorage.
import { icon } from '/icons.js';
const KEY = 'fc-demo-state-v2';
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + Number(n).toFixed(2);
const today = () => new Date().toISOString().slice(0, 10);
let FIX = null, S = null;

async function boot() {
  FIX = await (await fetch('/data/fixtures.json', { cache: 'no-cache' })).json();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
  // Nightly reset: state older than today, or from an older fixture version, is replaced with fresh fixtures.
  if (!saved || saved.version !== FIX.version || saved.day !== today()) resetState(false);
  else S = saved;
  $('#reset-btn').onclick = () => { resetState(true); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-dd]'); document.querySelectorAll('.navi.open').forEach((n) => { if (!b || n !== b.parentElement) n.classList.remove('open'); }); if (b) b.parentElement.classList.toggle('open'); else if (e.target.closest('.menu a')) document.querySelectorAll('.navi.open').forEach((n) => n.classList.remove('open')); });
  const fb = document.createElement('a'); fb.href = '#/feedback'; fb.className = 'floatbtn'; fb.setAttribute('aria-label', 'Send feedback'); fb.innerHTML = icon('message-square-warning'); document.body.append(fb);
  window.addEventListener('hashchange', render);
  render();
}
function resetState(announce) {
  S = { version: FIX.version, day: today(), user: 'm1', data: structuredClone(FIX), shopChecked: {} };
  save();
  if (announce) { toast('Demo reset to fresh sample data'); render(); }
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2200); }
const D = () => S.data;
const member = (id) => D().members.find((m) => m.id === id) || { name: 'Shared', initials: 'SH', color: '#888' };
const me = () => member(S.user);
const isAdmin = () => me().role === 'admin';
const av = (id) => { const m = member(id); return `<span class="avatar" style="background:${m.color}" title="${esc(m.name)}">${esc(m.initials)}</span>`; };
const modal = (html) => { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="card">${html}<div class="row" style="margin-top:1rem"><button data-close>Close</button></div></div>`; m.onclick = (e) => { if (e.target === m || e.target.dataset.close !== undefined) m.remove(); }; document.body.append(m); return m; };

function chrome(path) {
  const k = isKitchen(path);
  const lg = document.querySelector('.brand .logo'); if (lg) lg.outerHTML = icon('chef-hat');
  document.body.classList.toggle('allfam', k);
  const cur = (h) => (h === '#/' ? path === '/' : path.startsWith(h.slice(1)));
  const dd = (label, items, on) => `<div class="navi"><button type="button" data-dd class="${on ? 'on' : ''}">${label} ${icon('chevron-down')}</button><div class="menu">${items.map(([h, l, ic]) => (h === '-' ? '<div class="sep"></div>' : h === 'lbl' ? `<div class="lbl">${l}</div>` : `<a href="${h}">${ic ? icon(ic) : ''}${l}</a>`)).join('')}</div></div>`;
  $('#mainnav').innerHTML = `<div class="navi"><a href="#/" class="${cur('#/') ? 'on' : ''}">Home</a></div>
    ${dd('Kitchen', [['#/recipes', 'Recipes', 'book-open'], ['#/meals', 'Meals', 'utensils-crossed'], ['#/shopping', 'Shopping list', 'shopping-cart']], isKitchen(path))}
    ${dd('Money', [['#/stocks', 'Stocks', 'trending-up'], ['#/receipts', 'Receipt Rumble', 'receipt'], ['#/bills', 'Utility bills', 'zap']], /^\/(stocks|receipts|bills)/.test(path))}
    <div class="navi"><a href="#/scout" class="${cur('#/scout') ? 'on' : ''}">Career Scout</a></div>
    ${dd('Games', [['#/games', 'All games', 'gamepad-2'], ['#/collections', 'Collections', 'package']], /^\/(games|collections)/.test(path))}
    ${dd('Ideas', [['#/ideas', 'Ideas board', 'lightbulb'], ['#/feedback', 'Feedback', 'message-square-warning']], /^\/(ideas|feedback)/.test(path))}
    <div class="navi right userchip"><button type="button" data-dd>${av(S.user)} ${esc(me().name)} ${icon('chevron-down')}</button><div class="menu">
      <div class="lbl">Builder tools</div><a href="#/control-center">${icon('layers')}Control Center</a><a href="#/builds">${icon('hammer')}Build ledger</a><a href="#/ops">${icon('gauge')}Ops Deck</a><a href="#/members">${icon('users')}Members &amp; access</a><div class="sep"></div>
      <a href="#/apps">${icon('rows-3')}All apps</a><a href="#/architecture">${icon('network')}Architecture</a><a href="#/about">${icon('file-text')}About this demo</a><a href="#/login">${icon('user')}Switch demo user</a></div></div>`;
  $('#who').innerHTML = '';
  $('#mealbar').innerHTML = k ? `<div class="mealbar"><div class="row"><a href="#/" aria-label="Home">${icon('house')}</a><a href="#/recipes">${icon('utensils-crossed')} AllFam Meals</a></div><div class="row"><span class="gold">Demo</span><a href="#/about" aria-label="Settings">${icon('settings')}</a></div></div>` : '';
}

const ROUTES = [
  [/^\/$/, dashboard], [/^\/apps$/, apps], [/^\/login$/, login],
  [/^\/recipes$/, recipes], [/^\/recipes\/new$/, () => recipeEdit(null)], [/^\/recipes\/([\w-]+)\/edit$/, (m) => recipeEdit(m[1])], [/^\/recipes\/([\w-]+)$/, (m) => recipeView(m[1])],
  [/^\/meals$/, meals], [/^\/shopping$/, shopping], [/^\/meals\/cook\/([\w-]+)$/, (m) => cook(m[1])],
  [/^\/receipts$/, receipts], [/^\/shopping$/, shopping], [/^\/receipts\/new$/, receiptNew], [/^\/receipts\/([\w-]+)$/, (m) => receiptView(m[1])],
  [/^\/control-center$/, controlCenter], [/^\/control-center\/item\/(\d+)$/, (m) => ccItem(+m[1])], [/^\/control-center\/wiki$/, wiki],
  [/^\/builds$/, builds], [/^\/builds\/(\d+)$/, (m) => buildView(+m[1])],
  [/^\/ops$/, ops], [/^\/members$/, membersPage], [/^\/ideas$/, ideas], [/^\/feedback$/, feedback],
  [/^\/stocks$/, stocks], [/^\/scout$/, scout], [/^\/games$/, games], [/^\/collections$/, collections],
  [/^\/bills$/, bills], [/^\/architecture$/, architecture], [/^\/about$/, about],
];
function render() {
  const path = (location.hash || '#/').slice(1) || '/';
  chrome(path);
  const app = $('#app');
  for (const [re, fn] of ROUTES) { const m = path.match(re); if (m) { app.innerHTML = ''; fn(m); window.scrollTo(0, 0); return; } }
  app.innerHTML = `<div class="card"><h1>Page not found</h1><p class="muted">This demo page doesn't exist.</p><a href="#/">Back to the dashboard</a></div>`;
}
const view = (html) => { $('#app').innerHTML = html; };

/* ---------------- Weather (generated sample data, new on every load) ---------------- */
const COND = [['Clear', '☀️'], ['Partly cloudy', '⛅'], ['Overcast', '☁️'], ['Light snow', '🌨️'], ['Snow', '❄️'], ['Freezing fog', '🌫️'], ['Snow showers', '🌨️'], ['Breezy and clear', '🌬️']];
function makeWeather() {
  const r = Math.random; const base = -6 + r() * 30;
  const COND2 = [['Clear', 'sun'], ['Partly cloudy', 'cloud-sun'], ['Mostly cloudy', 'cloud'], ['Light snow', 'cloud-snow'], ['Snow', 'cloud-snow'], ['Windy and clear', 'wind'], ['Overcast', 'cloud']];
  const cond = COND2[Math.floor(r() * COND2.length)]; const snowy = /snow/i.test(cond[0]);
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; const di = new Date().getDay();
  const forecast = Array.from({ length: 10 }, (_, i) => {
    const c = i === 0 ? cond : COND2[Math.floor(r() * COND2.length)]; const hi = Math.round(base + 4 + (r() - 0.5) * 14); const lo = Math.round(hi - 6 - r() * 10);
    return { day: i === 0 ? 'Today' : names[(di + i) % 7], cond: c[0], icon: c[1], hi, lo, snow: /snow/i.test(c[0]) ? +(r() * 6).toFixed(1) : 0, alert: i > 4 && r() < 0.2 };
  });
  return { place: D().household.place, temp: Math.round(base), feels: Math.round(base - 3 - r() * 12), cond: cond[0], icon: cond[1], wind: Math.round(2 + r() * 22), gust: Math.round(10 + r() * 30),
    dir: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.floor(r() * 8)], humidity: Math.round(55 + r() * 40), pressure: (29.6 + r() * 0.9).toFixed(2), vis: snowy ? (1 + r() * 4).toFixed(1) : (8 + r() * 2).toFixed(1),
    snow24: snowy ? +(0.5 + r() * 5).toFixed(1) : +(r() * 0.4).toFixed(1), depth: Math.round(8 + r() * 20), season: Math.round(30 + r() * 25),
    sunrise: '9:' + String(Math.floor(r() * 40) + 10) + ' AM', sunset: '3:' + String(Math.floor(r() * 30) + 20) + ' PM', aurora: ['Low', 'Moderate', 'Active', 'High'][Math.floor(r() * 4)], forecast };
}

/* ---------------- Dashboard ---------------- */
function dashboard() {
  const d = D(); const w = makeWeather();
  const feat = d.recipes.filter((r) => r.featured); const fi = Math.floor(Math.random() * feat.length); const fr = feat[fi] || d.recipes[0];
  const open = d.receipts.filter((r) => r.status !== 'settled'); const bal = balances(); const dueBills = d.bills.filter((b) => b.status === 'due');
  const plan = d.mealplan.map((p) => ({ ...p, r: d.recipes.find((r) => r.id === p.recipeId) }));
  const ccOpen = d.ccItems.filter((i) => i.stage !== 'Prod').length; const sunPct = 0.2 + Math.random() * 0.6;
  const biggest = Math.max(...d.receipts.slice(0, 40).map((r) => r.total)); const month = d.receipts.filter((r) => r.date.slice(0, 7) === d.receipts[0].date.slice(0, 7)).reduce((a, r) => a + r.total, 0);
  const lowCount = d.pantry.filter((p) => p.low).length;
  view(`
  <div class="wxbanner" data-card="weather">${landscape()}
    <div class="wxin"><div><div class="wxplace">Aurora Ridge <span>· Sample Area, AK</span></div><div class="wxclock"><span id="clk">--:--</span><small id="clkd"></small></div></div>
      <div class="wxtemp">${w.temp}°F<b>${esc(w.cond)}</b><div class="s">Feels like ${w.feels}°F · sample station · updated just now <button id="wx-refresh" class="small" style="min-height:24px;padding:0 .5rem;margin-left:.4rem;color:#fff;border-color:#fff4">Refresh</button></div></div>
      <div class="wxmid"><div class="wxsun"><b>↑ ${w.sunrise}</b> &nbsp; <b>↓ ${w.sunset}</b><div style="margin-top:.3rem">${w.dir} ${w.wind} mph, gusts ${w.gust} · humidity ${w.humidity}% · snow 24h ${w.snow24}" · depth ${w.depth}" · season ${w.season}" · visibility ${w.vis} mi · ${w.pressure} inHg · aurora ${w.aurora}</div></div>
        <div class="wxstrip" data-forecast>${w.forecast.map((f, i) => `<div class="wxday ${i === 0 ? 'today' : ''}"><div>${f.day}</div>${icon(f.icon)}<div class="t">${f.hi}°</div><div>${f.lo}°</div>${f.snow ? `<div>${f.snow}"</div>` : ''}${f.alert ? '<div style="color:#fbbf24">⚠</div>' : ''}</div>`).join('')}</div></div></div>
    <svg viewBox="0 0 1000 40" preserveAspectRatio="none" style="position:absolute;left:0;right:0;top:92px;width:100%;height:60px;opacity:.9" aria-hidden="true"><path d="M60 38 Q500 -30 940 38" fill="none" stroke="#f5f5f5" stroke-width="2" stroke-dasharray="6 5" opacity=".55"/><circle cx="${60 + sunPct * 880}" cy="${38 - Math.sin(sunPct * Math.PI) * 24}" r="6" fill="#fbbf24"/></svg>
  </div>
  <div class="dtitle"><h1><span class="r">${esc(d.household.name)}</span> <span class="m">· household</span></h1><a href="#/apps" class="allapps">All apps</a></div>
  <div class="exnote">Utility bills, Pantry, Receipt Rumble, and Vehicles show example data.</div>
  <div class="dgrid">
    <div class="dd" data-card="featured"><h2>${icon('utensils-crossed')} Featured Recipes <span class="muted small" style="margin-left:auto;font-weight:400">${fi + 1} / ${feat.length}</span></h2><a href="#/recipes/${fr.id}" style="color:#fff;font-weight:700">${esc(fr.name)}</a><div class="small muted">${esc(fr.cuisine)} family favorite.</div><div class="small">Prep ${fr.prep} min · Cook ${fr.cook} min · <span class="stars">${'★'.repeat(Math.round(fr.rating))}</span> ${fr.rating}</div><div class="photo">${icon('utensils-crossed')}</div></div>
    <div class="dd" data-card="meals"><h2>${icon('shopping-cart')} This week's meals</h2>${plan.slice(0, 7).map((p) => `<div class="kv"><span class="muted">${p.day}</span><a href="#/recipes/${p.r.id}">${esc(p.r.name)}</a></div>`).join('')}<a class="small" href="#/shopping">Open shopping list →</a></div>
    <div class="dd" data-card="bills"><h2>${icon('zap')} Utility bills <span class="ex">Example data</span></h2>${d.bills.slice(0, 4).map((b) => `<div class="kv"><span>${esc(b.utility)}<div class="small muted">${esc(b.month)}</div></span><span>${money(b.amount)} <span class="pill ${b.status}">${b.status === 'due' ? 'due ' + b.due.slice(5) : 'paid'}</span></span></div>`).join('')}<div class="kv"><span>Bills due</span><span class="badge-red">${dueBills.length}</span></div></div>
    <div class="dd" data-card="pantry"><h2>${icon('package')} Pantry <span class="ex">Example data</span></h2>${d.pantry.slice(0, 5).map((p) => `<div class="kv"><span>${esc(p.name)}</span>${p.low ? '<span class="badge-low">low</span>' : `<span class="muted">${esc(p.qty)}</span>`}</div>`).join('')}<div class="kv"><span>Shopping list</span><span>${lowCount + 3} items</span></div></div>
    <div class="dd" data-card="receipts"><h2>${icon('receipt')} Receipt Rumble <span class="ex">Example data</span></h2><div class="kv"><span>Receipts this week</span><span>${d.receipts.filter((r) => r.date >= d.receipts[0].date.slice(0, 8) + '01').length % 9 + 3}</span></div><div class="kv"><span>Needs review</span><span class="badge-red">${open.filter((r) => r.status === 'in review').length}</span></div><div class="kv"><span>Biggest receipt</span><span>${money(biggest)}</span></div><div class="kv"><span>Month to date</span><span>${money(month)}</span></div>${Object.entries(bal).slice(0, 4).map(([id, v]) => `<div class="kv small"><span>${av(id)} ${esc(member(id).name.split(' ')[0])}</span><span style="color:${v >= 0 ? '#6ee7b7' : '#fca5a5'}">${v >= 0 ? '+' : '−'}${money(Math.abs(v))}</span></div>`).join('')}</div>
    <div class="dd s3" data-card="vehicles"><h2>${icon('car')} Vehicles <span class="ex">Example data</span></h2><div class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">${d.vehicles.map((v, i) => `<div class="vcard"><div class="vph">${icon(i === 1 ? 'truck' : 'car')}</div><b style="color:#fff">${esc(v.name)}</b><div class="muted">${i === 1 ? 'Parked outside' : 'In the garage'}</div><div>${v.odometer.toLocaleString()} mi · ${esc(v.tires)}</div><div class="muted">Next service: ${esc(v.next)} (example)</div></div>`).join('')}</div></div>
    <div class="dd" data-card="family"><h2>${icon('users')} The crew</h2>${d.members.map((m) => `<div class="row" style="margin-bottom:.35rem">${av(m.id)} ${esc(m.name)} <span class="pill">${m.role}</span></div>`).join('')}${d.pets.map((p) => `<div class="small muted">🐾 ${esc(p.name)}, ${esc(p.note)}</div>`).join('')}</div>
    <div class="dd s2" data-card="builds"><h2>${icon('layers')} Control Center pulse</h2><p class="muted small" style="margin:0 0 .4rem">${ccOpen} items in flight · ${d.builds.filter((b) => b.status === 'passed').length} passed builds · ${d.builds.filter((b) => b.status === 'running').length} running now</p>${d.builds.slice(0, 5).map((b) => `<div class="kv small"><a href="#/builds/${b.id}">#${b.id} ${esc(b.title)}</a><span class="pill ${b.status}">${b.status}</span></div>`).join('')}</div>
  </div>`);
  const tick = () => { const c = $('#clk'); if (!c) return; const n = new Date(); c.textContent = n.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Anchorage' }); $('#clkd').textContent = n.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'America/Anchorage' }).replace(',', ' ·'); setTimeout(tick, 15000); };
  tick(); $('#wx-refresh').onclick = () => dashboard();
}

/* ---------------- All apps ---------------- */
function apps() {
  view(`<div class="apphead"><span class="bubble">${icon('users')}</span><h1>Our Family Commons</h1></div><p class="muted" style="max-width:620px">Hi <b style="color:#fff">${esc(me().name)}</b>. The Commons is the family's private home on the web: shared recipes and meal plans, hobby logs and collections, planning tools, games, and a place to share ideas. <span class="small">(This is a public demo with fictional data.)</span></p>
  <div class="appgrid" style="margin-top:1rem">${APPS.map(([g, ic, glow, list]) => `<div class="appcard" style="--g:${glow}"><h2>${icon(ic)} ${g}</h2>${list.map(([n, h, t]) => `<a class="applink" href="${h}"><div><b>${n}</b><span>${t}</span></div>${icon('arrow-right')}</a>`).join('')}</div>`).join('')}</div>`);
}
function login() {
  view(`<div class="hero"><h1>Welcome to the Family Commons demo</h1><p>No real accounts here. Pick a sample family member to explore as. Admins see the builder tools.</p></div>
  <div class="grid">${D().members.map((m) => `<div class="card click" data-login="${m.id}">${av(m.id)} <b>${esc(m.name)}</b><div class="small muted">${m.role} · ${m.groups.join(', ')}</div><button class="primary" style="margin-top:.6rem">Sign in as demo user</button></div>`).join('')}</div>`);
  document.querySelectorAll('[data-login]').forEach((el) => (el.onclick = () => { S.user = el.dataset.login; save(); toast('Signed in as ' + me().name); location.hash = '#/'; }));
}

/* ---------------- Recipes ---------------- */
function recipes() {
  const d = D(); let cat = '';
  view(`${mealTabs('r')}<div class="row between" style="align-items:flex-start"><div><h1>Recipes</h1><p class="muted small" style="margin:0 0 1rem">${d.recipes.length} recipes · View, add to a meal, or edit. Units: US.</p></div><div class="row"><select id="rsort" aria-label="Sort"><option value="upd">Last updated</option><option value="rate">Top rated</option><option value="name">Name</option></select><a href="#/recipes/new"><button class="primary">${icon('plus')} New</button></a></div></div>
  <input id="rq" placeholder="Search recipes or ingredients…" style="width:100%;margin-bottom:.7rem"><div class="row" style="margin-bottom:1rem;gap:.4rem" id="rchips"></div>
  <label class="check small"><input type="checkbox" id="rf"> Favorites only</label><div class="rgrid" id="rlist" style="margin-top:.8rem"></div>`);
  const draw = () => {
    const q = $('#rq').value.toLowerCase(), f = $('#rf').checked, so = $('#rsort').value;
    $('#rchips').innerHTML = [['', 'All', d.recipes.length], ...CATS.map((c) => [c, c, d.recipes.filter((r) => catOf(r) === c).length])].map(([v, l, n]) => `<button class="chip ${cat === v ? 'on' : ''}" data-cat="${v}">${l} (${n})</button>`).join('');
    document.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { cat = b.dataset.cat; draw(); }));
    let list = d.recipes.filter((r) => (!cat || catOf(r) === cat) && (!f || r.favorite) && (!q || r.name.toLowerCase().includes(q) || r.ingredients.some((i) => i.name.includes(q))));
    if (so === 'rate') list = [...list].sort((a, b) => b.rating - a.rating); if (so === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    $('#rlist').innerHTML = list.map((r) => `<div class="mcard rcard card"><div class="ph">${icon('image')}<span>No photo</span></div><div class="bd"><b>${esc(r.name)}</b><div><span class="pill">${catOf(r)}</span></div><div class="small muted">Prep ${r.prep} min · Cook ${r.cook} min · <span class="stars">${'★'.repeat(Math.round(r.rating))}</span>${r.favorite ? ' · ♥' : ''}</div><div class="acts"><a href="#/recipes/${r.id}"><button class="btn-dark">${icon('eye')} View</button></a><button data-add="${r.id}">${icon('plus')} Add</button><a href="#/recipes/${r.id}/edit"><button>${icon('pencil')} Edit</button></a></div></div></div>`).join('') || '<p class="muted">No recipes match.</p>';
    document.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => { d.mealplan.push({ day: 'Extra', recipeId: b.dataset.add }); save(); toast('Added to the meal plan'); }));
  };
  ['#rq', '#rsort', '#rf'].forEach((s) => ($(s).oninput = draw)); draw();
}
function scaleQty(q, f) {
  const n = q.includes('/') ? q.split('/').reduce((a, b) => a / b) : parseFloat(q);
  if (isNaN(n)) return q; const v = n * f; return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}
function recipeView(id) {
  const r = D().recipes.find((x) => x.id === id); if (!r) return view('<p>Recipe not found.</p>');
  let serv = r.servings;
  const draw = () => {
    const f = serv / r.servings;
    view(mealTabs('r') + `<a href="#/recipes" class="small">← Recipes</a><div class="row between"><h1>${esc(r.name)}</h1><div class="row"><button id="fav">${r.favorite ? '★ Favorite' : '☆ Favorite'}</button><a href="#/recipes/${r.id}/edit"><button>Edit</button></a><a href="#/meals/cook/${r.id}"><button class="primary">Cook mode</button></a></div></div>
    <p class="muted">${esc(r.cuisine)} · prep ${r.prep} min · cook ${r.cook} min · added by ${esc(member(r.addedBy).name)}</p>
    <div class="grid wide"><div class="card"><div class="row between"><h2>Ingredients</h2><div class="row small">Servings <button id="sm">−</button><b id="sv">${serv}</b><button id="sp">+</button></div></div>
    <table>${r.ingredients.map((i) => `<tr><td>${scaleQty(i.qty, f)} ${esc(i.unit)}</td><td>${esc(i.name)}</td></tr>`).join('')}</table>
    <button id="addplan" style="margin-top:.6rem">Add to this week's plan</button></div>
    <div class="card"><h2>Steps</h2><ol>${r.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>
    <div class="card"><h2>Rate it</h2><div class="row">${[1, 2, 3, 4, 5].map((n) => `<button data-rate="${n}">${n}★</button>`).join('')}</div><p class="small muted">★ ${r.rating} from ${r.ratings} ratings · cooked ${r.cookLog.length} times</p><button id="cooked">I cooked this today</button></div>
    <div class="card"><h2>Comments</h2>${r.comments.map((c) => `<div class="row small" style="margin-bottom:.4rem">${av(c.by)}<span>${esc(c.text)} <span class="muted">${c.at.slice(0, 10)}</span></span></div>`).join('') || '<p class="muted small">No comments yet.</p>'}<div class="row"><input id="cm" placeholder="Add a comment" style="flex:1"><button id="cmb">Post</button></div></div></div>`);
    $('#sm').onclick = () => { serv = Math.max(1, serv - 1); draw(); }; $('#sp').onclick = () => { serv++; draw(); };
    $('#fav').onclick = () => { r.favorite = !r.favorite; save(); draw(); };
    $('#addplan').onclick = () => { D().mealplan.push({ day: 'Extra', recipeId: r.id }); save(); toast('Added to the meal plan'); };
    document.querySelectorAll('[data-rate]').forEach((b) => (b.onclick = () => { const n = +b.dataset.rate; r.rating = +(((r.rating * r.ratings) + n) / (r.ratings + 1)).toFixed(1); r.ratings++; save(); toast('Thanks for rating'); draw(); }));
    $('#cooked').onclick = () => { r.cookLog.push({ by: S.user, at: new Date().toISOString() }); save(); toast('Logged'); draw(); };
    $('#cmb').onclick = () => { const t = $('#cm').value.trim(); if (!t) return; r.comments.push({ by: S.user, at: new Date().toISOString(), text: t.slice(0, 500) }); save(); draw(); };
  };
  draw();
}
function recipeEdit(id) {
  const d = D(); const r = id ? d.recipes.find((x) => x.id === id) : { name: '', cuisine: 'Weeknight', servings: 4, prep: 15, cook: 30, ingredients: [], steps: [], tags: [] };
  if (!r) return view('<p>Recipe not found.</p>');
  view(mealTabs('r') + `<h1>${id ? 'Edit recipe' : 'Add recipe'}</h1><div class="card stack" style="max-width:760px">
  <label>Name<br><input id="en" value="${esc(r.name)}" style="width:100%"></label>
  <div class="row"><label>Cuisine <input id="ec" value="${esc(r.cuisine)}"></label><label>Servings <input id="es" type="number" min="1" value="${r.servings}" style="width:80px"></label><label>Prep <input id="ep" type="number" value="${r.prep}" style="width:80px"></label><label>Cook <input id="eo" type="number" value="${r.cook}" style="width:80px"></label></div>
  <label>Ingredients, one per line as "qty unit name"<br><textarea id="ei" rows="8" style="width:100%">${esc(r.ingredients.map((i) => `${i.qty} ${i.unit} ${i.name}`).join('\n'))}</textarea></label>
  <label>Steps, one per line<br><textarea id="et" rows="6" style="width:100%">${esc(r.steps.join('\n'))}</textarea></label>
  <div class="row"><button class="primary" id="esave">Save</button><button id="eimport">Import from a link (demo)</button></div></div>`);
  $('#eimport').onclick = () => { $('#en').value ||= 'Imported Maple Salmon'; $('#ei').value ||= '1.5 lb salmon\n2 tbsp maple syrup\n1 tbsp soy sauce\n1 tsp garlic'; $('#et').value ||= 'Whisk the glaze.\nBrush on the salmon.\nBake at 400°F for 12 minutes.'; toast('Canned import: the AI importer is stubbed in the demo'); };
  $('#esave').onclick = () => {
    const name = $('#en').value.trim(); if (!name) return toast('Name is required');
    const ings = $('#ei').value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const [qty, unit, ...rest] = l.split(/\s+/); return { qty: qty || '1', unit: unit || '', name: rest.join(' ') || unit || qty }; });
    Object.assign(r, { name: name.slice(0, 120), cuisine: $('#ec').value.slice(0, 40), servings: Math.max(1, +$('#es').value || 4), prep: +$('#ep').value || 0, cook: +$('#eo').value || 0, ingredients: ings, steps: $('#et').value.split('\n').map((s) => s.trim()).filter(Boolean) });
    if (!id) Object.assign(r, { id: 'r' + Date.now(), rating: 0, ratings: 0, favorite: false, featured: false, addedBy: S.user, added: new Date().toISOString(), comments: [], cookLog: [] }), d.recipes.unshift(r);
    save(); toast('Saved'); location.hash = '#/recipes/' + r.id;
  };
}

/* ---------------- Meals & shopping ---------------- */
function meals() {
  const d = D(); const { plan } = shoppingItems();
  view(`${mealTabs('m')}<h1>Meals</h1><p class="muted small" style="margin:0 0 1rem">This week's plan. Pick a recipe for each day, or shuffle.</p><div class="split2"><div class="mcard card"><table><thead><tr><th>Day</th><th>Recipe</th><th></th><th></th></tr></thead>${plan.map((p) => `<tr><td>${p.day}</td><td><select data-i="${p.i}" style="max-width:300px">${d.recipes.map((r) => `<option value="${r.id}" ${r.id === p.r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></td><td><a href="#/meals/cook/${p.r.id}">Cook</a></td><td><button data-del="${p.i}" class="small" aria-label="Remove">✕</button></td></tr>`).join('')}</table><div class="row" style="margin-top:.7rem"><button id="shuffle">Surprise me</button><button id="addday">${icon('plus')} Add a meal</button></div></div>
  <div class="mcard card"><b>This meal</b>${plan.map((p) => `<div class="small row between" style="margin-top:.4rem"><span>${esc(p.r.name)}</span><span class="muted">${p.r.servings} serv · 1×</span></div>`).join('')}<a href="#/shopping"><button style="width:100%;margin-top:.8rem;justify-content:center">Open shopping list</button></a></div></div>`);
  document.querySelectorAll('select[data-i]').forEach((s) => (s.onchange = () => { d.mealplan[+s.dataset.i].recipeId = s.value; save(); meals(); }));
  document.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { d.mealplan.splice(+b.dataset.del, 1); save(); meals(); }));
  $('#shuffle').onclick = () => { d.mealplan.forEach((p) => (p.recipeId = d.recipes[Math.floor(Math.random() * d.recipes.length)].id)); save(); meals(); };
  $('#addday').onclick = () => { d.mealplan.push({ day: 'Extra', recipeId: d.recipes[0].id }); save(); meals(); };
}
function cook(id) {
  const r = D().recipes.find((x) => x.id === id); if (!r) return view('<p>Recipe not found.</p>');
  let step = 0, timer = null, left = 0;
  const draw = () => {
    view(`<a href="#/recipes/${r.id}" class="small">← ${esc(r.name)}</a><div class="hero" style="text-align:center"><div class="muted">Step ${step + 1} of ${r.steps.length}</div><div style="font-size:1.8rem;margin:1rem 0">${esc(r.steps[step])}</div>
    <div class="row" style="justify-content:center"><button id="prev">Back</button><button class="primary" id="next">${step === r.steps.length - 1 ? 'Done' : 'Next step'}</button></div>
    <div class="row" style="justify-content:center;margin-top:1rem"><button data-t="60">1 min</button><button data-t="300">5 min</button><button data-t="600">10 min</button><b id="tleft">${left ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : ''}</b></div></div>`);
    $('#prev').onclick = () => { step = Math.max(0, step - 1); draw(); };
    $('#next').onclick = () => { if (step === r.steps.length - 1) { r.cookLog.push({ by: S.user, at: new Date().toISOString() }); save(); toast('Nice work, logged as cooked'); location.hash = '#/recipes/' + r.id; } else { step++; draw(); } };
    document.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { left = +b.dataset.t; clearInterval(timer); timer = setInterval(() => { left--; const el = $('#tleft'); if (!el) return clearInterval(timer); el.textContent = left > 0 ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : 'Time!'; if (left <= 0) clearInterval(timer); }, 1000); }));
  };
  draw();
}

/* ---------------- Receipt Rumble ---------------- */
function balances() {
  const d = D(); const people = d.members.slice(0, 4).map((m) => m.id); const bal = Object.fromEntries(people.map((p) => [p, 0]));
  d.receipts.filter((r) => r.status !== 'settled').forEach((r) => {
    r.items.forEach((it) => { const amt = it.price * it.qty; const owers = it.claim === 'shared' ? people : [it.claim]; owers.forEach((o) => { bal[o] -= amt / owers.length; }); bal[r.paidBy] += amt; });
  });
  Object.keys(bal).forEach((k) => (bal[k] = Math.round(bal[k] * 100) / 100));
  return bal;
}
function receipts() {
  const d = D(); const bal = balances();
  view(`<div class="row between"><div class="row" style="gap:.7rem"><span style="color:#34d399">${icon('receipt')}</span><div><h1 style="margin:0">Receipt Rumble</h1><div class="small muted">Split shared receipts item by item and settle up · example data</div></div></div><a href="#/receipts/new"><button class="primary pill-btn">${icon('plus')} Add receipt</button></a></div>
  <div class="grid" style="margin:1rem 0">${Object.entries(bal).map(([id, v]) => `<div class="card"><div class="row">${av(id)} <b>${esc(member(id).name)}</b></div><div style="font-size:1.4rem;color:${v >= 0 ? '#6ee7b7' : '#fca5a5'}">${v >= 0 ? 'is owed' : 'owes'} ${money(Math.abs(v))}</div></div>`).join('')}</div>
  <div class="row" style="margin-bottom:.6rem"><select id="fs"><option value="">All statuses</option><option>open</option><option>in review</option><option>settled</option></select><select id="fst"><option value="">All stores</option>${[...new Set(d.receipts.map((r) => r.store))].map((s) => `<option>${esc(s)}</option>`).join('')}</select><button id="settleall">Settle all open</button></div>
  <div class="card"><table><thead><tr><th>Date</th><th>Store</th><th>Paid by</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody id="rt"></tbody></table></div>`);
  const draw = () => { const fs = $('#fs').value, ft = $('#fst').value; $('#rt').innerHTML = d.receipts.filter((r) => (!fs || r.status === fs) && (!ft || r.store === ft)).map((r) => `<tr class="card-row" style="cursor:pointer" onclick="location.hash='#/receipts/${r.id}'"><td>${r.date}</td><td>${esc(r.store)}</td><td>${av(r.paidBy)}</td><td>${r.items.length}</td><td>${money(r.total)}</td><td><span class="pill ${r.status.replace(' ', '-')}">${r.status}</span></td></tr>`).join(''); };
  $('#fs').onchange = $('#fst').onchange = draw; draw();
  $('#settleall').onclick = () => { d.receipts.forEach((r) => (r.status = 'settled')); save(); toast('Everything settled'); receipts(); };
}
function receiptView(id) {
  const d = D(); const r = d.receipts.find((x) => x.id === id); if (!r) return view('<p>Receipt not found.</p>');
  const opts = (sel) => ['shared', ...d.members.slice(0, 4).map((m) => m.id)].map((v) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${v === 'shared' ? 'Shared (split 4 ways)' : esc(member(v).name)}</option>`).join('');
  view(`<a href="#/receipts" class="small">← Receipts</a><h1>${esc(r.store)} <span class="muted small">${r.date}</span></h1>
  <div class="card"><p>Paid by ${av(r.paidBy)} ${esc(member(r.paidBy).name)} · <span class="pill ${r.status.replace(' ', '-')}">${r.status}</span> ${esc(r.note)}</p>
  <table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Who's it for</th></tr></thead>${r.items.map((it, i) => `<tr><td>${esc(it.name)}</td><td>${it.qty}</td><td>${money(it.price * it.qty)}</td><td><select data-i="${i}">${opts(it.claim)}</select></td></tr>`).join('')}<tr><td colspan="2"><b>Total</b></td><td><b>${money(r.total)}</b></td><td></td></tr></table>
  <div class="row" style="margin-top:.8rem"><button data-st="in review">Send for review</button><button data-st="settled" class="primary">Mark settled</button><button data-st="open">Reopen</button></div></div>`);
  document.querySelectorAll('select[data-i]').forEach((s) => (s.onchange = () => { r.items[+s.dataset.i].claim = s.value; save(); toast('Claim updated'); }));
  document.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => { r.status = b.dataset.st; save(); receiptView(id); }));
}
function receiptNew() {
  const d = D();
  view(`<h1>Add receipt</h1><div class="card stack" style="max-width:640px"><label>Store <input id="ns" value="Northstar Grocery"></label><label>Paid by <select id="np">${d.members.slice(0, 4).map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></label>
  <label>Items, one per line as "name, price"<br><textarea id="ni" rows="6" style="width:100%">Milk, 4.29\nBread, 3.99\nCoffee, 12.49</textarea></label>
  <div class="row"><button id="nphoto">Scan a photo (demo)</button><button class="primary" id="nsave">Save</button></div><p class="small muted">Photo scanning uses an AI extractor in the full app; here it returns a canned result.</p></div>`);
  $('#nphoto').onclick = () => { $('#ni').value = 'Eggs (dozen), 5.49\nApples, 6.12\nCheddar, 7.80\nPaper towels, 14.99'; toast('Canned scan result'); };
  $('#nsave').onclick = () => {
    const items = $('#ni').value.split('\n').map((l) => l.split(',')).filter((p) => p[0].trim()).map(([n, p]) => ({ name: n.trim().slice(0, 80), qty: 1, price: Math.abs(parseFloat(p) || 0), claim: 'shared' }));
    const total = +items.reduce((a, i) => a + i.price, 0).toFixed(2);
    const r = { id: 'rc' + Date.now(), store: $('#ns').value.slice(0, 60) || 'Store', date: today(), paidBy: $('#np').value, items, subtotal: total, tax: 0, total, status: 'open', image: null, note: '' };
    d.receipts.unshift(r); save(); location.hash = '#/receipts/' + r.id;
  };
}
function bills() {
  const d = D();
  view(`<h1>Utility bills <span class="muted small">sample</span></h1><div class="card"><table><thead><tr><th>Utility</th><th>Period</th><th>Amount</th><th>Due</th><th>Status</th><th></th></tr></thead>${d.bills.map((b, i) => `<tr><td>${esc(b.utility)}</td><td>${esc(b.month)}</td><td>${money(b.amount)}</td><td>${b.due}</td><td><span class="pill ${b.status}">${b.status}</span></td><td>${b.status === 'due' ? `<button data-pay="${i}" class="small">Mark paid</button>` : ''}</td></tr>`).join('')}</table></div>`);
  document.querySelectorAll('[data-pay]').forEach((b) => (b.onclick = () => { d.bills[+b.dataset.pay].status = 'paid'; save(); bills(); }));
}

/* ---------------- Control Center ---------------- */
function controlCenter() {
  const d = D(); let sf = '', q = '', stalledOnly = false, open = new Set(); const P = projectsView();
  const count = (s) => P.filter((p) => p.stage === s).length; const stalledN = P.filter((p) => p.stalled).length;
  view(`<div class="cc">${ccTabs('b')}<div class="row between" style="align-items:flex-start"><div><div class="crumb">ADMIN &nbsp;/&nbsp; control-center</div><h1>Control Center</h1><p class="sub">Overview of every project and its child builds, read from the project ledger. Writers write live at the source; this page never polls or auto-refreshes. It reads once on open and again only when you press Refresh.</p><div class="tgt">Live data target: demo fixtures. This page does not connect to any real system.</div></div>
  <div style="text-align:right"><button id="ccrefresh">${icon('refresh-cw')} Refresh</button><div class="small muted" style="margin-top:.5rem">Last refreshed ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}<br>No auto-refresh · no polling</div></div></div>
  <div class="box" style="margin-top:.8rem"><div class="lbl">Environment ladder</div><div class="ladder"><div><b>LOCAL</b><p>The builder's sandbox. Sits with Build. Not a stored stage.</p></div><span class="ar">→</span><div><b>TEST</b><p>Near-prod copy. Board stages Test and Test verification.</p></div><span class="ar">→</span><div><b>PROD</b><p>The real thing. It changes only by promoting something that passed Test.</p></div></div></div>
  <div class="sumgrid" style="margin:.8rem 0"><div class="tile"><p class="t">Total projects</p><p class="n">${P.length}</p><p class="u">${d.ccItems.length} items in all</p></div>${d.stages.map((s) => `<div class="tile"><p class="t"><i style="background:${STAGE_COLOR[s]}"></i>${s}</p><p class="n ${count(s) ? '' : 'z'}">${count(s)}</p><p class="u">${count(s) === 1 ? 'project' : 'projects'}</p></div>`).join('')}<div class="tile stalled"><p class="t"><i style="background:#ef4444"></i>Stalled</p><p class="n">${stalledN}</p><p class="u">${stalledN === 1 ? 'project' : 'projects'}</p></div></div>
  <div class="box"><div class="row"><input id="ccq" class="srch" placeholder="Search projects and builds…"><label class="check small"><input type="checkbox" id="ccst"> Stalled only</label><button id="ccall" class="small">Expand all</button><button id="ccnew" class="primary">${icon('plus')} New item</button></div><div class="chips" style="margin-top:.6rem" id="ccchips"></div></div>
  <div class="box" style="margin-top:.8rem;overflow-x:auto"><div class="row between"><b>Projects</b><span class="small muted" id="ccn"></span></div><table class="ptable" style="margin-top:.4rem"><thead><tr><th>Project · overall stage</th><th>Owner</th><th>Stage trail</th><th>Items</th><th>Last moved</th></tr></thead><tbody id="ccb"></tbody></table></div></div>`);
  const draw = () => {
    $('#ccchips').innerHTML = `<button class="chipf ${sf === '' ? 'on' : ''}" data-sf="">All</button>` + d.stages.map((s) => `<button class="chipf ${sf === s ? 'on' : ''}" data-sf="${s}"><i style="background:${STAGE_COLOR[s]}"></i>${s}</button>`).join('');
    document.querySelectorAll('[data-sf]').forEach((b) => (b.onclick = () => { sf = b.dataset.sf; draw(); }));
    const rows = P.filter((p) => (!sf || p.stage === sf) && (!stalledOnly || p.stalled) && (!q || (p.name + p.summary).toLowerCase().includes(q) || p.kids.some((k) => k.title.toLowerCase().includes(q)))).sort((a, b) => (b.stalled - a.stalled) || (b.pinned - a.pinned) || b.last.localeCompare(a.last));
    $('#ccn').textContent = `${rows.length} shown of ${P.length} · click a project to expand its child builds`;
    $('#ccb').innerHTML = rows.map((p) => `<tr class="proj" data-p="${p.id}"><td><b style="color:#fff">${p.pinned ? '📌 ' : ''}${esc(p.name)}</b> ${p.stalled ? '<span class="stalledb">STALLED</span>' : ''}<div class="muted small">${esc(p.summary)}</div><div style="margin-top:.25rem">${spill(p.stage)}</div></td><td>${esc(p.owner)}</td><td><div class="trail">${d.stages.map((s, i) => `<i class="${i < p.rank ? 'f' : i === p.rank ? 'cur' : ''}" style="--c:${STAGE_COLOR[s]}" title="${s}"></i>`).join('')}</div></td><td>${p.kids.length}</td><td>${ago(p.last)}</td></tr>${open.has(p.id) ? p.kids.map((k) => `<tr class="child" data-i="${k.id}"><td style="padding-left:1.6rem">↳ #${k.id} ${esc(k.title.split(': ')[1] || k.title)}</td><td>${esc(k.owner)}</td><td>${spill(k.stage)}</td><td>P${k.priority}</td><td>${ago(k.updated)}</td></tr>`).join('') : ''}`).join('');
    document.querySelectorAll('tr.proj').forEach((t) => (t.onclick = () => { const id = +t.dataset.p; open.has(id) ? open.delete(id) : open.add(id); draw(); }));
    document.querySelectorAll('tr.child').forEach((t) => (t.onclick = () => (location.hash = '#/control-center/item/' + t.dataset.i)));
  };
  $('#ccq').oninput = (e) => { q = e.target.value.toLowerCase(); draw(); }; $('#ccst').onchange = (e) => { stalledOnly = e.target.checked; draw(); };
  $('#ccall').onclick = () => { open = open.size ? new Set() : new Set(P.map((p) => p.id)); $('#ccall').textContent = open.size ? 'Collapse all' : 'Expand all'; draw(); }; $('#ccrefresh').onclick = controlCenter; draw();
  $('#ccnew').onclick = () => { const id = Math.max(...d.ccItems.map((i) => i.id)) + 1; d.ccItems.unshift({ id, project: 1, title: 'Kitchen suite: New item from the demo', stage: d.stages[0], priority: 3, owner: me().name, updated: new Date().toISOString(), yourCall: false, notes: '', checklist: ['Plan written', 'Plan locked', 'Design approved', 'Built on build host', 'Passed TEST walk', 'Walk verified', 'Approved for prod', 'Promoted to prod'].map((t) => ({ text: t, done: false })) }); save(); location.hash = '#/control-center/item/' + id; };
}
function ccItem(id) {
  const d = D(); const it = d.ccItems.find((i) => i.id === id); if (!it) return view('<p>Item not found.</p>'); const bl = d.builds.filter((b) => b.item === id); const pr = d.ccProjects.find((p) => p.id === it.project);
  view(`<div class="cc">${ccTabs('b')}<div class="crumb">ADMIN / control-center / ${esc(pr ? pr.name : '')}</div><div class="row between"><h1><input id="ti" value="${esc(it.title)}" style="min-width:320px;font-size:1.4rem;font-weight:700"></h1><button class="primary" id="adv">Advance stage →</button></div>
  <div class="grid wide"><div class="box"><div class="lbl">Stage</div><div class="row" style="margin-top:.4rem">${d.stages.map((s) => `<button data-s="${s}" class="${s === it.stage ? 'primary' : ''}" style="min-height:30px;font-size:12px">${s}</button>`).join('')}</div>
  <p class="small muted">Priority P${it.priority} · owner ${esc(it.owner)} · updated ${ago(it.updated)}</p><label class="small">Notes<br><textarea id="nt" rows="3" style="width:100%">${esc(it.notes)}</textarea></label><button id="svn">Save</button></div>
  <div class="box"><div class="lbl">Stage gate checklist</div>${it.checklist.map((c, i) => `<label class="check ${c.done ? 'done' : ''}"><input type="checkbox" data-c="${i}" ${c.done ? 'checked' : ''}> ${esc(c.text)}</label>`).join('')}<div class="bar" style="margin-top:.6rem"><i style="width:${(it.checklist.filter((c) => c.done).length / it.checklist.length) * 100}%"></i></div></div>
  <div class="box"><div class="lbl">Builds · ${bl.length}</div>${bl.map((b) => `<div class="row between small" style="margin:.3rem 0"><a href="#/builds/${b.id}">#${b.id} · ${b.started.replace('T', ' ')}</a><span class="pill ${b.status}">${b.status}</span></div>`).join('') || '<p class="muted small">No builds yet.</p>'}<button id="runb" style="margin-top:.6rem">Queue a demo build</button></div></div></div>`);
  document.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { it.stage = b.dataset.s; it.updated = new Date().toISOString(); save(); ccItem(id); }));
  $('#adv').onclick = () => { const i = d.stages.indexOf(it.stage); if (i < d.stages.length - 1) { it.stage = d.stages[i + 1]; it.updated = new Date().toISOString(); save(); } ccItem(id); };
  document.querySelectorAll('[data-c]').forEach((c) => (c.onchange = () => { it.checklist[+c.dataset.c].done = c.checked; save(); ccItem(id); }));
  $('#svn').onclick = () => { it.notes = $('#nt').value.slice(0, 2000); it.title = $('#ti').value.slice(0, 160) || it.title; save(); toast('Saved'); }; $('#runb').onclick = () => runDemoBuild(it);
}
function runDemoBuild(it) {
  const d = D(); const id = Math.max(...d.builds.map((b) => b.id)) + 1; const start = new Date();
  const b = { id, item: it.id, title: it.title, status: 'running', host: 'build-host-a', builder: 'Builder bot', started: start.toISOString().slice(0, 16), seconds: 0, commit: Math.random().toString(16).slice(2, 9), events: [] };
  d.builds.unshift(b); save(); location.hash = '#/builds/' + id;
  const phases = ['checkout', 'install', 'typecheck', 'build', 'unit tests', 'TEST walk', 'package'];
  let i = 0; const tick = setInterval(() => {
    const ph = phases[i]; b.events.push({ at: new Date().toISOString().slice(0, 19), phase: ph, level: 'info', msg: ph + ' ok' }); b.seconds = Math.round((Date.now() - start) / 1000); i++;
    if (i === phases.length) { b.status = Math.random() < 0.85 ? 'passed' : 'failed'; if (b.status === 'failed') b.events.push({ at: new Date().toISOString().slice(0, 19), phase: 'package', level: 'error', msg: 'artifact checksum mismatch (simulated)' }); clearInterval(tick); }
    save(); if (location.hash === '#/builds/' + id) buildView(id);
  }, 700);
}
function builds() {
  const d = D(); const passed = d.builds.filter((b) => b.status === 'passed').length;
  view(`<div class="cc">${ccTabs('l')}<h1>Build ledger <span class="muted small" style="font-weight:400">${d.builds.length} runs · ${Math.round((passed / d.builds.length) * 100)}% passed</span></h1>
  <div class="row" style="margin-bottom:.6rem"><select id="bs"><option value="">All statuses</option><option>passed</option><option>failed</option><option>cancelled</option><option>running</option></select><select id="bh"><option value="">All hosts</option><option>build-host-a</option><option>build-host-b</option></select></div>
  <div class="box" style="overflow-x:auto"><table class="ptable"><thead><tr><th>Run</th><th>Item</th><th>Host</th><th>Builder</th><th>Started</th><th>Duration</th><th>Status</th></tr></thead><tbody id="bt"></tbody></table></div></div>`);
  const draw = () => { const s = $('#bs').value, h = $('#bh').value; $('#bt').innerHTML = d.builds.filter((b) => (!s || b.status === s) && (!h || b.host === h)).slice(0, 150).map((b) => `<tr class="proj" onclick="location.hash='#/builds/${b.id}'"><td>#${b.id}</td><td>${esc(b.title)}</td><td>${b.host}</td><td>${esc(b.builder)}</td><td>${b.started.replace('T', ' ')}</td><td>${Math.floor(b.seconds / 60)}m ${b.seconds % 60}s</td><td><span class="pill ${b.status}">${b.status}</span></td></tr>`).join(''); };
  $('#bs').onchange = $('#bh').onchange = draw; draw();
}
function buildView(id) {
  const b = D().builds.find((x) => x.id === id); if (!b) return view('<p>Build not found.</p>');
  view(`<div class="cc">${ccTabs('l')}<a href="#/builds" class="small">← Build ledger</a><h1>Build #${b.id} <span class="pill ${b.status}">${b.status}</span></h1><div class="box"><p>${esc(b.title)} · <a href="#/control-center/item/${b.item}">item #${b.item}</a> · ${b.host} · ${esc(b.builder)} · commit <code class="mono">${b.commit}</code> · ${Math.floor(b.seconds / 60)}m ${b.seconds % 60}s</p>
  <div class="log">${b.events.map((e) => `${e.at.replace('T', ' ')}  [${e.level.toUpperCase().padEnd(5)}] ${e.phase.padEnd(11)} ${esc(e.msg)}`).join('\n') || 'waiting for the first phase…'}</div></div></div>`);
}
function wiki() { view(`<div class="cc">${ccTabs('w')}<h1>Control Center wiki</h1><div class="grid wide">${D().wiki.map((w) => `<div class="box"><h2 style="color:#fff">${esc(w.title)}</h2><p style="color:#d4d4d8">${esc(w.body)}</p></div>`).join('')}</div></div>`); }

/* ---------------- Ops Deck ---------------- */
function ops() {
  const d = D(); const dotOf = (it) => { const b = d.builds.find((x) => x.item === it.id); return !b ? 'grey' : b.status === 'running' ? 'green' : b.status === 'failed' ? 'red' : b.status === 'cancelled' ? 'amber' : 'grey'; };
  const running = d.builds.filter((b) => b.status === 'running'); const recent = d.builds.filter((b) => b.status !== 'running').slice(0, 4); const strip = [...running, ...recent];
  const yc = d.ccItems.filter((i) => i.yourCall).slice(0, 6); let scope = 'all', fs = '', q = '';
  const series = d.cpu.map((v) => Math.max(2, Math.min(100, v + Math.round((Math.random() - 0.5) * 20))));
  view(`<div class="od" data-testid="ops-deck"><div class="row between"><h1>Ops Deck</h1><div class="row"><span class="small muted">sample data · text size</span><select id="osz" style="min-height:36px"><option>Normal</option><option>Large</option></select><button class="btn" id="opsr">${icon('refresh-cw')} Refresh</button></div></div>
  <nav class="odnav"><a class="btn on" href="#/ops">Deck</a><a class="btn" href="#/control-center">Control Center</a><a class="btn" href="#/builds">Build ledger</a><a class="btn" href="#/control-center/wiki">Wiki</a></nav>
  <div class="panel"><h2>Build strip <span class="muted small">${running.length} running</span></h2><div class="strip">${strip.map((b) => { const dot = b.status === 'running' ? 'green' : b.status === 'failed' ? 'red' : b.status === 'cancelled' ? 'amber' : 'grey'; return `<div class="ocard" onclick="location.hash='#/builds/${b.id}'"><div class="row" style="gap:.5rem;flex-wrap:nowrap"><span class="dot ${dot}"></span><b>Run ${b.id}</b><span class="muted small" style="margin-left:auto">${b.status}</span></div><div class="small" style="margin-top:.3rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(b.title)}</div><div class="small muted">${b.host} · ${b.events.length ? esc(b.events[b.events.length - 1].phase) : 'queued'}</div></div>`; }).join('')}</div></div>
  <div class="cols"><div class="panel"><h2>My turn <span class="muted small">${yc.length} waiting</span></h2>${yc.map((i) => `<div class="oline" onclick="location.hash='#/control-center/item/${i.id}'"><span class="dot amber"></span><span><b>${i.id}</b> ${esc(i.title)}<div class="small muted">${i.stage} · needs a human go</div></span></div>`).join('') || '<p class="muted small">Nothing is waiting on you.</p>'}</div>
  <div class="panel"><h2>Current sprint <span class="muted small" id="odc"></span></h2><div class="row" style="margin-bottom:.5rem"><label class="muted small" for="osh">Show</label><select id="osh"><option value="all">All items</option><option value="yc">Your call</option></select><select id="ost"><option value="">Stage filter</option>${d.stages.map((s) => `<option>${s}</option>`).join('')}</select><input id="osq" placeholder="Search number or name, e.g. 105" style="min-width:16em"></div><div style="max-height:360px;overflow:auto"><table><thead><tr><th></th><th>ID</th><th>Name</th><th>Stage</th><th>Pri</th><th>Last touched</th></tr></thead><tbody id="odb"></tbody></table></div></div></div>
  <div class="cols3"><div class="panel"><h2>Hosts and services</h2><table><thead><tr><th>Service</th><th>Host</th><th>CPU</th><th>Mem</th><th>Status</th></tr></thead>${d.services.map((s) => `<tr style="cursor:default"><td>${esc(s.name)}</td><td>${s.host}</td><td><div class="bar" style="width:60px"><i style="width:${s.cpu}%"></i></div></td><td>${s.mem}%</td><td><span class="pill ${s.status}">${s.status}</span></td></tr>`).join('')}</table></div>
  <div class="panel"><h2>Build host load, last 48 checks</h2><div class="spark">${series.map((v) => `<i style="height:${v}%"></i>`).join('')}</div><p class="small muted">${d.ccItems.filter((i) => i.stage === 'Build').length} items in Build · ${running.length} running</p><h2 style="margin-top:.8rem">Scheduled jobs</h2>${d.cron.map((c) => `<div class="oline" style="cursor:default"><span>${esc(c.name)}</span><span class="muted small" style="margin-left:auto">${c.schedule}</span><span class="pill ${c.result.startsWith('ok') ? 'ok' : 'warn'}">${esc(c.result)}</span></div>`).join('')}</div>
  <div class="panel"><h2>Alerts <button id="ack" class="btn small" style="min-height:30px">Acknowledge all</button></h2>${d.alerts.map((a) => `<div class="oline" style="cursor:default"><span class="pill ${a.level === 'info' ? 'ok' : a.level}">${a.level}</span> <span>${esc(a.text)}</span> <span class="muted small" style="margin-left:auto">${a.at.replace('T', ' ')}</span></div>`).join('') || '<p class="muted small">No alerts.</p>'}</div></div></div>`);
  const draw = () => { const rows = d.ccItems.filter((i) => i.stage !== 'Prod' && (scope === 'all' || i.yourCall) && (!fs || i.stage === fs) && (!q || (String(i.id) + i.title).toLowerCase().includes(q))).sort((a, b) => a.priority - b.priority || b.updated.localeCompare(a.updated)); $('#odc').textContent = `· ${rows.length} items`; $('#odb').innerHTML = rows.slice(0, 80).map((i) => `<tr onclick="location.hash='#/control-center/item/${i.id}'"><td><span class="dot ${dotOf(i)}"></span></td><td>${i.id}</td><td>${esc(i.title)}</td><td><span class="opill" style="background:${STAGE_COLOR[i.stage]}33;color:${STAGE_COLOR[i.stage]}">${i.stage}</span></td><td>P${i.priority}</td><td>${ago(i.updated)}</td></tr>`).join(''); };
  $('#osh').onchange = (e) => { scope = e.target.value === 'yc' ? 'yc' : 'all'; draw(); }; $('#ost').onchange = (e) => { fs = e.target.value; draw(); }; $('#osq').oninput = (e) => { q = e.target.value.toLowerCase(); draw(); }; draw();
  $('#osz').onchange = (e) => { $('.od').style.fontSize = e.target.value === 'Large' ? '1.2em' : ''; }; $('#opsr').onclick = ops; $('#ack').onclick = () => { d.alerts = []; save(); ops(); };
}

/* ---------------- Members, ideas, feedback ---------------- */
function membersPage() {
  const d = D();
  view(`<h1>Members & access</h1>${isAdmin() ? '' : '<p class="pill warn">Read-only: sign in as an admin to edit roles.</p>'}<div class="card"><table><thead><tr><th>Member</th><th>Role</th><th>Groups</th></tr></thead>${d.members.map((m, i) => `<tr><td>${av(m.id)} ${esc(m.name)}</td><td><select data-r="${i}" ${isAdmin() ? '' : 'disabled'}>${['admin', 'member', 'guest'].map((r) => `<option ${r === m.role ? 'selected' : ''}>${r}</option>`).join('')}</select></td><td>${m.groups.map((g) => `<span class="pill">${esc(g)}</span>`).join(' ')}</td></tr>`).join('')}</table></div>`);
  document.querySelectorAll('[data-r]').forEach((s) => (s.onchange = () => { d.members[+s.dataset.r].role = s.value; save(); toast('Role updated'); }));
}
function ideas() {
  const d = D();
  view(`<h1>Ideas board</h1><div class="row" style="margin-bottom:1rem"><input id="iq" placeholder="Suggest an idea" style="flex:1"><button class="primary" id="ib">Suggest</button></div><div class="grid">${d.ideas.sort((a, b) => b.votes - a.votes).map((i, k) => `<div class="card"><b>${esc(i.title)}</b><div class="row small between" style="margin-top:.4rem"><span>${av(i.by)} <span class="pill ${i.status}">${i.status}</span></span><button data-v="${k}">▲ ${i.votes}</button></div></div>`).join('')}</div>`);
  document.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { d.ideas[+b.dataset.v].votes++; save(); ideas(); }));
  $('#ib').onclick = () => { const t = $('#iq').value.trim(); if (!t) return; d.ideas.push({ id: 'i' + Date.now(), title: t.slice(0, 140), by: S.user, votes: 1, status: 'new', at: new Date().toISOString() }); save(); ideas(); };
}
function feedback() {
  const d = D();
  view(`<h1>Feedback</h1><div class="card stack" style="margin-bottom:1rem"><input id="fq" placeholder="What went wrong?"><input id="fp" placeholder="Page (e.g. /recipes)"><button class="primary" id="fb">Report</button></div><div class="card"><table><thead><tr><th>Report</th><th>Page</th><th>By</th><th>Status</th></tr></thead>${d.feedback.map((f, i) => `<tr><td>${esc(f.title)}</td><td class="small">${esc(f.page)}</td><td>${av(f.by)}</td><td><select data-f="${i}">${['open', 'fixed', "won't fix"].map((s) => `<option ${s === f.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</table></div>`);
  document.querySelectorAll('[data-f]').forEach((s) => (s.onchange = () => { d.feedback[+s.dataset.f].status = s.value; save(); }));
  $('#fb').onclick = () => { const t = $('#fq').value.trim(); if (!t) return; d.feedback.unshift({ id: 'f' + Date.now(), title: t.slice(0, 200), by: S.user, status: 'open', at: new Date().toISOString(), page: $('#fp').value.slice(0, 60) || '/', comments: [] }); save(); feedback(); };
}

/* ---------------- Money, career, fun ---------------- */
function stocks() {
  const d = D();
  view(`<div class="row between"><h1>Stock watchlist <span class="muted small">sample tickers, simulated prices</span></h1><button id="tick">Simulate a tick</button></div><div class="card"><table><thead><tr><th>Symbol</th><th>Name</th><th>Price</th><th>Change</th></tr></thead>${d.watch.map((w) => `<tr><td><b>${w.sym}</b></td><td>${esc(w.name)}</td><td>${money(w.price)}</td><td style="color:${w.chg >= 0 ? 'var(--good)' : 'var(--bad)'}">${w.chg >= 0 ? '+' : ''}${w.chg.toFixed(2)}%</td></tr>`).join('')}</table><p class="small muted">No real market data and no real accounts. The full app's research briefs use an AI model; that path is not part of the demo.</p></div>`);
  $('#tick').onclick = () => { d.watch.forEach((w) => { const c = (Math.random() - 0.5) * 3; w.price = +(w.price * (1 + c / 100)).toFixed(2); w.chg = +(w.chg + c).toFixed(2); }); save(); stocks(); };
}
function scout() {
  const d = D(); const rs = d.resume;
  view(`<h1>Career Scout</h1><div class="grid wide"><div class="card"><h2>Sample resume</h2><b>${esc(rs.name)}</b><p>${esc(rs.summary)}</p><div class="row">${rs.skills.map((s) => `<span class="pill">${esc(s)}</span>`).join('')}</div><button class="primary" id="run" style="margin-top:.6rem">Score matching jobs</button></div>
  <div class="card"><h2>Fit scores</h2><div id="fits" class="muted small">Press "Score matching jobs". The full app asks an AI model; the demo uses a canned, deterministic scorer.</div></div></div>`);
  $('#run').onclick = () => {
    const fits = d.jobs.map((j) => { const hit = j.skills.filter((s) => rs.skills.map((x) => x.toLowerCase()).includes(s.toLowerCase())); return { j, hit, score: Math.round(40 + (hit.length / j.skills.length) * 55) }; }).sort((a, b) => b.score - a.score);
    $('#fits').innerHTML = fits.map((f) => `<div class="stack" style="margin-bottom:.7rem"><div class="row between"><b>${esc(f.j.title)}</b><span class="pill ${f.score > 75 ? 'ok' : f.score > 55 ? 'warn' : 'bad'}">${f.score}</span></div><div class="small muted">${esc(f.j.company)} · ${esc(f.j.location)}</div><div class="small">Matches: ${f.hit.join(', ') || 'none'} · gaps: ${f.j.skills.filter((s) => !f.hit.includes(s)).join(', ') || 'none'}</div></div>`).join('');
  };
}
function games() {
  view(`<h1>Games</h1><div class="grid wide">
  <div class="card"><h2>Desolation Road</h2><p>A narrative game project adapting Ian McDonald's 1988 novel <i>Desolation Road</i>: a town that grows around an oasis on a terraformed Mars, told through its strange families and stranger visitors.</p><p class="small muted">Description only. The playable build is not part of this public demo while adaptation rights are reviewed.</p></div>
  <div class="card"><h2>Neon Ultima</h2><p>An experimental persistent world: chunked terrain, saved player state and shared world objects, built to try realtime sync on a family server.</p><p class="small muted">Description only in the demo.</p></div></div>`);
}
function collections() {
  const d = D();
  view(`<h1>Collections</h1><div class="grid wide"><div class="card"><h2>Console games</h2><table><thead><tr><th>Title</th><th>System</th><th>Condition</th><th>Boxed</th></tr></thead>${d.consoleGames.map((g) => `<tr><td>${esc(g.title)}</td><td>${g.system}</td><td>${g.condition}</td><td>${g.boxed ? 'yes' : ''}</td></tr>`).join('')}</table><div class="row" style="margin-top:.5rem"><input id="cg" placeholder="Add a title"><button id="cgb">Add</button></div></div>
  <div class="card"><h2>Card collection</h2><table><thead><tr><th>Card</th><th>Set</th><th>Qty</th><th>Est.</th></tr></thead>${d.magicCards.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.set)}</td><td>${c.qty}</td><td>${money(c.value * c.qty)}</td></tr>`).join('')}</table><p class="small muted">Card names are invented for the demo.</p></div></div>`);
  $('#cgb').onclick = () => { const t = $('#cg').value.trim(); if (!t) return; d.consoleGames.push({ title: t.slice(0, 80), system: 'Unknown', condition: 'Good', boxed: false }); save(); collections(); };
}

function archSvg() {
  const box = (x, y, w, h, t1, t2, cls) => `<g class="${cls || ''}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#252932" stroke="#e07a5f" stroke-width="1.5"/><text x="${x + w / 2}" y="${y + 24}" text-anchor="middle" fill="#ece8dd" font-size="14" font-weight="700">${t1}</text><text x="${x + w / 2}" y="${y + 44}" text-anchor="middle" fill="#9aa0ab" font-size="11">${t2}</text></g>`;
  const arrow = (x1, y1, x2, y2, label, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#5fa3e0" stroke-width="2" marker-end="url(#ah)" ${dash ? 'stroke-dasharray="6 4"' : ''}/>${label ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" fill="#9aa0ab" font-size="11">${label}</text>` : ''}`;
  return `<svg viewBox="0 0 980 470" role="img" aria-label="Architecture diagram: owner, Control Center ledger, Onyxia, Black Dragonfly build host, TEST, a human approval gate, then PROD" style="width:100%;height:auto;background:#101216;border-radius:14px">
  <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5fa3e0"/></marker></defs>
  <text x="20" y="28" fill="#9aa0ab" font-size="12">Generic diagram. No hostnames, addresses or data are shown.</text>
  ${box(30, 70, 200, 60, 'Owner (human)', 'asks, approves, decides')}
  ${box(30, 200, 200, 70, 'Control Center', 'items, stages, build ledger')}
  ${box(390, 70, 220, 70, 'Onyxia', 'build-shepherd bot')}
  ${box(390, 200, 220, 80, 'Black Dragonfly', 'build host: compiles + Playwright TEST walks')}
  ${box(750, 200, 200, 60, 'TEST', 'auto-promoted, walked in a browser')}
  ${box(750, 320, 200, 60, 'Human approval gate', 'explicit go required', 'gate')}
  ${box(750, 410, 200, 50, 'PROD', 'live site, rollback kept')}
  ${arrow(130, 130, 130, 200, 'new item + plan')}
  ${arrow(230, 235, 390, 110, 'planned item')}
  ${arrow(500, 140, 500, 200, 'dispatch build')}
  ${arrow(390, 250, 230, 250, 'phase events + logs', true)}
  ${arrow(610, 235, 750, 230, 'pass + backup')}
  ${arrow(850, 260, 850, 320, 'review')}
  ${arrow(850, 380, 850, 410, 'go')}
  ${arrow(750, 350, 130, 350, 'status + ledger row', true)}
  ${arrow(130, 350, 130, 272, '', true)}
  ${arrow(230, 85, 390, 100, 'approve / direct', true)}
  <rect x="750" y="318" width="200" height="64" rx="12" fill="none" stroke="#f2b84b" stroke-width="2" stroke-dasharray="5 4"/>
  <text x="400" y="420" fill="#9aa0ab" font-size="12">Nothing reaches PROD without the human gate. Status comes from the build log, never a heartbeat.</text>
</svg>`;
}
function architecture() {
  view(`<div class="hero"><h1>Architecture</h1><p>How a feature goes from idea to the live site in this project, with an AI build-shepherd and a human approval gate before production.</p></div>
  <div class="card">${archSvg()}</div>
  <div class="grid wide" style="margin-top:1rem">
    <div class="card"><h2>1. Control Center</h2><p>Every feature is an item with a plan and eight stages. The ledger records items, build runs and every phase event. Try the <a href="#/control-center">board</a> and the <a href="#/builds">build ledger</a>, which carry sample build IDs.</p></div>
    <div class="card"><h2>2. Onyxia</h2><p>The build-shepherd bot. She takes a planned item, sends the work to the build host, watches each phase and writes what happened back to the ledger.</p></div>
    <div class="card"><h2>3. Black Dragonfly</h2><p>The dedicated build host. It compiles the code and runs Playwright TEST walks in a real browser at phone and desktop widths, so the live server never does heavy builds.</p></div>
    <div class="card"><h2>4. TEST, then the gate, then PROD</h2><p>A build that passes is promoted to TEST automatically, with a backup of what it replaces. Production needs an explicit human go, and every deploy keeps a one-step rollback. Watch it all in the <a href="#/ops">Ops Deck</a>.</p></div>
  </div>
  <h2 style="margin-top:1.4rem">How the assistant remembers</h2>
  <div class="grid wide">
    <div class="card" data-memory="journal"><h2>Inner Monologue</h2><p>An append-only journal where the assistant records what happened and how it felt, so nothing is edited after the fact.</p></div>
    <div class="card" data-memory="wisdom"><h2>Wisdom Notes</h2><p>A playbook of lessons and standing rules learned from past work, read at the start of every session.</p></div>
    <div class="card" data-memory="heart"><h2>Heart</h2><p>A living document of who the assistant is and what it cares about, revised as it grows.</p></div>
  </div>
  <p class="small muted">This page describes the design only. The memory contents themselves are private and not part of the demo.</p>`);
}

/* ---------------- About ---------------- */
function about() {
  view(`<div class="hero"><h1>About this demo</h1><p>This is a public, sanitized copy of a private family web platform built by <b>Everett Clary</b>. Every person, place, receipt, recipe, build and alert here is fictional, generated by a seeded script. Nothing talks to a server: the data loads once and your changes live only in your own browser, resetting nightly or when you press <b>Reset demo</b>.</p></div>
  <div class="grid wide">
  <div class="card"><h2>Control Center</h2><p>The project brain. Every feature is an item that walks eight stages: Idea, Planning, Design, Build, TEST, Review, Prod, Done. Each stage flips only when its evidence exists: a written plan, an approved design, a passing build log, a TEST walk with screenshots. Items, builds and phase events all live in a Postgres ledger that the board reads directly.</p></div>
  <div class="card"><h2>Onyxia's build pipeline</h2><p>Onyxia is an AI builder bot. She picks up a planned item, works in an isolated checkout, compiles, runs unit tests and a scripted browser walk, and writes every phase (kickoff, install, typecheck, build, tests, walk, package) to the build ledger with verbose logging, so hangs and failures surface as alerts instead of silence.</p></div>
  <div class="card"><h2>The Black Dragonfly build host</h2><p>Compiles and TEST walks run on a dedicated home workstation nicknamed Black Dragonfly, never on the server that serves the live site. That keeps heavy builds from slowing the real app and keeps production a serve-only machine.</p></div>
  <div class="card"><h2>See the diagram</h2><p><a href="#/architecture">Architecture page</a>: Onyxia, the build host, the Control Center ledger, TEST, the human approval gate and PROD.</p></div>
  <div class="card"><h2>Build to deploy</h2><ol><li>Plan and design are approved in Control Center.</li><li>Onyxia builds on the build host and logs every phase.</li><li>A build that passes on dev is promoted to TEST automatically, with a backup of what it replaces.</li><li>TEST is walked in a real browser at phone and desktop widths.</li><li>Production needs an explicit human go. Deploys are confirmed from the build log and the live build ID, never a heartbeat, and keep a one-step rollback.</li><li>Once production is verified, old build output is cleaned up.</li></ol></div>
  <div class="card"><h2>What's in the full app</h2><p>Next.js and React on the front, Postgres through Prisma behind it, AI models for recipe import, receipt photo extraction and job matching, push alerts and email sign-in. In this demo the AI calls, email and push are replaced with canned responses, and private features (personal finance, private messages, photos and the family's own records) are removed entirely.</p></div>
  <div class="card"><h2>This demo's stack</h2><p>A dependency-free single-page app: plain HTML, CSS and JavaScript, a JSON fixture file and browser localStorage. No accounts, cookies, trackers or third-party calls.</p></div></div>`);
}

function isKitchen(path) { return /^\/(recipes|meals|shopping)/.test(path); }

function mealTabs(on) {
  const d = D();
  return `<div class="eyebrow">AllFam Meals</div><div class="mtabs" style="margin-top:.6rem"><a href="#/recipes" class="${on === 'r' ? 'on' : ''}">${icon('book-open')} Recipes <span class="cnt">${d.recipes.length}</span></a><a href="#/meals" class="${on === 'm' ? 'on' : ''}">${icon('shopping-cart')} Meals <span class="cnt">${d.mealplan.length}</span></a><a href="#/shopping" class="${on === 's' ? 'on' : ''}">${icon('list-checks')} Shopping List</a></div>`;
}

const stars = (n) => `<span class="stars" aria-label="${n} of 5">${'★'.repeat(Math.round(n))}${'☆'.repeat(5 - Math.round(n))}</span>`;

function landscape() {
  return `<svg class="land" viewBox="0 0 1000 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="au" x1="0" x2="1"><stop offset="0" stop-color="#34d399" stop-opacity="0"/><stop offset=".4" stop-color="#34d399" stop-opacity=".55"/><stop offset=".7" stop-color="#22d3ee" stop-opacity=".35"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></linearGradient><filter id="bl"><feGaussianBlur stdDeviation="14"/></filter></defs>
  ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97 + 31) % 1000}" cy="${(i * 53 + 17) % 120}" r="${(i % 3) * 0.4 + 0.6}" fill="#fff" opacity="${0.35 + (i % 4) * 0.15}"/>`).join('')}
  <ellipse cx="420" cy="70" rx="330" ry="34" fill="url(#au)" filter="url(#bl)"/><ellipse cx="640" cy="52" rx="260" ry="22" fill="url(#au)" filter="url(#bl)" opacity=".7"/>
  <polygon points="0,260 0,170 90,120 150,160 240,92 330,170 410,130 520,200 610,110 700,170 790,100 880,160 1000,120 1000,260" fill="#1e2a3c" opacity=".95"/>
  <polygon points="0,260 0,205 120,170 210,205 320,150 430,215 560,175 680,220 800,170 910,210 1000,185 1000,260" fill="#101722"/>
  <polygon points="90,120 105,138 75,138" fill="#cbd5e1" opacity=".7"/><polygon points="240,92 262,122 218,122" fill="#cbd5e1" opacity=".7"/><polygon points="610,110 632,140 588,140" fill="#cbd5e1" opacity=".7"/><polygon points="790,100 812,132 768,132" fill="#cbd5e1" opacity=".7"/></svg>`;
}

const APPS = [
  ['Kitchen', 'chef-hat', '#f59e0b33', [['Recipes', '#/recipes', 'The family recipe library: add recipes from photos, links or text, then cook step by step.'], ['Meals & shopping', '#/meals', 'Combine recipes into meals, scale servings and build a shared grocery list.']]],
  ['The Crew', 'layers', '#8b5cf633', [['Household dashboard', '#/', 'Weather, sun arc, utilities, pantry, vehicles (example data).'], ['Receipt Rumble', '#/receipts', 'Split shared receipts item by item and settle up.']]],
  ['Money & career', 'wallet', '#10b98133', [['Stocks', '#/stocks', 'Sample tickers with simulated prices.'], ['Utility bills', '#/bills', 'Sample bill tracker.'], ['Career Scout', '#/scout', 'Upload a resume, score job fit (canned AI responses).']]],
  ['Games', 'gamepad-2', '#3b82f633', [['All games', '#/games', 'Game projects, description only.'], ['Collections', '#/collections', 'Console games and a card collection.']]],
  ['Ideas', 'lightbulb', '#38bdf833', [['Ideas board', '#/ideas', 'Suggest and vote on features.'], ['Feedback', '#/feedback', 'Bug reports and fixes.']]],
  ['Builders', 'hammer', '#ef444433', [['Control Center', '#/control-center', 'Projects, stages and the build ledger.'], ['Ops Deck', '#/ops', 'Runs, activity and the items waiting on a human.'], ['Architecture', '#/architecture', 'How a feature goes from idea to production.'], ['Members & access', '#/members', 'Members, roles and groups.']]],
];

const CATS = ['Appetizer', 'Breakfast', 'Dessert', 'Dinner', 'Drink', 'Lunch', 'Other', 'Side'];

const catOf = (r) => r.category || 'Dinner';

const ING_CAT = [['Meat', /chicken|beef|pork|turkey|sausage|salmon|halibut|shrimp/], ['Produce', /onion|garlic|carrot|pepper|potato|spinach|lime|cilantro|ginger|corn(?! meal)/], ['Dairy', /cheddar|parmesan|cream|butter|milk/], ['Canned & pantry', /tomato|broth|coconut|soy|beans|chickpeas|lentils|cumin|chili powder|salt|pepper$|oil|rice|pasta|tortilla/]];

const ingCat = (n) => (ING_CAT.find(([, re]) => re.test(n)) || ['Other'])[0];

function shoppingItems() {
  const d = D(); const plan = d.mealplan.map((p, i) => ({ ...p, i, r: d.recipes.find((r) => r.id === p.recipeId) })).filter((p) => p.r); const agg = {};
  plan.forEach((p) => p.r.ingredients.forEach((ing) => { const k = ing.name + '|' + ing.unit; const n = parseFloat(scaleQty(ing.qty, 1)) || 1; const a = (agg[k] ||= { k, name: ing.name, unit: ing.unit, n: 0, from: p.r.name, cnt: 0 }); a.n += n; a.cnt++; }));
  return { plan, items: Object.values(agg).map((a) => ({ ...a, n: +a.n.toFixed(2), cat: ingCat(a.name) })).sort((a, b) => a.cat.localeCompare(b.cat) || a.name.localeCompare(b.name)) };
}

function shopping() {
  const { plan, items } = shoppingItems(); const left = items.filter((i) => !S.shopChecked[i.k]).length; const cats = [...new Set(items.map((i) => i.cat))];
  view(`${mealTabs('s')}<div class="row between"><h1>Shopping List</h1><span class="muted small">${left} of ${items.length} left</span></div>
  <div class="row" style="justify-content:flex-end;margin-bottom:.8rem"><button id="export">${icon('download')} Export</button><button id="print">${icon('printer')} Print</button><button id="share">${icon('share-2')} Share</button><button id="clearck" class="small">Uncheck all</button></div>
  <div class="split2"><div id="shop">${cats.map((c) => { const its = items.filter((i) => i.cat === c); return `<div class="shop-grp">${c} · ${its.length}</div><div class="shop-tab"><div class="shop-r h"><span></span><span>Item</span><span>From</span><span class="num">Base</span><span class="num">Scaled</span></div>${its.map((it) => `<label class="shop-r ${S.shopChecked[it.k] ? 'done' : ''}"><input type="checkbox" data-k="${esc(it.k)}" ${S.shopChecked[it.k] ? 'checked' : ''}><span>${esc(it.name)}</span><span class="muted">${esc(it.from)}${it.cnt > 1 ? ` +${it.cnt - 1}` : ''}</span><span class="num muted">${it.n} ${esc(it.unit)}</span><span class="num"><b>${it.n} ${esc(it.unit)}</b></span></label>`).join('')}</div>`; }).join('')}</div>
  <div class="mcard card"><b>This meal</b>${plan.map((p) => `<div class="small row between" style="margin-top:.4rem"><span>${esc(p.r.name.slice(0, 22))}</span><span class="muted">${p.r.servings} serv · 1×</span></div>`).join('')}<a href="#/meals"><button style="width:100%;margin-top:.8rem;justify-content:center">Edit meal</button></a></div></div>`);
  document.querySelectorAll('#shop input').forEach((c) => (c.onchange = () => { S.shopChecked[c.dataset.k] = c.checked; save(); c.closest('.shop-r').classList.toggle('done', c.checked); }));
  $('#clearck').onclick = () => { S.shopChecked = {}; save(); shopping(); }; $('#print').onclick = () => window.print(); $('#share').onclick = () => toast('Sharing is disabled in the demo');
  $('#export').onclick = () => { const html = `<!doctype html><meta name=viewport content="width=device-width"><title>Shopping list</title><h1>Shopping list</h1>${items.map((it) => `<label style="display:block;font-size:20px"><input type=checkbox> ${it.n} ${it.unit} ${it.name}</label>`).join('')}`; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'shopping-list.html'; a.click(); };
}

const STAGE_COLOR = { 'Planning in progress': '#9ca3af', 'Planning locked': '#9ca3af', Approved: '#9ca3af', Build: '#3b82f6', Test: '#eab308', 'Test verification': '#eab308', Ready: '#a855f7', Prod: '#22c55e' };

const stageOf = (s) => S.data.stages.indexOf(s);

const spill = (s) => `<span class="spill" style="--c:${STAGE_COLOR[s] || '#9ca3af'}"><i></i>${esc(s)}</span>`;

const ago = (iso) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); return h < 48 ? h + ' h ago' : Math.round(h / 24) + ' d ago'; };

const ccTabs = (on) => `<div class="tabs"><a href="#/control-center" class="${on === 'b' ? 'on' : ''}">Overview</a><a href="#/builds" class="${on === 'l' ? 'on' : ''}">Build ledger</a><a href="#/control-center/wiki" class="${on === 'w' ? 'on' : ''}">Wiki</a><a href="#/ops" class="${on === 'o' ? 'on' : ''}">Ops Deck</a></div>`;

function projectsView() {
  const d = D(); const now = Date.now();
  return d.ccProjects.map((p) => { const kids = d.ccItems.filter((i) => i.project === p.id); const rank = Math.min(...kids.map((k) => stageOf(k.stage))); const last = kids.reduce((a, k) => (k.updated > a ? k.updated : a), ''); const stalled = rank < 7 && now - Date.parse(last) > 7 * 864e5; return { ...p, kids, rank, stage: d.stages[rank], last, stalled }; });
}

boot();
