import { css } from 'lit';

/**
 * __NAME__: the card's CSS for this theme. Scope every rule so it can't change another theme:
 *  - wide layout: `.__ID__ …` (the stage carries the theme id as a class);
 *  - tablet and phone layouts: `[data-theme=__ID__] …` (they start from Streamer's look);
 *  - light mode: put `.light` in front (`.light .__ID__ …`).
 * Text over a plain colour needs 4.5:1 contrast in dark and light; the theme contract checks it.
 */
export const styles = css`
.__ID__ .__ID__-bg{background:#16181c;border-radius:16px}
.light .__ID__ .__ID__-bg{background:#f4f5f7;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
.__ID__ .__ID__-art{border-radius:10px;overflow:hidden}
.__ID__ .__ID__-status,.__ID__ .__ID__-label{white-space:nowrap;font:700 10px var(--hf);letter-spacing:.2em;color:#a3abb4}
.__ID__ .__ID__-label b{color:#f2f4f6}
.__ID__ .__ID__-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:700 34px var(--hf);color:#f2f4f6}
.__ID__ .__ID__-artist{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:500 18px var(--hf);color:#c9cfd6}
.__ID__ .__ID__-album{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:500 12px var(--hf);color:#a3abb4}
.__ID__ .__ID__-time{font:500 11px var(--hf);color:#a3abb4}
.__ID__ .__ID__-bar{border-radius:2px;background:rgba(128,128,128,.3)}
.__ID__ .__ID__-fill{border-radius:2px;background:var(--acc)}
.__ID__ .__ID__-key{border:0;border-radius:50%;background:#262a30;color:#f2f4f6;font:600 15px var(--hf);cursor:pointer}
.__ID__ .__ID__-key.pill{border-radius:11px;font-size:10px;letter-spacing:.1em}
.__ID__ .__ID__-key.big{background:var(--acc);color:var(--acc-ink);font-size:20px}
.__ID__ .__ID__-key.act,.__ID__ .__ID__-key[aria-pressed=true]{color:var(--acc)}
.light .__ID__ .__ID__-title,.light .__ID__ .__ID__-label b{color:#15171a}
.light .__ID__ .__ID__-artist{color:#33393f}
.light .__ID__ .__ID__-album,.light .__ID__ .__ID__-status,.light .__ID__ .__ID__-label,.light .__ID__ .__ID__-time{color:#5d656d}
.light .__ID__ .__ID__-key{background:#e3e6ea;color:#15171a}
.light .__ID__ .__ID__-key.big{background:var(--acc);color:var(--acc-ink)}
.light .__ID__ .tbtn{color:#33393f;background:rgba(0,0,0,.06);box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
.light .__ID__ .osel.s{background:#fff;color:#15171a;border-color:rgba(0,0,0,.15)}
`;
