// Draws the picture shown when a link is shared, and the icons for a phone's
// home screen, from the school's own shield. Run it again if the shield, the
// name or the colours change:  node scripts/generate-share-images.mjs
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const file = (path) => new URL(path, root);
const data = async (path, type) =>
  `data:${type};base64,${(await readFile(file(path))).toString("base64")}`;

const blue = "#153dc4";
const yellow = "#ffd42a";
const shield = await readFile(file("public/school-mark.svg"));

// `height` is how much of the icon the shield fills. Icons are never see-through:
// iPhones fill the gaps with black.
async function icon(path, size, height) {
  const mark = await sharp(shield, { density: 144 })
    .resize({ height: Math.round(size * height) })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 3, background: blue },
  })
    .composite([{ input: mark }])
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(fileURLToPath(file(path)));
}
await icon("public/icons/apple-icon.png", 180, 0.8);
await icon("public/icons/icon-192.png", 192, 0.8);
await icon("public/icons/icon-512.png", 512, 0.8);
// Android cuts this one into a circle or another shape, so the shield stays
// inside the middle four fifths.
await icon("public/icons/icon-maskable-512.png", 512, 0.62);

const inter = await data(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "font/woff2",
);
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
// Everything sits in the middle 630 pixels: small previews crop to a square.
await page.setContent(`<style>
@font-face { font-family: Inter; font-weight: 100 900; src: url(${inter}) }
* { margin: 0; box-sizing: border-box }
body { width: 1200px; height: 630px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: ${blue}; color: #fff; font-family: Inter; text-align: center }
img { height: 322px; margin-top: -14px }
h1 { margin-top: 28px; font-size: 64px; line-height: 1; font-weight: 700; letter-spacing: 5px; text-indent: 5px }
p { margin-top: 14px; font-size: 27px; line-height: 1.3 }
i { position: absolute; left: 0; bottom: 0; width: 29%; height: 16px; background: ${yellow} }
</style><img src="data:image/svg+xml;base64,${shield.toString("base64")}"><h1>TEBOGWANA</h1><p>Engineering School of Specialisation</p><i></i>`);
await page.evaluate(() => document.fonts.ready);
const picture = await page.screenshot();
await browser.close();
await writeFile(
  file("src/app/opengraph-image.png"),
  await sharp(picture)
    .removeAlpha()
    .png({ palette: true, quality: 95, dither: 0.6, compressionLevel: 9 })
    .toBuffer(),
);
