import { html, nothing } from 'lit';
import type { Localize } from '../../localize';
import type { VM } from '../types';

/** Mechanical keys (VU Console, Reel Deck): PLAY stays down while playing or paused, PAUSE stays down while paused, STOP springs back. */
export const latched = (vm: VM) => (k: string) => (k === 'play' && (vm.status === 'playing' || vm.status === 'paused')) || (k === 'pause' && vm.status === 'paused') || (k === 'fav' && vm.faved) || (k === 'keep' && !!vm.song?.kept);
export const latchable = (k: string) => k === 'play' || k === 'pause' || k === 'fav' || k === 'keep';

export interface Btn { k: string; ic: string; label: string; size: number }

/** The favourite (♥) key, when the player has Music Assistant's favourite button. */
export const favBtn = (vm: VM, cls: string, style = '') => vm.fav ? html`<button type="button" class="${cls} fav ${vm.faved ? 'act' : ''}" style=${style} aria-pressed=${vm.faved}
  title=${vm.t(vm.faved ? 'in_favourites' : 'add_favourite')} aria-label=${vm.t(vm.faved ? 'in_favourites' : 'add_favourite')} @click=${() => vm.key('fav')}>${vm.faved ? '♥' : '♡'}</button>` : nothing;

/** The key that keeps the song a station is playing ("Heard on the radio"), while there is one; `text`: with its name on it. */
export const keepBtn = (vm: VM, cls: string, style = '', text = false) => vm.song ? html`<button type="button" class="${cls} keep ${vm.song.kept ? 'act on' : ''}" style=${style} aria-pressed=${vm.song.kept}
  title=${vm.t('keep_song')} aria-label=${vm.t('keep_song')} @click=${() => { vm.buzz(); vm.key('keep'); }}>${KEEP_IC(vm)}${text ? ` ${vm.t('keep_short')}` : ''}</button>` : nothing;
export const KEEP_IC = (vm: VM) => (vm.song?.kept ? '♪✓' : '♪+');

/** The name of a key in a row of keys that shows a short text: the favourite and Keep keys say what they do. */
export const rowKeyName = (vm: VM, k: string, l: string) => (k === 'fav' ? vm.t(vm.faved ? 'in_favourites' : 'add_favourite') : k === 'keep' ? vm.t('keep_song') : l);

/** aria-pressed for the two switches among the transport buttons; undefined for the others. */
export const pressed = (vm: VM, k: string): 'true' | 'false' | undefined =>
  k === 'shuffle' ? String(vm.shuffle) as 'true' | 'false' : k === 'repeat' ? String(vm.repeat !== 'off') as 'true' | 'false' : undefined;

/** What a screen reader says for a key drawn only as a symbol (◀◀, ■, 🔈 …). */
export const keyLabel = (vm: VM, k: string) => vm.t((k === 'toggle' ? (vm.status === 'playing' ? 'pause' : 'play') : k) as Parameters<Localize>[0]);

/** The round transport buttons the player supports, in order, with their symbol, name and size. */
export function transport(vm: VM): Btn[] {
  const c = vm.caps, t = vm.t, b: Btn[] = [];
  if (c.shuffle) b.push({ k: 'shuffle', ic: '⇄', label: t('shuffle'), size: 30 });
  if (c.prev) b.push({ k: 'prev', ic: '⏮', label: t('prev'), size: 40 });
  if (c.seek) b.push({ k: 'rew', ic: `↺${vm.skip.back}`, label: `${t('back')} ${vm.skip.back}s`, size: 40 });
  if (c.play || c.pause) b.push({ k: 'toggle', ic: vm.status === 'playing' ? '❚❚' : '▶', label: vm.status === 'playing' ? t('pause') : t('play'), size: 62 });
  if (c.seek) b.push({ k: 'ff', ic: `${vm.skip.forward}↻`, label: `${t('forward')} ${vm.skip.forward}s`, size: 40 });
  if (c.next) b.push({ k: 'next', ic: '⏭', label: t('next'), size: 40 });
  if (c.repeat) b.push({ k: 'repeat', ic: '⟳', label: t('repeat'), size: 30 });
  return b;
}
