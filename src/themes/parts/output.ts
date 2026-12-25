import { html, nothing } from 'lit';
import type { Output } from '../../types';
import type { VM } from '../types';

/** The output picker: one option per output, grouped by speaker group (This browser is never grouped). */
export const outputSelect = (vm: VM, cls: string, style = '') => html`<select class="osel ${cls}" style=${style} aria-label=${vm.t('output')} @change=${(e: Event) => vm.pick(+(e.target as HTMLSelectElement).value)}>
  ${groups(vm.outputs).map(([g, list]) => g ? html`<optgroup label=${g}>${list.map(([o, i]) => html`<option value=${i} ?selected=${i === vm.sel}>${vm.outName(o)}</option>`)}</optgroup>`
    : list.map(([o, i]) => html`<option value=${i} ?selected=${i === vm.sel}>${vm.outName(o)}</option>`))}
</select>`;

export function groups(outs: Output[]): [string | undefined, [Output, number][]][] {
  const m = new Map<string | undefined, [Output, number][]>();
  outs.forEach((o, i) => { const g = o.browser ? undefined : o.group; if (!m.has(g)) m.set(g, []); m.get(g)!.push([o, i]); });
  return [...m.entries()];
}

/** Opens the Speakers panel, when it can do something for the selected output; for This browser, the equaliser. */
export const spkBtn = (vm: VM, cls: string, style = '', label = true) => vm.eq ? html`<button type="button" class="${cls} spkb eqb ${vm.eq.on ? 'on' : ''}" style=${style}
  title=${vm.t('equaliser')} aria-label="EQ: ${vm.t('equaliser')}" aria-haspopup="dialog" @click=${vm.eq.open}>EQ</button>` : vm.speakers ? html`<button type="button" class="${cls} spkb" style=${style}
  title=${vm.t('speakers')} aria-label=${vm.t('speakers')} aria-haspopup="dialog" @click=${vm.openSpeakers}>${label ? `⧉ ${vm.t('speakers').toLocaleUpperCase('el')}` : '⧉'}</button>` : nothing;
