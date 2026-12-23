# The staff portal video

Shown under the form on `/login` and `/auth/invite`. Words and timing are in
`src/script.js`. The transcript is in `../src/lib/portal-guide.ts`; tests check
that the two still match.

To remake it after the portal changes:

1. In the website folder, build the site with the settings listed in
   `tests/e2e/run.mjs`, but with Google sign-in set to `false`, as it is live.
2. In the website folder, run `node video/scripts/capture.mjs` to photograph it.
3. In this folder, run `npm install`, `npm run audio`, `npm run render`, then
   `npm run web`. The last one writes to `../public/videos`.
4. If the words changed, run `npx tsx video/scripts/transcript.ts` in the
   website folder.

Every name, address and message in the video is made up.
