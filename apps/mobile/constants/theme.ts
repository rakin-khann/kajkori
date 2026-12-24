/** KajKori mobile theme — re-exports the shared design tokens. */
import { tokens } from "@kajkori/shared";

export const theme = tokens;
export const colors = tokens.color;
export const radius = tokens.radius;
export const spacing = tokens.space;

/** Bengali-first font stack; Android falls back to system sans. */
export const fonts = {
  bn: tokens.font.bn,
  ui: tokens.font.ui,
};
