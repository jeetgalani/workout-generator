/** Every muscle a person can pick, and how much work it needs per session. */
export const GROUPS = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', traps: 'Traps and neck',
  triceps: 'Triceps', biceps: 'Biceps', forearms: 'Forearms', core: 'Abs and core',
  glutes: 'Glutes', legs: 'Legs', calves: 'Calves and shins',
} as const;
export type GroupId = keyof typeof GROUPS;

/**
 * target: credits needed when the whole group is picked. A direct set is worth 1
 * credit and an indirect set 0.5. Small supporting muscles get a lower target.
 * where: plain-language location used in the soreness summary.
 */
const M = {
  chest_upper: { group: 'chest', name: 'Upper chest', short: 'Upper', target: 4, where: 'just below your collarbones' },
  chest_mid: { group: 'chest', name: 'Mid chest', short: 'Mid', target: 4, where: 'across the middle of your chest' },
  chest_lower: { group: 'chest', name: 'Lower chest', short: 'Lower', target: 3, where: 'along the bottom edge of your chest' },
  lats: { group: 'back', name: 'Lats', short: 'Lats', target: 5, where: 'the sides of your back, below the armpits' },
  upper_back: { group: 'back', name: 'Upper and mid back', short: 'Upper and mid', target: 5, where: 'between your shoulder blades' },
  lower_back: { group: 'back', name: 'Lower back', short: 'Lower', target: 2, where: 'either side of your lower spine' },
  delt_front: { group: 'shoulders', name: 'Front shoulders', short: 'Front', target: 3, where: 'the front of your shoulders' },
  delt_side: { group: 'shoulders', name: 'Side shoulders', short: 'Side', target: 4, where: 'the outside of your shoulders' },
  delt_rear: { group: 'shoulders', name: 'Rear shoulders', short: 'Rear', target: 4, where: 'the back of your shoulders' },
  rotator: { group: 'shoulders', name: 'Rotator cuff', short: 'Rotator cuff', target: 1.5, where: 'over your shoulder blades' },
  traps: { group: 'traps', name: 'Upper traps', short: 'Upper traps', target: 4, where: 'between your neck and shoulders' },
  neck: { group: 'traps', name: 'Neck', short: 'Neck', target: 3, where: 'the sides and front of your neck' },
  tri_long: { group: 'triceps', name: 'Inner triceps (long head)', short: 'Long head', target: 4, where: 'the inner back of your upper arms' },
  tri_lat: { group: 'triceps', name: 'Outer triceps (lateral and medial heads)', short: 'Lateral and medial', target: 4, where: 'the outer back of your upper arms' },
  biceps_long: { group: 'biceps', name: 'Outer biceps (long head)', short: 'Long head', target: 4, where: 'the outer front of your upper arms' },
  biceps_short: { group: 'biceps', name: 'Inner biceps (short head)', short: 'Short head', target: 4, where: 'the inner front of your upper arms' },
  brachialis: { group: 'biceps', name: 'Brachialis (lower biceps area)', short: 'Brachialis', target: 3, where: 'just above the crease of your elbows' },
  fore_flex: { group: 'forearms', name: 'Forearm flexors', short: 'Flexors', target: 4, where: 'the palm side of your forearms' },
  fore_ext: { group: 'forearms', name: 'Forearm extensors', short: 'Extensors', target: 4, where: 'the back of your forearms' },
  brachiorad: { group: 'forearms', name: 'Brachioradialis (thumb-side forearm)', short: 'Brachioradialis', target: 3, where: 'the thumb side of your forearms' },
  abs_upper: { group: 'core', name: 'Upper abs', short: 'Upper abs', target: 3, where: 'your upper stomach' },
  abs_lower: { group: 'core', name: 'Lower abs', short: 'Lower abs', target: 4, where: 'below your belly button' },
  obliques: { group: 'core', name: 'Obliques', short: 'Obliques', target: 4, where: 'the sides of your waist' },
  deep_core: { group: 'core', name: 'Deep core', short: 'Deep core', target: 3, where: 'deep in your lower stomach' },
  glute_max: { group: 'glutes', name: 'Glute max', short: 'Max', target: 5, where: 'your buttocks' },
  glute_med: { group: 'glutes', name: 'Glute medius and minimus', short: 'Medius and minimus', target: 3, where: 'the upper outer side of your hips' },
  quads: { group: 'legs', name: 'Quads', short: 'Quads', target: 5, where: 'the front of your thighs' },
  hams: { group: 'legs', name: 'Hamstrings', short: 'Hamstrings', target: 5, where: 'the back of your thighs' },
  adductors: { group: 'legs', name: 'Inner thighs', short: 'Inner thighs', target: 2, where: 'your inner thighs' },
  hip_flexors: { group: 'legs', name: 'Hip flexors', short: 'Hip flexors', target: 2, where: 'the front of your hips' },
  gastroc: { group: 'calves', name: 'Gastrocnemius (upper calf)', short: 'Gastrocnemius', target: 4, where: 'the thick upper part of your calves' },
  soleus: { group: 'calves', name: 'Soleus (lower calf)', short: 'Soleus', target: 4, where: 'your lower calves' },
  tibialis: { group: 'calves', name: 'Shins (tibialis)', short: 'Shins', target: 2, where: 'the front of your shins' },
} as const satisfies Record<string, { group: GroupId; name: string; short: string; target: number; where: string }>;

export type MuscleId = keyof typeof M;
export const MUSCLES: Record<MuscleId, { group: GroupId; name: string; short: string; target: number; where: string }> = M;
export const MUSCLE_IDS = Object.keys(M) as MuscleId[];
export const GROUP_IDS = Object.keys(GROUPS) as GroupId[];
export const musclesIn = (g: GroupId) => MUSCLE_IDS.filter((m) => MUSCLES[m].group === g);
