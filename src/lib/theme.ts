export const defaultTheme = {
  // The persisted "navy" key is retained for compatibility with existing settings.
  navy: "#153DC4",
  accent: "#FFD42A",
  background: "#FFFFFF",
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
      label: "White text on royal blue",
      ratio: contrastRatio("#ffffff", theme.navy),
    },
    {
      label: "Royal blue text on yellow buttons",
      ratio: contrastRatio(theme.navy, theme.accent),
    },
    {
      label: "Main text on page background",
      ratio: contrastRatio("#182238", theme.background),
    },
    {
      label: "Secondary text on page background",
      ratio: contrastRatio("#57637A", theme.background),
    },
  ];
}
