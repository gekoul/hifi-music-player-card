import { html, nothing, type TemplateResult } from 'lit';
import type { VM } from '../types';

type Item = { id: VM['theme']; swatch: string[] };

/** Themes in "All themes…" that are not pinned: what the menu would add if it were opened there. */
const extra = (vm: VM) => vm.allThemes.filter((x) => !vm.themes.some((p) => p.id === x.id));

/** Whether the card has a theme menu: on (theme_switch), and something to pick: two pinned themes, or more themes than the pinned. */
export const hasThemeMenu = (vm: VM) => vm.themeSwitch && (vm.themes.length > 1 || extra(vm).length > 0);

const item = (vm: VM, x: Item) => html`<button type="button" role="menuitemradio" aria-checked=${vm.theme === x.id}
  class=${vm.theme === x.id ? 'on' : ''} @click=${(e: Event) => { e.stopPropagation(); vm.setTheme(x.id); vm.toggleMenu(); }}>
  <span class="sw3">${x.swatch.map((c) => html`<i style="background:${c}"></i>`)}</span>${vm.t(x.id)}${vm.theme === x.id ? html`<span class="ck" aria-hidden="true"></span>` : nothing}</button>`;

/** A titled part of the menu ("Pinned", "Recent"): screen readers read the title as the group's name. */
const group = (label: string, items: TemplateResult[]) => html`<div role="group" aria-label=${label}>
  <div class="tmh" aria-hidden="true">${label.toLocaleUpperCase('el')}</div>${items}</div>`;

/** Moves the focus to the first item once the menu has been redrawn (after "All themes…" or "Back"). */
const focusFirst = (e: Event) => {
  const list = (e.currentTarget as HTMLElement).closest('.tlist');
  setTimeout(() => list?.querySelector<HTMLElement>('[role=menuitemradio],[role=menuitem]')?.focus());
};

/**
 * Theme button (current theme name) and its menu: the pinned themes (the card's `themes`), the ones picked lately on
 * this browser, and "All themes…", which lists every theme. With only pinned themes it is the plain list it always was.
 */
export const themeToggle = (vm: VM, _dark?: string) => {
  if (!hasThemeMenu(vm)) return nothing;
  const more = extra(vm), titled = vm.recent.length > 0 || more.length > 0;
  const body = vm.menuAll
    ? html`<button type="button" role="menuitem" class="tback" @click=${(e: Event) => { e.stopPropagation(); vm.showAllThemes(false); focusFirst(e); }}>‹ ${vm.t('back')}</button>
      ${group(vm.t('theme_all_title'), vm.allThemes.map((x) => item(vm, x)))}`
    : html`${titled ? group(vm.t('theme_pinned'), vm.themes.map((x) => item(vm, x))) : vm.themes.map((x) => item(vm, x))}
      ${vm.recent.length ? group(vm.t('theme_recent'), vm.recent.map((x) => item(vm, x))) : nothing}
      ${more.length ? html`<div class="tdv" role="separator"></div>
        <button type="button" role="menuitem" class="tall" aria-label="${vm.t('theme_all_title')} (${vm.allThemes.length})"
          @click=${(e: Event) => { e.stopPropagation(); vm.showAllThemes(true); focusFirst(e); }}>${vm.t('theme_all')}<span class="tn">${vm.allThemes.length} ›</span></button>` : nothing}`;
  return html`<div class="tmenu ${vm.theme}">
  <button type="button" class="tbtn" aria-haspopup="menu" aria-expanded=${vm.menuOpen} aria-label="${vm.t('theme')}: ${vm.t(vm.theme)}"
    @click=${(e: Event) => { e.stopPropagation(); vm.toggleMenu(); }}>${vm.t(vm.theme).toLocaleUpperCase('el')} ▾</button>
  ${vm.menuOpen ? html`<div class="tlist ${vm.menuAll ? 'all' : ''}" role="menu" @keydown=${(e: KeyboardEvent) => {
    const items = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=menuitemradio],[role=menuitem]')];
    const i = items.indexOf(e.target as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus(); }
    if (e.key === 'Escape' || e.key === 'Tab') vm.toggleMenu();
  }}>${body}</div>` : nothing}
</div>`;
};
