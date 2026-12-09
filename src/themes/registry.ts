import type { ThemeId } from './types';

/** Every theme, in menu order, with the colours its menu swatch shows. */
export const THEMES: { id: ThemeId; swatch: string[] }[] = [
  { id: 'streamer', swatch: ['#0c0d0f', '#3ee6c4', '#f4f6f8'] },
  { id: 'console', swatch: ['#6e4024', '#c6cad0', '#ffb347'] },
  { id: 'helm', swatch: ['#ff9c3a', '#cc99ff', '#99ccff'] },
  { id: 'reel', swatch: ['#c3c7cc', '#4a2e1a', '#efe6c8'] },
  { id: 'winamp', swatch: ['#232333', '#00e200', '#18305a'] },
  { id: 'vinyl', swatch: ['#18191c', '#f59e0b', '#d1d5db'] },
  { id: 'cassette', swatch: ['#2b2d31', '#ff6b35', '#f3ead2'] },
  { id: 'aura', swatch: ['#0a0f19', '#00d4ff', '#ec4899'] },
];
