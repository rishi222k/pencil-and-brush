# Breaks the guardrails on purpose, each in its own throwaway copy, and checks that the tests notice every one. Run: bash lab/mutate-guard.sh
set -u; root=$PWD; work=$(mktemp -d) || exit 1 # the system clears these copies by itself
try() { d=$(mktemp -d "$work/XXXXXX"); mkdir -p "$d/tests"; cp -R src "$d/src"; cp tests/guard.test.ts tests/api.test.ts tests/talk.test.ts tests/wire.test.ts "$d/tests/"; cp vitest.config.mts tsconfig.json package.json "$d/"; ln -s "$root/node_modules" "$d/node_modules"
  node -e 'const fs=require("fs");const [f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");if(!s.includes(a)){process.exit(1)}fs.writeFileSync(f,s.replace(a,()=>b))' "$d/src/$1" "$2" "$3" || { echo "NOT FOUND: $4"; return; }
  if "$root/node_modules/.bin/vitest" run --root "$d" >"$d/log" 2>&1; then echo "NOT NOTICED: $4"; elif grep -qE "AssertionError|Error: no (trouble|words)" "$d/log"; then echo "noticed: $4"; else echo "DID NOT RUN: $4"; fi; }
all() {
try server/http.ts 'const MINUTE' 'const MINUTE' "control, nothing broken" &
try server/http.ts 'filter((p) => now - p.at < c.ms)' 'filter((p, _, a) => now - a[0].at < c.ms)' "starts every hour afresh, so two hours can be spent at once" &
try server/http.ts 'if (e instanceof HttpError && e.status === 400) undo();' '' "a request we refused uses up money" &
try server/http.ts ', { key: "day:rupees:all", amount: rupees, most: RUPEES_A_DAY, ms: DAY }' '' "no daily limit in rupees" &
wait
try server/http.ts 'PRICE.look * (b.live === true ? looks(b.lesson, b.step) + extra(b.notice === true, !!b.open) : 1)' 'PRICE.look' "a closer look costs the same as one look" &
try server/sarvam.ts 'if (sure) found[b.near!.part] = sure;' '' "looks closer and ignores what it saw" &
wait
try server/sarvam.ts 'jpeg(await open().extract({ left, top, width, height })' 'jpeg(await open()' "the closer look is the whole page again" &
try server/http.ts 'if (!visitor) throw' 'if (false) throw' "works without a pass" &
try app/api/talk/route.ts 'if (pay(PRICE.meaning, who)) throw' 'if (false) throw' "live talking opens with no money left" &
wait
try server/talk.ts 'if (pay(rupees)) return;' 'pay(rupees); return;' "live talking carries on past the limit" &
try server/talk.ts 'spend(text.length * PRICE.letter);' '' "the live voice is free" &
try server/talk.ts 'sound += b.length;' '' "listening is free" &
wait
try live/wire.ts 'new WebSocket(this.url())' 'new WebSocket("ws://x")' "comes back with an old pass" &
wait; }
all | tee "$work/said"; echo "$(grep -c "^noticed" "$work/said") of 12 noticed"; grep -q "NOT NOTICED: control" "$work/said" && [ "$(grep -cv "^noticed" "$work/said")" = 1 ]
