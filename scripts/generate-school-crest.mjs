/**
 * Vector reconstruction measured against the supplied 1386 x 1600 crest.
 * The source JPEG is retained separately. No raster bytes are embedded here.
 * Letter outlines are logo artwork, stored in crest-lettering.json so generated
 * SVGs have no dependency on installed fonts or browser text-path behaviour.
 * Run: node scripts/generate-school-crest.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
const lettering = JSON.parse(
  await readFile(new URL("./crest-lettering.json", import.meta.url), "utf8"),
);
const n = (value) => Number(value.toFixed(3));

// Bake the font outlines into the crest's coordinate system. Keeping the font
// transforms with non-scaling strokes makes 8-unit borders stay 8 SCREEN pixels
// at masthead size and obliterates the lettering. Native paths let every detail
// scale together, including its silver/white outline.
function outlineInCrest(outline, transform) {
  const tokens =
    outline.match(/[a-zA-Z]|[-+]?(?:\d*\.?\d+)(?:e[-+]?\d+)?/g) || [];
  const argumentsPerCommand = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };
  const result = [];
  let cursor = 0;
  while (cursor < tokens.length) {
    const command = tokens[cursor++];
    if (!(command in argumentsPerCommand))
      throw new Error(`Unsupported absolute outline command: ${command}`);
    const coordinates = [];
    for (let pair = 0; pair < argumentsPerCommand[command]; pair += 2) {
      const x = Number(tokens[cursor++]);
      const y = Number(tokens[cursor++]);
      if (!Number.isFinite(x) || !Number.isFinite(y))
        throw new Error("Invalid glyph outline coordinate");
      const point = transform(x, y);
      coordinates.push(n(point.x), n(point.y));
    }
    result.push(command + coordinates.join(" "));
  }
  return result.join("");
}

// Place the condensed capitals by travelled distance, not by equal angles.
// This keeps the original tall lettering consistent around its circular sweep.
function onCurve(source, height, start, end, curve) {
  const samples = Array.from({ length: 2401 }, (_, index) => {
    const t = start + ((end - start) * index) / 2400;
    return { ...curve(t), t, length: 0 };
  });
  for (let i = 1; i < samples.length; i++)
    samples[i].length =
      samples[i - 1].length +
      Math.hypot(
        samples[i].x - samples[i - 1].x,
        samples[i].y - samples[i - 1].y,
      );
  const total = samples.at(-1).length;
  const advance = source.glyphs.reduce((sum, glyph) => sum + glyph.advance, 0);
  const sx = total / advance,
    sy = height / source.cap;
  let travelled = 0;
  return source.glyphs
    .map((glyph) => {
      const target = (travelled + glyph.advance / 2) * sx;
      travelled += glyph.advance;
      let upper = samples.findIndex((sample) => sample.length >= target);
      if (upper < 1) upper = 1;
      const a = samples[upper - 1],
        b = samples[upper];
      const fraction = (target - a.length) / (b.length - a.length);
      const x = a.x + (b.x - a.x) * fraction,
        y = a.y + (b.y - a.y) * fraction;
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const cos = Math.cos(angle),
        sin = Math.sin(angle);
      return glyph.d
        ? `<path d="${outlineInCrest(glyph.d, (gx, gy) => {
            const localX = (gx - glyph.advance / 2) * sx;
            const localY = -gy * sy;
            return {
              x: x + localX * cos - localY * sin,
              y: y + localX * sin + localY * cos,
            };
          })}"/>`
        : "";
    })
    .join("");
}
function straight(source, x, y, width, height) {
  const advance = source.glyphs.reduce((sum, glyph) => sum + glyph.advance, 0);
  const sx = width / advance,
    sy = height / source.cap;
  let left = x;
  return source.glyphs
    .map((glyph) => {
      const path = glyph.d
        ? `<path d="${outlineInCrest(glyph.d, (gx, gy) => ({ x: left + gx * sx, y: y - gy * sy }))}"/>`
        : "";
      left += glyph.advance * sx;
      return path;
    })
    .join("");
}
const title = onCurve(lettering.title, 81, -1.14, 1.14, (t) => ({
  x: 710 + 646 * Math.sin(t),
  y: 794 - 589 * Math.cos(t),
}));
const tess = straight(lettering.tess, 516, 459, 335, 68);
const motto = onCurve(lettering.motto, 30, -1, 1, (t) => ({
  x: 704 + t * 258,
  y: 1373 + 11 * t * t,
}));

const defs = `<defs>
  <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".18" stop-color="#8e9297"/><stop offset=".37" stop-color="#f5f5f1"/><stop offset=".56" stop-color="#a3a6a5"/><stop offset=".8" stop-color="#484e51"/><stop offset="1" stop-color="#e0e2de"/></linearGradient>
  <linearGradient id="blue" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#153b9b"/><stop offset=".45" stop-color="#092b80"/><stop offset="1" stop-color="#061d68"/></linearGradient>
  <linearGradient id="paper" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="#fff"/><stop offset=".55" stop-color="#fafafa"/><stop offset="1" stop-color="#e3e5e9"/></linearGradient>
  <linearGradient id="leaf" x1="0" y1="0" x2="1" y2=".5"><stop stop-color="#fdfdfd"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#e2e4eb"/></linearGradient>
  <linearGradient id="fold" x1="0" y1="0" x2="1" y2=".7"><stop stop-color="#fff"/><stop offset=".65" stop-color="#eceff4"/><stop offset="1" stop-color="#adb4c4"/></linearGradient>
  <linearGradient id="page-edge" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#e1e4f0"/><stop offset=".3" stop-color="#fff"/><stop offset="1" stop-color="#eef0f5"/></linearGradient>
  <linearGradient id="yellow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff22e"/><stop offset=".5" stop-color="#ffe00c"/><stop offset="1" stop-color="#ffd019"/></linearGradient>
  <filter id="raised" x="-10%" y="-15%" width="125%" height="145%"><feDropShadow dx="3" dy="6" stdDeviation="3" flood-color="#111925" flood-opacity=".32"/></filter>
  <g id="title-art">${title}</g><g id="tess-art">${tess}</g><g id="motto-art">${motto}</g>
</defs>`;

const shieldOutline =
  "M383 315 C491 349 594 351 704 316 C814 351 917 349 1022 315 C1109 427 1172 599 1151 750 C1141 944 1054 1164 704 1279 C365 1164 244 944 245 750 C229 600 296 428 383 315Z";
const shield = `<g id="shield" stroke-linejoin="round">
  <path d="${shieldOutline}" transform="translate(3 12)" fill="#777e7d" stroke="#505555" stroke-width="33"/>
  <path d="${shieldOutline}" fill="url(#paper)" stroke="url(#silver)" stroke-width="36"/>
  <path d="${shieldOutline}" fill="url(#paper)" stroke="url(#blue)" stroke-width="23"/>
  <path d="${shieldOutline}" transform="translate(704 790) scale(.963 .969) translate(-704 -790)" fill="url(#paper)" stroke="#b8bdc2" stroke-width="4"/>
  <use href="#tess-art" transform="translate(2 6)" fill="#8d9193" stroke="#989c9b" stroke-width="10"/>
  <use href="#tess-art" fill="url(#blue)" stroke="#fdfdfb" stroke-width="6" paint-order="stroke fill" filter="url(#raised)"/>
</g>`;

const book = `<g id="open-book" stroke="#101b4c" stroke-linejoin="round" stroke-linecap="round" filter="url(#raised)">
  <!-- Angled boards and individual stepped page blocks, not a symmetric icon. -->
  <path d="M372 608 L403 594 L458 606 Q629 618 780 772 Q895 743 1021 763 L1033 795 Q906 799 783 802 Q607 811 443 813Z" fill="url(#blue)" stroke="url(#silver)" stroke-width="11"/>
  <path d="M374 607 L399 600 L451 792 Q619 773 781 790 Q906 776 1025 780 L1031 795 Q907 799 783 800 Q609 808 442 809Z" fill="url(#blue)" stroke-width="4"/>
  <path d="M397 598 L416 581 Q613 546 779 775 Q914 748 1019 763 L1026 781 Q906 780 783 792 Q624 767 455 789Z" fill="url(#page-edge)" stroke-width="4"/>
  <path d="M416 579 L437 561 Q614 526 779 775 Q910 738 1012 750 L1020 769 Q905 767 781 787 Q628 755 474 780Z" fill="url(#page-edge)" stroke-width="4"/>
  <path d="M437 555 L461 549 Q632 532 780 774 L916 555 L930 558 L1044 744 Q908 734 782 780 Q628 744 494 768Z" fill="url(#paper)" stroke-width="5"/>
  <path d="M445 547 Q577 538 671 585 L781 777 Q655 722 509 757Z" fill="url(#paper)" stroke-width="5"/>
  <!-- Spine to the right of the shield centre; right page rises towards its tip. -->
  <path d="M671 584 Q715 538 856 487 Q928 581 980 699 C951 730 859 754 781 777 Q735 685 671 584Z" fill="url(#paper)" stroke-width="5"/>
  <!-- High turning leaf and its curved pocket. -->
  <path d="M475 478 C566 503 638 533 671 584 C709 651 739 724 781 777 C724 751 689 735 660 719 C641 690 638 656 638 656 C554 648 525 599 475 478Z" fill="url(#leaf)" stroke-width="5"/>
  <path d="M530 619 C563 638 598 651 638 656 Q642 690 660 719 C607 695 570 659 530 619Z" fill="url(#fold)" stroke-width="3"/>
  <path d="M529 618 Q570 643 637 655" fill="none" stroke="#18214d" stroke-width="4"/>
  <!-- Layers fan out from the book's off-centre spine. -->
  <path d="M479 771 Q624 742 778 784 M490 779 Q634 750 778 790 M454 793 Q612 769 774 796 M790 786 Q916 754 1009 768 M792 792 Q913 765 1018 778" fill="none" stroke-width="3"/>
  <path d="M757 603 Q786 590 820 578 M752 635 Q807 610 869 589 M750 651 Q809 624 877 605 M758 668 Q819 641 885 622 M769 686 Q829 660 894 642 M781 705 Q839 680 901 662 M791 723 Q847 698 907 683 M801 739 Q848 720 900 707" fill="none" stroke-width="4"/>
  <g fill="#142052" stroke="none"><ellipse cx="773" cy="570" rx="5" ry="3" transform="rotate(-30 773 570)"/><circle cx="779" cy="576" r="3"/><circle cx="768" cy="576" r="2.2"/></g>
  <path d="M480 482 C571 510 639 538 668 584" stroke="white" stroke-width="1.8" opacity=".9" fill="none"/>
</g>`;

function gear(cx, cy, radius, teeth, rotation = 0) {
  const profile = [
    [0, 0.78],
    [0.14, 0.78],
    [0.23, 1],
    [0.51, 1],
    [0.6, 0.78],
    [0.85, 0.78],
    [1, 0.78],
  ];
  const points = Array.from({ length: teeth }, (_, tooth) =>
    profile
      .map(([part, depth]) => {
        const angle = ((tooth + part) / teeth) * Math.PI * 2 + rotation;
        return `${n(cx + radius * depth * Math.cos(angle))},${n(cy + radius * depth * Math.sin(angle))}`;
      })
      .join(" "),
  ).join(" ");
  const hole = radius * 0.405;
  return `<g stroke-linejoin="round"><polygon points="${points}" transform="translate(3 7)" fill="#9ca0a0" stroke="#8b9090" stroke-width="7"/><polygon points="${points}" fill="url(#blue)" stroke="url(#silver)" stroke-width="7"/><polygon points="${points}" fill="url(#blue)" stroke="#f3f4f5" stroke-width="1.5"/><circle cx="${cx}" cy="${cy + 1}" r="${n(hole + 4)}" fill="url(#silver)"/><circle cx="${cx}" cy="${cy}" r="${n(hole)}" fill="url(#paper)" stroke="#b8bec3" stroke-width="1.5"/></g>`;
}
const gears = `<g id="five-gears" filter="url(#raised)">${gear(650, 950, 86, 10, 0.05)}${gear(732, 866, 30, 8, 0.15)}${gear(798, 932, 45, 10, 0.1)}${gear(776, 1040, 66, 10, 0.05)}${gear(648, 1086, 47, 9, 0.15)}</g>`;
const leftTail =
  "M207 1399 C266 1404 331 1407 376 1398 Q398 1390 404 1373 L452 1402 Q420 1411 416 1439 Q410 1485 368 1487 L207 1485 L273 1444Z";
const band =
  "M398 1355 C398 1330 414 1319 447 1317 Q704 1299 971 1317 C1007 1320 1012 1335 1012 1356 L1012 1377 C1012 1396 1033 1406 1064 1405 Q1074 1424 1064 1443 C1020 1444 987 1427 982 1410 C980 1403 974 1400 961 1399 Q704 1372 449 1399 C430 1401 421 1407 419 1415 C414 1437 377 1447 340 1443 Q330 1424 340 1405 C377 1407 398 1396 398 1377Z";
const ribbon = `<g id="motto-scroll" stroke-linejoin="round">
  <g transform="translate(2 6)" fill="#737978" stroke="#555b5b" stroke-width="14"><path d="${leftTail}"/><path d="${leftTail}" transform="translate(1410 0) scale(-1 1)"/><path d="${band}"/></g>
  <g fill="url(#yellow)" stroke="url(#silver)" stroke-width="13"><path d="${leftTail}"/><path d="${leftTail}" transform="translate(1410 0) scale(-1 1)"/><path d="${band}"/></g>
  <g fill="url(#yellow)" stroke="url(#blue)" stroke-width="7"><path d="${leftTail}"/><path d="${leftTail}" transform="translate(1410 0) scale(-1 1)"/><path d="${band}"/></g>
  <use href="#motto-art" fill="#0a1424"/>
</g>`;
const titleLayers = `<g id="school-name" stroke-linejoin="round"><use href="#title-art" transform="translate(1 11)" fill="#777c7c" stroke="#484e51" stroke-width="17"/><use href="#title-art" fill="url(#blue)" stroke="url(#silver)" stroke-width="15"/><use href="#title-art" fill="url(#blue)" stroke="#f6f6f1" stroke-width="8"/><use href="#title-art" fill="url(#blue)" stroke="#071744" stroke-width="1"/></g>`;
function svg(viewBox, width, height, art, description) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}" role="img" aria-labelledby="crest-title crest-description"><title id="crest-title">Tebogwana Engineering School of Specialisation</title><desc id="crest-description">${description}</desc>${defs}${art}</svg>\n`;
}
await writeFile(
  new URL("../public/school-crest.svg", import.meta.url),
  svg(
    "20 65 1380 1465",
    1380,
    1465,
    `${titleLayers}${shield}${book}${gears}${ribbon}`,
    "Measured vector reconstruction of the supplied crest: silver-edged condensed blue school name, broad white shield, TESS, perspective open book, five gears and yellow Embracing our tomorrow scroll.",
  ),
);
await writeFile(
  new URL("../public/school-mark.svg", import.meta.url),
  svg(
    "205 280 1000 1040",
    1000,
    1040,
    `${shield}${book}${gears}`,
    "The shield detail from the supplied school identity, with TESS, an open book and five engineering gears.",
  ),
);
console.log(
  "Generated source-proportioned, outlined vector crest and shield detail.",
);

// A display version retains the reference's cyan-on-black halo. The transparent
// crest above remains the asset used in the website's header and footer.
const halo = `<defs><radialGradient id="crest-halo" gradientUnits="userSpaceOnUse" cx="705" cy="760" r="750"><stop stop-color="#49d8ff"/><stop offset=".56" stop-color="#25c7ff"/><stop offset=".72" stop-color="#128ec0"/><stop offset=".88" stop-color="#01121a"/><stop offset="1" stop-color="#000"/></radialGradient></defs><rect width="1386" height="1600" fill="#000"/><rect width="1386" height="1600" fill="url(#crest-halo)"/>`;
await writeFile(
  new URL("../public/school-crest-display.svg", import.meta.url),
  svg(
    "0 0 1386 1600",
    1386,
    1600,
    `${halo}${titleLayers}${shield}${book}${gears}${ribbon}`,
    "Vector reconstruction with the supplied reference's cyan glow and black display background. Tebogwana, TESS, an open book, five gears and the yellow Embracing our tomorrow scroll.",
  ),
);
