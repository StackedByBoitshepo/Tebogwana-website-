/**
 * Reproducible contour study of the supplied school artwork. This reads the
 * reference JPEG; the output contains only native SVG path coordinates.
 * Sharp is already supplied by Next.js. No raster data is embedded in the SVG.
 */
import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const source = new URL("../public/school-crest.jpeg", import.meta.url);
const { data, info } = await sharp(await readFile(source))
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

function study({
  x,
  y,
  width,
  height,
  accepts,
  minimum = 20,
  minHeight = 0,
  exteriorOnly = false,
  exteriorContoursOnly = false,
  largestComponentOnly = false,
  precision = 1.2,
}) {
  const mask = new Uint8Array(width * height);
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const index = ((row + y) * info.width + col + x) * info.channels;
      mask[row * width + col] = Number(
        accepts(
          data[index],
          data[index + 1],
          data[index + 2],
          col + x,
          row + y,
        ),
      );
    }

  // Keep real connected artwork, excluding isolated JPEG grain/highlights.
  const visited = new Uint8Array(mask.length);
  let largest = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || visited[start]) continue;
    const component = [start];
    visited[start] = 1;
    for (let head = 0; head < component.length; head++) {
      const pixel = component[head];
      const px = pixel % width;
      const py = Math.floor(pixel / width);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = px + dx,
          ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const neighbour = ny * width + nx;
        if (mask[neighbour] && !visited[neighbour]) {
          visited[neighbour] = 1;
          component.push(neighbour);
        }
      }
    }
    let minY = height,
      maxY = 0;
    for (const pixel of component) {
      const row = Math.floor(pixel / width);
      minY = Math.min(minY, row);
      maxY = Math.max(maxY, row);
    }
    const componentHeight = maxY - minY + 1;
    if (component.length < minimum || componentHeight < minHeight)
      for (const pixel of component) mask[pixel] = 0;
    else if (largestComponentOnly) {
      if (component.length > largest.length) {
        for (const pixel of largest) mask[pixel] = 0;
        largest = component;
      } else for (const pixel of component) mask[pixel] = 0;
    }
  }

  const stride = width + 1;
  const edges = [];
  const starts = new Map();
  function edge(ax, ay, bx, by, direction) {
    const from = ay * stride + ax,
      to = by * stride + bx;
    const index = edges.length;
    edges.push({ from, to, direction, used: false });
    const list = starts.get(from) || [];
    list.push(index);
    starts.set(from, list);
  }
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      if (!mask[row * width + col]) continue;
      if (row === 0 || !mask[(row - 1) * width + col])
        edge(col, row, col + 1, row, 0);
      if (col === width - 1 || !mask[row * width + col + 1])
        edge(col + 1, row, col + 1, row + 1, 1);
      if (row === height - 1 || !mask[(row + 1) * width + col])
        edge(col + 1, row + 1, col, row + 1, 2);
      if (col === 0 || !mask[row * width + col - 1])
        edge(col, row + 1, col, row, 3);
    }

  const contours = [];
  for (const first of edges) {
    if (first.used) continue;
    const points = [];
    let current = first;
    while (current && !current.used) {
      current.used = true;
      points.push([
        (current.from % stride) + x,
        Math.floor(current.from / stride) + y,
      ]);
      if (current.to === first.from) break;
      const candidates = (starts.get(current.to) || [])
        .map((i) => edges[i])
        .filter((e) => !e.used);
      const order = [1, 0, 3, 2];
      candidates.sort(
        (a, b) =>
          order.indexOf((a.direction - current.direction + 4) % 4) -
          order.indexOf((b.direction - current.direction + 4) % 4),
      );
      current = candidates[0];
    }
    let area = 0;
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (Math.abs(area) > 12) contours.push({ points, area: area / 2 });
  }
  contours.sort((a, b) => Math.abs(b.area) - Math.abs(a.area));
  const selected = exteriorOnly
    ? contours.slice(0, 1)
    : exteriorContoursOnly
      ? contours.filter((c) => c.area > 0)
      : contours;
  const paths = selected.map(({ points }) =>
    smoothClosed(simplifyClosed(points, precision)),
  );
  return {
    d: paths.join(""),
    ...(largestComponentOnly
      ? {
          outerD: paths[0],
          innerD: paths[selected.findIndex((c) => c.area < 0)],
        }
      : {}),
    contours: selected.length,
    points: selected.reduce((sum, c) => sum + c.points.length, 0),
  };
}

function distance(point, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const square = dx * dx + dy * dy;
  const t = square
    ? Math.max(
        0,
        Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / square),
      )
    : 0;
  return Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dy);
}
function simplify(points, epsilon) {
  if (points.length < 3) return points;
  let furthest = 0,
    index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const value = distance(points[i], points[0], points.at(-1));
    if (value > furthest) {
      furthest = value;
      index = i;
    }
  }
  if (furthest <= epsilon) return [points[0], points.at(-1)];
  return [
    ...simplify(points.slice(0, index + 1), epsilon).slice(0, -1),
    ...simplify(points.slice(index), epsilon),
  ];
}
function simplifyClosed(points, epsilon) {
  // Split a closed contour at opposing points before Douglas–Peucker.
  const middle = Math.floor(points.length / 2);
  return [
    ...simplify(points.slice(0, middle + 1), epsilon).slice(0, -1),
    ...simplify([...points.slice(middle), points[0]], epsilon).slice(0, -1),
  ];
}
function smoothClosed(points) {
  const n = (value) => Number(value.toFixed(2));
  const midpoint = (a, b) => [n((a[0] + b[0]) / 2), n((a[1] + b[1]) / 2)];
  let result = `M${midpoint(points.at(-1), points[0]).join(" ")}`;
  for (let i = 0; i < points.length; i++) {
    const control = points[i],
      next = points[(i + 1) % points.length];
    // Keep the centre of long straight strokes square; round only the tiny
    // contour corners, with at most a 1.2 native pixel tangent on each side.
    const prev = points[(i - 1 + points.length) % points.length];
    const approach = Math.min(
      1.2,
      Math.hypot(control[0] - prev[0], control[1] - prev[1]) / 2,
    );
    const depart = Math.min(
      1.2,
      Math.hypot(next[0] - control[0], next[1] - control[1]) / 2,
    );
    const aLength = Math.hypot(control[0] - prev[0], control[1] - prev[1]) || 1;
    const bLength = Math.hypot(next[0] - control[0], next[1] - control[1]) || 1;
    const a = [
      n(control[0] - ((control[0] - prev[0]) * approach) / aLength),
      n(control[1] - ((control[1] - prev[1]) * approach) / aLength),
    ];
    const b = [
      n(control[0] + ((next[0] - control[0]) * depart) / bLength),
      n(control[1] + ((next[1] - control[1]) * depart) / bLength),
    ];
    result += `L${a.join(" ")}Q${control.join(" ")} ${b.join(" ")}`;
  }
  return result + "Z";
}

const blue = (r, g, b) =>
  b > 48 && b > g * 1.75 && b > r * 1.6 && r < 85 && g < 95;
const studies = {
  title: study({
    x: 45,
    y: 90,
    width: 1320,
    height: 505,
    minimum: 45,
    minHeight: 26,
    accepts: (r, g, b, x, y) =>
      blue(r, g, b) &&
      (x - 710) ** 2 / 646 ** 2 + (y - 794) ** 2 / 589 ** 2 > 0.96,
  }),
  tess: study({
    x: 505,
    y: 379,
    width: 350,
    height: 93,
    minimum: 80,
    accepts: blue,
  }),
  motto: study({
    x: 440,
    y: 1338,
    width: 535,
    height: 48,
    minimum: 9,
    minHeight: 18,
    precision: 0.7,
    accepts: (r, g, b) => r < 90 && g < 90 && b < 90,
  }),
  gears: study({
    x: 550,
    y: 828,
    width: 315,
    height: 305,
    minimum: 100,
    accepts: blue,
  }),
  shieldPaper: study({
    x: 245,
    y: 315,
    width: 920,
    height: 975,
    minimum: 1000,
    exteriorOnly: true,
    accepts: (r, g, b) => r > 165 && g > 165 && b > 165,
  }),
  shieldRim: study({
    x: 225,
    y: 280,
    width: 960,
    height: 1030,
    minimum: 2000,
    largestComponentOnly: true,
    precision: 1.8,
    accepts: (r, g, b) =>
      b > 30 && b > g * 1.7 && b > r * 1.5 && r < 90 && g < 95,
  }),
  ribbonYellow: study({
    x: 185,
    y: 1295,
    width: 1050,
    height: 215,
    minimum: 100,
    exteriorContoursOnly: true,
    precision: 1.2,
    accepts: (r, g, b) => r > 170 && g > 150 && b < 110,
  }),
  ribbonBlue: study({
    x: 185,
    y: 1295,
    width: 1050,
    height: 215,
    minimum: 500,
    largestComponentOnly: true,
    precision: 1.2,
    accepts: (r, g, b) =>
      b > 30 && b > g * 1.7 && b > r * 1.5 && r < 90 && g < 95,
  }),
};
await writeFile(
  new URL("./crest-reference-contours.json", import.meta.url),
  JSON.stringify(studies, null, 2) + "\n",
);
const preview = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1386 1600" width="1386" height="1600"><rect width="1386" height="1600" fill="#eef0f4"/><path d="${studies.shieldPaper.d}" fill="white" stroke="#b3b9c6" stroke-width="3"/>${["title", "tess", "gears"].map((key) => `<path d="${studies[key].d}" fill="#072a86" fill-rule="evenodd"/>`).join("")}<path d="${studies.motto.d}" fill="#111c38" fill-rule="evenodd"/></svg>`;
await mkdir(new URL("../artifacts/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../artifacts/crest-contour-study.svg", import.meta.url),
  preview,
);
console.log(
  Object.fromEntries(
    Object.entries(studies).map(([key, { contours, points, d }]) => [
      key,
      { contours, points, bytes: d.length },
    ]),
  ),
);
