/** Shared overlay styles, injected once. Colours follow src/render/theme.ts. */
const CSS = `
[hidden] { display: none !important; }
.kn-button { font: 600 15px system-ui, sans-serif; color: #fff; background: #1e2638;
  border: 1px solid #3a4560; border-radius: 6px; padding: 8px 14px; cursor: pointer; }
.kn-button:hover { background: #2a3550; }
.kn-button:focus-visible, .kn-seg button:focus-visible, .kn-input:focus-visible { outline: 2px solid #3b82f6; outline-offset: 2px; }
.kn-button.primary { background: #3b82f6; border-color: #3b82f6; }
.kn-button.primary:hover { background: #2f6fd8; }
.kn-corner { position: fixed; display: flex; gap: 8px; }
.kn-top-right { top: 16px; right: 16px; }
.kn-bottom-left { bottom: 16px; left: 16px; }
.kn-chip { font: 13px system-ui, sans-serif; color: #9aa3b5; background: rgba(18, 24, 38, 0.8);
  border: 1px solid #3a4560; border-radius: 6px; padding: 5px 10px; cursor: pointer; font-variant-numeric: tabular-nums; }
.kn-overlay { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
  background: rgba(5, 8, 14, 0.72); padding: 16px; }
.kn-overlay[hidden] { display: none; }
.kn-panel { color: #fff; font-family: system-ui, sans-serif; background: #121826; border: 1px solid #3a4560;
  border-radius: 10px; padding: 28px 32px; max-width: 520px; width: 100%; box-sizing: border-box; }
.kn-panel h1 { margin: 0 0 4px; font-size: 30px; }
.kn-panel .sub { margin: 0 0 20px; color: #9aa3b5; font-size: 15px; }
.kn-field { margin: 0 0 16px; }
.kn-field > span { display: block; margin-bottom: 6px; color: #9aa3b5; font-size: 13px; letter-spacing: 0.04em; text-transform: uppercase; }
.kn-seg { display: flex; flex-wrap: wrap; gap: 6px; }
.kn-seg button { font: 14px system-ui, sans-serif; color: #e8eefc; background: #1e2638; border: 1px solid #3a4560;
  border-radius: 6px; padding: 7px 12px; cursor: pointer; }
.kn-seg button[aria-pressed="true"] { border-color: #3b82f6; color: #fff; background: #1d3a6b; }
.kn-seg button:disabled { opacity: 0.45; cursor: default; }
.kn-note { color: #9aa3b5; font-size: 13px; margin-top: 6px; min-height: 1.2em; }
.kn-row { display: flex; gap: 8px; flex-wrap: wrap; }
.kn-input { font: 15px system-ui, sans-serif; color: #fff; background: #0b0e17; border: 1px solid #3a4560;
  border-radius: 6px; padding: 7px 10px; width: 12em; font-variant-numeric: tabular-nums; }
.kn-stats { border-collapse: collapse; width: 100%; font-size: 14px; font-variant-numeric: tabular-nums; margin: 4px 0 12px; }
.kn-stats th, .kn-stats td { padding: 4px 8px; text-align: right; border-bottom: 1px solid #222b3d; }
.kn-stats th:first-child, .kn-stats td:first-child { text-align: left; color: #9aa3b5; }
.kn-stats .f-player { color: #3b82f6; }
.kn-stats .f-enemy { color: #ef4444; }
.kn-chart { display: block; width: 100%; height: 140px; }
.kn-panel h1[data-result="win"] { color: #3b82f6; }
.kn-panel h1[data-result="loss"] { color: #ef4444; }
.kn-debug { position: fixed; top: 72px; left: 16px; font: 12px ui-monospace, monospace; color: #cfd6e6;
  background: rgba(11, 14, 23, 0.85); border: 1px solid #3a4560; border-radius: 6px; padding: 8px 10px; white-space: pre; pointer-events: none; }
.kn-strength { position: fixed; top: 16px; left: 50%; transform: translateX(-50%); width: min(420px, calc(100vw - 340px));
  font: 12px system-ui, sans-serif; color: #9aa3b5; font-variant-numeric: tabular-nums; }
.kn-strength-bar { display: flex; height: 8px; border-radius: 4px; overflow: hidden; background: #1e2638; }
.kn-strength-bar span { display: block; min-width: 2px; }
.kn-strength-bar .f-player { background: #3b82f6; }
.kn-strength-bar .f-enemy { background: #ef4444; }
.kn-strength-legend { display: flex; justify-content: space-between; gap: 8px; margin-top: 4px; }
.kn-strength-legend .f-player { color: #93b8f8; }
.kn-strength-legend .f-enemy { color: #f39a9a; }
.kn-speed { align-items: center; }
.kn-speed button { font-weight: 600; }
.kn-hint { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); max-width: calc(100vw - 32px);
  font: 15px system-ui, sans-serif; color: #e8eefc; background: rgba(18, 24, 38, 0.92); border: 1px solid #3a4560;
  border-radius: 8px; padding: 10px 16px; text-align: center; }
.kn-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 20px; }
.kn-goal { cursor: default; color: #e8eefc; max-width: min(320px, calc(100vw - 32px)); }
/* In a mission the top row is wider ("Mission verlassen"): the strength bar moves left, the goal to the bottom left. */
.kn-in-mission .kn-strength { left: 16px; transform: none; width: min(420px, calc(100vw - 540px)); }
.kn-advice { cursor: pointer; border-color: #f5c542; }
.kn-missions { display: flex; flex-direction: column; gap: 8px; }
.kn-mission { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px;
  border: 1px solid #222b3d; border-radius: 8px; }
.kn-mission strong { display: block; font-size: 16px; }
.kn-mission span { display: block; color: #9aa3b5; font-size: 14px; }
.kn-mission em { display: block; font-style: normal; font-size: 12px; color: #9aa3b5; margin-top: 2px; }
.kn-mission em[data-status="geschafft"] { color: #3b82f6; }
.kn-button:disabled { opacity: 0.45; cursor: default; }
.kn-log { width: 100%; height: 120px; box-sizing: border-box; font: 12px ui-monospace, monospace; color: #cfd6e6;
  background: #0b0e17; border: 1px solid #3a4560; border-radius: 6px; margin-top: 8px; }
@media (max-width: 900px) { .kn-goal { bottom: 72px; } }
`;

let injected = false;

export function injectStyle(): void {
  if (injected) return;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  injected = true;
}

export function button(label: string, onClick: () => void, className = 'kn-button'): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

/** Copies text; falls back to selecting nothing but reports failure to the caller. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
