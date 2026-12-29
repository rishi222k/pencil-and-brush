// Run from the repository root after npm run build. See docs/release-checks.md.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { readTrial } from "./report.ts";

// Install separately from the application, inside gitignored lab/out.
const { chromium } = createRequire(new URL("./out/browser/package.json", import.meta.url))("playwright-core");
const port = Number(process.env.QA_PORT || 46321);
const origin = `http://127.0.0.1:${port}`;
const talk = `ws://127.0.0.1:${port}/qa-talk`;
let browser, server;

async function startServer(port, key) {
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    windowsHide: true, stdio: ["ignore", "pipe", "inherit"],
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", SARVAM_API_KEY: key, SARVAM_BASE_URL: "http://127.0.0.1:1", TALK_URL: talk },
  });
  // Never attach to a different process already using the port.
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Next did not start")), 30_000);
    server.once("error", reject);
    server.once("exit", () => { clearTimeout(timer); reject(Error("Next exited before ready")); });
    server.stdout.on("data", chunk => {
      if (chunk.toString().includes("Ready in")) { clearTimeout(timer); resolve(); }
    });
  });
  return server;
}

before(async () => {
  // QA_CHANNEL=chrome uses the Chrome you already have, and it never makes a sound.
  browser = await chromium.launch({ args: ["--mute-audio"], ...(process.env.QA_CHANNEL && { channel: process.env.QA_CHANNEL }) });
  server = await startServer(port, "offline-test");
});

after(async () => {
  server?.kill();
  await browser?.close();
});

const phone = { width: 360, height: 740 }, laptop = { width: 1366, height: 768 };
const button = (page, name) => page.getByRole("button", { name, exact: true });
/** What isn't needed all the time is in the menu. */
const more = async (page, name) => { await button(page, "More").click(); await button(page, name).click(); await page.getByRole("dialog").waitFor({ state: "detached" }); };
const atStep = (page, n) => page.locator(`[role="progressbar"][aria-valuenow="${n}"]`).waitFor();

async function visit(t, viewport, devices = "camera", speed = true, site = origin) {
  const mobile = viewport.width < 768;
  const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile, serviceWorkers: "block" });
  const errors = [];
  t.after(async () => { await context.close(); assert.deepEqual(errors, []); });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", e => errors.push(e.message));

  await page.addInitScript(mode => {
    window.testTracks = [];
    window.requests = [];
    Object.defineProperty(navigator, "audioSession", { value: { type: "auto" } }); // as on an iPhone
    window.clipCount = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.getChannelData(0).some(x => Math.abs(x) > 0.02)) window.clipCount++;
      return start.apply(this, args);
    };
    navigator.mediaDevices.getUserMedia = async ({ audio, video }) => {
      window.requests.push({ audio: !!audio, video: !!video });
      if (audio && navigator.audioSession.type !== "auto") throw new DOMException("Playback only", "InvalidStateError");
      if (mode === "none" || (audio && mode !== "both" && !window.grantMic)) throw new DOMException("Refused", "NotAllowedError");
      const canvas = document.createElement("canvas");
      canvas.width = 640; canvas.height = 480;
      const ctx = canvas.getContext("2d");
      if (mode === "paper") ctx.fillStyle = "#dadada"; // a lit sheet for checks that need a visible mark
      ctx.fillRect(0, 0, 640, 480);
      if (mode === "paper") {
        ctx.beginPath(); ctx.arc(339, 163, 45, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(320, 340, 98, 0, Math.PI * 2); ctx.stroke();
      }
      const stream = video ? canvas.captureStream(8) : new MediaStream();
      if (video) stream.getVideoTracks()[0].getSettings = () => ({ facingMode: "environment" });
      if (audio) stream.addTrack(new AudioContext().createMediaStreamDestination().stream.getAudioTracks()[0]);
      window.testTracks.push(...stream.getTracks());
      return stream;
    };
  }, devices);

  // Requests never reach a paid route. Hold or fail the next photo on demand.
  const network = { next: null, review: null, connected: Promise.withResolvers() };
  await page.route("**/*", async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== site) return route.abort();
    if (!url.pathname.startsWith("/api/")) return route.continue();
    if (site !== origin) { errors.push("Unconfigured preview called " + url.pathname); return route.abort(); }
    if (url.pathname === "/api/pass") return route.fulfill({ json: { pass: (Date.now() + 3600000).toString(36) + ".temporary" } });
    if (url.pathname === "/api/note") return route.fulfill({ json: { ok: true } });
    if (url.pathname === "/api/after") {
      if (!request.postDataJSON().paper?.startsWith("data:image")) errors.push("Missing final photo");
      return route.fulfill({ json: network.review ?? { back: null } });
    }
    // New feedback has no recording. The text and navigation must survive a speech outage.
    if (url.pathname === "/api/say") return route.fulfill({ status: 503, json: { error: "Voice off" } });
    if (url.pathname === "/api/check") {
      const b = request.postDataJSON();
      if (!b.live || !b.seen?.startsWith("data:image") || !b.paper?.startsWith("data:image")) errors.push("Missing camera or step picture");
      const next = network.next;
      network.next = null;
      if (next) return next(route);
      return route.fulfill({ json: { view: "clear", there: true, done: 1, off: null, note: "", part: null } });
    }
    errors.push(url.pathname);
    return route.abort();
  });
  let first = true;
  await page.routeWebSocket("**/*", socket => {
    if (new URL(socket.url()).pathname !== "/qa-talk") { errors.push("Unexpected socket"); return socket.close(); }
    const send = m => socket.send(JSON.stringify(m));
    send({ t: "ready" });
    if (first) { first = false; return setTimeout(() => socket.close({ code: 1012 }), 150); }
    socket.onMessage(data => {
      if (typeof data !== "string") return;
      const m = JSON.parse(data);
      if (m.t === "judge") send({ t: "judged", id: m.id, lang: m.id.includes("Hindi") ? "hi-IN" : "en-IN", asked: true, whole: 1, wants: "repeat", sure: 1 });
    });
    network.connected.resolve(text => send({ t: "heard", text }));
  });
  await page.goto(site + (speed ? "/?speed" : "/"));
  await page.getByRole("button", { name: "Skip", exact: true }).filter({ visible: true }).click(); // the first-time screens
  await page.getByRole("dialog").waitFor({ state: "detached" });
  return { page, network };
}

async function open(page, name, setup) {
  await page.locator("li button").filter({ has: page.getByText(name, { exact: true }) }).click();
  if (setup) await button(page, "Begin").click();
  await button(page, "More").waitFor();
  if (await page.locator("video").count()) await page.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
  await atStep(page, 1);
}

async function look(page) {
  const response = page.waitForResponse(r => r.url() === origin + "/api/check");
  await more(page, /^(Take a look|Look again)$/);
  return (await response).status();
}

async function finish(page, steps) {
  for (let i = 1; i <= steps; i++) {
    await atStep(page, i);
    const action = button(page, i === steps ? "Finish" : "Next");
    const box = await action.boundingBox(), view = page.viewportSize();
    assert.ok(box && box.y >= 0 && box.y + box.height <= view.height + 1 && box.x + box.width <= view.width + 1, "Action clipped");
    await action.click();
  }
  await button(page, "All drawings").waitFor();
  await page.waitForFunction(() => window.testTracks.every(t => t.readyState === "ended"));
}

async function download(page) {
  await page.locator("summary").click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const saved = page.waitForEvent("download");
  await page.getByRole("link", { name: "Save timings without recordings" }).click();
  const json = await readFile(await (await saved).path(), "utf8");
  assert.doesNotMatch(json, /data:image|audio\/|Speak Hindi|\.temporary/);
  return readTrial(JSON.parse(json));
}

const LESSONS = [["Lines", 4], ["Shapes", 4], ["Perspective", 4], ["Shades", 4], ["Box", 4], ["Ball", 4], ["Heads", 5], ["Hand", 5], ["Body", 5], ["Pear", 5], ["Feather", 5], ["Shell", 6], ["Eye", 7]];
for (const view of [phone, laptop]) {
  test(`all 62 steps, navigation, guide, report and reload at ${view.width}×${view.height}`, async t => {
    const { page } = await visit(t, view);
    for (const [name, steps] of LESSONS) {
      await open(page, name, name === LESSONS[0][0]);
      await more(page, "Replay");
      await button(page, "See the final look").click();
      await button(page, "Back to the guide").click();
      await page.waitForFunction(() => {
        const c = document.querySelector("canvas[data-guide]");
        const x = Object.assign(document.createElement("canvas"), { width: 110, height: 110 }).getContext("2d");
        if (!c?.dataset.guide) return false;
        x.drawImage(c, 0, 0, 110, 110);
        return x.getImageData(0, 0, 110, 110).data.some(v => v > 0);
      });
      assert.equal(await look(page), 200);
      await button(page, "Next").click();
      await atStep(page, 2);
      await button(page, "Back").click();
      await finish(page, steps);
      const report = await download(page);
      assert.equal(report.lesson, name);
      assert.ok(report.valid > 0);
      await button(page, "All drawings").click();
    }
    await page.reload();
    await page.locator("li button").first().waitFor();
    for (const all of ["6 of 6 drawn", "3 of 3 drawn", "4 of 4 drawn"]) assert.equal(await page.getByText(all).count(), 1);
  });
}

test("feedback preferences and a confirmed mark on the phone camera", async t => {
  const { page, network } = await visit(t, phone, "paper");
  await page.locator("li button").filter({ has: page.getByText("Pear", { exact: true }) }).click();
  const mode = page.getByRole("combobox", { name: "Feedback", exact: true });
  await mode.click();
  await page.getByRole("option", { name: /^Quiet/ }).click();
  await mode.getByText("Quiet", { exact: true }).waitFor();
  await button(page, "Begin").click();
  await page.locator("main.lesson").waitFor();
  await page.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
  const tip = "Slide the top circle down a little.";
  network.next = route => route.fulfill({ json: { view: "clear", there: false, done: 0.6, off: null,
    note: "", part: 1, remark: { about: "joins", tip, claim: "sample", good: "", region: 1, focus: { x: 0.53, y: 0.34 } } } });
  await look(page);
  const spot = page.locator(".camera .point");
  await spot.waitFor();
  await button(page, "Next").click();
  await spot.waitFor({ state: "detached" });
  await atStep(page, 2);
});

test("a tip survives losing the voice, and the look at the finished drawing shows", async t => {
  const { page, network } = await visit(t, phone);
  await open(page, "Pear", true);
  const tip = "The circles are nearly the same size. Try a smaller circle on top.";
  network.next = route => route.fulfill({ json: { view: "clear", there: true, done: 1, off: null, note: tip, part: 1 } });
  await look(page);
  await page.getByText(tip).filter({ visible: true }).waitFor();
  await button(page, "More").click();
  await button(page, "Look again").waitFor();
  await button(page, "Close").click();
  const review = { good: ["The shape is there. Narrow at the top, wide at the bottom."], next: ["Try a middle layer.", "The shading runs over the edges."], match: 60 };
  network.review = { back: review, said: review };
  await finish(page, 5);
  await page.getByText(review.good[0]).waitFor();
  for (const line of review.next) await page.getByText(line).waitFor();
  await page.getByText("About 60% like the picture").waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await button(page, "Back to the last step").click();
  await atStep(page, 5);
  assert.equal(await page.getByText(review.next[0]).count(), 0);
  network.review = null;
  await button(page, "Finish").click();
  await button(page, "All drawings").waitFor();
  assert.equal(await page.getByText("What to work on").count(), 0);
});

test("a phone turned sideways keeps the drawing, the words and the buttons apart, and going back leaves the drawing, not the app", async t => {
  for (const view of [{ width: 800, height: 360 }, { width: 844, height: 390 }, { width: 915, height: 412 }]) {
    const { page } = await visit(t, view);
    const home = page.getByRole("heading", { name: "What do you want to draw today?" }), url = page.url(); await home.waitFor();
    await page.locator("li button").filter({ has: page.getByText("Pear", { exact: true }) }).click(); await page.getByRole("heading", { name: "Show me your page" }).waitFor();
    await page.goBack(); await home.waitFor(); assert.equal(page.url(), url); // from the set-up
    await page.locator("li button").filter({ has: page.getByText("Pear", { exact: true }) }).click(); await button(page, "Begin").click(); await atStep(page, 1); await page.locator('main.lesson[data-front="drawing"]').waitFor(); await page.waitForTimeout(900); // the pictures have changed places
    if (process.env.QA_SHOTS) await page.screenshot({ path: `${process.env.QA_SHOTS}/${view.width}x${view.height}-lesson.png` });
    const at = await page.evaluate(() => Object.fromEntries([[".drawing", "drawing"], [".camera", "camera"], [".words", "words"], [".foot", "foot"], [".talk", "talk"]].map(([q, n]) => { const r = document.querySelector(q).getBoundingClientRect(); return [n, [r.left, r.top, r.right, r.bottom]]; })));
    const apart = (a, b) => at[a][2] <= at[b][0] + 1 || at[b][2] <= at[a][0] + 1 || at[a][3] <= at[b][1] + 1 || at[b][3] <= at[a][1] + 1;
    assert.ok(at.drawing[2] - at.drawing[0] > 230, `drawing ${JSON.stringify(at)}`); for (const [a, b] of [["drawing", "camera"], ["drawing", "words"], ["drawing", "foot"], ["words", "foot"], ["words", "talk"]]) assert.ok(apart(a, b), `${view.width}: ${a} over ${b} ${JSON.stringify(at)}`);
    for (const [, box] of Object.entries(at)) assert.ok(box[0] >= 0 && box[1] >= 0 && box[2] <= view.width + 1 && box[3] <= view.height + 1, JSON.stringify(at));
    await page.goBack(); await home.waitFor(); assert.equal(page.url(), url); assert.ok(await page.evaluate(() => window.testTracks.every(x => x.readyState === "ended"))); // from a drawing
    await page.locator("li button").filter({ has: page.getByText("Pear", { exact: true }) }).click(); await atStep(page, 1); await page.locator("header.top button").first().click(); await home.waitFor(); assert.equal(await page.evaluate(() => history.length) < 12, true);
  }
});

test("on an upright phone one button turns the whole drawing screen, and everything on it still works", async t => {
  for (const view of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
    const { page } = await visit(t, view), turned = () => page.locator(".frame").getAttribute("data-turn"), turn = button(page, "Turn the screen");
    await page.locator("li button").filter({ has: page.getByText("Pear", { exact: true }) }).click(); await button(page, "Begin").click(); await atStep(page, 1); await page.locator('main.lesson[data-front="drawing"]').waitFor(); assert.equal(await turned(), null);
    for (const side of ["90", "-90"]) {
      await turn.click(); await page.waitForTimeout(900); assert.equal(await turned(), side); if (process.env.QA_SHOTS) await page.screenshot({ path: `${process.env.QA_SHOTS}/${view.width}x${view.height}-turned${side}.png` });
      const all = await page.evaluate(() => [".drawing", ".camera", ".finished", ".words", ".foot", ".turn"].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [q, r.left, r.top, r.right, r.bottom].map(x => typeof x === "string" ? x : Math.round(x)); }));
      for (const [q, l, top, r, b] of all) assert.ok(l >= 0 && top >= 0 && r <= view.width + 1 && b <= view.height + 1 && r > l && b > top, `${side}: ${q} ${JSON.stringify(all)}`);
      for (const name of ["Next", "Turn the screen"]) assert.ok(await inReach(page, name), `${side}: ${name}`);
    }
    await button(page, "Next").click(); await atStep(page, 2); await turn.click(); await page.waitForTimeout(900); assert.equal(await turned(), null); await atStep(page, 2);
    await turn.click(); await page.setViewportSize({ width: view.height, height: view.width }); await page.waitForTimeout(900); assert.equal(await turned(), null); assert.equal(await turn.count(), 0); await atStep(page, 2); // the phone itself turned after all
  }
});

test("everything to tap while drawing is at least 48 by 48, on the screen and 8 apart, also with larger letters", async t => {
  for (const [view, letters] of [[{ width: 320, height: 568 }, 16], [{ width: 390, height: 844 }, 16], [{ width: 360, height: 640 }, 24], [{ width: 667, height: 375 }, 24]]) {
    const { page } = await visit(t, view); await page.locator("li button").filter({ has: page.getByText("Pear", { exact: true }) }).click(); await button(page, "Begin").click(); await atStep(page, 1); await page.addStyleTag({ content: `html { font-size: ${letters}px !important; }` }); await page.locator('main.lesson[data-front="drawing"]').waitFor(); await page.waitForTimeout(1000);
    const wrong = await page.evaluate(() => { const all = [...document.querySelectorAll(".lesson button, .lesson [role=combobox]")].filter(e => e.offsetWidth && e.closest(".card")?.dataset.front !== "true").map(e => { const more = side => -Math.min(0, parseFloat(getComputedStyle(e, "::after")[side]) || 0); return [e.getAttribute("aria-label") ?? e.textContent, e.getBoundingClientRect(), more("left") + more("right"), more("top") + more("bottom")]; }), out = [];
      // A finger may also land a little beside what it sees, in the button's ::after.
      for (const [i, [n, r, across, down]] of all.entries()) { if (Math.min(r.width + across, r.height + down) < 47.5) out.push(`${n} is small`); if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`${n} is cut off`); for (const [m, q] of all.slice(i + 1)) if (Math.max(r.left - q.right, q.left - r.right, r.top - q.bottom, q.top - r.bottom) < 7.5) out.push(`${n} is too close to ${m}`); }
      return all.length < 8 ? [`only ${all.length}`] : out; });
    assert.deepEqual(wrong, [], `${view.width}×${view.height} at ${letters}px`);
  }
});

/** Whole, on the screen, and what a tap there would reach. */
const inReach = (page, name) => button(page, name).evaluate(b => { const r = b.getBoundingClientRect(), at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1 && b.contains(at); });
for (const view of [{ width: 360, height: 640 }, phone, laptop]) {
  test(`the first visit ends on every drawing, and the main buttons stay in reach at ${view.width}×${view.height}`, async t => {
    const { page, network } = await visit(t, view), keep = name => process.env.QA_SHOTS ? page.screenshot({ path: `${process.env.QA_SHOTS}/${view.width}x${view.height}-${name}.png` }) : null;
    await button(page, "How it works").click(); await page.waitForTimeout(700); await keep("intro-1"); assert.ok(await inReach(page, "Get started"));
    await button(page, "Get started").click(); await page.waitForTimeout(500); await keep("intro-2"); assert.ok(await inReach(page, "Sounds good"));
    await button(page, "Sounds good").click(); await page.waitForTimeout(700); await keep("intro-3");
    assert.ok(await inReach(page, "Choose what to draw"));
    await button(page, "Choose what to draw").click(); await page.getByRole("dialog").waitFor({ state: "detached" });
    await page.getByRole("heading", { name: "What do you want to draw today?" }).waitFor(); assert.equal(await page.locator("main.lesson").count(), 0); await keep("home");
    await page.locator("li button").filter({ has: page.getByText("Pear", { exact: true }) }).click(); await page.waitForTimeout(400); await keep("setup");
    assert.ok(await inReach(page, "Begin"));
    await button(page, "Begin").click(); await atStep(page, 1);
    const review = { good: ["The shape is there. Narrow at the top, wide at the bottom.", "The lines are light and sure."], next: ["Try a middle layer.", "The shading runs over the edges."], match: 60 };
    network.review = { back: review, said: review };
    await finish(page, 5); await page.getByText(review.next[1]).waitFor();
    // While it talks there is one tap for quiet, and nothing more is said after it.
    await button(page, "Stop").waitFor(); await keep("done"); await button(page, "Stop").click(); await button(page, "Replay").waitFor();
    const clips = await page.evaluate(() => window.clipCount); await page.waitForTimeout(2500); assert.equal(await page.evaluate(() => window.clipCount), clips);
    await button(page, "Replay").click(); await button(page, "Stop").waitFor();
    for (const name of ["All drawings", "Back to the last step"]) assert.ok(await inReach(page, name), name);
    await page.evaluate(() => scrollTo(0, 1e6)); await keep("done-end");
    for (const name of ["All drawings", "Back to the last step"]) assert.ok(await inReach(page, name), name);
    await button(page, "All drawings").click(); await page.getByRole("heading", { name: "What do you want to draw today?" }).waitFor();
  });
}

test("the first visit fits a phone turned sideways", async t => {
  const { page } = await visit(t, { width: 874, height: 402 });
  await button(page, "How it works").click(); await page.waitForTimeout(700);
  for (const [name, title] of [["Get started", "Learn to sketch, live"], ["Sounds good", "It speaks your language"], ["Choose what to draw", "It sees what you draw"]]) {
    const heading = await page.getByRole("heading", { name: title }).boundingBox(), action = await button(page, name).boundingBox();
    assert.ok(await inReach(page, name), name); assert.ok(heading.y >= 0 && heading.y + heading.height <= action.y, title);
    await button(page, name).click(); await page.waitForTimeout(600);
  }
  await page.getByRole("dialog").waitFor({ state: "detached" });
});

test("a failed check is tried again, and moving on drops the photo still on its way", async t => {
  const { page, network } = await visit(t, phone);
  await open(page, "Pear", true);
  network.next = route => route.fulfill({ status: 503, json: { error: "Simulated outage" } });
  assert.equal(await look(page), 503);
  assert.equal(await look(page), 200);
  const pending = Promise.withResolvers();
  network.next = route => { pending.resolve(route); };
  await more(page, "Take a look");
  const route = await pending.promise;
  const dropped = page.waitForEvent("requestfailed", r => r === route.request());
  await button(page, "Next").click();
  await atStep(page, 2);
  await dropped; // a photo of the step before is no longer wanted, so it makes room for the next one
  await route.fulfill({ json: { view: "clear", there: true, done: 1, off: null, note: "obsolete reply", part: null } }).catch(() => {});
  assert.equal(await page.getByText("obsolete reply").count(), 0);
  await button(page, "Back").click();
  await finish(page, 5);
  const report = await download(page);
  assert.equal(report.failed, 1);
  assert.equal(report.abandoned, 1);
  assert.ok(report.valid > 0);
});

test("without a server key the phone plays its recorded voice, tests the mic locally and never sends audio", async t => {
  const offline = await startServer(port + 1, "");
  t.after(() => offline.kill());
  const { page } = await visit(t, phone, "both", false, `http://127.0.0.1:${port + 1}`);
  await page.locator("li button").filter({ hasText: "Pear" }).click();
  await button(page, "Test voice").click();
  await page.waitForFunction(() => window.clipCount === 1);
  assert.equal(await page.evaluate(() => navigator.audioSession.type), "playback");
  assert.equal(await page.evaluate(() => window.requests.length), 0);
  await button(page, "Test mic").click();
  await button(page, "Say something").click(); // the button says what to do, and a second tap ends it
  await page.waitForFunction(() => window.testTracks.every(t => t.readyState === "ended"));
  await button(page, "Begin").click();
  await page.waitForFunction(() => window.clipCount === 2);
  assert.equal(await page.evaluate(() => navigator.audioSession.type), "playback");
  await more(page, "Replay");
  await page.waitForFunction(() => window.clipCount === 3);
  assert.deepEqual(await page.evaluate(() => window.requests), [{ video: false, audio: true }, { video: true, audio: false }]);
  await finish(page, 5);
});

test("enable and mute the mic after permission denial without losing the camera or step", async t => {
  const { page, network } = await visit(t, phone);
  await open(page, "Pear", true);
  await button(page, "Next").click();
  await button(page, "Turn on the mic").click();
  await page.getByText(/browser settings/).waitFor();
  await page.evaluate(() => { window.grantMic = true; });
  await button(page, "Turn on the mic").click();
  await button(page, "Mic on").click();
  assert.ok(await page.evaluate(() => window.testTracks.filter(t => t.kind === "audio").every(t => !t.enabled)));
  await button(page, "Mic off").click();
  await network.connected.promise;
  await atStep(page, 2);
  assert.deepEqual(await page.evaluate(() => window.requests.slice(-2)), Array(2).fill({ video: false, audio: true }));
  assert.ok(await page.evaluate(() => window.testTracks.every(t => t.readyState === "live" && t.enabled)));
  await button(page, "Back").click();
  await finish(page, 5);
});

test("voice reconnect, Hindi script switch and English preserve the step", async t => {
  const { page, network } = await visit(t, phone, "both");
  await open(page, "Pear", true);
  const speak = await network.connected.promise;
  speak("Speak Hindi");
  await page.locator('main[lang="hi-Latn-IN"]').waitFor();
  const toggle = page.getByRole("button", { name: /letters$/ });
  await toggle.click();
  await page.locator('main[lang="hi-IN"]').waitFor();
  await page.waitForFunction(() => /[\u0900-\u097f]/.test(document.querySelector('h1[aria-live="polite"]').textContent));
  await toggle.click();
  speak("Speak English");
  await page.locator('main[lang="en-IN"]').waitFor();
  await finish(page, 5);
  assert.ok((await download(page)).drops > 0);
});

test("both permissions refused, no report without opt-in, reopen the last step", async t => {
  const { page } = await visit(t, laptop, "none", false);
  await open(page, "Pear", true);
  await button(page, "More").click();
  await button(page, "Replay").waitFor();
  assert.equal(await button(page, "Take a look").count(), 0);
  await button(page, "Close").click();
  await finish(page, 5);
  assert.equal(await page.locator("details").count(), 0);
  await button(page, "Back to the last step").click();
  await atStep(page, 5);
  await button(page, "Finish").click();
  await button(page, "All drawings").waitFor();
});
