/** Distance from a gear's centre to where its teeth meet another's. */
export const pitch = (teeth: number) => teeth * 2.6;

const at = (radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
};

/**
 * The outline of a gear centred on 0,0, with its first tooth pointing right.
 * All gears share one tooth size, so any two of them mesh. A list of teeth to
 * leave out draws a broken one.
 */
export function gearPath(teeth: number, missing: number[] = []) {
  const step = 360 / teeth,
    outer = pitch(teeth) + 2.3,
    root = pitch(teeth) - 2.9,
    bore = pitch(teeth) * 0.36;
  const points: string[] = [];
  for (let tooth = 0; tooth < teeth; tooth++) {
    const middle = tooth * step;
    points.push(at(root, middle - step * 0.3));
    if (!missing.includes(tooth))
      points.push(
        at(outer, middle - step * 0.15),
        at(outer, middle + step * 0.15),
      );
    points.push(at(root, middle + step * 0.3));
  }
  const r = bore.toFixed(2);
  return `M${points.join("L")}ZM${r} 0A${r} ${r} 0 1 0 -${r} 0A${r} ${r} 0 1 0 ${r} 0Z`;
}

/** Where a gear sits, and how it is turned, to mesh with another at `degrees`. */
export function meshed(from: number, teeth: number, degrees: number) {
  const reach = pitch(from) + pitch(teeth),
    angle = (degrees * Math.PI) / 180;
  return {
    x: Number((reach * Math.cos(angle)).toFixed(2)),
    y: Number((reach * Math.sin(angle)).toFixed(2)),
    // A gap, not a tooth, has to face the first gear.
    turn: Number((degrees + 180 + 180 / teeth).toFixed(2)),
  };
}
