import { html, nothing, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import type { VM } from '../types';

/** Re-creates its content for each track change, so the change animation starts again on every change. */
export const txk = (vm: VM, tpl: TemplateResult) => keyed(vm.tx?.id ?? 0, tpl);

export const placeholderArt = html`<svg aria-hidden="true" viewBox="0 0 300 300" style="position:absolute;inset:0;width:100%;height:100%"><defs><linearGradient id="hmpsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2a3f"></stop><stop offset=".55" stop-color="#1f5a6e"></stop><stop offset="1" stop-color="#d98a3d"></stop></linearGradient></defs><rect width="300" height="300" fill="url(#hmpsky)"></rect><circle cx="150" cy="150" r="92" fill="#0b0c0e"></circle><circle cx="150" cy="150" r="80" fill="none" stroke="#24272c" stroke-dasharray="1 3"></circle><circle cx="150" cy="150" r="60" fill="none" stroke="#1c1f23"></circle><circle cx="150" cy="150" r="26" fill="var(--acc)"></circle><circle cx="150" cy="150" r="4" fill="#0b0c0e"></circle></svg>`;

/** The cover: the player's art over the configured placeholder (or the built-in one); a broken image hides itself until the next one loads. */
export const artBox = (vm: VM) => html`${vm.placeholder ? html`<img alt="" src=${vm.placeholder} style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : placeholderArt}
  ${vm.art ? html`<img alt="" src=${vm.art} style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" @error=${(e: Event) => { (e.target as HTMLElement).hidden = true; }} @load=${(e: Event) => { (e.target as HTMLElement).hidden = false; }}>` : nothing}`;
