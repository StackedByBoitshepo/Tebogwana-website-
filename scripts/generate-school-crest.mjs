/**
 * Rebuild SVGs from source-traced contours and authored book curves.
 * No fonts, bitmap payloads or browser required.
 * Retrace JPEG: node scripts/trace-school-crest.mjs
 * Rebuild SVGs: node scripts/generate-school-crest.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
const contours = JSON.parse(
  await readFile(
    new URL("./crest-reference-contours.json", import.meta.url),
    "utf8",
  ),
);
const book = await readFile(
  new URL("./crest-book-artwork.svgfrag", import.meta.url),
  "utf8",
);

const defs = `<defs>
  <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".18" stop-color="#8e9297"/><stop offset=".37" stop-color="#f5f5f1"/><stop offset=".56" stop-color="#a3a6a5"/><stop offset=".8" stop-color="#484e51"/><stop offset="1" stop-color="#e0e2de"/></linearGradient>
  <linearGradient id="blue" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#12358f"/><stop offset=".5" stop-color="#08247b"/><stop offset="1" stop-color="#061964"/></linearGradient>
  <linearGradient id="paper" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="#fafafa"/><stop offset=".48" stop-color="#f4f4f4"/><stop offset="1" stop-color="#e8e9eb"/></linearGradient>
  <linearGradient id="page-edge" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#e1e4f0"/><stop offset=".3" stop-color="#fff"/><stop offset="1" stop-color="#eef0f5"/></linearGradient>
  <linearGradient id="yellow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff12b"/><stop offset=".5" stop-color="#ffe00c"/><stop offset="1" stop-color="#ffd019"/></linearGradient>
  <filter id="raised" x="-10%" y="-15%" width="125%" height="145%"><feDropShadow dx="3" dy="6" stdDeviation="3" flood-color="#111925" flood-opacity=".32"/></filter>
  <path id="title-art" d="${contours.title.d}" fill-rule="evenodd"/>
  <path id="tess-art" d="${contours.tess.d}" fill-rule="evenodd"/>
  <path id="motto-art" d="${contours.motto.d}" fill-rule="evenodd"/>
  <path id="shield-rim-art" d="${contours.shieldRim.d}" fill-rule="evenodd"/>
  <path id="shield-outer-art" d="${contours.shieldRim.outerD}"/>
  <path id="shield-paper-art" d="${contours.shieldRim.innerD}"/>
  <path id="gear-art" d="${contours.gears.d}" fill-rule="evenodd"/>
  <path id="ribbon-outer-art" d="${contours.ribbonBlue.outerD}"/>
  <path id="ribbon-blue-art" d="${contours.ribbonBlue.d}" fill-rule="evenodd"/>
  <path id="ribbon-yellow-art" d="${contours.ribbonYellow.d}" fill-rule="nonzero"/>
</defs>`;

// The ring, paper boundary and broad eight-tooth gears follow the supplied
// artwork, including its slight asymmetry. All strokes use native crest units.
const shield = `<g id="shield" stroke-linejoin="round">
  <use href="#shield-outer-art" transform="translate(3 10)" fill="#777d7d" stroke="#505757" stroke-width="17"/>
  <use href="#shield-outer-art" fill="url(#paper)" stroke="url(#silver)" stroke-width="13"/>
  <use href="#shield-paper-art" fill="url(#paper)"/>
  <use href="#shield-rim-art" fill="url(#blue)" stroke="url(#silver)" stroke-width="6" paint-order="stroke fill"/>
  <use href="#shield-paper-art" fill="none" stroke="#fff" stroke-width="2" opacity=".65"/>
  <use href="#tess-art" transform="translate(2 5)" fill="#8f9295" stroke="#a1a5a5" stroke-width="8"/>
  <use href="#tess-art" fill="url(#blue)" stroke="#fff" stroke-width="4" paint-order="stroke fill" filter="url(#raised)"/>
</g>`;

const gears = `<g id="five-gears" stroke-linejoin="round" filter="url(#raised)">
  <use href="#gear-art" transform="translate(3 5)" fill="#939999" stroke="#6c7477" stroke-width="9"/>
  <use href="#gear-art" fill="url(#blue)" stroke="url(#silver)" stroke-width="10" paint-order="stroke fill"/>
  <use href="#gear-art" fill="none" stroke="#fff" stroke-width="1.3" opacity=".65"/>
</g>`;

// The five yellow surfaces retain the original tucked folds and pointed tails.
const ribbon = `<g id="motto-scroll" stroke-linejoin="round">
  <use href="#ribbon-outer-art" transform="translate(2 6)" fill="#737979" stroke="#555d5d" stroke-width="14"/>
  <use href="#ribbon-outer-art" fill="url(#blue)" stroke="url(#silver)" stroke-width="11"/>
  <use href="#ribbon-yellow-art" fill="url(#yellow)"/>
  <use href="#ribbon-blue-art" fill="url(#blue)"/>
  <use href="#ribbon-yellow-art" fill="none" stroke="#fff6a6" stroke-width="1" opacity=".35"/>
  <use href="#motto-art" fill="#111923"/>
</g>`;

// Actual curved letter contours replace the previous substitute typeface.
const title = `<g id="school-name" stroke-linejoin="round">
  <use href="#title-art" transform="translate(1 10)" fill="#777d7d" stroke="#4b5152" stroke-width="15"/>
  <use href="#title-art" fill="url(#blue)" stroke="url(#silver)" stroke-width="12" paint-order="stroke fill"/>
  <use href="#title-art" fill="url(#blue)" stroke="#fdfdfa" stroke-width="6" paint-order="stroke fill"/>
</g>`;

function svg(viewBox, width, height, art, description) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}" role="img" aria-labelledby="crest-title crest-description"><title id="crest-title">Tebogwana Engineering School of Specialisation</title><desc id="crest-description">${description}</desc>${defs}${art}</svg>\n`;
}
const full = `${title}${shield}${book}${gears}${ribbon}`;
await writeFile(
  new URL("../public/school-crest.svg", import.meta.url),
  svg(
    "20 65 1380 1465",
    1380,
    1465,
    full,
    "Native vector reconstruction traced from the supplied school identity: original curved blue lettering, broad white shield, TESS, curved perspective book, five eight-tooth gears and yellow Embracing our tomorrow scroll.",
  ),
);
await writeFile(
  new URL("../public/school-mark.svg", import.meta.url),
  svg(
    "205 280 1000 1040",
    1000,
    1040,
    `${shield}${book}${gears}`,
    "The shield detail from the supplied school identity, with TESS, a perspective open book and five eight-tooth engineering gears.",
  ),
);
const halo = `<defs><radialGradient id="crest-halo" gradientUnits="userSpaceOnUse" cx="705" cy="760" r="750"><stop stop-color="#49d8ff"/><stop offset=".56" stop-color="#25c7ff"/><stop offset=".72" stop-color="#128ec0"/><stop offset=".88" stop-color="#01121a"/><stop offset="1" stop-color="#000"/></radialGradient></defs><rect width="1386" height="1600" fill="#000"/><rect width="1386" height="1600" fill="url(#crest-halo)"/>`;
await writeFile(
  new URL("../public/school-crest-display.svg", import.meta.url),
  svg(
    "0 0 1386 1600",
    1386,
    1600,
    `${halo}${full}`,
    "Source-traced vector reconstruction with the reference's cyan glow and black display background. Tebogwana, TESS, an open book, five engineering gears and the yellow Embracing our tomorrow scroll.",
  ),
);
console.log(
  "Generated three self-contained SVGs from the source-traced school identity.",
);
