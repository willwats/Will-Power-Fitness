/* Will Power Fitness — guided setup: goals first, then place, week, body. Opens on first launch and from Me → Your goals. */
const WPS = (ctx) => {
  const { esc, num, ui } = ctx;
  const S = () => ctx.state();
  const STEPS = ['goals', 'place', 'week', 'you', 'ready'];
  const el = () => document.getElementById('setup');
  const main = (d) => GOALWO.get(d.goals[0]);

  /** The nutrition / cardio focus that matches the goals ('' = leave as it is). */
  function focusFor(goals) {
    const lean = goals.includes('loseweight') || goals.includes('flatbelly');
    if (lean && goals.includes('muscle')) return 'recomp';
    return { loseweight: 'cut', flatbelly: 'cut', muscle: 'bulk', strong: 'strength', stamina: 'athletic' }[goals[0]] || '';
  }

  function open(step) {
    const st = S(), b = st.body || {}, plan = PLAN.getPlan(st), ft = BODY.ftIn(b.heightCm || 0);
    ui.setup = {
      step: Math.max(0, STEPS.indexOf(step || 'goals')), goals: (st.goals || []).slice(), name: st.name || '',
      place: st.activeProfile, days: plan.days.slice(), min: GOALWO.LENGTHS.includes(st.settings.gwMin) ? st.settings.gwMin : 30, level: st.settings.level,
      units: st.settings.units, cm: b.heightCm || 0, ft: b.heightCm ? ft.ft : '', inch: b.heightCm ? ft.inch : '', w: st.settings.weight || 0, ideal: b.ideal || 0,
    };
    el().hidden = false; document.body.classList.add('lock'); draw();
  }
  function close() { el().hidden = true; document.body.classList.remove('lock'); ui.setup = null; }

  const seg = (key, cur, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-act="su-${key}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const cmOf = (d) => (d.units === 'kg' ? Math.round(d.cm || 0) : BODY.cmFrom(d.ft, d.inch));
  function bodyNotes(d) {
    const p = BODY.plan({ heightCm: cmOf(d), ideal: d.ideal, focus: '' }, d.w, d.units), out = p.notes.slice();
    if (p.bmi && p.bmi < 18.5 && focusFor(d.goals) === 'cut') out.unshift('Your weight is already low for your height, so losing more isn’t a good target. Talk to a doctor first. Your workouts will still work for strength.');
    return out.map((n) => `<p class="attn-note">${esc(n)}</p>`).join('');
  }

  const VIEW = {
    goals: (d) => `<h2>What do you want to work on?</h2><p class="muted"><b>Select all that apply.</b> Your workouts take turns between them, starting with your first pick.</p>
      <div class="su-goals">${GOALWO.PLANS.map((p) => { const k = d.goals.indexOf(p.id); return `<button class="su-goal ${k >= 0 ? 'on' : ''}" style="--gc:${p.color}" data-act="su-goal" data-v="${p.id}" aria-pressed="${k >= 0}">${ctx.icon(p)}<span><b>${esc(p.name)}</b><small>${k === 0 && d.goals.length > 1 ? 'Main goal · ' : ''}${esc(p.short)}</small></span><i>${k >= 0 ? '✓' : ''}</i></button>`; }).join('')}</div>`,
    place: (d) => `<h2>Where do you train most?</h2><p class="muted">Workouts only use gear you have there. You can switch any time from the top of the screen.</p>
      <div class="su-list">${S().profiles.map((p) => `<button class="su-row ${d.place === p.id ? 'on' : ''}" data-act="su-place" data-v="${p.id}" aria-pressed="${d.place === p.id}"><span><b>${esc(p.name)}</b><small>${p.equipment.length ? `${p.equipment.length} pieces of gear` : 'Bodyweight only'} · ${ctx.unlocked(p.equipment)} exercises</small></span><i></i></button>`).join('')}</div>
      <p class="su-lab">Or add a new place</p>
      <div class="pills">${ctx.presets.map(([id, l]) => `<button class="pill ${d.place === 'new:' + id ? 'on' : ''}" data-act="su-place" data-v="new:${id}" aria-pressed="${d.place === 'new:' + id}">${esc(l)}</button>`).join('')}</div>`,
    week: (d) => `<h2>Plan your week</h2><p class="muted">Two to four days is plenty to see progress.</p>
      <p class="su-lab">Training days</p>
      <div class="su-days">${PLAN.DOW.map((x, i) => `<button class="${d.days[i] ? 'on' : ''}" data-act="su-day" data-v="${i}" aria-pressed="${!!d.days[i]}">${x}</button>`).join('')}</div>
      <p class="su-lab">Time per workout</p>${seg('min', d.min, GOALWO.LENGTHS.map((m) => [m, `${m} min`]))}
      <p class="su-lab">Experience</p>${seg('level', d.level, [['beginner', 'New'], ['intermediate', 'Some'], ['advanced', 'A lot']])}`,
    you: (d) => `<h2>About you</h2><p class="muted">Optional. Used for calorie, protein and cardio targets, and it stays on this phone.</p>
      <div class="field"><label for="suName">First name</label><input id="suName" maxlength="24" autocomplete="given-name" value="${esc(d.name)}"></div>
      ${seg('units', d.units, [['lb', 'lb · ft'], ['kg', 'kg · cm']])}
      ${d.units === 'kg' ? `<div class="field"><label for="suCm">Height (cm)</label><input id="suCm" type="number" inputmode="decimal" value="${d.cm || ''}"></div>`
        : `<div class="grid2"><div class="field"><label for="suFt">Height (ft)</label><input id="suFt" type="number" inputmode="numeric" value="${d.ft}"></div><div class="field"><label for="suIn">Inches</label><input id="suIn" type="number" inputmode="numeric" value="${d.inch}"></div></div>`}
      <div class="grid2"><div class="field"><label for="suW">Weight now (${d.units})</label><input id="suW" type="number" inputmode="decimal" value="${d.w || ''}"></div>
      <div class="field"><label for="suIdeal">Goal weight (${d.units})</label><input id="suIdeal" type="number" inputmode="decimal" value="${d.ideal || ''}"></div></div>
      <div id="suNotes">${bodyNotes(d)}</div>`,
    ready: (d) => {
      const place = placeName(d), days = PLAN.DOW.filter((_, i) => d.days[i]), n = days.length;
      return `<h2>${d.name ? `${esc(d.name)}, you’re set` : 'You’re set'}</h2><p class="muted">Here’s your plan. Change it any time in Me.</p>
      <div class="su-sum">${d.goals.map((id, k) => { const p = GOALWO.get(id); return `<div style="--gc:${p.color}">${ctx.icon(p)}<span><b>${esc(p.name)}</b><small>${k ? 'Takes turns with your main goal' : 'Main goal'}</small></span></div>`; }).join('')}</div>
      <dl class="su-dl"><dt>Days</dt><dd>${days.join(', ')} (${n} a week)</dd><dt>Workouts</dt><dd>${d.min} minutes</dd><dt>Place</dt><dd>${esc(place)}</dd></dl>
      <p class="muted small">${esc(main(d).note)}</p>`;
    },
  };
  const placeName = (d) => (d.place.startsWith('new:') ? (ctx.presets.find((x) => 'new:' + x[0] === d.place) || [])[1] : (S().profiles.find((p) => p.id === d.place) || {}).name) || '';
  const ok = (d) => ({ goals: d.goals.length > 0, week: d.days.some(Boolean) }[STEPS[d.step]] !== false);

  function draw(keep) {
    const d = ui.setup, id = STEPS[d.step], y = keep ? el().querySelector('.su-body').scrollTop : 0, last = d.step === STEPS.length - 1;
    el().innerHTML = `<div class="su-in"><header>${d.step ? '<button class="su-back" data-act="su-back" aria-label="Back">‹</button>' : '<span></span>'}
        <div class="su-prog" role="progressbar" aria-label="Setup progress" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${d.step + 1}">${STEPS.map((_, k) => `<i class="${k <= d.step ? 'on' : ''}"></i>`).join('')}</div>
        <button class="link" data-act="su-skip">${(S().goals || []).length ? 'Close' : 'Not now'}</button></header>
      <div class="su-body ${keep ? '' : 'enter'}">${VIEW[id](d)}</div>
      <footer>${last ? '<button class="primary big" data-act="su-done" data-v="go">See today’s workout</button><button class="link" data-act="su-done">Go to home</button>'
        : `<button class="primary big" data-act="su-next" ${ok(d) ? '' : 'disabled'}>${id === 'goals' && !d.goals.length ? 'Pick at least one goal' : id === 'week' && !ok(d) ? 'Pick at least one day' : id === 'goals' ? `Continue with ${d.goals.length} goal${d.goals.length > 1 ? 's' : ''}` : 'Continue'}</button>`}</footer></div>`;
    el().querySelector('.su-body').scrollTop = y;
  }

  function finish(go) {
    const d = ui.setup, st = S(), prev = (st.goals || []).join(), p = main(d); if (!p) return;
    st.goals = d.goals.slice(); st.name = d.name.trim(); st.setup = { done: Date.now() };
    if (d.place.startsWith('new:')) ctx.addPlace(d.place.slice(4)); else st.activeProfile = d.place;
    st.plan = { ...PLAN.getPlan(st), days: d.days.slice(), split: 'goals', set: true };
    Object.assign(st.settings, { gwMin: d.min, level: d.level, units: d.units, goal: prev === st.goals.join() ? st.settings.goal : p.goal });
    if (d.w > 0) st.settings.weight = d.w;
    const b = st.body || {}, cm = cmOf(d);
    let focus = prev === st.goals.join() ? b.focus || '' : focusFor(d.goals) || b.focus || '';
    if (focus === 'cut' && BODY.bmi(cm, BODY.kgOf(d.w, d.units)) > 0 && BODY.bmi(cm, BODY.kgOf(d.w, d.units)) < 18.5) focus = '';
    st.body = { ...b, heightCm: cm > 0 ? cm : 0, ideal: d.ideal > 0 ? d.ideal : 0, focus, set: true };
    close(); ctx.save(); ctx.done(go);
  }

  function act(a, t) {
    if (a === 'su-open') { open(t.dataset.v); return true; }
    const d = ui.setup, v = t.dataset.v; if (!d || a.slice(0, 3) !== 'su-') return false;
    switch (a) {
      case 'su-goal': { const k = d.goals.indexOf(v); if (k >= 0) d.goals.splice(k, 1); else d.goals.push(v); draw(true); break; }
      case 'su-place': d.place = v; draw(true); break;
      case 'su-day': d.days[+v] = !d.days[+v]; draw(true); break;
      case 'su-min': d.min = +v; draw(true); break;
      case 'su-level': d.level = v; draw(true); break;
      case 'su-units': if (v !== d.units) {
        const cm = cmOf(d), cv = (n) => (v === 'kg' ? Math.round(n * 4.5359) / 10 : Math.round(n / 0.45359)), x = BODY.ftIn(cm);
        d.units = v; d.cm = cm; d.ft = cm ? x.ft : ''; d.inch = cm ? x.inch : ''; d.w = cv(d.w); d.ideal = cv(d.ideal); draw(true);
      } break;
      case 'su-next': if (ok(d)) { d.step++; draw(); } break;
      case 'su-back': d.step = Math.max(0, d.step - 1); draw(); break;
      case 'su-skip': if (!(S().setup || {}).done) S().setup = { skipped: Date.now() }; close(); ctx.save(); ctx.render(); break;
      case 'su-done': finish(v === 'go'); break;
      default: return false;
    }
    return true;
  }
  function input(t) {
    const d = ui.setup; if (!d || !t.id || t.id.slice(0, 2) !== 'su') return false;
    if (t.id === 'suName') d.name = t.value;
    const map = { suFt: 'ft', suIn: 'inch', suCm: 'cm', suW: 'w', suIdeal: 'ideal' };
    if (map[t.id]) { d[map[t.id]] = num(t.value); const n = document.getElementById('suNotes'); if (n) n.innerHTML = bodyNotes(d); }
    return true;
  }
  const wanted = () => !S().setup && !(S().goals || []).length && !S().current;
  return { open, close, act, input, wanted, focusFor };
};
