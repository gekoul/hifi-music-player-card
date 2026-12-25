/**
 * Building blocks every theme draws its controls with. A theme arranges and styles these; it does not
 * rebuild what they do (names for screen readers, aria-pressed, which keys the player supports, phases).
 */
export { artBox, placeholderArt, txk } from './art';
export { KEEP_IC, favBtn, keepBtn, keyLabel, latchable, latched, pressed, rowKeyName, transport, type Btn } from './keys';
export { hasThemeMenu, themeToggle } from './menu';
export { groups, outputSelect, spkBtn } from './output';
export { marquee, phaseBox, statusHTML } from './status';
