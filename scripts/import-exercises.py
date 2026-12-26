"""Build src/added.json and copy every picture the site uses.
Usage: python3 scripts/import-exercises.py <path to a clone of RepDB's exercise-dataset>
Reads each CSV and mapping file listed in LISTS, plus src/exercises.ts. Stops if any CSV row isn't mapped."""
import csv, json, re, shutil, sys, unicodedata
from pathlib import Path
root = Path(__file__).parent.parent; repdb = Path(sys.argv[1])
db = {x['id']: x for x in json.loads((repdb / 'exercises.json').read_text())['exercises']}
src = (root / 'src/exercises.ts').read_text()
base = [i for m in re.findall(r"ids: '([^']*)'", src) for i in m.split()]
patterns = set(re.findall(r"^  (\w+): \{ home:", src, re.M))
muscles = set(re.findall(r"^  (\w+): \{ group:", (root / 'src/muscles.ts').read_text(), re.M))
def read(f): return csv.DictReader((root / 'data' / f).open(encoding='utf-8-sig'))
# Every list becomes name -> links, creators, and whether the link only mentions the exercise.
first = {r['workout_name']: {'urls': r['source_urls'].split('; '), 'by': r['creator_usernames'].split('; '), 'mention': False} for r in read('instagram-exercises.csv')}
second = {r['exercise_name']: {'urls': [r['screenshot_url']], 'by': [r['creator'].lstrip('@')], 'mention': 'caption example' in r['exercise_name']} for r in read('protein-papi-core.csv')}
third = {r['exercise_name']: {'urls': r['screenshot_urls'].split('; '), 'by': r['creators'].split('; '), 'mention': False} for r in read('protein-papi-landmine.csv')}
LISTS = [(first, 'instagram-mapping.txt'), (second, 'protein-papi-core-mapping.txt'), (third, 'protein-papi-landmine-mapping.txt')]
rows = {**first, **second, **third}
assert len(rows) == sum(len(l) for l, _ in LISTS), 'the same name is in two lists'
TIDY = {'DB': 'dumbbell', 'KB': 'kettlebell', 'BB': 'barbell', 'RDL': 'RDL', 'RDLs': 'RDLs', 'ROM': 'ROM', 'T-Spine': 'T-spine', 'Copenhagen': 'Copenhagen', 'Petersons': 'Petersons', 'Peterson': 'Peterson', 'Swiss': 'Swiss', 'Norwegian': 'Norwegian', 'Romanian': 'Romanian', 'Spiderman': 'Spiderman', 'McGregors': 'McGregors', 'Cossack': 'Cossack', "World's": 'World’s', "Child's": 'Child’s'}
def name(n):
    words = [TIDY.get(w, w.lower()) for w in n.split()]
    s = ' '.join(words); return s[0].upper() + s[1:]
def slug(n): return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', n.replace("'", '')).lower()).strip('-')
exercises, moves, same, seen = [], [], [], set()
ids = set(base); where = {}
for line in [l for _, f in LISTS for l in (root / 'data' / f).read_text().splitlines()]:
    if not line or line.startswith('#'): continue
    n, what, *more = line.split('|'); pic = more[0].strip() if more else ''
    shown = more[1].strip() if len(more) > 1 else name(n)
    assert n in rows and n not in seen, f'unknown or repeated row: {n}'
    seen.add(n); kind, *rest = what.split()
    if kind == '=': same.append((n, rest[0])); continue
    similar = pic.startswith('~'); pic = pic.lstrip('~')
    assert not pic or pic in db, f'no RepDB picture {pic}'
    # Exact pictures lend their id, so the same movement can't be added twice.
    id_ = pic if pic and not similar else slug(shown if len(more) > 1 else n)
    assert id_ not in ids, f'{n}: {id_} is already in the list'
    ids.add(id_); where[n] = id_
    item = {'id': id_, 'name': shown, 'pic': pic or None}
    if similar: item['similar'] = True
    if kind in '+!':
        assert rest[0] in patterns, rest
        item['pattern'] = rest[0]
        if kind == '!': item['manual'] = True
        exercises.append(item)
    else:
        assert kind in ('warm', 'hold', 'cool', 'cardio') and set(rest) <= muscles, line
        moves.append({**item, 'role': kind, 'muscles': rest})
missing = set(rows) - seen
assert not missing, f'rows without a home: {missing}'
for n, id_ in same:
    assert id_ in ids, f'{n}: {id_} does not exist'
    where[n] = id_
reels = {}
for n, id_ in where.items():
    urls, by, mention = rows[n]['urls'], rows[n]['by'], rows[n]['mention']
    # A caption mention isn't a demonstration, so only link it when there's nothing else to show.
    if mention and next((e for e in exercises if e['id'] == id_ and not e['pic']), None) is None: continue
    for k, u in enumerate(urls):
        assert u.startswith('https://www.instagram.com/')
        # Creators are listed once each, so only name one when it's certain.
        who = by[k] if len(by) == len(urls) else by[0] if len(by) == 1 else ''
        if all(r['url'] != u for r in reels.setdefault(id_, [])): reels[id_].append({'url': u, 'by': who, **({'mention': True} if mention else {})})
# Once there's a real demonstration, drop links that only mention the exercise.
for k, v in reels.items():
    if any('mention' not in r for r in v): reels[k] = [r for r in v if 'mention' not in r]
(root / 'src/added.json').write_text(json.dumps({'exercises': exercises, 'moves': moves, 'reels': reels}, indent=1, ensure_ascii=False) + '\n')
pics = sorted(set(base) | {x['pic'] for x in exercises + moves if x['pic']})
out = root / 'public/exercises'; out.mkdir(parents=True, exist_ok=True)
for f in out.glob('*.webp'): f.unlink()
for i in pics:
    for k, p in enumerate(db[i]['images']['flat'].values(), 1): shutil.copy(repdb / p, out / f'{i}-{k}.webp')
stills = [i for i in pics if len(db[i]['images']['flat']) == 1]
(root / 'src/stills.json').write_text(json.dumps(stills, indent=1) + '\n')
allnew = exercises + moves
for listed, f in LISTS: print(f, len(listed), 'rows:', sum(n in listed for n, _ in same), 'already covered')
print(f"{len(rows)} CSV rows: {len(same)} already covered, {len(allnew)} added")
print(f"added: {len(exercises)} strength ({sum('manual' in e for e in exercises)} swap-only), " + ', '.join(f"{sum(m['role'] == r for m in moves)} {r}" for r in ('warm', 'hold', 'cool', 'cardio')))
print(f"new with exact picture {sum(bool(e['pic']) and 'similar' not in e for e in allnew)}, similar {sum('similar' in e for e in allnew)}, reel only {sum(not e['pic'] for e in allnew)}")
print('same as another CSV row, not the original list:', [n for n, i in same if i not in base])
