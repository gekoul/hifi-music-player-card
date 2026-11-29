// What a stream is doing between "play" and sound: connecting, buffering, playing, stalled, or failed,
// and, when it failed, why. Used for This browser (from the audio element) and for speakers (from Home Assistant).

export type PhaseKind = 'connecting' | 'buffering' | 'playing' | 'stalled' | 'failed';
/** Why a stream didn't start. */
export type FailCause = 'offline' | 'insecure' | 'format' | 'timeout' | 'notfound' | 'speaker' | 'unknown';

export interface Phase {
  kind: PhaseKind;
  /** when connecting started (ms) */
  t0: number;
  title?: string;
  /** seconds of audio ready while buffering */
  ready?: number;
  cause?: FailCause;
  /** the player's own message (speakers) */
  detail?: string;
  /** the station has another address to try */
  more?: boolean;
}

/** Seconds a stream may take to start before it counts as failed (connect_timeout). */
export const CONNECT_TIMEOUT = 20;

/**
 * Why an audio element failed, from its MediaError code and the address.
 * 1 aborted, 2 network, 3 decode, 4 source not supported (browsers also use 4 for a server that can't be reached).
 */
export function classify(o: { code?: number; url: string; pageHttps: boolean; hlsOk: boolean }): FailCause {
  if (o.pageHttps && /^http:/i.test(o.url)) return 'insecure';
  if (/\.m3u8(\?|$)/i.test(o.url) && !o.hlsOk) return 'format';
  if (o.code === 3) return 'format';
  if (o.code === 2 || o.code === 4) return 'offline';
  return 'unknown';
}

/** The translation key for a failure. */
export const FAIL_KEY: Record<FailCause, string> = {
  offline: 'err_offline', insecure: 'err_insecure', format: 'err_format', timeout: 'err_timeout',
  notfound: 'err_notfound', speaker: 'err_speaker', unknown: 'err_unknown',
};

/** Whole seconds since the phase started. */
export const secsSince = (t0: number, now = Date.now()) => Math.max(0, Math.floor((now - t0) / 1000));
