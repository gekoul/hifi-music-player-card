import { html, nothing } from 'lit';
import type { Localize } from './localize';
import { THEME_TAGS, type ThemeId, type ThemeMeta, type ThemeTag } from './themes/types';

/** What the card gives the gallery panel: the themes it may show, the current one, the search and filter, and actions. */
export interface GalleryProps {
  t: Localize;
  themes: ThemeMeta[];
  current: ThemeId;
  /** the current theme's class, for the panel's own colours (as the Speakers panel) */
  theme: string;
  query: string;
  tag: string;
  setQuery: (q: string) => void;
  setTag: (tag: string) => void;
  pick: (id: ThemeId) => void;
  close: () => void;
}

/** Themes that match the search (name, id, style tags, author) and the style filter. */
export const galleryMatches = (p: Pick<GalleryProps, 't' | 'themes' | 'query' | 'tag'>) => {
  const q = p.query.trim().toLocaleLowerCase();
  return p.themes.filter((x) => (!p.tag || x.tags.includes(p.tag as ThemeMeta['tags'][number])) && (!q || [
    p.t(x.id), x.id, x.author || '', ...x.tags, ...x.tags.map((g) => p.t(`tag_${g}`)),
  ].some((s) => s.toLocaleLowerCase().includes(q))));
};

/** Arrow keys between tiles (up and down by a row of the grid), Home and End; Enter and Space pick. */
const onGridKey = (e: KeyboardEvent, pick: (id: ThemeId) => void) => {
  const tiles = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=option]')];
  const i = tiles.indexOf(e.target as HTMLElement);
  if (i < 0) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(tiles[i].dataset.id as ThemeId); return; }
  const cols = Math.max(1, tiles.filter((x) => x.offsetTop === tiles[0].offsetTop).length);
  const to = ({ ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: tiles.length - 1 } as Record<string, number>)[e.key];
  if (to === undefined) return;
  e.preventDefault();
  const next = tiles[Math.min(Math.max(to, 0), tiles.length - 1)];
  tiles.forEach((x) => { x.tabIndex = x === next ? 0 : -1; });
  next.focus();
};

/**
 * Every theme as a tile in a panel over the card (as the Speakers panel; full screen on a phone): a search box, style
 * filters, and tiles with the theme's colours. A tap uses the theme. Tiles off screen are not drawn
 * (`content-visibility`), so a long list stays fast.
 */
export const themeGallery = (p: GalleryProps) => {
  const t = p.t, list = galleryMatches(p);
  const focusAt = list.some((x) => x.id === p.current) ? p.current : list[0]?.id;
  return html`<div class="dlg spk gal" role="dialog" aria-modal="true" aria-label=${t('theme_all_title')}
    @click=${(e: Event) => { if (e.target === e.currentTarget) p.close(); }} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); p.close(); } }}>
    <div class="spk-in gal-in ${p.theme}">
      <div class="spk-h"><b>${t('theme_all_title')}</b><span class="gal-n">${p.themes.length}</span>
        <button type="button" class="dlg-x" aria-label=${t('close')} @click=${p.close}>✕</button></div>
      <input class="gal-q" type="search" .value=${p.query} placeholder=${t('gallery_search')} aria-label=${t('gallery_search')}
        @input=${(e: Event) => p.setQuery((e.target as HTMLInputElement).value)}>
      <div class="gal-tags" role="group" aria-label=${t('gallery_styles')}>
        ${(['', ...THEME_TAGS] as ('' | ThemeTag)[]).map((g) => html`<button type="button" class="gal-tag ${p.tag === g ? 'on' : ''}" aria-pressed=${p.tag === g}
          @click=${() => p.setTag(g)}>${g ? t(`tag_${g}`) : t('gallery_any')}</button>`)}
      </div>
      ${p.query || p.tag ? html`<div class="gal-found" role="status">${list.length ? t('gallery_found', { n: String(list.length) }) : t('gallery_none')}</div>` : nothing}
      <div class="gal-grid" role="listbox" aria-label=${t('theme_all_title')} @keydown=${(e: KeyboardEvent) => onGridKey(e, p.pick)}>
        ${list.map((x) => html`<div role="option" class="gal-t ${x.id === p.current ? 'on' : ''}" data-id=${x.id} aria-label=${t(x.id)} aria-selected=${x.id === p.current}
          tabindex=${x.id === focusAt ? 0 : -1} @click=${() => p.pick(x.id)}>
          <span class="gal-p" aria-hidden="true">${x.swatch.map((c) => html`<i style="background:${c}"></i>`)}</span>
          <span class="gal-nm">${t(x.id)}${x.id === p.current ? html`<span class="ck" aria-hidden="true"></span>` : nothing}</span>
          <span class="gal-tg">${x.tags.map((g) => t(`tag_${g}`)).join(' · ')}</span>
        </div>`)}
      </div>
    </div></div>`;
};
