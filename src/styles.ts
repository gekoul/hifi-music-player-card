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
/* a theme whose file could not be loaded (loader.ts) */
.tnote{margin:8px 12px;padding:8px 12px;border-radius:8px;font-size:13px;line-height:1.4;background:rgba(219,68,55,.14);color:var(--primary-text-color);border:1px solid rgba(219,68,55,.45)}

/* theme menu */
.tmenu{position:relative;display:inline-block}
.tbtn{height:28px;padding:0 14px;border-radius:14px;font:700 10px var(--hf);letter-spacing:.16em;white-space:nowrap;background:rgba(128,128,128,.16);color:#c9d1d9;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.tlist{position:absolute;right:0;top:calc(100% + 6px);z-index:20;min-width:200px;padding:6px;border-radius:12px;background:#111316;box-shadow:0 12px 30px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08);display:flex;flex-direction:column;gap:2px}
.tlist button{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:transparent;color:#e4e6e8;font:600 13px var(--hf);text-align:left}
.tlist button:hover,.tlist button:focus-visible{background:rgba(255,255,255,.07)}
.tlist button.on{color:#fff}
/* in the compact layout the button sits at the bottom of the card: open the menu upwards so it is not clipped */
.cp .tlist{top:auto;bottom:calc(100% + 6px)}
.tlist .ck{margin-left:auto;width:8px;height:8px;border-radius:50%;background:var(--acc);box-shadow:0 0 6px var(--acc)}
/* the menu's parts: group titles (Pinned, Recent), the line before "All themes…", the count; the full list scrolls */
.tmh{padding:6px 10px 2px;font:600 10px var(--hf);letter-spacing:.14em;color:#8b939b}
.tdv{height:1px;margin:4px 6px;background:rgba(255,255,255,.08)}
.tlist .tall{color:var(--acc)}.tlist .tn{margin-left:auto;font-weight:500;color:#8b939b}
.cp .tlist button{min-height:44px}
/* light mode: a light menu (themes that style their own menu keep it: Aura, Helm, Turntable, Winamp) */
.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tlist{background:#fff;box-shadow:0 12px 30px rgba(0,0,0,.18),0 0 0 1px rgba(0,0,0,.12)}
.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tlist button{color:#15171a}.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tlist button.on{color:#000}
.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tlist button:hover,.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tlist button:focus-visible{background:rgba(0,0,0,.05)}
.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tlist .sw3{box-shadow:0 0 0 1px rgba(0,0,0,.15)}
.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tmh,.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tlist .tn{color:#5f6770}.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tdv{background:rgba(0,0,0,.1)}
.light .tmenu:not(.aura,.helm,.vinyl,.winamp) .tlist .tall{color:color-mix(in srgb,var(--acc) 55%,#000)}
.cp-hvseg{position:relative;width:160px;height:44px}.cp-hvseg i{height:30px;top:7px}
.sw3{display:flex;border-radius:4px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.15)}.sw3 i{width:12px;height:18px}
.cp-hblocks{display:flex;flex-direction:column;gap:6px;width:90px;flex:none}
.cp-hblocks span{height:36px;display:flex;align-items:flex-end;justify-content:flex-end;padding:0 8px 3px;color:#000;font:500 15px Antonio,'Arial Narrow',sans-serif}
.cp-hblocks b{font-weight:500}
.mn-cap{flex:none;width:8px;height:40px;border-radius:4px;background:#cc99ff}

/* theme switch */
.tsw{display:flex;gap:2px;padding:3px;border-radius:16px;box-shadow:inset 0 1px 3px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.08)}
.thb{border-radius:13px;padding:0 12px;height:26px;font:700 9px var(--hf);letter-spacing:.16em;background:transparent;color:#8b949e}
.thb.on{background:var(--acc);color:var(--acc-ink);box-shadow:0 0 10px color-mix(in srgb,var(--acc) 35%,transparent)}
.cp-fmt{font:600 10px ${mono};letter-spacing:.08em;color:var(--acc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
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

/* ── Console ── */
.c-brand{white-space:nowrap;font:800 14px var(--hf);letter-spacing:.44em;color:#e8e2d4}
.c-lab{white-space:nowrap;font-weight:700;font-family:var(--hf);color:#c9ccd1;text-shadow:0 1px 0 rgba(0,0,0,.8)}
.vfd{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:${vfd};color:#ffe2b0;text-shadow:0 0 3px var(--acc),0 0 10px color-mix(in srgb,var(--acc) 50%,transparent)}
.mq-w{text-overflow:clip}.mq{display:inline-block;animation:hifi-mq var(--d,20s) linear infinite}@keyframes hifi-mq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.mq{animation:none}}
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
.cp-walcd{background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;padding:8px 12px}.cp-walcd .cp-title{font:700 16px ${mono};color:#00e200}.cp-walcd .cp-artist,.cp-walcd .cp-status{font:500 11px ${mono};color:#00b800}
.mn-wacap{flex:none;width:28px;height:28px;display:flex;align-items:center;justify-content:center;background:#102246;color:#ffd23f;border:1px solid #4d76c4}

/* ── compact ── */
.cp{position:relative;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:12px}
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
.cp-tr .tb{width:44px;height:44px}
.cp-right{display:flex;align-items:center;gap:10px}
.cp-knob{position:relative;width:88px;height:88px}
.cp-vv{font:700 12px ${mono};min-width:28px}
.cp-right{flex-wrap:wrap;justify-content:flex-end}

/* ── mini ── */
.mn{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:14px}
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
.light .osel.c{background:#f4f5f7;color:#2b2e33;border-color:#a9aeb5}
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
.light .phb.wait{background:rgba(255,255,255,.85);color:#14171a}
.light .phb.fail{background:#fff1ef;color:#8a1c12}.light .phbt button{background:rgba(0,0,0,.06);box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
@media (prefers-reduced-motion: reduce){.phd i,.phbar i{animation:none;opacity:.8}}
/* Speakers panel */
.spk{align-items:center;padding:16px}
.spk-in{width:min(420px,100%);max-height:90%;overflow:auto;background:#15171a;color:#e8edf2;border-radius:16px;padding:8px 16px 16px;box-shadow:0 20px 60px rgba(0,0,0,.6);font-family:var(--hf)}

.spk-h{display:flex;align-items:center;justify-content:space-between;font-size:15px;letter-spacing:.06em}
.spk-s{margin:14px 0 6px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.7}
.spk-r{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;font-size:14px}
.spk-r input{width:20px;height:20px;accent-color:var(--acc)}
.spk-r small{margin-left:auto;opacity:.6;font-size:11px}
.spk-m{display:flex;flex-wrap:wrap;gap:8px}
.spk-b{min-height:44px;padding:0 14px;border-radius:10px;background:rgba(128,128,128,.15);color:inherit;font:600 13px var(--hf)}
.spk-b:hover{background:var(--acc);color:var(--acc-ink,#000)}
/* the theme gallery: the Speakers panel, wider, with a search, style filters and a grid of tiles; full screen on a phone */
.gal-in{box-sizing:border-box;width:min(640px,100%);display:flex;flex-direction:column;overflow:hidden}
.gal-n{margin-left:8px;margin-right:auto;font-size:12px;opacity:.6}
.gal-q{height:44px;border:0;border-radius:10px;padding:0 12px;margin-top:6px;background:rgba(128,128,128,.15);color:inherit;font:14px var(--hf)}
.gal-q::placeholder{color:inherit;opacity:.6}
.gal-tags{display:flex;gap:6px;margin:10px 0;overflow-x:auto;flex:none}
.gal-tag{flex:none;min-height:32px;padding:0 12px;border-radius:16px;background:rgba(128,128,128,.15);color:inherit;font:500 12px var(--hf)}
.gal-tag.on{background:var(--acc);color:var(--acc-ink,#000)}
.gal-found{font-size:12px;opacity:.7;margin-bottom:8px}
.gal-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));grid-auto-rows:max-content;gap:10px;overflow-y:auto;padding:2px;min-height:0}
.gal-t{display:flex;flex-direction:column;border-radius:10px;overflow:hidden;background:rgba(128,128,128,.12);cursor:pointer;content-visibility:auto;contain-intrinsic-size:auto 104px}
.gal-t:hover{background:rgba(128,128,128,.2)}.gal-t.on{box-shadow:0 0 0 2px var(--acc)}
.gal-t:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.gal-p{display:flex;height:56px}.gal-p i{flex:1}
.gal-nm{display:flex;align-items:center;gap:6px;padding:7px 8px 0;font:500 13px var(--hf)}
.gal-nm .ck{margin-left:auto;width:8px;height:8px;border-radius:50%;background:var(--acc)}
.gal-tg{padding:2px 8px 8px;font-size:11px;opacity:.6;text-transform:capitalize}
@media (max-width:520px){.gal{padding:0}.gal-in{width:100%;height:100%;max-height:none;border-radius:0}.gal-q,.gal-tag{min-height:44px}.gal-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.spk-err{margin-top:12px;padding:8px 10px;border-radius:8px;background:rgba(255,90,78,.15);color:#ff8a80;font-size:12px}
.tb.spkb{font-size:16px}.tb.pill.spkb{font-size:9px}
.spkb{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 8px}
.light .cp.str .osel.s,.light .ph-bar .osel.s{background:#fff;color:#14171a;border-color:rgba(0,0,0,.15)}
.rdeck{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.ck.rk{flex-direction:column;gap:3px;font:700 9px 'Archivo Narrow','Arial Narrow',sans-serif;letter-spacing:.12em;border-radius:4px 4px 8px 8px}
.ck.rk span:first-child{font-size:14px;letter-spacing:0}
.cp-reels{position:relative;flex:none;width:168px;height:104px;align-self:center}
.mn-reels{position:relative;flex:none;width:66px;height:44px}

/* ── mechanical keys (VU Console, Reel Deck): deeper travel, latching, a spring on release ── */
.ck.mech{box-shadow:inset 0 1px 0 #fff,0 5px 0 #6f747b,0 6px 0 #2c2e32,0 10px 14px rgba(0,0,0,.55);transition:transform .26s cubic-bezier(.25,1.9,.45,1),box-shadow .26s ease-out,background .15s}
.ck.mech:active{transform:translateY(5px);transition-duration:.06s;box-shadow:inset 0 2px 4px rgba(0,0,0,.3),0 1px 0 #6f747b,0 2px 3px rgba(0,0,0,.5)}
.ck.mech.on{transform:translateY(4px);transition-duration:.08s;box-shadow:inset 0 2px 4px rgba(0,0,0,.35),inset 0 0 16px color-mix(in srgb,var(--acc) 40%,transparent),0 1px 0 #6f747b,0 2px 3px rgba(0,0,0,.5)}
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
@media (prefers-reduced-motion: reduce){.ck.mech{transition:none}[class*="tx-"]{animation:none!important}.tx-gone,.tx-fade,.tx-wo,.tx-scan,.tx-hold,.tx-sw,.tx-peel{display:none}}.cp-au-art{flex:none;width:100px;height:100px;border-radius:14px;background-size:cover;background-position:center;background-color:#1a1f2e;box-shadow:0 12px 32px #00d4ff4d}.mn-au-art{flex:none;width:44px;height:44px;border-radius:10px;background-size:cover;background-position:center;background-color:#1a1f2e;box-shadow:0 4px 12px #00d4ff4d}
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
.mn-wacap{
  flex:none;width:28px;height:28px;display:flex;align-items:center;justify-content:center;
  background:#102246;color:#ffd23f;border:1px solid #4d76c4;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.25);
}
.vn-brand,.cs-brand{font:700 12px ${mono};letter-spacing:.28em;color:#d8cab6}.vn-seek,.cs-seek{height:8px;margin-top:12px;background:#090909;border:1px solid #555}.vn-seek i,.cs-seek i{display:block;height:100%;width:0;background:#f59e0b}.vn-keys,.cs-keys{display:flex;gap:8px}.vn-vol,.cs-vol{text-align:center;text-transform:uppercase;font:10px ${mono};color:#cfc4b2}.tmenu.vinyl .tbtn,.tmenu.cassette .tbtn{background:#242528;color:#eee;border:1px solid #777}.cp-vi-disc{flex:none;width:190px;height:190px;border-radius:50%;background:repeating-radial-gradient(circle,#080808 0 2px,#171717 3px 4px);box-shadow:inset 0 0 16px #000,0 4px 12px #000}.cp-vi-disc::after{content:'';position:absolute;inset:42%;border-radius:50%;background:#c9a86a}.cp-ca-tape{position:relative;flex:none;width:210px;height:120px;border-radius:4px;background:linear-gradient(#f0ead8,#c0b898);border:1px solid #8a8060}.cp-ca-tape i{position:absolute;top:42px;width:40px;height:40px;border-radius:50%;background:repeating-conic-gradient(#444 0 15deg,#111 15deg 30deg)}.cp-ca-tape i:first-child{left:34px}.cp-ca-tape i:nth-child(2){right:34px}.cp-ca-tape span{position:absolute;left:0;right:0;bottom:8px;text-align:center;color:#5a5040;font:700 8px 'Courier New',monospace}.mn-vi-disc{flex:none;width:44px;height:44px;border-radius:50%;background:repeating-radial-gradient(circle,#080808 0 2px,#171717 3px 4px);box-shadow:inset 0 0 10px #000}.mn-ca-tape{position:relative;flex:none;width:44px;height:30px;border-radius:3px;background:linear-gradient(#f0ead8,#c0b898);border:1px solid #8a8060}.mn-ca-tape i{position:absolute;top:9px;width:10px;height:10px;border-radius:50%;background:#222}.mn-ca-tape i:first-child{left:7px}.mn-ca-tape i:last-child{right:7px}

/* Shuffle / Repeat / Mute "on" for Streamer and Console round buttons: a filled accent ring and a dot. Kept last so the
   light-mode .tb rules above (same or higher specificity) can't wipe it out. */
.streamer .tb.act:not(.fav),.cp.str .tb.act:not(.fav),.cp.con .tb.act:not(.fav){color:var(--acc);background:color-mix(in srgb,var(--acc) 20%,transparent);box-shadow:inset 0 0 0 2px var(--acc),0 0 12px color-mix(in srgb,var(--acc) 45%,transparent)}
.cp.str .tb.act:not(.fav),.cp.con .tb.act:not(.fav){position:relative}
.streamer .tb.act:not(.fav)::after,.cp.str .tb.act:not(.fav)::after,.cp.con .tb.act:not(.fav)::after{content:'';position:absolute;left:50%;bottom:-9px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--acc);box-shadow:0 0 6px var(--acc)}
.light .streamer .tb.act:not(.fav),.light .cp.str .tb.act:not(.fav),.light .cp.con .tb.act:not(.fav){color:color-mix(in srgb,var(--acc) 70%,#000);background:color-mix(in srgb,var(--acc) 18%,#fff);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--acc) 80%,#000)}
`;

/** Shared rules that must load after the themes' CSS because they override theme rules of the same specificity:
 * the large transport key in the compact layout, the light Speakers panel,
 * and reduced motion for the Vinyl and Cassette spinners. (Before the themes moved into folders these came later in one file.) */
export const cardLate = css`
.cp-tr .tb.big{width:56px;height:56px}
.light .spk-in{background:#fff;color:#14171a}
@media (prefers-reduced-motion:reduce){.vn-record.spin,.cs-reel.spin,.vi-spin,.ca-reel.spinning{animation:none}}
`;
