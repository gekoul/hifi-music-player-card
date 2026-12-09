import { css, unsafeCSS } from 'lit';
import { MONO } from '../../ui';

const mono = unsafeCSS(MONO);

/** reel: the card's rules for this theme (wide, compact and phone layouts; dark and light). */
export const styles = css`
/* ── Reel Deck ── */
.reel .panel{background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px),linear-gradient(180deg,#26282b,#161719);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 -1px 0 rgba(0,0,0,.6),0 14px 30px rgba(0,0,0,.55),0 0 0 1px #000}
.r-screw{border-radius:50%;background:radial-gradient(circle at 40% 35%,#d9dce0,#6f747b);box-shadow:0 1px 1px rgba(0,0,0,.7)}
.r-screw::after{content:'';position:absolute;left:1px;right:1px;top:4px;height:2px;background:#3a3d42;transform:rotate(35deg)}
.r-tape{box-sizing:border-box;padding:8px 16px 6px;background:linear-gradient(180deg,rgba(255,255,255,.18),transparent 40%),repeating-linear-gradient(90deg,rgba(120,100,60,.05) 0 2px,transparent 2px 5px),#efe6c8;transform:rotate(-1deg);box-shadow:0 2px 6px rgba(0,0,0,.45);clip-path:polygon(0 4%,2% 0,98% 3%,100% 0,99% 100%,97% 96%,3% 100%,1% 95%)}
.r-title{font:400 26px 'Permanent Marker','Comic Sans MS',cursive;color:#1d3a8a;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-artist{font:400 15px 'Permanent Marker','Comic Sans MS',cursive;color:#2c4a9a;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-stat{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:700 10px 'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.2em;color:#8d9299}
.r-ctr{display:flex;gap:3px;padding:4px;box-sizing:border-box;border-radius:4px;background:#0b0b0c;box-shadow:inset 0 2px 4px #000,0 1px 0 rgba(255,255,255,.1)}
.r-ctr i{flex:1;display:flex;align-items:center;justify-content:center;font:400 22px ${mono};font-style:normal;color:#f1efe8;border-radius:2px;background:linear-gradient(180deg,#000 0%,#2a2b2e 22%,#3a3b3f 50%,#2a2b2e 78%,#000 100%)}
.r-time{font:400 30px ${mono};color:#d9b45a;letter-spacing:.04em;white-space:nowrap}
.r-rem{font:400 12px ${mono};color:#8d9299;letter-spacing:.08em;white-space:nowrap;overflow:hidden}
.r-fmt{text-align:right;font:400 12px ${mono};letter-spacing:.1em;color:#d9b45a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.reel .ck.on,.reel .ck:active{color:#3a2600;background:linear-gradient(180deg,#f6e3a6 0%,#d9b45a 55%,#a9852f 100%)}
.reel .c-brand{font-family:'Archivo Narrow','Arial Narrow',sans-serif}
.tmenu.reel .tbtn{border-radius:4px;background:#0b0b0c;color:#d9b45a;font:700 11px 'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.2em;box-shadow:inset 0 1px 3px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.08)}
.reel .phb{font-family:'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.08em}
.reel .phb.wait{background:#0b0b0c;color:#d9b45a}
.cp.reel{background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px),linear-gradient(180deg,#26282b,#161719);color:#e9e4d6}
.cp.reel .cp-title{align-self:flex-start;max-width:100%;box-sizing:border-box;padding:2px 10px;background:#efe6c8;color:#1d3a8a;font:400 20px 'Permanent Marker','Comic Sans MS',cursive;transform:rotate(-1deg);box-shadow:0 1px 4px rgba(0,0,0,.4)}
.cp.reel .cp-status,.cp.reel .cp-fmt{font-family:'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.14em}
.cp.reel .cp-fmt{color:#d9b45a}
.cp.reel .tb:not(.big){background:linear-gradient(180deg,#f6f7f8,#c6cad0 50%,#a3a8af);color:#2b2e33;box-shadow:inset 0 1px 0 #fff,0 2px 0 #4a4e55;border-radius:6px}
.cp.reel .tb.big{border-radius:8px;background:linear-gradient(180deg,#f6e3a6,#d9b45a 55%,#a9852f);color:#3a2600}
.cp.reel .tb.act{color:#7a5200;box-shadow:inset 0 0 0 2px #d9b45a}
.mn.reel{background:linear-gradient(180deg,#26282b,#161719);color:#e9e4d6}
.mn.reel .tb.big{background:linear-gradient(180deg,#f6e3a6,#d9b45a 55%,#a9852f);color:#3a2600;border-radius:8px}
.light .reel .panel,.light .cp.reel,.light .mn.reel{background:repeating-linear-gradient(90deg,rgba(255,255,255,.18) 0 1px,rgba(0,0,0,.03) 1px 3px),linear-gradient(180deg,#eceef1 0%,#d5d9de 60%,#c5cad0 100%);color:#2b2e33}
.light .reel .c-brand{color:#2b2e33}
.light .reel .c-lab,.light .reel .tg .tl,.light .reel .r-stat,.light .reel .r-rem{color:#3a3e44;text-shadow:none}
.light .reel .r-time,.light .reel .r-fmt,.light .cp.reel .cp-fmt,.light .reel .cvv{color:#7a5a12!important}
.light .reel .tg .sw{background:#b9bec5}
.light .reel .phb.wait{background:rgba(255,255,255,.85);color:#14171a}
.light .tmenu.reel .tbtn{background:#f4f5f7;color:#5b430a;box-shadow:inset 0 0 0 1px #a9aeb5}
.reel .ck.mech{box-shadow:inset 0 1px 0 #fff,0 6px 0 #7b8087,0 7px 0 #34373c,0 11px 14px rgba(0,0,0,.6)}
.reel .ck.mech.on{transform:translateY(5px);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 4px rgba(0,0,0,.25),0 1px 0 #7b8087,0 2px 0 #34373c,0 3px 5px rgba(0,0,0,.5)}
.reel .ck.mech:active{transform:translateY(6px)}
`;

/** reel: the library drawer's rules for this theme. */
export const libStyles = css`
.lib.reel{background:linear-gradient(180deg,#26282b,#161719);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 0 0 1px #000;border-top:3px solid #d9b45a}
.lib.lt.reel{background:linear-gradient(180deg,#eceef1,#d5d9de)}
`;
