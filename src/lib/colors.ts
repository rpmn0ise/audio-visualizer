import type { ColorScheme, ThemeMode } from '@/types';

export interface SchemeColors {
  primary: string;
  secondary: string;
  glow: string;       // rgba complet à alpha bas (pour backgrounds/fills)
  glowStrong: string; // rgba complet à alpha fort
  glowRgb: string;    // juste "r,g,b" pour construire rgba() à la volée
  bg: string;
  grid: string;
}

const SCHEMES: Record<ColorScheme, Omit<SchemeColors, 'bg' | 'grid'>> = {
  cyan: {
    primary:    '#00f5ff',
    secondary:  '#0088aa',
    glow:       'rgba(0,245,255,0.15)',
    glowStrong: 'rgba(0,245,255,0.5)',
    glowRgb:    '0,245,255',
  },
  violet: {
    primary:    '#c084fc',
    secondary:  '#7c3aed',
    glow:       'rgba(192,132,252,0.15)',
    glowStrong: 'rgba(192,132,252,0.5)',
    glowRgb:    '192,132,252',
  },
  amber: {
    primary:    '#fbbf24',
    secondary:  '#d97706',
    glow:       'rgba(251,191,36,0.15)',
    glowStrong: 'rgba(251,191,36,0.5)',
    glowRgb:    '251,191,36',
  },
  green: {
    primary:    '#4ade80',
    secondary:  '#16a34a',
    glow:       'rgba(74,222,128,0.15)',
    glowStrong: 'rgba(74,222,128,0.5)',
    glowRgb:    '74,222,128',
  },
};

const BG: Record<ThemeMode, { bg: string; grid: string }> = {
  'dark':       { bg: '#0a0a0f', grid: 'rgba(255,255,255,0.03)'  },
  'ultra-dark': { bg: '#000000', grid: 'rgba(255,255,255,0.015)' },
};

export function getSchemeColors(scheme: ColorScheme, theme: ThemeMode): SchemeColors {
  return { ...SCHEMES[scheme], ...BG[theme] };
}

/** Construit une couleur rgba depuis le glowRgb du schéma, alpha entre 0 et 1 */
export function glowAt(colors: SchemeColors, alpha: number): string {
  return `rgba(${colors.glowRgb},${alpha.toFixed(3)})`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return `rgb(${Math.round(ar+(br-ar)*t)},${Math.round(ag+(bg-ag)*t)},${Math.round(ab+(bb-ab)*t)})`;
}
