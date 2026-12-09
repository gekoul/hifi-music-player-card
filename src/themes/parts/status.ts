import { html, nothing } from 'lit';
import type { VM } from '../types';

/** A line that scrolls when it is longer than `max` characters (the radio's song title on the Console display). */
export const marquee = (txt: string, style: string, max: number) => txt.length > max
  ? html`<div class="vfd mq-w" style="${style}font-size:22px;letter-spacing:.1em"><span class="mq" style="--d:${Math.round(txt.length * 0.45)}s">${txt}&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;${txt}&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;</span></div>`
  : html`<div class="vfd" style="${style}font-size:22px;letter-spacing:.1em">${txt}</div>`;

/** Playing / paused / offline / stopped (or connecting / failed) · the selected output, in capitals. */
export const statusHTML = (vm: VM) => {
  const s = vm.status, t = vm.t, ph = vm.phase;
  const lab = ph ? html`<span class="phs ${ph.kind}">${ph.kind === 'failed' ? '✕' : '◌'} ${vm.phaseShort}</span>` : s === 'playing' ? html`<span style="color:var(--acc)">● ${t('playing').toLocaleUpperCase('el')}</span>`
    : s === 'paused' ? html`<span style="color:#ffd166">❚❚ ${t('paused').toLocaleUpperCase('el')}</span>`
      : s === 'unavailable' ? html`<span style="color:#ff6b6b">● ${t('offline').toLocaleUpperCase('el')}</span>`
        : html`■ ${t('stopped').toLocaleUpperCase('el')}`;
  return html`${lab}&nbsp;&nbsp;·&nbsp;&nbsp;${(vm.out ? vm.outName(vm.out) : '—').toLocaleUpperCase('el')}`;
};

/**
 * Between "play" and sound: what the stream is doing (pulsing dots, a seconds counter, a moving bar);
 * after a failure: why, with Try again / Other stream / Play on … . Shown where the spectrum is.
 */
export const phaseBox = (vm: VM, style = '') => {
  const p = vm.phase, t = vm.t;
  if (!p) return nothing;
  if (p.kind === 'failed') return html`<div class="phb fail" role="alert" style=${style}>
    <div class="phm">${vm.phaseText}</div>
    <div class="phbt">
      ${vm.phaseRetry ? html`<button type="button" @click=${vm.phaseRetry}>${t('retry')}</button>` : nothing}
      ${vm.phaseOther && p.more ? html`<button type="button" @click=${vm.phaseOther}>${t('other_stream')}</button>` : nothing}
      ${vm.phasePlayOn ? html`<button type="button" @click=${vm.phasePlayOn.go}>${t('play_on_x', { output: vm.phasePlayOn.name })}</button>` : nothing}
      ${vm.phaseDismiss ? html`<button type="button" class="phx" aria-label=${t('close')} @click=${vm.phaseDismiss}>✕</button>` : nothing}
    </div></div>`;
  return html`<div class="phb wait ${p.kind}" role="status" style=${style}>
    <span class="phd" aria-hidden="true"><i></i><i></i><i></i></span><span class="phm" data-k="ph" .textContent=${vm.phaseText}></span>
    <span class="phbar" aria-hidden="true"><i></i></span></div>`;
};
