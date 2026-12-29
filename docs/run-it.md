# Run it yourself

Use Node.js 24 as in CI. To try the live conversation, get a [Sarvam API key](https://dashboard.sarvam.ai). Live requests use credits.

```bash
git clone https://github.com/rishi222k/pencil-and-brush.git
cd pencil-and-brush
npm ci
```

For live conversation, copy `.env.example` to `.env.local` and fill in `SARVAM_API_KEY` there. Keep that file private. On Vercel, the same server-side variable must be available to the deployment you test. For a branch preview, check the Preview environment and branch scope, then redeploy. Never put this key in client code.

On the setup screen, and in the settings behind the language name, **Test voice** plays a sample. **Test mic** checks input locally and stops as soon as it detects sound or after five seconds of listening. To talk during a lesson, leave **Let it hear me while I draw** switched on, or tap the mic later. If access was blocked, allow the microphone in your browser's site settings and try again. **Replay** also resumes audio after a browser pause.

- **Live conversation on this computer**: run `npm run live`, open [localhost:3000](http://localhost:3000) and allow the camera and microphone. The local talk relay uses the next port. A phone needs a live-enabled HTTPS deployment because the local relay listens on this computer only.
- **Follow the pictures without a key**: run `npm run dev`. Recorded instructions play in all 11 languages. The camera stays on the device, and live conversation and page feedback are unavailable.
- **Test a live lesson**: open [localhost:3000/?speed](http://localhost:3000/?speed) with the live server running. Finish, open **Live test results** and download the JSON. See [the phone test and report guide](lesson-trials.md).
- **Check the code**: `npm run check` runs lint, TypeScript, tests and a production build without provider credentials. `npm test -- tests/lesson-run.test.ts` runs just the thirteen whole lessons. An earlier drawing, a fish, stays in the tests only. `npm run lab` is a longer check: 144 pretend drawings, and 36 deliberate mistakes in our own code that the tests must notice.

For a release, see [browser tests, cost estimates and the language checklist](release-checks.md).
