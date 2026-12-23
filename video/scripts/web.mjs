// Turns the full render into what the website serves: a small file that starts
// playing straight away, and the picture shown before anybody presses play.
// Run from the video folder, after `npm run render`:  npm run web
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const to = "../public/videos";
mkdirSync(to, { recursive: true });
const remotion = (...args) =>
  new Promise((done, fail) =>
    spawn(
      process.execPath,
      ["node_modules/@remotion/cli/remotion-cli.js", ...args],
      { stdio: "inherit" },
    ).on("exit", (code) => (code ? fail(new Error(args[0])) : done())),
  );

await Promise.all([
  // The render's frames use the older colour table but are labelled with the
  // newer one, which shifts the school's blue and yellow. This puts them right.
  remotion(
    "ffmpeg",
    ..."-v error -y -i out/staff-portal.mp4".split(" "),
    ..."-vf scale=in_color_matrix=bt601:out_color_matrix=bt709".split(" "),
    ..."-c:v libx264 -preset slow -crf 30 -tune animation".split(" "),
    ..."-threads 8 -pix_fmt yuv420p -color_primaries bt709".split(" "),
    ..."-color_trc bt709 -colorspace bt709 -c:a copy".split(" "),
    ..."-movflags +faststart".split(" "),
    `${to}/staff-portal.mp4`,
  ),
  remotion(
    "still",
    "src/index.jsx",
    "StaffPortal",
    "out/poster.png",
    "--frame=120",
    "--log=error",
  ).then(() =>
    sharp("out/poster.png")
      .resize(1280)
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(`${to}/staff-portal.jpg`),
  ),
]);
