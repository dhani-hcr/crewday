/**
 * Crewday team clock: backend in Google Sheets + Google Drive.
 * Paste this whole file into Extensions > Apps Script of an empty Google Sheet,
 * then Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * The first manager code typed in the app's Settings becomes the manager code
 * (stored scrambled in Script Properties). To reset it, run resetManagerCode() here.
 * Day-off and PH requests are emailed to the manager email set in the app's Settings,
 * or to the Google account that owns this script if none is set.
 */
const PHOTO_FOLDER = 'Crewday selfies';
let TZ = 'Asia/Dubai';   // replaced by the time zone saved in Settings

const TABS = {
  Team: ['id', 'name', 'group', 'shift', 'target'],
  Entries: ['id', 'date', 'member', 'name', 'group', 'activity', 'in', 'out', 'hours', 'qty', 'note',
            'in_lat', 'in_lng', 'in_dist_m', 'in_photo', 'out_lat', 'out_lng', 'out_dist_m', 'out_photo',
            'in_ms', 'out_ms', 'edited'],
  Checklist: ['date', 'list', 'item', 'task', 'by', 'at_ms', 'at', 'note'],
  Logs: ['id', 'date', 'form', 'form_name', 'by', 'at', 'values', 'out_of_range', 'data_json', 'at_ms'],
  Settings: ['key', 'value'],
  Schedule: ['date', 'member', 'name', 'status', 'note', 'by', 'at'],
  Requests: ['id', 'created', 'member', 'name', 'type', 'from', 'to', 'reason', 'status', 'decided', 'created_ms']
};
const DEFAULT_TEAM = [
  ['roaster1', 'Roaster', 'roaster', '07:00', 8], ['barista1', 'Barista 1', 'barista', '07:00', 8],
  ['barista2', 'Barista 2', 'barista', '14:00', 8], ['support1', 'Support 1', 'support', '08:00', 8],
  ['support2', 'Support 2', 'support', '09:00', 8]
];

function setup() { Object.keys(TABS).forEach(sheet_); }
function resetManagerCode() { PropertiesService.getScriptProperties().deleteProperty('MGR'); }
function hash_(code) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'crewday:' + code)); }
function mgrOk_(code) { const h = PropertiesService.getScriptProperties().getProperty('MGR'); return !!h && typeof code === 'string' && hash_(code) === h; }

function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
    if (name === 'Team') sh.getRange(2, 1, DEFAULT_TEAM.length, 5).setValues(DEFAULT_TEAM);
    if (name === 'Entries' || name === 'Logs') sh.getRange('B:B').setNumberFormat('@');
    if (name === 'Checklist' || name === 'Schedule') sh.getRange('A:A').setNumberFormat('@');
    if (name === 'Requests') sh.getRange('F:G').setNumberFormat('@');
    if (name === 'Team') sh.getRange('D:D').setNumberFormat('@');
  }
  return sh;
}
function rows_(name) {
  const sh = sheet_(name), v = sh.getDataRange().getValues(), h = v.shift();
  return v.map((r, i) => { const o = { _row: i + 2 }; h.forEach((k, j) => o[k] = r[j]); return o; });
}
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
const fmtDay_ = ms => Utilities.formatDate(new Date(ms), TZ, 'yyyy-MM-dd');
const fmtTime_ = ms => ms ? Utilities.formatDate(new Date(ms), TZ, 'yyyy-MM-dd HH:mm') : '';
const str_ = (v, n) => String(v == null ? '' : v).slice(0, n || 200);
const uid_ = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const asDay_ = v => v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v);
const asTime_ = v => v instanceof Date ? Utilities.formatDate(v, TZ, 'HH:mm') : String(v);

function kv_() { const s = {}; rows_('Settings').forEach(r => { if (r.key) s[String(r.key)] = r.value; }); return s; }
function setKv_(updates) {
  const sh = sheet_('Settings'), s = kv_();
  Object.keys(updates).forEach(k => { if (updates[k] === null) delete s[k]; else s[k] = updates[k]; });
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).clearContent();
  const rows = Object.keys(s).map(k => [k, s[k]]);
  if (rows.length) sh.getRange(2, 1, rows.length, 2).setValues(rows);
}
function settings_() {
  const s = kv_();
  let config = null; try { config = s.config ? JSON.parse(s.config) : null; } catch (e) {}
  if (config && config.tz) TZ = config.tz;
  const geo = s.lat !== '' && s.lat != null && s.lng !== '' && s.lng != null
    ? { lat: Number(s.lat), lng: Number(s.lng), radius: Number(s.radius) || 150 } : null;
  return { geo, config };
}
function team_() {
  return rows_('Team').filter(r => r.id).map(r => ({ id: String(r.id), name: String(r.name), group: String(r.group), shift: asTime_(r.shift), target: Number(r.target) || 9 }));
}
function entry_(r) {
  return { id: String(r.id), date: asDay_(r.date), member: String(r.member), group: String(r.group), act: String(r.activity),
    in: Number(r.in_ms), out: r.out_ms ? Number(r.out_ms) : null, qty: r.qty === '' ? null : Number(r.qty), note: String(r.note || ''),
    inDist: r.in_dist_m === '' ? null : Number(r.in_dist_m), outDist: r.out_dist_m === '' ? null : Number(r.out_dist_m),
    photoIn: String(r.in_photo || ''), photoOut: String(r.out_photo || ''), lat: r.in_lat, lng: r.in_lng };
}

function doGet(e) {
  try {
    const p = e.parameter || {};
    if (p.op === 'photo') {
      const f = DriveApp.getFileById(p.id);
      if (f.getParents().next().getName() !== PHOTO_FOLDER) throw new Error('Not found');
      return out_({ data: 'data:image/jpeg;base64,' + Utilities.base64Encode(f.getBlob().getBytes()) });
    }
    const settings = settings_();
    const today = fmtDay_(Date.now());
    const to = /^\d{4}-\d{2}-\d{2}$/.test(p.to || '') ? p.to : today;
    const from = /^\d{4}-\d{2}-\d{2}$/.test(p.from || '') ? p.from : today;
    const entries = rows_('Entries').filter(r => r.id).map(entry_).filter(x => (x.date >= from && x.date <= to) || !x.out);
    const checks = rows_('Checklist').filter(r => { const d = asDay_(r.date); return d >= from && d <= to; })
      .map(r => ({ date: asDay_(r.date), list: String(r.list), item: String(r.item), by: String(r.by), at: Number(r.at_ms), note: String(r.note || '') }));
    const logs = rows_('Logs').filter(r => { const d = asDay_(r.date); return r.id && d >= from && d <= to; })
      .map(r => { let data = {}; try { data = JSON.parse(r.data_json || '{}'); } catch (x) {} return { id: String(r.id), date: asDay_(r.date), form: String(r.form), by: String(r.by), at: Number(r.at_ms), data }; });
    const sf = /^\d{4}-\d{2}-\d{2}$/.test(p.sfrom || '') ? p.sfrom : from, st = /^\d{4}-\d{2}-\d{2}$/.test(p.sto || '') ? p.sto : to;
    const schedule = rows_('Schedule').filter(r => { const d = asDay_(r.date); return r.member && d >= sf && d <= st; })
      .map(r => ({ date: asDay_(r.date), member: String(r.member), status: String(r.status) }));
    const cut = Date.now() - 90 * 864e5;
    const requests = rows_('Requests').filter(r => r.id && (String(r.status) === 'pending' || Number(r.created_ms) > cut))
      .map(r => ({ id: String(r.id), member: String(r.member), type: String(r.type), from: asDay_(r.from), to: asDay_(r.to), reason: String(r.reason || ''),
        status: String(r.status), decided: String(r.decided || ''), at: Number(r.created_ms) }));
    const mail = !!PropertiesService.getScriptProperties().getProperty('MGR_EMAIL');
    const yr = today.slice(0, 4), hol = {}, ph = {}, seen = {};
    ((settings.config && settings.config.holidays) || []).forEach(d => hol[d] = 1);
    const P = id => ph[id] = ph[id] || { earned: 0, used: 0 };
    rows_('Entries').forEach(r => { const d = asDay_(r.date), id = String(r.member); if (r.id && hol[d] && d.slice(0, 4) === yr && !seen[id + d]) { seen[id + d] = 1; P(id).earned++; } });
    rows_('Schedule').forEach(r => { const d = asDay_(r.date); if (String(r.status) === 'ph' && d.slice(0, 4) === yr) P(String(r.member)).used++; });
    return out_({ ok: true, now: Date.now(), today, team: team_(), settings: { geo: settings.geo, mail }, config: settings.config, entries, checks, logs, schedule, requests, ph });
  } catch (err) { return out_({ error: String(err.message || err) }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const b = JSON.parse(e.postData.contents || '{}');
    if (b.op === 'clock') return out_(clock_(b));
    settings_();
    if (b.op === 'check') return out_(check_(b));
    if (b.op === 'log') return out_(log_(b));
    if (b.op === 'request') return out_(request_(b));
    if (b.op === 'admin') {
      const props = PropertiesService.getScriptProperties();
      if (b.kind === 'verify' && !props.getProperty('MGR')) {
        if (typeof b.code !== 'string' || b.code.length < 4) return out_({ error: 'Choose a manager code of at least 4 characters' });
        props.setProperty('MGR', hash_(b.code));
        return out_({ ok: true, created: true });
      }
      if (!mgrOk_(b.code)) return out_({ error: 'Wrong manager code' });
      return out_(admin_(b));
    }
    return out_({ error: 'Unknown request' });
  } catch (err) { return out_({ error: String(err.message || err) }); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}

function meters_(a, b, c, d) {
  const R = 6371000, r = Math.PI / 180;
  const x = Math.pow(Math.sin((c - a) * r / 2), 2) + Math.cos(a * r) * Math.cos(c * r) * Math.pow(Math.sin((d - b) * r / 2), 2);
  return 2 * R * Math.asin(Math.sqrt(x));
}
function loc_(b) {
  const lat = Number(b.lat), lng = Number(b.lng), acc = Number(b.acc) || 0;
  if (!isFinite(lat) || !isFinite(lng) || b.lat == null) throw new Error('Location is required. Allow location access and try again.');
  const g = settings_().geo;
  if (!g) return { lat, lng, dist: '' };
  const dist = Math.round(meters_(lat, lng, g.lat, g.lng));
  if (dist - Math.min(acc, 100) > g.radius) throw new Error('You are ' + dist + ' m from the roastery. Clocking is only allowed within ' + g.radius + ' m.');
  return { lat, lng, dist };
}
function folder_() {
  const it = DriveApp.getFoldersByName(PHOTO_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER);
}
function photo_(dataUrl, name) {
  const m = /^data:image\/jpeg;base64,(.+)$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('A selfie is required.');
  const bytes = Utilities.base64Decode(m[1]);
  if (bytes.length < 2000 || bytes.length > 800000) throw new Error('The selfie could not be read. Please retake it.');
  return folder_().createFile(Utilities.newBlob(bytes, 'image/jpeg', name + '.jpg')).getId();
}

function clock_(b) {
  const team = team_(), m = team.filter(t => t.id === b.member)[0];
  if (!m) throw new Error('Unknown team member');
  const l = loc_(b), now = Date.now(), sh = sheet_('Entries'), H = TABS.Entries;
  const open = rows_('Entries').filter(r => String(r.member) === m.id && r.id && !r.out_ms)[0];
  const qty = b.qty === '' || b.qty == null ? '' : Number(b.qty);
  if (b.action === 'out' && !open) throw new Error('Not clocked in.');
  if (b.action === 'start' && open && String(open.activity) === b.act) return { ok: true, unchanged: true };
  const stamp = Utilities.formatDate(new Date(now), TZ, 'yyyyMMdd-HHmm') + ' ' + m.name;
  if (open) {
    const set = (k, v) => sh.getRange(open._row, H.indexOf(k) + 1).setValue(v);
    if (b.action === 'out') set('out_photo', photo_(b.photo, stamp + ' OUT'));
    set('out_ms', now); set('out', fmtTime_(now));
    set('hours', Math.round((now - Number(open.in_ms)) / 36e3) / 100);
    set('out_lat', l.lat); set('out_lng', l.lng); set('out_dist_m', l.dist);
    if (qty !== '') set('qty', qty);
    if (b.note) set('note', str_(b.note));
  }
  if (b.action === 'start') {
    const id = uid_();
    const photoId = open ? '' : photo_(b.photo, stamp + ' IN');
    const o = { id, date: fmtDay_(now), member: m.id, name: m.name, group: m.group, activity: str_(b.act, 30), in: fmtTime_(now), out: '', hours: '',
      qty: open ? '' : qty, note: open ? '' : str_(b.note), in_lat: l.lat, in_lng: l.lng, in_dist_m: l.dist, in_photo: photoId,
      out_lat: '', out_lng: '', out_dist_m: '', out_photo: '', in_ms: now, out_ms: '', edited: '' };
    sh.appendRow(H.map(k => o[k]));
  }
  return { ok: true, dist: l.dist };
}

function check_(b) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !/^[a-z0-9_-]{1,30}$/i.test(b.list || '') || !/^(\d{1,3}|signoff|note)$/.test(String(b.item))) throw new Error('Bad request');
  if (String(b.item) === 'signoff' && !mgrOk_(b.code)) throw new Error('Only the manager can sign off');
  const sh = sheet_('Checklist');
  const hit = rows_('Checklist').filter(r => asDay_(r.date) === b.date && String(r.list) === b.list && String(r.item) === String(b.item))[0];
  if (hit) sh.deleteRow(hit._row);
  if (b.checked || (String(b.item) === 'note' && b.note)) sh.appendRow([b.date, b.list, String(b.item), str_(b.task, 200), str_(b.by, 60), Date.now(), fmtTime_(Date.now()), str_(b.note, 500)]);
  return { ok: true };
}

function log_(b) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !/^[a-z0-9_-]{1,30}$/i.test(b.form || '')) throw new Error('Bad request');
  const sh = sheet_('Logs');
  if (b.del) {
    if (!mgrOk_(b.code)) throw new Error('Only the manager can delete');
    const hit = rows_('Logs').filter(r => String(r.id) === String(b.id))[0];
    if (hit) sh.deleteRow(hit._row);
    return { ok: true };
  }
  const data = {}; Object.keys(b.data || {}).slice(0, 30).forEach(k => data[str_(k, 30)] = typeof b.data[k] === 'number' ? b.data[k] : str_(b.data[k], 300));
  const now = Date.now(), id = uid_();
  sh.appendRow([id, b.date, b.form, str_(b.formName, 80), str_(b.by, 60), fmtTime_(now), str_(b.summary, 1500), str_(b.flags, 500), JSON.stringify(data), now]);
  return { ok: true, id };
}

function admin_(b) {
  if (b.kind === 'verify') return { ok: true };
  if (b.kind === 'team') {
    const sh = sheet_('Team'), list = (b.team || []).slice(0, 40).map(t => [str_(t.id, 24).replace(/[^a-z0-9]/g, '') || uid_(), str_(t.name, 40) || 'Member',
      /^[a-z0-9_-]{1,20}$/.test(t.group || '') ? t.group : 'team', /^\d{2}:\d{2}$/.test(t.shift) ? t.shift : '08:00', Math.min(16, Math.max(1, Number(t.target) || 9))]);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 5).clearContent();
    if (list.length) sh.getRange(2, 1, list.length, 5).setValues(list);
    return { ok: true };
  }
  if (b.kind === 'geo') {
    if (!b.geo) { setKv_({ lat: null, lng: null, radius: null }); return { ok: true }; }
    const lat = Number(b.geo.lat), lng = Number(b.geo.lng), radius = Math.min(5000, Math.max(30, Number(b.geo.radius) || 150));
    if (!isFinite(lat) || !isFinite(lng)) throw new Error('Bad location');
    setKv_({ lat, lng, radius });
    return { ok: true };
  }
  if (b.kind === 'config') {
    // Merge into the stored settings so a phone with an older copy never wipes keys it does not know about.
    let cur = {}; try { cur = JSON.parse(kv_().config || '{}') || {}; } catch (e) {}
    const txt = JSON.stringify(Object.assign(cur, b.config || {}));
    if (txt.length > 45000) throw new Error('Settings are too large');
    setKv_({ config: txt });
    return { ok: true };
  }
  if (b.kind === 'sched') {
    const team = team_(), sh = sheet_('Schedule'), rows = rows_('Schedule'), now = Date.now();
    (b.changes || []).slice(0, 500).forEach(c => {
      const m = team.filter(t => t.id === c.member)[0];
      if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(c.date || '')) return;
      setSched_(sh, rows, c.date, m, c.status, 'manager', now);
    });
    return { ok: true };
  }
  if (b.kind === 'req-decide') {
    const sh = sheet_('Requests'), H = TABS.Requests, hit = rows_('Requests').filter(r => String(r.id) === String(b.id))[0];
    if (!hit) throw new Error('Request not found');
    const ok = b.decision === 'approved';
    sh.getRange(hit._row, H.indexOf('status') + 1).setValue(ok ? 'approved' : 'rejected');
    sh.getRange(hit._row, H.indexOf('decided') + 1).setValue(fmtTime_(Date.now()));
    if (ok) {
      const m = team_().filter(t => t.id === String(hit.member))[0];
      if (m) { const ss = sheet_('Schedule'), rows = rows_('Schedule'); days_(asDay_(hit.from), asDay_(hit.to)).forEach(d => setSched_(ss, rows, d, m, String(hit.type), 'request', Date.now())); }
    }
    return { ok: true };
  }
  if (b.kind === 'mail') {
    const props = PropertiesService.getScriptProperties(), em = String(b.email || '').trim();
    if (!em) { props.deleteProperty('MGR_EMAIL'); return { ok: true }; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) || em.length > 120) throw new Error('That email address does not look right');
    props.setProperty('MGR_EMAIL', em);
    return { ok: true };
  }
  if (b.kind === 'entry-put' || b.kind === 'entry-del') {
    const sh = sheet_('Entries'), H = TABS.Entries, e = b.entry || {};
    const hit = rows_('Entries').filter(r => String(r.id) === String(b.id))[0];
    if (b.kind === 'entry-del') { if (hit) sh.deleteRow(hit._row); return { ok: true }; }
    const m = team_().filter(t => t.id === e.member)[0];
    if (!m) throw new Error('Unknown team member');
    const inMs = Number(e.in), outMs = e.out ? Number(e.out) : '';
    const base = hit ? H.reduce((o, k) => (o[k] = hit[k], o), {}) : {};
    const o = Object.assign(base, { id: hit ? String(hit.id) : uid_(), date: fmtDay_(inMs), member: m.id, name: m.name, group: m.group, activity: str_(e.act, 30),
      in: fmtTime_(inMs), out: fmtTime_(outMs), hours: outMs ? Math.round((outMs - inMs) / 36e3) / 100 : '', qty: e.qty === '' || e.qty == null ? '' : Number(e.qty),
      note: str_(e.note), in_ms: inMs, out_ms: outMs, edited: fmtTime_(Date.now()) });
    const row = H.map(k => o[k] == null ? '' : o[k]);
    if (hit) sh.getRange(hit._row, 1, 1, H.length).setValues([row]); else sh.appendRow(row);
    return { ok: true };
  }
  throw new Error('Unknown request');
}

function days_(a, b) {
  const out = [], d = new Date(a + 'T12:00:00Z'), end = new Date((b || a) + 'T12:00:00Z');
  while (d <= end && out.length < 31) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  return out;
}
function setSched_(sh, rows, date, m, status, by, now) {
  const hit = rows.filter(r => asDay_(r.date) === date && String(r.member) === m.id)[0];
  const st = ['off', 'ph', 'work'].indexOf(status) >= 0 ? status : '';
  if (hit) {
    if (st) sh.getRange(hit._row, 1, 1, 7).setValues([[date, m.id, m.name, st, '', by, fmtTime_(now)]]);
    else sh.getRange(hit._row, 4).setValue('');
  } else if (st) {
    sh.appendRow([date, m.id, m.name, st, '', by, fmtTime_(now)]);
    rows.push({ _row: sh.getLastRow(), date, member: m.id });
  }
}

function ownerEmail_() { try { return SpreadsheetApp.getActiveSpreadsheet().getOwner().getEmail(); } catch (e) { return ''; } }
function testEmail() {
  const to = PropertiesService.getScriptProperties().getProperty('MGR_EMAIL') || ownerEmail_();
  MailApp.sendEmail({ to: to, subject: 'Crewday: test email', body: 'This is a test. Day-off and PH requests from Crewday will arrive like this.' });
  Logger.log('Test email sent. Quota left today: ' + MailApp.getRemainingDailyQuota());
}

function request_(b) {
  const m = team_().filter(t => t.id === b.member)[0];
  if (!m) throw new Error('Unknown team member');
  const type = b.type === 'ph' ? 'ph' : 'off';
  const from = String(b.from || ''), to = String(b.to || b.from || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) throw new Error('Pick a valid date');
  if (days_(from, to).length > 14) throw new Error('A request can cover at most 14 days');
  const now = Date.now(), dayAgo = now - 864e5, rows = rows_('Requests').filter(r => Number(r.created_ms) > dayAgo);
  if (rows.length >= 30 || rows.filter(r => String(r.member) === m.id).length >= 3) throw new Error('Too many requests today. Please ask your manager directly.');
  const id = uid_(), reason = str_(b.reason, 300);
  sheet_('Requests').appendRow([id, fmtTime_(now), m.id, m.name, type, from, to, reason, 'pending', '', now]);
  const label = type === 'ph' ? 'PH (public holiday) off' : 'Day off';
  const when = from === to ? from : from + ' to ' + to;
  const link = /^https:\/\/[\w.-]+\/[\w\/.%?=&-]*$/.test(String(b.app || '')) && String(b.app).length < 400 ? String(b.app) + '#schedule' : '';
  let mailed = false;
  try {
    const to_ = PropertiesService.getScriptProperties().getProperty('MGR_EMAIL') || ownerEmail_();
    if (to_) {
      MailApp.sendEmail({ to: to_, subject: 'Crewday request: ' + m.name + ' · ' + label + ' · ' + when,
        body: m.name + ' requested ' + label + ' on ' + when + '.\n' + (reason ? 'Reason: ' + reason + '\n' : '') +
          '\nApprove or reject it in Crewday > Schedule' + (link ? ': ' + link : '.') + '\n' });
      mailed = true;
    }
  } catch (e) {}
  return { ok: true, id, mailed };
}
