import { css, unsafeCSS } from 'lit';
import { MONO } from '../../ui';

const mono = unsafeCSS(MONO);

/** vinyl: the card's rules for this theme (wide, compact and phone layouts; dark and light). */
export const styles = css`
.vi-controls .tb.act{color:#ffd88a;box-shadow:inset 0 0 0 2px #ffd88a,0 3px 6px #000b}
/* ── Turntable ── */
.st.vinyl{background:#111214;color:#eee}
.vn-plinth{border-radius:14px;background:linear-gradient(145deg,#3b281a,#17110d 55%,#090807);box-shadow:inset 0 0 0 3px #6b4327,inset 0 0 30px #000,0 16px 30px #0009}
.vn-deck{border-radius:10px;background:radial-gradient(circle at 45% 45%,#35383b,#161719 70%);box-shadow:inset 0 0 20px #000}
.vn-record{position:absolute;left:28px;top:8px;width:330px;height:330px;border-radius:50%;background:repeating-radial-gradient(circle,#111 0 3px,#202124 4px 5px);box-shadow:0 6px 14px #000;display:grid;place-items:center}
.vn-record img,.vn-record span{width:112px;height:112px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:#d19a30;color:#211;font:800 16px ${mono}}
.vn-record.spin{animation:vnspin 1.8s linear infinite}
.vn-spindle{position:absolute;left:190px;top:168px;width:10px;height:10px;border-radius:50%;background:#ddd;box-shadow:0 0 4px #000}
.vn-arm{position:absolute;right:4px;top:15px;width:16px;height:270px;border-radius:12px;background:linear-gradient(90deg,#777,#eee,#555);transform-origin:50% 12px;transform:rotate(-18deg);transition:transform .5s;box-shadow:2px 3px 4px #000}
.vn-arm.down{transform:rotate(5deg)}
.vn-arm i{position:absolute;bottom:-12px;left:-9px;width:34px;height:28px;background:#333;border:2px solid #999}
.vn-info h2{margin:18px 0 5px;font:600 26px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vn-info p{margin:0;color:#b9b1a7}
.vn-state{color:#f59e0b;font:700 11px ${mono};text-transform:uppercase}
.vn-time{display:flex;justify-content:space-between;margin-top:30px;font:12px ${mono};color:#c8bda9}
.vn-keys button{flex:1;background:linear-gradient(#464646,#181818);border:1px solid #777;border-radius:5px;color:#eee;font-size:20px}
.vn-keys button:active{transform:translateY(2px)}
@keyframes vnspin{to{transform:rotate(360deg)}}
/* ── Vinyl wood-and-gold layout ── */
.st.vinyl{font-family:Georgia,'Times New Roman',serif;color:#f0e0c0;background:#0d0905}
.vi-stage{border-radius:16px;background:repeating-linear-gradient(90deg,rgba(120,80,40,.15) 0 2px,transparent 2px 6px),repeating-linear-gradient(0deg,rgba(80,50,20,.12) 0 1px,transparent 1px 4px),linear-gradient(180deg,#4a2810,#2d1808 50%,#1f1005);box-shadow:inset 0 1px 0 rgba(255,200,140,.25),inset 0 -1px 0 #000b,0 8px 24px #0009}
.vi-deck{position:absolute}
.vi-disc{position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle,#080808 0 2px,#171717 3px 4px);box-shadow:inset 0 0 0 1px #ffffff12,inset 0 0 24px #000e,0 6px 18px #000c}
.vi-disc::before{content:'';position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,#ffffff08 0 1deg,transparent 1deg 2deg)}
.vi-spin{animation:vi-rotate 3s linear infinite}
.vi-spin.paused{animation-play-state:paused}
@keyframes vi-rotate{to{transform:rotate(360deg)}}
.vi-label{position:absolute;inset:38%;z-index:3;border-radius:50%;padding:8px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#3a2a10;background:radial-gradient(circle,#f0d8a0,#c9a86a 60%,#8a6a3a);box-shadow:inset 0 0 0 1px #0003}
.vi-l1,.vi-l2{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vi-l1{font-size:9px;font-weight:700}
.vi-l2{font-size:7px;opacity:.75}
.vi-arm{position:absolute;top:10px;right:24px;width:7px;height:250px;z-index:4;transform:rotate(-16deg);transform-origin:top center;border-radius:4px;background:linear-gradient(90deg,#555,#ddd 45%,#777);box-shadow:2px 2px 6px #000b;transition:transform .45s}
.vi-arm.down{transform:rotate(6deg)}
.vi-arm::before{content:'';position:absolute;top:-10px;left:-7px;width:21px;height:21px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#eee,#555);box-shadow:0 2px 4px #000b}
.vi-arm::after{content:'';position:absolute;bottom:-8px;left:-6px;width:20px;height:18px;border-radius:2px;background:linear-gradient(#444,#111)}
.vi-info{display:flex;flex-direction:column;gap:10px}
.vi-status{font:600 10px Georgia,serif;letter-spacing:.18em;color:#a7854d;text-transform:uppercase}
.vi-title{font:700 28px Georgia,serif;color:#f0d8a0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px #000}
.vi-artist{font:italic 500 16px Georgia,serif;color:#c9a86a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vi-meta{font:500 10px Georgia,serif;color:#8a6a3a;letter-spacing:.08em}
.vi-seek{position:relative;height:8px;margin-top:8px;background:#120b05;border-radius:4px;overflow:hidden;box-shadow:inset 0 1px 3px #000}
.vi-seek i{display:block;width:0;height:100%;border-radius:4px;background:linear-gradient(90deg,#8a6a3a,#ffd88a);box-shadow:0 0 8px #ffd88a80}
.vi-times{display:flex;justify-content:space-between;color:#9e7d48;font:11px Georgia,serif}
.vi-controls{display:flex;gap:10px;align-items:center;margin-top:4px}
.vi-controls .tb{width:54px;height:48px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#e0d0b0,#8a7050 60%,#3a2818);color:#2b190b;border:0;box-shadow:inset 0 1px 2px #fff6,0 3px 6px #000b}
.vi-controls .tb.big{width:64px;height:58px;background:radial-gradient(circle at 40% 30%,#ffd88a,#c9a86a 60%,#8a6a3a);font-size:22px}
.vi-controls .tb:active{transform:translateY(2px)}
.vi-bottom{display:flex;align-items:center;gap:24px;margin-top:auto}
.vi-output{display:flex;gap:8px;width:390px}
.vi-output .spkb{position:relative;top:-8px}
.vi-volume{position:relative;width:170px;height:82px;color:#c9a86a;font:600 12px Georgia,serif}
.vi-volume>span{position:absolute;left:-6px;top:69px;width:78px;text-align:center;white-space:nowrap}
.vi-volume .kn{position:absolute!important;left:0!important;top:0!important}
.tmenu.vinyl .tbtn{background:linear-gradient(#4a2810,#2d1808);color:#f0d8a0;border:1px solid #5a4020;font-family:Georgia,serif}
.tmenu.vinyl .tlist{background:#1a0e05;border:1px solid #3a2a18}
.tmenu.vinyl .tlist button.on{color:#ffd88a}
.lt.vinyl .vi-stage{background:repeating-linear-gradient(90deg,#78502820 0 2px,transparent 2px 6px),linear-gradient(#ead8b4,#c9a86a)}
.lt.vinyl .vi-title{color:#2d1808}
.lt.vinyl .vi-artist{color:#5a4020}
.cp.vi{background:repeating-linear-gradient(90deg,#7850281a 0 1px,transparent 1px 4px),linear-gradient(#2d1808,#1a0e05);color:#f0d8a0;border:2px solid #3a2a18}
.cp.vi .tb{border-radius:50%;background:radial-gradient(circle at 40% 30%,#e0d0b0,#8a7050 60%,#3a2818);color:#3a2818}
.mn.vi{background:linear-gradient(#2d1808,#1a0e05);color:#f0d8a0;border:1px solid #3a2a18}
.mn.vi .tb{border-radius:50%;background:radial-gradient(circle at 40% 30%,#e0d0b0,#8a7050 60%,#3a2818);color:#2d1808}
`;
