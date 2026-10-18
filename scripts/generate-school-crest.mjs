/**
 * Flat vector interpretation of the school-supplied crest.
 * All artwork is geometry, with no embedded image or external asset.
 * Keep the reference JPEG; this is the website's scalable rendition.
 * Run: node scripts/generate-school-crest.mjs
 */
import { writeFile } from "node:fs/promises";

const blue = "#153DC4";
const yellow = "#FFD42A";
const point = (cx, cy, radius, angle) =>
  `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;

// Flat tooth crown, sloping flank and clear root, rather than a stock icon.
function gear(cx, cy, radius, teeth, rotation = 0) {
  const profile = [
    [0, 0.78],
    [0.13, 0.78],
    [0.22, 1],
    [0.52, 1],
    [0.61, 0.78],
    [0.74, 0.78],
    [0.87, 0.78],
    [1, 0.78],
  ];
  const points = Array.from({ length: teeth }, (_, i) =>
    profile
      .map(([a, r]) =>
        point(cx, cy, radius * r, ((i + a) / teeth) * Math.PI * 2 + rotation),
      )
      .join(" "),
  ).join(" ");
  return `<g><polygon points="${points}" fill="${blue}" stroke="white" stroke-width="3" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="${radius * 0.36}" fill="white"/></g>`;
}

const shield = `
  <!-- Double-edged heraldic shield -->
  <path d="M111 169 Q209 197 320 162 Q431 197 529 169 L548 326 C563 469 475 578 320 630 C165 578 77 469 92 326Z" fill="white" stroke="${blue}" stroke-width="9"/>
  <path d="M126 188 Q218 211 320 182 Q422 211 514 188 L532 329 C545 461 463 560 320 612 C177 560 95 461 108 329Z" fill="none" stroke="${blue}" stroke-width="2.5"/>
  <text x="320" y="253" fill="${blue}" font-family="Arial, Helvetica, sans-serif" font-size="66" font-weight="700" letter-spacing="7" text-anchor="middle">TESS</text>
  <!-- Book boards, binding, page blocks and turning leaves -->
  <g stroke="${blue}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M164 318 L309 338 Q320 344 331 338 L476 318 L488 411 Q404 400 320 428 Q236 400 152 411Z" fill="${blue}" stroke-width="5"/>
    <path d="M165 308 Q241 300 320 340 Q399 300 475 308 L478 401 Q401 390 320 418 Q239 390 162 401Z" fill="white" stroke-width="3"/>
    <path d="M177 296 Q248 294 320 337 Q392 294 463 296 L466 391 Q392 383 320 412 Q248 383 174 391Z" fill="white" stroke-width="3"/>
    <path d="M184 285 Q263 291 320 337 L320 411 Q263 366 184 379Z" fill="white" stroke-width="3.5"/>
    <path d="M218 272 Q290 285 320 337 Q372 289 433 276 L453 379 Q381 378 320 411 Q271 363 218 272Z" fill="white" stroke-width="4"/>
    <path d="M218 272 Q232 325 286 336 Q290 368 320 411" fill="none" stroke-width="3"/>
    <path d="M233 315 Q256 329 286 336 L295 359 Q256 346 233 315Z" fill="${blue}" stroke-width="1"/>
    <path d="M349 329 L414 307 M352 340 L417 319 M356 351 L420 331 M360 362 L423 343 M364 373 L426 355 M369 383 L429 367" fill="none" stroke-width="3"/>
    <path d="M181 397 Q250 391 310 411 M330 411 Q400 390 460 397 M173 404 Q246 399 309 416 M331 416 Q396 399 467 404" fill="none" stroke-width="2"/>
  </g>
  <!-- Five wheels in the arrangement of the supplied crest -->
  ${gear(278, 483, 50, 10, 0.1)}
  ${gear(330, 436, 22, 8, 0.12)}
  ${gear(370, 475, 30, 9, 0.15)}
  ${gear(359, 539, 42, 10)}
  ${gear(285, 564, 30, 9, 0.25)}
`;

const ribbon = `
  <!-- Folded yellow scroll with blue edging -->
  <g fill="${yellow}" stroke="${blue}" stroke-width="4" stroke-linejoin="round">
    <path d="M117 655 L33 651 L64 678 L33 706 L157 701 L170 668Z"/>
    <path d="M523 655 L607 651 L576 678 L607 706 L483 701 L470 668Z"/>
    <path d="M117 655 L157 681 L157 701 L117 677Z" fill="${blue}"/>
    <path d="M523 655 L483 681 L483 701 L523 677Z" fill="${blue}"/>
    <path d="M117 645 Q320 618 523 645 L523 677 Q320 650 117 677Z"/>
  </g>
  <path id="motto" d="M135 666 Q320 643 505 666" fill="none"/>
  <text fill="${blue}" font-family="Arial, Helvetica, sans-serif" font-size="21" font-weight="700" text-anchor="middle"><textPath href="#motto" startOffset="50%">EMBRACING OUR TOMORROW</textPath></text>
`;

const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -25 664 755" width="664" height="755" role="img" aria-labelledby="title description">
  <title id="title">Tebogwana Engineering School of Specialisation</title>
  <desc id="description">TESS shield with an open book and five engineering gears. A yellow ribbon reads Embracing our tomorrow.</desc>
  <defs><path id="school-name" d="M30 305 A290 290 0 0 1 610 305"/></defs>
  <text fill="${blue}" font-family="Arial, Helvetica, sans-serif" font-size="27" font-weight="700" letter-spacing=".6" text-anchor="middle"><textPath href="#school-name" startOffset="50%" textLength="820" lengthAdjust="spacingAndGlyphs">TEBOGWANA ENGINEERING SCHOOL OF SPECIALISATION</textPath></text>
  ${shield}
  ${ribbon}
</svg>
`;
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="80 150 480 495" width="480" height="495" role="img" aria-labelledby="title">
  <title id="title">Tebogwana TESS shield</title>
  ${shield}
</svg>
`;
await writeFile(new URL("../public/school-crest.svg", import.meta.url), full);
await writeFile(new URL("../public/school-mark.svg", import.meta.url), mark);
console.log(
  "Generated school-crest.svg and school-mark.svg from vector geometry.",
);
