import added from './added.json';
import type { GroupId, MuscleId } from './muscles';

/** How an exercise is performed; decides reps and rest. */
export const KINDS = {
  heavy: { reps: '6–10', rest: '2–3 min', restSec: 150, workSec: 40, tier: 0 },
  compound: { reps: '8–12', rest: '2 min', restSec: 120, workSec: 40, tier: 1 },
  isolation: { reps: '10–15', rest: '60–90 sec', restSec: 75, workSec: 40, tier: 2 },
  small: { reps: '12–20', rest: '60 sec', restSec: 60, workSec: 45, tier: 3 },
  push: { reps: '20–40 sec', rest: '2 min', restSec: 120, workSec: 35, tier: 1 },
  hold: { reps: '20–40 sec', rest: '60 sec', restSec: 60, workSec: 35, tier: 3 },
} as const;
export type Kind = keyof typeof KINDS;

export interface Pattern {
  home: GroupId;
  kind: Kind;
  /** Credits per set: 1 = trained directly, 0.5 = trained indirectly. */
  credit: Partial<Record<MuscleId, 1 | 0.5>>;
  cue: string;
  maxSets?: number;
  /** RepDB ids. Everything in one pattern trains the same muscles, so they can replace each other. */
  ids: string;
}

/**
 * MUSCLE TAGS: this is the file to review with a trainer.
 * Changing a credit here changes which workouts the site builds.
 */
const P = {
  // Chest
  press_incline: { home: 'chest', kind: 'heavy', credit: { chest_upper: 1, chest_mid: 0.5, delt_front: 0.5, tri_lat: 0.5 }, cue: 'Lower to your upper chest with your shoulder blades pulled back.', ids: 'incline-bench-press incline-db-press incline-bench-ez-bar-press' },
  press_flat: { home: 'chest', kind: 'heavy', credit: { chest_mid: 1, chest_upper: 0.5, chest_lower: 0.5, delt_front: 0.5, tri_lat: 0.5 }, cue: 'Keep your feet planted and lower under control to mid chest.', ids: 'bench-press db-bench-press chest-press-machine smith-machine-bench-press cable-chest-press' },
  press_decline: { home: 'chest', kind: 'heavy', credit: { chest_lower: 1, chest_mid: 0.5, tri_lat: 0.5 }, cue: 'Lower to the bottom of your chest and press straight up.', ids: 'decline-bench-press decline-bench-press-barbell decline-bench-press-ez-bar smith-machine-decline-bench-press' },
  dip_chest: { home: 'chest', kind: 'compound', credit: { chest_lower: 1, chest_mid: 0.5, tri_lat: 0.5, delt_front: 0.5 }, cue: 'Lean forward slightly and stop when your upper arms are level with the floor.', ids: 'dips assisted-dips' },
  fly_flat: { home: 'chest', kind: 'isolation', credit: { chest_mid: 1, chest_upper: 0.5, chest_lower: 0.5 }, cue: 'Keep a soft bend in your elbows and squeeze your chest to finish.', ids: 'cable-fly db-fly machine-chest-fly pec-deck' },
  fly_incline: { home: 'chest', kind: 'isolation', credit: { chest_upper: 1, chest_mid: 0.5 }, cue: 'Open your arms wide, then bring them together above your upper chest.', ids: 'incline-dumbbell-fly' },
  fly_decline: { home: 'chest', kind: 'isolation', credit: { chest_lower: 1, chest_mid: 0.5 }, cue: 'Keep your elbows softly bent the whole way.', ids: 'decline-db-fly' },

  // Back
  pulldown: { home: 'back', kind: 'compound', credit: { lats: 1, upper_back: 0.5, biceps_long: 0.5, biceps_short: 0.5, brachialis: 0.5 }, cue: 'Drive your elbows down toward your ribs instead of pulling with your hands.', ids: 'lat-pulldown close-grip-lat-pulldown v-bar-lat-pulldown reverse-grip-lat-pulldown pull-up chin-ups assisted-pull-ups neutral-grip-pull-ups wide-grip-pull-ups one-arm-lat-pulldown' },
  row_lat: { home: 'back', kind: 'compound', credit: { lats: 1, upper_back: 0.5, biceps_long: 0.5, biceps_short: 0.5, brachialis: 0.5 }, cue: 'Pull your elbow toward your hip and keep your back flat.', ids: 'single-arm-db-row one-arm-seated-cable-row kneeling-cable-row' },
  row_upper: { home: 'back', kind: 'compound', credit: { upper_back: 1, lats: 0.5, delt_rear: 0.5, biceps_long: 0.5, biceps_short: 0.5, brachialis: 0.5 }, cue: 'Squeeze your shoulder blades together at the end of each pull.', ids: 'chest-supported-db-row chest-supported-machine-row chest-supported-smith-machine-row seated-cable-row wide-grip-seated-cable-row dumbbell-bench-pull bench-pull' },
  row_free: { home: 'back', kind: 'heavy', credit: { upper_back: 1, lats: 0.5, lower_back: 0.5, delt_rear: 0.5, biceps_long: 0.5, biceps_short: 0.5, brachialis: 0.5 }, cue: 'Hinge at the hips, brace, and row without swinging your body.', ids: 'barbell-row bent-over-db-row bent-over-ez-bar-row pendlay-row t-bar-row smith-machine-bent-over-row' },
  pullover: { home: 'back', kind: 'isolation', credit: { lats: 1 }, cue: 'Keep your arms nearly straight and move only at the shoulders.', ids: 'straight-arm-pulldown ez-bar-pullover barbell-pullover' },
  back_extension: { home: 'back', kind: 'isolation', credit: { lower_back: 1, glute_max: 0.5, hams: 0.5 }, cue: 'Rise until your body is straight. Don’t lean back past that point.', ids: 'back-extension machine-back-extension' },
  deadlift: { home: 'back', kind: 'heavy', maxSets: 3, credit: { lower_back: 1, glute_max: 1, hams: 0.5, quads: 0.5, traps: 0.5, upper_back: 0.5, fore_flex: 0.5 }, cue: 'Brace before each rep and keep the weight close to your legs.', ids: 'deadlift dumbbell-deadlift hex-bar-deadlift rack-pull' },

  // Shoulders
  press_overhead: { home: 'shoulders', kind: 'heavy', credit: { delt_front: 1, delt_side: 0.5, tri_lat: 0.5 }, cue: 'Squeeze your glutes so your lower back doesn’t arch.', ids: 'dumbbell-shoulder-press seated-db-press arnold-press machine-shoulder-press ohp seated-barbell-overhead-press seated-smith-machine-shoulder-press smith-machine-shoulder-press' },
  front_raise: { home: 'shoulders', kind: 'isolation', credit: { delt_front: 1 }, cue: 'Lift to shoulder height without swinging.', ids: 'dumbbell-front-raise cable-front-raise barbell-front-raise ez-bar-front-raise straight-bar-cable-front-raise' },
  lateral_raise: { home: 'shoulders', kind: 'isolation', credit: { delt_side: 1 }, cue: 'Lead with your elbows and stop at shoulder height.', ids: 'lateral-raise seated-dumbbell-lateral-raise cable-lateral-raise plate-loaded-lateral-raise single-arm-plate-loaded-lateral-raise side-lying-lateral-raise' },
  rear_fly: { home: 'shoulders', kind: 'isolation', credit: { delt_rear: 1, upper_back: 0.5 }, cue: 'Sweep your arms out wide and keep your neck relaxed.', ids: 'dumbbell-reverse-fly rear-delt-fly cable-reverse-fly machine-reverse-fly' },
  face_pull: { home: 'shoulders', kind: 'isolation', credit: { delt_rear: 1, upper_back: 0.5, rotator: 0.5 }, cue: 'Pull toward your forehead and finish with your knuckles pointing back.', ids: 'face-pull dumbbell-face-pull' },
  external_rotation: { home: 'shoulders', kind: 'small', credit: { rotator: 1 }, cue: 'Go light and keep your elbow pinned to your side.', ids: 'cable-external-rotation band-shoulder-external-rotation' },

  // Traps and neck
  shrug: { home: 'traps', kind: 'isolation', credit: { traps: 1, fore_flex: 0.5 }, cue: 'Lift straight up, pause, and don’t roll your shoulders.', ids: 'shrug db-shrug ez-bar-shrug smith-machine-shrug plate-loaded-shrug behind-the-back-barbell-shrug chest-supported-dumbbell-shrug' },
  upright_row: { home: 'traps', kind: 'isolation', credit: { traps: 1, delt_side: 0.5 }, cue: 'Stop when your elbows reach shoulder height.', ids: 'upright-row dumbbell-upright-row cable-upright-row ez-bar-upright-row smith-machine-upright-row' },
  neck_side: { home: 'traps', kind: 'hold', credit: { neck: 1 }, cue: 'Press gently into your hand. Your head shouldn’t move.', ids: 'isometric-neck-side' },
  chin_tuck: { home: 'traps', kind: 'hold', credit: { neck: 1 }, cue: 'Draw your chin straight back and hold gently.', ids: 'chin-tuck-hold' },

  // Triceps
  tri_overhead: { home: 'triceps', kind: 'isolation', credit: { tri_long: 1, tri_lat: 0.5 }, cue: 'Keep your elbows pointing up and feel the stretch at the bottom.', ids: 'seated-dumbbell-tricep-extension overhead-tricep-extension cable-overhead-tricep-extension ez-bar-overhead-extension barbell-overhead-extension single-arm-dumbbell-overhead-tricep-extension dumbbell-tricep-extension' },
  tri_lying: { home: 'triceps', kind: 'isolation', credit: { tri_long: 1, tri_lat: 0.5 }, cue: 'Lower the weight just behind your head with your elbows still.', ids: 'skull-crusher db-skull-crusher ez-bar-lying-tricep-extension lying-tricep-extension' },
  tri_pushdown: { home: 'triceps', kind: 'isolation', credit: { tri_lat: 1, tri_long: 0.5 }, cue: 'Pin your elbows to your sides and straighten your arms fully.', ids: 'tricep-pushdown v-bar-tricep-pushdown single-arm-tricep-pushdown machine-triceps-extension' },
  tri_kickback: { home: 'triceps', kind: 'isolation', credit: { tri_lat: 1, tri_long: 0.5 }, cue: 'Keep your upper arm level with your body and squeeze at the top.', ids: 'tricep-kickback cable-tricep-kickback' },
  press_close: { home: 'triceps', kind: 'heavy', credit: { tri_lat: 1, tri_long: 0.5, chest_mid: 0.5, delt_front: 0.5 }, cue: 'Hands about shoulder width, elbows close to your body.', ids: 'close-grip-bench-press close-grip-db-bench-press close-grip-ez-bar-bench-press' },
  dip_tri: { home: 'triceps', kind: 'compound', credit: { tri_lat: 1, tri_long: 0.5, chest_lower: 0.5, delt_front: 0.5 }, cue: 'Stay upright and press until your arms are straight.', ids: 'seated-dip-machine plate-loaded-seated-dip-machine' },

  // Biceps
  curl: { home: 'biceps', kind: 'isolation', credit: { biceps_long: 1, biceps_short: 1, brachialis: 0.5 }, cue: 'Keep your elbows still and lower slowly.', ids: 'barbell-curl bicep-curl cable-curl ez-bar-curl machine-bicep-curl seated-dumbbell-curl' },
  curl_long: { home: 'biceps', kind: 'isolation', credit: { biceps_long: 1, biceps_short: 0.5, brachialis: 0.5 }, cue: 'Let your arms hang behind your body to stretch the biceps.', ids: 'incline-db-curl drag-curl' },
  curl_short: { home: 'biceps', kind: 'isolation', credit: { biceps_short: 1, biceps_long: 0.5, brachialis: 0.5 }, cue: 'Keep your upper arm braced and don’t bounce at the bottom.', ids: 'preacher-curl barbell-preacher-curl db-preacher-curl machine-preacher-curl concentration-curl spider-curl ez-bar-spider-curl one-arm-dumbbell-preacher-curl' },
  curl_hammer: { home: 'biceps', kind: 'isolation', credit: { brachialis: 1, brachiorad: 1, biceps_long: 0.5 }, cue: 'Keep your palms facing each other from start to finish.', ids: 'hammer-curl cable-hammer-curl cross-body-hammer-curl incline-hammer-curl preacher-hammer-curl single-arm-hammer-curl' },
  curl_reverse: { home: 'forearms', kind: 'isolation', credit: { brachiorad: 1, brachialis: 1, fore_ext: 0.5 }, cue: 'Palms down, wrists straight, lighter than your normal curl.', ids: 'reverse-curl db-reverse-curl ez-bar-reverse-curl' },

  // Forearms
  wrist_curl: { home: 'forearms', kind: 'small', credit: { fore_flex: 1 }, cue: 'Rest your forearms and move only at the wrists.', ids: 'wrist-curl barbell-wrist-curl dumbbell-wrist-curl cable-wrist-curl ez-bar-wrist-curl' },
  wrist_extension: { home: 'forearms', kind: 'small', credit: { fore_ext: 1 }, cue: 'Palms down, light weight, slow on the way down.', ids: 'db-reverse-wrist-curl kettlebell-reverse-wrist-curl' },
  wrist_roller: { home: 'forearms', kind: 'hold', credit: { fore_flex: 1, fore_ext: 1 }, cue: 'Roll the weight all the way up, then lower it slowly.', ids: 'wrist-roller' },
  grip_hold: { home: 'forearms', kind: 'hold', credit: { fore_flex: 1 }, cue: 'Hold as firmly as you can without shrugging.', ids: 'plate-pinch dead-hang' },
  farmers_walk: { home: 'forearms', kind: 'hold', credit: { fore_flex: 1, traps: 0.5, deep_core: 0.5 }, cue: 'Stand tall and take short, steady steps.', ids: 'dumbbell-farmers-walk kettlebell-farmers-walk' },

  // Abs and core
  crunch: { home: 'core', kind: 'small', credit: { abs_upper: 1, abs_lower: 0.5 }, cue: 'Curl your ribs toward your hips. Don’t pull on your neck.', ids: 'cable-crunch machine-seated-crunch decline-crunch crunches' },
  rollout: { home: 'core', kind: 'small', credit: { abs_upper: 1, abs_lower: 0.5, deep_core: 0.5 }, cue: 'Only roll as far as you can without your lower back sagging.', ids: 'ab-wheel-rollout barbell-ab-rollout' },
  leg_raise: { home: 'core', kind: 'small', credit: { abs_lower: 1, hip_flexors: 1, abs_upper: 0.5 }, cue: 'Tilt your hips up at the top and lower without swinging.', ids: 'hanging-knee-raise hanging-leg-raise captains-chair-knee-raise captains-chair-leg-raise lying-leg-raise' },
  reverse_crunch: { home: 'core', kind: 'small', credit: { abs_lower: 1, abs_upper: 0.5 }, cue: 'Lift your hips off the floor instead of swinging your legs.', ids: 'reverse-crunches' },
  twist: { home: 'core', kind: 'small', credit: { obliques: 1, abs_upper: 0.5 }, cue: 'Turn your ribs, not just your arms.', ids: 'russian-twist bicycle-crunch cross-body-crunch heel-touches kettlebell-russian-twist' },
  side_bend: { home: 'core', kind: 'small', credit: { obliques: 1 }, cue: 'Bend straight to the side and do both sides.', ids: 'dumbbell-side-bend' },
  side_plank: { home: 'core', kind: 'hold', credit: { obliques: 1, deep_core: 0.5 }, cue: 'Keep your body in one straight line. Do both sides.', ids: 'side-plank' },
  pallof: { home: 'core', kind: 'small', credit: { obliques: 1, deep_core: 1 }, cue: 'Press straight out and don’t let the cable turn you. Do both sides.', ids: 'cable-pallof-press banded-pallof-press' },
  plank: { home: 'core', kind: 'hold', credit: { deep_core: 1, abs_upper: 0.5, abs_lower: 0.5 }, cue: 'Squeeze your glutes and keep breathing.', ids: 'plank high-plank dead-bug-hold' },

  // Glutes
  hip_thrust: { home: 'glutes', kind: 'heavy', credit: { glute_max: 1, hams: 0.5 }, cue: 'Tuck your chin and finish with your hips level, not arched.', ids: 'hip-thrust smith-machine-hip-thrust dumbbell-hip-thrust plate-loaded-glute-drive barbell-glute-bridge' },
  glute_kickback: { home: 'glutes', kind: 'isolation', credit: { glute_max: 1 }, cue: 'Push your heel back without arching your lower back.', ids: 'cable-kickback' },
  glute_press: { home: 'glutes', kind: 'compound', credit: { glute_max: 1, quads: 0.5, hams: 0.5 }, cue: 'Place your feet high and push through your heels.', ids: 'high-foot-leg-press' },
  hip_abduction: { home: 'glutes', kind: 'small', credit: { glute_med: 1 }, cue: 'Move slowly and keep your hips level.', ids: 'hip-abduction side-lying-hip-abduction standing-hip-abduction clamshells' },

  // Legs
  squat: { home: 'legs', kind: 'heavy', credit: { quads: 1, glute_max: 0.5, adductors: 0.5, lower_back: 0.5 }, cue: 'Brace, sit down between your hips, and keep your whole foot planted.', ids: 'squat front-squat barbell-box-squat db-goblet-squat dumbbell-front-squat' },
  leg_press: { home: 'legs', kind: 'heavy', credit: { quads: 1, glute_max: 0.5, adductors: 0.5 }, cue: 'Go as deep as you can with your lower back flat on the pad.', ids: 'leg-press horizontal-leg-press hack-squat smith-machine-squat close-stance-leg-press' },
  lunge: { home: 'legs', kind: 'compound', credit: { quads: 1, glute_max: 1, glute_med: 0.5, adductors: 0.5 }, cue: 'Drop your back knee straight down. Do both legs.', ids: 'bulgarian-split-squat dumbbell-split-squat smith-machine-bulgarian-split db-lunge reverse-lunge barbell-lunge barbell-reverse-lunge smith-machine-reverse-lunge smith-machine-split-squat' },
  leg_extension: { home: 'legs', kind: 'isolation', credit: { quads: 1 }, cue: 'Straighten fully, pause, then lower slowly.', ids: 'leg-extension single-leg-extension' },
  leg_curl: { home: 'legs', kind: 'isolation', credit: { hams: 1 }, cue: 'Keep your hips down and control the way back.', ids: 'leg-curl seated-leg-curl single-leg-lying-leg-curl' },
  hip_hinge: { home: 'legs', kind: 'heavy', credit: { hams: 1, glute_max: 1, lower_back: 0.5, fore_flex: 0.5 }, cue: 'Push your hips back with a slight knee bend until you feel your hamstrings stretch.', ids: 'romanian-deadlift dumbbell-romanian-deadlift ez-bar-romanian-deadlift smith-machine-rdl stiff-leg-deadlift' },
  wide_squat: { home: 'legs', kind: 'compound', credit: { adductors: 1, quads: 1, glute_max: 0.5 }, cue: 'Take a wide stance and push your knees out over your toes.', ids: 'wide-stance-leg-press sumo-squat db-sumo-squat' },
  hip_adduction: { home: 'legs', kind: 'small', credit: { adductors: 1 }, cue: 'Squeeze your legs together, then open slowly.', ids: 'hip-adduction side-lying-hip-adduction' },

  // Calves and shins
  calf_standing: { home: 'calves', kind: 'small', credit: { gastroc: 1, soleus: 0.5 }, cue: 'Keep your knees straight and pause in the stretch at the bottom.', ids: 'standing-calf-raise machine-calf-raise smith-machine-calf-raise dumbbell-calf-raise barbell-calf-raise hack-squat-calf-raise plate-loaded-donkey-calf-raise' },
  calf_seated: { home: 'calves', kind: 'small', credit: { soleus: 1 }, cue: 'Let your heels sink fully before every rep.', ids: 'seated-calf-raise' },
  shin_raise: { home: 'calves', kind: 'small', credit: { tibialis: 1 }, cue: 'Pull your toes toward your shins and lower slowly.', ids: 'kettlebell-tibialis-raise' },
  // Patterns added for the Instagram list
  pushup: { home: 'chest', kind: 'compound', credit: { chest_mid: 1, chest_lower: 0.5, delt_front: 0.5, tri_lat: 0.5 }, cue: 'Keep your body in one straight line from head to heels.', ids: '' },
  back_hold: { home: 'back', kind: 'hold', credit: { lower_back: 1, upper_back: 0.5 }, cue: 'Hold a straight line and keep your neck relaxed.', ids: '' },
  press_landmine: { home: 'shoulders', kind: 'compound', credit: { delt_front: 1, chest_upper: 0.5, tri_lat: 0.5 }, cue: 'Drive the bar up and away with your ribs down.', ids: '' },
  upright_wide: { home: 'shoulders', kind: 'isolation', credit: { delt_side: 1, traps: 0.5 }, cue: 'Hold the bar wide and stop at chest height.', ids: '' },
  forearm_rotation: { home: 'forearms', kind: 'small', credit: { fore_flex: 0.5, fore_ext: 0.5 }, cue: 'Hold one end of the dumbbell and turn your palm slowly up, then down.', ids: '' },
  wrist_plank: { home: 'forearms', kind: 'hold', credit: { fore_ext: 1, deep_core: 0.5 }, cue: 'Ease weight onto your wrists slowly and stop if they hurt.', ids: '' },
  side_carry: { home: 'core', kind: 'hold', credit: { obliques: 1, deep_core: 1, fore_flex: 0.5 }, cue: 'Walk tall and don’t lean toward the weight. Do both sides.', ids: '' },
  core_control: { home: 'core', kind: 'small', credit: { deep_core: 1, abs_upper: 0.5, abs_lower: 0.5 }, cue: 'Move slowly and keep your hips and lower back still.', ids: '' },
  side_control: { home: 'core', kind: 'small', credit: { obliques: 1, deep_core: 1 }, cue: 'Keep your hips level and do both sides.', ids: '' },
  chop: { home: 'core', kind: 'small', credit: { obliques: 1, deep_core: 0.5, abs_upper: 0.5 }, cue: 'Turn through your upper back and hips, not your lower back.', ids: '' },
  bridge_rotation: { home: 'core', kind: 'small', credit: { obliques: 1, glute_max: 0.5, deep_core: 0.5 }, cue: 'Keep your hips lifted and level while your arms move the bar side to side.', ids: '' },
  back_rotation: { home: 'core', kind: 'small', credit: { obliques: 1, lower_back: 0.5, deep_core: 0.5 }, cue: 'Turn slowly with a light weight and keep your hips still. Do both sides.', ids: '' },
  situp: { home: 'core', kind: 'small', credit: { abs_upper: 1, abs_lower: 0.5, hip_flexors: 0.5 }, cue: 'Curl up smoothly and lower under control.', ids: '' },
  leg_over: { home: 'core', kind: 'small', credit: { obliques: 1, abs_lower: 0.5, hip_flexors: 0.5 }, cue: 'Lower your legs only as far as your back stays flat.', ids: '' },
  offset_deadlift: { home: 'core', kind: 'compound', credit: { obliques: 1, glute_max: 1, hams: 0.5, lower_back: 0.5, fore_flex: 0.5 }, cue: 'Keep your shoulders level even though the weight is on one side.', ids: '' },
  thruster: { home: 'legs', kind: 'compound', credit: { quads: 1, delt_front: 1, glute_max: 0.5, delt_side: 0.5, tri_lat: 0.5 }, cue: 'Use the drive out of the squat to start the press.', ids: '' },
  squat_light: { home: 'legs', kind: 'compound', credit: { quads: 1, glute_max: 0.5, adductors: 0.5 }, cue: 'Stay tall and use the full depth you can control.', ids: '' },
  lunge_hold: { home: 'legs', kind: 'hold', credit: { quads: 1, glute_max: 0.5 }, cue: 'Hover your back knee just above the floor. Do both legs.', ids: '' },
  step_down: { home: 'legs', kind: 'compound', credit: { quads: 1, glute_max: 0.5, glute_med: 0.5 }, cue: 'Control the way down and keep your knee over your toes.', ids: '' },
  lateral_lunge: { home: 'legs', kind: 'compound', credit: { adductors: 1, quads: 1, glute_max: 0.5 }, cue: 'Sit back into one hip and keep that heel down.', ids: '' },
  sled: { home: 'legs', kind: 'push', credit: { quads: 1, glute_max: 0.5, gastroc: 0.5 }, cue: 'Take short, strong steps and keep the sled moving.', ids: '' },
  copenhagen: { home: 'legs', kind: 'small', credit: { adductors: 1, obliques: 0.5 }, cue: 'Support your top leg on a bench and lift your hips. Do both sides.', ids: '' },
  hip_flexion: { home: 'legs', kind: 'small', credit: { hip_flexors: 1 }, cue: 'Lift from the hip without leaning back.', ids: '' },
  single_leg_hinge: { home: 'legs', kind: 'compound', credit: { hams: 1, glute_max: 1, glute_med: 0.5 }, cue: 'Reach your free leg back and keep your hips square to the floor.', ids: '' },
  hip_power: { home: 'glutes', kind: 'compound', credit: { glute_max: 1, hams: 0.5, lower_back: 0.5 }, cue: 'Snap your hips forward. Your arms only guide the weight.', ids: '' },
  curtsy: { home: 'glutes', kind: 'compound', credit: { glute_med: 1, glute_max: 1, quads: 0.5 }, cue: 'Keep your hips level and push through your whole foot.', ids: '' },
  bridge: { home: 'glutes', kind: 'compound', credit: { glute_max: 1, hams: 0.5 }, cue: 'Push through your heel and squeeze at the top.', ids: '' },
  reverse_hyper: { home: 'glutes', kind: 'isolation', credit: { glute_max: 1, hams: 0.5, lower_back: 0.5 }, cue: 'Raise your legs with your glutes, without swinging.', ids: '' },
} satisfies Record<string, Pattern>;

export type PatternId = keyof typeof P;
export const PATTERNS: Record<PatternId, Pattern> = P;
export const PATTERN_IDS = Object.keys(P) as PatternId[];

export interface Exercise {
  id: string; name: string; pattern: PatternId;
  /** RepDB picture, if there is one. */
  pic: string | null;
  /** The picture shows a close relative of this exercise, not the exact version. */
  similar?: boolean;
  /** Advanced or skill-based: offered as a swap, never chosen automatically. */
  manual?: boolean;
}
/** Warm-ups, stretches and conditioning. These don't earn muscle credits. */
export interface Move { id: string; name: string; role: 'warm' | 'hold' | 'cool' | 'cardio'; muscles: MuscleId[]; pic: string | null; similar?: boolean }

const NAMES: Record<string, string> = {
  ohp: 'Barbell overhead press', squat: 'Barbell back squat', shrug: 'Barbell shrug', lunge: 'Lunge',
  'bicep-curl': 'Dumbbell curl', 'lateral-raise': 'Dumbbell lateral raise', 'bench-press': 'Barbell bench press',
  'incline-bench-press': 'Incline barbell press', 'decline-bench-press': 'Decline dumbbell press',
  'decline-bench-press-barbell': 'Decline barbell press', 'decline-bench-press-ez-bar': 'Decline EZ-bar press',
  'incline-bench-ez-bar-press': 'Incline EZ-bar press', 'smith-machine-bulgarian-split': 'Smith machine Bulgarian split squat',
  'smith-machine-rdl': 'Smith machine Romanian deadlift', deadlift: 'Barbell deadlift', 'hip-thrust': 'Barbell hip thrust',
  'preacher-curl': 'EZ-bar preacher curl', 'reverse-curl': 'Barbell reverse curl', 'wrist-curl': 'Seated dumbbell wrist curl',
  'skull-crusher': 'Barbell skull crusher', 'upright-row': 'Barbell upright row', 'hip-abduction': 'Hip abduction machine',
  'hip-adduction': 'Hip adduction machine', 'isometric-neck-side': 'Side neck press hold', 'plate-loaded-glute-drive': 'Glute drive machine',
  'reverse-lunge': 'Dumbbell reverse lunge', 'romanian-deadlift': 'Barbell Romanian deadlift', dips: 'Chest dips',
  'pec-deck': 'Pec deck', 'v-bar-lat-pulldown': 'V-bar lat pulldown', 'v-bar-tricep-pushdown': 'V-bar triceps pushdown',
  't-bar-row': 'T-bar row', 'single-arm-db-row': 'Single-arm dumbbell row', 'captains-chair-knee-raise': 'Captain’s chair knee raise',
  'captains-chair-leg-raise': 'Captain’s chair leg raise', 'sumo-squat': 'Barbell sumo squat', 'chin-ups': 'Chin-ups', 'dumbbell-farmers-walk': 'Dumbbell farmer’s walk', 'kettlebell-farmers-walk': 'Kettlebell farmer’s walk',
};
function nameOf(id: string): string {
  if (NAMES[id]) return NAMES[id];
  const s = id.replace(/\bdb\b/g, 'dumbbell').replace(/ez-bar/g, 'EZ~bar').replace(/pull-up/g, 'pull~up').replace(/single-(arm|leg)/g, 'single~$1').replace(/(high|wide|stiff|close|reverse|neutral|cross|leg)-(foot|stance|leg|grip|body)/g, '$1~$2')
    .replace(/one-arm/g, 'one~arm').replace(/chest-supported/g, 'chest~supported').replace(/plate-loaded/g, 'plate~loaded').replace(/-/g, ' ').replace(/~/g, '-')
    .replace(/\btricep\b/g, 'triceps').replace(/\bbicep\b/g, 'biceps').replace('smith', 'Smith').replace('romanian', 'Romanian').replace('bulgarian', 'Bulgarian').replace('russian', 'Russian').replace('pallof', 'Pallof').replace('arnold', 'Arnold').replace('pendlay', 'Pendlay');
  return s[0].toUpperCase() + s.slice(1);
}

export const EXERCISES: Exercise[] = [
  ...PATTERN_IDS.flatMap((pattern) => P[pattern].ids.split(' ').filter(Boolean).map((id) => ({ id, name: nameOf(id), pattern, pic: id }))),
  ...(added.exercises as Exercise[]),
];
export const MOVES = added.moves as Move[];
/** Instagram demonstrations, by exercise or move id. */
export const REELS = added.reels as Record<string, { url: string; by: string; mention?: boolean }[]>;
export const EXERCISE = new Map(EXERCISES.map((e) => [e.id, e]));
export const exercisesIn = (p: PatternId) => EXERCISES.filter((e) => e.pattern === p);
