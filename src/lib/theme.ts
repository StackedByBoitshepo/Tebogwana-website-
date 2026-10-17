export const defaultTheme = {
  navy: "#092631",
  accent: "#71d9d2",
  background: "#fafaf7",
};
export function contrastRatio(first: string, second: string) {
  const luminance = (hex: string) => {
    const values = [1, 3, 5]
      .map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
      .map((value) =>
        value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
      );
    return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
  };
  const a = luminance(first),
    b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
export function themeChecks(value: Partial<typeof defaultTheme>) {
  const theme = { ...defaultTheme, ...value };
  return [
    {
      label: "White text on navy",
      ratio: contrastRatio("#ffffff", theme.navy),
    },
    {
      label: "Navy text on accent buttons",
      ratio: contrastRatio(theme.navy, theme.accent),
    },
    {
      label: "Main text on page background",
      ratio: contrastRatio("#192e35", theme.background),
    },
    {
      label: "Secondary text on page background",
      ratio: contrastRatio("#617078", theme.background),
    },
  ];
}
