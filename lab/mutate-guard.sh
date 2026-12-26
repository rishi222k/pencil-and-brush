# Breaks the guardrails on purpose, each in its own throwaway copy, and checks that the tests notice every one. Run: bash lab/mutate-guard.sh
set -u; root=$PWD; work=$(mktemp -d) || exit 1 # the system clears these copies by itself
try() { d=$(mktemp -d "$work/XXXXXX"); mkdir -p "$d/tests"; cp -R src "$d/src"; cp tests/guard.test.ts tests/api.test.ts tests/talk.test.ts tests/wire.test.ts "$d/tests/"; cp vitest.config.mts tsconfig.json package.json "$d/"; ln -s "$root/node_modules" "$d/node_modules"
  node -e 'const fs=require("fs");const [f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");if(!s.includes(a)){process.exit(1)}fs.writeFileSync(f,s.replace(a,()=>b))' "$d/src/$1" "$2" "$3" || { echo "NOT FOUND: $4"; return; }
  if "$root/node_modules/.bin/vitest" run --root "$d" >"$d/log" 2>&1; then echo "NOT NOTICED: $4"; elif grep -qE "AssertionError|Error: no (trouble|words)" "$d/log"; then echo "noticed: $4"; else echo "DID NOT RUN: $4"; fi; }
all() {
try server/http.ts 'const MINUTE' 'const MINUTE' "control, nothing broken" &
try server/http.ts 'filter((p) => now - p.at < c.ms)' 'filter((p, _, a) => now - a[0].at < c.ms)' "starts every hour afresh, so two hours can be spent at once" &
try server/http.ts 'if (e instanceof HttpError && (e.status === 400 || GPT_LIVE.includes(name))) undo();' '' "a refused GPT-Live call uses up a turn" &
try server/http.ts ', { key: "day:rupees:all", amount: rupees, most: RUPEES_A_DAY, ms: DAY }' '' "no daily limit in rupees" &
wait
try server/http.ts ' || body.end' '' "saying that a call is over uses up a turn" &
try server/http.ts 'hourly("GPT-Live calls"' 'hourly(name' "the two ways of using GPT-Live get turns of their own" &
try server/http.ts 'if (!visitor) throw' 'if (false) throw' "works without a pass" &
try app/api/talk/route.ts 'if (pay(PRICE.meaning, who)) throw' 'if (false) throw' "live talking opens with no money left" &
wait
try server/talk.ts 'if (pay(rupees)) return;' 'pay(rupees); return;' "live talking carries on past the limit" &
try server/talk.ts 'spend(text.length * PRICE.letter);' '' "the live voice is free" &
try server/talk.ts 'sound += b.length;' '' "listening is free" &
try server/spend.ts 'RATE > LIMIT_A_DAY' 'RATE > 1e9' "no daily limit for GPT-Live" &
wait
try server/spend.ts 'RATE > LIMIT)' 'RATE > 1e9)' "no \$40 limit" &
try app/api/watch/route.ts ', client: ONLY_OURS' '' "a browser may add paid extras to a watching call" &
try live/wire.ts 'new WebSocket(this.url())' 'new WebSocket("ws://x")' "comes back with an old pass" &
wait; }
all | tee "$work/said"; echo "$(grep -c "^noticed" "$work/said") of 14 noticed"; grep -q "NOT NOTICED: control" "$work/said" && [ "$(grep -cv "^noticed" "$work/said")" = 1 ]
