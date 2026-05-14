/**
 * Tokens de design do DDMusic.
 * Toda cor hardcoded do app deve vir daqui — nunca espalhe hex strings nos componentes.
 *
 * @module colors
 */

export const COLORS = {
  // Fundos
  background: '#111111',
  surface: '#1E1E1E',
  surfaceElevated: '#2A2A2A',
  tabBar: '#181818',

  // Acento principal (laranja/vermelho do DDMusic)
  accent: '#E8441A',
  accentSubtle: '#2A1A1A',

  // Texto
  textPrimary: '#FFFFFF',
  textSecondary: '#AAAAAA',
  textMuted: '#666666',

  // Bordas
  border: '#2A2A2A',

  // Mini player
  miniPlayerBg: '#2D1F0E',
  miniPlayerThumb: '#8B5E1A',
} as const;

export type ColorKey = keyof typeof COLORS;