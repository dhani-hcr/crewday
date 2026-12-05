/* DK Crew live demo: an in-browser fake backend with a simulated café team.
 * Active only when the page URL has ?demo. Nothing leaves the browser; data lives in sessionStorage.
 * It mirrors the Apps Script API in apps-script/Code.gs (doGet / doPost). */
(function () {
 if (!/[?&]demo\b/.test(location.search)) return;
 const TPL = window.CREW_TEMPLATES && window.CREW_TEMPLATES.cafe;
 if (!TPL) return;
 const KEY = 'crewDemoV2', MGR = '1234';
 const BIZ = 'Lantern Coffee & Kitchen';

 /* ---- time zone: the visitor's own if it is daytime there, otherwise a city where the café is open now ---- */
 const ZONES = ['Asia/Dubai', 'Asia/Jakarta', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Auckland', 'Pacific/Honolulu',
  'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'America/Sao_Paulo', 'Atlantic/Azores', 'Europe/London',
  'Europe/Paris', 'Europe/Athens', 'Asia/Karachi', 'Asia/Dhaka'];
 const hourIn = (tz, ms) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(new Date(ms || Date.now())));
 function pickTz() {
  let own = 'Asia/Dubai'; try { own = Intl.DateTimeFormat().resolvedOptions().timeZone || own; } catch (e) {}
  const h = hourIn(own); if (h >= 9 && h <= 18) return own;
  let best = ZONES[0], bd = 99; ZONES.forEach(z => { const d = Math.abs(hourIn(z) - 13); if (d < bd) { bd = d; best = z; } }); return best;
 }

 /* ---- date helpers (same maths as the app) ---- */
 let TZ = 'UTC';
 const parts = ms => { const o = {}; new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).forEach(p => o[p.type] = p.value); return o; };
 const dkey = ms => { const p = parts(ms); return p.year + '-' + p.month + '-' + p.day; };
 const parseDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); };
 const addDays = (k, n) => { const d = parseDay(k); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
 const wday = k => ((parseDay(k).getUTCDay() + 6) % 7) + 1;
 const offset = ms => { const p = parts(ms); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ms / 60000) * 60000; };
 const at = (k, min) => { const g = Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10), 0, min); const t = g - offset(g); return g - offset(t); };
 const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

 /* ---- seeded random so a day always looks the same ---- */
 let seed = 1;
 const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
 const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
 const pick = a => a[Math.floor(rnd() * a.length)];
 const hashStr = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0x7fffffff; return h; };

 /* ---- the café ---- */
 function baseConfig() {
  const c = JSON.parse(JSON.stringify(TPL.config));
  c.business = BIZ; c.tz = TZ; c.color = '#1F2421';
  c.weeklyOff = { chef1: [1], cook1: [3], cook2: [2], steward1: [4], barista1: [2], barista2: [5], barista3: [1], cashier1: [3], server1: [4], server2: [6], clean1: [7], clean2: [3] };
  return c;
 }
 const PLAN = { // activities through the day, as [activity, minutes] before and after the break
  chef1: [['receive', 45], ['prep', 150], ['line', 0]], cook1: [['prep', 120], ['line', 0]], cook2: [['line', 240], ['kclean', 0]], steward1: [['dish', 0]],
  barista1: [['open', 40], ['dial', 20], ['bar', 0]], barista2: [['open', 40], ['bar', 0]], barista3: [['bar', 300], ['batch', 50], ['bclean', 0]],
  cashier1: [['cashier', 0]], server1: [['floor', 200], ['online', 0]], server2: [['floor', 280], ['cashup', 0]],
  clean1: [['dining', 120], ['restroom', 90], ['trash', 0]], clean2: [['restroom', 120], ['deep', 120], ['dining', 0]]
 };
 const QTY = { bar: [110, 190], pastry: [4, 9], batch: [6, 14], online: [18, 45] };
 const NOTES = { bar: ['Busy morning rush', 'Oat milk ran low at 11:00', ''], pastry: ['Croissants sold out by 10:30', ''], online: ['Two late riders', ''] };

 function statusOn(st, m, d) { const o = st.sched[d + '|' + m.id]; if (o) return o; const w = st.config.weeklyOff[m.id]; return w && w.includes(wday(d)) ? 'off' : 'work'; }
 function due(it, k, c) { const d = wday(k); if (it.days === 'daily' || !it.days) return d <= 6 || c.sunday; if (it.days === 'first-mon') return d === 1 && +k.slice(8, 10) <= 7; return Array.isArray(it.days) && it.days.includes(d); }
 const shiftMin = m => { const [h, mi] = m.shift.split(':').map(Number); return h * 60 + mi; };

 function generate() {
  TZ = pickTz();
  const now = Date.now(), today = dkey(now);
  const first = (() => { const d = parseDay(today); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 10); })();
  const st = { v: 1, tz: TZ, day: today, made: now, config: baseConfig(), team: JSON.parse(JSON.stringify(TPL.team)), entries: [], checks: [], logs: [], sched: {}, requests: [], geo: { lat: 25.2048, lng: 55.2708, radius: 150 }, mail: true };
  // public holiday for everyone + a few approved days off
  const ph = addDays(today, -12);
  st.team.forEach(m => { if (['cook1', 'server1', 'clean2', 'barista2'].includes(m.id)) st.sched[ph + '|' + m.id] = 'ph'; });
  st.sched[addDays(today, -6) + '|cook2'] = 'off'; st.sched[addDays(today, -5) + '|cook2'] = 'off';
  st.sched[addDays(today, 3) + '|barista1'] = 'off'; st.sched[addDays(today, 9) + '|server2'] = 'ph';
  st.requests = [
   { id: 'r1', member: 'barista3', type: 'off', from: addDays(today, 4), to: addDays(today, 5), reason: 'Sister’s wedding', status: 'pending', decided: '', at: now - 3 * 36e5 },
   { id: 'r2', member: 'steward1', type: 'ph', from: addDays(today, 8), to: addDays(today, 8), reason: 'Using my PH from last month', status: 'pending', decided: '', at: now - 26 * 36e5 },
   { id: 'r3', member: 'barista1', type: 'off', from: addDays(today, 3), to: addDays(today, 3), reason: 'Doctor appointment', status: 'approved', decided: '', at: now - 5 * 864e5 },
   { id: 'r4', member: 'cook2', type: 'off', from: addDays(today, -6), to: addDays(today, -5), reason: 'Family visit', status: 'approved', decided: '', at: now - 12 * 864e5 },
   { id: 'r5', member: 'server1', type: 'off', from: addDays(today, -2), to: addDays(today, -2), reason: 'Moving house', status: 'rejected', decided: '', at: now - 9 * 864e5 }
  ];
  for (let k = first; k <= today; k = addDays(k, 1)) {
   const isToday = k === today;
   st.team.forEach(m => {
    if (statusOn(st, m, k) !== 'work') return;
    seed = hashStr(k + m.id);
    const late = rnd() < 0.07, s0 = shiftMin(m) + (late ? ri(14, 32) : ri(-12, 6));
    const total = 9 * 60 + ri(-15, 35), brAt = s0 + ri(200, 270), brLen = ri(30, 55);
    const plan = PLAN[m.id] || [['work', 0]];
    const segs = []; let t = s0, i = 0;
    plan.forEach((p, j) => { const end = p[1] && j < plan.length - 1 ? t + p[1] : s0 + total; segs.push([p[0], t, end]); t = end; });
    // cut the break into the timeline
    const out = [];
    segs.forEach(([a, x, y]) => { if (brAt > x && brAt < y) { out.push([a, x, brAt]); out.push(['break', brAt, brAt + brLen]); out.push([a, brAt + brLen, y]); } else out.push([a, x, y]); });
    const lat = st.geo.lat + (rnd() - .5) * 0.0006, lng = st.geo.lng + (rnd() - .5) * 0.0006, dIn = ri(4, 48), dOut = ri(4, 55);
    out.forEach(([a, x, y], n) => {
     const inMs = at(k, x), outMs = at(k, y), last = n === out.length - 1;
     if (isToday && inMs > now) return;
     const closed = !(isToday && outMs > now);
     const q = QTY[a] && last ? ri(QTY[a][0], QTY[a][1]) : null;
     st.entries.push({ id: 'e' + hashStr(k + m.id + n), date: k, member: m.id, group: m.group, act: a, in: inMs, out: closed ? outMs : null,
      qty: closed && q != null ? q : null, note: closed && last && NOTES[a] ? pick(NOTES[a]) : '', inDist: dIn, outDist: closed && last ? dOut : null,
      photoIn: n === 0 ? 'ph|' + m.id + '|' + inMs : '', photoOut: closed && last ? 'ph|' + m.id + '|' + outMs : '', lat, lng });
     i++;
    });
    // only the newest open entry may stay open
   });
   // checklists
   seed = hashStr('chk' + k);
   const dayEnd = isToday ? now : at(k, 23 * 60);
   st.config.checklists.forEach(cl => {
    const crew = st.team.filter(m => m.group === cl.group && statusOn(st, m, k) === 'work');
    cl.items.forEach((it, idx) => {
     if (!due(it, k, st.config)) return;
     const tm = at(k, Math.min(22 * 60, 7 * 60 + idx * 55 + ri(0, 40)));
     if (tm > dayEnd) return;
     if (!isToday && rnd() < 0.06) return; // some misses, they show up in reports
     st.checks.push({ date: k, list: cl.id, item: String(idx), by: (pick(crew) || st.team[0]).name, at: tm, note: '' });
    });
    if (!isToday && rnd() < 0.88) st.checks.push({ date: k, list: cl.id, item: 'signoff', by: 'Manager', at: at(k, 22 * 60), note: '' });
   });
   // logs
   const chef = st.team.find(m => m.id === (statusOn(st, st.team[0], k) === 'work' ? 'chef1' : 'cook1'));
   [[7 * 60 + 15, 'Opening'], [21 * 60 + 30, 'Closing']].forEach(([mi, lab], j) => {
    const tm = at(k, mi); if (tm > dayEnd) return;
    const bad = rnd() < 0.08;
    st.logs.push({ id: 'l' + hashStr(k + 'temps' + j), date: k, form: 'temps', by: chef.name, at: tm,
     data: { walkin: +(2 + rnd() * 2.4).toFixed(1), reachin: +(bad ? 6.8 : 2.5 + rnd() * 2).toFixed(1), freezer: +(-19 - rnd() * 3).toFixed(1), hot: ri(64, 72),
      notes: bad ? 'Reach-in door left open after delivery. Food moved to walk-in, re-checked 3.9 °C after 30 min.' : lab + ' check OK' } });
   });
   if (dayEnd >= at(k, 21 * 60 + 45)) {
    st.logs.push({ id: 'l' + hashStr(k + 'waste'), date: k, form: 'waste', by: chef.name, at: at(k, 21 * 60 + 45),
     data: { kitchen: +(0.8 + rnd() * 2.8).toFixed(1), pastry: ri(1, 10), milk: +(0.3 + rnd() * 1.6).toFixed(1), notes: rnd() < .2 ? 'Over-prepped salad base on a slow day' : '' } });
    st.logs.push({ id: 'l' + hashStr(k + 'sales'), date: k, form: 'sales', by: 'Lala', at: at(k, 22 * 60),
     data: { covers: ri(180, 320) + (wday(k) >= 5 ? 90 : 0), diff: +(rnd() < .15 ? (rnd() * 12 - 6) : (rnd() * 2 - 1)).toFixed(2), notes: '' } });
   }
   if (dayEnd >= at(k, 7 * 60 + 30)) st.logs.push({ id: 'l' + hashStr(k + 'bar'), date: k, form: 'bar_daily', by: 'Maya', at: at(k, 7 * 60 + 30),
     data: { dose: +(17.6 + rnd() * .8).toFixed(1), time: ri(25, 33), chiller: +(2 + rnd() * 2.5).toFixed(1), notes: '' } });
  }
  return st;
 }

 let S = null;
 function save() { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
 function boot(force) {
  if (!force) { try { const o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (o && o.v === 1 && Date.now() - o.made < 6 * 36e5) { S = o; TZ = o.tz; return; } } catch (e) {} }
  S = generate(); save();
 }
 boot(false);

 /* ---- fake selfie ---- */
 const photoCache = {};
 function photo(id) {
  if (photoCache[id]) return photoCache[id];
  const [, mid, ms] = String(id).split('|'), m = S.team.find(t => t.id === mid) || { name: 'Guest', group: '' };
  const g = (S.config.groups || []).find(x => x.id === m.group) || { color: '#C2552D', name: '' };
  const c = document.createElement('canvas'); c.width = 360; c.height = 480; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 360, 480); gr.addColorStop(0, g.color); gr.addColorStop(1, '#1d1b16'); x.fillStyle = gr; x.fillRect(0, 0, 360, 480);
  seed = hashStr(mid || 'x');
  x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(ri(0, 360), ri(0, 300), ri(30, 90), 0, 7); x.fill(); }
  const skin = pick(['#f1c7a0', '#d9a074', '#b97a50', '#8d5a3b', '#e6b58c']);
  x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(180, 470, 150, 120, 0, Math.PI, 0); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(180, 480, 140, 110, 0, Math.PI, 0); x.fill();
  x.fillStyle = g.color; x.fillRect(150, 372, 60, 110);
  x.fillStyle = skin; x.beginPath(); x.ellipse(180, 240, 78, 92, 0, 0, 7); x.fill();
  x.fillStyle = pick(['#2b1d14', '#111', '#5a3a22', '#3b2a1d']); x.beginPath(); x.ellipse(180, 190, 84, 58, 0, Math.PI, 0); x.fill();
  x.fillStyle = '#222'; x.beginPath(); x.arc(152, 240, 6, 0, 7); x.arc(208, 240, 6, 0, 7); x.fill();
  x.strokeStyle = '#7a3b2a'; x.lineWidth = 4; x.beginPath(); x.arc(180, 268, 22, .2, Math.PI - .2); x.stroke();
  x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 452, 360, 28); x.fillStyle = '#fff'; x.font = '13px sans-serif';
  const p = parts(Number(ms) || Date.now()); x.fillText(BIZ + ' · ' + p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute + ' · ' + m.name, 10, 471);
  x.font = 'bold 12px sans-serif'; x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText('DEMO PHOTO', 268, 22);
  return photoCache[id] = c.toDataURL('image/jpeg', 0.8);
 }

 /* ---- API mirror of Code.gs ---- */
 const okDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
 const wait = ms => new Promise(r => setTimeout(r, ms));
 function get(p) {
  if (p.op === 'photo') return { data: photo(p.id) };
  const today = dkey(Date.now()), to = okDay(p.to) ? p.to : today, from = okDay(p.from) ? p.from : today;
  const sf = okDay(p.sfrom) ? p.sfrom : from, stt = okDay(p.sto) ? p.sto : to;
  const schedule = Object.entries(S.sched).map(([k, s]) => { const [date, member] = k.split('|'); return { date, member, status: s }; }).filter(x => x.date >= sf && x.date <= stt);
  const yr = today.slice(0, 4), hol = {}, ph = {}, seen = {};
  ((S.config && S.config.holidays) || []).forEach(d => hol[d] = 1);
  const P = id => ph[id] = ph[id] || { earned: 0, used: 0 };
  S.entries.forEach(e => { if (hol[e.date] && e.date.slice(0, 4) === yr && !seen[e.member + e.date]) { seen[e.member + e.date] = 1; P(e.member).earned++; } });
  Object.entries(S.sched).forEach(([k, st]) => { const [date, member] = k.split('|'); if (st === 'ph' && date.slice(0, 4) === yr) P(member).used++; });
  return JSON.parse(JSON.stringify({ ok: true, now: Date.now(), today, team: S.team, settings: { geo: S.geo, mail: S.mail }, config: S.config,
   entries: S.entries.filter(e => (e.date >= from && e.date <= to) || !e.out), checks: S.checks.filter(c => c.date >= from && c.date <= to),
   logs: S.logs.filter(l => l.date >= from && l.date <= to), schedule, requests: S.requests, ph }));
 }
 function post(b) {
  if (b.op === 'clock') {
   const m = S.team.find(t => t.id === b.member); if (!m) throw new Error('Unknown team member');
   const now = Date.now(), open = S.entries.find(e => e.member === m.id && !e.out), qty = b.qty === '' || b.qty == null ? null : Number(b.qty);
   if (b.action === 'out' && !open) throw new Error('Not clocked in.');
   if (b.action === 'start' && open && open.act === b.act) return { ok: true, unchanged: true };
   const dist = ri(3, 40);
   if (open) { open.out = now; if (b.action === 'out') { open.photoOut = 'ph|' + m.id + '|' + now; open.outDist = dist; } if (qty != null) open.qty = qty; if (b.note) open.note = String(b.note).slice(0, 200); }
   if (b.action === 'start') S.entries.push({ id: uid(), date: dkey(now), member: m.id, group: m.group, act: String(b.act).slice(0, 30), in: now, out: null,
    qty: open ? null : qty, note: open ? '' : String(b.note || ''), inDist: dist, outDist: null, photoIn: open ? '' : 'ph|' + m.id + '|' + now, lat: b.lat, lng: b.lng });
   return { ok: true, dist };
  }
  if (b.op === 'check') {
   if (String(b.item) === 'signoff' && b.code !== MGR) throw new Error('Only the manager can sign off');
   S.checks = S.checks.filter(c => !(c.date === b.date && c.list === b.list && c.item === String(b.item)));
   if (b.checked || (String(b.item) === 'note' && b.note)) S.checks.push({ date: b.date, list: b.list, item: String(b.item), by: String(b.by || ''), at: Date.now(), note: String(b.note || '') });
   return { ok: true };
  }
  if (b.op === 'log') {
   if (b.del) { if (b.code !== MGR) throw new Error('Only the manager can delete'); S.logs = S.logs.filter(l => l.id !== b.id); return { ok: true }; }
   const id = uid(); S.logs.push({ id, date: b.date, form: b.form, by: String(b.by || ''), at: Date.now(), data: b.data || {} }); return { ok: true, id };
  }
  if (b.op === 'request') {
   if (!S.team.find(t => t.id === b.member)) throw new Error('Unknown team member');
   if (!okDay(b.from)) throw new Error('Pick a valid date');
   S.requests.push({ id: uid(), member: b.member, type: b.type === 'ph' ? 'ph' : 'off', from: b.from, to: b.to || b.from, reason: String(b.reason || ''), status: 'pending', decided: '', at: Date.now() });
   toast('Demo: in the real app this request is emailed to the manager.');
   return { ok: true, mailed: true };
  }
  if (b.op === 'admin') {
   if (b.code !== MGR) throw new Error('Wrong manager code (in this demo it is ' + MGR + ')');
   const k = b.kind;
   if (k === 'verify') return { ok: true };
   if (k === 'config') { S.config = Object.assign(S.config || {}, JSON.parse(JSON.stringify(b.config || {}))); S.config.tz = TZ; return { ok: true }; }
   if (k === 'team') { S.team = (b.team || []).slice(0, 40).map(t => ({ id: String(t.id || uid()).replace(/[^a-z0-9]/g, '') || uid(), name: String(t.name || 'Member').slice(0, 40), group: t.group || 'team', shift: /^\d{2}:\d{2}$/.test(t.shift) ? t.shift : '08:00', target: Number(t.target) || 9 })); return { ok: true }; }
   if (k === 'geo') { S.geo = b.geo ? { lat: Number(b.geo.lat), lng: Number(b.geo.lng), radius: Number(b.geo.radius) || 150 } : null; return { ok: true }; }
   if (k === 'sched') { (b.changes || []).forEach(c => { const key = c.date + '|' + c.member; if (['off', 'ph', 'work'].includes(c.status)) S.sched[key] = c.status; else delete S.sched[key]; }); return { ok: true }; }
   if (k === 'req-decide') {
    const r = S.requests.find(x => x.id === b.id); if (!r) throw new Error('Request not found');
    r.status = b.decision === 'approved' ? 'approved' : 'rejected';
    if (r.status === 'approved') for (let d = r.from; d <= r.to; d = addDays(d, 1)) S.sched[d + '|' + r.member] = r.type;
    return { ok: true };
   }
   if (k === 'mail') { S.mail = !!b.email; return { ok: true }; }
   if (k === 'entry-del') { S.entries = S.entries.filter(e => e.id !== b.id); return { ok: true }; }
   if (k === 'entry-put') {
    const e = b.entry || {}, m = S.team.find(t => t.id === e.member); if (!m) throw new Error('Unknown team member');
    const hit = S.entries.find(x => x.id === b.id), inMs = Number(e.in), outMs = e.out ? Number(e.out) : null;
    const o = Object.assign(hit || { id: uid(), inDist: null, outDist: null, photoIn: '', photoOut: '' }, { date: dkey(inMs), member: m.id, group: m.group, act: String(e.act || 'work'), in: inMs, out: outMs, qty: e.qty === '' || e.qty == null ? null : Number(e.qty), note: String(e.note || '') });
    if (!hit) S.entries.push(o); return { ok: true };
   }
   throw new Error('Unknown request');
  }
  throw new Error('Unknown request');
 }

 /* ---- banner + toast ---- */
 let tt = null;
 function toast(msg) {
  let t = document.getElementById('demoToast');
  if (!t) { t = document.createElement('div'); t.id = 'demoToast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200);
 }
 function banner() {
  const css = document.createElement('style');
  css.textContent = '#demoBar{position:fixed;left:0;right:0;margin:0 auto;width:max-content;bottom:14px;z-index:60;display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;' +
   'background:#0C0D0E;color:#F2F0EA;border:1px solid #3C3F43;border-radius:999px;padding:7px 7px 7px 10px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:600 13px/1.3 Figtree,system-ui,sans-serif;max-width:calc(100vw - 20px)}' +
   '#demoBar b{background:#D4F53C;color:#0C0D0E;border-radius:8px;padding:5px 7px;font-size:12px;font-weight:800}#demoBar .tg{font:500 11px ui-monospace,monospace;letter-spacing:.12em;color:#D4F53C}#demoBar code{background:rgba(255,255,255,.14);padding:1px 7px;border-radius:6px}' +
   '#demoBar a,#demoBar button{border:0;border-radius:999px;padding:7px 13px;font:inherit;cursor:pointer;text-decoration:none}#demoBar button{background:rgba(255,255,255,.12);color:#fff}#demoBar a{background:#D4F53C;color:#0C0D0E}' +
   '#demoToast{position:fixed;left:50%;bottom:76px;transform:translate(-50%,20px);opacity:0;transition:.25s;z-index:61;background:#D4F53C;color:#0C0D0E;border-radius:12px;padding:10px 16px;font:600 14px Figtree,system-ui,sans-serif;pointer-events:none;max-width:90vw;text-align:center}' +
   '#demoToast.on{opacity:1;transform:translate(-50%,0)}body{padding-bottom:84px}@media(max-width:560px){#demoBar .dx{display:none}}';
  document.head.appendChild(css);
  const d = document.createElement('div'); d.id = 'demoBar';
  d.innerHTML = '<b>DK</b><span class="tg">DEMO</span><span>' + BIZ + ' · simulated team</span><span class="dx">Manager code <code>' + MGR + '</code></span><button type="button" id="demoReset">Reset</button><a href="cafe/" target="_top">Get it for your café →</a>';
  document.body.appendChild(d);
  document.getElementById('demoReset').onclick = () => { try { sessionStorage.removeItem(KEY); sessionStorage.removeItem('crewMgr'); } catch (e) {} location.reload(); };
  if (/[?&]embed\b/.test(location.search)) d.style.display = 'none';
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', banner); else banner();

 window.CREW_API = 'demo';
 window.CREW_DEMO = {
  get: async p => { await wait(120); const r = get(p); return r; },
  post: async b => { await wait(350); const r = post(b); save(); return r; },
  gps: async () => { await wait(500); return { lat: S.geo ? S.geo.lat + 0.0001 : 25.2, lng: S.geo ? S.geo.lng + 0.0001 : 55.27, acc: 12 }; },
  selfie: async title => { await wait(250); toast('Demo: selfie simulated. The real app opens the camera.'); const m = /·\s*(.+)$/.exec(title || ''); const mem = S.team.find(t => m && t.name === m[1].trim()); return photo('ph|' + (mem ? mem.id : '') + '|' + Date.now()); }
 };
})();
