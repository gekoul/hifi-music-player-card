import { css, unsafeCSS } from 'lit';
import { MONO } from '../../ui';

const mono = unsafeCSS(MONO);

/** winamp: the card's rules for this theme (wide, compact and phone layouts; dark and light). */
export const styles = css`
/* ── Winamp 2.x ── */
.st.winamp{background:#111;border:0;box-sizing:border-box;font-family:${mono};color:#d4d8e8;box-shadow:none;padding:0}
.wa-window{background:linear-gradient(135deg,#3b3b50 0%,#1d1d2c 46%,#29293c 100%);border:3px solid;border-color:#777891 #090a10 #090a10 #777891;box-sizing:border-box;box-shadow:5px 6px 0 #050509,0 12px 24px rgba(0,0,0,.65)}
.wa-titlebar{position:absolute;left:5px;right:5px;top:5px;height:27px;display:flex;align-items:center;gap:6px;padding:0 6px;box-sizing:border-box;background:repeating-linear-gradient(0deg,#172e61 0 2px,#315da6 2px 4px);border:1px solid #7595d1;text-shadow:1px 1px #000}
.wa-bolt{color:#ffd23f;font-size:16px;text-shadow:0 0 4px #f80}
.wa-brand{font:700 13px ${mono};letter-spacing:.26em;color:#fff;text-shadow:1px 1px #000}
.wa-lines{flex:1;display:flex;flex-direction:column;gap:2px}
.wa-lines i{height:1px;background:#9bb8e8;border-bottom:1px solid #091326}
.wa-winbtn{display:grid;place-items:center;width:16px;height:16px;background:#c0c0c8;color:#101018;border:1px solid;border-color:#fff #3b3b48 #3b3b48 #fff;font:700 11px Arial}
.wa-lcd{background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;box-sizing:border-box}
.wa-state{position:absolute;left:16px;top:14px;font:700 20px ${mono};color:#00e200;text-shadow:0 0 6px rgba(0,226,0,.5)}
.wa-timer{position:absolute;left:40px;top:10px;font:700 58px ${mono};color:#00e200;letter-spacing:.03em;line-height:1;text-shadow:0 0 8px rgba(0,226,0,.4)}
.wa-rem{position:absolute;left:48px;top:76px;font:500 12px ${mono};color:#090}
.wa-marquee-box{background:#040804;border:1px solid #182b18;overflow:hidden;display:flex;align-items:center;padding:0 8px;box-sizing:border-box}
.wa-track{font:700 19px ${mono};color:#00e200;letter-spacing:.08em;white-space:nowrap;text-shadow:0 0 4px rgba(0,226,0,.35)}
.wa-badges{display:flex;align-items:center;gap:8px;font:700 12px ${mono}}
.wa-badge{background:#050a05;border:1px solid #1a331a;padding:2px 8px;color:#00e200}
.wa-badge small{color:#8a8;font-size:10px}
.wa-sub{color:#8fa0c0;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}
.wa-stereo{font-size:11px;letter-spacing:.12em;color:#2b3b2b}
.wa-stereo b.on{color:#00e200;text-shadow:0 0 4px rgba(0,226,0,.4)}
.wa-label{font:700 10px ${mono};letter-spacing:.14em;color:#b8c0d8}
.wa-volbar{background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;cursor:pointer;touch-action:none;box-sizing:border-box}
.wa-volbar i{position:absolute;top:3px;height:16px;opacity:.18}
.wa-seek-groove{background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12;box-sizing:border-box;overflow:hidden}
.wa-key,.wa-btn-sm,.wa-tog{display:flex;align-items:center;justify-content:center;color:#d4d8e8;background:linear-gradient(180deg,#3c3c54,#262638);border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888;box-sizing:border-box}
.wa-transport{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}
.wa-key{font-size:23px;min-width:0}
.wa-key:active,.wa-key.on,.wa-btn-sm:active,.wa-tog.on{border-color:#0b0c12 #686888 #686888 #0b0c12;background:#1b1b29;color:#00e200;transform:translate(1px,1px)}
.wa-btn-sm,.wa-tog{font:700 10px ${mono};letter-spacing:.1em}
.wa-tog{padding:6px 12px}
.wa-footer{font:700 10px ${mono};letter-spacing:.12em;color:#78809c}
.wa-eq-screen{background:#07070b;border:2px solid;border-color:#090a10 #626278 #626278 #090a10;overflow:hidden}
.wa-eq-screen::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(90deg,transparent 0 53px,rgba(0,226,0,.10) 54px,transparent 55px),repeating-linear-gradient(0deg,transparent 0 19px,rgba(0,226,0,.08) 20px,transparent 21px)}
.wa-eq-screen canvas{position:absolute;inset:5px 5px 18px;width:calc(100% - 10px);height:calc(100% - 23px)}
.wa-eq-pre{position:absolute;left:8px;top:7px;z-index:2;color:#0e0;font:700 9px ${mono};text-shadow:1px 1px #000}
.wa-eq-freq{position:absolute;left:8px;right:8px;bottom:2px;z-index:2;display:flex;justify-content:space-between;color:#6b8d6b;font:700 8px ${mono}}
.wa-output,.wa-switches{display:flex;gap:8px}
.wa-switches>*{flex:1}
.wa-version{text-align:right;color:#9aa0bd}
.wa-main-logo{display:flex;align-items:center;justify-content:center;color:#8f97b6;font:700 12px ${mono};letter-spacing:.25em;text-shadow:1px 1px #000}
.tmenu.winamp .tbtn{border-radius:0;height:22px;padding:0 10px;background:#262638;color:#fff;border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888;font:700 10px ${mono}}
.tmenu.winamp .tlist{border-radius:0;background:#232333;border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888}
.tmenu.winamp .tlist button{border-radius:0;font-family:${mono};color:#d4d8e8}
.tmenu.winamp .tlist button.on{color:#00e200}
.winamp .phb{border-radius:0;font-family:${mono};border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12}
.winamp .phb.wait{background:#000;color:#00e200}
.cp.wa{background:#232333;border:3px solid;border-color:#5b5b73 #0b0c12 #0b0c12 #5b5b73;border-radius:0;color:#d4d8e8;font-family:${mono}}
.cp.wa .tb,.mn.wa .tb{border-radius:0;background:linear-gradient(180deg,#3c3c54,#262638);border:2px solid;border-color:#686888 #0b0c12 #0b0c12 #686888;box-shadow:none;color:#d4d8e8}
.cp.wa .tb.big,.cp.wa .tb.act,.mn.wa .tb.big{color:#00e200}
.cp.wa .cp-spc{border-radius:0;background:#000;border:2px solid;border-color:#0b0c12 #5b5b73 #5b5b73 #0b0c12}
.mn.wa{background:#232333;border:2px solid;border-color:#5b5b73 #0b0c12 #0b0c12 #5b5b73;border-radius:0;color:#00e200;font-family:${mono}}
/* User-tuned Winamp overrides (corrected source version) */
/* ── Winamp 2.x (user-tuned) ── */
.st.winamp{background:#111;border:0;box-sizing:border-box;font-family:${mono};color:#d4d8e8;box-shadow:none;padding:0}
/* Main window: darker, tighter gradient */
.wa-window{
  background:linear-gradient(135deg,#2d2d3f 0%,#14141e 50%,#1c1c28 100%);
  border:3px solid;
  border-color:#777891 #090a10 #090a10 #777891;
  box-sizing:border-box;
  box-shadow:5px 6px 0 #050509,0 12px 24px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.06);
}
/* Title bar: horizontal blue stripes */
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
/* Window buttons (minimize/close) */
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
/* Scanlines: stronger (.5 instead of .35) */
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
/* Timer: smaller (44px) so it does not crowd the LCD */
.wa-timer{
  position:absolute;left:36px;top:14px;
  font:700 44px ${mono};color:#00ff00;
  letter-spacing:0;line-height:1;
  text-shadow:0 0 6px rgba(0,255,0,.6),0 0 14px rgba(0,255,0,.25);
  font-variant-numeric:tabular-nums;z-index:4;
}
.wa-rem{position:absolute;left:48px;top:66px;font:500 12px ${mono};color:#090;z-index:4}
/* Marquee (song title) */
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
/* Shuffle/Repeat: on = green + dot indicator */
.wa-tog.on{color:#00e200;text-shadow:0 0 4px rgba(0,226,0,.6)}
.wa-tog.on::after{
  content:'';position:absolute;bottom:3px;left:50%;transform:translateX(-50%);
  width:4px;height:4px;border-radius:50%;background:#00e200;box-shadow:0 0 4px #00e200;
}
.wa-footer{font:700 10px ${mono};letter-spacing:.12em;color:#78809c}
/* ── EQ screen ── */
.wa-eq-screen{
  background:#04060a; /* darker */
  border:2px solid;border-color:#090a10 #626278 #626278 #090a10;
  overflow:hidden;position:relative;
}
/* Dense 20x15 grid + scanlines */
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
.wa-badge small{font-size:10px!important}
.wa-stereo{font-size:12px!important;white-space:nowrap}
.wa-sub{max-width:145px!important;color:#c3cae2!important;font-size:12px!important;font-weight:700;text-shadow:1px 1px #000}
.wa-eq-pre{position:absolute;left:8px;top:7px;z-index:3;color:#0e0;font:700 9px ${mono};text-shadow:1px 1px #000}
.wa-eq-freq{position:absolute;left:8px;right:8px;bottom:2px;z-index:3;display:flex;justify-content:space-between;color:#6b8d6b;font:700 8px ${mono}}
/* VIS selector (spectrum/oscilloscope dropdown) */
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
/* ── Fixes for the library/playlist ── */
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
/* bg-card override: keep the Winamp gradient intact */
.bg-card .winamp .wa-window{
  background:linear-gradient(135deg,#2d2d3f 0%,#14141e 50%,#1c1c28 100%)!important;
}
.bg-card .cp.wa,.bg-card .mn.wa{background:#232333!important}
`;
