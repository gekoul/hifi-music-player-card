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

/* ── Winamp 2.x ── */
.st.winamp{background:#111;border:0;box-sizing:border-box;font-family:${mono};color:#d4d8e8;box-shadow:none;padding:0}
.wa-window{background:linear-gradient(135deg,#3b3b50 0%,#1d1d2c 46%,#29293c 100%);border:3px solid;border-color:#777891 #090a10 #090a10 #777891;box-sizing:border-box;box-shadow:5px 6px 0 #050509,0 12px 24px rgba(0,0,0,.65)}
.wa-titlebar{position:absolute;left:5px;right:5px;top:5px;height:27px;display:flex;align-items:center;gap:6px;padding:0 6px;box-sizing:border-box;background:repeating-linear-gradient(0deg,#172e61 0 2px,#315da6 2px 4px);border:1px solid #7595d1;text-shadow:1px 1px #000}
.wa-bolt{color:#ffd23f;font-size:16px;text-shadow:0 0 4px #f80}.wa-brand{font:700 13px ${mono};letter-spacing:.26em;color:#fff;text-shadow:1px 1px #000}
.wa-lines{flex:1;display:flex;flex-direction:column;gap:2px}.wa-lines i{height:1px;background:#9bb8e8;border-bottom:1px solid #091326}.wa-winbtn{display:grid;place-items:center;width:16px;height:16px;background:#c0c0c8;color:#101018;border:1px solid;border-color:#fff #3b3b48 #3b3b48 #fff;font:700 11px Arial}
.wa-lcd{background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;box-sizing:border-box}
.wa-state{position:absolute;left:16px;top:14px;font:700 20px ${mono};color:#00e200;text-shadow:0 0 6px rgba(0,226,0,.5)}
.wa-timer{position:absolute;left:40px;top:10px;font:700 58px ${mono};color:#00e200;letter-spacing:.03em;line-height:1;text-shadow:0 0 8px rgba(0,226,0,.4)}
.wa-rem{position:absolute;left:48px;top:76px;font:500 12px ${mono};color:#090}
.wa-marquee-box{background:#040804;border:1px solid #182b18;overflow:hidden;display:flex;align-items:center;padding:0 8px;box-sizing:border-box}
.wa-track{font:700 19px ${mono};color:#00e200;letter-spacing:.08em;white-space:nowrap;text-shadow:0 0 4px rgba(0,226,0,.35)}
.wa-badges{display:flex;align-items:center;gap:8px;font:700 12px ${mono}}.wa-badge{background:#050a05;border:1px solid #1a331a;padding:2px 8px;color:#00e200}.wa-badge small{color:#8a8;font-size:10px}
.wa-sub{color:#8fa0c0;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}.wa-stereo{font-size:11px;letter-spacing:.12em;color:#2b3b2b}.wa-stereo b.on{color:#00e200;text-shadow:0 0 4px rgba(0,226,0,.4)}
.wa-label{font:700 10px ${mono};letter-spacing:.14em;color:#b8c0d8}.wa-volbar{background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;cursor:pointer;touch-action:none;box-sizing:border-box}.wa-volbar i{position:absolute;top:3px;height:16px;opacity:.18}
.wa-seek-groove{background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;box-sizing:border-box;overflow:hidden}
.wa-key,.wa-btn-sm,.wa-tog{display:flex;align-items:center;justify-content:center;color:#d4d8e8;background:linear-gradient(180deg,#3c3c54,#262638);border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888;box-sizing:border-box}
.wa-transport{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}.wa-key{font-size:23px;min-width:0}.wa-key:active,.wa-key.on,.wa-btn-sm:active,.wa-tog.on{border-color:#0b0c12 #686888 #686888 #0b0c12;background:#1b1b29;color:#00e200;transform:translate(1px,1px)}
.wa-btn-sm,.wa-tog{font:700 10px ${mono};letter-spacing:.1em}.wa-tog{padding:6px 12px}.wa-footer{font:700 10px ${mono};letter-spacing:.12em;color:#78809c}
.wa-eq-screen{background:#07070b;border:2px solid;border-color:#090a10 #626278 #626278 #090a10;overflow:hidden}.wa-eq-screen::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(90deg,transparent 0 53px,rgba(0,226,0,.10) 54px,transparent 55px),repeating-linear-gradient(0deg,transparent 0 19px,rgba(0,226,0,.08) 20px,transparent 21px)}.wa-eq-screen canvas{position:absolute;inset:5px 5px 18px;width:calc(100% - 10px);height:calc(100% - 23px)}.wa-eq-pre{position:absolute;left:8px;top:7px;z-index:2;color:#0e0;font:700 9px ${mono};text-shadow:1px 1px #000}.wa-eq-freq{position:absolute;left:8px;right:8px;bottom:2px;z-index:2;display:flex;justify-content:space-between;color:#6b8d6b;font:700 8px ${mono}}.wa-output,.wa-switches{display:flex;gap:8px}.wa-switches>*{flex:1}.wa-version{text-align:right;color:#9aa0bd}
.wa-main-logo{display:flex;align-items:center;justify-content:center;color:#8f97b6;font:700 12px ${mono};letter-spacing:.25em;text-shadow:1px 1px #000}
.tmenu.winamp .tbtn{border-radius:0;height:22px;padding:0 10px;background:#262638;color:#fff;border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888;font:700 10px ${mono}}
.tmenu.winamp .tlist{border-radius:0;background:#232333;border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888}.tmenu.winamp .tlist button{border-radius:0;font-family:${mono};color:#d4d8e8}.tmenu.winamp .tlist button.on{color:#00e200}
.winamp .phb{border-radius:0;font-family:${mono};border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12}.winamp .phb.wait{background:#000;color:#00e200}
.cp.wa{background:#232333;border:3px solid;border-color:#5b5b73 #0b0c12 #0b0c12 #5b5b73;border-radius:0;color:#d4d8e8;font-family:${mono}}
.cp-walcd{background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;padding:8px 12px}.cp-walcd .cp-title{font:700 16px ${mono};color:#00e200}.cp-walcd .cp-artist,.cp-walcd .cp-status{font:500 11px ${mono};color:#00b800}
.cp.wa .tb,.mn.wa .tb{border-radius:0;background:linear-gradient(180deg,#3c3c54,#262638);border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888;box-shadow:none;color:#d4d8e8}.cp.wa .tb.big,.cp.wa .tb.act,.mn.wa .tb.big{color:#00e200}
.cp.wa .cp-spc{border-radius:0;background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12}.mn.wa{background:#232333;border:2px solid;border-color:#5b5b73 #0b0c12 #0b0c12 #5b5b73;border-radius:0;color:#00e200;font-family:${mono}}
.mn-wacap{flex:none;width:28px;height:28px;display:flex;align-items:center;justify-content:center;background:#102246;color:#ffd23f;border:1px solid #4d76c4}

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

/* User-tuned Winamp overrides (corrected source version) */
/* ── Winamp 2.x (Διορθωμένο) ── */
.st.winamp{background:#111;border:0;box-sizing:border-box;font-family:${mono};color:#d4d8e8;box-shadow:none;padding:0}

/* Κύριο παράθυρο: πιο σκούρο, πιο «σφιχτό» gradient */
.wa-window{
  background:linear-gradient(135deg,#2d2d3f 0%,#14141e 50%,#1c1c28 100%);
  border:3px solid;
  border-color:#777891 #090a10 #090a10 #777891;
  box-sizing:border-box;
  box-shadow:5px 6px 0 #050509,0 12px 24px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.06);
}

/* Title bar: οριζόντιες μπλε ρίγες */
.wa-titlebar{
  position:absolute;left:5px;right:5px;top:5px;height:27px;
  display:flex;align-items:center;gap:6px;padding:0 6px;box-sizing:border-box;
  background:repeating-linear-gradient(0deg,#172e61 0 2px,#315da6 2px 4px);
  border:1px solid #7595d1;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -1px 0 rgba(0,0,0,.45);
  text-shadow:1px 1px #000;
}
.wa-bolt{color:#ffd23f;font-size:16px;text-shadow:0 0 4px #f80}
.wa-brand{font:700 13px ${mono};letter-spacing:.26em;color:#fff;text-shadow:1px 1px #000}
.wa-lines{flex:1;display:flex;flex-direction:column;gap:2px}
.wa-lines i{height:1px;background:#9bb8e8;border-bottom:1px solid #091326}

/* Κουμπιά παραθύρου (minimize/close) */
.wa-winbtn{
  display:grid;place-items:center;width:16px;height:16px;
  background:#c0c0c8;color:#101018;border:1px solid;
  border-color:#fff #3b3b48 #3b3b48 #fff;
  font:700 11px Arial;box-shadow:inset 0 1px 0 rgba(255,255,255,.5);

}
.wa-winbtn:active{border-color:#3b3b48 #fff #fff #3b3b48;background:#a8a8b0;transform:translate(1px,1px)}

/* ── LCD ── */
.wa-lcd{
  background:#000;
  border:2px solid;
  border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;
  box-sizing:border-box;
  position:relative;
  overflow:hidden;
}
/* Scanlines: ΠΙΟ ΕΝΤΟΝΑ (.5 αντί .35) */
.wa-lcd::after{
  content:'';position:absolute;inset:0;pointer-events:none;z-index:3;
  background:repeating-linear-gradient(0deg,rgba(0,0,0,.5) 0 1px,transparent 1px 3px);
  border-radius:inherit;
}
.wa-state{
  position:absolute;left:14px;top:12px;
  font:700 18px ${mono};color:#00ff00;
  text-shadow:0 0 6px rgba(0,255,0,.55);z-index:4;
}
/* Timer: ΜΙΚΡΟΤΕΡΟ (44px) για να μην «πνίγει» το LCD */
.wa-timer{
  position:absolute;left:36px;top:14px;
  font:700 44px ${mono};color:#00ff00;
  letter-spacing:0;line-height:1;
  text-shadow:0 0 6px rgba(0,255,0,.6),0 0 14px rgba(0,255,0,.25);
  font-variant-numeric:tabular-nums;z-index:4;
}
.wa-rem{position:absolute;left:48px;top:66px;font:500 12px ${mono};color:#090;z-index:4}

/* Marquee (τίτλος τραγουδιού) */
.wa-marquee-box{
  background:#040804;border:1px solid #182b18;overflow:hidden;
  display:flex;align-items:center;padding:0 8px;box-sizing:border-box;position:relative;
}
.wa-track{
  font:700 19px ${mono};color:#00e200;letter-spacing:.08em;
  white-space:nowrap;text-shadow:0 0 4px rgba(0,226,0,.35);
  font-variant-numeric:tabular-nums;
}
.wa-badges{display:flex;align-items:center;gap:8px;font:700 12px ${mono}}
.wa-badge{background:#050a05;border:1px solid #1a331a;padding:2px 8px;color:#00e200;font-variant-numeric:tabular-nums}
.wa-badge small{color:#8a8;font-size:10px}
.wa-sub{color:#8fa0c0;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}
.wa-stereo{font-size:11px;letter-spacing:.12em;color:#2b3b2b}
.wa-stereo b.on{color:#00e200;text-shadow:0 0 4px rgba(0,226,0,.4)}

/* Volume / Seek bars */
.wa-label{font:700 10px ${mono};letter-spacing:.14em;color:#b8c0d8}
.wa-volbar{
  background:#000;border:2px solid;
  border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;
  cursor:pointer;touch-action:none;box-sizing:border-box;position:relative;
}
.wa-volbar i{position:absolute;top:3px;height:16px;opacity:.85;background:#00e200}
.wa-seek-groove{
  background:#000;border:2px solid;
  border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;
  box-sizing:border-box;overflow:hidden;position:relative;
}

/* ── Transport keys (play/pause/stop/prev/next) ── */
.wa-key,.wa-btn-sm,.wa-tog{
  display:flex;align-items:center;justify-content:center;
  color:#d4d8e8;background:linear-gradient(180deg,#3c3c54,#262638);
  border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888;
  box-sizing:border-box;position:relative;transition:transform .04s;cursor:pointer;
}
.wa-transport{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}
.wa-key{font-size:23px;min-width:0;line-height:1}
.wa-key:active,.wa-key.on,.wa-btn-sm:active,.wa-tog.on{
  border-color:#0b0c12 #686888 #686888 #0b0c12;
  background:#1b1b29;color:#00e200;
  transform:translate(1px,1px);
  box-shadow:inset 1px 1px 3px rgba(0,0,0,.8);
}
.wa-btn-sm,.wa-tog{font:700 10px ${mono};letter-spacing:.1em}
.wa-tog{padding:6px 12px}

/* Shuffle/Repeat: ενεργό = πράσινο + dot indicator */
.wa-tog.on{color:#00e200;text-shadow:0 0 4px rgba(0,226,0,.6)}
.wa-tog.on::after{
  content:'';position:absolute;bottom:3px;left:50%;transform:translateX(-50%);
  width:4px;height:4px;border-radius:50%;background:#00e200;box-shadow:0 0 4px #00e200;
}

.wa-footer{font:700 10px ${mono};letter-spacing:.12em;color:#78809c}

/* ── EQ screen ── */
.wa-eq-screen{
  background:#04060a; /* πιο σκούρο */
  border:2px solid;border-color:#090a10 #626278 #626278 #090a10;
  overflow:hidden;position:relative;
}
/* Πυκνό grid 20x15 + scanlines */
.wa-eq-screen::after{
  content:'';position:absolute;inset:0;pointer-events:none;z-index:1;
  background:
    repeating-linear-gradient(90deg,transparent 0 19px,rgba(0,226,0,.10) 19px 20px),
    repeating-linear-gradient(0deg,transparent 0 14px,rgba(0,226,0,.08) 14px 15px),
    repeating-linear-gradient(0deg,rgba(0,0,0,.25) 0 1px,transparent 1px 3px);
}
.wa-eq-screen canvas{position:absolute;inset:5px 5px 18px;width:calc(100% - 10px);height:calc(100% - 23px);z-index:2}
.wa-timer.radio{left:34px;top:17px;width:185px;overflow:hidden;white-space:nowrap;font-size:25px;letter-spacing:-1px;line-height:1.15;background:#000;z-index:5}
.wa-rem.radio{left:42px;top:56px;width:175px;overflow:hidden;white-space:nowrap;background:#000;z-index:5}
.wa-badges{gap:11px!important;font-size:14px!important;overflow:visible!important}
.wa-badge{padding:3px 9px!important;min-width:72px;box-sizing:border-box;text-align:center}
.wa-badge small{font-size:10px!important}.wa-stereo{font-size:12px!important;white-space:nowrap}
.wa-sub{max-width:145px!important;color:#c3cae2!important;font-size:12px!important;font-weight:700;text-shadow:1px 1px #000}
.ca-output .spkb{position:relative;top:-26px;left:24px;min-width:76px;font-size:13px;font-weight:700;white-space:nowrap}
.st.aura{font-family:Inter,system-ui,sans-serif;color:#e8f4ff;background:#070b12;overflow:hidden}
.tmenu.aura .tbtn{color:#00d4ff;background:#0a0f19e8;border:1px solid #00d4ff4d}.tmenu.aura .tlist{background:#0a0f19f2;border:1px solid #00d4ff33}.tmenu.aura .tlist button.on{color:#00d4ff}.lt.aura .au-glass{background:#ffffffe6;color:#0a1520}
.au-top{z-index:50!important}.au-top .tmenu{position:relative;z-index:60}.au-top .tlist{z-index:100;pointer-events:auto}.au-main,.au-bottom{z-index:2}
.vi-controls .tb.act{color:#ffd88a;box-shadow:inset 0 0 0 2px #ffd88a,0 3px 6px #000b}.au-btn.on{color:#fff;background:linear-gradient(135deg,#ec4899,#7c3aed);border-color:#ec4899;box-shadow:0 0 22px #ec489980}
/* ── Aurora modern glass ── */
.st.aurora{font-family:Inter,system-ui,sans-serif;color:#e8f4ff;background:#070b12;overflow:hidden}.au-stage{padding:2px;border-radius:20px;background:linear-gradient(135deg,#00d4ff,#7c3aed 25%,#ec4899 50%,#f59e0b 75%,#00d4ff);background-size:300% 300%;animation:au-border 8s ease infinite;box-shadow:0 8px 32px #00d4ff26,0 0 0 1px #ffffff0d}.au-glass{position:absolute;inset:2px;padding:24px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;border-radius:18px;overflow:hidden;background:#0a0f19d9;backdrop-filter:blur(24px) saturate(180%)}.au-glass::before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 20% 0%,#00d4ff26,transparent 50%),radial-gradient(circle at 80% 100%,#ec489926,transparent 50%)}@keyframes au-border{50%{background-position:100% 50%}}
.au-blob{position:absolute;border-radius:50%;filter:blur(60px);opacity:.4;pointer-events:none}.au-blob.b1{width:300px;height:300px;background:#00d4ff;top:-100px;left:-100px;animation:au-float1 12s ease-in-out infinite}.au-blob.b2{width:250px;height:250px;background:#ec4899;right:-80px;bottom:-80px;animation:au-float2 15s ease-in-out infinite}.au-blob.b3{width:200px;height:200px;background:#7c3aed;left:40%;top:40%;animation:au-float3 18s ease-in-out infinite}@keyframes au-float1{50%{transform:translate(60px,40px)}}@keyframes au-float2{50%{transform:translate(-40px,-60px)}}@keyframes au-float3{50%{transform:translate(30px,-30px)}}
.au-top,.au-bottom,.au-actions,.au-controls,.au-chips{display:flex;align-items:center}.au-top,.au-bottom{position:relative;z-index:2;justify-content:space-between}.au-chips,.au-actions,.au-controls{gap:10px}.au-status{font:600 10px Inter,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#00d4ff;text-shadow:0 0 8px #00d4ff99}.au-chip{padding:4px 10px;border-radius:20px;background:#00d4ff1a;border:1px solid #00d4ff4d;font:600 10px Inter,sans-serif;letter-spacing:.08em;color:#00d4ff;white-space:nowrap}.au-main{position:relative;z-index:2;display:flex;gap:28px;align-items:center;flex:1;min-height:0}.au-art{flex:none;width:220px;height:220px;border-radius:16px;background-size:cover;background-position:center;background-color:#1a1f2e;box-shadow:0 20px 60px #00d4ff4d,0 0 0 1px #ffffff1a}.au-info{display:flex;flex:1;min-width:0;flex-direction:column;gap:6px}.au-title{font:700 32px Inter,sans-serif;letter-spacing:-.02em;background:linear-gradient(135deg,#fff,#00d4ff 50%,#ec4899);background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.au-artist{font:500 18px Inter,sans-serif;color:#a5b4c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.au-label{font:700 9px Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#5a6a7d}.au-bars{height:56px;margin-top:8px;border-radius:8px;background:#0004;overflow:hidden}.au-bars canvas{width:100%;height:100%}.au-progress{height:6px;margin-top:8px;border-radius:3px;background:#ffffff14;overflow:hidden;cursor:pointer}.au-fill{display:block;width:0;height:100%;border-radius:3px;background:linear-gradient(90deg,#00d4ff,#7c3aed,#ec4899);box-shadow:0 0 12px #00d4ffcc}.au-times{display:flex;justify-content:space-between;margin-top:6px;color:#718096;font:11px ${mono}}
.au-btn{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:14px;color:#e8f4ff;background:#ffffff0f;border:1px solid #ffffff1a;backdrop-filter:blur(10px)}.au-btn.big{width:60px;height:60px;border-radius:50%;background:linear-gradient(135deg,#00d4ff,#7c3aed);border:0;box-shadow:0 8px 24px #00d4ff80}.au-btn:active{transform:scale(.96)}.au-vol{position:relative;width:120px;height:18px;background:#ffffff14;border-radius:9px;cursor:pointer}.au-vol i{position:absolute;top:3px;width:4px;height:12px;border-radius:2px;background:#00d4ff22}.au-vol i.on{background:linear-gradient(#00d4ff,#ec4899);box-shadow:0 0 8px #00d4ff99}
.cp.au,.mn.au{background:#0a0f19e8;color:#e8f4ff;border:1px solid #ffffff14;backdrop-filter:blur(24px) saturate(180%);box-shadow:0 12px 40px #0008}.cp.au{border-radius:20px}.cp.au .cp-title{font:700 24px Inter,sans-serif;background:linear-gradient(135deg,#fff,#00d4ff,#ec4899);background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent}.cp.au .cp-artist{color:#a5b4c8}.cp.au .tb,.mn.au .tb{background:#ffffff0f;border:1px solid #ffffff1a;color:#e8f4ff;border-radius:12px}.cp.au .tb.big,.mn.au .tb.big{background:linear-gradient(135deg,#00d4ff,#7c3aed);border:0;color:#fff}.cp-au-art{flex:none;width:100px;height:100px;border-radius:14px;background-size:cover;background-position:center;background-color:#1a1f2e;box-shadow:0 12px 32px #00d4ff4d}.mn-au-art{flex:none;width:44px;height:44px;border-radius:10px;background-size:cover;background-position:center;background-color:#1a1f2e;box-shadow:0 4px 12px #00d4ff4d}.tmenu.aurora .tbtn{color:#00d4ff;background:#0a0f19e8;border:1px solid #00d4ff4d}.tmenu.aurora .tlist{background:#0a0f19f2;border:1px solid #00d4ff33}.tmenu.aurora .tlist button.on{color:#00d4ff}.lt.aurora .au-glass,.lt .cp.au,.lt .mn.au{background:#ffffffe6;color:#0a1520}
@media (prefers-reduced-motion:reduce){.au-stage,.au-blob,.au-blob.b1,.au-blob.b2,.au-blob.b3{animation:none}}
.wa-eq-pre{position:absolute;left:8px;top:7px;z-index:3;color:#0e0;font:700 9px ${mono};text-shadow:1px 1px #000}
.wa-eq-freq{position:absolute;left:8px;right:8px;bottom:2px;z-index:3;display:flex;justify-content:space-between;color:#6b8d6b;font:700 8px ${mono}}

/* VIS selector (dropdown για spectrum/oscilloscope) */
.wa-vis-select{
  font:700 9px ${mono};background:#000;color:#00e200;
  border:1px solid #1a331a;padding:2px 6px;cursor:pointer;
  letter-spacing:.08em;appearance:none;text-align:center;
}
.wa-vis-select:hover{border-color:#2a5a2a;color:#5f5}

.wa-output,.wa-switches{display:flex;gap:8px}
.wa-switches>*{flex:1}
.wa-version{text-align:right;color:#9aa0bd;font-size:10px;letter-spacing:.1em}
.wa-main-logo{
  display:flex;align-items:center;justify-content:center;
  color:#8f97b6;font:700 12px ${mono};letter-spacing:.25em;text-shadow:1px 1px #000;
}

/* ── Theme menu (compact) ── */
.tmenu.winamp .tbtn{
  border-radius:0;height:22px;padding:0 10px;
  background:#262638;color:#fff;border:2px solid;
  border-color:#686888 #0b0c12 #0b0c12 #686888;font:700 10px ${mono};
}
.tmenu.winamp .tlist{
  border-radius:0;background:#232333;border:2px solid;
  border-color:#686888 #0b0c12 #0b0c12 #686888;
}
.tmenu.winamp .tlist button{border-radius:0;font-family:${mono};color:#d4d8e8}
.tmenu.winamp .tlist button.on{color:#00e200;text-shadow:0 0 4px rgba(0,226,0,.5)}

/* Placeholder / connecting / buffering states */
.winamp .phb{
  border-radius:0;font-family:${mono};border:2px solid;
  border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;
}
.winamp .phb.wait{background:#000;color:#00e200;text-shadow:0 0 4px rgba(0,226,0,.5)}
.winamp .phd i{background:#00e200}
.winamp .phbar i{background:#00e200}

/* ── Compact layout (cp.wa) ── */
.cp.wa{
  background:#232333;border:3px solid;
  border-color:#5b5b73 #0b0c12 #0b0c12 #5b5b73;
  border-radius:0;color:#d4d8e8;font-family:${mono};
  box-shadow:4px 5px 0 #050509,0 10px 20px rgba(0,0,0,.5);
}
.cp-walcd{
  background:#000;border:2px solid;
  border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;
  padding:8px 12px;position:relative;overflow:hidden;
}
.cp-walcd::after{
  content:'';position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(0deg,rgba(0,0,0,.45) 0 1px,transparent 1px 3px);
}
.cp-walcd .cp-title{
  font:700 16px ${mono};color:#00ff00;
  text-shadow:0 0 4px rgba(0,255,0,.5);font-variant-numeric:tabular-nums;
  position:relative;z-index:2;
}
.cp-walcd .cp-title::before{
  content:"▬";font-size:10px;color:#00e200;margin-right:6px;opacity:.5;
}
.cp-walcd .cp-artist,.cp-walcd .cp-status{
  font:500 11px ${mono};color:#00b800;position:relative;z-index:2;
}
.cp.wa .tb,.mn.wa .tb{
  border-radius:0;background:linear-gradient(180deg,#3c3c54,#262638);
  border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888;
  box-shadow:none;color:#d4d8e8;
}
.cp.wa .tb:active{
  transform:translate(1px,1px);
  border-color:#0b0c12 #686888 #686888 #0b0c12;
  box-shadow:inset 1px 1px 3px rgba(0,0,0,.8);
}
.cp.wa .tb.big,.cp.wa .tb.act,.mn.wa .tb.big{
  color:#00e200;text-shadow:0 0 4px rgba(0,226,0,.5);
}
.cp.wa .cp-spc{
  border-radius:0;background:#000;border:2px solid;
  border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;
}

/* ── Mini layout (mn.wa) ── */
.mn.wa{
  background:#232333;border:2px solid;
  border-color:#5b5b73 #0b0c12 #0b0c12 #5b5b73;
  border-radius:0;color:#00e200;font-family:${mono};
}
.mn-wacap{
  flex:none;width:28px;height:28px;display:flex;align-items:center;justify-content:center;
  background:#102246;color:#ffd23f;border:1px solid #4d76c4;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.25);
}

/* ── Διορθώσεις για library/playlist ── */
.winamp .dlg-in{max-height:90vh}
.winamp .ph-body{max-height:280px;overflow-y:auto}
.winamp .dlg-x{
  background:#1b1b29!important;border:2px solid!important;
  border-color:#686888 #0b0c12 #0b0c12 #686888!important;
  color:#00e200!important;border-radius:0!important;
}
.winamp .dlg-x:active{
  transform:translate(1px,1px);
  border-color:#0b0c12 #686888 #686888 #0b0c12!important;
}

/* bg-card override — να μη σπάει το Winamp gradient */
.bg-card .winamp .wa-window{
  background:linear-gradient(135deg,#2d2d3f 0%,#14141e 50%,#1c1c28 100%)!important;
}
.bg-card .cp.wa,.bg-card .mn.wa{background:#232333!important}

/* ── Turntable ── */
.st.vinyl{background:#111214;color:#eee}.vn-plinth{border-radius:14px;background:linear-gradient(145deg,#3b281a,#17110d 55%,#090807);box-shadow:inset 0 0 0 3px #6b4327,inset 0 0 30px #000,0 16px 30px #0009}
.vn-brand,.cs-brand{font:700 12px ${mono};letter-spacing:.28em;color:#d8cab6}.vn-deck{border-radius:10px;background:radial-gradient(circle at 45% 45%,#35383b,#161719 70%);box-shadow:inset 0 0 20px #000}
.vn-record{position:absolute;left:28px;top:8px;width:330px;height:330px;border-radius:50%;background:repeating-radial-gradient(circle,#111 0 3px,#202124 4px 5px);box-shadow:0 6px 14px #000;display:grid;place-items:center}.vn-record img,.vn-record span{width:112px;height:112px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:#d19a30;color:#211;font:800 16px ${mono}}
.vn-record.spin{animation:vnspin 1.8s linear infinite}.vn-spindle{position:absolute;left:190px;top:168px;width:10px;height:10px;border-radius:50%;background:#ddd;box-shadow:0 0 4px #000}.vn-arm{position:absolute;right:4px;top:15px;width:16px;height:270px;border-radius:12px;background:linear-gradient(90deg,#777,#eee,#555);transform-origin:50% 12px;transform:rotate(-18deg);transition:transform .5s;box-shadow:2px 3px 4px #000}.vn-arm.down{transform:rotate(5deg)}.vn-arm i{position:absolute;bottom:-12px;left:-9px;width:34px;height:28px;background:#333;border:2px solid #999}
.vn-info h2{margin:18px 0 5px;font:600 26px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vn-info p{margin:0;color:#b9b1a7}.vn-state{color:#f59e0b;font:700 11px ${mono};text-transform:uppercase}.vn-time{display:flex;justify-content:space-between;margin-top:30px;font:12px ${mono};color:#c8bda9}.vn-seek,.cs-seek{height:8px;margin-top:12px;background:#090909;border:1px solid #555}.vn-seek i,.cs-seek i{display:block;height:100%;width:0;background:#f59e0b}.vn-keys,.cs-keys{display:flex;gap:8px}.vn-keys button{flex:1;background:linear-gradient(#464646,#181818);border:1px solid #777;border-radius:5px;color:#eee;font-size:20px}.vn-keys button:active{transform:translateY(2px)}.vn-vol,.cs-vol{text-align:center;text-transform:uppercase;font:10px ${mono};color:#cfc4b2}@keyframes vnspin{to{transform:rotate(360deg)}}

/* ── Cassette deck ── */
.st.cassette{background:#151618;color:#f3ead2}.cs-chassis{border-radius:8px;background:linear-gradient(#3a3c40,#202226 55%,#111214);border:2px solid #5b5e63;box-shadow:inset 0 1px #888,inset 0 -12px 30px #000,0 16px 30px #0009}.cs-window{border:3px solid #101113;background:#090a0b;box-shadow:inset 0 0 24px #000}.cs-tape{position:absolute;inset:18px 30px;border-radius:12px;background:#e6d7b8;border:7px solid #17181a;box-shadow:0 4px 10px #000}.cs-label{position:absolute;left:22px;right:22px;top:12px;height:52px;color:#222;border-bottom:2px solid #e85d2a;display:flex;flex-direction:column;overflow:hidden}.cs-label b{font-size:15px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.cs-label span{font-size:11px}.cs-tape em{position:absolute;left:0;right:0;bottom:7px;text-align:center;color:#43372a;font:700 9px ${mono};font-style:normal;letter-spacing:.14em}.cs-reel{position:absolute;left:70px;top:80px;width:70px;height:70px;border:13px dotted #eee;border-radius:50%;box-sizing:border-box;background:#24262a}.cs-reel.right{left:auto;right:70px}.cs-reel.spin{animation:vnspin 1.1s linear infinite}.cs-band{position:absolute;left:105px;right:105px;top:108px;height:14px;background:#3b2519}.cs-display{border:2px solid #080909;background:linear-gradient(180deg,#0b1719,#071012);padding:20px;color:#38bdf8;font:12px ${mono};box-shadow:inset 0 0 18px #000}.cs-display strong{display:block;margin-top:18px;font-size:48px;line-height:1;text-shadow:0 0 9px #38bdf8}.cs-display>span{position:absolute;right:20px;top:58px}.cs-display p{opacity:.75}.cs-seek i{background:#38bdf8}.cs-keys{gap:10px}.cs-key{flex:1;min-width:0;color:#ddd;background:linear-gradient(#666a70,#292b2f 55%,#1b1c1f);border:2px solid;border-color:#96999e #0b0c0d #0b0c0d #96999e;font-size:19px;box-shadow:0 4px 0 #090a0b}.cs-key b{font-size:24px;line-height:1}.cs-key small{display:block;font:9px ${mono};margin-top:9px;letter-spacing:.08em}.cs-key:active{transform:translateY(3px);box-shadow:0 1px 0 #090a0b}.cs-key.on{color:#ff6b35;box-shadow:inset 0 0 12px #000,0 3px 0 #090a0b}.cs-output{display:flex;align-items:center;gap:10px}.tmenu.vinyl .tbtn,.tmenu.cassette .tbtn{background:#242528;color:#eee;border:1px solid #777}
.cs-window{background:radial-gradient(circle at 50% 40%,#202328,#090a0b 72%)}
.cs-tape{background:linear-gradient(145deg,rgba(74,78,84,.92),rgba(25,27,31,.96));border-color:#0e0f11;box-shadow:inset 0 0 0 2px #676b70,inset 0 0 24px #000,0 4px 10px #000}
.cs-label{padding:4px 10px;box-sizing:border-box;color:#f5e6ca;background:linear-gradient(90deg,#8b3c23,#c65a2d 52%,#8b3c23);border-bottom-color:#ffab66}
.cs-tape em{color:#d9c4a4}.cs-reel{border-color:#e8dfd0;background:#17191c;box-shadow:0 0 0 3px #555b61}
/* ── Vinyl wood-and-gold layout ── */
.st.vinyl{font-family:Georgia,'Times New Roman',serif;color:#f0e0c0;background:#0d0905}
.vi-stage{border-radius:16px;background:repeating-linear-gradient(90deg,rgba(120,80,40,.15) 0 2px,transparent 2px 6px),repeating-linear-gradient(0deg,rgba(80,50,20,.12) 0 1px,transparent 1px 4px),linear-gradient(180deg,#4a2810,#2d1808 50%,#1f1005);box-shadow:inset 0 1px 0 rgba(255,200,140,.25),inset 0 -1px 0 #000b,0 8px 24px #0009}
.vi-deck{position:absolute}.vi-disc{position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle,#080808 0 2px,#171717 3px 4px);box-shadow:inset 0 0 0 1px #ffffff12,inset 0 0 24px #000e,0 6px 18px #000c}.vi-disc::before{content:'';position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,#ffffff08 0 1deg,transparent 1deg 2deg)}
.vi-spin{animation:vi-rotate 3s linear infinite}.vi-spin.paused{animation-play-state:paused}@keyframes vi-rotate{to{transform:rotate(360deg)}}
.vi-label{position:absolute;inset:38%;z-index:3;border-radius:50%;padding:8px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#3a2a10;background:radial-gradient(circle,#f0d8a0,#c9a86a 60%,#8a6a3a);box-shadow:inset 0 0 0 1px #0003}.vi-l1,.vi-l2{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vi-l1{font-size:9px;font-weight:700}.vi-l2{font-size:7px;opacity:.75}
.vi-arm{position:absolute;top:10px;right:24px;width:7px;height:250px;z-index:4;transform:rotate(-16deg);transform-origin:top center;border-radius:4px;background:linear-gradient(90deg,#555,#ddd 45%,#777);box-shadow:2px 2px 6px #000b;transition:transform .45s}.vi-arm.down{transform:rotate(6deg)}.vi-arm::before{content:'';position:absolute;top:-10px;left:-7px;width:21px;height:21px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#eee,#555);box-shadow:0 2px 4px #000b}.vi-arm::after{content:'';position:absolute;bottom:-8px;left:-6px;width:20px;height:18px;border-radius:2px;background:linear-gradient(#444,#111)}
.vi-info{display:flex;flex-direction:column;gap:10px}.vi-status{font:600 10px Georgia,serif;letter-spacing:.18em;color:#a7854d;text-transform:uppercase}.vi-title{font:700 28px Georgia,serif;color:#f0d8a0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px #000}.vi-artist{font:italic 500 16px Georgia,serif;color:#c9a86a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vi-meta{font:500 10px Georgia,serif;color:#8a6a3a;letter-spacing:.08em}
.vi-seek{position:relative;height:8px;margin-top:8px;background:#120b05;border-radius:4px;overflow:hidden;box-shadow:inset 0 1px 3px #000}.vi-seek i{display:block;width:0;height:100%;border-radius:4px;background:linear-gradient(90deg,#8a6a3a,#ffd88a);box-shadow:0 0 8px #ffd88a80}.vi-times{display:flex;justify-content:space-between;color:#9e7d48;font:11px Georgia,serif}.vi-controls{display:flex;gap:10px;align-items:center;margin-top:4px}.vi-controls .tb{width:54px;height:48px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#e0d0b0,#8a7050 60%,#3a2818);color:#2b190b;border:0;box-shadow:inset 0 1px 2px #fff6,0 3px 6px #000b}.vi-controls .tb.big{width:64px;height:58px;background:radial-gradient(circle at 40% 30%,#ffd88a,#c9a86a 60%,#8a6a3a);font-size:22px}.vi-controls .tb:active{transform:translateY(2px)}
.vi-bottom{display:flex;align-items:center;gap:24px;margin-top:auto}.vi-output{display:flex;gap:8px;width:390px}.vi-output .spkb{position:relative;top:-8px}.vi-volume{position:relative;width:170px;height:82px;color:#c9a86a;font:600 12px Georgia,serif}.vi-volume>span{position:absolute;left:-6px;top:69px;width:78px;text-align:center;white-space:nowrap}.vi-volume .kn{position:absolute!important;left:0!important;top:0!important}
.tmenu.vinyl .tbtn{background:linear-gradient(#4a2810,#2d1808);color:#f0d8a0;border:1px solid #5a4020;font-family:Georgia,serif}.tmenu.vinyl .tlist{background:#1a0e05;border:1px solid #3a2a18}.tmenu.vinyl .tlist button.on{color:#ffd88a}
.lt.vinyl .vi-stage{background:repeating-linear-gradient(90deg,#78502820 0 2px,transparent 2px 6px),linear-gradient(#ead8b4,#c9a86a)}.lt.vinyl .vi-title{color:#2d1808}.lt.vinyl .vi-artist{color:#5a4020}
/* ── Cassette deck layouts ── */
.st.cassette{font-family:'Courier New',${mono};color:#e0e0e0}.ca-body{border-radius:12px;background:repeating-linear-gradient(90deg,#ffffff05 0 1px,transparent 1px 3px),linear-gradient(#3a3a3a,#181818);box-shadow:inset 0 1px #ffffff26,inset 0 -1px #000c,0 6px 16px #000b}.ca-top{display:flex;align-items:center;gap:12px}.ca-top>.ca-label:nth-of-type(2){margin-left:auto}.ca-top .tmenu{margin-left:18px}.ca-label{font:700 8px 'Courier New',monospace;letter-spacing:.16em;color:#9a9070;text-transform:uppercase}.ca-counter{background:#050805;color:#00e200;font:700 18px 'Courier New',monospace;padding:4px 10px;border:2px solid #111;box-shadow:inset 0 0 6px #000,inset 0 0 0 1px #3a3a3a;letter-spacing:.1em;font-variant-numeric:tabular-nums;text-shadow:0 0 5px #00e20088}
.ca-tape{border-radius:4px;background:repeating-linear-gradient(0deg,#00000014 0 1px,transparent 1px 2px),linear-gradient(#f0ead8,#d8d0b8 50%,#c0b898);border:1px solid #8a8060;box-shadow:inset 0 1px #fff9,inset 0 -1px #0003,0 4px 12px #000b,0 0 0 2px #1a1a1a}.ca-mark{position:absolute;left:16px;right:16px;top:10px;display:flex;justify-content:space-between;color:#5a5040;font:700 9px 'Courier New',monospace;letter-spacing:.2em}.ca-window{background:#080808;border:2px solid #1a1a1a;box-shadow:inset 0 0 8px #000,0 0 0 1px #8a8060;overflow:hidden}.ca-reel{position:absolute;border-radius:50%;background:repeating-conic-gradient(#4a4a4a 0 12deg,#181818 12deg 24deg);box-shadow:inset 0 0 0 8px #222,inset 0 0 10px #000,0 1px 2px #000;z-index:3}.ca-reel::after{content:'';position:absolute;inset:38%;border-radius:50%;background:#050505;box-shadow:0 0 0 2px #666}.ca-reel.spinning{animation:ca-spin 2s linear infinite}@keyframes ca-spin{to{transform:rotate(360deg)}}.ca-ribbon{position:absolute;top:47px;height:7px;border-radius:4px;background:linear-gradient(#4a3a1a,#1a1005);box-shadow:inset 0 1px #ffc88c33}.ca-head{position:absolute;left:50%;top:34px;width:20px;height:30px;transform:translateX(-50%);z-index:4;border-radius:3px;background:linear-gradient(#ccc,#555);box-shadow:0 2px 4px #000}.ca-head::after{content:'';position:absolute;inset:11px 6px;border-radius:50%;background:#300}.ca-head.playing::after{background:#f33;box-shadow:0 0 8px #f33}
.ca-title{font:700 20px 'Courier New',monospace;color:#f0ead8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ca-artist{font:500 13px 'Courier New',monospace;color:#c0b898;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ca-status{font:700 9px 'Courier New',monospace;letter-spacing:.2em;color:#8a8060;text-transform:uppercase}.ca-controls,.ca-output{display:flex;gap:8px;align-items:center}.ca-btn{display:flex;align-items:center;justify-content:center;width:54px;height:54px;border-radius:6px;background:linear-gradient(#4a4a4a,#1a1a1a);border:2px solid #0a0a0a;border-top-color:#6a6a6a;border-left-color:#5a5a5a;color:#d0d0d0;font:700 16px 'Courier New',monospace;box-shadow:inset 0 1px #ffffff26,0 3px 4px #0009}.ca-btn.big{width:62px;height:62px;font-size:20px}.ca-btn:active,.ca-btn.on{background:linear-gradient(#1a1a1a,#3a3a3a);color:#00e200;transform:translate(1px,1px);box-shadow:inset 1px 1px 3px #000}.ca-seek{background:#080808;border-radius:4px;overflow:hidden;box-shadow:inset 0 1px 3px #000,0 0 0 1px #444}.ca-seek i{display:block;width:0;height:100%;background:linear-gradient(90deg,#00a000,#00e200);box-shadow:0 0 8px #00e20080}.ca-times{display:flex;justify-content:space-between;color:#8a8060;font:10px 'Courier New',monospace}
.cp.vi{background:repeating-linear-gradient(90deg,#7850281a 0 1px,transparent 1px 4px),linear-gradient(#2d1808,#1a0e05);color:#f0d8a0;border:2px solid #3a2a18}.cp.vi .tb{border-radius:50%;background:radial-gradient(circle at 40% 30%,#e0d0b0,#8a7050 60%,#3a2818);color:#3a2818}.cp-vi-disc{flex:none;width:190px;height:190px;border-radius:50%;background:repeating-radial-gradient(circle,#080808 0 2px,#171717 3px 4px);box-shadow:inset 0 0 16px #000,0 4px 12px #000}.cp-vi-disc::after{content:'';position:absolute;inset:42%;border-radius:50%;background:#c9a86a}
.cp.ca{background:linear-gradient(#2a2a2a,#1a1a1a);color:#e0e0e0;border:2px solid #3a3a3a;border-radius:8px}.cp.ca .cp-title{font:700 20px 'Courier New',monospace;color:#f0ead8}.cp.ca .cp-artist{color:#c0b898}.cp.ca .tb,.mn.ca .tb{background:linear-gradient(#4a4a4a,#1a1a1a);border:2px solid #0a0a0a;border-top-color:#6a6a6a;color:#ddd;border-radius:6px}.cp-ca-tape{position:relative;flex:none;width:210px;height:120px;border-radius:4px;background:linear-gradient(#f0ead8,#c0b898);border:1px solid #8a8060}.cp-ca-tape i{position:absolute;top:42px;width:40px;height:40px;border-radius:50%;background:repeating-conic-gradient(#444 0 15deg,#111 15deg 30deg)}.cp-ca-tape i:first-child{left:34px}.cp-ca-tape i:nth-child(2){right:34px}.cp-ca-tape span{position:absolute;left:0;right:0;bottom:8px;text-align:center;color:#5a5040;font:700 8px 'Courier New',monospace}
.mn.vi{background:linear-gradient(#2d1808,#1a0e05);color:#f0d8a0;border:1px solid #3a2a18}.mn-vi-disc{flex:none;width:44px;height:44px;border-radius:50%;background:repeating-radial-gradient(circle,#080808 0 2px,#171717 3px 4px);box-shadow:inset 0 0 10px #000}.mn.vi .tb{border-radius:50%;background:radial-gradient(circle at 40% 30%,#e0d0b0,#8a7050 60%,#3a2818);color:#2d1808}.mn.ca{background:linear-gradient(#2a2a2a,#1a1a1a);color:#e0e0e0;border:1px solid #3a3a3a}.mn-ca-tape{position:relative;flex:none;width:44px;height:30px;border-radius:3px;background:linear-gradient(#f0ead8,#c0b898);border:1px solid #8a8060}.mn-ca-tape i{position:absolute;top:9px;width:10px;height:10px;border-radius:50%;background:#222}.mn-ca-tape i:first-child{left:7px}.mn-ca-tape i:last-child{right:7px}.tmenu.cassette .tbtn{background:linear-gradient(#4a4a4a,#1a1a1a);color:#d0d0d0;border:2px solid #0a0a0a;border-top-color:#6a6a6a;font-family:'Courier New',monospace}.lt.cassette .ca-body,.lt .cp.ca,.lt .mn.ca{background:linear-gradient(#e8e4d8,#c8c0b0);color:#222}
@media (prefers-reduced-motion:reduce){.vn-record.spin,.cs-reel.spin,.vi-spin,.ca-reel.spinning{animation:none}}
/* Shuffle / Repeat / Mute "on" for Streamer and Console round buttons: a filled accent ring and a dot. Kept last so the
   light-mode .tb rules above (same or higher specificity) can't wipe it out. */
.streamer .tb.act:not(.fav),.cp.str .tb.act:not(.fav),.cp.con .tb.act:not(.fav){color:var(--acc);background:color-mix(in srgb,var(--acc) 20%,transparent);box-shadow:inset 0 0 0 2px var(--acc),0 0 12px color-mix(in srgb,var(--acc) 45%,transparent)}
.cp.str .tb.act:not(.fav),.cp.con .tb.act:not(.fav){position:relative}
.streamer .tb.act:not(.fav)::after,.cp.str .tb.act:not(.fav)::after,.cp.con .tb.act:not(.fav)::after{content:'';position:absolute;left:50%;bottom:-9px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--acc);box-shadow:0 0 6px var(--acc)}
.light .streamer .tb.act:not(.fav),.light .cp.str .tb.act:not(.fav),.light .cp.con .tb.act:not(.fav){color:color-mix(in srgb,var(--acc) 70%,#000);background:color-mix(in srgb,var(--acc) 18%,#fff);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--acc) 80%,#000)}
`;
