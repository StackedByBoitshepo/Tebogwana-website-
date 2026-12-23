// Saves single frames, to look at before the slow full render:
//   node scripts/stills.mjs <folder> 100 400 900
import { bundle } from "@remotion/bundler";
import {
  renderStill,
  selectComposition,
  openBrowser,
} from "@remotion/renderer";
import path from "node:path";

const [folder, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.jsx") });
const browser = await openBrowser("chrome");
const composition = await selectComposition({
  serveUrl,
  id: "StaffPortal",
  puppeteerInstance: browser,
});
for (const frame of frames.map(Number))
  await renderStill({
    composition,
    serveUrl,
    frame,
    scale: 0.5,
    output: path.join(folder, `f${String(frame).padStart(4, "0")}.png`),
    puppeteerInstance: browser,
  });
process.exit();
