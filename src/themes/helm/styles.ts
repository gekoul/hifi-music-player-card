import { css } from 'lit';

/** helm: the card's rules for this theme (wide, compact and phone layouts; dark and light). */
export const styles = css`
.tmenu.helm .tbtn{width:136px;height:36px;border-radius:0 18px 18px 0;background:#ff9c3a;color:#000;font:500 17px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;box-shadow:none;text-align:right;padding-right:16px}
.tmenu.helm .tlist{background:#000;border-radius:0 0 18px 18px;box-shadow:0 0 0 2px #9966cc}
.tmenu.helm .tlist button{font:500 16px Antonio,'Arial Narrow',sans-serif;letter-spacing:.06em;color:#ffcc99;text-transform:uppercase}
/* ── Helm ── */
.helm{font-family:Antonio,'Oswald','Arial Narrow',sans-serif}
.hm-title{display:flex;align-items:center;font:600 34px Antonio,'Arial Narrow',sans-serif;letter-spacing:.1em;color:#ff9c3a;white-space:nowrap;overflow:hidden}
.hm-blk{display:flex;flex-direction:column;justify-content:space-between;align-items:flex-end;padding:4px 8px 3px;box-sizing:border-box;font:500 17px Antonio,'Arial Narrow',sans-serif;letter-spacing:.06em;color:#000}
.hm-blk small{font-size:10px;letter-spacing:.12em;align-self:flex-start}
.hm-blk b{font-weight:500}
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
.hm-vseg{cursor:pointer;touch-action:none}
.hm-vseg i{position:absolute;top:0;height:26px;border-radius:2px;opacity:.16}
.hm-vseg i:first-child{border-radius:13px 2px 2px 13px}
.hm-vseg i:last-child{border-radius:2px 13px 13px 2px}
.hm-ch,.hm-lab{font:500 14px Antonio,'Arial Narrow',sans-serif;letter-spacing:.1em;color:#cc99ff}
.hm-ch{color:#ffcc99;font-size:13px}
.hm-lab.or{color:#ff9c3a}
.hm-pill{border-radius:11px;background:#333;color:#ffcc99;font:500 13px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em}
.hm-pill.on{background:#ff9c3a;color:#000}
.hm-outs{display:flex;flex-direction:column;gap:4px;overflow-y:auto;scrollbar-width:thin}
.hm-out{flex:none;height:32px;border-radius:12px;padding:0 14px;text-align:left;background:#2a1f3a;color:#cc99ff;font:500 14px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-out.on{background:#ff9c3a;color:#000}
.hm-out.na{opacity:.45}
.hm-key{display:flex;flex-direction:column;justify-content:space-between;padding:8px 12px 6px;box-sizing:border-box;font:500 15px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;color:#000;text-align:left}
.hm-key span:first-child{font-size:22px}
.hm-key span:last-child{text-align:right;white-space:nowrap;overflow:hidden}
.hm-key.on{box-shadow:inset 0 0 0 3px #fff}
.hm-key:active{filter:brightness(1.2)}
.hm-lib{display:flex;align-items:flex-end;justify-content:flex-end;padding:0 24px 8px;box-sizing:border-box;font:500 22px Antonio,'Arial Narrow',sans-serif;letter-spacing:.08em;color:#000}
.cp.helm{background:#000;color:#ffcc99;border-left:14px solid #9966cc;border-radius:22px 0 0 22px;font-family:Antonio,'Arial Narrow',sans-serif}
.cp.helm .cp-title{font:600 24px Antonio,'Arial Narrow',sans-serif;letter-spacing:.04em;color:#ffcc99}
.cp.helm .cp-artist{font:500 15px Antonio,'Arial Narrow',sans-serif;color:#cc99ff;opacity:1;letter-spacing:.06em}
.cp.helm .cp-status{font:500 12px Antonio,'Arial Narrow',sans-serif;color:#ff9c3a}
.cp.helm .tb{border-radius:16px;width:auto!important;padding:0 14px;background:#cc99ff;color:#000;box-shadow:none}
.cp.helm .tb.big{background:#ff9c3a}
.cp.helm .tb.act{background:#ffcc99;color:#000}
.cp.helm .osel{background:#000;color:#ffcc99;border:2px solid #9966cc;border-radius:16px;font-family:Antonio,'Arial Narrow',sans-serif;letter-spacing:.06em}
.mn.helm{background:#000;color:#ffcc99;border-left:10px solid #ff9c3a;border-radius:20px 0 0 20px;font-family:Antonio,'Arial Narrow',sans-serif}
.mn.helm .tb{background:#cc99ff;color:#000;border-radius:14px;box-shadow:none}
.mn.helm .tb.big{background:#ff9c3a}
/* Helm: warm paper background, the coloured blocks and keys as they are, darker text */
.light .hm-bg{background:#f3eee6!important}
.light .helm .hm-title{color:#c0560a}
.light .helm .hm-stat{color:#b04e08}
.light .helm .hm-tt{color:#1f1a14}
.light .helm .hm-ar{color:#5b2f91}
.light .helm .hm-fmt{color:#24578a}
.light .helm .hm-clk{color:#c0560a}
.light .helm .hm-rem,.light .helm .hm-ch{color:#7a4a14}
.light .helm .hm-lab{color:#5b2f91}
.light .helm .hm-lab.or{color:#b04e08}
.light .helm .hm-pill{background:#ddd3c4;color:#3d2a12}
.light .helm .hm-pill.on{background:#ff9c3a;color:#000}
.light .helm .hm-out{background:#e6dcf2;color:#4b2a75}
.light .helm .hm-out.on{background:#ff9c3a;color:#000}
.light .helm .hm-vseg i{opacity:.3}
.light .helm .hm-key.on{box-shadow:inset 0 0 0 3px #1f1a14}
.light .cp.helm,.light .mn.helm{background:#f3eee6;color:#1f1a14}
.light .cp.helm .cp-title{color:#1f1a14}
.light .cp.helm .cp-artist{color:#5b2f91}
.light .cp.helm .cp-status{color:#b04e08}
.light .cp.helm .osel{background:#fff;color:#3d2a12}
.light .tmenu.helm .tlist{background:#f3eee6}
.light .tmenu.helm .tlist button{color:#3d2a12}
.helm .phb,.cp.helm .phb{font-family:Antonio,'Arial Narrow',sans-serif;font-size:17px;letter-spacing:.08em;text-transform:uppercase;border-radius:18px}
.helm .phb.wait{background:#000;color:#ff9c3a;box-shadow:inset 0 0 0 2px #ff9c3a}
.helm .phd i{background:#ff9c3a}
.helm .phbar i{background:#ff9c3a}
.helm .phb.fail{background:#000;color:#ff5a4a;box-shadow:inset 0 0 0 2px #ff5a4a}
.helm .phbt button{border-radius:14px;background:#cc99ff;color:#000;box-shadow:none;font:500 15px Antonio,'Arial Narrow',sans-serif}
.light .helm .phb.wait{background:#f3eee6;color:#b04e08}
.spk-in.helm{background:#000;color:#ffcc99;border-left:10px solid #9966cc;font-family:Antonio,'Arial Narrow',sans-serif}
.light .spk-in.helm{background:#f3eee6;color:#1f1a14}
.hm-lab.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.light .cp.helm .cp-spc{background:#e9e2d6}
.light .cp.helm .chip{color:#5b2f91;border-color:#b9a3d6}
.light .helm .hm-trk{background:#ddd3c4!important}
/* compact layout: the theme button keeps the shared 44 px tap height (the shared rule has the same specificity and loads first) */
.cp .tmenu.helm .tbtn{height:44px}
`;

/** helm: the library drawer's rules for this theme. */
export const libStyles = css`
.lib.helm{background:#000;border-left:14px solid #9966cc;border-radius:22px 0 0 22px;font-family:Antonio,'Arial Narrow',sans-serif}
.lib.helm .tog{background:#ff9c3a;color:#000;border-radius:14px;box-shadow:none;letter-spacing:.1em;font-size:12px}
.lib.helm .chev{color:#000}
.lib.helm .col{background:#000}
.lib.helm .col:first-child{background:#0a0610}
.lib.helm .ct,.lib.helm .hd{color:#cc99ff;letter-spacing:.14em}
.lib.helm .rn{color:#ffcc99;font-size:14px;letter-spacing:.04em}
.lib.helm .r.sel{background:linear-gradient(90deg,rgba(255,156,58,.25),transparent);border-left-color:#ff9c3a}
.lib.helm .pa{border-color:#ff9c3a}.lib.helm .pa:not(:hover,[aria-pressed="true"]){color:#ff9c3a}
.lib.helm .acts{background:linear-gradient(90deg,transparent,#000 16px)}
.lib.helm .rp,.lib.helm .rq{background:#000}
.lib.lt.helm{background:#f3eee6}
.lib.lt.helm .ct,.lib.lt.helm .hd{color:#5b2f91}
.lib.lt.helm .rn{color:#1f1a14}
.lib.lt.helm .acts{background:linear-gradient(90deg,transparent,#f3eee6 16px)}
`;
