/* Will Power Fitness — Cardio tab: live GPS tracker, manual log, daily calories, Apple Health bridge UI. */
const WPC = (ctx) => {
  const { esc, fmtClock, fmtNum, fmtDate, uid, num, ui, toast, openSheet, closeSheet } = ctx;
  const S = () => ctx.state();
  const U = () => S().settings.units;
  const SYNC_SHORTCUT = 'Will Power Sync';
  const kgNow = () => CARDIO.toKg(S().settings.weight || (U() === 'kg' ? 75 : 165), U());
  const typeName = (id) => CARDIO.TYPE_NAME[id] || 'Other';
  const du = () => CARDIO.distUnit(U());
  const timeOf = (t) => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  let watchId = null, wake = null, lastSave = 0;
  ui.trainMode = 'strength'; ui.ctype = 'walk'; ui.cgps = true; ui.awaiting = false; ui.cdraft = null;

  /* ───────── live session ───────── */
  const live = () => S().cardioLive;
  const elapsed = (L, now = Date.now()) => (L.acc + (L.running ? now - L.resumedAt : 0)) / 1000;
  function liveStats(L) {
    const sec = elapsed(L);
    const mph = L.dist > 50 ? CARDIO.mphFrom(L.dist, sec) : 0;
    return { sec, mph, dist: L.dist, kcal: CARDIO.kcalFor(CARDIO.metFor(L.type, mph), kgNow(), sec) };
  }
  const fmtDist = (m) => CARDIO.metersToUnit(m, U()).toFixed(2);
  function fmtPace(m, sec) {
    const d = CARDIO.metersToUnit(m, U());
    if (d < 0.02 || sec < 10) return '–';
    return fmtClock(sec / d);
  }

  function stopWatch() {
    if (watchId != null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    if (wake) { try { wake.release(); } catch (e) { /* ignore */ } wake = null; }
  }
  function startWatch() {
    const L = live();
    stopWatch();
    if (!L || !L.running || !L.gps) return;
    if (!navigator.geolocation) { L.gps = false; toast('This browser has no GPS access'); return; }
    watchId = navigator.geolocation.watchPosition(onFix, onGeoErr, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { wake = w; }).catch(() => { /* optional */ });
  }
  function onFix(p) {
    const L = live();
    if (!L || !L.running) return;
    const cur = { lat: p.coords.latitude, lon: p.coords.longitude, t: p.timestamp || Date.now(), acc: p.coords.accuracy || 0 };
    L.dist += CARDIO.stepMeters(L.fix, cur);
    const moved = L.fix && CARDIO.haversine(L.fix, cur) >= 3;
    if (cur.acc <= 35 && (!L.fix || moved || cur.t - L.fix.t > 30000)) L.fix = cur;
    L.lastFix = Date.now();
    if (Date.now() - lastSave > 5000) { lastSave = Date.now(); ctx.save(); }
    updateLiveDom();
  }
  function onGeoErr(e) {
    const L = live();
    if (e && e.code === 1 && L) { L.gps = false; stopWatch(); ctx.save(); toast('Location is blocked — tracking time only'); ctx.render(); }
    else if (L) toast('Waiting for a GPS signal…');
  }
  function updateLiveDom() {
    const L = live();
    if (!L || !(ui.tab === 'cardio' || (ui.tab === 'train' && ui.trainMode === 'cardio') || ui.tab === 'train')) return;
    const s = liveStats(L), set = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
    set('lvTime', fmtClock(s.sec)); set('lvMini', fmtClock(s.sec)); set('lvDist', L.gps || L.dist ? fmtDist(L.dist) : '–'); set('lvPace', L.gps || L.dist ? fmtPace(L.dist, s.sec) : '–'); set('lvKcal', fmtNum(s.kcal));
    const g = document.getElementById('lvGps');
    if (g) g.textContent = !L.gps ? 'GPS off — time only' : !L.running ? 'Paused' : L.lastFix && Date.now() - L.lastFix < 15000 ? 'GPS locked' : 'Searching for GPS…';
  }
  setInterval(updateLiveDom, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const L = live();
    if (L && L.running && watchId == null) startWatch();
    if (ui.awaiting && ui.tab === 'cardio') ctx.render();
  });

  function start() {
    const t = CARDIO.TYPES.find((x) => x.id === ui.ctype) || CARDIO.TYPES[0];
    const now = Date.now();
    S().cardioLive = { type: t.id, gps: !!(t.gps && ui.cgps), startedAt: now, acc: 0, resumedAt: now, running: true, dist: 0, fix: null };
    ctx.save(); startWatch(); ctx.render();
  }
  function pause() {
    const L = live(); if (!L || !L.running) return;
    L.acc += Date.now() - L.resumedAt; L.running = false; stopWatch(); ctx.save(); ctx.render();
  }
  function resume() {
    const L = live(); if (!L || L.running) return;
    L.resumedAt = Date.now(); L.running = true; L.fix = null; ctx.save(); startWatch(); ctx.render();
  }
  function finish() {
    const L = live(); if (!L) return;
    if (L.running) { L.acc += Date.now() - L.resumedAt; L.running = false; stopWatch(); }
    const s = liveStats(L);
    ui.cdraft = { type: L.type, min: Math.max(1, Math.round(s.sec / 60)), dist: L.dist ? +CARDIO.metersToUnit(L.dist, U()).toFixed(2) : 0, kcal: s.kcal, kedit: false, live: true, date: L.startedAt, sec: Math.round(s.sec) };
    ctx.save(); sheetLog();
  }

  /* ───────── log sheet (finish a session, or log one by hand) ───────── */
  function estimate(d) {
    const sec = d.min * 60, m = CARDIO.unitToMeters(d.dist, U());
    return CARDIO.kcalFor(CARDIO.metFor(d.type, m > 0 ? CARDIO.mphFrom(m, sec) : 0), kgNow(), sec);
  }
  function sheetLog() {
    const d = ui.cdraft, today = CARDIO.dayKey(Date.now());
    const w = S().settings.weight || (U() === 'kg' ? 75 : 165);
    openSheet(d.live ? 'Save session' : (CARDIO.TYPES.find((t) => t.id === d.type) || {}).sport ? 'Log an activity' : 'Log cardio', `
      <div class="field"><label for="clType">Activity</label>
        <select id="clType">${[['Cardio', CARDIO.TYPES.filter((t) => !t.sport)], ['Sports & activities', CARDIO.TYPES.filter((t) => t.sport)]].map(([g, list]) => `<optgroup label="${g}">${list.map((t) => `<option value="${t.id}" ${t.id === d.type ? 'selected' : ''}>${t.name}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <div class="grid2">
        <div class="field"><label for="clMin">Minutes</label><input id="clMin" type="number" inputmode="decimal" min="1" value="${d.min || ''}"></div>
        <div class="field"><label for="clDist">Distance (${du()})</label><input id="clDist" type="number" inputmode="decimal" min="0" step="0.01" value="${d.dist || ''}" placeholder="optional"></div>
      </div>
      <div class="grid2">
        <div class="field"><label for="clKcal">Calories burned</label><input id="clKcal" type="number" inputmode="numeric" min="0" value="${d.kcal || ''}"></div>
        ${d.live ? '' : `<div class="field"><label for="clDate">Day</label><input id="clDate" type="date" value="${d.day || today}" max="${today}"></div>`}
      </div>
      <p class="muted small">Calories are estimated from activity, pace and your weight (${w} ${U()}). Type your own number if your watch or machine shows one.</p>
      <div class="row gap wrap">
        <button class="pill on" data-act="cd-save">Save</button>
        ${d.live ? '' : '<button class="pill" data-act="cd-save-more">Save &amp; add another</button>'}
        <button class="pill" data-act="close-sheet">${d.live ? 'Keep going' : 'Cancel'}</button>
        ${d.live ? '<button class="pill ghost danger" data-act="cd-discard">Discard</button>' : ''}
      </div>`);
  }
  function saveLog(more) {
    const d = ui.cdraft; if (!d) return;
    const min = num(document.getElementById('clMin').value), sec = d.live ? Math.max(Math.round(min * 60), 60) : Math.round(min * 60);
    if (sec < 60) { toast('Enter how many minutes'); return; }
    let date = d.date, day = '';
    if (!d.live) {
      day = document.getElementById('clDate').value; const now = Date.now();
      const sod = new Date(); sod.setHours(0, 0, 0, 0);
      date = !day || day === CARDIO.dayKey(now) ? Math.max(now - sec * 1000, sod.getTime()) : new Date(day + 'T12:00:00').getTime();
    }
    const rec = { id: uid(), type: d.type, date, dur: sec, dist: num(document.getElementById('clDist').value), kcal: Math.round(num(document.getElementById('clKcal').value)), source: 'app' };
    const st = S();
    st.cardio = st.cardio || [];
    st.cardio.unshift(rec); st.cardio.sort((a, b) => b.date - a.date);
    if (d.live) st.cardioLive = null;
    ui.cdraft = null;
    ctx.save(); ctx.render();
    const name = (CARDIO.TYPES.find((t) => t.id === rec.type) || { name: 'Session' }).name;
    if (more && !d.live) {
      ui.cdraft = { type: rec.type, min: d.min, dist: 0, kcal: 0, kedit: false, live: false };
      ui.cdraft.kcal = estimate(ui.cdraft);
      sheetLog(); toast(`${name} saved — add the next one`);
    } else { closeSheet(); toast(`${name} saved · ${rec.kcal} kcal`); }
  }

  /* ───────── native HealthKit (only inside the iPhone app) ───────── */
  const cap = () => (typeof window !== 'undefined' ? window.Capacitor : null);
  const NATIVE = !!(cap() && cap().isNativePlatform && cap().isNativePlatform());
  let HB = null;
  const hb = () => (HB = HB || cap().registerPlugin('HealthBridge'));
  let nativeBusy = false;
  async function nativeSync(manual) {
    if (!NATIVE || nativeBusy) return;
    nativeBusy = true;
    try {
      const st = S();
      if (!st.settings.hkAsked) { await hb().requestAccess(); st.settings.hkAsked = true; ctx.save(); }
      const r = await hb().today();
      const parsed = {
        day: CARDIO.dayKey(Date.now()), kcal: Math.round(r.kcal || 0), steps: Math.round(r.steps || 0), minutes: Math.round(r.exercise || 0),
        stand: Math.round(r.stand || 0), rest: Math.round(r.rest || 0), miles: 0,
        workouts: (r.workouts || []).map((w) => ({ type: CARDIO.healthType(w.type), label: w.type, dur: Math.round(w.minutes * 60), kcal: Math.round(w.kcal || 0), miles: w.miles || 0, start: w.start })),
      };
      const res = CARDIO.mergeHealth(st, parsed, U());
      if (r.goals && r.goals.move > 0) st.settings.ringGoals = { move: Math.round(r.goals.move), ex: Math.round(r.goals.exercise), stand: Math.round(r.goals.stand) };
      ctx.save(); ctx.render();
      if (manual) toast(`Synced · ${fmtNum(parsed.kcal)} kcal${res.added ? ` · ${res.added} workout${res.added > 1 ? 's' : ''}` : ''}`);
    } catch (e) {
      if (manual) toast('Couldn’t read Apple Health — allow access in Settings → Health → Data Access');
    } finally { nativeBusy = false; }
  }
  /** Used by the History tab too: write a workout into Health (native) — returns false when not in the iPhone app. */
  async function nativeSave(rec) {
    if (!NATIVE) return false;
    try {
      if (!S().settings.hkAsked) { await hb().requestAccess(); S().settings.hkAsked = true; ctx.save(); }
      await hb().saveWorkout({ type: rec.label || typeName(rec.type), start: rec.date, end: rec.date + rec.dur * 1000, kcal: rec.kcal || 0, meters: rec.dist ? CARDIO.unitToMeters(rec.dist, U()) : 0 });
      toast('Saved to Apple Health'); return true;
    } catch (e) { toast('Couldn’t save to Apple Health'); return 'failed'; }
  }
  if (NATIVE) document.addEventListener('visibilitychange', () => { if (!document.hidden) nativeSync(false); });

  /* ───────── workouts from screenshots (Apple Fitness / Watch summary) ───────── */
  const pad = (n) => String(n).padStart(2, '0');
  const hhmm = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  /** A parsed screenshot → an editable row in the user's units. */
  function shotRow(p, thumb) {
    const now = Date.now(), start = p && p.start ? p.start : now - 30 * 60000;
    let dist = p && p.dist ? p.dist : 0;
    if (dist && p.distUnit && p.distUnit !== du()) dist = p.distUnit === 'km' ? dist / 1.609344 : dist * 1.609344;
    return { ok: !!(p && (p.dur || p.kcal)), label: (p && p.label) || '', type: (p && p.type && CARDIO.TYPE_NAME[p.type] ? p.type : 'other'),
      day: CARDIO.dayKey(start), time: hhmm(start), min: p && p.dur ? Math.round(p.dur / 6) / 10 : '', kcal: p && p.kcal ? p.kcal : '',
      dist: dist ? Math.round(dist * 100) / 100 : '', hr: p && p.hr ? p.hr : 0, thumb: thumb || '', sec: p && p.dur ? p.dur : 0 };
  }
  const ICON_PHOTOS = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4.5 17l5-5 3.5 3.5 2.5-2.5 4 4"/></svg>';
  const ICON_PASTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9.5 4.5V3.5h5v1"/><path d="M9 11h6M9 14.5h6M9 18h3.5"/></svg>';
  const ICON_WATCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6" width="11" height="12" rx="3.5"/><path d="M9 6l.6-2.6h4.8L15 6M9 18l.6 2.6h4.8L15 18"/><path d="M12 9.5V12l1.7 1.2"/></svg>';
  const ICON_CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const PASTE_SUB = 'Copied from Fitness → Share → Copy';
  function sheetShotStart() {
    openSheet('Add a Watch workout', `
      <div class="wi">
        <div class="wi-hero"><span class="wi-ic">${ICON_WATCH}</span><div><h4>Import from Apple Fitness</h4><p>Runs, walks or any Watch workout. You review the numbers before anything is saved.</p></div></div>
        <ol class="wi-flow" aria-label="Steps">
          <li><i>1</i><span>Share</span></li><li><i>2</i><span>Copy</span></li><li><i>3</i><span>Paste</span></li>
        </ol>
        <button class="wi-cta" data-act="cd-shot-clip">${ICON_PASTE}<span><b>Paste workout</b><small>${PASTE_SUB}</small></span>${ICON_CHEV}</button>
        <div class="wi-or"><span>or</span></div>
        <button class="wi-alt" data-act="cd-shot-pick">${ICON_PHOTOS}<span><b>Choose screenshots</b><small>Pick one or more from Photos</small></span>${ICON_CHEV}</button>
        <p class="wi-note">In Fitness, open the workout, tap <b>Share</b> <span aria-hidden="true">⤴︎</span>, then <b>Copy</b>. Back here, tap <b>Paste workout</b> and confirm the small <b>Paste</b> prompt. That prompt is Apple’s privacy check, so apps can’t read your clipboard on their own. Everything is read on your phone.</p>
        <details class="shot-paste"><summary>Paste text manually</summary>
          <p class="muted small">Long-press the text box and choose Paste. It reads automatically.</p>
          <textarea id="shotText" rows="4" placeholder="Outdoor Run&#10;Dec 8, 2026, 6:02–6:38 AM&#10;Workout Time 0:35:12  Distance 3.51MI&#10;Active Calories 412CAL"></textarea>
          <button class="pill on" data-act="cd-shot-text">Read text</button>
        </details>
      </div>`);
  }
  function pickShots() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.style.display = 'none';
    inp.addEventListener('change', () => { const files = [...(inp.files || [])]; inp.remove(); if (files.length) readShots(files); });
    document.body.appendChild(inp); inp.click();
  }
  function shotProgress(i, n, p) {
    const el = document.getElementById('shotProg');
    if (el) el.innerHTML = `Reading screenshot ${i + 1} of ${n}… ${Math.round(p * 100)}%<div class="bar"><i style="width:${Math.round(((i + p) / n) * 100)}%"></i></div>`;
  }
  async function readShots(files) {
    openSheet('Reading screenshots', `<p class="muted small">The first time takes a little longer while the text reader downloads. Nothing leaves your phone.</p><div id="shotProg" class="shotprog">Starting…</div>`);
    const rows = [];
    for (let i = 0; i < files.length; i++) {
      shotProgress(i, files.length, 0);
      try {
        const r = await SHOTS.ocr(files[i], (p) => shotProgress(i, files.length, p));
        rows.push(shotRow(SHOTS.parse(r.text, Date.now(), CARDIO.healthType), r.thumb));
      } catch (e) {
        let th = ''; try { th = SHOTS.thumb(await SHOTS.loadImage(files[i])); } catch (_) { /* not an image */ }
        rows.push({ ...shotRow(null, th), err: e.message || 'Could not read it' });
      }
    }
    ui.shots = (ui.shotsKeep ? ui.shots || [] : []).concat(rows); ui.shotsKeep = false; sheetShots();
  }
  /** An image copied from the Fitness share sheet (or anywhere) → read it like a screenshot. Copied text works too. */
  async function pasteShot() {
    if (!navigator.clipboard) { toast('Pasting isn’t available here — save the image and choose it instead'); return; }
    const tile = document.querySelector('[data-act="cd-shot-clip"]');
    const wait = setTimeout(() => { if (tile) { tile.classList.add('waiting'); tile.querySelector('b').textContent = 'Tap “Paste” above'; tile.querySelector('small').textContent = 'Confirm on the small prompt just over this button'; } }, 250);
    try {
      if (navigator.clipboard.read) {
        const items = await navigator.clipboard.read(), files = [];
        clearTimeout(wait);
        for (const it of items) {
          const type = it.types.find((t) => t.startsWith('image/'));
          if (type) { const blob = await it.getType(type); files.push(new File([blob], 'copied.' + type.split('/')[1], { type })); }
          else if (it.types.includes('text/plain')) { const txt = await (await it.getType('text/plain')).text(); if (txt.trim()) return pasteText(txt); }
        }
        if (files.length) { readShots(files); return; }
      } else if (navigator.clipboard.readText) { const txt = await navigator.clipboard.readText(); if (txt.trim()) return pasteText(txt); }
      toast('Nothing copied — tap Copy in the share sheet first');
    } catch (e) { toast('Nothing pasted — tap Paste on the bubble, or use From Photos'); }
    finally { clearTimeout(wait); if (tile && tile.isConnected) { tile.classList.remove('waiting'); tile.querySelector('b').textContent = 'Paste workout'; tile.querySelector('small').textContent = PASTE_SUB; } }
  }
  function pasteText(txt) {
    const p = SHOTS.parse(txt, Date.now(), CARDIO.healthType);
    if (!p) { toast('Couldn’t find a workout in what you copied'); return; }
    ui.shots = [shotRow(p, '')]; sheetShots();
  }
  /* A long-press → Paste into the text box can carry an image too. */
  if (typeof document !== 'undefined') document.addEventListener('paste', (ev) => {
    if (!ev.target || ev.target.id !== 'shotText') return;
    const pastedText = ev.clipboardData && ev.clipboardData.getData('text/plain');
    if (pastedText && pastedText.trim() && !(ev.clipboardData.files || []).length) { setTimeout(readShotText, 50); return; }
    const files = [...((ev.clipboardData && ev.clipboardData.files) || [])].filter((f) => f.type.startsWith('image/'));
    if (files.length) { ev.preventDefault(); readShots(files); }
  });
  function readShotText() {
    const box = document.getElementById('shotText'), txt = box ? box.value : '';
    const p = SHOTS.parse(txt, Date.now(), CARDIO.healthType);
    if (!p) { toast('Couldn’t find a workout in that text'); return; }
    ui.shots = [shotRow(p, '')]; sheetShots();
  }
  function sheetShots() {
    const rows = ui.shots || [], today = CARDIO.dayKey(Date.now());
    const opts = (cur) => [['Cardio', CARDIO.TYPES.filter((t) => !t.sport)], ['Sports & activities', CARDIO.TYPES.filter((t) => t.sport)]]
      .map(([g, list]) => `<optgroup label="${g}">${list.map((t) => `<option value="${t.id}" ${t.id === cur ? 'selected' : ''}>${t.name}</option>`).join('')}</optgroup>`).join('');
    openSheet(rows.length > 1 ? `Check ${rows.length} workouts` : 'Check the workout', `
      ${rows.length ? '' : '<p class="empty">Nothing left to add.</p>'}
      ${rows.map((r, i) => `<div class="card shotrow" data-i="${i}">
        <div class="row gap">${r.thumb ? `<img class="shotthumb" src="${r.thumb}" alt="">` : ''}
          <div class="grow"><b>${esc(r.label || typeName(r.type))}</b>
            <small class="${r.ok ? 'muted' : 'attn-note'}">${r.err ? esc(r.err) + ' — fill it in below.' : r.ok ? `Read from the screenshot${r.hr ? ` · avg ${r.hr} bpm` : ''}. Fix anything that’s off.` : 'Couldn’t read the numbers — fill them in below.'}</small></div>
          <button class="link danger" data-act="cd-shot-rm" data-i="${i}">Remove</button></div>
        <div class="field"><label>Activity</label><select data-shot="type" data-i="${i}">${opts(r.type)}</select></div>
        <div class="grid2">
          <div class="field"><label>Day</label><input type="date" data-shot="day" data-i="${i}" value="${r.day}" max="${today}"></div>
          <div class="field"><label>Start</label><input type="time" data-shot="time" data-i="${i}" value="${r.time}"></div>
        </div>
        <div class="grid3">
          <div class="field"><label>Minutes</label><input type="number" inputmode="decimal" min="1" data-shot="min" data-i="${i}" value="${r.min}"></div>
          <div class="field"><label>Calories</label><input type="number" inputmode="numeric" min="0" data-shot="kcal" data-i="${i}" value="${r.kcal}" placeholder="auto"></div>
          <div class="field"><label>${du()}</label><input type="number" inputmode="decimal" min="0" step="0.01" data-shot="dist" data-i="${i}" value="${r.dist}" placeholder="—"></div>
        </div>
      </div>`).join('')}
      <div class="row gap wrap">
        ${rows.length ? `<button class="pill on" data-act="cd-shot-save">Save ${rows.length > 1 ? `all ${rows.length}` : 'workout'}</button>` : ''}
        <button class="pill" data-act="cd-shot-pick">Add more screenshots</button>
        <button class="pill" data-act="close-sheet">Cancel</button>
      </div>`);
  }
  function saveShots() {
    const rows = ui.shots || [], list = [];
    for (const r of rows) {
      const min = num(r.min);
      if (!(min > 0)) { toast('Enter the minutes for each workout'); return; }
      const start = new Date(`${r.day}T${r.time || '12:00'}:00`).getTime();
      if (!Number.isFinite(start)) { toast('Check the day and start time'); return; }
      const d = num(r.dist);
      list.push({ type: r.type, label: r.label && CARDIO.healthType(r.label) === r.type ? r.label : '', start, dur: r.sec && Math.abs(r.sec / 60 - min) < 0.1 ? r.sec : Math.round(min * 60),
        kcal: Math.round(num(r.kcal)), miles: d > 0 ? (du() === 'km' ? d / 1.609344 : d) : 0, hr: r.hr || 0, img: r.thumb || '' });
    }
    const res = CARDIO.addWorkouts(S(), list, U(), 'watch');
    ui.shots = null; ctx.save(); closeSheet(); ctx.render();
    toast(res.added ? `Added ${res.added} workout${res.added > 1 ? 's' : ''}${res.dupes ? ` · ${res.dupes} already here` : ''}` : 'Those workouts are already here');
  }

  /* ───────── Apple Health bridge ───────── */
  function importText(text) {
    const parsed = CARDIO.parseHealthLink(text, U());
    if (!parsed) { toast('No Health data found in that text'); return false; }
    const r = CARDIO.mergeHealth(S(), parsed, U());
    ui.awaiting = false;
    ctx.save(); closeSheet(); ctx.render();
    toast(`Synced${parsed.kcal ? ` · ${fmtNum(parsed.kcal)} kcal` : ''}${r.added ? ` · ${r.added} workout${r.added > 1 ? 's' : ''}` : ''}`);
    return true;
  }
  function sheetPaste() {
    openSheet('Paste from Apple Health', `
      <p class="muted">Paste the text your <b>${SYNC_SHORTCUT}</b> Shortcut copied (it starts with <code>#health&amp;kcal=…</code>).</p>
      <textarea id="pasteBox" rows="4" placeholder="#health&kcal=512&steps=8423"></textarea>
      <div class="row gap"><button class="pill on" data-act="cd-paste-go">Import</button><button class="pill" data-act="close-sheet">Cancel</button></div>`);
  }
  function sheetGuide() {
    const url = location.origin + location.pathname;
    openSheet('Apple Health setup', `
      <p class="muted">Web apps can’t read Apple Health directly. Instead, a Shortcut on your iPhone reads it and hands the numbers to this app. Set it up once (about 3 minutes):</p>
      <h3>1 · “${SYNC_SHORTCUT}” — bring Health data in</h3>
      <ol class="guide">
        <li>Open <b>Shortcuts</b> → <b>＋</b> → name it exactly <code>${SYNC_SHORTCUT}</code>.</li>
        <li>Add <b>Find Health Samples</b>: Type <i>Active Energy</i>, Start Date <i>is today</i>. Then <b>Calculate Statistics → Sum</b>. Save it as a variable called <code>kcal</code>.</li>
        <li>Add another <b>Find Health Samples</b> for <i>Steps</i>, today → <b>Calculate Statistics → Sum</b> → variable <code>steps</code>.</li>
        <li>Add a <b>Text</b> action containing:<br><code>#health&amp;kcal=[kcal]&amp;steps=[steps]</code><br>(tap the blue words to insert the variables).</li>
        <li>Add <b>Copy to Clipboard</b>. Allow Health access when asked.</li>
      </ol>
      <h3>Apple Watch / Fitness workouts</h3>
      <p class="muted small">To bring in runs, walks and other workouts your Watch recorded (including ones from earlier days), add these to the same Shortcut, <b>above</b> the Text action that starts with <code>#health</code> (drag them up if needed):</p>
      <ol class="muted small">
        <li>Add <b>Find Health Samples</b>: Type <i>Workouts</i>, <i>Start Date is in the last 14 days</i>.</li>
        <li>Add <b>Repeat with Each</b> (it uses those workouts). Inside the repeat, add a <b>Text</b> action:<br><code>&amp;wtype=[Workout Type]&amp;wmin=[Duration]&amp;wkcal=[Active Energy]&amp;wdist=[Distance]&amp;wstart=[Start Date]</code><br>Tap each blue word to pick it from <i>Repeat Item</i>. Set Duration to <i>minutes</i>, Distance to <i>miles</i>, and Start Date’s format to <i>ISO 8601</i>.</li>
        <li>After <b>End Repeat</b>, add <b>Combine Text</b> (separator: Custom, leave it empty) on <i>Repeat Results</i>.</li>
        <li>In the <code>#health…</code> Text action, add the <i>Combined Text</i> variable to the very end.</li>
      </ol>
      <p class="muted small">Each sync then adds any Watch workouts from the last two weeks on the right day. Ones you already have are skipped, and if you typed a run in by hand that matches, the Watch version replaces it.</p>
      <p class="muted small"><b>Activity rings:</b> add more <b>Find Health Samples</b> for today, each followed by <b>Calculate Statistics → Sum</b>: <i>Exercise Minutes</i>, <i>Apple Stand Hours</i> and <i>Resting Energy</i> (unit kcal). Append <code>&amp;min=[exercise]&amp;stand=[stand]&amp;rest=[rest]</code> to the Text. The Cardio tab then draws your Move, Exercise and Stand rings and the total including resting calories.</p>
      <h3>2 · Sync</h3>
      <p>Tap <b>Sync Apple Health</b> on the Cardio tab. The Shortcut runs and copies your numbers; switch back here and tap <b>Paste from clipboard</b>. Do this whenever you want your total updated.</p>
      <p class="muted small">Prefer one tap? End the Shortcut with <b>Open URL</b> → <code>${esc(url)}#health&amp;kcal=[kcal]&amp;steps=[steps]</code>. That opens in Safari, which keeps its own copy of your data separate from the home-screen app, so use it only if you use the app in Safari.</p>
      <h3>3 · “Will Power Log Workout” — send a workout to Health</h3>
      <ol class="guide">
        <li>New Shortcut named exactly <code>Will Power Log Workout</code>.</li>
        <li><b>Get Dictionary from Input</b> (the app sends JSON: <code>type, minutes, kcal, miles, start, end</code>).</li>
        <li>Add <b>Log Workout</b> and fill its fields from <b>Get Dictionary Value</b> for each key (Duration = <code>minutes</code>, Calories = <code>kcal</code>, Distance = <code>miles</code>).</li>
      </ol>
      <p class="muted small">Then the <b>Send to Health</b> button on any logged session adds it to Apple Fitness. Sessions you send are not double counted in your daily total.</p>
      <p class="muted small">Honest limits: this is a manual hand-off, not automatic background sync — that needs a native iOS app. Also, iPhone suspends web apps when the screen locks, so the live GPS tracker works best with the screen on; for long walks, start a Workout on your Watch/Fitness app and sync afterwards.</p>`);
  }

  async function sendToHealth(id) {
    const rec = (S().cardio || []).find((c) => c.id === id); if (!rec) return;
    if (NATIVE) { if ((await nativeSave(rec)) === true) { rec.sent = true; ctx.save(); ctx.render(); } return; }
    rec.sent = true; ctx.save();
    toast('Sending to Apple Health…');
    ctx.render();
    location.href = CARDIO.sendToHealthUrl(rec, U());
  }

  function bootHash() {
    if (!/^#health/i.test(location.hash)) return;
    const ok = CARDIO.parseHealthLink(location.hash, U());
    if (ok) { CARDIO.mergeHealth(S(), ok, U()); ctx.save(); ui.tab = 'cardio'; setTimeout(() => toast(`Synced from Apple Health${ok.kcal ? ` · ${fmtNum(ok.kcal)} kcal` : ''}`), 300); }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
  }
  function boot() { const L = live(); if (L && L.running) startWatch(); if (NATIVE) nativeSync(false); }

  /* ───────── views ───────── */
  const todayKey = () => CARDIO.dayKey(Date.now());
  function syncNote(d) {
    const st = S(), h = st.health && st.health[todayKey()];
    return h && h.syncedAt ? `Apple Health synced ${timeOf(h.syncedAt)}` : (d.hasHealth ? 'From Apple Health' : 'Not synced with Apple Health yet');
  }

  function todayMini() {
    const d = CARDIO.dailyTotals(S(), todayKey());
    return `<button class="card today mini" data-tab="cardio" aria-label="Open cardio and calories">
      <span><small>Calories burned today</small><b>${fmtNum(d.total)} <i>kcal</i></b></span>
      <span class="r">${d.steps ? `<em>${fmtNum(d.steps)} steps</em>` : ''}<em>${d.sessions} session${d.sessions === 1 ? '' : 's'}</em></span>
    </button>`;
  }

  /** Apple-style activity rings: Move (kcal), Exercise (min), Stand (hours). */
  function ringsHtml(d) {
    const g = Object.assign({ move: 500, ex: 30, stand: 12 }, S().settings.ringGoals || {});
    const exMin = d.exMin || d.minutes;
    const rings = [
      { label: 'Move', val: d.total, goal: g.move, unit: 'kcal', col: '#fa114f' },
      { label: 'Exercise', val: exMin, goal: g.ex, unit: 'min', col: '#92e82a' },
      { label: 'Stand', val: d.stand, goal: g.stand, unit: 'hrs', col: '#1eeaef' },
    ];
    const svg = rings.map((r, i) => {
      const rad = 44 - i * 13, len = 2 * Math.PI * rad, pct = Math.min(1, r.goal ? r.val / r.goal : 0);
      return `<circle cx="50" cy="50" r="${rad}" fill="none" stroke="${r.col}" stroke-opacity=".2" stroke-width="9"/>
        <circle cx="50" cy="50" r="${rad}" fill="none" stroke="${r.col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(len * pct).toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 50 50)"/>`;
    }).join('');
    return `<div class="rings">
      <svg viewBox="0 0 100 100" role="img" aria-label="Activity rings: ${rings.map((r) => `${r.label} ${fmtNum(r.val)} of ${r.goal} ${r.unit}`).join(', ')}">${svg}</svg>
      <ul>${rings.map((r) => `<li style="--c:${r.col}"><b>${fmtNum(r.val)}<small>/${r.goal} ${r.unit}</small></b><span>${r.label}</span></li>`).join('')}</ul>
    </div>
    <button class="link" data-act="ring-goals">Edit ring goals</button>`;
  }

  function todayCard() {
    const d = CARDIO.dailyTotals(S(), todayKey());
    const parts = [];
    if (d.healthKcal) parts.push(`${fmtNum(d.healthKcal)} from Apple Health`);
    if (d.extra) parts.push(`${fmtNum(d.extra)} logged here`);
    return `<section class="card today">
      <small>Calories burned today</small>
      <div class="big"><b>${fmtNum(d.total)}</b><i>kcal</i></div>
      <p class="muted small">${parts.length ? parts.join(' + ') : NATIVE ? 'Nothing yet — sync Apple Health or start a session.' : 'Nothing logged yet today. Start a session below or finish a workout.'}</p>
      ${d.rest ? `<p class="muted small">Total burned incl. resting: <b>${fmtNum(d.total + d.rest)} kcal</b> (${fmtNum(d.total)} active + ${fmtNum(d.rest)} resting)</p>` : ''}
      ${NATIVE ? ringsHtml(d) : ''}
      <div class="row gap wrap stats-line">
        ${NATIVE || d.steps ? `<span><b>${d.steps ? fmtNum(d.steps) : '–'}</b> steps</span>` : ''}
        <span><b>${d.exMin || d.minutes}</b> active min</span>
        <span><b>${d.sessions}</b> session${d.sessions === 1 ? '' : 's'}</span>
      </div>
      ${NATIVE ? `<p class="muted small">${syncNote(d)}</p>` : ''}
    </section>`;
  }

  function weekBars() {
    const days = CARDIO.lastDays(S(), 7), max = Math.max(1, ...days.map((x) => x.total));
    return `<section class="card"><h2>Last 7 days</h2>
      <div class="bars" role="img" aria-label="Calories burned per day, last 7 days">${days.map((x, i) => {
        const dt = new Date(x.key + 'T12:00:00');
        return `<div class="bar ${i === 6 ? 'now' : ''}"><small>${x.total ? fmtNum(x.total) : ''}</small><span style="height:${Math.max(3, (x.total / max) * 100)}%"></span><em>${dt.toLocaleDateString(undefined, { weekday: 'narrow' })}</em></div>`;
      }).join('')}</div></section>`;
  }

  function livePanel(L) {
    const s = liveStats(L);
    return `<section class="card livecard">
      <div class="row between"><h2>${typeName(L.type)}</h2><small id="lvGps" class="badge">${!L.gps ? 'GPS off — time only' : !L.running ? 'Paused' : 'Searching for GPS…'}</small></div>
      <div class="lv-time" id="lvTime">${fmtClock(s.sec)}</div>
      <div class="lv-grid">
        <div><b id="lvDist">${L.gps || L.dist ? fmtDist(L.dist) : '–'}</b><small>${du()}</small></div>
        <div><b id="lvPace">${L.gps || L.dist ? fmtPace(L.dist, s.sec) : '–'}</b><small>min/${du()}</small></div>
        <div><b id="lvKcal">${fmtNum(s.kcal)}</b><small>kcal</small></div>
      </div>
      <div class="row gap wrap">
        ${L.running ? '<button class="pill" data-act="cd-pause">Pause</button>' : '<button class="pill on" data-act="cd-resume">Resume</button>'}
        <button class="pill on" data-act="cd-finish">Finish</button>
      </div>
    </section>`;
  }

  function startPanel() {
    const t = CARDIO.TYPES.find((x) => x.id === ui.ctype) || CARDIO.TYPES[0];
    return `<section class="card">
      <h2>Start a session</h2>
      <div class="pills">${CARDIO.TYPES.filter((x) => !x.sport || x.id === ui.ctype).map((x) => `<button class="pill ${x.id === ui.ctype ? 'on' : ''}" data-act="cd-type" data-v="${x.id}">${x.name}</button>`).join('')}</div>
      ${t.gps ? `<label class="toggle"><input type="checkbox" id="gpsToggle" ${ui.cgps ? 'checked' : ''}> <span>Track distance with GPS (keep the screen on)</span></label>` : ''}
      <div class="row gap wrap"><button class="pill on big" data-act="cd-start">Start ${t.name.toLowerCase()}</button><button class="pill" data-act="cd-manual">＋ Log a past session</button></div>
      ${NATIVE ? '' : '<button class="link shotlink" data-act="cd-shots">Add a workout from a screenshot</button>'}
    </section>`;
  }

  /* Web apps can't read Apple Health, so this panel (and the rings) only show inside the iPhone app. */
  function healthPanel() {
    if (!NATIVE) return '';
    const st = S(), at = st.healthSyncedAt;
    return `<section class="card">
      <h2>Apple Health</h2>
      <p class="muted small">${NATIVE ? 'Reads your calories, steps, workouts and activity rings straight from Apple Health. It also refreshes whenever you open the app.' : 'Pull in walks and workouts you didn’t log here — plus your day’s total calories and steps — with a one-time Shortcut.'}</p>
      <div class="row gap wrap">
        <button class="pill on" data-act="cd-sync">Sync Apple Health</button>
        <button class="pill" data-act="cd-shots">Add from screenshot</button>
        ${NATIVE ? '' : `<button class="pill ${ui.awaiting ? 'on attn' : ''}" data-act="cd-paste">Paste from clipboard</button>
        <button class="pill ghost" data-act="cd-guide">Setup guide</button>`}
      </div>
      ${ui.awaiting ? '<p class="small attn-note">Back from Shortcuts? Tap <b>Paste from clipboard</b> to import.</p>' : ''}
      <p class="muted small">${at ? `Last synced ${fmtDate(at)} ${timeOf(at)}` : 'Never synced'}</p>
    </section>`;
  }

  function recentList() {
    const list = (S().cardio || []).slice(0, 25);
    if (!list.length) return '';
    return `<section class="card"><h2>Recent cardio</h2>${list.map((c) => `
      <div class="citem">
        <div>${c.img ? `<img class="cthumb" src="${c.img}" alt="">` : ''}<b>${esc(c.label || typeName(c.type))}</b>${c.source === 'health' ? ' <span class="badge">Apple Health</span>' : c.source === 'watch' ? ' <span class="badge">Screenshot</span>' : c.sent ? ' <span class="badge">In Health</span>' : ''}
          <small>${fmtDate(c.date)} · ${fmtClock(c.dur)}${c.dist ? ` · ${c.dist} ${du()}` : ''}</small></div>
        <div class="r"><b>${fmtNum(c.kcal || 0)}</b><small>kcal</small></div>
        <div class="acts">
          ${NATIVE && c.source !== 'health' && c.source !== 'watch' && !c.sent ? `<button class="link" data-act="cd-send" data-id="${c.id}">Send to Health</button>` : ''}
          <button class="link danger" data-act="cd-del" data-id="${c.id}">Delete</button>
        </div>
      </div>`).join('')}</section>`;
  }

  function targetCard() {
    const w = BODY.cardioWeek(S());
    return `<section class="card"><div class="row between"><h2>Weekly cardio</h2><small class="muted">${w.done} / ${w.target} min</small></div>
      <div class="meter" role="progressbar" aria-valuenow="${w.done}" aria-valuemax="${w.target}"><span style="width:${w.pct}%"></span></div>
      <p class="muted small">${w.focus ? `Target for “${esc(w.focus.name)}”. Change it in Me → You.` : 'General health target. Pick your goals in Me to tailor it.'}</p></section>`;
  }
  function modeSwitch() {
    return `<div class="seg modes" role="group" aria-label="Workout type"><button data-act="cd-mode" data-v="strength" class="${ui.trainMode !== 'cardio' ? 'on' : ''}">Strength</button><button data-act="cd-mode" data-v="cardio" class="${ui.trainMode === 'cardio' ? 'on' : ''}">Cardio</button></div>`;
  }
  function liveBanner() {
    const L = live(); if (!L) return '';
    return `<button class="card today mini live" data-act="cd-mode" data-v="cardio"><span><small>${typeName(L.type)} in progress${L.running ? '' : ' (paused)'}</small><b id="lvMini">${fmtClock(elapsed(L))}</b></span><span class="r"><em>Tap to open</em></span></button>`;
  }
  function trainView() {
    const L = live();
    return `${todayCard()}${L ? livePanel(L) : startPanel()}${targetCard()}
      <p class="muted small pad">${NATIVE ? 'Apple Health sync, history' : 'History'} and body-weight settings are on the Cardio tab.</p>`;
  }

  function view() {
    const L = live(), w = S().settings.weight || (U() === 'kg' ? 75 : 165);
    return `<div class="row between head"><h2>Cardio</h2></div>
      ${todayCard()}
      ${L ? livePanel(L) : startPanel()}
      ${targetCard()}
      ${healthPanel()}
      ${weekBars()}
      ${recentList()}
      <section class="card"><h2>Calorie estimate</h2>
        <div class="field"><label for="cdWeight">Your body weight (${U()})</label><input id="cdWeight" type="number" inputmode="decimal" min="30" value="${w}"></div>
        <p class="muted small">Used to estimate calories for sessions logged here (activity intensity × weight × time).${NATIVE ? ' Apple Health totals use your watch’s own numbers.' : ''}</p>
      </section>`;
  }

  /* ───────── events from app.js ───────── */
  function act(a, t) {
    switch (a) {
      case 'cd-mode': ui.trainMode = t.dataset.v; ui.tab = 'train'; ctx.render(); window.scrollTo(0, 0); return true;
      case 'cd-type': ui.ctype = t.dataset.v; ctx.render(); return true;
      case 'cd-start': start(); return true;
      case 'cd-pause': pause(); return true;
      case 'cd-resume': resume(); return true;
      case 'cd-finish': finish(); return true;
      case 'cd-discard':
        if (confirm('Discard this session?')) { S().cardioLive = null; stopWatch(); ctx.save(); closeSheet(); ctx.render(); }
        return true;
      case 'cd-manual-sport': ui.cdraft = { type: 'golf', min: 60, dist: 0, kcal: 0, kedit: false, live: false }; ui.cdraft.kcal = estimate(ui.cdraft); sheetLog(); return true;
      case 'cd-manual': ui.cdraft = { type: ui.ctype, min: 30, dist: 0, kcal: 0, kedit: false, live: false }; ui.cdraft.kcal = estimate(ui.cdraft); sheetLog(); return true;
      case 'cd-save': saveLog(); return true;
      case 'cd-save-more': saveLog(true); return true;
      case 'ring-goals': {
        const g = Object.assign({ move: 500, ex: 30, stand: 12 }, S().settings.ringGoals || {});
        const v = prompt('Ring goals: Move kcal, Exercise min, Stand hours', `${g.move}, ${g.ex}, ${g.stand}`);
        if (v) { const [m, e, s] = v.split(/[ ,]+/).map(Number); if (m > 0 && e > 0 && s > 0) { S().settings.ringGoals = { move: m, ex: e, stand: s }; ctx.save(); ctx.render(); } else toast('Enter three numbers, e.g. 500, 30, 12'); }
        return true;
      }
      case 'cd-del':
        if (confirm('Delete this entry?')) { S().cardio = S().cardio.filter((c) => c.id !== t.dataset.id); ctx.save(); ctx.render(); }
        return true;
      case 'cd-send': sendToHealth(t.dataset.id); return true;
      case 'cd-sync': if (NATIVE) { nativeSync(true); return true; } ui.awaiting = true; ctx.render(); location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(SYNC_SHORTCUT)}`; return true;
      case 'cd-paste':
        if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then((x) => { if (!importText(x)) sheetPaste(); }).catch(sheetPaste);
        else sheetPaste();
        return true;
      case 'cd-paste-go': importText(document.getElementById('pasteBox').value); return true;
      case 'cd-guide': sheetGuide(); return true;
      case 'cd-shots': sheetShotStart(); return true;
      case 'cd-shot-pick': ui.shotsKeep = !!(ui.shots && ui.shots.length && document.querySelector('.shotrow')); pickShots(); return true;
      case 'cd-shot-text': readShotText(); return true;
      case 'cd-shot-clip': pasteShot(); return true;
      case 'cd-shot-rm': (ui.shots || []).splice(+t.dataset.i, 1); sheetShots(); return true;
      case 'cd-shot-save': saveShots(); return true;
      default: return false;
    }
  }
  function input(t) {
    if (t.dataset && t.dataset.shot && ui.shots) { const r = ui.shots[+t.dataset.i]; if (r) r[t.dataset.shot] = t.value; return true; }
    const d = ui.cdraft;
    if (!d || !t.id || t.id.slice(0, 2) !== 'cl') return false;
    if (t.id === 'clKcal') { d.kedit = true; return true; }
    if (t.id === 'clType') d.type = t.value;
    if (t.id === 'clMin') d.min = num(t.value);
    if (t.id === 'clDist') d.dist = num(t.value);
    if (!d.kedit && t.id !== 'clDate') { d.kcal = estimate(d); document.getElementById('clKcal').value = d.kcal; }
    return true;
  }
  function change(t) {
    if (t.id === 'gpsToggle') { ui.cgps = t.checked; return true; }
    if (t.id === 'cdWeight') { const v = num(t.value); if (v >= 30) { S().settings.weight = v; ctx.save(); } return true; }
    if (t.id === 'clType') { input(t); return true; }
    if (t.dataset && t.dataset.shot) { input(t); return true; }
    return false;
  }

  return { native: NATIVE, nativeSave, view, trainView, modeSwitch, liveBanner, todayMini, todayCard, act, input, change, bootHash, boot };
};
