import type { CoreState } from '../state/AppContext';

/**
 * DIAKO AI — state colour identities.
 *
 * Jade remains the brand identity (surfaces, chrome, IDLE state). State colours
 * are applied ONLY to the living layer: the core, orbital rings, particles,
 * waveform, relevant HUD accents and subtle lighting. The interface shell is
 * never recoloured wholesale.
 *
 * Each state carries:
 *   accent   — the exact specified hue, used for glow / energy
 *   text     — a lighter tint that keeps ≥4.5:1 contrast for small text on void
 *   soft     — low-alpha fill for chips and rails
 *   line     — border/stroke colour
 *   onAccent — legible text colour when placed on a strong accent fill
 */
export interface StateColor {
  /** Canonical hex, as specified by the product brief. */
  hex: string;
  /** Readable tint for small text on near-black surfaces. */
  text: string;
  /** Translucent fill (rgba). */
  soft: string;
  /** Border / hairline colour (rgba). */
  line: string;
  /** Ambient light colour used by the scene. */
  glow: string;
}

export const STATE_COLORS: Record<CoreState, StateColor> = {
  IDLE: {
    hex: '#40D6A0',
    text: '#7CEBC0',
    soft: 'rgba(64, 214, 160, 0.12)',
    line: 'rgba(64, 214, 160, 0.38)',
    glow: 'rgba(64, 214, 160, 0.30)',
  },
  LISTENING: {
    hex: '#35D9E8',
    text: '#7BEAF4',
    soft: 'rgba(53, 217, 232, 0.12)',
    line: 'rgba(53, 217, 232, 0.38)',
    glow: 'rgba(53, 217, 232, 0.30)',
  },
  THINKING: {
    hex: '#A78BFA',
    text: '#C9B8FF',
    soft: 'rgba(167, 139, 250, 0.12)',
    line: 'rgba(167, 139, 250, 0.38)',
    glow: 'rgba(167, 139, 250, 0.30)',
  },
  SPEAKING: {
    hex: '#6CA8FF',
    text: '#A6C8FF',
    soft: 'rgba(108, 168, 255, 0.12)',
    line: 'rgba(108, 168, 255, 0.38)',
    glow: 'rgba(108, 168, 255, 0.30)',
  },
  EXECUTING: {
    hex: '#FFB85C',
    text: '#FFD29B',
    soft: 'rgba(255, 184, 92, 0.12)',
    line: 'rgba(255, 184, 92, 0.38)',
    glow: 'rgba(255, 184, 92, 0.30)',
  },
  WARNING: {
    hex: '#FF6175',
    text: '#FF9AA8',
    soft: 'rgba(255, 97, 117, 0.14)',
    line: 'rgba(255, 97, 117, 0.42)',
    glow: 'rgba(255, 97, 117, 0.32)',
  },
};

/** Identity of each state for non-colour communication (icon + label key). */
export const STATE_GLYPH: Record<CoreState, string> = {
  IDLE: '◉',
  LISTENING: '◍',
  THINKING: '◌',
  SPEAKING: '◈',
  EXECUTING: '▣',
  WARNING: '▲',
};

export const STATE_NUMBER: Record<CoreState, string> = {
  IDLE: '01',
  LISTENING: '02',
  THINKING: '03',
  SPEAKING: '04',
  EXECUTING: '05',
  WARNING: '06',
};

/** Hex → "rgba(r, g, b, a)" helper (keeps the scene and CSS in sync). */
export function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function hexToNumber(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}
