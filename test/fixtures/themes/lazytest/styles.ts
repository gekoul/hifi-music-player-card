import { css } from 'lit';

/**
 * Lazy Test: the card's CSS for this theme. Scope every rule so it can't change another theme:
 *  - wide layout: `.lazytest …` (the stage carries the theme id as a class);
 *  - tablet and phone layouts: `[data-theme=lazytest] …` (they start from Streamer's look);
 *  - light mode: put `.light` in front (`.light .lazytest …`).
 * Text over a plain colour needs 4.5:1 contrast in dark and light; the theme contract checks it.
 */
export const styles = css`
.lazytest .lazytest-bg{background:#16181c;border-radius:16px}
.light .lazytest .lazytest-bg{background:#f4f5f7;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
.lazytest .lazytest-art{border-radius:10px;overflow:hidden}
.lazytest .lazytest-status,.lazytest .lazytest-label{white-space:nowrap;font:700 10px var(--hf);letter-spacing:.2em;color:#a3abb4}
.lazytest .lazytest-label b{color:#f2f4f6}
.lazytest .lazytest-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:700 34px var(--hf);color:#f2f4f6}
.lazytest .lazytest-artist{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:500 18px var(--hf);color:#c9cfd6}
.lazytest .lazytest-album{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:500 12px var(--hf);color:#a3abb4}
.lazytest .lazytest-time{font:500 11px var(--hf);color:#a3abb4}
.lazytest .lazytest-bar{border-radius:2px;background:rgba(128,128,128,.3)}
.lazytest .lazytest-fill{border-radius:2px;background:var(--acc)}
.lazytest .lazytest-key{border:0;border-radius:50%;background:#262a30;color:#f2f4f6;font:600 15px var(--hf);cursor:pointer}
.lazytest .lazytest-key.pill{border-radius:11px;font-size:10px;letter-spacing:.1em}
.lazytest .lazytest-key.big{background:var(--acc);color:var(--acc-ink);font-size:20px}
.lazytest .lazytest-key.act,.lazytest .lazytest-key[aria-pressed=true]{color:var(--acc)}
.light .lazytest .lazytest-title,.light .lazytest .lazytest-label b{color:#15171a}
.light .lazytest .lazytest-artist{color:#33393f}
.light .lazytest .lazytest-album,.light .lazytest .lazytest-status,.light .lazytest .lazytest-label,.light .lazytest .lazytest-time{color:#5d656d}
.light .lazytest .lazytest-key{background:#e3e6ea;color:#15171a}
.light .lazytest .lazytest-key.big{background:var(--acc);color:var(--acc-ink)}
.light .lazytest .tbtn{color:#33393f;background:rgba(0,0,0,.06);box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
.light .lazytest .osel.s{background:#fff;color:#15171a;border-color:rgba(0,0,0,.15)}
`;
