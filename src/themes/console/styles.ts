import { css, unsafeCSS } from 'lit';
import { MONO } from '../../ui';

const mono = unsafeCSS(MONO);

/** console: the card's rules for this theme (wide, compact and phone layouts; dark and light). */
export const styles = css`
.tmenu.console .tbtn{background:#0b0b0c;color:#ffd79a;box-shadow:inset 0 1px 3px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.08)}
.cp.con{background:linear-gradient(180deg,#2a2c30,#141517);border-left:14px solid #5a331b;border-right:14px solid #5a331b;color:#ffe2b0}
.mn.con{background:linear-gradient(180deg,#2a2c30,#141517);color:#ffe2b0}
/* ── light colours (mode: light, or auto with a light Home Assistant theme) ── */
/* VU Console: silver brushed face; the display window, the spectrum and the VU meters stay as on the real thing */
.light .console .panel{background:repeating-linear-gradient(90deg,rgba(255,255,255,.18) 0 1px,rgba(0,0,0,.03) 1px 3px),linear-gradient(180deg,#eceef1 0%,#d5d9de 60%,#c5cad0 100%)!important;box-shadow:inset 0 1px 0 #fff,inset 0 -1px 0 rgba(0,0,0,.25),0 10px 24px rgba(0,0,0,.18)!important}
.light .console .c-brand{color:#2b2e33}
.light .console .c-lab,.light .console .tg .tl{color:#3a3e44;text-shadow:0 1px 0 rgba(255,255,255,.7)}
.light .console .cl{color:#4f555c}
.light .console .cl.on{color:#8a4b00;text-shadow:none}
.light .console .cvv{color:#8a4b00!important}
.light .console .tg .sw{background:#b9bec5}
.light .cp.con,.light .mn.con{background:linear-gradient(180deg,#eceef1,#cdd2d8);color:#2b2e33}
.console .phb{font-family:${mono};letter-spacing:.08em;text-transform:uppercase}
.console .phb.wait{background:#050403;color:#ffcf8a}
.light .cp.con .tb:not(.big),.light .mn.con .tb:not(.big){background:rgba(0,0,0,.06);color:#2b2e33;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
.light .cp.con .cp-spc{background:#050506}
`;

/** console: the library drawer's rules for this theme. */
export const libStyles = css`
.lib.console{background:linear-gradient(180deg,#2a2c30,#18191c);box-shadow:inset 0 1px 0 rgba(255,250,240,.16),0 0 0 1px #000;border-left:14px solid #5a331b;border-right:14px solid #5a331b}
.lib.lt.console{background:linear-gradient(180deg,#eceef1,#d5d9de)}
`;
