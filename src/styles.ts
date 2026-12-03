import { css, unsafeCSS } from 'lit';
import { MONO, SH, SW, VFD } from './ui';

const mono = unsafeCSS(MONO), vfd = unsafeCSS(VFD);

export const cardStyles = css`
:host{display:block;--hf:Inter,Roboto,system-ui,sans-serif}
:host([fonts=system]){--hf:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
ha-card{overflow:hidden;background:transparent;border:none;box-shadow:none;font-family:var(--hf)}
ha-card.bg-card{background:var(--ha-card-background,var(--card-background-color));border-radius:var(--ha-card-border-radius,12px)}
.wrap{position:relative;width:100%;overflow:hidden}
.st{position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;transform-origin:0 0;font-family:var(--hf);-webkit-tap-highlight-color:transparent}
button{font-family:var(--hf);border:none;padding:0;cursor:pointer;outline:none;color:inherit}
button:focus-visible,select:focus-visible,[role=slider]:focus-visible{box-shadow:0 0 0 2px #7dd3fc!important;outline:none}
.empty{padding:24px;text-align:center;color:var(--secondary-text-color)}

/* theme menu */
.tmenu{position:relative;display:inline-block}
.tbtn{height:28px;padding:0 14px;border-radius:14px;font:700 10px var(--hf);letter-spacing:.16em;white-space:nowrap;background:rgba(128,128,128,.16);color:#c9d1d9;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.tmenu.console .tbtn{background:#0b0b0c;color:#ffd79a;box-shadow:inset 0 1px 3px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.08)}
.tmenu.helm .tbtn{width:136px;height:36px;border-radius:0 18px 18px 0;background:#ff9c3a;color:#000;font:500 17px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;box-shadow:none;text-align:right;padding-right:16px}
.light .streamer .tbtn{color:#3b4249;background:rgba(0,0,0,.06)}
.tlist{position:absolute;right:0;top:calc(100% + 6px);z-index:20;min-width:200px;padding:6px;border-radius:12px;background:#111316;box-shadow:0 12px 30px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08);display:flex;flex-direction:column;gap:2px}
.tlist button{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:transparent;color:#e4e6e8;font:600 13px var(--hf);text-align:left}
.tlist button:hover,.tlist button:focus-visible{background:rgba(255,255,255,.07)}
.tlist button.on{color:#fff}
/* in the compact layout the button sits at the bottom of the card: open the menu upwards so it is not clipped */
.cp .tlist{top:auto;bottom:calc(100% + 6px)}
.tlist .ck{margin-left:auto;width:8px;height:8px;border-radius:50%;background:var(--acc);box-shadow:0 0 6px var(--acc)}
.cp-hvseg{position:relative;width:160px;height:44px}.cp-hvseg i{height:30px;top:7px}
.sw3{display:flex;border-radius:4px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.15)}.sw3 i{width:12px;height:18px}
.tmenu.helm .tlist{background:#000;border-radius:0 0 18px 18px;box-shadow:0 0 0 2px #9966cc}
.tmenu.helm .tlist button{font:500 16px Antonio,'Arial Narrow',sans-serif;letter-spacing:.06em;color:#ffcc99;text-transform:uppercase}

/* ── Helm ── */
.helm{font-family:Antonio,'Oswald','Arial Narrow',sans-serif}
.hm-title{display:flex;align-items:center;font:600 34px Antonio,'Arial Narrow',sans-serif;letter-spacing:.1em;color:#ff9c3a;white-space:nowrap;overflow:hidden}
.hm-blk{display:flex;flex-direction:column;justify-content:space-between;align-items:flex-end;padding:4px 8px 3px;box-sizing:border-box;font:500 17px Antonio,'Arial Narrow',sans-serif;letter-spacing:.06em;color:#000}
.hm-blk small{font-size:10px;letter-spacing:.12em;align-self:flex-start}.hm-blk b{font-weight:500}
.hm-stat{font:500 16px Antonio,'Arial Narrow',sans-serif;letter-spacing:.1em;color:#ff9c3a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-stat span{color:inherit!important}
.hm-tt{font-weight:600;font-family:Antonio,'Arial Narrow',sans-serif;letter-spacing:.03em;color:#ffcc99;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-tt.two{white-space:normal;line-height:1.05;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.hm-ar{font:500 20px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;color:#cc99ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-fmt{display:flex;align-items:center;gap:8px;font:500 16px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;color:#99ccff;white-space:nowrap;overflow:hidden}
.hm-fmt span{padding:1px 12px;border-radius:10px;color:#000;font-size:13px}
.hm-clk{text-align:right;font:500 64px Antonio,'Arial Narrow',sans-serif;letter-spacing:.04em;color:var(--acc);line-height:1}
.hm-rem{text-align:right;font:500 15px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;color:#ffcc99;white-space:nowrap}
.hm-volp{display:flex;align-items:center;gap:10px;padding:0 16px;box-sizing:border-box;font:500 21px Antonio,'Arial Narrow',sans-serif;letter-spacing:.06em;color:#000}
.hm-volp b{font-weight:500}
.hm-vseg{cursor:pointer;touch-action:none}.hm-vseg i{position:absolute;top:0;height:26px;border-radius:2px;opacity:.16}
.hm-vseg i:first-child{border-radius:13px 2px 2px 13px}.hm-vseg i:last-child{border-radius:2px 13px 13px 2px}
.hm-ch,.hm-lab{font:500 14px Antonio,'Arial Narrow',sans-serif;letter-spacing:.1em;color:#cc99ff}
.hm-ch{color:#ffcc99;font-size:13px}.hm-lab.or{color:#ff9c3a}
.hm-pill{border-radius:11px;background:#333;color:#ffcc99;font:500 13px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em}
.hm-pill.on{background:#ff9c3a;color:#000}
.hm-outs{display:flex;flex-direction:column;gap:4px;overflow-y:auto;scrollbar-width:thin}
.hm-out{flex:none;height:32px;border-radius:12px;padding:0 14px;text-align:left;background:#2a1f3a;color:#cc99ff;font:500 14px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-out.on{background:#ff9c3a;color:#000}.hm-out.na{opacity:.45}
.hm-key{display:flex;flex-direction:column;justify-content:space-between;padding:8px 12px 6px;box-sizing:border-box;font:500 15px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;color:#000;text-align:left}
.hm-key span:first-child{font-size:22px}.hm-key span:last-child{text-align:right;white-space:nowrap;overflow:hidden}
.hm-key.on{box-shadow:inset 0 0 0 3px #fff}.hm-key:active{filter:brightness(1.2)}
.hm-lib{display:flex;align-items:flex-end;justify-content:flex-end;padding:0 24px 8px;box-sizing:border-box;font:500 22px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;color:#000}
.cp.helm{background:#000;color:#ffcc99;border-left:14px solid #9966cc;border-radius:22px 0 0 22px;font-family:Antonio,'Arial Narrow',sans-serif}
.cp.helm .cp-title{font:600 24px Antonio,'Arial Narrow',sans-serif;letter-spacing:.04em;color:#ffcc99}
.cp.helm .cp-artist{font:500 15px Antonio,'Arial Narrow',sans-serif;color:#cc99ff;opacity:1;letter-spacing:.06em}
.cp.helm .cp-status{font:500 12px Antonio,'Arial Narrow',sans-serif;color:#ff9c3a}
.cp.helm .tb{border-radius:16px;width:auto!important;padding:0 14px;background:#cc99ff;color:#000;box-shadow:none}
.cp.helm .tb.big{background:#ff9c3a}.cp.helm .tb.act{background:#ffcc99;color:#000}
.cp.helm .osel{background:#000;color:#ffcc99;border:2px solid #9966cc;border-radius:16px;font-family:Antonio,'Arial Narrow',sans-serif;letter-spacing:.06em}
.cp-hblocks{display:flex;flex-direction:column;gap:6px;width:90px;flex:none}
.cp-hblocks span{height:36px;display:flex;align-items:flex-end;justify-content:flex-end;padding:0 8px 3px;color:#000;font:500 15px Antonio,'Arial Narrow',sans-serif}
.cp-hblocks b{font-weight:500}
.mn.helm{background:#000;color:#ffcc99;border-left:10px solid #ff9c3a;border-radius:20px 0 0 20px;font-family:Antonio,'Arial Narrow',sans-serif}
.mn.helm .tb{background:#cc99ff;color:#000;border-radius:14px;box-shadow:none}.mn.helm .tb.big{background:#ff9c3a}
.mn-cap{flex:none;width:8px;height:40px;border-radius:4px;background:#cc99ff}

/* theme switch */
.tsw{display:flex;gap:2px;padding:3px;border-radius:16px;box-shadow:inset 0 1px 3px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.08)}
.thb{border-radius:13px;padding:0 12px;height:26px;font:700 9px var(--hf);letter-spacing:.16em;background:transparent;color:#8b949e}
.thb.on{background:var(--acc);color:var(--acc-ink);box-shadow:0 0 10px color-mix(in srgb,var(--acc) 35%,transparent)}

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
.cp-fmt{font:600 10px ${mono};letter-spacing:.08em;color:var(--acc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.s-time{font:500 11px ${mono};color:#8b949e}
.s-ch{font:500 10px ${mono};color:#6b737d}
.s-vol{text-align:center;font:700 10px var(--hf);letter-spacing:.24em;color:#8b949e}.s-vol b{color:#f4f6f8}
.tb{border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 13px var(--hf);background:rgba(255,255,255,.06);color:#d6dbe0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.tb:hover{background:rgba(255,255,255,.12)}.tb.act{color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}
.tb.big{font-size:22px;background:#f4f6f8;color:#0c0d0f;box-shadow:0 0 18px color-mix(in srgb,var(--acc) 35%,transparent),0 6px 14px rgba(0,0,0,.6)}
.tb.pill{border-radius:10px;font-size:9px;letter-spacing:.14em;background:transparent;color:#aab2bb;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.tb:active{transform:scale(.95)}
.tb.fav{font-size:16px}.tb.fav.act{color:#ff5a6e;box-shadow:inset 0 0 0 1px #ff5a6e}
.ob{border-radius:8px;display:flex;align-items:center;gap:8px;padding:0 10px;font:600 11px var(--hf);text-align:left;white-space:nowrap;overflow:hidden;background:rgba(255,255,255,.04);color:#aab2bb;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)}
.ob .od{flex:none;width:6px;height:6px;border-radius:50%;background:#4a5058}
.ob.on{background:color-mix(in srgb,var(--acc) 12%,transparent);color:#fff;box-shadow:inset 0 0 0 1px var(--acc)}.ob.on .od{background:var(--acc);box-shadow:0 0 6px var(--acc)}
.ob.na,.cl.na{opacity:.4}
.chip{padding:3px 8px;border-radius:4px;border:1px solid #8b949e;color:#c9d1d9;font:700 9px var(--hf);letter-spacing:.12em;white-space:nowrap}
.chip.t{border-color:var(--acc);color:var(--acc)}.chip.a{border-color:#ffb347;color:#ffb347}
.osel{font:600 12px var(--hf);border-radius:8px;padding:0 10px;height:30px;appearance:auto;cursor:pointer}
.osel.s{background:#15171a;color:#e8edf2;border:1px solid rgba(255,255,255,.14)}
.osel.c{background:#0b0b0c;color:#ffd79a;border:1px solid #3a3022;font-family:${mono};letter-spacing:.06em}

/* Streamer light */
.light .streamer .panel{background:linear-gradient(160deg,#fbfcfd 0%,#eef1f4 60%,#e4e8ec 100%);box-shadow:0 1px 0 #fff inset,0 2px 4px rgba(0,0,0,.08),0 10px 24px rgba(0,0,0,.12),0 0 0 1px rgba(0,0,0,.08)}
.light .streamer .s-title,.light .streamer .s-out{color:#14171a}
.light .streamer .s-artist{color:#3b4249}.light .streamer .s-album,.light .streamer .s-lab,.light .streamer .s-ch{color:#7a838c}
.light .streamer .s-status,.light .streamer .s-src,.light .streamer .s-time,.light .streamer .s-vol{color:#5b646d}.light .streamer .s-vol b{color:#14171a}
.light .streamer .tb{background:rgba(0,0,0,.05);color:#2b3035;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
.light .streamer .tb.big{background:#14171a;color:#fff}
.light .streamer .tb.pill{color:#4b535b;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
.light .streamer .ob{background:rgba(0,0,0,.04);color:#3b4249;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.light .streamer .ob.on{color:#062019}
.light .streamer .chip{color:#3b4249;border-color:#9aa3ab}
.light .streamer .osel.s{background:#fff;color:#14171a;border-color:rgba(0,0,0,.15)}

/* ── Console ── */
.c-brand{white-space:nowrap;font:800 14px var(--hf);letter-spacing:.44em;color:#e8e2d4}
.c-lab{white-space:nowrap;font-weight:700;font-family:var(--hf);color:#c9ccd1;text-shadow:0 1px 0 rgba(0,0,0,.8)}
.vfd{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:${vfd};color:#ffe2b0;text-shadow:0 0 3px var(--acc),0 0 10px color-mix(in srgb,var(--acc) 50%,transparent)}
.mq-w{text-overflow:clip}.mq{display:inline-block;animation:hifi-mq var(--d,20s) linear infinite}@keyframes hifi-mq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.mq{animation:none}}
.s-rcap{font-size:9px;letter-spacing:.06em;white-space:nowrap;overflow:hidden}
.vfd-s{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:400 11px ${mono};letter-spacing:.2em;color:#c79a5a}
.vu .vul{position:absolute;inset:0;background:linear-gradient(160deg,rgba(255,255,255,.28) 0%,transparent 35%),radial-gradient(ellipse at 50% 120%,rgba(255,170,60,.25),transparent 60%);transition:opacity .3s}
.vu .vud{position:absolute;inset:0;background:rgba(0,0,0,.45);opacity:0;transition:opacity .3s}
.dim .vul{opacity:.15}.dim .vud{opacity:1}
.ck{border-radius:6px;display:flex;align-items:center;justify-content:center;gap:7px;font:700 10px var(--hf);letter-spacing:.14em;color:#2b2e33;background:linear-gradient(180deg,#f6f7f8 0%,#c6cad0 50%,#a3a8af 100%);box-shadow:inset 0 1px 0 #fff,0 2px 0 #4a4e55,0 4px 6px rgba(0,0,0,.5),0 8px 14px rgba(0,0,0,.3);transition:transform .08s;white-space:nowrap;overflow:hidden}
.ck.on,.ck:active{transform:translateY(2px);color:#5b3608;box-shadow:inset 0 2px 4px rgba(0,0,0,.35),inset 0 0 14px color-mix(in srgb,var(--acc) 30%,transparent),0 1px 0 #555}
.tg{display:flex;align-items:center;gap:8px;background:transparent}
.tg .sw{position:relative;width:26px;height:14px;border-radius:7px;background:#2a2c30;box-shadow:inset 0 1px 2px rgba(0,0,0,.6)}
.tg .sw i{position:absolute;left:2px;top:2px;width:10px;height:10px;border-radius:50%;background:linear-gradient(180deg,#fff,#c6cad0);transition:left .15s}
.tg.on .sw{background:var(--acc);box-shadow:inset 0 1px 2px rgba(0,0,0,.6),0 0 8px var(--acc)}.tg.on .sw i{left:14px}
.tg .tl{font:700 9px var(--hf);letter-spacing:.18em;color:#c9ccd1;text-shadow:0 1px 0 rgba(0,0,0,.8)}
.cl{display:flex;align-items:center;gap:7px;height:14px;background:transparent;font:700 9px var(--hf);letter-spacing:.08em;color:#8f939a;white-space:nowrap;overflow:hidden;text-align:left}
.cl .cd{flex:none;width:6px;height:6px;border-radius:50%;background:#2a2c30;box-shadow:inset 0 1px 1px #000}
.cl.on{color:var(--acc);text-shadow:0 0 6px var(--acc)}.cl.on .cd{background:var(--acc);box-shadow:0 0 6px var(--acc)}
.kpend .ki{background:#8b9096!important;box-shadow:none!important}
.kstep .ki{opacity:.35}

/* ── compact ── */
.cp{position:relative;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:12px}
.cp.str{background:linear-gradient(160deg,#17191c 0%,#0c0d0f 60%,#070809 100%);color:#f4f6f8}
.light .cp.str{background:linear-gradient(160deg,#fbfcfd,#e9edf0);color:#14171a}
.bg-card .cp.str{background:var(--ha-card-background,var(--card-background-color))}
.cp.con{background:linear-gradient(180deg,#2a2c30,#141517);border-left:14px solid #5a331b;border-right:14px solid #5a331b;color:#ffe2b0}
.cp-top{display:flex;gap:14px;align-items:stretch;min-width:0}
.cp-art{position:relative;flex:none;width:132px;height:132px;border-radius:8px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.5)}
.cp-vu{display:flex;gap:8px;flex:none}
.cp-vuw{position:relative;width:130px;height:100px}
.cp-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;justify-content:center}
.cp-vfd{border-radius:6px;padding:8px 12px;background:radial-gradient(ellipse at 50% 130%,#1a1006,#050403 70%);box-shadow:inset 0 4px 12px rgba(0,0,0,.9)}
.cp-status{font:700 9px var(--hf);letter-spacing:.18em;color:#8b949e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cp-title{font:700 22px var(--hf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cp-artist{font:500 14px var(--hf);opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cp-vfd .cp-title{font:400 18px ${vfd};color:#ffe2b0;text-shadow:0 0 3px var(--acc)}
.cp-vfd .cp-artist,.cp-vfd .cp-status{font:400 11px ${mono};letter-spacing:.16em;color:#c79a5a}
.cp-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}
.cp-seek{position:relative;height:14px;cursor:pointer;margin-top:4px}
.cp-seek::before{content:'';position:absolute;left:0;right:0;top:5px;height:4px;border-radius:2px;background:rgba(128,128,128,.25)}
.cp-seek::after{content:'';position:absolute;left:0;right:0;top:-15px;bottom:-15px}
[data-sk]:focus-visible{outline:2px solid var(--acc);outline-offset:4px;border-radius:4px}
.cp-fill{position:absolute;left:0;top:5px;height:4px;border-radius:2px;background:var(--acc);width:0}
.cp-times{display:flex;justify-content:space-between;font:500 11px ${mono};opacity:.6}
.cp-spc{height:40px;border-radius:6px;overflow:hidden;background:rgba(0,0,0,.35)}
.cp-spc canvas{width:100%;height:100%;display:block}
.cp-bot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.cp-tr{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.cp-tr .tb{width:44px;height:44px}.cp-tr .tb.big{width:56px;height:56px}
.light .cp.str .tb{background:rgba(0,0,0,.05);color:#2b3035}.light .cp.str .tb.big{background:#14171a;color:#fff}
.cp-right{display:flex;align-items:center;gap:10px}
.cp-knob{position:relative;width:88px;height:88px}
.cp-vv{font:700 12px ${mono};min-width:28px}
.cp-right{flex-wrap:wrap;justify-content:flex-end}

/* ── mini ── */
.mn{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:14px}
.mn.str{background:linear-gradient(160deg,#17191c,#0c0d0f);color:#f4f6f8}
.light .mn.str{background:#f2f4f6;color:#14171a}
.mn.con{background:linear-gradient(180deg,#2a2c30,#141517);color:#ffe2b0}
.mn-open{flex:1;min-width:0;display:flex;align-items:center;gap:10px;background:transparent;text-align:left}
.mn-art{position:relative;flex:none;width:44px;height:44px;border-radius:6px;overflow:hidden}
.mn-vu{position:relative;flex:none;width:72px;height:52px}
.mn-txt{min-width:0;display:flex;flex-direction:column}
.mn-title{font:700 14px var(--hf);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mn-artist{font:500 12px var(--hf);opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mn .tb{flex:none;width:44px;height:44px}.mn .tb.big{width:48px;height:48px;font-size:16px}
.mn-vv{font:700 11px ${mono};min-width:22px;text-align:center}
.dlg{position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.6);display:flex;align-items:stretch;justify-content:center}
.dlg-in{width:min(760px,100%);height:100%;display:flex;flex-direction:column;background:var(--hf-bg,#0d0e10);overflow:hidden}
.ph-top{display:flex;align-items:center;gap:4px;padding:4px 4px 4px 0;border-bottom:1px solid rgba(128,128,128,.25)}
.ph-top .mn{flex:1;min-width:0;border-radius:0;box-shadow:none}
.dlg-x{flex:none;width:44px;height:44px;border-radius:50%;background:transparent;color:inherit;font-size:18px}
.ph-bar{display:flex;align-items:center;gap:8px;padding:8px 10px;flex-wrap:wrap}
.ph-bar .lab{font:700 10px var(--hf);letter-spacing:.14em;opacity:.7}
.ph-bar .osel{flex:1 1 140px;min-width:0}
.ph-tabs{display:flex;flex:1 1 100%;border:1px solid rgba(128,128,128,.35);border-radius:10px;overflow:hidden}.ph-tabs button{flex:1}
.ph-tabs button{min-height:44px;padding:0 14px;background:transparent;color:inherit;font:700 11px var(--hf);letter-spacing:.12em}
.ph-tabs button[aria-selected=true]{background:var(--acc);color:var(--acc-ink,#000)}
.ph-body{flex:1;min-height:0;overflow-y:auto}
/* tap areas: at least 44 px in the tablet and phone layouts */
.cp .osel,.ph-bar .osel{height:44px}
.cp .tmenu .tbtn{height:44px}
/* wide layouts: small controls get an invisible tap area around them (the drawing is unchanged) */
.tg,.hm-pill,.tb.pill,.cl{position:absolute}
.tg::after,.cl::after{content:'';position:absolute;inset:-9px -4px}
.hm-pill::after,.tb.pill::after{content:'';position:absolute;inset:-6px -3px}
.cl{overflow:visible}.cl .cnm{overflow:hidden;text-overflow:ellipsis;min-width:0}

@media (prefers-reduced-motion: reduce){.tg .sw i,.ck{transition:none}}
/* ── light colours (mode: light, or auto with a light Home Assistant theme) ── */
/* VU Console: silver brushed face; the display window, the spectrum and the VU meters stay as on the real thing */
.light .console .panel{background:repeating-linear-gradient(90deg,rgba(255,255,255,.18) 0 1px,rgba(0,0,0,.03) 1px 3px),linear-gradient(180deg,#eceef1 0%,#d5d9de 60%,#c5cad0 100%)!important;box-shadow:inset 0 1px 0 #fff,inset 0 -1px 0 rgba(0,0,0,.25),0 10px 24px rgba(0,0,0,.18)!important}
.light .console .c-brand{color:#2b2e33}
.light .console .c-lab,.light .console .tg .tl{color:#3a3e44;text-shadow:0 1px 0 rgba(255,255,255,.7)}
.light .console .cl{color:#4f555c}.light .console .cl.on{color:#8a4b00;text-shadow:none}
.light .console .cvv{color:#8a4b00!important}
.light .console .tg .sw{background:#b9bec5}
.light .cp.con,.light .mn.con{background:linear-gradient(180deg,#eceef1,#cdd2d8);color:#2b2e33}
.light .osel.c{background:#f4f5f7;color:#2b2e33;border-color:#a9aeb5}
/* Helm: warm paper background, the coloured blocks and keys as they are, darker text */
.light .hm-bg{background:#f3eee6!important}
.light .helm .hm-title{color:#c0560a}.light .helm .hm-stat{color:#b04e08}
.light .helm .hm-tt{color:#1f1a14}.light .helm .hm-ar{color:#5b2f91}.light .helm .hm-fmt{color:#24578a}
.light .helm .hm-clk{color:#c0560a}.light .helm .hm-rem,.light .helm .hm-ch{color:#7a4a14}
.light .helm .hm-lab{color:#5b2f91}.light .helm .hm-lab.or{color:#b04e08}
.light .helm .hm-pill{background:#ddd3c4;color:#3d2a12}.light .helm .hm-pill.on{background:#ff9c3a;color:#000}
.light .helm .hm-out{background:#e6dcf2;color:#4b2a75}.light .helm .hm-out.on{background:#ff9c3a;color:#000}
.light .helm .hm-vseg i{opacity:.3}.light .helm .hm-key.on{box-shadow:inset 0 0 0 3px #1f1a14}
.light .cp.helm,.light .mn.helm{background:#f3eee6;color:#1f1a14}
.light .cp.helm .cp-title{color:#1f1a14}.light .cp.helm .cp-artist{color:#5b2f91}.light .cp.helm .cp-status{color:#b04e08}
.light .cp.helm .osel{background:#fff;color:#3d2a12}
.light .tmenu.helm .tlist{background:#f3eee6}.light .tmenu.helm .tlist button{color:#3d2a12}
.light .dlg-in{background:#f3f4f6;color:#14171a}
/* connecting / buffering / failed: shown where the spectrum is */
.phb{position:absolute;z-index:2;box-sizing:border-box;display:flex;align-items:center;gap:12px;padding:10px 16px;border-radius:8px;font:600 13px var(--hf);letter-spacing:.04em;overflow:hidden}
.cp .phb{position:relative;margin:4px 0 6px;min-height:52px}
.phb.wait{background:rgba(0,0,0,.8);color:#e8edf2;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--acc) 45%,transparent)}
.phb.wait.stalled{box-shadow:inset 0 0 0 1px rgba(255,180,80,.6)}
.phb .phm{flex:1;min-width:0;line-height:1.35}
.phd{display:flex;gap:4px;flex:none}.phd i{width:7px;height:7px;border-radius:50%;background:var(--acc);animation:phd 1.2s ease-in-out infinite}
.phd i:nth-child(2){animation-delay:.2s}.phd i:nth-child(3){animation-delay:.4s}
@keyframes phd{0%,80%,100%{opacity:.2;transform:scale(.8)}40%{opacity:1;transform:scale(1)}}
.phbar{position:absolute;left:0;right:0;bottom:0;height:2px;overflow:hidden}.phbar i{position:absolute;top:0;width:30%;height:2px;background:var(--acc);animation:phbar 1.4s ease-in-out infinite}
@keyframes phbar{0%{left:-30%}100%{left:100%}}
.phb.fail{flex-wrap:wrap;background:rgba(60,12,10,.92);color:#ffd3cc;box-shadow:inset 0 0 0 1px rgba(255,90,78,.6)}
.phbt{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.phbt button{min-height:32px;padding:0 12px;border-radius:8px;background:rgba(255,255,255,.1);color:inherit;font:600 12px var(--hf);letter-spacing:.04em;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
.phbt button:hover{background:rgba(255,255,255,.2)}.phbt .phx{width:32px;padding:0}
@media (pointer:coarse){.phbt button{min-height:44px}.phbt .phx{width:44px}}
.phs.connecting,.phs.buffering{color:var(--acc)}.phs.stalled{color:#ffb450}.phs.failed{color:#ff6b6b}
.console .phb{font-family:${mono};letter-spacing:.08em;text-transform:uppercase}.console .phb.wait{background:#050403;color:#ffcf8a}
.helm .phb,.cp.helm .phb{font-family:Antonio,'Arial Narrow',sans-serif;font-size:17px;letter-spacing:.08em;text-transform:uppercase;border-radius:18px}
.helm .phb.wait{background:#000;color:#ff9c3a;box-shadow:inset 0 0 0 2px #ff9c3a}.helm .phd i{background:#ff9c3a}.helm .phbar i{background:#ff9c3a}
.helm .phb.fail{background:#000;color:#ff5a4a;box-shadow:inset 0 0 0 2px #ff5a4a}.helm .phbt button{border-radius:14px;background:#cc99ff;color:#000;box-shadow:none;font:500 15px Antonio,'Arial Narrow',sans-serif}
.light .phb.wait{background:rgba(255,255,255,.85);color:#14171a}.light .helm .phb.wait{background:#f3eee6;color:#b04e08}
.light .phb.fail{background:#fff1ef;color:#8a1c12}.light .phbt button{background:rgba(0,0,0,.06);box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
@media (prefers-reduced-motion: reduce){.phd i,.phbar i{animation:none;opacity:.8}}
/* Speakers panel */
.spk{align-items:center;padding:16px}
.spk-in{width:min(420px,100%);max-height:90%;overflow:auto;background:#15171a;color:#e8edf2;border-radius:16px;padding:8px 16px 16px;box-shadow:0 20px 60px rgba(0,0,0,.6);font-family:var(--hf)}
.spk-in.helm{background:#000;color:#ffcc99;border-left:10px solid #9966cc;font-family:Antonio,'Arial Narrow',sans-serif}
.light .spk-in{background:#fff;color:#14171a}.light .spk-in.helm{background:#f3eee6;color:#1f1a14}
.spk-h{display:flex;align-items:center;justify-content:space-between;font-size:15px;letter-spacing:.06em}
.spk-s{margin:14px 0 6px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.7}
.spk-r{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;font-size:14px}
.spk-r input{width:20px;height:20px;accent-color:var(--acc)}
.spk-r small{margin-left:auto;opacity:.6;font-size:11px}
.spk-m{display:flex;flex-wrap:wrap;gap:8px}
.spk-b{min-height:44px;padding:0 14px;border-radius:10px;background:rgba(128,128,128,.15);color:inherit;font:600 13px var(--hf)}
.spk-b:hover{background:var(--acc);color:var(--acc-ink,#000)}
.spk-err{margin-top:12px;padding:8px 10px;border-radius:8px;background:rgba(255,90,78,.15);color:#ff8a80;font-size:12px}
.tb.spkb{font-size:16px}.tb.pill.spkb{font-size:9px}
.spkb{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 8px}
.hm-lab.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.light .cp.con .tb:not(.big),.light .mn.con .tb:not(.big){background:rgba(0,0,0,.06);color:#2b2e33;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
.light .cp.con .cp-spc{background:#050506}
.light .cp.helm .cp-spc{background:#e9e2d6}
.light .cp.helm .chip{color:#5b2f91;border-color:#b9a3d6}
.light .helm .hm-trk{background:#ddd3c4!important}
.light .cp.str .cp-spc{background:rgba(0,0,0,.06)}
.light .cp.str .osel.s,.light .ph-bar .osel.s{background:#fff;color:#14171a;border-color:rgba(0,0,0,.15)}

/* ── Reel Deck ── */
.reel .panel{background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px),linear-gradient(180deg,#26282b,#161719);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 -1px 0 rgba(0,0,0,.6),0 14px 30px rgba(0,0,0,.55),0 0 0 1px #000}
.r-screw{border-radius:50%;background:radial-gradient(circle at 40% 35%,#d9dce0,#6f747b);box-shadow:0 1px 1px rgba(0,0,0,.7)}
.r-screw::after{content:'';position:absolute;left:1px;right:1px;top:4px;height:2px;background:#3a3d42;transform:rotate(35deg)}
.rdeck{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.r-tape{box-sizing:border-box;padding:8px 16px 6px;background:linear-gradient(180deg,rgba(255,255,255,.18),transparent 40%),repeating-linear-gradient(90deg,rgba(120,100,60,.05) 0 2px,transparent 2px 5px),#efe6c8;transform:rotate(-1deg);box-shadow:0 2px 6px rgba(0,0,0,.45);clip-path:polygon(0 4%,2% 0,98% 3%,100% 0,99% 100%,97% 96%,3% 100%,1% 95%)}
.r-title{font:400 26px 'Permanent Marker','Comic Sans MS',cursive;color:#1d3a8a;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-artist{font:400 15px 'Permanent Marker','Comic Sans MS',cursive;color:#2c4a9a;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-stat{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:700 10px 'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.2em;color:#8d9299}
.r-ctr{display:flex;gap:3px;padding:4px;box-sizing:border-box;border-radius:4px;background:#0b0b0c;box-shadow:inset 0 2px 4px #000,0 1px 0 rgba(255,255,255,.1)}
.r-ctr i{flex:1;display:flex;align-items:center;justify-content:center;font:400 22px ${mono};font-style:normal;color:#f1efe8;border-radius:2px;background:linear-gradient(180deg,#000 0%,#2a2b2e 22%,#3a3b3f 50%,#2a2b2e 78%,#000 100%)}
.r-time{font:400 30px ${mono};color:#d9b45a;letter-spacing:.04em;white-space:nowrap}
.r-rem{font:400 12px ${mono};color:#8d9299;letter-spacing:.08em;white-space:nowrap;overflow:hidden}
.r-fmt{text-align:right;font:400 12px ${mono};letter-spacing:.1em;color:#d9b45a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ck.rk{flex-direction:column;gap:3px;font:700 9px 'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.12em;border-radius:4px 4px 8px 8px}
.ck.rk span:first-child{font-size:14px;letter-spacing:0}
.reel .ck.on,.reel .ck:active{color:#3a2600;background:linear-gradient(180deg,#f6e3a6 0%,#d9b45a 55%,#a9852f 100%)}
.reel .c-brand{font-family:'Archivo Narrow','Arial Narrow',sans-serif}
.tmenu.reel .tbtn{border-radius:4px;background:#0b0b0c;color:#d9b45a;font:700 11px 'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.2em;box-shadow:inset 0 1px 3px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.08)}
.reel .phb{font-family:'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.08em}.reel .phb.wait{background:#0b0b0c;color:#d9b45a}
.cp.reel{background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px),linear-gradient(180deg,#26282b,#161719);color:#e9e4d6}
.cp-reels{position:relative;flex:none;width:168px;height:104px;align-self:center}
.cp.reel .cp-title{align-self:flex-start;max-width:100%;box-sizing:border-box;padding:2px 10px;background:#efe6c8;color:#1d3a8a;font:400 20px 'Permanent Marker','Comic Sans MS',cursive;transform:rotate(-1deg);box-shadow:0 1px 4px rgba(0,0,0,.4)}
.cp.reel .cp-status,.cp.reel .cp-fmt{font-family:'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.14em}
.cp.reel .cp-fmt{color:#d9b45a}
.cp.reel .tb:not(.big){background:linear-gradient(180deg,#f6f7f8,#c6cad0 50%,#a3a8af);color:#2b2e33;box-shadow:inset 0 1px 0 #fff,0 2px 0 #4a4e55;border-radius:6px}
.cp.reel .tb.big{border-radius:8px;background:linear-gradient(180deg,#f6e3a6,#d9b45a 55%,#a9852f);color:#3a2600}
.cp.reel .tb.act{color:#7a5200;box-shadow:inset 0 0 0 2px #d9b45a}
.mn.reel{background:linear-gradient(180deg,#26282b,#161719);color:#e9e4d6}
.mn-reels{position:relative;flex:none;width:66px;height:44px}
.mn.reel .tb.big{background:linear-gradient(180deg,#f6e3a6,#d9b45a 55%,#a9852f);color:#3a2600;border-radius:8px}
.light .reel .panel,.light .cp.reel,.light .mn.reel{background:repeating-linear-gradient(90deg,rgba(255,255,255,.18) 0 1px,rgba(0,0,0,.03) 1px 3px),linear-gradient(180deg,#eceef1 0%,#d5d9de 60%,#c5cad0 100%);color:#2b2e33}
.light .reel .c-brand{color:#2b2e33}
.light .reel .c-lab,.light .reel .tg .tl,.light .reel .r-stat,.light .reel .r-rem{color:#3a3e44;text-shadow:none}
.light .reel .r-time,.light .reel .r-fmt,.light .cp.reel .cp-fmt,.light .reel .cvv{color:#7a5a12!important}
.light .reel .tg .sw{background:#b9bec5}
.light .reel .phb.wait{background:rgba(255,255,255,.85);color:#14171a}
.light .tmenu.reel .tbtn{background:#f4f5f7;color:#5b430a;box-shadow:inset 0 0 0 1px #a9aeb5}

/* ── mechanical keys (VU Console, Reel Deck): deeper travel, latching, a spring on release ── */
.ck.mech{box-shadow:inset 0 1px 0 #fff,0 5px 0 #6f747b,0 6px 0 #2c2e32,0 10px 14px rgba(0,0,0,.55);transition:transform .26s cubic-bezier(.25,1.9,.45,1),box-shadow .26s ease-out,background .15s}
.ck.mech:active{transform:translateY(5px);transition-duration:.06s;box-shadow:inset 0 2px 4px rgba(0,0,0,.3),0 1px 0 #6f747b,0 2px 3px rgba(0,0,0,.5)}
.ck.mech.on{transform:translateY(4px);transition-duration:.08s;box-shadow:inset 0 2px 4px rgba(0,0,0,.35),inset 0 0 16px color-mix(in srgb,var(--acc) 40%,transparent),0 1px 0 #6f747b,0 2px 3px rgba(0,0,0,.5)}
.reel .ck.mech{box-shadow:inset 0 1px 0 #fff,0 6px 0 #7b8087,0 7px 0 #34373c,0 11px 14px rgba(0,0,0,.6)}
.reel .ck.mech.on{transform:translateY(5px);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 4px rgba(0,0,0,.25),0 1px 0 #7b8087,0 2px 0 #34373c,0 3px 5px rgba(0,0,0,.5)}
.reel .ck.mech:active{transform:translateY(6px)}
/* ── track change ── */
.tx-up{animation:txUp .45s ease-out .15s both}
@keyframes txUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.tx-gone{animation:txGone .25s ease-in both;pointer-events:none}
@keyframes txGone{to{opacity:0;transform:translateY(-10px)}}
.tx-zoom{animation:txZoom .6s ease-out both}
@keyframes txZoom{from{transform:scale(1.04)}to{transform:none}}
.tx-fade{animation:txFade .6s ease-in-out both;pointer-events:none}
@keyframes txFade{from{opacity:1}to{opacity:0;transform:scale(.98)}}
.tx-wo{animation:txWo .4s linear both;pointer-events:none}
@keyframes txWo{from{clip-path:inset(0 0 0 0)}to{clip-path:inset(0 0 0 100%)}}
.tx-wi{animation:txWi .4s linear .45s both}
@keyframes txWi{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.tx-scan{background:linear-gradient(90deg,transparent,rgba(255,226,176,.95),transparent);box-shadow:0 0 18px 6px color-mix(in srgb,var(--acc) 55%,transparent);animation:txScan .85s linear both;pointer-events:none}
@keyframes txScan{0%{left:0;opacity:1}47%{left:calc(100% - 6px);opacity:1}48%{left:0}100%{left:calc(100% - 6px);opacity:0}}
.tx-hold{background:#000;animation:txHold .45s steps(1,end) both;pointer-events:none}
@keyframes txHold{to{visibility:hidden}}
.tx-sw{border-radius:0 40px 40px 0;pointer-events:none;animation:txSw .95s cubic-bezier(.65,0,.35,1) both}
.tx-sw.a{background:#cc99ff}.tx-sw.b{background:#ff9c3a;animation-duration:.8s;animation-delay:.08s}
@keyframes txSw{0%{clip-path:inset(0 100% 0 0)}45%{clip-path:inset(0 0 0 0)}55%{clip-path:inset(0 0 0 0)}100%{clip-path:inset(0 0 0 100%)}}
.tx-peel{transform-origin:100% 0;animation:txPeel .55s ease-in both;pointer-events:none}
@keyframes txPeel{0%{transform:rotate(-1deg)}30%{transform:translate(-4px,2px) rotate(-3deg) skewX(-4deg)}100%{opacity:0;transform:translate(70px,-70px) rotate(16deg) skewX(-10deg)}}
.tx-stick{animation:txStick .4s cubic-bezier(.2,1.4,.4,1) .35s both}
@keyframes txStick{from{opacity:0;transform:translate(-36px,-26px) rotate(-8deg) scale(1.03)}to{opacity:1;transform:rotate(-1deg)}}
.light .tx-hold{background:#f3eee6}
@media (prefers-reduced-motion: reduce){.ck.mech{transition:none}[class*="tx-"]{animation:none!important}.tx-gone,.tx-fade,.tx-wo,.tx-scan,.tx-hold,.tx-sw,.tx-peel{display:none}}
`;
