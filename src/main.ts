import '@fontsource-variable/archivo/wdth.css';
import './style.css';
import { bodySvg, type Shade } from './body';
import { describe, generate, list, restore, soreness, swap, swapsFor, type Item, type Request, type Workout } from './engine';
import { EXERCISE, EXERCISES, KINDS, MOVES, PATTERNS, REELS, type Exercise, type Move } from './exercises';
import { GROUP_IDS, GROUPS, MUSCLES, musclesIn, type GroupId, type MuscleId } from './muscles';
import { AREA_IDS, AREAS, reaches, videoFor, type AreaId } from './mobility';
import stills from './stills.json';
import { addHistory, getHistory, getKept, setKept } from './store';

const app = document.querySelector<HTMLDivElement>('#app')!;
const groups = new Set<GroupId>(), muscles = new Set<MuscleId>(), areas = new Set<AreaId>();
let workout: Workout | null = null, split: Request[] | null = null;

app.innerHTML = `
<header>
  <h1>What are you training today?</h1>
  <p>Tap the body or choose from the list. You’ll get a gym workout with sets, reps, order and demonstrations, or a mobility routine with videos.</p>
</header>
<main>
  <section id="kept" aria-label="Kept workouts" hidden></section>
  <section class="picker" aria-label="Choose muscles">
    <div class="figures" id="pick-body"></div>
    <div>
      <div class="choices mobility" id="mobility" role="group" aria-labelledby="name-mobility"><h3 id="name-mobility">Mobility</h3><p class="hint">Drills, stretches and balance work to move more freely. Choose areas for a routine on its own, or add them to a workout below.</p></div>
      <p class="hint">Choose “All” for a whole group. Add a specific muscle to give it extra work, or choose it alone to train only that.</p>
      <div class="groups" id="groups"></div>
    </div>
  </section>
  <div class="bar"><p id="picked" aria-live="polite"></p><button class="quiet" id="clear">Clear</button><button class="primary" id="build">Build workout</button></div>
  <section id="result" tabindex="-1" aria-label="Your workout"></section>
  <section id="library"><h2>All exercises</h2><p class="note">${EXERCISES.length + MOVES.length} in total. Advanced exercises are only offered when you swap. Cardio and jumps are listed here but never added to a workout.</p><div id="lists"></div></section>
</main>
<footer>
  <p>General fitness information, not medical advice. If you’re injured, pregnant or have a health condition, check with a professional first. Start light, and stop if you feel sharp pain.</p>
  <p>Exercise data by <a href="https://repdb.co">RepDB (repdb.co)</a>. Videos belong to their creators and are played by Instagram, which only loads when you tap Play video. Body outline adapted from <a href="https://github.com/HichamELBSI/react-native-body-highlighter">react-native-body-highlighter</a> by Hicham Elabbassi, MIT license.</p>
</footer>
<dialog id="demo" aria-label="Exercise demonstration"></dialog>
<dialog id="video" aria-label="Exercise video"></dialog>
<dialog id="swap" aria-label="Swap exercise"></dialog>`;

const $ = <T extends HTMLElement>(s: string) => app.querySelector<T>(s)!;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const request = (): Request => ({ groups: [...groups], muscles: [...muscles], ...(areas.size ? { mobility: AREA_IDS.filter((a) => areas.has(a)) } : {}) });
const nothing = () => !groups.size && !muscles.size && !areas.size;

function drawPicker() {
  const shades: Partial<Record<MuscleId, Shade>> = {};
  for (const a of areas) for (const m of AREAS[a].muscles) shades[m] = 'move';
  for (const g of groups) {
    const focused = musclesIn(g).some((m) => muscles.has(m));
    for (const m of musclesIn(g)) shades[m] = focused ? 'some' : 'main';
  }
  for (const m of muscles) shades[m] = 'main';
  $('#pick-body').innerHTML = `<figure>${bodySvg('front', shades, 'Front of the body', true)}<figcaption>Front</figcaption></figure><figure>${bodySvg('back', shades, 'Back of the body', true)}<figcaption>Back</figcaption></figure>`;
  const empty = nothing();
  $('#picked').textContent = empty ? 'Nothing chosen yet' : describe(request());
  $<HTMLButtonElement>('#build').disabled = empty;
  $('#clear').hidden = empty;
  app.querySelectorAll<HTMLButtonElement>('[data-area]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.area === 'all' ? areas.size === AREA_IDS.length : areas.has(b.dataset.area as AreaId))));
  app.querySelectorAll<HTMLButtonElement>('[data-group]').forEach((b) => b.setAttribute('aria-pressed', String(groups.has(b.dataset.group as GroupId))));
  app.querySelectorAll<HTMLButtonElement>('button[data-muscle]').forEach((b) => b.setAttribute('aria-pressed', String(muscles.has(b.dataset.muscle as MuscleId))));
}
$('#mobility').insertAdjacentHTML('beforeend', `<button class="chip" data-area="all" aria-label="Full-body mobility">Full body</button>${AREA_IDS.map((a) => `<button class="chip" data-area="${a}" aria-label="${AREAS[a].name} mobility">${AREAS[a].name}</button>`).join('')}`);
$('#groups').innerHTML = GROUP_IDS.map((g) => `<div class="choices" role="group" aria-labelledby="name-${g}"><h3 id="name-${g}">${GROUPS[g]}</h3><button class="chip" data-group="${g}" aria-label="All ${GROUPS[g].toLowerCase()}">All</button>${musclesIn(g).map((m) => `<button class="chip" data-muscle="${m}" aria-label="${MUSCLES[m].name}">${MUSCLES[m].short}</button>`).join('')}</div>`).join('');

type Shown = Exercise | Move;
const MOVE = new Map(MOVES.map((m) => [m.id, m]));
const find = (id: string): Shown => EXERCISE.get(id) ?? MOVE.get(id)!;
const still = (e: Shown) => stills.includes(e.pic!);
const src = (e: Shown, n: number) => `./exercises/${e.pic}-${n}.webp`;
function demo(e: Shown) {
  if (!e.pic) return `<span class="demo none">${REELS[e.id][0].mention ? 'No demo yet' : 'Video on Instagram'}</span>`;
  return `<span class="demo${still(e) ? '' : ' loops'}"><img src="${src(e, 1)}" alt="" width="512" height="512">${still(e) ? '' : `<img src="${src(e, 2)}" alt="" width="512" height="512">`}</span>`;
}
const blank = (e: Shown) => `<span class="blank">${REELS[e.id][0].mention ? 'No demo' : 'Reel'}</span>`;
function reels(e: Shown, all = false) {
  const list = REELS[e.id] ?? [];
  return (all ? list : list.slice(0, 1)).map((r) => `<a class="reel" href="${esc(r.url)}" target="_blank" rel="noopener">${r.by ? `${r.mention ? 'Mentioned by' : 'Watch'} ${esc('@' + r.by)}` : 'Watch reel'}<span class="sr">, ${esc(e.name)} on Instagram</span></a>`).join('');
}
/** The picture opens a larger view; without a picture, the tile goes straight to the reel. */
function tile(e: Shown) {
  return e.pic ? `<button data-demo="${e.id}" aria-label="Enlarge ${esc(e.name)} demonstration">${demo(e)}</button>`
    : `<a href="${esc(REELS[e.id][0].url)}" target="_blank" rel="noopener" aria-label="${REELS[e.id][0].mention ? 'Post that mentions' : 'Watch'} ${esc(e.name)} on Instagram">${demo(e)}</a>`;
}
const names = (ms: MuscleId[]) => list(ms.map((m) => MUSCLES[m].name.replace(/ \(.*\)/, '').toLowerCase()));
function why(i: Item) {
  const credit = PATTERNS[i.exercise.pattern].credit, ms = Object.keys(credit) as MuscleId[];
  const wanted = ms.filter((m) => credit[m] === 1 && workout!.need.credits[m]);
  const helps = ms.filter((m) => !wanted.includes(m) && workout!.need.credits[m]);
  return `Chosen for ${names(wanted)}.${helps.length ? ` Also counts toward ${names(helps)}.` : ''}`;
}

function table(items: Item[]) {
  return `<section class="block"><h3>Workout</h3><table>
  <thead><tr><th scope="col">Order</th><th scope="col"><span class="sr">Demonstration</span></th><th scope="col">Exercise</th><th scope="col">Muscle group</th><th scope="col">Sets</th><th scope="col">Reps</th><th scope="col">Rest</th></tr></thead>
  <tbody>${items.map((i, n) => {
    const e = i.exercise, k = KINDS[PATTERNS[e.pattern].kind];
    return `<tr><td class="order">${n + 1}</td>
    <td class="pic">${tile(e)}</td>
    <td class="what"><strong>${esc(e.name)}</strong><span class="why">${why(i)}</span><span class="links"><button class="link" data-swap="${e.id}" aria-label="Swap ${esc(e.name)}">Swap</button>${reels(e)}</span></td>
    <td class="group">${GROUPS[i.group]}</td>
    <td class="num" data-label="Sets">${i.sets}</td><td class="num" data-label="Reps">${k.reps}</td><td class="num" data-label="Rest">${k.rest}</td></tr>`;
  }).join('')}</tbody></table></section>`;
}

const DOSE = { warm: '8–10 slow reps', hold: 'Hold for 30 seconds', cool: 'Hold for 30–45 seconds', cardio: '' };
function moveList(title: string, note: string, moves: Move[]) {
  return `<section class="moves"><h3>${title}</h3><p class="note">${note}</p>${moves.length ? `<ul>${moves.map((m) => `<li><div class="pic">${tile(m)}</div><div><strong>${esc(m.name)}</strong><span class="why">${DOSE[m.role]}</span>${reels(m)}</div></li>`).join('')}</ul>` : ''}</section>`;
}

const MOBILITY_DOSE = { warm: '2 sets of 8–10 slow reps', hold: 'Hold for 30 seconds, twice', cool: 'Hold for 30 seconds, twice', cardio: '' };
/** Plays on the page when Instagram allows it. Otherwise links to the reel. */
const watch = (m: Move) => (videoFor(m.id) ? `<button class="play" data-play="${m.id}" aria-label="Play ${esc(m.name)} video">Play video</button>` : reels(m));
function mobilityList(w: Workout, alone: boolean) {
  const chosen = w.request.mobility ?? [];
  return `<section class="moves mobility-list"><h3>${alone ? 'Your routine' : 'Mobility'}</h3><p class="note">${alone ? 'Walk or cycle easily for a few minutes first. ' : 'Do this after lifting, while you’re warm. '}Start with the moving drills, finish with the holds, and do both sides where it applies. Stretch until you feel tension, never pain.</p>
  <ol>${w.mobility.map((m) => `<li><div class="pic">${m.pic || !videoFor(m.id) ? tile(m) : `<button data-play="${m.id}" aria-label="Play ${esc(m.name)} video"><span class="demo none">Play video</span></button>`}</div><div><strong>${esc(m.name)}</strong><span class="why">${MOBILITY_DOSE[m.role]}</span><span class="why">For ${list(chosen.filter((a) => reaches(m, a)).map((a) => AREAS[a].name.toLowerCase()))}</span>${watch(m)}</div></li>`).join('')}</ol></section>`;
}

function sorePanel(w: Workout) {
  const { main, some } = soreness(w);
  const shades: Partial<Record<MuscleId, Shade>> = {};
  main.forEach((m) => (shades[m] = 'main')); some.forEach((m) => (shades[m] = 'some'));
  const label = `yellow highlights on ${names(main)}`;
  return `<section class="sore"><h3>Where you’ll likely be sore tomorrow</h3>
  <div class="figures"><figure>${bodySvg('front', shades, `Front view, ${label}`)}<figcaption>Front</figcaption></figure><figure>${bodySvg('back', shades, `Back view, ${label}`)}<figcaption>Back</figcaption></figure></div>
  <h4><i class="key main"></i>Most likely</h4>
  <ul>${main.map((m) => `<li><strong>${MUSCLES[m].name}</strong>, ${MUSCLES[m].where}</li>`).join('')}</ul>
  ${some.length ? `<h4><i class="key some"></i>Possibly, but milder</h4><p>${names(some).replace(/^./, (c) => c.toUpperCase())}.</p>` : ''}
  <p class="note">Soreness usually peaks one to three days after training and differs from person to person. You can have a good workout without it.</p></section>`;
}

const sameRequest = (a: Request, b: Request) => JSON.stringify(a) === JSON.stringify(b);
const ids = (w: Workout) => w.items.map((i) => i.exercise.id);
const moveIds = (w: Workout) => [...w.warmup, ...w.stretches].map((m) => m.id);
const mobilityIds = (w: Workout) => w.mobility.map((m) => m.id);
const same = (a: string[], b: string[]) => [...a].sort().join() === [...b].sort().join();
const remember = (w: Workout) => addHistory([...ids(w), ...moveIds(w), ...mobilityIds(w)]);
const isKept = (w: Workout) => getKept().some((k) => same(k.items.map((i) => i.id), ids(w)) && same(k.mobility ?? [], mobilityIds(w)));

function drawResult() {
  const el = $('#result');
  if (!workout && !split) { el.innerHTML = ''; return; }
  let html = '';
  if (split) {
    html += `<div class="split"><h2>That’s more than one session</h2><p>Reaching every target would take more than 20 sets, so it’s divided into ${split.length} days. Choose a day to build it.</p><div class="days">${split.map((r, i) => `<button class="day" data-day="${i}" aria-pressed="${!!workout && sameRequest(workout.request, r)}"><b>Day ${i + 1}</b> ${esc(describe(r))}</button>`).join('')}</div></div>`;
  }
  if (workout) {
    const w = workout, alone = !w.items.length, moving = Math.round(w.mobility.length * 2.5 / 5) * 5;
    html += `<div class="top"><h2>${esc(describe(w.request))}</h2>
    <p>${alone ? `${w.mobility.length} moves in about ${moving} minutes.` : `${w.totalSets} sets in about ${w.minutes} minutes, plus warm-up and stretching.${moving ? ` Mobility adds about ${moving} minutes.` : ''}`}${w.trimmed ? ' Each muscle gets slightly less work than usual so everything fits in one session.' : ''}</p>
    <div class="actions"><button class="primary" id="again">New version</button><button id="keep" ${isKept(w) ? 'disabled' : ''}>${isKept(w) ? 'Kept' : 'Keep this workout'}</button><button id="pause" aria-pressed="${el.classList.contains('paused')}">Pause demos</button></div></div>`;
    html += alone ? mobilityList(w, true) : `<div class="columns"><div>${moveList('Warm-up', 'Do both sides where it applies, then one or two lighter sets of your first exercise.', w.warmup)}${table(w.items)}
    <p class="note">Heavy lifts come first while you’re fresh. After that, exercises alternate between muscles so each one gets a break.</p><p class="note">Tap a picture to enlarge it and see a form tip.</p><p class="note">Pick a weight that leaves you one to three good reps short of failure on each set. When you reach the top of the rep range on every set, add a little weight next time.</p>${w.mobility.length ? mobilityList(w, false) : ''}${w.stretches.length ? moveList('Stretches for afterwards', 'Ease into each one and do both sides where it applies. It should never hurt.', w.stretches) : ''}</div>${sorePanel(w)}</div>`;
  }
  el.innerHTML = html;
}

function summary(all: string[]) {
  const known = all.flatMap((id) => find(id)?.name ?? []);
  return known.slice(0, 2).map(esc).join(', ') + (known.length > 2 ? ` and ${known.length - 2} more` : '');
}
function drawKept() {
  const kept = getKept(), el = $('#kept');
  el.hidden = !kept.length;
  el.innerHTML = `<h2>Kept workouts</h2><ul>${kept.map((k, i) => `<li><button class="link" data-open="${i}">${esc(k.name)}</button><span>${summary([...k.items.map((x) => x.id), ...(k.mobility ?? [])])}</span><button class="quiet" data-remove="${i}" aria-label="Remove ${esc(k.name)}">Remove</button></li>`).join('')}</ul>`;
}

function show() {
  drawResult();
  const el = $('#result');
  el.focus({ preventScroll: true });
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
function build(req: Request, keepSplit = false) {
  const button = $<HTMLButtonElement>('#build');
  button.textContent = 'Building…'; button.disabled = true;
  setTimeout(() => {
    const r = generate(req, getHistory());
    if (!keepSplit) split = null;
    if (r.ok) { workout = r.workout; remember(workout); } else { workout = null; split = r.split; }
    button.textContent = 'Build workout'; button.disabled = nothing();
    show();
  }, 30);
}
const toggle = <T>(s: Set<T>, v: T) => (s.has(v) ? s.delete(v) : s.add(v));

app.addEventListener('click', (ev) => {
  const t = (ev.target as Element).closest<HTMLElement | SVGElement>('button, [data-muscle], dialog');
  if (!t) return;
  const d = t.dataset;
  if (t instanceof HTMLDialogElement) { if (ev.target === t) t.close(); return; }
  if (d.group) { toggle(groups, d.group as GroupId); drawPicker(); }
  else if (d.muscle) { toggle(muscles, d.muscle as MuscleId); drawPicker(); }
  else if (d.area === 'all') { const full = areas.size === AREA_IDS.length; areas.clear(); if (!full) AREA_IDS.forEach((a) => areas.add(a)); drawPicker(); }
  else if (d.area) { toggle(areas, d.area as AreaId); drawPicker(); }
  else if (t.id === 'clear') { groups.clear(); muscles.clear(); areas.clear(); drawPicker(); }
  else if (t.id === 'build') build(request());
  else if (t.id === 'again') build(workout!.request, true);
  else if (d.day) build(split![+d.day], true);
  else if (t.id === 'pause') { const on = $('#result').classList.toggle('paused'); t.setAttribute('aria-pressed', String(on)); }
  else if (t.id === 'keep') {
    setKept([{ name: describe(workout!.request), request: workout!.request, items: workout!.items.map((i) => ({ id: i.exercise.id, sets: i.sets })), moves: moveIds(workout!), mobility: mobilityIds(workout!) }, ...getKept()].slice(0, 20));
    drawKept(); drawResult(); $('#again').focus();
  }
  else if (d.open) {
    const k = getKept()[+d.open], w = restore(k.request, k.items, k.moves, k.mobility);
    if (w) { workout = w; split = null; show(); }
    else { setKept(getKept().filter((_, i) => i !== +d.open!)); drawKept(); }
  }
  else if (d.remove) { setKept(getKept().filter((_, i) => i !== +d.remove!)); drawKept(); drawResult(); }
  else if (d.demo) {
    const e = find(d.demo), box = $<HTMLDialogElement>('#demo');
    box.innerHTML = `${demo(e)}<div class="body-text"><h3>${esc(e.name)}</h3>${e.similar ? '<p class="note">The picture shows a similar version of this exercise.</p>' : ''}${'pattern' in e ? `<p>${esc(PATTERNS[e.pattern].cue)}</p>` : DOSE[e.role] ? `<p>${DOSE[e.role]}.</p>` : ''}${REELS[e.id] ? `<p class="links">${reels(e, true)}</p>` : ''}<button class="primary" data-close="demo">Close</button></div>`;
    box.showModal();
  }
  else if (d.play) {
    const e = find(d.play), v = videoFor(e.id)!, box = $<HTMLDialogElement>('#video');
    box.innerHTML = `<div class="body-text"><h3>${esc(e.name)}</h3>${v.shared ? '<p class="note">This video covers several moves, so skip to this one.</p>' : ''}</div>
    <iframe src="${esc(v.embed)}" title="${esc(e.name)} video on Instagram" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>
    <div class="body-text links"><button class="primary" data-close="video">Close</button><a class="reel" href="${esc(v.url)}" target="_blank" rel="noopener">Open on Instagram</a></div>`;
    box.showModal();
  }
  else if (d.swap) {
    const box = $<HTMLDialogElement>('#swap'), from = EXERCISE.get(d.swap)!, options = swapsFor(workout!, from.id);
    box.innerHTML = `<div class="body-text"><h3>Swap ${esc(from.name.replace(/^([A-Z])(?=[a-z])/, (c) => c.toLowerCase()))}</h3><p>${options.length ? 'These keep every muscle on target.' : 'Nothing else in the list trains this muscle as well, so there’s no good swap.'}</p></div>
    <ul class="options">${options.map((e) => `<li><button data-from="${from.id}" data-to="${e.id}">${e.pic ? `<img src="${src(e, still(e) ? 1 : 2)}" alt="" loading="lazy" width="64" height="64">` : blank(e)}<span>${esc(e.name)}${e.manual ? ' <em>Advanced</em>' : ''}</span></button></li>`).join('')}</ul><div class="body-text"><button data-close="swap">Cancel</button></div>`;
    box.showModal(); box.scrollTop = 0;
  }
  else if (d.to) {
    workout = swap(workout!, d.from!, d.to); remember(workout);
    $<HTMLDialogElement>('#swap').close(); drawResult();
    app.querySelector<HTMLElement>(`[data-swap="${d.to}"]`)?.focus();
  }
  else if (d.close) $<HTMLDialogElement>('#' + d.close).close();
});

// Emptying the box stops the video, however it was closed.
$('#video').addEventListener('close', () => { $('#video').innerHTML = ''; });

// The full list, filled in when a group is opened so its pictures don't slow the page down.
const TAGS = { warm: 'Warm-up', hold: 'Warm-up', cool: 'Stretch', cardio: 'Cardio and jumps' };
const library = GROUP_IDS.map((g) => ({ g, items: [
  ...EXERCISES.filter((e) => PATTERNS[e.pattern].home === g), ...MOVES.filter((m) => MUSCLES[m.muscles[0]].group === g),
] as Shown[] }));
$('#lists').innerHTML = library.map(({ g, items }) => `<details data-list="${g}"><summary>${GROUPS[g]} <span>${items.length}</span></summary></details>`).join('');
$('#lists').addEventListener('toggle', (ev) => {
  const el = ev.target as HTMLDetailsElement;
  if (!el.open || el.querySelector('ul')) return;
  const { items } = library.find((x) => x.g === el.dataset.list)!;
  el.insertAdjacentHTML('beforeend', `<ul>${[...items].sort((a, b) => a.name.localeCompare(b.name)).map((e) => {
    const tag = 'role' in e ? TAGS[e.role] : e.manual ? 'Advanced' : '';
    return `<li>${e.pic ? `<button class="thumb" data-demo="${e.id}" aria-label="Enlarge ${esc(e.name)} demonstration"><img src="${src(e, still(e) ? 1 : 2)}" alt="" loading="lazy" width="64" height="64"></button>` : blank(e)}<div><strong>${esc(e.name)}</strong>${tag ? `<em>${tag}</em>` : ''}${reels(e)}</div></li>`;
  }).join('')}</ul>`);
}, true);

drawPicker();
drawKept();
