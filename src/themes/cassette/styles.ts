import { css, unsafeCSS } from 'lit';
import { MONO } from '../../ui';

const mono = unsafeCSS(MONO);

/** cassette: the card's rules for this theme (wide, compact and phone layouts; dark and light). */
export const styles = css`
.ca-output .spkb{position:relative;top:-26px;left:24px;min-width:76px;font-size:13px;font-weight:700;white-space:nowrap}
/* ── Cassette deck ── */
.st.cassette{background:#151618;color:#f3ead2}
.cs-chassis{border-radius:8px;background:linear-gradient(#3a3c40,#202226 55%,#111214);border:2px solid #5b5e63;box-shadow:inset 0 1px #888,inset 0 -12px 30px #000,0 16px 30px #0009}
.cs-window{border:3px solid #101113;background:#090a0b;box-shadow:inset 0 0 24px #000}
.cs-tape{position:absolute;inset:18px 30px;border-radius:12px;background:#e6d7b8;border:7px solid #17181a;box-shadow:0 4px 10px #000}
.cs-label{position:absolute;left:22px;right:22px;top:12px;height:52px;color:#222;border-bottom:2px solid #e85d2a;display:flex;flex-direction:column;overflow:hidden}
.cs-label b{font-size:15px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.cs-label span{font-size:11px}
.cs-tape em{position:absolute;left:0;right:0;bottom:7px;text-align:center;color:#43372a;font:700 9px ${mono};font-style:normal;letter-spacing:.14em}
.cs-reel{position:absolute;left:70px;top:80px;width:70px;height:70px;border:13px dotted #eee;border-radius:50%;box-sizing:border-box;background:#24262a}
.cs-reel.right{left:auto;right:70px}
.cs-reel.spin{animation:vnspin 1.1s linear infinite}
.cs-band{position:absolute;left:105px;right:105px;top:108px;height:14px;background:#3b2519}
.cs-display{border:2px solid #080909;background:linear-gradient(180deg,#0b1719,#071012);padding:20px;color:#38bdf8;font:12px ${mono};box-shadow:inset 0 0 18px #000}
.cs-display strong{display:block;margin-top:18px;font-size:48px;line-height:1;text-shadow:0 0 9px #38bdf8}
.cs-display>span{position:absolute;right:20px;top:58px}
.cs-display p{opacity:.75}
.cs-seek i{background:#38bdf8}
.cs-keys{gap:10px}
.cs-key{flex:1;min-width:0;color:#ddd;background:linear-gradient(#666a70,#292b2f 55%,#1b1c1f);border:2px solid;border-color:#96999e #0b0c0d #0b0c0d #96999e;font-size:19px;box-shadow:0 4px 0 #090a0b}
.cs-key b{font-size:24px;line-height:1}
.cs-key small{display:block;font:9px ${mono};margin-top:9px;letter-spacing:.08em}
.cs-key:active{transform:translateY(3px);box-shadow:0 1px 0 #090a0b}
.cs-key.on{color:#ff6b35;box-shadow:inset 0 0 12px #000,0 3px 0 #090a0b}
.cs-output{display:flex;align-items:center;gap:10px}
.cs-window{background:radial-gradient(circle at 50% 40%,#202328,#090a0b 72%)}
.cs-tape{background:linear-gradient(145deg,rgba(74,78,84,.92),rgba(25,27,31,.96));border-color:#0e0f11;box-shadow:inset 0 0 0 2px #676b70,inset 0 0 24px #000,0 4px 10px #000}
.cs-label{padding:4px 10px;box-sizing:border-box;color:#f5e6ca;background:linear-gradient(90deg,#8b3c23,#c65a2d 52%,#8b3c23);border-bottom-color:#ffab66}
.cs-tape em{color:#d9c4a4}
.cs-reel{border-color:#e8dfd0;background:#17191c;box-shadow:0 0 0 3px #555b61}
/* ── Cassette deck layouts ── */
.st.cassette{font-family:'Courier New',${mono};color:#e0e0e0}
.ca-body{border-radius:12px;background:repeating-linear-gradient(90deg,#ffffff05 0 1px,transparent 1px 3px),linear-gradient(#3a3a3a,#181818);box-shadow:inset 0 1px #ffffff26,inset 0 -1px #000c,0 6px 16px #000b}
.ca-top{display:flex;align-items:center;gap:12px}
.ca-top>.ca-label:nth-of-type(2){margin-left:auto}
.ca-top .tmenu{margin-left:18px}
.ca-label{font:700 8px 'Courier New',monospace;letter-spacing:.16em;color:#9a9070;text-transform:uppercase}
.ca-counter{background:#050805;color:#00e200;font:700 18px 'Courier New',monospace;padding:4px 10px;border:2px solid #111;box-shadow:inset 0 0 6px #000,inset 0 0 0 1px #3a3a3a;letter-spacing:.1em;font-variant-numeric:tabular-nums;text-shadow:0 0 5px #00e20088}
.ca-tape{border-radius:4px;background:repeating-linear-gradient(0deg,#00000014 0 1px,transparent 1px 2px),linear-gradient(#f0ead8,#d8d0b8 50%,#c0b898);border:1px solid #8a8060;box-shadow:inset 0 1px #fff9,inset 0 -1px #0003,0 4px 12px #000b,0 0 0 2px #1a1a1a}
.ca-mark{position:absolute;left:16px;right:16px;top:10px;display:flex;justify-content:space-between;color:#5a5040;font:700 9px 'Courier New',monospace;letter-spacing:.2em}
.ca-window{background:#080808;border:2px solid #1a1a1a;box-shadow:inset 0 0 8px #000,0 0 0 1px #8a8060;overflow:hidden}
.ca-reel{position:absolute;border-radius:50%;background:repeating-conic-gradient(#4a4a4a 0 12deg,#181818 12deg 24deg);box-shadow:inset 0 0 0 8px #222,inset 0 0 10px #000,0 1px 2px #000;z-index:3}
.ca-reel::after{content:'';position:absolute;inset:38%;border-radius:50%;background:#050505;box-shadow:0 0 0 2px #666}
.ca-reel.spinning{animation:ca-spin 2s linear infinite}
@keyframes ca-spin{to{transform:rotate(-360deg)}}
.ca-ribbon{position:absolute;top:47px;height:7px;border-radius:4px;background:linear-gradient(#4a3a1a,#1a1005);box-shadow:inset 0 1px #ffc88c33}
.ca-head{position:absolute;left:50%;top:34px;width:20px;height:30px;transform:translateX(-50%);z-index:4;border-radius:3px;background:linear-gradient(#ccc,#555);box-shadow:0 2px 4px #000}
.ca-head::after{content:'';position:absolute;inset:11px 6px;border-radius:50%;background:#300}
.ca-head.playing::after{background:#f33;box-shadow:0 0 8px #f33}
.ca-title{font:700 20px 'Courier New',monospace;color:#f0ead8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ca-artist{font:500 13px 'Courier New',monospace;color:#c0b898;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ca-status{font:700 9px 'Courier New',monospace;letter-spacing:.2em;color:#8a8060;text-transform:uppercase}
.ca-controls,.ca-output{display:flex;gap:8px;align-items:center}
.ca-btn{display:flex;align-items:center;justify-content:center;width:54px;height:54px;border-radius:6px;background:linear-gradient(#4a4a4a,#1a1a1a);border:2px solid #0a0a0a;border-top-color:#6a6a6a;border-left-color:#5a5a5a;color:#d0d0d0;font:700 16px 'Courier New',monospace;box-shadow:inset 0 1px #ffffff26,0 3px 4px #0009}
.ca-btn.big{width:62px;height:62px;font-size:20px}
.ca-btn:active,.ca-btn.on{background:linear-gradient(#1a1a1a,#3a3a3a);color:#00e200;transform:translate(1px,1px);box-shadow:inset 1px 1px 3px #000}
.ca-seek{background:#080808;border-radius:4px;overflow:hidden;box-shadow:inset 0 1px 3px #000,0 0 0 1px #444}
.ca-seek i{display:block;width:0;height:100%;background:linear-gradient(90deg,#00a000,#00e200);box-shadow:0 0 8px #00e20080}
.ca-times{display:flex;justify-content:space-between;color:#8a8060;font:10px 'Courier New',monospace}
.cp.ca{background:linear-gradient(#2a2a2a,#1a1a1a);color:#e0e0e0;border:2px solid #3a3a3a;border-radius:8px}
.cp.ca .cp-title{font:700 20px 'Courier New',monospace;color:#f0ead8}
.cp.ca .cp-artist{color:#c0b898}
.cp.ca .tb,.mn.ca .tb{background:linear-gradient(#4a4a4a,#1a1a1a);border:2px solid #0a0a0a;border-top-color:#6a6a6a;color:#ddd;border-radius:6px}
.mn.ca{background:linear-gradient(#2a2a2a,#1a1a1a);color:#e0e0e0;border:1px solid #3a3a3a}
.tmenu.cassette .tbtn{background:linear-gradient(#4a4a4a,#1a1a1a);color:#d0d0d0;border:2px solid #0a0a0a;border-top-color:#6a6a6a;font-family:'Courier New',monospace}
.lt.cassette .ca-body,.lt .cp.ca,.lt .mn.ca{background:linear-gradient(#e8e4d8,#c8c0b0);color:#222}
`;
