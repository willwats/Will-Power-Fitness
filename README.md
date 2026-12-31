# Will Power Fitness

A workout planner you can run from your phone. Pick the body part(s) you want to train, tell the app what equipment you have, and it builds the workout. Keep separate **profiles** for the gym (everything) and the room upstairs (limited gear).

No account, no backend, no build step — it's a static web app that runs entirely in the browser and keeps your data on your device.

## Features

- **Target any body part** — chest, back, shoulders, biceps, triceps, forearms, core, quads, hamstrings, glutes, calves. One-tap presets for Full body, Push, Pull, Legs, Upper and Arms.
- **Goal workouts** — Train → **Pick a goal**: Lose weight, Flatter belly, Build muscle, Get stronger, Better stamina or Better posture. Choose 20, 30 or 45 minutes and start.
- **Focus areas** — after picking a body part, narrow it to one or more areas (tap several; the workout rotates through them): Abs → upper / middle / lower / obliques / deep core, Chest → upper / mid / lower, Shoulders → front / side / rear, Back → lats / upper back / lower back. The workout then uses exercises for that region.
- **Start button** — hit ▶ Start workout when you begin; the clock runs from then (logging a set also starts it).
- **Equipment profiles** — create as many as you want (e.g. *Gym*, *Home – Upstairs*). Each profile is a checklist of gear; workouts only ever use exercises you can do with the active profile.
- **348 exercises** with form cues, from bodyweight to full gym, tagged by muscle, equipment, difficulty and compound/isolation.
- **Workout generator** — splits the exercise budget across your target muscles, leads with compound lifts, finishes with isolation/core, and avoids repeating what you did in your last few workouts. Choose goal (Strength / Muscle / Endurance), experience level and number of exercises.
- **Animated demos** — every exercise has a looping animation of an athlete (shorts, shoes, the weight or cable it uses) showing the movement, with the muscle you're training glowing. On workout cards and in the library.
- **Form guide** — tap any exercise animation for a large view with slow motion, pause, numbered start/finish ghost poses, plain-language steps and form tips. Animations zoom in on the movement.
- **Remembers your weights** — pre-fills last time's weight and suggests the next step (add weight once you hit the top of the rep range, ease off if it was too heavy), estimates a starting weight for exercises you haven't done from similar lifts, flags personal records, and shows strength progress in History.
- **Swap / add / remove** any exercise, add or drop sets.
- **Logging** — weight + reps per set, last-time numbers shown and pre-filled, auto rest timer (with sound and vibration), workout summary.
- **Recovery dots** on each muscle (red = trained in the last day or so, green = rested) based on your history.
- **History** with weekly stats, **exercise library** with search, **export/import** backups.
- **Your profile & focus** — enter height, current weight and ideal weight (Me → You), then pick what to work toward: *Build muscle (bulk)*, *Get lean (cut)*, *Get stronger*, *Lean & muscular (recomp)* or *Athletic*. The focus sets your sets/reps style and weekly cardio target, and the app shows how far you are from your ideal weight and a rough timeline.
- **Cardio on Train** — switch Train between *Strength* and *Cardio* to start a walk, run, ride and more, with a weekly cardio progress bar.
- **Cardio tab** — start a walk, run, hike or ride with a live timer, GPS distance, pace and calories; or log any cardio by hand (elliptical, rower, swim, HIIT…). A daily **calories burned** total shows on Cardio and Train, with a 7-day chart. Strength workouts get an estimated calorie count too.
- **Apple Health bridge** — a one-time iOS Shortcut brings in your day's calories, steps and workouts (so walks not logged in the app still count), and another sends sessions from the app to Apple Fitness. See *Apple Health* below.
- **Installable & offline** — works as a home-screen app (PWA).

## Put it on GitHub Pages

1. Create a new repository on GitHub (e.g. `will-power-fitness`).
2. Upload everything in this folder to the **root** of the repo (or push it with git):
   ```bash
   git init
   git add .
   git commit -m "Will Power Fitness"
   git branch -M main
   git remote add origin https://github.com/<your-username>/will-power-fitness.git
   git push -u origin main
   ```
3. In the repo go to **Settings → Pages**, set **Source** to *Deploy from a branch*, choose **main** and **/ (root)**, then **Save**.
4. After a minute your app is live at `https://<your-username>.github.io/will-power-fitness/`.


### Workouts from screenshots

**History → Log a workout → From a screenshot** (or **Cardio → Add from screenshot**) reads Apple Fitness / Apple Watch workout screenshots: pick one or several, and `shots.js` finds the workout name, date and start time, workout time, active calories, distance and average heart rate. Each one opens in a check screen (activity, day, start, minutes, calories, distance) before saving. Text is read on the phone with Tesseract.js, which downloads once from jsDelivr the first time; the image is not uploaded anywhere. Dark screenshots are flipped to dark-on-white using each pixel's brightest colour channel so the coloured numbers read cleanly. A small thumbnail is kept with the workout. You can also tap **Copy** in the Fitness share sheet and then **Paste copied** (reads the copied image, or copied text), or paste text copied from the screenshot with Live Text. Screenshot workouts count toward recovery, calories and the calendar, merge with a hand-logged twin, and are skipped if the same workout is already here.

### Install it on your phone

- **iPhone (Safari):** open the URL → Share → **Add to Home Screen**.
- **Android (Chrome):** open the URL → menu → **Install app** / **Add to Home screen**.

## Apple Health

**Shown only in the iPhone app.** Web apps can't read Apple Health, so the website hides the sync panel, activity rings and Send to Health buttons (`NATIVE` in `cardio-ui.js`). The Shortcuts bridge below still works if a `#health…` link is opened, but has no buttons on the website.

**iPhone app (automatic):** `native/` wraps the app with a HealthKit plugin so Health data syncs without Shortcuts — see `native/README.md` (needs a Mac with Xcode; unverified, never compiled). Below is the website's Shortcuts bridge.

Web apps can't read Apple Health directly, so the app uses iOS Shortcuts as the bridge (full steps are in the app: **Cardio → Apple Health → Setup guide**).

- **Sync in:** a Shortcut named `Will Power Sync` reads today's Active Energy, Steps (and optionally Workouts), and copies text like `#health&kcal=512&steps=8423&wtype=Walking&wmin=32&wkcal=178&wdist=1.8` to the clipboard. Tap **Sync Apple Health**, then **Paste from clipboard**. Opening a link ending in that `#health&…` text also imports it.
- **Send out:** a Shortcut named `Will Power Log Workout` receives JSON (`type, minutes, kcal, miles, start, end`) and runs **Log Workout**. The **Send to Health** button on a cardio session, and **Send to Apple Health** on a strength workout in History, calls it.
- **Activity rings:** also append `&min=` (Exercise minutes), `&stand=` (Stand hours) and `&rest=` (Resting Energy kcal). The Cardio tab then draws Move/Exercise/Stand rings (goals editable, default 500/30/12) and shows total calories including resting.
- **Daily total** = Apple Health calories + sessions logged in the app that weren't sent to Health (no double counting).
- **Limits:** this is a manual hand-off, not background sync (that needs a native iOS app). iPhone suspends web apps when the screen locks, so the live GPS tracker works best with the screen on.

## Run it locally

Any static file server works:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

(You can also just open `index.html` directly; the offline cache only activates over http/https.)

## Customize

- **Exercises & gear:** edit `exercises.js`. Each exercise is one line:
  `E('Name', 'muscle', ['required gear'], level 1-3, 'form cue', ['secondary muscles'])`.
  Use `'a|b'` inside the gear list to mean "a **or** b"; an empty list means bodyweight.
- **Sets / reps / rest per goal:** the `GOALS` table at the top of `app.js`.
- **Default profiles:** `defaults()` in `app.js`.
- **Colors:** CSS variables at the top of `styles.css`.
- After changing files, bump `CACHE` in `sw.js` (e.g. `wpf-v2`) so installed copies pick up the update.

## Your data

Profiles, workouts and settings live in your browser's `localStorage` on the device you use. Nothing is uploaded anywhere. Use **Me → Export backup** to save a JSON copy, and **Import backup** to move to another device. Clearing site data erases the app's data.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell |
| `styles.css` | Styling (dark/light automatic) |
| `exercises.js` | Exercise library, muscles and equipment lists |
| `anim*.js` | Exercise animations: engine, movement templates, and the exercise → animation map |
| `cardio.js` | Calorie (MET) maths, GPS distance filtering, daily totals, Apple Health link parsing |
| `cardio-ui.js` | Cardio tab: live tracker, manual log, Health sync UI |
| `body.js`, `body-ui.js` | Height/weight/ideal-weight maths, training focus options, profile sheet |
| `progress.js` | Weight memory: progressive-overload suggestions, estimates, PRs, progress summaries |
| `guide.js` | Form guide text (steps and tips) |
| `goals.js` | Goal workouts: movement pools, sessions for each goal, and the time-based builder |
| `app.js` | Profiles, generator, logging, history, UI |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and home-screen install |


## Planner, tracking and more
- **Weekly plan** (Train tab): pick training days and a split (auto / full body / upper-lower / PPL / body-part). Suggests today's workout from your last session and recovery. **Add weekly reminders** downloads a calendar (.ics) file with a 15-minute alert — iOS web push is unreliable, so Calendar is used.
- **Warm-up sets** (auto-added before the first heavy lift per muscle) and **supersets** (optional toggle in the builder). Warm-ups don't count toward PRs or volume.
- **Weight prefill**: the weight you enter fills the remaining sets of that exercise.
- **History → Body**: weight log with trend chart and ideal-weight line, measurements, and progress photos (stored only on the device, not in backups).
- Files added: `plan.js`, `plan-ui.js`, `track.js`, `track-ui.js`. `native/` holds an unverified iPhone (Capacitor) scaffold.

## Sport training
Pick a sport on the Train tab (basketball, football, soccer, baseball/softball, golf, tennis/pickleball, hockey, boxing/MMA/wrestling, volleyball, running, swimming, cycling). The builder then favors the muscles and lifts that help that sport, uses a matching sets/reps style, and shows a one-line reason on each sport-specific exercise. **Build next session** rotates through that sport's session types (e.g. Rotation & core → Legs & hips → Upper & posture). Data lives in `sport.js`.

## Custom exercises
Library → **Create your own exercise** (or "Can't find it?" in the Add-exercise sheet, or when a library search finds nothing). Set name, main muscle (and part, e.g. lower abs), equipment, difficulty, timed hold, whether to track weight, and which built-in animation it should look like. Custom exercises join the builder, swaps and weight suggestions, can be edited or deleted, and are included in backups. Search is forgiving ("knee ups" finds Hanging Knee Raise). Logic is in `custom.js`.

## Extra exercises
`exercises-more.js` adds 107 variations (names from the public StrengthLog exercise directory, with form cues written for this app) — landmine presses, preacher curls, T-bar rows, box squats, Copenhagen planks and more. Each borrows the animation of the closest built-in move. Not included: neck work, Olympic lifts, muscle-ups and machines the app has no gear option for.

## TAG Functional Trainer and animation fixes
Pick **TAG Functional Trainer (dual cable + pull-up bar)** under Machines & cables (or the "TAG Functional Trainer" preset when editing a profile). It counts as a cable machine plus a pull-up bar, and unlocks 40 extra cable and pull-up-bar moves (single-arm presses and rows, half-kneeling chops and presses, ankle-strap hip work, Pallof variations, pull-up grips). Moves like side lunge, hip abduction/adduction and shoulder rotation also have a **Front view** toggle in the form guide (the engine now supports bending legs and sideways body shift in front view). New hand-drawn animations replace borrowed ones for side planks, kneeling push-ups, side and curtsy lunges, clamshells, shoulder rotations and standing hip flexion/abduction.

## Motivation and planning
- **Calendar** (History): month view with strength and cardio days, tap a day to see just that day, plus your **weekly streak** (weeks in a row with at least one session) and best streak.
- **Badges**: 17 milestones (workout counts, sets, personal records, streaks, cardio, miles, early workouts, full-body weeks, max-out sets, saving a routine). New ones appear on the workout summary; History → badges shows progress toward the rest.
- **Share**: a finished workout becomes a 1080×1350 image (time, sets, volume, exercises with best set, records, streak) via the phone's share sheet.
- **Routines in your week**: in Edit plan, pick a saved routine for any training day; Today's button and the week card then start that routine.
- **Paste a routine**: paste lines like `Bench Press 4x6-8` or `Lat pulldown – 3 sets of 10-12`; the app matches each to an exercise (shorthand like DB, RDL, OHP understood), shows what it couldn't match, and saves a routine.
- **Deload weeks**: when most recent exercises are rated Hard, or after 6+ straight weeks of 3+ workouts, the Today card offers a lighter week (fewer sets, ~15% lighter) for 7 days.

## Animation accuracy pass
`anim-extra.js` replaces poses that showed the wrong or partial movement (dumbbell fly, cable crossover and pec deck now shown from the front, inverted row, deadlift setup, V-up, sit-up, kneeling push-up, Russian twist from the front) and adds templates for suspension rows/curls/presses/triceps, L-sit and tuck hold, box jump, seated leg curl, preacher curl and standing cable row. Side lunge, hip abduction/adduction, shoulder rotations and Pallof presses (cable pulling from the side, arms pressing out toward you) default to the front view. `anim-map.js` checks an exercise's own name before the animation it borrows. Figures have soft skin and shirt shading, and cable moves show the machine column, pulley and weight stack.

## Life Fitness pulley corner
Gear item **Life Fitness Dual Adjustable Pulley** (counts as cables + multi-grip pull-up bar), new **Push-up handles / parallettes**, and the profile preset **Life Fitness pulley corner** (pulley, suspension straps, bands, stability ball, push-up handles: 184 exercises). Adds 33 moves for that setup: TRX chest press/fly/push-up/Y-raise/reverse fly/face pull/single-arm row/squat/single-leg squat/suspended lunge/hip press/knee tuck/pike/mountain climber/plank, stability-ball plank, stir the pot, pike, knee tuck, dead bug, pass, back extension, glute bridge, wall squat, push-ups, parallette push-up/pike push-up/L-sit/tuck hold, cable pull-through, kneeling cable crunch and angled-grip pull-up.

## Apple Watch workouts
The Will Power Sync Shortcut can also send Watch/Fitness workouts from the last 14 days (`wtype`, `wmin`, `wkcal`, `wdist`, `wstart` per workout; steps in Cardio → Setup guide). Each lands on its own day; repeats are skipped, and a hand-typed session of the same type on the same day with a similar length is replaced by the Watch version. The iPhone app (`native/`) reads the same 14 days automatically.

## Recovery map
Cardio and activities count too (`RECOVERY.ACTIVITY`): runs, walks, hikes, cycling, elliptical, rowing, stairs, swimming, HIIT, jump rope, Watch strength sessions, golf, sports and yoga each load the muscles they use, scaled by length and calories per minute; endurance work recovers faster than heavy sets. Sports and activities — golf, basketball, tennis, pickleball, soccer, football, volleyball, baseball/softball, racquetball/squash, hockey, boxing, martial arts, climbing, skiing/snowboarding, surfing/paddling, dance, yoga/Pilates and other — can be logged from History → ＋ Log a workout, sport or activity, and are recognised from Apple Health workout names. Imported walks without calories get an estimate from pace and body weight.

The Train tab shows a front and back anatomy chart (pecs, delts, abs and obliques, quads, lats, traps, glutes, hamstrings, calves and more; drawn in `anatomy.js`), each muscle coloured from red (still recovering) to green (fresh). The estimate comes from your logged sets: each muscle has a base recovery time (about 3 days for chest, back and legs; 2 for arms and calves; 1½ for core and forearms), more sets stretch it, and secondary muscles count half. Tap a muscle to see its %, when you last trained it and how long until it's fully recovered, and **＋ Train it** adds it to today's workout. The muscle chips in the builder show the same % while a muscle is recovering. Logic lives in `recovery.js`.

## Workout screen, routines and rest alerts
- **Today card** at the top of Train: date, workouts this week, your last session, and one big button (today's planned day, your most recent routine, or "Build today's workout").
- **Saved routines:** tap **☆ Save as routine** on a workout (or after finishing). Routines appear on Train with **▶ Start**; weights come from your last session. Finishing a routine offers to update it; ⋯ renames or deletes.
- **Sticky progress bar** while training: elapsed time, "3 of 6 exercises" and a progress bar.
- **Last time** under each set shows what you did on that set last session (tap to copy it in). Once a set is done, the next one offers **↻ Same as set N ✓**, which copies and ticks it in one tap. Checkmarks and number boxes are larger.
- **Rest alerts:** 3-2-1 blips and a double beep plus a green flash when rest ends; the screen stays on during a workout (toggle in Me → Settings). In the iPhone app (`native/`), a lock-screen notification fires when rest ends (`@capacitor/local-notifications`).
- **Appearance:** Match phone, Dark or Light (Me → Settings). Light haptic tap on ticked sets (Android vibration; iOS 18+ Safari switch haptic).

## Weight stacks and even supersets
In **Me → profile → Edit**, **Machine weight stack** takes the lightest plate, the step between plates and the heaviest. Selectorized machines and cables then suggest only weights that exist on the stack. The Gym profile starts with the Life Fitness stack (2.5, 7.5 … 97.5). **Dumbbell & kettlebell sizes** on the same screen list the bells you have, as ranges (`5-50 by 5`) and/or single sizes (`8, 12`). Suggestions, deloads and routines snap to those sizes, and a progression jumps to the next size you own, so there are no 22.5 lb dumbbells. With nothing entered it uses a standard rack (lb 5–120 by 5; kg 1–10 then 12–50 by 2). Supersets always have the same number of working sets on both lifts, whether generated or linked by hand.

## Rest between sets
Pick the rest in the workout options (**Rest between sets**: Auto by goal, or 30 s to 5 min) and it applies to the whole workout. Each exercise card also has its own **Rest** menu if one lift needs longer. The timer starts after each set and uses that exercise's value.

## Effort check and max sets
When you finish the **last set** of an exercise (not every set), the app asks **"Could you have done more reps?"** — Hard (no more), Just right (1–2 more) or Easy (3+ more). The next workout's suggestion uses it: Easy sets earn a heavier weight even before you hit the top of the rep range, and hitting the reps but rating them Hard repeats the weight once more. Tap **★ Max out** on an exercise to turn its last working set into an as-many-reps-as-you-can set (you type the reps; no effort question). Both are saved in History.

## Log past workouts and favorites
History → **＋ Log a workout I did** (also linked from the Today card, and **＋ Log a past session** on Cardio) adds anything that never made it into the app, on any earlier day: cardio (run, walk, bike…) or a strength session (pick exercises, enter sets, reps and weight). Logged days count in your history, progress and personal records. In the Library (and the Add-exercise picker), tap ☆ to favorite an exercise; the **★ Favorites** filter lists them, favorites sort first in pickers, and generated workouts lean slightly toward them.

## Layout notes (usability pass)
Train now leads with the muscle picker and a sticky **Build workout** button; goal, experience, warm-ups, supersets, exercise count and the sport picker sit in a collapsible **Workout options** row that summarizes your choices. Today's plan, calories, profile prompt follow under **Your day**. The last tab is now **Me** (profile, gear, settings, backup). Finish workout stays pinned at the bottom once you've started.

## Carry-over and supersets
- Change a set's **weight or reps** and every remaining set of that exercise follows (sets you've already ticked are left alone).
- **Supersets:** tap **🔗 Superset** on any exercise, pick its partner, and the pair becomes one card that alternates A1 → B1 → A2 → B2. No rest between A and B; the rest timer runs after each round, and the next set is highlighted and scrolled into view. **+ Round / − Round** add or remove a set for both; **Unlink** splits them. The builder's auto-pair option still works.

## Goal workouts
**Train → Pick a goal** opens a ready-made session built from the active profile's gear. Goals with two sessions take turns (Core A → Core B); you can also switch by hand, change the length, or shuffle the exercises. Lose weight, Flatter belly, Better stamina and Better posture use supersets with short rests; Build muscle and Get stronger use straight sets. Weights come from your last session like any other workout. The minutes are an estimate from sets, reps and rest. To add or change a goal, edit `PLANS` and `POOLS` in `goals.js`.

## Each arm, each leg, each side
Exercises that work one side at a time say so: the target reads "3 × 12-15 each arm", the reps box is marked `/arm`, `/leg` or `/side`, and the card explains how to count a set. The list is in `sides.js`; your own exercises are picked up when the name includes "single-arm", "one-leg" and so on.

## Guided setup and goals
First launch opens a five-step setup (`setup-ui.js`): goals (any number, the first leads), place, week, body, summary. It sets the weekly plan's split to **My goals** (workouts take turns between goals), the workout length, and the food/cardio target that fits. Reopen it from Train → Your goals → Change, or Me. A place (equipment profile) can have its own goals under **Edit gear**, which replace the main ones while you train there.
