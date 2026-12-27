# Breaks the decider and the eyes in forty-three ways, each in its own throwaway copy, and checks that the tests notice every one.
set -u; root=$PWD; work=$(mktemp -d) || exit 1 # the system clears these copies by itself
try() { d=$(mktemp -d "$work/XXXXXX"); mkdir -p "$d/tests" "$d/src"; cp -R src/live "$d/src/live"; cp tests/moments.test.ts "$d/tests/"; cp vitest.config.mts "$d/"; ln -s "$root/node_modules" "$d/node_modules"
  node -e 'const fs=require("fs");const [f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");if(!s.includes(a)){process.exit(1)}fs.writeFileSync(f,s.replace(a,()=>b))' "$d/src/live/decide.ts" "$1" "$2" || { echo "NOT FOUND: $3"; return; }
  verdict "$d" "$3"; }
verdict() { if "$root/node_modules/.bin/vitest" run --root "$1" >"$1/log" 2>&1; then echo "NOT NOTICED: $2"; elif grep -q "AssertionError" "$1/log"; then echo "noticed: $2"; else echo "DID NOT RUN: $2"; fi; }
# The same for the eyes, with the whole Fish from lab/book drawn from first line to last.
eyes() { d=$(mktemp -d "$work/XXXXXX"); mkdir -p "$d/tests" "$d/lab"; cp -R src "$d/src"; cp tests/fish.test.ts tests/whole.ts "$d/tests/"; cp lab/person.ts lab/sim.ts lab/book.ts "$d/lab/"; cp -R lab/book "$d/lab/book"; cp vitest.config.mts "$d/"; ln -s "$root/node_modules" "$d/node_modules"
  node -e 'const fs=require("fs");const [f,a,b]=process.argv.slice(1);const s=fs.readFileSync(f,"utf8");if(!s.includes(a)){process.exit(1)}fs.writeFileSync(f,s.replace(a,()=>b))' "$d/src/live/eyes.ts" "$1" "$2" || { echo "NOT FOUND: $3"; return; }
  verdict "$d" "$3"; }
# And for a lesson led by photos.
sees() { d=$(mktemp -d "$work/XXXXXX"); mkdir -p "$d/tests" "$d/lab"; cp -R src "$d/src"; cp tests/vision.test.ts tests/whole.ts "$d/tests/"; cp lab/person.ts lab/sim.ts lab/book.ts "$d/lab/"; cp -R lab/book "$d/lab/book"; cp vitest.config.mts "$d/"; ln -s "$root/node_modules" "$d/node_modules"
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
try 'm.up || m.warned || m.saying ?' 'm.up || m.saying ?' "keeps saying it is offline" &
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
sees decide.ts 'm.agree >= 2 && !m.kind' 'm.agree >= 1 && !m.kind' "praises after a single look" &
sees decide.ts 'g?.off && m.same >= 2' 'g?.off && m.same >= 1' "speaks up after a single look" &
sees decide.ts ' && !m.told.includes(g.off)' '' "brings up the same difference again and again" &
sees decide.ts 'm.glance?.id === m.asked.id ? reply(m)' 'm.glance ? reply(m)' "answers from an old photo" &
sees decide.ts 'if (m.looking?.id !== f.id) return [m, []];' '' "judges this step by a photo of the last one" &
wait
sees decide.ts '(m.heardAt <= m.asked.at || now - m.heardAt >= RULES.afterThem)' 'true' "answers the old question before hearing the new one" &
sees decide.ts '(still || m.now - m.readyAt >= RULES.patient)' 'true' "praises at once while the hand is still drawing" &
sees decide.ts 'if (m.sees) return led(m);' '' "believes the device over the photo" &
sees decide.ts '!m.asked.twice && !m.asked.seen' 'false && !m.asked.seen' "says something is off after one photo" &
sees decide.ts 'g.done > 0 && suggested(m)' 'g.done > 9 && suggested(m)' "never takes their word in shading" &
sees decide.ts 'g.done > 0 && suggested(m)' 'suggested(m)' "leaves it to them when nothing is drawn yet" &
sees decide.ts 'say({ ...m, offer: "made" }, m.step + 1 >= m.steps ? "ready-last" : "ready")' 'onward(m)' "moves on by itself" &
wait
sees decide.ts 'if (f.on && m.offer === "owed") m = { ...m, offer: "made" };' '' "goes on about the next step after they spoke" &
sees decide.ts 'kind: true, offer: "made", again: true' 'again: true' "praises a step again after going back" &
sees decide.ts '{ again: false, kind: false, offer: "none" as const }' '{}' "never helps again on a step they went back to" &
sees decide.ts 'if (m.step === 0) return say({ ...m, saying: null }, "step", stop);' '' "goes back before the first step" &
sees decide.ts 'quiet = calmNow(m) && m.now >= m.hold' 'quiet = calmNow(m)' "forgets that they asked for a moment" &
wait
sees decide.ts 'now - m.glance.at < RULES.fresh' 'true' "says it can see the page from an old look" &
sees decide.ts 'g?.need && !g.off && g.done > 0 && m.same >= 2' 'g?.need && !g.off && g.done > 0 && m.same >= 1' "names a missing part after a single look" &
sees decide.ts 'g.need.startsWith("add") ? still : rest' 'still' "tells them to go on with the line they are drawing" &
sees decide.ts 'f.view === "covered" ? m.agree :' '' "starts over when a hand covers the page" &
sees decide.ts 'm.up || m.warned || m.saying ?' 'm.up || m.warned ?' "says it is offline over its own sentence" &
wait
sees decide.ts 'm.glance?.view === "clear" && since >= RULES.again' 'since >= RULES.again' "looks again and again at a covered page" &
sees decide.ts '(m.saying.sounds ? RULES.longest : RULES.giveUp)' 'RULES.giveUp' "forgets that it is still talking" &
sees eyes.ts 'this.whole = this.quad!.every(' 'this.whole = !!this.quad || [].every(' "measures a page that is cut off" &
wait; }
all | tee "$work/said"; bad=$(grep -cv "^noticed" "$work/said"); echo "$(grep -c "^noticed" "$work/said") of 43 noticed"; grep -q "NOT NOTICED: control" "$work/said" && [ "$bad" = 1 ]
