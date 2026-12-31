/* Will Power Fitness — goal workouts: pick a goal (lose weight, flatter belly …) and get a ready session (pure logic, no DOM).
 *
 * POOLS   movement → exercises that do that job, best first; bodyweight choices sit last so every profile gets something.
 * PLANS   each goal has sessions that take turns. A block is one movement, or [a, b] for a superset.
 *         Blocks are in priority order: a short session keeps the first ones, a long one uses them all.
 */
const GOALWO = (() => {
  const L = (s) => s.trim().split(/\s+/);
  const POOLS = {
    squat: L('goblet-squat leg-press cable-goblet-squat dumbbell-squat kettlebell-front-squat trx-squat stability-ball-wall-squat band-squat bodyweight-squat'),
    heavySquat: L('barbell-back-squat leg-press smith-machine-squat goblet-squat cable-goblet-squat dumbbell-bulgarian-split-squat trx-single-leg-squat bulgarian-split-squat split-squat'),
    lunge: L('reverse-dumbbell-lunge dumbbell-step-up dumbbell-walking-lunge cable-reverse-lunge trx-suspended-lunge step-up reverse-lunge walking-lunge side-lunge'),
    hinge: L('dumbbell-romanian-deadlift cable-pull-through cable-romanian-deadlift kettlebell-swing romanian-deadlift stability-ball-leg-curl band-good-morning single-leg-romanian-deadlift hamstring-walkout'),
    heavyHinge: L('deadlift romanian-deadlift dumbbell-romanian-deadlift cable-romanian-deadlift weighted-single-leg-rdl trx-hamstring-curl band-good-morning single-leg-romanian-deadlift'),
    glute: L('dumbbell-hip-thrust cable-pull-through banded-glute-bridge stability-ball-glute-bridge dumbbell-frog-pump single-leg-glute-bridge glute-bridge'),
    push: L('dumbbell-bench-press cable-chest-press machine-chest-press dumbbell-floor-press trx-chest-press parallette-push-up band-chest-press push-up'),
    heavyPush: L('barbell-bench-press dumbbell-bench-press machine-chest-press cable-chest-press dumbbell-floor-press parallette-push-up decline-push-up push-up'),
    fly: L('incline-dumbbell-press low-to-high-cable-fly cable-crossover pec-deck-fly dumbbell-fly trx-chest-fly band-chest-fly floor-fly push-up'),
    press: L('dumbbell-shoulder-press seated-dumbbell-press half-kneeling-cable-press machine-shoulder-press standing-cable-shoulder-press band-overhead-press parallette-pike-push-up pike-push-up'),
    heavyPress: L('barbell-overhead-press seated-dumbbell-press dumbbell-shoulder-press standing-cable-shoulder-press machine-shoulder-press band-overhead-press pike-push-up'),
    row: L('one-arm-dumbbell-row seated-cable-row standing-cable-row single-arm-cable-row trx-row kettlebell-row band-row prone-y-t-w-raise superman'),
    heavyRow: L('barbell-bent-over-row chest-supported-dumbbell-row seated-cable-row one-arm-dumbbell-row trx-single-arm-row band-row superman'),
    pulldown: L('lat-pulldown half-kneeling-cable-pulldown one-arm-lat-pulldown neutral-grip-pull-up single-arm-cable-pulldown band-assisted-pull-up trx-row band-row superman'),
    sideDelt: L('dumbbell-lateral-raise single-arm-cable-lateral-raise cable-lateral-raise band-lateral-raise pike-push-up'),
    rearDelt: L('face-pull reverse-cable-fly rear-delt-dumbbell-fly trx-face-pull reverse-pec-deck band-face-pull band-pull-apart prone-y-t-w-raise'),
    biceps: L('dumbbell-curl cable-curl hammer-curl ez-bar-curl trx-biceps-curl band-curl'),
    triceps: L('rope-triceps-pushdown triceps-pushdown overhead-dumbbell-extension dumbbell-skull-crusher trx-triceps-extension band-pushdown close-grip-push-up'),
    calves: L('dumbbell-calf-raise seated-calf-raise step-calf-raise single-leg-calf-raise standing-calf-raise'),
    engine: L('kettlebell-swing medicine-ball-slam trx-mountain-climber mountain-climber jump-squat'),
    brace: L('plank stability-ball-plank trx-plank dead-bug stability-ball-dead-bug plank-with-shoulder-taps bird-dog'),
    lowerAbs: L('reverse-crunch trx-knee-tuck stability-ball-knee-tuck hanging-knee-raise lying-leg-raise bench-leg-raise lying-scissor-kicks flutter-kicks'),
    upperAbs: L('cable-kneeling-crunch cable-crunch stability-ball-crunch standing-cable-crunch crunch sit-up'),
    obliques: L('half-kneeling-cable-chop cable-woodchop bicycle-crunch band-woodchop side-plank russian-twist oblique-crunch'),
    antiRotate: L('pallof-press cable-anti-rotation-hold suitcase-carry side-plank bird-dog'),
    upperBack: L('band-pull-apart cable-rear-delt-row dumbbell-rear-delt-row trx-y-raise prone-y-t-w-raise'),
    lowBack: L('stability-ball-back-extension floor-back-extension bird-dog superman'),
  };

  const PLANS = [
    { id: 'loseweight', name: 'Lose weight', color: '#ff6a2b', path: 'M12 3c.6 3.800 5.500 5.600 5.500 11a5.500 5.500 0 0 1-11 0c0-2.200 1-3.700 2.300-4.900.2 1.700.9 2.600 1.900 3C10.400 9 10.600 5.600 12 3z', goal: 'endurance', sets: 3, reps: '12-15', hold: '30-45', rest: 45,
      short: 'Full-body circuits, short rests',
      blurb: 'Full-body supersets with short rests. You use a lot of muscle in a little time, and lifting helps you keep it while the weight comes off.',
      note: 'Food does most of the work for weight loss. Pair this with a small calorie deficit and regular walks.',
      finish: 'a 10–20 minute brisk walk',
      sessions: [
        ['Circuit A', [['squat', 'row'], ['push', 'hinge'], ['engine', 'brace'], ['press', 'lunge'], ['obliques', 'glute']]],
        ['Circuit B', [['lunge', 'press'], ['hinge', 'pulldown'], ['engine', 'lowerAbs'], ['push', 'squat'], ['row', 'antiRotate']]],
      ] },
    { id: 'flatbelly', name: 'Flatter belly', color: '#12b5a5', path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.900v.2', goal: 'endurance', sets: 3, reps: '12-15', hold: '30-45', rest: 40,
      short: 'Core work plus big moves',
      blurb: 'Each pair puts a big move next to a core move, covering deep core, lower abs, upper abs and obliques.',
      note: 'Ab moves make your core stronger, but they can’t choose where fat comes off. A flatter belly comes from losing fat overall, so use this alongside Lose weight, walks and your food.',
      finish: 'a 10–20 minute brisk walk',
      sessions: [
        ['Core A', [['squat', 'brace'], ['row', 'lowerAbs'], ['glute', 'obliques'], ['push', 'upperAbs'], ['engine', 'antiRotate']]],
        ['Core B', [['lunge', 'lowerAbs'], ['push', 'antiRotate'], ['hinge', 'upperAbs'], ['pulldown', 'obliques'], ['engine', 'brace']]],
      ] },
    { id: 'muscle', name: 'Build muscle', color: '#4b8bff', path: 'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12', goal: 'hypertrophy', sets: 3, reps: '8-12', hold: '30-45', rest: 75,
      short: 'Upper and lower days',
      blurb: 'Moderate weights for 8–12 reps, alternating an upper-body day and a lower-body day.',
      note: 'Stop a rep or two before you’d fail, and add weight when you hit 12 on every set.',
      sessions: [
        ['Upper', ['push', 'row', 'press', 'pulldown', 'fly', 'biceps', 'triceps', 'sideDelt']],
        ['Lower', ['heavySquat', 'hinge', 'lunge', 'glute', 'calves', 'lowerAbs', 'brace']],
      ] },
    { id: 'strong', name: 'Get stronger', color: '#ef4b63', path: 'M5 20v-5M12 20V10M19 20V4', goal: 'strength', sets: 4, reps: '5', lightReps: '8-10', hold: '30-45', rest: 150, lightRest: 75,
      short: 'Heavy lifts, long rests',
      blurb: 'Heavy sets of 5 on the big lifts with long rests, then a little support work.',
      note: 'Take the full rest between heavy sets. Keep every rep clean before adding weight.',
      sessions: [
        ['Squat & press day', ['heavySquat', 'heavyPush', 'heavyRow', 'brace', 'glute', 'triceps']],
        ['Hinge & pull day', ['heavyHinge', 'heavyPress', 'pulldown', 'antiRotate', 'lunge', 'biceps']],
      ] },
    { id: 'stamina', name: 'Better stamina', color: '#e2a10e', path: 'M13 3 5 13.500h6L10.500 21 19 10.500h-6z', goal: 'endurance', sets: 3, reps: '15-20', hold: '40-60', rest: 30,
      short: 'High reps, little rest',
      blurb: 'Light weights, 15–20 reps and very short rests to keep your heart rate up.',
      note: 'Go lighter than usual. You should be breathing hard but still able to keep good form.',
      finish: '10 minutes of easy cardio',
      sessions: [
        ['Engine A', [['engine', 'squat'], ['push', 'row'], ['lunge', 'brace'], ['press', 'glute'], ['lowerAbs', 'hinge']]],
        ['Engine B', [['engine', 'lunge'], ['pulldown', 'press'], ['squat', 'obliques'], ['hinge', 'push'], ['row', 'brace']]],
      ] },
    { id: 'posture', name: 'Better posture', color: '#3fae5e', path: 'M12 3.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10.500V16M7.500 11h9M9.500 21l2.500-5 2.500 5', goal: 'endurance', sets: 3, reps: '12-15', hold: '30-45', rest: 45,
      short: 'Upper back, glutes and core',
      blurb: 'Upper back, rear shoulders, glutes and deep core: the muscles that hold you upright. Good after a day at a desk.',
      note: 'Keep the weight light and pause for a second at the end of each rep.',
      sessions: [
        ['Upright A', [['row', 'brace'], ['rearDelt', 'glute'], ['upperBack', 'antiRotate'], ['pulldown', 'lowBack'], ['hinge', 'obliques']]],
      ] },
  ];
  const BY_ID = Object.fromEntries(PLANS.map((p) => [p.id, p]));
  const LENGTHS = [20, 30, 45];
  const HEAVY = /^heavy/;

  const top = (r) => { const m = String(r).match(/\d+/g); return m ? +m[m.length - 1] : 10; };
  /** Rough seconds for a list of items: time under load, rests, and getting set up at each station. */
  function seconds(items) {
    let t = 0;
    items.forEach((x) => {
      const work = (x.timed ? top(x.reps) : top(x.reps) * 3.5) * (x.both ? 1.8 : 1);         // one side at a time takes nearly twice as long
      t += x.sets * work + (x.ssPos === 1 ? x.sets * 10 : x.sets * x.rest) + 40;       // no rest between A and B, only a 10 s change-over
    });
    return t;
  }
  const minutes = (items) => Math.max(5, Math.round(seconds(items) / 60 / 5) * 5);

  /** Which of the goal's sessions is next: the one after the last you finished. */
  function nextSession(plan, history) {
    const last = (history || []).find((w) => w.goalPlan && w.goalPlan.id === plan.id);
    return last ? ((last.goalPlan.session || 0) + 1) % plan.sessions.length : 0;
  }

  /**
   * Build a session. opts: { min, session, level, exercises, available(ex), recent: [Set(exId)…], isFav(id), rand() }
   * Returns { id, name, session, sessionName, items: [{ exId, sets, reps, rest, timed, ss?, ssPos? }], minutes }.
   */
  function build(id, opts) {
    const plan = BY_ID[id]; if (!plan) return null;
    const rand = opts.rand || Math.random, byId = opts.exercises, used = new Set();
    const si = opts.session ?? 0, [sessionName, blocks] = plan.sessions[si] || plan.sessions[0];
    const recent = opts.recent || [];

    function pick(pool, partner) {
      let best = null, bs = -Infinity;
      POOLS[pool].forEach((exId, k) => {
        const e = byId[exId];
        if (!e || used.has(exId) || !opts.available(e) || (opts.level === 'beginner' && e.level > 2)) return;
        let s = rand() * 0.9 - k * 0.22;
        recent.forEach((set, r) => { if (set.has(exId)) s -= [0.8, 0.4, 0.2][r] || 0; });
        if (opts.isFav && opts.isFav(exId)) s += 0.8;
        if (partner && (!e.equip.length || e.equip.join() === partner.equip.join())) s += 0.5;   // same station (or none) keeps a superset moving
        if (s > bs) { bs = s; best = e; }
      });
      if (best) used.add(best.id);
      return best;
    }
    const item = (e, pool) => {
      const light = plan.lightReps && (!e.loaded || (!HEAVY.test(pool) && pool !== 'pulldown'));     // no weight to load = more reps
      return { exId: e.id, timed: !!e.timed, both: !!(opts.sided && opts.sided(e)), sets: light ? 3 : plan.sets, reps: e.timed ? plan.hold : light ? plan.lightReps : plan.reps, rest: light ? plan.lightRest : plan.rest };
    };

    const want = (opts.min || 30) * 60, items = [];
    let letter = 0;
    for (const b of blocks) {
      const pair = Array.isArray(b), add = [];
      const a = pick(pair ? b[0] : b, null); if (a) add.push(item(a, pair ? b[0] : b));
      if (pair) {
        const c = pick(b[1], a); if (c) add.push(item(c, b[1]));
        if (add.length === 2) { const ss = String.fromCharCode(65 + letter); add.forEach((x, k) => { x.ss = ss; x.ssPos = k + 1; }); }
      }
      if (!add.length) continue;
      // stop when this block would overshoot by more than it helps
      if (items.length && Math.abs(seconds([...items, ...add]) - want) > Math.abs(seconds(items) - want)) { add.forEach((x) => used.delete(x.exId)); break; }
      if (add.length === 2) letter++;
      items.push(...add);
    }
    // Time left over? Add a set to the first blocks.
    for (let k = 0; k < items.length; k++) {
      const x = items[k]; if (x.ssPos === 2) continue;
      const grp = x.ss ? [x, items[k + 1]] : [x];
      grp.forEach((g) => { g.sets++; });
      if (seconds(items) > want + 60) { grp.forEach((g) => { g.sets--; }); break; }
    }
    return { id: plan.id, name: plan.name, session: si, sessionName, items, minutes: minutes(items) };
  }

  /** With several goals, workouts take turns: the goal after the one you finished last. */
  function nextGoal(goals, history) {
    const list = (goals || []).filter((g) => BY_ID[g]); if (!list.length) return null;
    const last = (history || []).find((w) => w.goalPlan && list.includes(w.goalPlan.id));
    const id = last ? list[(list.indexOf(last.goalPlan.id) + 1) % list.length] : list[0];
    return { plan: BY_ID[id], session: nextSession(BY_ID[id], history) };
  }

  return { PLANS, POOLS, nextGoal, LENGTHS, get: (id) => BY_ID[id] || null, nextSession, build, minutes, seconds };
})();

if (typeof module !== 'undefined') module.exports = GOALWO;
