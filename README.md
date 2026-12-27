# Workout generator

Pick muscle groups or specific muscles and get a gym workout: exercises in order, sets, reps, rest, demonstrations, and a map of where you'll likely be sore. It's a static site with no accounts or server.

Exercise data by [RepDB](https://repdb.co). See `THIRD-PARTY.md` for all licenses.

## Run it

```sh
npm install
npm run dev      # open the address it prints
npm test         # check the workout rules
npm run build    # output goes to dist/
```

## Publish it

1. Push this folder to a GitHub repository on the `main` branch.
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab and run **Test and publish**. Later pushes to `main` publish by themselves, but only if the tests pass.

To undo a bad release, revert the commit and push.

## How a workout is chosen

- Each set earns 1 credit for a muscle it trains directly and 0.5 for one it trains indirectly.
- Every muscle has a target. A muscle picked by name gets at least 5 credits and 3 direct sets where the exercise list allows.
- The picker searches for the smallest workouts that reach every target, then drops any exercise or set that isn't needed.
- Workouts scoring close to the best, with at most one extra set, count as equally good. It uses the one with the fewest exercises from your last 8 workouts, which are stored in your browser.
- One session has at most 20 sets, and no muscle gets more than 11 credits. If the full targets don't fit, it tries 75% of them, then splits the request into days.

- Heavy lifts go first. The rest are put in the order with the least back-to-back work for the same muscles; every possible order is compared.
- Warm-ups and stretches are matched to the muscles trained directly. They don't count toward the 20 sets.

The credits, targets and rep ranges are design choices informed by ACSM's 2026 guidance (about 10 weekly sets per muscle group) and research on sets per session. They are not a medical or coaching standard.

## Mobility

- Pick areas under **Mobility**, alone or alongside muscles. One area gives 5 moves, and the full body gives 10.
- It draws on every stretch, mobility drill and balance drill in the list. Cardio and strength are left out.
- Each routine covers every chosen area, puts moving drills before holds, avoids near-identical moves, and prefers ones you haven't had recently.
- Videos play on the page when Instagram allows it. The list of reels that do is `PLAYS` in `src/mobility.ts`. To check a new reel, open its address with `embed/` on the end. If it shows a play button without “Watch on Instagram”, add its code to the list.

## Where to change things

| File | What it holds |
|---|---|
| `src/exercises.ts` | Exercises, muscle credits, rep ranges and form tips. **Have a trainer review this one.** |
| `src/muscles.ts` | Muscles, groups and targets |
| `src/engine.ts` | The workout picker |
| `src/mobility.ts` | Mobility areas, routine picker and playable videos |
| `src/main.ts`, `src/style.css` | The page |

## Exercises from Instagram

The `.csv` files in `data` are the original lists. The matching `-mapping.txt` files say where each row went; the codes are explained in `instagram-mapping.txt`. After changing either one, or the ids in `src/exercises.ts`, run:

```sh
python3 scripts/import-exercises.py <path to a clone of RepDB's exercise-dataset>
```

It stops if a row has no home or an exercise would be added twice. Reels are linked, not copied.
