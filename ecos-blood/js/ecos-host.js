// Host mínimo: carga ecos.wasm (zero-import), rAF, teclado, beep Web Audio, BWGL→WebGL2.
import { applyGpu } from "./ecos-gl.js";

const KEY_MAP = {
  KeyW: 1, KeyA: 2, KeyS: 3, KeyD: 4,
  ArrowUp: 5, ArrowDown: 6, ArrowLeft: 7, ArrowRight: 8,
  ShiftLeft: 9, ShiftRight: 9,
  Space: 10, KeyE: 11, Enter: 12, Escape: 13,
};

const canvas = document.getElementById("gl");
const hudEl = document.getElementById("hud");
const statusEl = document.getElementById("status");

function setStatus(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function decodeHud(ex, handle, ptr, cap) {
  const n = ex.ecos_hud(handle, ptr, cap) >>> 0;
  if (!n) return "";
  return new TextDecoder().decode(new Uint8Array(ex.memory.buffer, ptr, n));
}

function playBeep(ex, handle, ptr, cap) {
  const n = ex.ecos_take_beep(handle, ptr, cap) >>> 0;
  if (n < 3) return;
  const view = new Float32Array(ex.memory.buffer, ptr, 3);
  const freq = view[0];
  const dur = view[1];
  const gain = view[2];
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!playBeep.ctx) playBeep.ctx = new AC();
    const ctx = playBeep.ctx;
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(ctx.destination);
    const t0 = ctx.currentTime;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + Math.max(0.02, dur));
    osc.start(t0);
    osc.stop(t0 + Math.max(0.02, dur) + 0.02);
  } catch (_) { /* audio opcional */ }
}

async function main() {
  setStatus("Cargando WASM…");
  const url = new URL("../dist/ecos.wasm", import.meta.url);
  const res = await fetch(url);
  if (!res.ok) throw new Error("No se pudo cargar ecos.wasm (" + res.status + ")");
  const buf = await res.arrayBuffer();
  const mod = await WebAssembly.compile(buf);
  const imports = WebAssembly.Module.imports(mod);
  if (imports.length) throw new Error("WASM inesperado: " + imports.length + " imports");
  // instantiate(Module) → Instance; instantiate(ArrayBuffer) → {module, instance}.
  const instOrResult = await WebAssembly.instantiate(mod, {});
  const instance = instOrResult instanceof WebAssembly.Instance
    ? instOrResult
    : instOrResult.instance;
  const ex = instance.exports;
  if (ex.__wasm_call_ctors) ex.__wasm_call_ctors();

  const handle = ex.ecos_boot();
  // Frames con terreno + varias mallas superan 256 KiB; si el primer intento
  // falla y el motor ya marcó gpu_ready, se pierden los create_program.
  let outCap = 2 * 1024 * 1024;
  let outPtr = ex.blood_alloc(outCap, 16) >>> 0;
  let beepPtr = ex.blood_alloc(16, 8) >>> 0;
  let hudPtr = ex.blood_alloc(512, 16) >>> 0;

  const onKey = (ev, down) => {
    const code = KEY_MAP[ev.code];
    if (!code) return;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(ev.code)) {
      ev.preventDefault();
    }
    ex.ecos_key(handle, code, down ? 1 : 0);
  };
  window.addEventListener("keydown", (e) => onKey(e, true));
  window.addEventListener("keyup", (e) => onKey(e, false));

  const sendPtr = (kind, e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left);
    const y = (e.clientY - rect.top);
    ex.ecos_pointer(handle, kind, x, y, e.pointerId >>> 0);
  };
  canvas.addEventListener("pointerdown", (e) => { canvas.focus(); sendPtr(1, e); });
  canvas.addEventListener("pointerup", (e) => sendPtr(2, e));
  canvas.addEventListener("pointermove", (e) => sendPtr(0, e));

  let last = performance.now();
  let frames = 0;
  setStatus("Corriendo (stub: cubo lit)");

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || window.innerWidth;
    const cssH = canvas.clientHeight || window.innerHeight;

    let need = ex.ecos_frame(handle, dt, cssW, cssH, dpr, outPtr, outCap) >>> 0;
    if (need > outCap) {
      ex.blood_free(outPtr, outCap);
      outCap = Math.max(need, outCap * 2);
      outPtr = ex.blood_alloc(outCap, 16) >>> 0;
      need = ex.ecos_frame(handle, dt, cssW, cssH, dpr, outPtr, outCap) >>> 0;
    }
    if (need > 0 && need <= outCap) {
      const bytes = new Uint8Array(ex.memory.buffer, outPtr, need);
      applyGpu(canvas, bytes);
    }

    playBeep(ex, handle, beepPtr, 16);
    const hud = decodeHud(ex, handle, hudPtr, 512);
    if (hudEl && hud) hudEl.textContent = hud;

    frames++;
    if (frames === 1) setStatus("OK — WebGL2 + Blood WASM");
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.addEventListener("beforeunload", () => {
    try { ex.ecos_free(handle); } catch (_) {}
  });
}

main().catch((err) => {
  console.error(err);
  setStatus("Error: " + (err && err.message ? err.message : String(err)));
});
