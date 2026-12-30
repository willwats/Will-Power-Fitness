/* Will Power Fitness — which exercises work one side at a time, so the app can say "each arm", "each leg" or "each side" (no DOM).
 * switch = do every rep on one side, then the other. alt = sides take turns rep by rep. The target always counts ONE side. */
const SIDES = (() => {
  const L = (s) => s.trim().split(/\s+/);
  const MAP = {};
  const put = (part, how, ids) => L(ids).forEach((id) => { MAP[id] = { part, how }; });
  put('arm', 'switch', `one-arm-dumbbell-row kettlebell-row kroc-row trx-single-arm-row single-arm-cable-row one-arm-cable-row one-arm-lat-pulldown single-arm-cable-pulldown
    kettlebell-press kettlebell-push-press seated-kettlebell-press kettlebell-floor-press one-arm-landmine-press half-kneeling-cable-press
    cable-lateral-raise single-arm-cable-lateral-raise single-arm-cable-reverse-fly cable-rear-delt-row single-arm-cable-chest-press single-arm-cable-fly
    band-external-shoulder-rotation band-internal-shoulder-rotation cable-external-shoulder-rotation cable-internal-shoulder-rotation
    concentration-curl dumbbell-preacher-curl bayesian-curl kettlebell-curl single-arm-cable-curl
    dumbbell-kickback cable-triceps-kickback crossbody-cable-triceps-extension single-arm-cable-pushdown single-arm-overhead-cable-extension one-handed-bar-hang`);
  put('arm', 'alt', 'renegade-row gorilla-row');
  put('leg', 'switch', `split-squat bulgarian-split-squat dumbbell-bulgarian-split-squat smith-machine-bulgarian-split-squat smith-machine-lunge trx-suspended-lunge
    pistol-squat trx-single-leg-squat one-legged-leg-extension one-legged-lying-leg-curl cable-hip-flexion
    single-leg-romanian-deadlift weighted-single-leg-rdl kettlebell-single-leg-deadlift single-leg-glute-bridge single-leg-hip-thrust
    donkey-kick fire-hydrant cable-kickback banded-side-kick hip-abduction-against-band clamshell cable-hip-abduction cable-hip-adduction single-leg-calf-raise`);
  put('leg', 'alt', `reverse-lunge walking-lunge dumbbell-lunge reverse-dumbbell-lunge dumbbell-walking-lunge barbell-lunge barbell-walking-lunge cable-reverse-lunge
    side-lunge curtsy-lunge step-up dumbbell-step-up mountain-climber trx-mountain-climber`);
  put('side', 'switch', `side-plank kneeling-side-plank copenhagen-plank suitcase-carry cable-woodchop band-woodchop half-kneeling-cable-chop half-kneeling-cable-lift
    pallof-press pallof-press-with-rotation cable-anti-rotation-hold oblique-crunch banded-lateral-walk`);
  put('side', 'alt', 'dead-bug dead-bug-with-dumbbells stability-ball-dead-bug bird-dog bicycle-crunch russian-twist weighted-russian-twist landmine-rotation hanging-windshield-wiper');

  /** { part: 'arm'|'leg'|'side', how: 'switch'|'alt' } or null. Your own exercises are read from their name ("Single-arm …"). */
  function of(ex) {
    if (!ex) return null;
    if (MAP[ex.id]) return MAP[ex.id];
    const m = ex.custom && /\b(?:one|single|1)[\s-]*(arm|leg|side)(?:ed)?\b/i.exec(ex.name);
    return m ? { part: m[1].toLowerCase(), how: 'switch' } : null;
  }
  const label = (ex) => { const s = of(ex); return s ? `each ${s.part}` : ''; };
  const OTHER = { arm: 'switch arms', leg: 'switch legs', side: 'switch sides' };
  /** One plain sentence for the exercise card. */
  function tip(ex, reps) {
    const s = of(ex); if (!s) return '';
    const amt = `${reps} ${ex.timed ? 'seconds' : 'reps'}`;
    return s.how === 'alt' ? `Alternate ${s.part}s until you’ve done ${amt} on each. That’s 1 set.` : `Do ${amt} on one ${s.part}, then ${OTHER[s.part]} and repeat. That’s 1 set.`;
  }
  return { of, label, tip, MAP };
})();

if (typeof module !== 'undefined') module.exports = SIDES;
