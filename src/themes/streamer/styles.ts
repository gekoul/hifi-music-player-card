import { css, unsafeCSS } from 'lit';
import { MONO } from '../../ui';

const mono = unsafeCSS(MONO);

/** streamer: the card's rules for this theme (wide, compact and phone layouts; dark and light). */
export const styles = css`
.light .streamer .tbtn{color:#3b4249;background:rgba(0,0,0,.06)}
/* ── Streamer ── */
.streamer .panel{background:linear-gradient(160deg,#17191c 0%,#0c0d0f 60%,#070809 100%)}
.bg-card .streamer .panel{background:var(--ha-card-background,var(--card-background-color))}
.bg-transparent .streamer .panel{background:transparent;box-shadow:none}
.s-lab{white-space:nowrap;font:700 9px var(--hf);letter-spacing:.22em;color:#6b737d}
.s-out{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:600 13px var(--hf);color:#e8edf2}
.s-src{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:500 11px var(--hf);color:#8b949e}
.s-status{white-space:nowrap;font:700 10px var(--hf);letter-spacing:.2em;color:#8b949e}
.s-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:700 36px var(--hf);letter-spacing:-.01em;color:#f4f6f8}
.s-artist{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:500 18px var(--hf);color:#c1c8cf}
.s-album{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:500 12px var(--hf);color:#6b737d}
.s-fmt{text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:600 10px ${mono};letter-spacing:.08em;color:var(--acc)}
.light .streamer .s-fmt{color:#0e7a68}
.s-time{font:500 11px ${mono};color:#8b949e}
.s-ch{font:500 10px ${mono};color:#6b737d}
.s-vol{text-align:center;font:700 10px var(--hf);letter-spacing:.24em;color:#8b949e}
.s-vol b{color:#f4f6f8}
/* Streamer light */
.light .streamer .panel{background:linear-gradient(160deg,#fbfcfd 0%,#eef1f4 60%,#e4e8ec 100%);box-shadow:0 1px 0 #fff inset,0 2px 4px rgba(0,0,0,.08),0 10px 24px rgba(0,0,0,.12),0 0 0 1px rgba(0,0,0,.08)}
.light .streamer .s-title,.light .streamer .s-out{color:#14171a}
.light .streamer .s-artist{color:#3b4249}
.light .streamer .s-album,.light .streamer .s-lab,.light .streamer .s-ch{color:#7a838c}
.light .streamer .s-status,.light .streamer .s-src,.light .streamer .s-time,.light .streamer .s-vol{color:#5b646d}
.light .streamer .s-vol b{color:#14171a}
.light .streamer .tb{background:rgba(0,0,0,.05);color:#2b3035;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
.light .streamer .tb.big{background:#14171a;color:#fff}
.light .streamer .tb.pill{color:#4b535b;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
.light .streamer .ob{background:rgba(0,0,0,.04);color:#3b4249;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.light .streamer .ob.on{color:#062019}
.light .streamer .chip{color:#3b4249;border-color:#9aa3ab}
.light .streamer .osel.s{background:#fff;color:#14171a;border-color:rgba(0,0,0,.15)}
.s-rcap{font-size:9px;letter-spacing:.06em;white-space:nowrap;overflow:hidden}
.cp.str{background:linear-gradient(160deg,#17191c 0%,#0c0d0f 60%,#070809 100%);color:#f4f6f8}
.light .cp.str{background:linear-gradient(160deg,#fbfcfd,#e9edf0);color:#14171a}
.bg-card .cp.str{background:var(--ha-card-background,var(--card-background-color))}
.light .cp.str .tb{background:rgba(0,0,0,.05);color:#2b3035}
.light .cp.str .tb.big{background:#14171a;color:#fff}
.mn.str{background:linear-gradient(160deg,#17191c,#0c0d0f);color:#f4f6f8}
.light .mn.str{background:#f2f4f6;color:#14171a}
.light .cp.str .cp-spc{background:rgba(0,0,0,.06)}
`;

/** streamer: the library drawer's rules for this theme. */
export const libStyles = css`
.lib.streamer{background:linear-gradient(180deg,#141618,#0c0d0f);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 0 0 1px rgba(0,0,0,.6)}
.lib.lt.streamer{background:linear-gradient(180deg,#f7f8fa,#eceff2);box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgba(0,0,0,.08)}
.lib.lt.streamer .tog{background:rgba(0,0,0,.05);color:#2b3035;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
`;
