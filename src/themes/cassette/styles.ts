import { css, unsafeCSS } from 'lit';
import { MONO } from '../../ui';

const mono = unsafeCSS(MONO);

/** cassette: the card's rules for this theme (wide, compact and phone layouts; dark and light). */
export const styles = css`
/* ── Cassette Deck: colours. Metal, ink and lamps; light mode is silver, and follows a light Home Assistant theme ── */
.st.cassette,.cp.ca,.mn.ca,.tmenu.cassette{--ca-f1:#26272a;--ca-f2:#121315;--ca-ink:#f3efe4;--ca-sub:#a9a69d;--ca-ac:var(--acc);--ca-line:#505257;--ca-hole:#050505;
  --ca-k1:#5c5f65;--ca-k2:#36373c;--ca-k3:#26272a;--ca-ic:#dedbd2;--ca-d1:#3f4146;--ca-d2:#2b2c30;--ca-d3:#1c1d20;--ca-d4:#121315;--ca-e1:#8b8e95;--ca-e2:#36383c;--ca-e3:#0c0c0d;--ca-w:#040405;--ca-p:#17181b;--ca-ps:#565960;--ca-mk:#b9b5aa}
.light .st.cassette,.light .cp.ca,.light .mn.ca,.light .tmenu.cassette{--ca-f1:#eceef0;--ca-f2:#c9cdd2;--ca-ink:#17191c;--ca-sub:#41454b;--ca-ac:#6b3f06;--ca-line:#8b9097;--ca-hole:#8b9097;
  --ca-k1:#fff;--ca-k2:#dcdfe2;--ca-k3:#bcc0c5;--ca-ic:#1f2124;--ca-d1:#f7f8f9;--ca-d2:#dfe2e5;--ca-d3:#cdd1d5;--ca-d4:#b4b9be;--ca-e1:#fff;--ca-e2:#9ea3a9;--ca-e3:#666a70;--ca-w:#70757b;--ca-p:#d3d6da;--ca-ps:#8b9097;--ca-mk:#3a3d42}
.light.ha-light .st.cassette,.light.ha-light .cp.ca,.light.ha-light .mn.ca{--ca-ink:var(--primary-text-color,#17191c);--ca-sub:color-mix(in srgb,var(--primary-text-color,#17191c) 80%,#fff);
  --ca-f1:color-mix(in srgb,var(--primary-background-color,#eceef0) 60%,#f4f5f6);--ca-f2:color-mix(in srgb,var(--primary-background-color,#c9cdd2) 40%,#c9cdd2)}
.st.cassette{color:var(--ca-ink)}
.ca-face{box-sizing:border-box;border-radius:8px;border:1px solid var(--ca-line);background-color:var(--ca-f2);background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.022) 0 1px,transparent 1px 3px),linear-gradient(180deg,var(--ca-f1),var(--ca-f2));box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 8px 20px rgba(0,0,0,.35)}
/* the lid and the window */
.ca-d1{stop-color:var(--ca-d1)}.ca-d2{stop-color:var(--ca-d2)}.ca-d3{stop-color:var(--ca-d3)}.ca-d4{stop-color:var(--ca-d4)}.ca-e1{stop-color:var(--ca-e1)}.ca-e2{stop-color:var(--ca-e2)}.ca-e3{stop-color:var(--ca-e3)}
.ca-well{fill:var(--ca-w);stroke:var(--ca-line)}.ca-plate{fill:var(--ca-p);stroke:var(--ca-ps)}.ca-mark{fill:var(--ca-mk)}.ca-bay{fill:#0b0c0d;stroke:var(--ca-ps)}
.ca-win{display:block}
/* a mixtape: its label in the window, turning over to the other side (the old letter until it is edge-on), its sides and Flip */
.ca-lbl text{fill:#23356e;font:400 18px 'Segoe Print','Bradley Hand','Comic Sans MS','Permanent Marker',cursive}
.ca-lbl .is,.ca-lbl .was{fill:#96350f;font-size:22px;font-weight:700}
.ca-lbl .was{opacity:0}
.ca-cass{transform-origin:250px 126px}
.ca-cass.turn.A{animation:ca-turn-a .9s ease-in-out}.ca-cass.turn.B{animation:ca-turn-b .9s ease-in-out}
.turn .was{animation:ca-was .9s step-end}.turn .is{animation:ca-is .9s step-end}
@keyframes ca-turn-a{50%{transform:scaleX(0)}}@keyframes ca-turn-b{50%{transform:scaleX(0)}}
@keyframes ca-was{0%{opacity:1}50%{opacity:0}}@keyframes ca-is{0%{opacity:0}50%{opacity:1}}
.ca-sides{display:flex;align-items:center;gap:8px}
.ca-side-l{display:flex;align-items:center;gap:6px;font:600 12px var(--hf);color:var(--ca-sub);white-space:nowrap}
.ca-side-l::before{content:'';width:14px;height:6px;border-radius:1px;background:#26272a}
.ca-side-l.on{color:var(--ca-ink)}.ca-side-l.on::before{background:var(--acc)}
.ca-flip{margin-left:auto;padding:0 14px;font-size:12px}
.st .ca-flip{height:34px;position:relative}.st .ca-flip::after{content:'';position:absolute;inset:-6px 0}
/* text */
.ca-status{font:700 11px var(--hf);letter-spacing:.14em;color:var(--ca-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.light .ca-status span{color:var(--ca-ac)!important}
.ca-title{font:700 25px/1.25 var(--hf);color:var(--ca-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ca-artist{font:500 15px/1.4 var(--hf);color:var(--ca-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ca-fmt{font:600 13px ${mono};letter-spacing:.06em;color:var(--ca-ac);text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ca-counter{box-sizing:border-box;width:106px;height:42px;display:flex;align-items:center;justify-content:center;border-radius:3px;border:1px solid #3a3c40;background:#0a0806;color:var(--acc);font:400 27px ${mono};letter-spacing:.08em;font-variant-numeric:tabular-nums}
.ca-times{display:flex;justify-content:space-between;margin-top:5px;font:500 13px ${mono};color:var(--ca-sub)}
.ca-seek{position:relative;height:6px;border-radius:3px;background:var(--ca-hole);cursor:pointer}
.ca-seek::after{content:'';position:absolute;left:0;right:0;top:-17px;bottom:-17px}
.ca-seek i{display:block;width:0;height:100%;border-radius:3px;background:var(--acc)}
/* keys: a lamp in the dark strip on top, a bar at the bottom; both light while the key is on or pressed, and fade after a press */
.ca-keys{display:flex;gap:7px}
.ca-key{position:relative;flex:1 1 0;min-width:0;height:62px;padding:17px 0 6px;border-radius:4px;border:1px solid #08080a;color:var(--ca-ic);background:linear-gradient(180deg,#0c0d0e 0 17px,var(--ca-k1) 17px 18px,var(--ca-k2) 19px,var(--ca-k3) 100%);font:600 15px var(--hf);-webkit-touch-callout:none;user-select:none}
.ca-key svg,.ca-eject svg{display:block;width:24px;height:17px;margin:auto;fill:currentColor}
.ca-key::before,.ca-key::after{content:'';position:absolute;border-radius:1px;background-color:#26272a;transition:background-color .45s}
.ca-key::before{top:5px;left:50%;width:20px;height:7px;margin-left:-10px}
.ca-key::after{bottom:4px;left:20%;right:20%;height:4px;background-color:#0c0d0e}
.ca-key.play{--ca-lamp:#5fe08a}
.ca-key.on::before,.ca-key.on::after,.ca-key:active::before,.ca-key:active::after{background-color:var(--ca-lamp,var(--acc));transition:none}
.ca-key.on,.ca-key:active{transform:translateY(2px)}
.ca-eject{border-radius:4px;border:1px solid #08080a;color:var(--ca-ic);background:linear-gradient(180deg,var(--ca-k1),var(--ca-k2) 20%,var(--ca-k3))}
.ca-eject::after{content:'';position:absolute;inset:-9px -10px}
.ca-eject svg{height:15px}.ca-eject:active{transform:translateY(1px)}
/* the dark boxes: level bars and volume */
.ca-box{box-sizing:border-box;border-radius:6px;border:1px solid var(--ca-line);background:#08080a}
.ca-lev{position:relative;height:100%}
.ca-bar{--seg:11px;position:absolute;left:14px;top:22px;width:22px;height:calc(26*var(--seg));background:#2b2118;-webkit-mask:repeating-linear-gradient(0deg,#000 0 72%,transparent 72% 100%) bottom/100% var(--seg);mask:repeating-linear-gradient(0deg,#000 0 72%,transparent 72% 100%) bottom/100% var(--seg)}
.ca-db~.ca-bar{left:auto;right:14px}
.ca-bar i{position:absolute;inset:0;clip-path:inset(100% 0 0 0);background:linear-gradient(0deg,var(--acc) 0 73.08%,#ff4a32 73.08%)}.radio .ca-bar i{background:var(--acc)}
.ca-db{position:absolute;left:36px;right:36px;top:22px;height:286px;font:500 12px ${mono};color:#a9a69d;text-align:center}
.ca-db span{position:absolute;left:0;right:0;transform:translateY(50%)}.ca-db .hot{color:#ff6a55}
.ca-ch{position:absolute;bottom:10px;left:0;width:50px;text-align:center;font:600 12px var(--hf);color:#c9c6bd;text-transform:uppercase}.ca-ch.r{left:auto;right:0}
.ca-vol{height:100%;display:flex;flex-direction:column;align-items:center;box-sizing:border-box;padding:22px 0 8px}
.ca-fad{--vf:0;position:relative;flex:1;width:60px;min-height:80px;cursor:ns-resize;touch-action:none;background:repeating-linear-gradient(180deg,#8d8a82 0 2px,transparent 2px calc((100% - 2px)/10)) 46px 0/9px 100% no-repeat}
.ca-slot{position:absolute;left:21px;top:0;bottom:0;width:8px;border-radius:4px;background:linear-gradient(0deg,var(--acc) calc(var(--vf)*100%),transparent 0) 50%/4px 100% no-repeat,#000;box-shadow:0 0 0 1px #2c2e32}
.ca-cap{box-sizing:border-box;position:absolute;left:6px;width:38px;height:24px;bottom:calc(var(--vf)*100%);margin-bottom:-12px;border-radius:4px;border:1px solid #8b8e95;background:linear-gradient(180deg,transparent 0 10px,var(--acc) 10px 12px,transparent 12px),linear-gradient(180deg,var(--ca-k1),var(--ca-k2) 30%,var(--ca-k3))}
.ca-fad.kpend{--acc:#8b9096}.ca-fad.kstep .ca-slot{opacity:.35}.ca-fad.kstep .ca-cap{bottom:50%}
.ca-vv{margin-top:16px;font:600 16px ${mono};color:#f3efe4}
/* output, speakers, theme */
.ca-out{display:flex;gap:8px}.ca-out .osel{flex:1;min-width:0;height:44px}
.ca-btn.on{color:var(--ca-ac)!important;border-color:var(--acc)}.ca-btn{flex:none;height:44px;min-width:44px;border-radius:4px;border:1px solid var(--ca-line);color:var(--ca-ic);background:linear-gradient(180deg,var(--ca-k1),var(--ca-k2) 8%,var(--ca-k3));font:700 10px var(--hf);letter-spacing:.06em}
.tmenu.cassette .tbtn{border-radius:4px;color:var(--ca-ic);background:linear-gradient(180deg,var(--ca-k1),var(--ca-k2) 8%,var(--ca-k3));box-shadow:0 0 0 1px var(--ca-line)}
/* ── tablet and phone ── */
.cp.ca,.mn.ca{box-sizing:border-box;border:1px solid var(--ca-line);border-radius:8px;color:var(--ca-ink);background-color:var(--ca-f2);background-image:linear-gradient(180deg,var(--ca-f1),var(--ca-f2))}
.cp.ca{flex-direction:row;align-items:stretch}
.ca-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px}
.ca-cols{display:flex;flex-wrap:wrap;gap:12px 18px}
.ca-left{flex:1 1 260px;min-width:0}.ca-right{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:10px}
.ca-deck{display:flex;gap:8px;align-items:stretch;margin-bottom:10px}
.ca-deck .ca-win{flex:1;min-width:0;max-width:330px}
.ca-deck .ca-box{flex:none;width:58px;display:flex;align-items:center}
.ca-deck .ca-lev{width:100%;height:78px}
.ca-deck .ca-bar{--seg:3px;left:9px;top:0;width:15px}.ca-deck .ca-bar+.ca-bar{left:auto;right:9px}
.cp.ca .ca-title{font-size:20px}.cp.ca .ca-artist{font-size:14px}.cp.ca .ca-status{font-size:10px;margin-bottom:3px}
.ca-row{display:flex;align-items:center;justify-content:space-between;gap:10px}.ca-row .ca-fmt{text-align:left;min-width:0}
.ca-right .ca-seek{margin-top:8px}
.light .cp.ca .chip{color:var(--ca-ink);border-color:var(--ca-line)}
.cp.ca .ca-key{height:58px}.cp.ca .sm .ca-key{height:46px;font-size:13px;background:linear-gradient(180deg,#0c0d0e 0 13px,var(--ca-k1) 13px 14px,var(--ca-k2) 15px,var(--ca-k3) 100%);padding:12px 0 5px}
.sm .ca-key::before{top:4px;height:5px}.sm .ca-key::after{bottom:3px;height:3px}
.ca-side{flex:none;width:66px}
.cp.ca .tlist{bottom:auto;top:calc(100% + 6px)}
.mn-ca{flex:none;width:60px}
.mn.ca .tb{position:relative;border-radius:4px;border:1px solid #08080a;color:var(--ca-ic);box-shadow:none;background:linear-gradient(180deg,var(--ca-k1),var(--ca-k2) 8%,var(--ca-k3))}
.mn.ca .tb.lamp{padding-top:9px;background:linear-gradient(180deg,#0c0d0e 0 13px,var(--ca-k1) 13px 14px,var(--ca-k2) 15px,var(--ca-k3) 100%)}
.mn.ca .lamp::before,.mn.ca .lamp::after{content:'';position:absolute;border-radius:1px;background-color:#26272a;transition:background-color .45s}
.mn.ca .lamp::before{top:4px;left:50%;width:18px;height:5px;margin-left:-9px}.mn.ca .lamp::after{bottom:3px;left:20%;right:20%;height:3px;background-color:#0c0d0e}
.mn.ca .lamp.big{--ca-lamp:#5fe08a}
.mn.ca .lamp.on::before,.mn.ca .lamp.on::after,.mn.ca .lamp:active::before,.mn.ca .lamp:active::after{background-color:var(--ca-lamp,var(--acc));transition:none}
@media (prefers-reduced-motion:reduce){.ca-cass.turn,.turn .was,.turn .is{animation:none!important}.ca-key::before,.ca-key::after,.mn.ca .lamp::before,.mn.ca .lamp::after{transition:none}}
`;
