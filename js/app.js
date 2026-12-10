/* NachtPflege – Sicher durch die Nacht
 * Schulprototyp: Kontrolle von Inkontinenzeinlagen im Nachtdienst.
 * Reines HTML/CSS/JavaScript, Daten werden lokal im Browser (localStorage) gespeichert.
 */
(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Konstanten & Hilfsfunktionen
  // ---------------------------------------------------------------------------
  const STORE_KEY = 'nachtpflege.data.v1';
  const SESSION_KEY = 'nachtpflege.session.v1';
  const NAME_KEY = 'nachtpflege.lastNurse';
  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DEMO_PIN = '1234';
  const FIXED_TOLERANCE = 30 * MIN; // Kontrolle bis 30 Min. vor einer festen Zeit gilt als erledigt
  const FIRST_CHECK_AFTER = 30 * MIN; // Neue Bewohner ohne Kontrolle: Erstkontrolle 30 Min. nach Dienstbeginn

  const STATUS = {
    trocken: { label: 'Trocken', icon: 'sun', cls: 'dry' },
    nass: { label: 'Nass', icon: 'drop', cls: 'wet' },
    verschmutzt: { label: 'Verschmutzt', icon: 'alert', cls: 'soiled' },
  };
  const SKIN = {
    roetung: 'Rötung',
    reizung: 'Reizung',
    mazeration: 'Aufgeweichte Haut',
    offen: 'Offene Stelle',
    blase: 'Blasenbildung',
    sonstiges: 'Sonstiges',
  };
  const INTERVALS = [60, 90, 120, 150, 180, 240, 300, 360];

  const ICONS = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.3c2.1.6 3.5 2.6 3.5 5.7"/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="m8.5 13 2.5 2.5 4.5-5"/>',
    handover: '<path d="M4 8h14"/><path d="m14 4 4 4-4 4"/><path d="M20 16H6"/><path d="m10 12-4 4 4 4"/>',
    bell: '<path d="M6 10a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 16 6 10"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
    unlock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 7.7-1.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.5v.5"/>',
    alert: '<path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.5"/><path d="M12 17.2v.3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    drop: '<path d="M12 3.5s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10.5 12 3.5 12 3.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    skin: '<path d="M12 20.5s-7.5-4.6-7.5-10.4A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.5c0 5.8-7.5 10.4-7.5 10.4z"/>',
    door: '<path d="M6 21V3.5h10V21"/><path d="M3.5 21h17"/><path d="M13 12.5v.5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    trash: '<path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="M6 7l1 13h10l1-13"/>',
    print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="1.5"/><path d="M7 14h10v6.5H7z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    swap: '<path d="M7 4v16"/><path d="m3.5 7.5 3.5-3.5 3.5 3.5"/><path d="M17 20V4"/><path d="m20.5 16.5-3.5 3.5-3.5-3.5"/>',
    note: '<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4"/><path d="M8.5 9h7M8.5 12.5h5"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M4.5 20h15"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;

  const pad = (n) => String(n).padStart(2, '0');
  const fmtTime = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const fmtDate = (ms) => new Date(ms).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fmtShortDate = (ms) => new Date(ms).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
  const fmtDateTime = (ms) => `${fmtShortDate(ms)}, ${fmtTime(ms)} Uhr`;
  const fmtDuration = (ms) => {
    const total = Math.max(0, Math.round(Math.abs(ms) / MIN));
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (h === 0) return `${m} Min.`;
    if (m === 0) return `${h} Std.`;
    return `${h} Std. ${m} Min.`;
  };
  const fmtInterval = (min) => {
    if (min % 60 === 0) return min === 60 ? 'jede Stunde' : `alle ${min / 60} Std.`;
    return `alle ${String(min / 60).replace('.', ',')} Std.`;
  };

  // ---------------------------------------------------------------------------
  // Speicher
  // ---------------------------------------------------------------------------
  let state = null;
  let storageOk = true;
  const memoryStore = {};

  const storage = {
    get(k) { try { return localStorage.getItem(k); } catch { storageOk = false; return memoryStore[k] ?? null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { storageOk = false; memoryStore[k] = v; } },
    remove(k) { try { localStorage.removeItem(k); } catch { delete memoryStore[k]; } },
  };
  const session = {
    get() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return memoryStore[SESSION_KEY] || null; } },
    set(v) { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(v)); } catch { memoryStore[SESSION_KEY] = v; } },
    clear() { try { sessionStorage.removeItem(SESSION_KEY); } catch { delete memoryStore[SESSION_KEY]; } },
  };

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      storageOk = false;
      memoryStore[STORE_KEY] = JSON.stringify(state);
      toast('Achtung: Daten konnten nicht dauerhaft gespeichert werden (Browser-Speicher nicht verfügbar).', 'error');
      return false;
    }
  }

  function load() {
    const raw = storage.get(STORE_KEY);
    if (!raw) return false;
    try {
      state = normalize(JSON.parse(raw));
      return true;
    } catch (e) {
      console.error('Daten beschädigt', e);
      return false;
    }
  }

  function normalize(s) {
    s.settings = Object.assign(defaultSettings(), s.settings || {});
    s.residents = Array.isArray(s.residents) ? s.residents : [];
    s.checks = Array.isArray(s.checks) ? s.checks : [];
    s.shiftArchive = Array.isArray(s.shiftArchive) ? s.shiftArchive : [];
    return s;
  }

  function defaultSettings() {
    return {
      pinHash: null,
      leadMin: 15,
      defaultInterval: 120,
      sound: true,
      vibrate: true,
      notify: false,
      theme: 'light',
      lockMin: 15,
    };
  }

  // PIN-Hash (SHA-256 über WebCrypto, Fallback FNV-1a für unsichere Kontexte)
  async function hashPin(pin, algo) {
    const input = 'nachtpflege|' + pin;
    const useSha = (algo ? algo === 'sha256' : true) && window.crypto && crypto.subtle;
    if (useSha) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return 'sha256:' + Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) { h ^= input.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return 'fnv:' + h.toString(16);
  }
  async function verifyPin(pin) {
    const stored = state.settings.pinHash || '';
    const algo = stored.split(':')[0];
    if (algo === 'sha256' && !(window.crypto && crypto.subtle)) return pin === DEMO_PIN; // Notfall-Fallback
    return (await hashPin(pin, algo)) === stored;
  }

  // ---------------------------------------------------------------------------
  // Beispieldaten (ausschließlich erfunden)
  // ---------------------------------------------------------------------------
  async function createSampleData() {
    const now = Date.now();
    const shiftStart = now - 3 * HOUR - 10 * MIN;
    const R = (name, room, intervalMin, note, mode = 'interval', fixedTimes = []) => ({
      id: uid(), name, room, mode, intervalMin, fixedTimes, note, active: true, createdAt: now - 40 * 24 * HOUR,
    });
    const residents = [
      R('Frau Sonnenberg', '101', 120, 'Hautschutzcreme nach jedem Wechsel auftragen.'),
      R('Herr Lindenthal', '102', 180, 'Schläft tief – sanft ansprechen.'),
      R('Frau Morgenroth', '103', 180, 'Feste Kontrollzeiten laut Pflegeplanung.', 'fixed', fixedSampleTimes(shiftStart)),
      R('Herr Wiesental', '104', 120, 'Erhöhtes Dekubitusrisiko – Lagerung beachten.'),
      R('Frau Birkenhain', '105', 240, ''),
      R('Herr Talheim', '201', 150, 'Nachts unruhig, Einlagengröße L.'),
      R('Frau Rosenau', '202', 90, 'Stark inkontinent – engmaschig kontrollieren.'),
      R('Herr Eichholz', '203', 240, 'Meldet sich teilweise selbst per Klingel.'),
    ];
    const [son, lin, mor, wie, bir, tal, ros, eic] = residents;
    const C = (r, minAgo, status, changed, skin = null, skinNote = '', note = '', by = 'Spätdienst') => ({
      id: uid(), residentId: r.id, time: now - minAgo * MIN, status, changed, skin, skinNote, note, by, cancelled: false,
    });
    const checks = [
      // Vorheriger Dienst
      C(son, 260, 'nass', true, [], '', '', 'Spätdienst'),
      C(lin, 300, 'trocken', false, null, '', '', 'Spätdienst'),
      C(wie, 240, 'nass', true, [], '', '', 'Spätdienst'),
      C(bir, 250, 'trocken', false, null, '', '', 'Spätdienst'),
      C(tal, 330, 'nass', true, null, '', '', 'Spätdienst'),
      C(eic, 300, 'trocken', false, null, '', '', 'Spätdienst'),
      // Aktueller Dienst
      C(son, 140, 'nass', true, ['roetung'], 'Leichte Rötung am Gesäß, Hautschutzcreme aufgetragen.', '', 'Demo'),
      C(lin, 170, 'trocken', false, null, '', '', 'Demo'),
      C(mor, 100, 'verschmutzt', true, [], '', 'Bettwäsche gewechselt.', 'Demo'),
      C(wie, 165, 'trocken', false, null, '', '', 'Demo'),
      C(wie, 45, 'nass', true, [], '', 'Lagerung rechts.', 'Demo'),
      C(bir, 190, 'trocken', false, [], '', '', 'Demo'),
      C(tal, 175, 'nass', true, null, '', '', 'Demo'),
      C(ros, 170, 'verschmutzt', true, ['reizung', 'roetung'], 'Gereizte Haut in der Leiste beidseits.', 'Arzt-Info für Frühdienst.', 'Demo'),
      C(ros, 80, 'nass', true, ['reizung'], 'Reizung unverändert, Creme aufgetragen.', '', 'Demo'),
      C(eic, 200, 'trocken', false, null, '', '', 'Demo'),
    ];
    return {
      version: 1,
      settings: Object.assign(defaultSettings(), { pinHash: await hashPin(DEMO_PIN) }),
      residents,
      checks,
      shift: { id: uid(), startedAt: shiftStart, nurse: 'Demo', handoverNote: '' },
      shiftArchive: [],
      createdAt: now,
    };
  }

  // Feste Zeiten für das Beispiel so wählen, dass sie im aktuellen Dienst liegen
  function fixedSampleTimes(shiftStart) {
    const times = [];
    for (let i = 1; i <= 3; i++) {
      const d = new Date(shiftStart + i * 3 * HOUR - 50 * MIN);
      times.push(`${pad(d.getHours())}:00`);
    }
    return Array.from(new Set(times));
  }

  // ---------------------------------------------------------------------------
  // Fachlogik: Fälligkeiten
  // ---------------------------------------------------------------------------
  const activeChecks = () => state.checks.filter((c) => !c.cancelled);
  const checksOf = (rid) => activeChecks().filter((c) => c.residentId === rid).sort((a, b) => b.time - a.time);
  const lastCheckOf = (rid) => checksOf(rid)[0] || null;
  const shiftChecks = () => activeChecks().filter((c) => c.time >= state.shift.startedAt);
  const activeResidents = () => state.residents.filter((r) => r.active);
  const residentById = (id) => state.residents.find((r) => r.id === id);

  function slotsForShift(times, shiftStart) {
    const slots = [];
    for (const t of times || []) {
      const [h, m] = t.split(':').map(Number);
      const d = new Date(shiftStart);
      d.setHours(h, m, 0, 0);
      let ms = d.getTime();
      if (ms < shiftStart) ms += 24 * HOUR;
      if (ms < shiftStart + 16 * HOUR) slots.push(ms);
    }
    return slots.sort((a, b) => a - b);
  }

  function nextDue(r) {
    const last = lastCheckOf(r.id);
    const start = state.shift.startedAt;
    if (r.mode === 'fixed') {
      const slots = slotsForShift(r.fixedTimes, start);
      const ref = last ? Math.max(last.time + FIXED_TOLERANCE, start - 1) : start - 1;
      return slots.find((s) => s > ref) ?? null;
    }
    if (last) return last.time + r.intervalMin * MIN;
    return Math.max(start, r.createdAt) + FIRST_CHECK_AFTER;
  }

  function dueInfo(r, now = Date.now()) {
    const due = nextDue(r);
    if (due == null) return { state: 'none', due: null, diff: null };
    const diff = due - now;
    if (diff < 0) return { state: 'overdue', due, diff };
    if (diff <= state.settings.leadMin * MIN) return { state: 'due', due, diff };
    return { state: 'ok', due, diff };
  }

  function skinAlert(r) {
    // Hinweis, solange die zuletzt dokumentierte Hautbeurteilung Auffälligkeiten enthält
    const assessed = checksOf(r.id).find((c) => Array.isArray(c.skin));
    if (assessed && assessed.skin.length) return assessed;
    return null;
  }

  const URGENCY = { overdue: 0, due: 1, ok: 2, none: 3 };
  function sortedByUrgency(list = activeResidents()) {
    const now = Date.now();
    return list
      .map((r) => ({ r, info: dueInfo(r, now) }))
      .sort((a, b) => (URGENCY[a.info.state] - URGENCY[b.info.state]) || ((a.info.due ?? Infinity) - (b.info.due ?? Infinity)) || a.r.room.localeCompare(b.r.room, 'de', { numeric: true }));
  }

  function stats() {
    const now = Date.now();
    let overdue = 0, due = 0;
    for (const r of activeResidents()) {
      const s = dueInfo(r, now).state;
      if (s === 'overdue') overdue++;
      else if (s === 'due') due++;
    }
    const sc = shiftChecks();
    return {
      overdue, due, open: overdue + due, done: sc.length,
      changes: sc.filter((c) => c.changed).length,
      dry: sc.filter((c) => c.status === 'trocken').length,
      wet: sc.filter((c) => c.status === 'nass').length,
      soiled: sc.filter((c) => c.status === 'verschmutzt').length,
      skin: activeResidents().filter((r) => skinAlert(r)).length,
    };
  }

  const STATE_LABEL = { overdue: 'Überfällig', due: 'Jetzt fällig', ok: 'Geplant', none: 'Keine weitere Kontrolle geplant' };
  function dueText(info) {
    if (info.state === 'overdue') return `seit ${fmtDuration(info.diff)} überfällig`;
    if (info.state === 'due') return info.diff < MIN ? 'jetzt fällig' : `fällig in ${fmtDuration(info.diff)} (${fmtTime(info.due)} Uhr)`;
    if (info.state === 'ok') return `nächste Kontrolle ${fmtTime(info.due)} Uhr`;
    return 'keine weitere Kontrolle in diesem Dienst';
  }
  const scheduleText = (r) => (r.mode === 'fixed' ? `Feste Zeiten: ${(r.fixedTimes || []).join(', ')} Uhr` : `Intervall: ${fmtInterval(r.intervalMin)}`);

  // ---------------------------------------------------------------------------
  // Toasts, Dialoge, Signale
  // ---------------------------------------------------------------------------
  function toast(message, type = 'success', opts = {}) {
    const box = $('#toasts');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.setAttribute('role', type === 'error' || type === 'alarm' ? 'alert' : 'status');
    const ic = { success: 'check', error: 'alert', alarm: 'bell', info: 'info', warn: 'clock' }[type] || 'info';
    el.innerHTML = `${icon(ic)}<div class="toast-msg">${message}</div>`;
    if (opts.action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-action';
      b.textContent = opts.action.label;
      b.addEventListener('click', () => { opts.action.run(); remove(); });
      el.appendChild(b);
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast-close';
    close.setAttribute('aria-label', 'Meldung schließen');
    close.innerHTML = icon('x');
    close.addEventListener('click', () => remove());
    el.appendChild(close);
    box.appendChild(el);
    while (box.children.length > (window.innerWidth < 600 ? 2 : 3)) box.firstElementChild.remove();
    const t = setTimeout(remove, opts.duration || (type === 'alarm' ? 12000 : 5000));
    function remove() { clearTimeout(t); el.classList.add('out'); setTimeout(() => el.remove(), 250); }
    return el;
  }

  function confirmDialog({ title, text, ok = 'Bestätigen', cancel = 'Abbrechen', danger = false }) {
    return new Promise((resolve) => {
      const modal = $('#modal');
      modal.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h2 id="modal-title">${esc(title)}</h2>
          <p>${text}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-m="cancel">${esc(cancel)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-m="ok">${esc(ok)}</button>
          </div>
        </div>`;
      modal.hidden = false;
      const prev = document.activeElement;
      const done = (v) => { modal.hidden = true; modal.innerHTML = ''; document.removeEventListener('keydown', onKey); prev && prev.focus && prev.focus(); resolve(v); };
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', onKey);
      modal.querySelector('[data-m="ok"]').addEventListener('click', () => done(true));
      modal.querySelector('[data-m="cancel"]').addEventListener('click', () => done(false));
      modal.addEventListener('click', (e) => { if (e.target === modal) done(false); }, { once: true });
      modal.querySelector('[data-m="ok"]').focus();
    });
  }

  let audioCtx = null;
  function ensureAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch { /* kein Audio */ }
  }
  function beep(kind = 'alarm') {
    if (!state.settings.sound || !audioCtx) return;
    try {
      const tones = kind === 'alarm' ? [880, 660, 880] : [660];
      tones.forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.frequency.value = f;
        o.type = 'sine';
        const t0 = audioCtx.currentTime + i * 0.22;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
        o.connect(g).connect(audioCtx.destination);
        o.start(t0);
        o.stop(t0 + 0.21);
      });
    } catch { /* ignorieren */ }
  }
  function signal(title, body, kind = 'alarm') {
    beep(kind);
    if (state.settings.vibrate && navigator.vibrate) { try { navigator.vibrate(kind === 'alarm' ? [300, 150, 300] : [200]); } catch { /* */ } }
    if (state.settings.notify && 'Notification' in window && Notification.permission === 'granted' && document.hidden) {
      try { new Notification(title, { body, icon: 'icons/icon.svg', tag: 'nachtpflege' }); } catch { /* */ }
    }
  }

  // ---------------------------------------------------------------------------
  // Anmeldung / Sperre
  // ---------------------------------------------------------------------------
  let currentUser = null;
  let lastActivity = Date.now();

  function renderLock(message = '') {
    const lastName = storage.get(NAME_KEY) || '';
    const lock = $('#lock');
    lock.hidden = false;
    $('#shell').hidden = true;
    lock.innerHTML = `
      <div class="lock-card">
        <div class="lock-logo" aria-hidden="true">${icon('moon')}</div>
        <h1 id="lock-title">NachtPflege</h1>
        <p class="lock-claim">Sicher durch die Nacht</p>
        <form id="login-form" class="form" novalidate autocomplete="off">
          <label class="field">
            <span>Ihr Name oder Kürzel</span>
            <input name="nurse" type="text" maxlength="40" value="${esc(lastName)}" placeholder="z. B. Pflegekraft M. K." required autocomplete="off">
          </label>
          <label class="field">
            <span>PIN</span>
            <input name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" placeholder="••••" required autocomplete="off">
          </label>
          <p class="form-error" id="login-error" role="alert">${esc(message)}</p>
          <button type="submit" class="btn btn-accent btn-xl">${icon('unlock')} Anmelden</button>
        </form>
        <p class="lock-hint">${icon('info')} Demo-Zugang: PIN <strong>1234</strong> (in den Einstellungen änderbar)</p>
        <p class="lock-legal">Schulprototyp mit ausschließlich erfundenen Daten. Nicht für die echte Pflegedokumentation einsetzen, solange Datenschutz und Datensicherheit nicht geprüft sind.</p>
      </div>`;
    const form = $('#login-form');
    const focusField = lastName ? form.pin : form.nurse;
    setTimeout(() => focusField.focus(), 50);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      ensureAudio();
      const nurse = form.nurse.value.trim();
      const pin = form.pin.value.trim();
      const err = $('#login-error');
      if (!nurse) { err.textContent = 'Bitte geben Sie Ihren Namen oder Ihr Kürzel ein.'; form.nurse.focus(); return; }
      if (!pin) { err.textContent = 'Bitte geben Sie die PIN ein.'; form.pin.focus(); return; }
      if (!(await verifyPin(pin))) {
        err.textContent = 'Die PIN ist nicht korrekt. Bitte erneut versuchen.';
        form.pin.value = '';
        form.pin.focus();
        $('.lock-card').classList.remove('shake');
        void $('.lock-card').offsetWidth;
        $('.lock-card').classList.add('shake');
        return;
      }
      storage.set(NAME_KEY, nurse);
      login(nurse);
    });
  }

  function login(nurse, restored = false) {
    currentUser = nurse;
    session.set({ nurse, at: Date.now() });
    lastActivity = Date.now();
    // Neuer Dienst, wenn der letzte Dienst länger als 14 Stunden zurückliegt
    if (!state.shift || Date.now() - state.shift.startedAt > 14 * HOUR) {
      if (state.shift) archiveShift();
      state.shift = { id: uid(), startedAt: Date.now(), nurse, handoverNote: '' };
      save();
      toast(`Neuer Dienst gestartet um ${fmtTime(Date.now())} Uhr.`, 'info');
    }
    $('#lock').hidden = true;
    $('#lock').innerHTML = '';
    $('#shell').hidden = false;
    alerted = null; // beim nächsten Tick Grundzustand übernehmen
    if (!location.hash || location.hash === '#' || location.hash === '#/') location.hash = '#/start';
    else render();
    const s = stats();
    if (restored) { if (s.overdue) toast(`<strong>${s.overdue} Kontrolle${s.overdue > 1 ? 'n sind' : ' ist'} überfällig.</strong>`, 'alarm'); }
    else if (s.overdue) toast(`Willkommen, ${esc(nurse)}! <strong>${s.overdue} Kontrolle${s.overdue > 1 ? 'n sind' : ' ist'} überfällig.</strong>`, 'alarm');
    else toast(`Willkommen, ${esc(nurse)}! Angemeldet um ${fmtTime(Date.now())} Uhr.`, 'success');
    tick();
  }

  function lockApp(reason) {
    currentUser = null;
    session.clear();
    renderLock(reason || '');
  }

  // ---------------------------------------------------------------------------
  // Router
  // ---------------------------------------------------------------------------
  let draft = null; // Entwurf für das Dokumentationsformular
  let residentFilter = '';
  let showInactive = false;

  function parseRoute() {
    const parts = (location.hash.replace(/^#\/?/, '') || 'start').split('/').map(decodeURIComponent);
    return { name: parts[0] || 'start', id: parts[1], sub: parts[2] };
  }

  function render() {
    if (!currentUser) return;
    const route = parseRoute();
    const view = $('#view');
    let html;
    let tab = route.name;
    switch (route.name) {
      case 'start': html = viewHome(); break;
      case 'bewohner':
        if (route.id === 'neu') html = viewResidentForm(null);
        else if (route.id && route.sub === 'bearbeiten') html = viewResidentForm(residentById(route.id));
        else if (route.id) html = viewResidentDetail(residentById(route.id));
        else html = viewResidents();
        break;
      case 'doku':
        html = route.id ? viewDocForm(residentById(route.id)) : viewDocList();
        break;
      case 'uebergabe': html = viewHandover(); break;
      case 'einstellungen': html = viewSettings(); tab = ''; break;
      default: location.hash = '#/start'; return;
    }
    view.innerHTML = html;
    hydrateIcons(view);
    $$('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
    $$('.tabbar a').forEach((a) => (a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    updateHeader();
    afterRender(route);
  }

  function navigate(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function hydrateIcons(root = document) {
    $$('[data-icon]', root).forEach((el) => { if (!el.firstChild) el.innerHTML = icon(el.dataset.icon); });
  }

  function updateHeader() {
    const s = stats();
    const badge = $('#alarm-badge');
    badge.hidden = s.overdue === 0;
    badge.textContent = s.overdue;
    $('#alarm-btn').classList.toggle('ringing', s.overdue > 0);
    $('#alarm-btn').setAttribute('aria-label', s.overdue ? `${s.overdue} überfällige Kontrollen` : 'Keine überfälligen Kontrollen');
    document.title = s.overdue ? `(${s.overdue}) NachtPflege` : 'NachtPflege – Sicher durch die Nacht';
  }

  // ---------------------------------------------------------------------------
  // Bausteine
  // ---------------------------------------------------------------------------
  function statusPill(info) {
    const ic = { overdue: 'alert', due: 'bell', ok: 'clock', none: 'check' }[info.state];
    return `<span class="pill pill-${info.state}">${icon(ic)}${STATE_LABEL[info.state]}</span>`;
  }

  function lastCheckText(r) {
    const last = lastCheckOf(r.id);
    if (!last) return 'Noch keine Kontrolle dokumentiert';
    const st = STATUS[last.status];
    return `Zuletzt ${fmtTime(last.time)} Uhr: ${st.label}${last.changed ? ', gewechselt' : ''}`;
  }

  function residentCard({ r, info }, opts = {}) {
    const skin = skinAlert(r);
    return `
      <article class="rcard rcard-${info.state}${r.active ? '' : ' inactive'}">
        <a class="rcard-main" href="#/bewohner/${r.id}" aria-label="${esc(r.name)}, Zimmer ${esc(r.room)}: ${STATE_LABEL[info.state]} – Details öffnen">
          <div class="rcard-room">${icon('door')}<span>${esc(r.room)}</span></div>
          <div class="rcard-body">
            <div class="rcard-title">
              <h3>${esc(r.name)}</h3>
              ${r.active ? statusPill(info) : '<span class="pill pill-none">Inaktiv</span>'}
            </div>
            <p class="rcard-due">${r.active ? esc(dueText(info)) : 'Keine Erinnerungen (inaktiv)'}</p>
            <p class="rcard-meta">${icon('clock')}${esc(scheduleText(r))} · ${esc(lastCheckText(r))}</p>
            ${skin ? `<p class="skin-flag">${icon('skin')}Haut: ${esc(skin.skin.map((k) => SKIN[k]).join(', '))}</p>` : ''}
          </div>
        </a>
        ${r.active && !opts.noActions ? `
        <div class="rcard-actions">
          <button type="button" class="btn btn-quick" data-action="quick-dry" data-id="${r.id}" title="Kontrolle mit einem Klick: Einlage trocken, kein Wechsel">${icon('check')}<span>Trocken</span></button>
          <a class="btn btn-primary" href="#/doku/${r.id}">${icon('clipboard')}<span>Dokumentieren</span></a>
        </div>` : ''}
      </article>`;
  }

  function checkRow(c, { showName = false, allowCancel = true } = {}) {
    const r = residentById(c.residentId);
    const st = STATUS[c.status];
    const skinTxt = Array.isArray(c.skin) ? (c.skin.length ? c.skin.map((k) => SKIN[k]).join(', ') : 'unauffällig') : 'nicht beurteilt';
    return `
      <li class="log-row${c.cancelled ? ' cancelled' : ''}">
        <div class="log-time">${fmtTime(c.time)}<small>${fmtShortDate(c.time)}</small></div>
        <div class="log-body">
          ${showName && r ? `<strong>${esc(r.name)} <span class="muted">(Zi. ${esc(r.room)})</span></strong>` : ''}
          <div class="log-tags">
            <span class="tag tag-${st.cls}">${icon(st.icon)}${st.label}</span>
            <span class="tag ${c.changed ? 'tag-changed' : ''}">${icon('swap')}${c.changed ? 'Gewechselt' : 'Kein Wechsel'}</span>
            <span class="tag ${Array.isArray(c.skin) && c.skin.length ? 'tag-skin' : ''}">${icon('skin')}Haut: ${esc(skinTxt)}</span>
          </div>
          ${c.skinNote ? `<p class="log-note">${icon('skin')}${esc(c.skinNote)}</p>` : ''}
          ${c.note ? `<p class="log-note">${icon('note')}${esc(c.note)}</p>` : ''}
          <p class="log-by">Dokumentiert von ${esc(c.by || '–')}${c.cancelled ? ` · <strong>storniert</strong> von ${esc(c.cancelledBy || '–')} um ${fmtTime(c.cancelledAt)} Uhr` : ''}</p>
        </div>
        ${allowCancel && !c.cancelled ? `<button type="button" class="icon-btn subtle" data-action="cancel-check" data-id="${c.id}" aria-label="Eintrag stornieren" title="Eintrag stornieren">${icon('trash')}</button>` : ''}
      </li>`;
  }

  function pageHead(title, iconName, sub = '', back = '') {
    return `
      <div class="page-head">
        ${back ? `<a class="icon-btn back" href="${back}" aria-label="Zurück">${icon('back')}</a>` : ''}
        <div>
          <h1>${icon(iconName)}${esc(title)}</h1>
          ${sub ? `<p class="page-sub">${sub}</p>` : ''}
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------------------
  // Ansicht: Startseite
  // ---------------------------------------------------------------------------
  function greeting() {
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return 'Guten Morgen';
    if (h >= 11 && h < 17) return 'Guten Tag';
    if (h >= 17 && h < 22) return 'Guten Abend';
    return 'Eine ruhige Nacht';
  }

  function viewHome() {
    const s = stats();
    const list = sortedByUrgency();
    const overdueList = list.filter((x) => x.info.state === 'overdue');
    const skinList = activeResidents().filter((r) => skinAlert(r));
    return `
      <section class="hero">
        <div>
          <p class="hero-greet">${greeting()}, ${esc(currentUser)}!</p>
          <p class="hero-date">${fmtDate(Date.now())}</p>
          <p class="hero-shift">${icon('moon')}Dienst seit ${fmtTime(state.shift.startedAt)} Uhr (${fmtDuration(Date.now() - state.shift.startedAt)})</p>
        </div>
        <div class="hero-clock" aria-label="Aktuelle Uhrzeit"><span id="clock">${fmtTime(Date.now())}</span><small>Uhr</small></div>
      </section>

      ${overdueList.length ? `
      <section class="alarm-banner" role="alert">
        <div class="alarm-icon">${icon('alert')}</div>
        <div>
          <h2>${overdueList.length} Kontrolle${overdueList.length > 1 ? 'n' : ''} überfällig!</h2>
          <ul>${overdueList.map(({ r, info }) => `<li><a href="#/doku/${r.id}"><strong>Zi. ${esc(r.room)} · ${esc(r.name)}</strong> – seit ${fmtDuration(info.diff)}</a></li>`).join('')}</ul>
        </div>
      </section>` : `
      <section class="ok-banner" role="status">${icon('check')}<span>Keine überfälligen Kontrollen – alles im Plan.</span></section>`}

      <section class="stats" aria-label="Kennzahlen des Dienstes">
        <a href="#/doku" class="stat stat-open"><span class="stat-num">${s.open}</span><span class="stat-label">${icon('bell')}Offen</span></a>
        <a href="#/uebergabe" class="stat stat-done"><span class="stat-num">${s.done}</span><span class="stat-label">${icon('check')}Erledigt</span></a>
        <a href="#/doku" class="stat stat-overdue${s.overdue ? ' hot' : ''}"><span class="stat-num">${s.overdue}</span><span class="stat-label">${icon('alert')}Überfällig</span></a>
      </section>

      <a href="#/doku" class="btn btn-accent btn-xl btn-block cta">${icon('clipboard')}Kontrolle dokumentieren</a>

      ${skinList.length ? `
      <section class="skin-box">
        <h2>${icon('skin')}Hinweise zur Haut (${skinList.length})</h2>
        <ul>${skinList.map((r) => { const c = skinAlert(r); return `<li><a href="#/bewohner/${r.id}"><strong>Zi. ${esc(r.room)} · ${esc(r.name)}:</strong> ${esc(c.skin.map((k) => SKIN[k]).join(', '))}${c.skinNote ? ` – ${esc(c.skinNote)}` : ''} <span class="muted">(${fmtTime(c.time)} Uhr)</span></a></li>`; }).join('')}</ul>
      </section>` : ''}

      <section>
        <div class="section-head">
          <h2>${icon('users')}Alle Bewohner (${list.length})</h2>
          <span class="muted small">sortiert nach Dringlichkeit</span>
        </div>
        ${list.length ? `<div class="cards">${list.map((x) => residentCard(x)).join('')}</div>` : emptyResidents()}
      </section>`;
  }

  function emptyResidents() {
    return `<div class="empty">${icon('users')}<p>Noch keine Bewohner angelegt.</p><a class="btn btn-primary" href="#/bewohner/neu">${icon('plus')}Bewohner hinzufügen</a></div>`;
  }

  // ---------------------------------------------------------------------------
  // Ansicht: Bewohnerübersicht
  // ---------------------------------------------------------------------------
  function viewResidents() {
    const all = state.residents.filter((r) => showInactive || r.active);
    const q = residentFilter.trim().toLowerCase();
    const filtered = all.filter((r) => !q || r.name.toLowerCase().includes(q) || r.room.toLowerCase().includes(q));
    const list = filtered
      .map((r) => ({ r, info: dueInfo(r) }))
      .sort((a, b) => a.r.room.localeCompare(b.r.room, 'de', { numeric: true }));
    const inactiveCount = state.residents.filter((r) => !r.active).length;
    return `
      ${pageHead('Bewohner', 'users', `${activeResidents().length} aktive Bewohner · sortiert nach Zimmer`)}
      <a href="#/bewohner/neu" class="btn btn-accent btn-lg btn-block">${icon('plus')}Neuen Bewohner hinzufügen</a>
      <div class="toolbar">
        <label class="search">${icon('search')}<input id="resident-search" type="search" placeholder="Name oder Zimmer suchen" value="${esc(residentFilter)}" aria-label="Bewohner suchen"></label>
        ${inactiveCount ? `<label class="switch-inline"><input type="checkbox" id="show-inactive" ${showInactive ? 'checked' : ''}> Inaktive zeigen (${inactiveCount})</label>` : ''}
      </div>
      <div id="resident-list">
        ${list.length ? `<div class="cards">${list.map((x) => residentCard(x)).join('')}</div>` : (state.residents.length ? `<div class="empty">${icon('search')}<p>Keine Bewohner gefunden.</p></div>` : emptyResidents())}
      </div>`;
  }

  // ---------------------------------------------------------------------------
  // Ansicht: Bewohnerdetails
  // ---------------------------------------------------------------------------
  function viewResidentDetail(r) {
    if (!r) return notFound();
    const info = dueInfo(r);
    const checks = state.checks.filter((c) => c.residentId === r.id).sort((a, b) => b.time - a.time);
    const skin = skinAlert(r);
    const slots = r.mode === 'fixed' ? slotsForShift(r.fixedTimes, state.shift.startedAt) : plannedIntervalSlots(r);
    return `
      ${pageHead(r.name, 'users', `Zimmer ${esc(r.room)} · ${esc(scheduleText(r))}`, '#/bewohner')}
      <section class="detail-status rcard-${r.active ? info.state : 'none'}">
        ${r.active ? statusPill(info) : '<span class="pill pill-none">Inaktiv – keine Erinnerungen</span>'}
        <p class="detail-due">${r.active ? esc(dueText(info)) : ''}</p>
        <p class="muted">${esc(lastCheckText(r))}</p>
      </section>
      ${skin ? `<section class="skin-box">${icon('skin')}<div><strong>Hautauffälligkeit dokumentiert (${fmtDateTime(skin.time)}):</strong> ${esc(skin.skin.map((k) => SKIN[k]).join(', '))}${skin.skinNote ? `<br>${esc(skin.skinNote)}` : ''}<br><span class="small muted">Der Hinweis verschwindet, sobald bei einer späteren Kontrolle „Haut unauffällig“ dokumentiert wird.</span></div></section>` : ''}
      ${r.note ? `<section class="note-box">${icon('note')}<div><strong>Pflegehinweis:</strong> ${esc(r.note)}</div></section>` : ''}
      <div class="btn-row">
        ${r.active ? `<a class="btn btn-accent btn-lg" href="#/doku/${r.id}">${icon('clipboard')}Kontrolle dokumentieren</a>
        <button type="button" class="btn btn-quick btn-lg" data-action="quick-dry" data-id="${r.id}">${icon('check')}Trocken (1 Klick)</button>` : ''}
        <a class="btn btn-ghost btn-lg" href="#/bewohner/${r.id}/bearbeiten">${icon('edit')}Bearbeiten</a>
      </div>
      ${r.active && slots.length ? `
      <section class="card">
        <h2>${icon('clock')}Geplante Kontrollen in diesem Dienst</h2>
        <div class="slots">${slots.map((s) => `<span class="slot ${s < Date.now() ? 'past' : ''}">${fmtTime(s)}</span>`).join('')}</div>
        ${r.mode === 'interval' ? '<p class="small muted">Die Zeiten werden nach jeder dokumentierten Kontrolle neu berechnet.</p>' : ''}
      </section>` : ''}
      <section class="card">
        <h2>${icon('clipboard')}Verlauf (${checks.length})</h2>
        ${checks.length ? `<ul class="log">${checks.map((c) => checkRow(c)).join('')}</ul>` : '<p class="muted">Noch keine Kontrollen dokumentiert.</p>'}
      </section>`;
  }

  function plannedIntervalSlots(r) {
    const end = state.shift.startedAt + 10 * HOUR;
    const first = nextDue(r);
    const out = [];
    for (let t = first; t != null && t <= end && out.length < 12; t += r.intervalMin * MIN) out.push(t);
    return out;
  }

  function notFound() {
    return `<div class="empty">${icon('alert')}<p>Dieser Eintrag wurde nicht gefunden.</p><a class="btn btn-primary" href="#/bewohner">Zur Bewohnerübersicht</a></div>`;
  }

  // ---------------------------------------------------------------------------
  // Ansicht: Bewohner anlegen / bearbeiten
  // ---------------------------------------------------------------------------
  function viewResidentForm(r) {
    if (r === undefined) return notFound();
    const isNew = !r;
    const d = r || { name: '', room: '', mode: 'interval', intervalMin: state.settings.defaultInterval, fixedTimes: [], note: '', active: true };
    const intervalOptions = Array.from(new Set([...INTERVALS, d.intervalMin])).sort((a, b) => a - b);
    return `
      ${pageHead(isNew ? 'Neuer Bewohner' : 'Bewohner bearbeiten', isNew ? 'plus' : 'edit', 'Bitte nur erfundene Namen oder neutrale Kennzeichnungen verwenden.', isNew ? '#/bewohner' : `#/bewohner/${r.id}`)}
      <form id="resident-form" class="form card" novalidate data-id="${isNew ? '' : r.id}">
        <label class="field">
          <span>Name oder Kennzeichnung *</span>
          <input name="name" type="text" maxlength="60" required value="${esc(d.name)}" placeholder="z. B. Frau Beispiel oder Bewohner B-07">
          <small class="field-error" data-err="name"></small>
        </label>
        <label class="field">
          <span>Zimmernummer *</span>
          <input name="room" type="text" maxlength="10" required value="${esc(d.room)}" placeholder="z. B. 104" inputmode="text">
          <small class="field-error" data-err="room"></small>
        </label>
        <fieldset class="field">
          <legend>Kontrollzeiten</legend>
          <div class="seg seg-2">
            <label><input type="radio" name="mode" value="interval" ${d.mode !== 'fixed' ? 'checked' : ''}><span>${icon('clock')}Regelmäßiges Intervall</span></label>
            <label><input type="radio" name="mode" value="fixed" ${d.mode === 'fixed' ? 'checked' : ''}><span>${icon('bell')}Feste Uhrzeiten</span></label>
          </div>
        </fieldset>
        <label class="field" data-show="interval" ${d.mode === 'fixed' ? 'hidden' : ''}>
          <span>Erinnerungsintervall</span>
          <select name="intervalMin">${intervalOptions.map((m) => `<option value="${m}" ${m === d.intervalMin ? 'selected' : ''}>${fmtInterval(m)}</option>`).join('')}</select>
          <small class="hint">Nach jeder Kontrolle wird die nächste Erinnerung automatisch berechnet.</small>
        </label>
        <div class="field" data-show="fixed" ${d.mode === 'fixed' ? '' : 'hidden'}>
          <span>Feste Kontrollzeiten</span>
          <div class="times" id="times">${(d.fixedTimes.length ? d.fixedTimes : ['22:00', '02:00', '05:00']).map(timeInput).join('')}</div>
          <button type="button" class="btn btn-ghost" data-action="add-time">${icon('plus')}Uhrzeit hinzufügen</button>
          <small class="field-error" data-err="times"></small>
        </div>
        <label class="field">
          <span>Pflegehinweis (optional)</span>
          <textarea name="note" rows="3" maxlength="300" placeholder="z. B. Hautschutzcreme, Einlagengröße, Besonderheiten">${esc(d.note)}</textarea>
        </label>
        <label class="switch">
          <input type="checkbox" name="active" ${d.active ? 'checked' : ''}>
          <span class="switch-ui" aria-hidden="true"></span>
          <span>Aktiv (Erinnerungen und Übersicht)</span>
        </label>
        <div class="btn-row">
          <button type="submit" class="btn btn-accent btn-lg">${icon('check')}${isNew ? 'Bewohner anlegen' : 'Änderungen speichern'}</button>
          <a class="btn btn-ghost btn-lg" href="${isNew ? '#/bewohner' : `#/bewohner/${r.id}`}">Abbrechen</a>
        </div>
        ${isNew ? '' : `<button type="button" class="btn btn-danger-ghost" data-action="delete-resident" data-id="${r.id}">${icon('trash')}Bewohner löschen</button>`}
      </form>`;
  }

  function timeInput(v = '') {
    return `<div class="time-row"><input type="time" name="fixedTime" value="${esc(v)}" aria-label="Kontrollzeit"><button type="button" class="icon-btn subtle" data-action="remove-time" aria-label="Uhrzeit entfernen">${icon('x')}</button></div>`;
  }

  async function submitResidentForm(form) {
    const id = form.dataset.id;
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim();
    const room = String(fd.get('room') || '').trim();
    const mode = fd.get('mode') === 'fixed' ? 'fixed' : 'interval';
    const intervalMin = Number(fd.get('intervalMin')) || state.settings.defaultInterval;
    const fixedTimes = Array.from(new Set(fd.getAll('fixedTime').map(String).filter((t) => /^\d{2}:\d{2}$/.test(t)))).sort(sortTimesForNight);
    const note = String(fd.get('note') || '').trim();
    const active = fd.get('active') === 'on';
    $$('.field-error', form).forEach((e) => (e.textContent = ''));
    let ok = true;
    const setErr = (k, msg) => { ok = false; $(`[data-err="${k}"]`, form).textContent = msg; };
    if (!name) setErr('name', 'Bitte einen Namen oder eine Kennzeichnung eingeben.');
    if (!room) setErr('room', 'Bitte eine Zimmernummer eingeben.');
    if (mode === 'fixed' && !fixedTimes.length) setErr('times', 'Bitte mindestens eine Uhrzeit angeben.');
    if (!ok) { toast('Bitte die markierten Felder prüfen.', 'error'); $('.field-error:not(:empty)', form)?.closest('.field')?.querySelector('input')?.focus(); return; }

    if (id) {
      const r = residentById(id);
      Object.assign(r, { name, room, mode, intervalMin, fixedTimes, note, active });
      save();
      toast(`Änderungen für <strong>${esc(name)}</strong> gespeichert.`);
      navigate(`#/bewohner/${id}`);
    } else {
      const r = { id: uid(), name, room, mode, intervalMin, fixedTimes, note, active, createdAt: Date.now() };
      state.residents.push(r);
      save();
      toast(`<strong>${esc(name)}</strong> (Zimmer ${esc(room)}) wurde hinzugefügt.`);
      navigate(`#/bewohner/${r.id}`);
    }
  }

  // Zeiten in Nachtreihenfolge sortieren (Abend vor Morgen)
  function sortTimesForNight(a, b) {
    const k = (t) => { const [h, m] = t.split(':').map(Number); return ((h + 12) % 24) * 60 + m; };
    return k(a) - k(b);
  }

  // ---------------------------------------------------------------------------
  // Ansicht: Dokumentation (Auswahl & Liste)
  // ---------------------------------------------------------------------------
  function viewDocList() {
    const list = sortedByUrgency();
    const log = state.checks.filter((c) => c.time >= state.shift.startedAt).sort((a, b) => b.time - a.time);
    return `
      ${pageHead('Dokumentation', 'clipboard', 'Bewohner antippen, um eine Kontrolle zu dokumentieren. Datum und Uhrzeit werden automatisch gespeichert.')}
      <section>
        <h2 class="sr-only">Bewohner auswählen</h2>
        ${list.length ? `<div class="pick-grid">${list.map(({ r, info }) => `
          <div class="pick pick-${info.state}">
            <a href="#/doku/${r.id}" class="pick-main">
              <span class="pick-room">${esc(r.room)}</span>
              <span class="pick-name">${esc(r.name)}</span>
              <span class="pick-due">${statusPill(info)}<small>${esc(dueText(info))}</small></span>
            </a>
            <button type="button" class="btn btn-quick" data-action="quick-dry" data-id="${r.id}" aria-label="${esc(r.name)}: trocken, kein Wechsel dokumentieren">${icon('check')}Trocken</button>
          </div>`).join('')}</div>` : emptyResidents()}
      </section>
      <section class="card">
        <h2>${icon('clock')}Einträge in diesem Dienst (${log.filter((c) => !c.cancelled).length})</h2>
        ${log.length ? `<ul class="log">${log.map((c) => checkRow(c, { showName: true })).join('')}</ul>` : '<p class="muted">In diesem Dienst wurde noch nichts dokumentiert.</p>'}
      </section>`;
  }

  // ---------------------------------------------------------------------------
  // Ansicht: Dokumentationsformular
  // ---------------------------------------------------------------------------
  function viewDocForm(r) {
    if (!r) return notFound();
    if (!draft || draft.residentId !== r.id) draft = { residentId: r.id, status: null, changed: null, skin: null, skinNote: '', note: '' };
    const info = dueInfo(r);
    const d = draft;
    const skinSel = Array.isArray(d.skin) ? d.skin : [];
    return `
      ${pageHead('Kontrolle dokumentieren', 'clipboard', '', '#/doku')}
      <section class="doc-who rcard-${info.state}">
        <div class="rcard-room">${icon('door')}<span>${esc(r.room)}</span></div>
        <div>
          <h2>${esc(r.name)}</h2>
          <p>${statusPill(info)} <span class="small">${esc(dueText(info))}</span></p>
          ${r.note ? `<p class="small">${icon('note')}${esc(r.note)}</p>` : ''}
        </div>
      </section>
      <form id="doc-form" class="form" novalidate>
        <p class="auto-time">${icon('clock')}Zeitpunkt: <strong id="doc-time">${fmtDateTime(Date.now())}</strong> <span class="muted">(automatisch)</span></p>

        <fieldset class="card">
          <legend><span class="step">1</span>Zustand der Einlage *</legend>
          <div class="seg seg-3 big">
            ${Object.entries(STATUS).map(([k, s]) => `
              <button type="button" class="choice choice-${s.cls}${d.status === k ? ' selected' : ''}" data-action="set-status" data-value="${k}" aria-pressed="${d.status === k}">
                ${icon(s.icon)}<span>${s.label}</span>
              </button>`).join('')}
          </div>
          <p class="field-error" id="err-status"></p>
        </fieldset>

        <fieldset class="card">
          <legend><span class="step">2</span>Wechsel durchgeführt? *</legend>
          <div class="seg seg-2 big">
            <button type="button" class="choice choice-yes${d.changed === true ? ' selected' : ''}" data-action="set-changed" data-value="1" aria-pressed="${d.changed === true}">${icon('swap')}<span>Ja, gewechselt</span></button>
            <button type="button" class="choice choice-no${d.changed === false ? ' selected' : ''}" data-action="set-changed" data-value="0" aria-pressed="${d.changed === false}">${icon('x')}<span>Nein</span></button>
          </div>
          ${d.status && d.status !== 'trocken' && d.changed === false ? `<p class="warn-inline">${icon('alert')}Einlage ist ${STATUS[d.status].label.toLowerCase()} – bitte Wechsel prüfen oder Grund notieren.</p>` : ''}
          <p class="field-error" id="err-changed"></p>
        </fieldset>

        <fieldset class="card">
          <legend><span class="step">3</span>Hautkontrolle <span class="muted small">(empfohlen)</span></legend>
          <div class="chips">
            <button type="button" class="chip chip-ok${Array.isArray(d.skin) && d.skin.length === 0 ? ' selected' : ''}" data-action="skin-ok" aria-pressed="${Array.isArray(d.skin) && d.skin.length === 0}">${icon('check')}Unauffällig</button>
            ${Object.entries(SKIN).map(([k, label]) => `<button type="button" class="chip chip-warn${skinSel.includes(k) ? ' selected' : ''}" data-action="skin-toggle" data-value="${k}" aria-pressed="${skinSel.includes(k)}">${label}</button>`).join('')}
          </div>
          ${skinSel.length ? `
          <label class="field">
            <span>Beschreibung der Hautveränderung</span>
            <textarea data-draft="skinNote" rows="2" maxlength="300" placeholder="z. B. Lokalisation, Größe, Maßnahme (Creme aufgetragen)">${esc(d.skinNote)}</textarea>
          </label>` : `<p class="small muted">Keine Auswahl = Haut nicht beurteilt.</p>`}
        </fieldset>

        <fieldset class="card">
          <legend><span class="step">4</span>Notiz <span class="muted small">(optional)</span></legend>
          <textarea data-draft="note" rows="2" maxlength="300" placeholder="z. B. Bettwäsche gewechselt, Bewohner unruhig" aria-label="Notiz">${esc(d.note)}</textarea>
        </fieldset>

        <div class="sticky-actions">
          <button type="submit" class="btn btn-accent btn-xl btn-block">${icon('check')}Kontrolle speichern</button>
        </div>
      </form>`;
  }

  function submitDoc() {
    const d = draft;
    const r = residentById(d.residentId);
    let ok = true;
    $('#err-status').textContent = '';
    $('#err-changed').textContent = '';
    if (!d.status) { $('#err-status').textContent = 'Bitte den Zustand der Einlage auswählen.'; ok = false; }
    if (d.changed === null) { $('#err-changed').textContent = 'Bitte angeben, ob ein Wechsel durchgeführt wurde.'; ok = false; }
    if (!ok) { toast('Bitte die Pflichtangaben ergänzen.', 'error'); return; }
    const c = {
      id: uid(), residentId: r.id, time: Date.now(), status: d.status, changed: d.changed,
      skin: Array.isArray(d.skin) ? d.skin.slice() : null, skinNote: Array.isArray(d.skin) && d.skin.length ? d.skinNote.trim() : '',
      note: d.note.trim(), by: currentUser, cancelled: false,
    };
    addCheck(c);
    draft = null;
    navigate('#/doku');
  }

  function addCheck(c) {
    state.checks.push(c);
    save();
    const r = residentById(c.residentId);
    const info = dueInfo(r);
    const next = info.due ? `Nächste Kontrolle: <strong>${fmtTime(info.due)} Uhr</strong>.` : 'Keine weitere Kontrolle in diesem Dienst geplant.';
    const skinMsg = Array.isArray(c.skin) && c.skin.length ? '<br>Hautauffälligkeit wurde vermerkt.' : '';
    toast(`${icon('check')} <strong>${esc(r.name)}</strong>: ${STATUS[c.status].label}${c.changed ? ', gewechselt' : ''} – gespeichert um ${fmtTime(c.time)} Uhr.<br>${next}${skinMsg}`, 'success', {
      duration: 7000,
      action: { label: 'Rückgängig', run: () => undoCheck(c.id) },
    });
    if (alerted) delete alerted[r.id];
  }

  function undoCheck(id) {
    const i = state.checks.findIndex((c) => c.id === id);
    if (i < 0) return;
    state.checks.splice(i, 1);
    save();
    render();
    toast('Eintrag wurde rückgängig gemacht.', 'info');
  }

  function quickDry(id) {
    const r = residentById(id);
    if (!r) return;
    addCheck({ id: uid(), residentId: r.id, time: Date.now(), status: 'trocken', changed: false, skin: null, skinNote: '', note: '', by: currentUser, cancelled: false });
    render();
  }

  async function cancelCheck(id) {
    const c = state.checks.find((x) => x.id === id);
    if (!c) return;
    const r = residentById(c.residentId);
    const ok = await confirmDialog({
      title: 'Eintrag stornieren?',
      text: `Kontrolle von <strong>${esc(r ? r.name : '–')}</strong> um ${fmtTime(c.time)} Uhr stornieren? Der Eintrag bleibt zur Nachvollziehbarkeit durchgestrichen sichtbar.`,
      ok: 'Stornieren', danger: true,
    });
    if (!ok) return;
    Object.assign(c, { cancelled: true, cancelledAt: Date.now(), cancelledBy: currentUser });
    save();
    render();
    toast('Eintrag wurde storniert.', 'info');
  }

  // ---------------------------------------------------------------------------
  // Ansicht: Dienstübergabe
  // ---------------------------------------------------------------------------
  function viewHandover() {
    const s = stats();
    const list = activeResidents().slice().sort((a, b) => a.room.localeCompare(b.room, 'de', { numeric: true }));
    const sc = shiftChecks();
    const skinChecks = sc.filter((c) => Array.isArray(c.skin) && c.skin.length).sort((a, b) => a.time - b.time);
    const notes = sc.filter((c) => c.note).sort((a, b) => a.time - b.time);
    return `
      ${pageHead('Dienstübergabe', 'handover', `Dienst seit ${fmtDateTime(state.shift.startedAt)} · Dauer ${fmtDuration(Date.now() - state.shift.startedAt)}`)}
      <section class="stats stats-4" aria-label="Zusammenfassung">
        <div class="stat stat-done"><span class="stat-num">${s.done}</span><span class="stat-label">${icon('check')}Erledigt</span></div>
        <div class="stat stat-open"><span class="stat-num">${s.due}</span><span class="stat-label">${icon('bell')}Jetzt fällig</span></div>
        <div class="stat stat-overdue${s.overdue ? ' hot' : ''}"><span class="stat-num">${s.overdue}</span><span class="stat-label">${icon('alert')}Überfällig</span></div>
        <div class="stat stat-skin"><span class="stat-num">${s.skin}</span><span class="stat-label">${icon('skin')}Haut-Hinweise</span></div>
      </section>

      <section class="card summary">
        <h2>${icon('moon')}Zusammenfassung des Nachtdienstes</h2>
        <ul class="summary-list">
          <li><span>Kontrollen gesamt</span><strong>${s.done}</strong></li>
          <li><span>davon trocken</span><strong>${s.dry}</strong></li>
          <li><span>davon nass</span><strong>${s.wet}</strong></li>
          <li><span>davon verschmutzt</span><strong>${s.soiled}</strong></li>
          <li><span>Einlagenwechsel</span><strong>${s.changes}</strong></li>
          <li><span>Bewohner ohne Kontrolle in diesem Dienst</span><strong>${list.filter((r) => !sc.some((c) => c.residentId === r.id)).length}</strong></li>
        </ul>
      </section>

      <section class="card">
        <h2>${icon('users')}Status je Bewohner</h2>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Zi.</th><th>Bewohner</th><th>Kontrollen</th><th>Letzte Kontrolle</th><th>Status</th><th>Haut</th></tr></thead>
            <tbody>
              ${list.map((r) => {
                const info = dueInfo(r);
                const n = sc.filter((c) => c.residentId === r.id).length;
                const last = lastCheckOf(r.id);
                const skin = skinAlert(r);
                return `<tr class="row-${info.state}">
                  <td data-label="Zimmer"><strong>${esc(r.room)}</strong></td>
                  <td data-label="Bewohner"><a href="#/bewohner/${r.id}">${esc(r.name)}</a></td>
                  <td data-label="Kontrollen">${n}</td>
                  <td data-label="Letzte Kontrolle">${last ? `${fmtTime(last.time)} · ${STATUS[last.status].label}${last.changed ? ', gewechselt' : ''}` : '–'}</td>
                  <td data-label="Status">${statusPill(info)}<br><small>${esc(dueText(info))}</small></td>
                  <td data-label="Haut">${skin ? `<span class="tag tag-skin">${esc(skin.skin.map((k) => SKIN[k]).join(', '))}</span>` : '<span class="muted">–</span>'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>

      ${skinChecks.length ? `
      <section class="card">
        <h2>${icon('skin')}Dokumentierte Hautauffälligkeiten</h2>
        <ul class="plain">${skinChecks.map((c) => { const r = residentById(c.residentId); return `<li><strong>${fmtTime(c.time)} · Zi. ${esc(r?.room)} ${esc(r?.name)}:</strong> ${esc(c.skin.map((k) => SKIN[k]).join(', '))}${c.skinNote ? ` – ${esc(c.skinNote)}` : ''}</li>`; }).join('')}</ul>
      </section>` : ''}

      ${notes.length ? `
      <section class="card">
        <h2>${icon('note')}Notizen aus dem Dienst</h2>
        <ul class="plain">${notes.map((c) => { const r = residentById(c.residentId); return `<li><strong>${fmtTime(c.time)} · Zi. ${esc(r?.room)} ${esc(r?.name)}:</strong> ${esc(c.note)}</li>`; }).join('')}</ul>
      </section>` : ''}

      <section class="card">
        <h2>${icon('handover')}Übergabenotiz an den nächsten Dienst</h2>
        <textarea id="handover-note" rows="4" maxlength="1000" placeholder="z. B. Frau Rosenau: Hautreizung – bitte Hausarzt informieren.">${esc(state.shift.handoverNote || '')}</textarea>
        <p class="small muted" id="handover-saved">Wird automatisch gespeichert.</p>
      </section>

      <div class="btn-row no-print">
        <button type="button" class="btn btn-primary btn-lg" data-action="copy-handover">${icon('copy')}Übergabe kopieren</button>
        <button type="button" class="btn btn-ghost btn-lg" data-action="print">${icon('print')}Drucken</button>
      </div>
      <button type="button" class="btn btn-accent btn-xl btn-block no-print" data-action="end-shift">${icon('handover')}Dienst beenden &amp; übergeben</button>

      ${state.shiftArchive.length ? `
      <section class="card no-print">
        <h2>${icon('clock')}Frühere Dienste</h2>
        <ul class="plain archive">${state.shiftArchive.slice().reverse().slice(0, 10).map((a) => `
          <li><details><summary><strong>${fmtDateTime(a.startedAt)} – ${fmtTime(a.endedAt)} Uhr</strong> · ${esc(a.nurse)} · ${a.stats.done} Kontrollen${a.stats.overdue ? `, ${a.stats.overdue} offen überfällig` : ''}</summary><pre>${esc(a.text)}</pre></details></li>`).join('')}</ul>
      </section>` : ''}`;
  }

  function handoverText() {
    const s = stats();
    const sc = shiftChecks();
    const lines = [];
    lines.push('NachtPflege – Dienstübergabe (Schulprototyp, fiktive Daten)');
    lines.push(`Dienst: ${fmtDateTime(state.shift.startedAt)} bis ${fmtDateTime(Date.now())}`);
    lines.push(`Übergabe durch: ${currentUser || state.shift.nurse}`);
    lines.push('');
    lines.push(`Kontrollen: ${s.done} (trocken ${s.dry}, nass ${s.wet}, verschmutzt ${s.soiled}) · Wechsel: ${s.changes}`);
    lines.push(`Jetzt fällig: ${s.due} · Überfällig: ${s.overdue} · Haut-Hinweise: ${s.skin}`);
    lines.push('');
    lines.push('Bewohner:');
    activeResidents().slice().sort((a, b) => a.room.localeCompare(b.room, 'de', { numeric: true })).forEach((r) => {
      const info = dueInfo(r);
      const last = lastCheckOf(r.id);
      const skin = skinAlert(r);
      const n = sc.filter((c) => c.residentId === r.id).length;
      lines.push(`- Zi. ${r.room} ${r.name}: ${n} Kontrolle(n); letzte ${last ? `${fmtTime(last.time)} ${STATUS[last.status].label}${last.changed ? ', gewechselt' : ''}` : '–'}; ${dueText(info)}${skin ? `; HAUT: ${skin.skin.map((k) => SKIN[k]).join(', ')}${skin.skinNote ? ` (${skin.skinNote})` : ''}` : ''}`);
    });
    const notes = sc.filter((c) => c.note).sort((a, b) => a.time - b.time);
    if (notes.length) {
      lines.push('');
      lines.push('Notizen:');
      notes.forEach((c) => { const r = residentById(c.residentId); lines.push(`- ${fmtTime(c.time)} Zi. ${r?.room} ${r?.name}: ${c.note}`); });
    }
    if (state.shift.handoverNote) {
      lines.push('');
      lines.push('Übergabenotiz:');
      lines.push(state.shift.handoverNote);
    }
    return lines.join('\n');
  }

  function archiveShift() {
    const s = stats();
    state.shiftArchive.push({
      id: state.shift.id, startedAt: state.shift.startedAt, endedAt: Date.now(), nurse: state.shift.nurse,
      handoverNote: state.shift.handoverNote, stats: s, text: handoverText(),
    });
    if (state.shiftArchive.length > 30) state.shiftArchive.splice(0, state.shiftArchive.length - 30);
  }

  async function endShift() {
    const s = stats();
    const ok = await confirmDialog({
      title: 'Dienst beenden?',
      text: `Die Zusammenfassung wird archiviert und ein neuer Dienst beginnt jetzt.${s.overdue ? `<br><strong class="text-danger">Achtung: ${s.overdue} Kontrolle(n) sind noch überfällig.</strong>` : ''}`,
      ok: 'Dienst beenden', danger: s.overdue > 0,
    });
    if (!ok) return;
    archiveShift();
    state.shift = { id: uid(), startedAt: Date.now(), nurse: currentUser, handoverNote: '' };
    save();
    alerted = null;
    toast('Dienst beendet und archiviert. Ein neuer Dienst wurde gestartet.', 'success');
    navigate('#/start');
  }

  async function copyHandover() {
    const text = handoverText();
    try {
      await navigator.clipboard.writeText(text);
      toast('Übergabe wurde in die Zwischenablage kopiert.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { /* */ }
      ta.remove();
      toast(ok ? 'Übergabe wurde in die Zwischenablage kopiert.' : 'Kopieren nicht möglich – bitte „Drucken“ verwenden.', ok ? 'success' : 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // Ansicht: Einstellungen
  // ---------------------------------------------------------------------------
  function viewSettings() {
    const st = state.settings;
    const notifSupported = 'Notification' in window;
    const notifPerm = notifSupported ? Notification.permission : 'unsupported';
    return `
      ${pageHead('Einstellungen', 'settings', '', '#/start')}
      <section class="card form">
        <h2>${icon('bell')}Erinnerungen</h2>
        <label class="field">
          <span>Vorwarnung vor einer fälligen Kontrolle</span>
          <select data-setting="leadMin">${[5, 10, 15, 20, 30].map((m) => `<option value="${m}" ${st.leadMin === m ? 'selected' : ''}>${m} Minuten vorher</option>`).join('')}</select>
        </label>
        <label class="field">
          <span>Standard-Intervall für neue Bewohner</span>
          <select data-setting="defaultInterval">${INTERVALS.map((m) => `<option value="${m}" ${st.defaultInterval === m ? 'selected' : ''}>${fmtInterval(m)}</option>`).join('')}</select>
        </label>
        <label class="switch"><input type="checkbox" data-setting="sound" ${st.sound ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span><span>Signalton bei Erinnerungen</span></label>
        <label class="switch"><input type="checkbox" data-setting="vibrate" ${st.vibrate ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span><span>Vibration (falls vom Gerät unterstützt)</span></label>
        <label class="switch"><input type="checkbox" data-setting="notify" ${st.notify && notifPerm === 'granted' ? 'checked' : ''} ${notifSupported ? '' : 'disabled'}><span class="switch-ui" aria-hidden="true"></span><span>Systembenachrichtigungen, wenn die App im Hintergrund ist${notifSupported ? '' : ' (nicht unterstützt)'}</span></label>
        <button type="button" class="btn btn-ghost" data-action="test-alarm">${icon('bell')}Erinnerung testen</button>
      </section>

      <section class="card form">
        <h2>${icon('moon')}Darstellung</h2>
        <label class="switch"><input type="checkbox" data-setting="theme" ${st.theme === 'dark' ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span><span>Nachtmodus (dunkle, augenschonende Darstellung)</span></label>
      </section>

      <section class="card form">
        <h2>${icon('lock')}Zugang &amp; Sicherheit</h2>
        <label class="field">
          <span>Automatische Sperre bei Inaktivität</span>
          <select data-setting="lockMin">${[5, 10, 15, 30, 60].map((m) => `<option value="${m}" ${st.lockMin === m ? 'selected' : ''}>nach ${m} Minuten</option>`).join('')}</select>
        </label>
        <form id="pin-form" class="form" novalidate autocomplete="off">
          <h3>PIN ändern</h3>
          <label class="field"><span>Aktuelle PIN</span><input name="old" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>
          <label class="field"><span>Neue PIN (4–8 Ziffern)</span><input name="new1" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>
          <label class="field"><span>Neue PIN wiederholen</span><input name="new2" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>
          <p class="form-error" id="pin-error" role="alert"></p>
          <button type="submit" class="btn btn-primary">${icon('lock')}PIN speichern</button>
        </form>
      </section>

      <section class="card form">
        <h2>${icon('download')}Daten</h2>
        <p class="small">Alle Daten werden ausschließlich lokal in diesem Browser gespeichert${storageOk ? '' : ' – <strong class="text-danger">derzeit nur temporär, da der Browser-Speicher blockiert ist</strong>'}.</p>
        <div class="btn-row">
          <button type="button" class="btn btn-ghost" data-action="export">${icon('download')}Daten exportieren (JSON)</button>
          <button type="button" class="btn btn-ghost" data-action="reset-demo">${icon('undo')}Beispieldaten wiederherstellen</button>
          <button type="button" class="btn btn-danger-ghost" data-action="wipe">${icon('trash')}Alle Daten löschen</button>
        </div>
      </section>

      <section class="card privacy">
        <h2>${icon('info')}Datenschutz &amp; Hinweise</h2>
        <ul>
          <li>Dies ist ein <strong>Schulprototyp</strong>. Er enthält ausschließlich erfundene Beispieldaten.</li>
          <li>Keine echten Namen oder Gesundheitsdaten eingeben.</li>
          <li>Der Zugang ist durch eine PIN geschützt; die App sperrt sich bei Inaktivität automatisch.</li>
          <li>Die Daten liegen unverschlüsselt im lokalen Browser-Speicher des Geräts und werden nicht an Server übertragen.</li>
          <li>Vor einem echten Einsatz sind u. a. erforderlich: Benutzerkonten mit Rollen, verschlüsselte Speicherung, Server mit Zugriffsprotokoll, Datensicherung, DSGVO-Prüfung und Abstimmung mit der Pflegedokumentation der Einrichtung.</li>
        </ul>
        <p class="small muted">NachtPflege – Sicher durch die Nacht · Version 1.0</p>
      </section>`;
  }

  async function changeSetting(key, el) {
    const st = state.settings;
    if (key === 'notify') {
      if (el.checked) {
        if (!('Notification' in window)) { el.checked = false; return; }
        let perm = Notification.permission;
        if (perm === 'default') { try { perm = await Notification.requestPermission(); } catch { perm = 'denied'; } }
        if (perm !== 'granted') {
          el.checked = false;
          st.notify = false;
          save();
          toast('Benachrichtigungen wurden vom Browser nicht erlaubt.', 'error');
          return;
        }
        st.notify = true;
      } else st.notify = false;
    } else if (key === 'theme') {
      st.theme = el.checked ? 'dark' : 'light';
      applyTheme();
    } else if (el.type === 'checkbox') {
      st[key] = el.checked;
    } else {
      st[key] = Number(el.value);
    }
    save();
    toast('Einstellung gespeichert.');
  }

  async function submitPinForm(form) {
    const err = $('#pin-error');
    err.textContent = '';
    const old = form.old.value.trim();
    const n1 = form.new1.value.trim();
    const n2 = form.new2.value.trim();
    if (!(await verifyPin(old))) { err.textContent = 'Die aktuelle PIN ist nicht korrekt.'; return; }
    if (!/^\d{4,8}$/.test(n1)) { err.textContent = 'Die neue PIN muss aus 4 bis 8 Ziffern bestehen.'; return; }
    if (n1 !== n2) { err.textContent = 'Die beiden neuen PINs stimmen nicht überein.'; return; }
    state.settings.pinHash = await hashPin(n1);
    save();
    form.reset();
    toast('Die PIN wurde geändert.');
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `nachtpflege-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Export wurde erstellt.');
  }

  function applyTheme() {
    document.documentElement.dataset.theme = state.settings.theme === 'dark' ? 'dark' : 'light';
    $('meta[name="theme-color"]').setAttribute('content', state.settings.theme === 'dark' ? '#0b1630' : '#144995');
  }

  // ---------------------------------------------------------------------------
  // Nach dem Rendern: Eingabe-Events binden
  // ---------------------------------------------------------------------------
  function afterRender(route) {
    if (route.name === 'bewohner' && !route.id) {
      const search = $('#resident-search');
      search?.addEventListener('input', () => {
        residentFilter = search.value;
        const pos = search.selectionStart;
        render();
        const s2 = $('#resident-search');
        s2.focus();
        try { s2.setSelectionRange(pos, pos); } catch { /* */ }
      });
      $('#show-inactive')?.addEventListener('change', (e) => { showInactive = e.target.checked; render(); });
    }
    if (route.name === 'bewohner' && (route.id === 'neu' || route.sub === 'bearbeiten')) {
      const form = $('#resident-form');
      if (!form) return;
      form.addEventListener('change', (e) => {
        if (e.target.name === 'mode') {
          const mode = form.querySelector('input[name="mode"]:checked').value;
          $$('[data-show]', form).forEach((el) => (el.hidden = el.dataset.show !== mode));
        }
      });
      form.addEventListener('submit', (e) => { e.preventDefault(); submitResidentForm(form); });
      if (route.id === 'neu') form.name.focus();
    }
    if (route.name === 'doku' && route.id) {
      const form = $('#doc-form');
      if (!form) return;
      $$('[data-draft]', form).forEach((el) => el.addEventListener('input', () => { draft[el.dataset.draft] = el.value; }));
      form.addEventListener('submit', (e) => { e.preventDefault(); submitDoc(); });
    }
    if (route.name === 'uebergabe') {
      const ta = $('#handover-note');
      let t;
      ta?.addEventListener('input', () => {
        state.shift.handoverNote = ta.value;
        clearTimeout(t);
        t = setTimeout(() => { save(); $('#handover-saved').textContent = `Gespeichert um ${fmtTime(Date.now())} Uhr.`; }, 400);
      });
    }
    if (route.name === 'einstellungen') {
      $$('[data-setting]').forEach((el) => el.addEventListener('change', () => changeSetting(el.dataset.setting, el)));
      const pf = $('#pin-form');
      pf?.addEventListener('submit', (e) => { e.preventDefault(); submitPinForm(pf); });
    }
  }

  // Doku-Entwurf aktualisieren, ohne Scrollposition zu verlieren
  function rerenderKeepScroll() {
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
  }

  // ---------------------------------------------------------------------------
  // Globale Klick-Aktionen
  // ---------------------------------------------------------------------------
  document.addEventListener('click', async (e) => {
    ensureAudio();
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const id = el.dataset.id;
    switch (a) {
      case 'lock': lockApp('App wurde gesperrt.'); break;
      case 'quick-dry': quickDry(id); break;
      case 'cancel-check': cancelCheck(id); break;
      case 'set-status': {
        draft.status = el.dataset.value;
        // Sinnvolle Vorauswahl: nass/verschmutzt → Wechsel ja; trocken → nein
        draft.changed = draft.status !== 'trocken';
        rerenderKeepScroll();
        break;
      }
      case 'set-changed': draft.changed = el.dataset.value === '1'; rerenderKeepScroll(); break;
      case 'skin-ok': draft.skin = Array.isArray(draft.skin) && draft.skin.length === 0 ? null : []; rerenderKeepScroll(); break;
      case 'skin-toggle': {
        const v = el.dataset.value;
        const cur = Array.isArray(draft.skin) ? draft.skin : [];
        draft.skin = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
        if (!draft.skin.length) draft.skin = null;
        rerenderKeepScroll();
        break;
      }
      case 'add-time': {
        const box = $('#times');
        box.insertAdjacentHTML('beforeend', timeInput(''));
        box.lastElementChild.querySelector('input').focus();
        break;
      }
      case 'remove-time': {
        const box = $('#times');
        if (box.children.length > 1) el.closest('.time-row').remove();
        else el.closest('.time-row').querySelector('input').value = '';
        break;
      }
      case 'delete-resident': {
        const r = residentById(id);
        const ok = await confirmDialog({
          title: 'Bewohner löschen?',
          text: `<strong>${esc(r.name)}</strong> und alle zugehörigen Kontrolleinträge werden dauerhaft gelöscht. Tipp: Statt zu löschen können Sie den Bewohner auch auf „inaktiv“ setzen.`,
          ok: 'Endgültig löschen', danger: true,
        });
        if (!ok) return;
        state.residents = state.residents.filter((x) => x.id !== id);
        state.checks = state.checks.filter((c) => c.residentId !== id);
        save();
        toast(`${esc(r.name)} wurde gelöscht.`, 'info');
        navigate('#/bewohner');
        break;
      }
      case 'copy-handover': copyHandover(); break;
      case 'print': window.print(); break;
      case 'end-shift': endShift(); break;
      case 'test-alarm': ensureAudio(); signal('NachtPflege – Test', 'So sieht eine Erinnerung aus.'); toast('<strong>Test-Erinnerung:</strong> So werden überfällige Kontrollen gemeldet.', 'alarm'); break;
      case 'export': exportData(); break;
      case 'reset-demo': {
        const ok = await confirmDialog({ title: 'Beispieldaten wiederherstellen?', text: 'Alle aktuellen Bewohner und Einträge werden durch die Beispieldaten ersetzt. Die PIN wird auf <strong>1234</strong> zurückgesetzt.', ok: 'Wiederherstellen', danger: true });
        if (!ok) return;
        const theme = state.settings.theme;
        state = await createSampleData();
        state.settings.theme = theme;
        state.shift.nurse = currentUser;
        save();
        alerted = null;
        toast('Beispieldaten wurden wiederhergestellt.');
        navigate('#/start');
        break;
      }
      case 'wipe': {
        const ok = await confirmDialog({ title: 'Alle Daten löschen?', text: 'Alle Bewohner, Kontrollen und Einstellungen werden aus diesem Browser gelöscht. Die PIN wird auf <strong>1234</strong> zurückgesetzt.', ok: 'Alles löschen', danger: true });
        if (!ok) return;
        state = normalize({ version: 1, settings: Object.assign(defaultSettings(), { pinHash: await hashPin(DEMO_PIN) }), residents: [], checks: [], shift: { id: uid(), startedAt: Date.now(), nurse: currentUser, handoverNote: '' }, shiftArchive: [] });
        save();
        applyTheme();
        alerted = null;
        toast('Alle Daten wurden gelöscht.', 'info');
        navigate('#/start');
        break;
      }
      default: break;
    }
  });

  // ---------------------------------------------------------------------------
  // Erinnerungs-Takt
  // ---------------------------------------------------------------------------
  let alerted = null; // residentId -> "state:due"

  function tick() {
    if (!currentUser) return;
    // Automatische Sperre
    if (Date.now() - lastActivity > state.settings.lockMin * MIN) {
      lockApp(`Automatisch gesperrt nach ${state.settings.lockMin} Minuten Inaktivität.`);
      return;
    }
    const now = Date.now();
    const first = alerted === null;
    if (first) alerted = {};
    const newOverdue = [];
    const newDue = [];
    for (const r of activeResidents()) {
      const info = dueInfo(r, now);
      if (info.state !== 'overdue' && info.state !== 'due') { delete alerted[r.id]; continue; }
      const key = `${info.state}:${info.due}`;
      if (alerted[r.id] !== key) {
        alerted[r.id] = key;
        if (!first) (info.state === 'overdue' ? newOverdue : newDue).push(r);
      }
    }
    if (newOverdue.length) {
      const names = newOverdue.map((r) => `Zi. ${esc(r.room)} ${esc(r.name)}`).join(', ');
      toast(`<strong>Kontrolle überfällig:</strong> ${names}`, 'alarm', { action: { label: 'Dokumentieren', run: () => navigate(`#/doku/${newOverdue[0].id}`) } });
      signal('NachtPflege: Kontrolle überfällig', newOverdue.map((r) => `Zi. ${r.room} ${r.name}`).join(', '), 'alarm');
    } else if (newDue.length) {
      const names = newDue.map((r) => `Zi. ${esc(r.room)} ${esc(r.name)}`).join(', ');
      toast(`<strong>Kontrolle bald fällig:</strong> ${names}`, 'warn', { action: { label: 'Öffnen', run: () => navigate(`#/doku/${newDue[0].id}`) } });
      signal('NachtPflege: Kontrolle fällig', newDue.map((r) => `Zi. ${r.room} ${r.name}`).join(', '), 'due');
    }
    updateHeader();
    const clock = $('#clock');
    if (clock) clock.textContent = fmtTime(now);
    const docTime = $('#doc-time');
    if (docTime) docTime.textContent = fmtDateTime(now);
    // Listenansichten aktualisieren (nicht während Eingaben oder Dialogen)
    const route = parseRoute();
    const listView = (route.name === 'start' || route.name === 'uebergabe' || (route.name === 'doku' && !route.id) || route.name === 'bewohner' && route.id && route.id !== 'neu' && !route.sub);
    const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (listView && !typing && $('#modal').hidden && !first) {
      const y = window.scrollY;
      render();
      window.scrollTo(0, y);
    }
  }

  ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach((ev) => window.addEventListener(ev, () => { lastActivity = Date.now(); }, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); $('#view')?.focus({ preventScroll: true }); });
  window.addEventListener('storage', (e) => { if (e.key === STORE_KEY && e.newValue) { state = normalize(JSON.parse(e.newValue)); render(); } });

  // ---------------------------------------------------------------------------
  // Start
  // ---------------------------------------------------------------------------
  async function init() {
    hydrateIcons(document);
    $('.brand-logo').innerHTML = icon('moon');
    if (!load()) {
      state = await createSampleData();
      save();
    }
    applyTheme();
    const sess = session.get();
    if (sess && sess.nurse && Date.now() - sess.at < 12 * HOUR) {
      login(sess.nurse, true);
    } else {
      renderLock();
    }
    setInterval(tick, 15000);
  }

  // Für automatisierte Tests zugänglich machen
  window.NachtPflege = { get state() { return state; }, tick, dueInfo: (id) => dueInfo(residentById(id)) };

  init();
})();
