import { html, nothing } from 'lit';
import { THEMES } from '../registry';
import type { VM } from '../types';

/** Theme button (current theme name) that opens a menu of all offered themes with colour swatches. */
export const themeToggle = (vm: VM, _dark?: string) => vm.themeSwitch && vm.themes.length > 1 ? html`<div class="tmenu ${vm.theme}">
  <button type="button" class="tbtn" aria-haspopup="menu" aria-expanded=${vm.menuOpen} aria-label="${vm.t('theme')}: ${vm.t(vm.theme)}"
    @click=${(e: Event) => { e.stopPropagation(); vm.toggleMenu(); }}>${vm.t(vm.theme).toLocaleUpperCase('el')} ▾</button>
  ${vm.menuOpen ? html`<div class="tlist" role="menu" @keydown=${(e: KeyboardEvent) => {
    const items = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=menuitemradio]')];
    const i = items.indexOf(e.target as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus(); }
    if (e.key === 'Escape' || e.key === 'Tab') vm.toggleMenu();
  }}>
    ${THEMES.filter((x) => vm.themes.includes(x.id)).map((x) => html`<button type="button" role="menuitemradio" aria-checked=${vm.theme === x.id}
      class=${vm.theme === x.id ? 'on' : ''} @click=${(e: Event) => { e.stopPropagation(); vm.setTheme(x.id); vm.toggleMenu(); }}>
      <span class="sw3">${x.swatch.map((c) => html`<i style="background:${c}"></i>`)}</span>${vm.t(x.id)}${vm.theme === x.id ? html`<span class="ck" aria-hidden="true"></span>` : nothing}</button>`)}
  </div>` : nothing}
</div>` : nothing;
