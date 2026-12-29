import { Platform, type TextStyle } from "react-native";

export const palette = {
  canvas: "#14141b",
  well: "#101016",
  card: "#1c1c26",
  surface: "#242430",
  active: "#2c2c3a",
  fg: "#e8e8e2",
  fgMuted: "#a2a5b2",
  fgSubtle: "#9095a6",
  border: "rgba(255, 255, 255, 0.08)",
  borderSubtle: "rgba(255, 255, 255, 0.05)",
  checkboxStroke: "rgba(255, 255, 255, 0.22)",
  pigment: "#506384",
  pigmentFg: "#f2f4f8",
  signal: "#93add4",
  signalFg: "#0f1016",
  ring: "#93add4",
  err: "#e28d82",
  backdrop: "rgba(0, 0, 0, 0.68)",
  strike: "rgba(144, 149, 166, 0.55)",
  focusTint: "rgba(147, 173, 212, 0.45)",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  smd: 12,
  md: 16,
  mdl: 20,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  micro: 2,
  check: 4,
  control: 6,
  card: 8,
  overlay: 10,
  full: 9999,
} as const;

export const shadows = {
  overlay: "0 18px 36px -18px rgba(0, 0, 0, 0.72)",
} as const;

export const motion = {
  press: 100,
  fast: 140,
  base: 220,
} as const;

const sansFamily = Platform.select({
  ios: "System",
  android: "sans-serif",
  default: "system-ui, -apple-system, sans-serif",
});

const monoFamily = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "ui-monospace, Menlo, monospace",
});

export const typography = {
  brand: {
    fontFamily: sansFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    letterSpacing: -0.28,
    color: palette.fg,
  },
  anchorTitle: {
    fontFamily: sansFamily,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: "500",
    letterSpacing: -0.84,
    color: palette.fg,
  },
  authTitle: {
    fontFamily: sansFamily,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "500",
    letterSpacing: -0.6,
    color: palette.fg,
  },
  dialogTitle: {
    fontFamily: sansFamily,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "500",
    letterSpacing: -0.24,
    color: palette.fg,
  },
  body: {
    fontFamily: sansFamily,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "400",
    color: palette.fg,
  },
  bodyMuted: {
    fontFamily: sansFamily,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "400",
    color: palette.fgMuted,
  },
  control: {
    fontFamily: sansFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    color: palette.fg,
  },
  tab: {
    fontFamily: sansFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    color: palette.fgSubtle,
  },
  filter: {
    fontFamily: sansFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    color: palette.fgSubtle,
  },
  ratio: {
    fontFamily: monoFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "400",
    color: palette.fgMuted,
    fontVariant: ["tabular-nums"],
  },
  monoMeta: {
    fontFamily: monoFamily,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "400",
    color: palette.fgSubtle,
    fontVariant: ["tabular-nums"],
  },
  monoEmail: {
    fontFamily: monoFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "400",
    color: palette.fgSubtle,
    fontVariant: ["tabular-nums"],
  },
  avatar: {
    fontFamily: monoFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
    color: palette.fgMuted,
    fontVariant: ["tabular-nums"],
  },
} satisfies Record<string, TextStyle>;

const darkPalette = {
  background: palette.canvas,
  well: palette.well,
  card: palette.card,
  surface: palette.surface,
  surfaceInset: palette.well,
  active: palette.active,
  foreground: palette.fg,
  primary: palette.signal,
  primaryForeground: palette.signalFg,
  pigment: palette.pigment,
  pigmentForeground: palette.pigmentFg,
  secondary: palette.surface,
  secondaryForeground: palette.fg,
  muted: palette.surface,
  mutedForeground: palette.fgMuted,
  subtleForeground: palette.fgSubtle,
  border: palette.border,
  borderSubtle: palette.borderSubtle,
  input: palette.well,
  destructive: palette.err,
  destructiveForeground: palette.signalFg,
  ring: palette.ring,
  tint: palette.signal,
  tabIconDefault: palette.fgSubtle,
  tabIconSelected: palette.fg,
} as const;

export const Colors = {
  light: darkPalette,
  dark: darkPalette,
} as const;
