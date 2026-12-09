import { css, unsafeCSS } from 'lit';
import { MONO } from '../../ui';

const mono = unsafeCSS(MONO);

/** aura: the card's rules for this theme (wide, compact and phone layouts; dark and light). */
export const styles = css`
.st.aura{font-family:Inter,system-ui,sans-serif;color:#e8f4ff;background:#070b12;overflow:hidden}
.tmenu.aura .tbtn{color:#00d4ff;background:#0a0f19e8;border:1px solid #00d4ff4d}
.tmenu.aura .tlist{background:#0a0f19f2;border:1px solid #00d4ff33}
.tmenu.aura .tlist button.on{color:#00d4ff}
.lt.aura .au-glass{background:#ffffffe6;color:#0a1520}
.au-top{z-index:50!important}
.au-top .tmenu{position:relative;z-index:60}
.au-top .tlist{z-index:100;pointer-events:auto}
.au-main,.au-bottom{z-index:2}
.au-btn.on{color:#fff;background:linear-gradient(135deg,#ec4899,#7c3aed);border-color:#ec4899;box-shadow:0 0 22px #ec489980}
/* ── Aurora modern glass ── */
.au-stage{padding:2px;border-radius:20px;background:linear-gradient(135deg,#00d4ff,#7c3aed 25%,#ec4899 50%,#f59e0b 75%,#00d4ff);background-size:300% 300%;animation:au-border 8s ease infinite;box-shadow:0 8px 32px #00d4ff26,0 0 0 1px #ffffff0d}
.au-glass{position:absolute;inset:2px;padding:24px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;border-radius:18px;overflow:hidden;background:#0a0f19d9;backdrop-filter:blur(24px) saturate(180%)}
.au-glass::before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 20% 0%,#00d4ff26,transparent 50%),radial-gradient(circle at 80% 100%,#ec489926,transparent 50%)}
@keyframes au-border{50%{background-position:100% 50%}}
.au-blob{position:absolute;border-radius:50%;filter:blur(60px);opacity:.4;pointer-events:none}
.au-blob.b1{width:300px;height:300px;background:#00d4ff;top:-100px;left:-100px;animation:au-float1 12s ease-in-out infinite}
.au-blob.b2{width:250px;height:250px;background:#ec4899;right:-80px;bottom:-80px;animation:au-float2 15s ease-in-out infinite}
.au-blob.b3{width:200px;height:200px;background:#7c3aed;left:40%;top:40%;animation:au-float3 18s ease-in-out infinite}
@keyframes au-float1{50%{transform:translate(60px,40px)}}
@keyframes au-float2{50%{transform:translate(-40px,-60px)}}
@keyframes au-float3{50%{transform:translate(30px,-30px)}}
.au-top,.au-bottom,.au-actions,.au-controls,.au-chips{display:flex;align-items:center}
.au-top,.au-bottom{position:relative;z-index:2;justify-content:space-between}
.au-chips,.au-actions,.au-controls{gap:10px}
.au-status{font:600 10px Inter,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#00d4ff;text-shadow:0 0 8px #00d4ff99}
.au-chip{padding:4px 10px;border-radius:20px;background:#00d4ff1a;border:1px solid #00d4ff4d;font:600 10px Inter,sans-serif;letter-spacing:.08em;color:#00d4ff;white-space:nowrap}
.au-main{position:relative;z-index:2;display:flex;gap:28px;align-items:center;flex:1;min-height:0}
.au-art{flex:none;width:220px;height:220px;border-radius:16px;background-size:cover;background-position:center;background-color:#1a1f2e;box-shadow:0 20px 60px #00d4ff4d,0 0 0 1px #ffffff1a}
.au-info{display:flex;flex:1;min-width:0;flex-direction:column;gap:6px}
.au-title{font:700 32px Inter,sans-serif;letter-spacing:-.02em;background:linear-gradient(135deg,#fff,#00d4ff 50%,#ec4899);background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.au-artist{font:500 18px Inter,sans-serif;color:#a5b4c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.au-label{font:700 9px Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#5a6a7d}
.au-bars{height:56px;margin-top:8px;border-radius:8px;background:#0004;overflow:hidden}
.au-bars canvas{width:100%;height:100%}
.au-progress{height:6px;margin-top:8px;border-radius:3px;background:#ffffff14;overflow:hidden;cursor:pointer}
.au-fill{display:block;width:0;height:100%;border-radius:3px;background:linear-gradient(90deg,#00d4ff,#7c3aed,#ec4899);box-shadow:0 0 12px #00d4ffcc}
.au-times{display:flex;justify-content:space-between;margin-top:6px;color:#718096;font:11px ${mono}}
.au-btn{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:14px;color:#e8f4ff;background:#ffffff0f;border:1px solid #ffffff1a;backdrop-filter:blur(10px)}
.au-btn.big{width:60px;height:60px;border-radius:50%;background:linear-gradient(135deg,#00d4ff,#7c3aed);border:0;box-shadow:0 8px 24px #00d4ff80}
.au-btn:active{transform:scale(.96)}
.au-vol{position:relative;width:120px;height:18px;background:#ffffff14;border-radius:9px;cursor:pointer}
.au-vol i{position:absolute;top:3px;width:4px;height:12px;border-radius:2px;background:#00d4ff22}
.au-vol i.on{background:linear-gradient(#00d4ff,#ec4899);box-shadow:0 0 8px #00d4ff99}
.cp.au,.mn.au{background:#0a0f19e8;color:#e8f4ff;border:1px solid #ffffff14;backdrop-filter:blur(24px) saturate(180%);box-shadow:0 12px 40px #0008}
.cp.au{border-radius:20px}
.cp.au .cp-title{font:700 24px Inter,sans-serif;background:linear-gradient(135deg,#fff,#00d4ff,#ec4899);background-clip:text;-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.cp.au .cp-artist{color:#a5b4c8}
.cp.au .tb,.mn.au .tb{background:#ffffff0f;border:1px solid #ffffff1a;color:#e8f4ff;border-radius:12px}
.cp.au .tb.big,.mn.au .tb.big{background:linear-gradient(135deg,#00d4ff,#7c3aed);border:0;color:#fff}
.lt .cp.au,.lt .mn.au{background:#ffffffe6;color:#0a1520}
@media (prefers-reduced-motion:reduce){.au-stage,.au-blob,.au-blob.b1,.au-blob.b2,.au-blob.b3{animation:none}}
`;
