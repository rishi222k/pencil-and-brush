# Breaks the decider and the eyes in thirty ways, each in its own throwaway copy, and checks that the tests notice every one.
set -u; root=$PWD; work=$(mktemp -d) || exit 1 # the system clears these copies by itself
try() { d=$(mktemp -d "$work/XXXXXX"); mkdir -p "$d/tests" "$d/src"; cp -R src/live "$d/src/live"; cp tests/moments.test.ts "$d/tests/"; cp vitest.config.mts "$d/"; ln -s "$root/node_modules" "$d/node_modules"
  node -e 'const fs=require("fs");const [f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");if(!s.includes(a)){process.exit(1)}fs.writeFileSync(f,s.replace(a,()=>b))' "$d/src/live/decide.ts" "$1" "$2" || { echo "NOT FOUND: $3"; return; }
  verdict "$d" "$3"; }
verdict() { if "$root/node_modules/.bin/vitest" run --root "$1" >"$1/log" 2>&1; then echo "NOT NOTICED: $2"; elif grep -q "AssertionError" "$1/log"; then echo "noticed: $2"; else echo "DID NOT RUN: $2"; fi; }
# The same for the eyes, with the whole Fish drawn from first line to last.
eyes() { d=$(mktemp -d "$work/XXXXXX"); mkdir -p "$d/tests" "$d/lab" "$d/public"; cp -R src "$d/src"; cp tests/fish.test.ts tests/whole.ts "$d/tests/"; cp lab/person.ts lab/sim.ts "$d/lab/"; cp -R public/lines "$d/public/lines"; cp vitest.config.mts "$d/"; ln -s "$root/node_modules" "$d/node_modules"
  node -e 'const fs=require("fs");const [f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");if(!s.includes(a)){process.exit(1)}fs.writeFileSync(f,s.replace(a,()=>b))' "$d/src/live/eyes.ts" "$1" "$2" || { echo "NOT FOUND: $3"; return; }
  verdict "$d" "$3"; }
# And for a lesson led by photos.
sees() { d=$(mktemp -d "$work/XXXXXX"); mkdir -p "$d/tests" "$d/lab" "$d/public"; cp -R src "$d/src"; cp tests/vision.test.ts tests/whole.ts "$d/tests/"; cp lab/person.ts lab/sim.ts "$d/lab/"; cp -R public/lines "$d/public/lines"; cp vitest.config.mts "$d/"; ln -s "$root/node_modules" "$d/node_modules"
  node -e 'const fs=require("fs");const [f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");if(!s.includes(a)){process.exit(1)}fs.writeFileSync(f,s.replace(a,()=>b))' "$d/src/live/$1" "$2" "$3" || { echo "NOT FOUND: $4"; return; }
  verdict "$d" "$4"; }
all() { 
try 'const { slip, hidden, done } = m.page;' 'const { slip, hidden, done } = m.page; /* unchanged */' "control, nothing broken" &
try 'saying: null, spokeAt: now }, [{ do: "hush" }]]' 'saying: null, spokeAt: now }, []]' "does not stop when talked over" &
try 'if (hidden > RULES.hidden) return say(m, "hand")' 'if (hidden > 9) return say(m, "hand")' "guesses when the hand hides the page" &
try '&& hidden <= RULES.hidden && !m.told' '&& !m.told' "speaks about a slip while the hand hides it" &
try '&& !m.told.includes(slip.line)' '' "repeats the same help" &
wait
try 'if (m.talking || m.saying ||' 'if (' "starts talking over people" &
try 'm.up || m.warned ?' 'm.up ?' "keeps saying it is offline" &
try 'if (m.talking) return [m, []];' '' "answers half a question" &
try 'done >= RULES.done' 'done >= 0.4' "moves on too early" &
try 'sure ? "fine" : "not-sure"' '"fine"' "says fine about something it has not judged" &
wait
note='if (m.speakUp && m.up && m.loose.includes(m.step) && m.note && now - m.note.at < RULES.news && m.notes < RULES.notes && hidden <= RULES.hidden && now - m.spokeAt >= RULES.between)'
try "$note" "${note/ && m.loose.includes(m.step)/}" "speaks from a note where lines can be followed" &
try "$note" "${note/m.speakUp && /}" "speaks from notes before anyone turned that on" &
try "$note" "${note/ && m.notes < RULES.notes/}" "passes on every note" &
try "$note" "${note/ && now - m.spokeAt >= RULES.between/}" "leaves no room between notes" &
wait
try "$note" "${note/ && hidden <= RULES.hidden/}" "speaks from a note while the hand hides the page" &
try "$note" "${note/ && now - m.note.at < RULES.news/}" "says an old note" &
try "$note" "${note/m.up && /}" "tries to pass a note on with no connection" &
try 'say(m, done < 0.05 ? "nothing-yet" : "marks")' 'say(m, done < 0.05 ? "nothing-yet" : "fine")' "says fine about shading" &
eyes 'if (this.last - fresh.length >= 8)' 'if (false)' "never looks again at a line that was rubbed out and redrawn" &
wait
sees decide.ts 'm.agree >= 2 && (' 'm.agree >= 1 && (' "moves on after a single look" &
sees decide.ts 'm.same >= 2 &&' 'm.same >= 1 &&' "speaks up after a single look" &
sees decide.ts ' && !m.told.includes(g.off)' '' "brings up the same difference again and again" &
sees decide.ts 'm.glance?.id === m.asked.id ? reply(m)' 'm.glance ? reply(m)' "answers from an old photo" &
sees decide.ts 'if (m.looking?.id !== f.id) return [m, []];' '' "judges this step by a photo of the last one" &
wait
sees decide.ts '(m.heardAt <= m.asked.at || now - m.heardAt >= RULES.afterThem)' 'true' "answers the old question before hearing the new one" &
sees decide.ts '(still || m.kind)' 'true' "moves on while the hand is still drawing" &
sees decide.ts 'if (m.sees) return led(m);' '' "believes the device over the photo" &
sees decide.ts '!m.asked.twice && f.view' 'false && f.view' "says something is off after one photo" &
sees decide.ts 'g.done > 0 && suggested(m)' 'g.done > 9 && suggested(m)' "never takes their word in shading" &
sees decide.ts 'g.done > 0 && suggested(m)' 'suggested(m)' "skips shading that was never begun" &
sees eyes.ts 'this.whole = this.quad!.every(' 'this.whole = !!this.quad || [].every(' "measures a page that is cut off" &
wait; }
all | tee "$work/said"; bad=$(grep -cv "^noticed" "$work/said"); echo "$(grep -c "^noticed" "$work/said") of 30 noticed"; grep -q "NOT NOTICED: control" "$work/said" && [ "$bad" = 1 ]
