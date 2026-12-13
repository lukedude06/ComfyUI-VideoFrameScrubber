import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const NODE_TYPE = "VideoFrameScrubber";

// ------------------------------------------------------------------ styles
const CSS = `
.vfs-root{--vfs-accent:#ff4e45;display:flex;flex-direction:column;gap:6px;width:100%;height:100%;box-sizing:border-box;padding:4px 2px;
  font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:12px;color:#e8e8ec;outline:none;user-select:none;-webkit-user-select:none}
.vfs-root:focus-visible .vfs-stage{box-shadow:0 0 0 2px #ff4e4566}
.vfs-stage{position:relative;flex:1 1 auto;min-height:150px;background:#0b0b0d;border-radius:8px;overflow:hidden;cursor:pointer}
.vfs-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.vfs-empty{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;text-align:center;padding:20px;color:#9a9aa2;line-height:1.5;font-size:13px}
.vfs-empty b{color:#e8e8ec;font-size:14px}
.vfs-badge{position:absolute;top:8px;left:8px;background:#000b;padding:3px 8px;border-radius:6px;font-variant-numeric:tabular-nums;font-size:11px;pointer-events:none}
.vfs-badge.right{left:auto;right:8px;color:#bbb}
.vfs-center{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:#000a;display:flex;align-items:center;justify-content:center;opacity:0;transform:scale(1.3);transition:opacity .45s,transform .45s;pointer-events:none}
.vfs-center.show{opacity:1;transform:scale(1);transition:none}
.vfs-center svg{width:30px;height:30px;fill:#fff}
.vfs-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.vfs-flash.go{animation:vfsflash .4s ease-out}
@keyframes vfsflash{0%{opacity:.8}100%{opacity:0}}
.vfs-toast{position:absolute;left:50%;bottom:12px;transform:translate(-50%,10px);background:#1d1d22f0;border:1px solid #ffffff26;padding:7px 12px;border-radius:8px;opacity:0;
  transition:opacity .2s,transform .2s;pointer-events:none;max-width:92%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:6}
.vfs-toast.show{opacity:1;transform:translate(-50%,0)}
.vfs-toast.err{border-color:var(--vfs-accent);color:#ffb3ae}
.vfs-timeline{position:relative;height:24px;cursor:pointer;touch-action:none;flex:0 0 auto;margin:0 7px}
.vfs-track{position:absolute;left:0;right:0;top:50%;height:5px;margin-top:-2.5px;background:#ffffff26;border-radius:3px;transition:height .12s,margin-top .12s}
.vfs-timeline:hover .vfs-track,.vfs-timeline.drag .vfs-track{height:8px;margin-top:-4px}
.vfs-buffer{position:absolute;left:0;top:0;bottom:0;background:#ffffff45;border-radius:3px;transition:width .15s}
.vfs-progress{position:absolute;left:0;top:0;bottom:0;background:var(--vfs-accent);border-radius:3px}
.vfs-hoverbar{position:absolute;left:0;top:0;bottom:0;background:#ffffff30;border-radius:3px;display:none}
.vfs-timeline:hover .vfs-hoverbar{display:block}
.vfs-markers{position:absolute;inset:0;pointer-events:none}
.vfs-marker{position:absolute;top:-5px;bottom:-5px;width:3px;margin-left:-1.5px;background:#ffd34e;border-radius:2px;box-shadow:0 0 3px #000}
.vfs-knob{position:absolute;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:var(--vfs-accent);box-shadow:0 0 0 3px #0007;transform:scale(.8);transition:transform .12s}
.vfs-timeline:hover .vfs-knob,.vfs-timeline.drag .vfs-knob{transform:scale(1.15)}
.vfs-hover{position:absolute;bottom:28px;transform:translateX(-50%);display:none;flex-direction:column;align-items:center;gap:3px;pointer-events:none;z-index:7}
.vfs-hover canvas{border:2px solid #fff;border-radius:6px;background:#000;display:block}
.vfs-hover span{background:#000d;padding:2px 7px;border-radius:4px;font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
.vfs-controls{display:flex;align-items:center;gap:2px;flex:0 0 auto}
.vfs-btn{background:transparent;border:none;color:#eee;width:30px;height:30px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;flex:0 0 auto}
.vfs-btn:hover{background:#ffffff1c}
.vfs-btn.on{color:var(--vfs-accent)}
.vfs-btn svg{width:19px;height:19px;fill:currentColor}
.vfs-time{font-variant-numeric:tabular-nums;color:#cfcfd4;margin-left:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vfs-time small{color:#8a8a92}
.vfs-spacer{flex:1}
.vfs-speed{background:#ffffff14;color:#eee;border:none;border-radius:6px;height:26px;padding:0 6px;cursor:pointer;font-size:12px;font-weight:600;min-width:44px}
.vfs-speed:hover{background:#ffffff24}
.vfs-extract{flex:0 0 auto;height:40px;border:none;border-radius:8px;background:linear-gradient(180deg,#ff6a60,#e3392f);color:#fff;font-weight:650;font-size:14px;cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:9px;box-shadow:0 2px 10px #e3392f55;transition:transform .08s,filter .15s}
.vfs-extract svg{width:19px;height:19px;fill:#fff}
.vfs-extract:hover{filter:brightness(1.08)}
.vfs-extract:active{transform:scale(.98)}
.vfs-extract:disabled{opacity:.4;cursor:not-allowed;box-shadow:none;filter:none}
.vfs-extract kbd{font-size:10px;background:#0003;border-radius:4px;padding:1px 6px;font-family:inherit;font-weight:500}
.vfs-gallery{display:flex;gap:6px;overflow-x:auto;flex:0 0 auto;padding-bottom:2px}
.vfs-gallery:empty{display:none}
.vfs-chip{position:relative;flex:0 0 auto;height:56px;min-width:40px;border-radius:6px;overflow:hidden;cursor:pointer;border:2px solid #ffffff22;background:#000}
.vfs-chip:hover{border-color:#ffd34e}
.vfs-chip img{height:100%;display:block}
.vfs-chip span{position:absolute;left:0;right:0;bottom:0;background:#000b;font-size:10px;text-align:center;padding:1px 0}
.vfs-hint{color:#7d7d86;font-size:10.5px;text-align:center;flex:0 0 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vfs-hint b{color:#a9a9b2;font-weight:600}
`;

function injectStyle() {
  if (document.getElementById("vfs-style")) return;
  const s = document.createElement("style");
  s.id = "vfs-style";
  s.textContent = CSS;
  document.head.appendChild(s);
}

const ICON = {
  play: "M8 5v14l11-7z",
  pause: "M6 5h4v14H6zM14 5h4v14h-4z",
  prev: "M6 6h2v12H6zm3.5 6 8.5 6V6z",
  next: "M16 6h2v12h-2zM6 18l8.5-6L6 6z",
  loop: "M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z",
  camera: "M9 3 7.17 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.17L15 3H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
};
const svg = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SPEEDS = [0.25, 0.5, 1, 1.5, 2];

function fmtTime(sec) {
  sec = Math.max(0, sec);
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${String(m).padStart(2, "0")}:${s.toFixed(2).padStart(5, "0")}`;
}

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

// ------------------------------------------------------------------ player
class FrameScrubber {
  constructor(node) {
    this.node = node;
    this.session = null;
    this.count = 0;
    this.fps = 24;
    this.frames = [];
    this.loaded = 0;
    this.index = 0;
    this.playing = false;
    this.speed = 1;
    this.loop = true;
    this.extracted = [];
    this.lastDrawn = null;
    this.busy = false;
    this.build();
  }

  // ---------- DOM
  build() {
    const root = (this.root = el("div", "vfs-root"));
    root.tabIndex = 0;

    // stage
    this.stage = el("div", "vfs-stage");
    this.canvas = el("canvas", "vfs-canvas");
    this.empty = el("div", "vfs-empty",
      `<b>No video loaded yet</b><span>Connect your frames to <i>images</i> (or a <i>video</i>)<br>and press <b>Run</b> — the player will appear here.</span>`);
    this.badge = el("div", "vfs-badge");
    this.badgeRight = el("div", "vfs-badge right");
    this.center = el("div", "vfs-center", svg(ICON.play));
    this.flash = el("div", "vfs-flash");
    this.toastEl = el("div", "vfs-toast");
    this.stage.append(this.canvas, this.empty, this.badge, this.badgeRight, this.center, this.flash, this.toastEl);

    // timeline
    this.timeline = el("div", "vfs-timeline");
    this.track = el("div", "vfs-track");
    this.bufferEl = el("div", "vfs-buffer");
    this.hoverBar = el("div", "vfs-hoverbar");
    this.progress = el("div", "vfs-progress");
    this.markers = el("div", "vfs-markers");
    this.knob = el("div", "vfs-knob");
    this.track.append(this.bufferEl, this.hoverBar, this.progress, this.markers, this.knob);
    this.hover = el("div", "vfs-hover");
    this.hoverCanvas = el("canvas");
    this.hoverLabel = el("span");
    this.hover.append(this.hoverCanvas, this.hoverLabel);
    this.timeline.append(this.track, this.hover);

    // controls
    const controls = el("div", "vfs-controls");
    this.playBtn = el("button", "vfs-btn", svg(ICON.play));
    this.playBtn.title = "Play / Pause (Space)";
    const prevBtn = el("button", "vfs-btn", svg(ICON.prev));
    prevBtn.title = "Previous frame (←)";
    const nextBtn = el("button", "vfs-btn", svg(ICON.next));
    nextBtn.title = "Next frame (→)";
    this.timeEl = el("div", "vfs-time");
    this.loopBtn = el("button", "vfs-btn on", svg(ICON.loop));
    this.loopBtn.title = "Loop playback (L)";
    this.speedBtn = el("button", "vfs-speed", "1x");
    this.speedBtn.title = "Playback speed (click to change)";
    controls.append(this.playBtn, prevBtn, nextBtn, this.timeEl, el("div", "vfs-spacer"), this.speedBtn, this.loopBtn);

    // extract
    this.extractBtn = el("button", "vfs-extract", `${svg(ICON.camera)}<span>Extract Frame</span><kbd>E</kbd>`);
    this.extractBtn.title = "Save the frame you are looking at to the output folder";
    this.gallery = el("div", "vfs-gallery");
    this.hint = el("div", "vfs-hint",
      `<b>Drag</b> the bar · <b>Space</b> play · <b>← →</b> frame · <b>Shift</b> ±10 · <b>Wheel</b> on bar · <b>E</b> extract`);

    root.append(this.stage, this.timeline, controls, this.extractBtn, this.gallery, this.hint);

    // ---------- events
    const stop = (e) => e.stopPropagation();
    root.addEventListener("pointerdown", (e) => { stop(e); root.focus({ preventScroll: true }); });
    root.addEventListener("keydown", (e) => this.onKey(e));
    root.addEventListener("contextmenu", stop);

    this.stage.addEventListener("click", () => { if (this.count) this.toggle(true); });
    this.playBtn.addEventListener("click", () => this.toggle());
    prevBtn.addEventListener("click", () => this.step(-1));
    nextBtn.addEventListener("click", () => this.step(1));
    this.loopBtn.addEventListener("click", () => this.setLoop(!this.loop));
    this.speedBtn.addEventListener("click", () => {
      const i = (SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length;
      this.speed = SPEEDS[i];
      this.speedBtn.textContent = `${this.speed}x`;
    });
    this.extractBtn.addEventListener("click", () => this.extract());

    // timeline scrubbing
    this.timeline.addEventListener("pointerdown", (e) => {
      if (!this.count || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      this.wasPlaying = this.playing;
      this.pause();
      this.dragging = true;
      this.timeline.classList.add("drag");
      this.timeline.setPointerCapture(e.pointerId);
      this.seekFromEvent(e);
    });
    this.timeline.addEventListener("pointermove", (e) => {
      if (!this.count) return;
      this.showHover(e);
      if (this.dragging) this.seekFromEvent(e);
    });
    const endDrag = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      this.timeline.classList.remove("drag");
      try { this.timeline.releasePointerCapture(e.pointerId); } catch {}
      this.syncWidget();
      if (this.wasPlaying) this.play();
    };
    this.timeline.addEventListener("pointerup", endDrag);
    this.timeline.addEventListener("pointercancel", endDrag);
    this.timeline.addEventListener("pointerleave", () => { if (!this.dragging) this.hover.style.display = "none"; });
    this.timeline.addEventListener("wheel", (e) => {
      if (!this.count) return;
      e.preventDefault();
      e.stopPropagation();
      this.step((e.deltaY || e.deltaX) > 0 ? 1 : -1);
    }, { passive: false });

    this.resizeObs = new ResizeObserver(() => this.draw());
    this.resizeObs.observe(this.stage);

    this.updateUI();
  }

  // ---------- loading
  frameURL(i) {
    const name = `${this.info.prefix}${String(i).padStart(5, "0")}.jpg`;
    return api.apiURL(`/view?filename=${encodeURIComponent(name)}&type=temp&subfolder=${encodeURIComponent(this.info.subfolder)}`);
  }

  load(info, { restore = false } = {}) {
    this.pause();
    this.info = info;
    this.session = info.session;
    this.count = info.count;
    this.fps = info.fps || 24;
    this.frames = new Array(this.count);
    this.loaded = 0;
    this.failed = false;
    this.lastDrawn = null;
    if (!restore) {
      this.extracted = [];
      this.gallery.innerHTML = "";
    }
    const wanted = restore ? info.index ?? 0 : Number(this.widget("frame_index")?.value ?? 0);
    this.index = clamp(wanted | 0, 0, this.count - 1);
    this.empty.style.display = "none";
    this.renderMarkers();
    this.updateUI();
    this.persist();

    // Load the current frame first, then everything else in order (a few at a time).
    const order = [this.index];
    for (let i = 0; i < this.count; i++) if (i !== this.index) order.push(i);
    const token = this.session;
    let p = 0;
    const next = () => {
      if (token !== this.session || p >= order.length) return;
      const i = order[p++];
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (token !== this.session) return;
        img._ok = true;
        this.loaded++;
        this.bufferEl.style.width = `${(this.loaded / this.count) * 100}%`;
        if (i === this.index || !this.lastDrawn) this.draw();
        next();
      };
      img.onerror = () => {
        if (token !== this.session) return;
        if (this.loaded === 0 && !this.failed) {
          this.failed = true;
          this.empty.innerHTML = `<b>Frames are no longer available</b><span>ComfyUI was restarted or the temp folder was cleared.<br>Press <b>Run</b> again to reload the video.</span>`;
          this.empty.style.display = "flex";
          this.updateUI();
        }
        next();
      };
      img.src = this.frameURL(i);
      this.frames[i] = img;
    };
    for (let k = 0; k < 6; k++) next();
  }

  // ---------- drawing
  draw() {
    const c = this.canvas;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(c.clientWidth * dpr));
    const h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0b0b0d";
    ctx.fillRect(0, 0, w, h);
    let img = this.frames[this.index];
    if (!img || !img._ok) img = this.lastDrawn;
    if (!img) return;
    this.lastDrawn = img;
    const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  updateUI() {
    const has = this.count > 0 && !this.failed;
    const ratio = this.count > 1 ? this.index / (this.count - 1) : 0;
    this.progress.style.width = `${ratio * 100}%`;
    this.knob.style.left = `${ratio * 100}%`;
    this.knob.style.display = has ? "" : "none";
    this.extractBtn.disabled = !has || this.busy;
    this.badge.style.display = has ? "" : "none";
    this.badgeRight.style.display = has ? "" : "none";
    if (has) {
      this.badge.textContent = `Frame ${this.index} / ${this.count - 1}`;
      this.badgeRight.textContent = `${this.info.width}×${this.info.height} · ${+this.fps.toFixed(2)} fps`;
      const total = this.count / this.fps;
      this.timeEl.innerHTML = `${fmtTime(this.index / this.fps)} <small>/ ${fmtTime(total)}</small>`;
    } else {
      this.timeEl.innerHTML = `<small>--:--.-- / --:--.--</small>`;
    }
    this.playBtn.innerHTML = svg(this.playing ? ICON.pause : ICON.play);
  }

  // ---------- navigation
  setIndex(i, { sync = true } = {}) {
    if (!this.count) return;
    i = clamp(Math.round(i), 0, this.count - 1);
    if (i === this.index && this.lastDrawn) return;
    this.index = i;
    this.draw();
    this.updateUI();
    if (sync && !this.playing && !this.dragging) this.syncWidget();
  }

  step(d) {
    if (!this.count) return;
    this.pause();
    let i = this.index + d;
    if (this.loop) i = ((i % this.count) + this.count) % this.count;
    this.setIndex(i);
  }

  ratioFromEvent(e) {
    const r = this.track.getBoundingClientRect();
    return clamp((e.clientX - r.left) / r.width, 0, 1);
  }

  seekFromEvent(e) {
    this.setIndex(this.ratioFromEvent(e) * (this.count - 1));
  }

  showHover(e) {
    const ratio = this.ratioFromEvent(e);
    const i = Math.round(ratio * (this.count - 1));
    const x = ratio * this.timeline.clientWidth;
    this.hoverBar.style.width = `${ratio * 100}%`;
    this.hover.style.display = "flex";
    const half = 85;
    this.hover.style.left = `${clamp(x, half - 7, this.timeline.clientWidth - half + 7)}px`;
    this.hoverLabel.textContent = `Frame ${i} · ${fmtTime(i / this.fps)}`;

    const img = this.frames[i];
    const aspect = this.info.height / this.info.width;
    let tw = 160, th = Math.round(160 * aspect);
    if (th > 110) { th = 110; tw = Math.round(110 / aspect); }
    const c = this.hoverCanvas;
    if (c.width !== tw || c.height !== th) { c.width = tw; c.height = th; }
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, tw, th);
    if (img && img._ok) ctx.drawImage(img, 0, 0, tw, th);
  }

  // ---------- playback
  play() {
    if (!this.count || this.playing || this.failed) return;
    if (!this.loop && this.index >= this.count - 1) this.index = 0;
    this.playing = true;
    this.acc = 0;
    this.last = null;
    this.updateUI();
    const tick = (t) => {
      if (!this.playing) return;
      if (this.last != null) this.acc += ((t - this.last) / 1000) * this.fps * this.speed;
      this.last = t;
      const steps = Math.floor(this.acc);
      if (steps > 0) {
        this.acc -= steps;
        let n = this.index + steps;
        if (n >= this.count) {
          if (this.loop) n %= this.count;
          else { n = this.count - 1; this.setIndex(n, { sync: false }); this.pause(); return; }
        }
        this.setIndex(n, { sync: false });
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.updateUI();
    this.syncWidget();
  }

  toggle(showCenter = false) {
    if (!this.count) return;
    this.playing ? this.pause() : this.play();
    if (showCenter) {
      this.center.innerHTML = svg(this.playing ? ICON.play : ICON.pause);
      this.center.classList.add("show");
      requestAnimationFrame(() => requestAnimationFrame(() => this.center.classList.remove("show")));
    }
  }

  setLoop(v) {
    this.loop = v;
    this.loopBtn.classList.toggle("on", v);
  }

  onKey(e) {
    const k = e.key;
    let handled = true;
    if (k === " " || k === "k" || k === "K") this.toggle(true);
    else if (k === "ArrowLeft" || k === ",") this.step(e.shiftKey ? -10 : -1);
    else if (k === "ArrowRight" || k === ".") this.step(e.shiftKey ? 10 : 1);
    else if (k === "Home") { this.pause(); this.setIndex(0); }
    else if (k === "End") { this.pause(); this.setIndex(this.count - 1); }
    else if (k === "e" || k === "E" || k === "Enter") this.extract();
    else if (k === "l" || k === "L") this.setLoop(!this.loop);
    else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }

  // ---------- extraction
  async extract() {
    if (!this.count || this.busy || this.failed) return;
    this.pause();
    const frame = this.index;
    this.busy = true;
    this.updateUI();
    this.flash.classList.remove("go");
    void this.flash.offsetWidth;
    this.flash.classList.add("go");
    try {
      const res = await api.fetchApi("/frame_scrubber/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session: this.session,
          frame,
          filename_prefix: this.widget("filename_prefix")?.value,
        }),
      });
      let data = {};
      try { data = await res.json(); } catch {}
      if (!res.ok) throw new Error(data.error || `Server returned ${res.status}`);
      this.extracted.push({ frame, filename: data.filename, subfolder: data.subfolder });
      this.addChip(this.extracted[this.extracted.length - 1]);
      this.renderMarkers();
      this.persist();
      this.toast(`✓ Saved frame ${frame} → ${data.relative_path || data.filename}`);
    } catch (err) {
      this.toast(String(err.message || err), true);
    } finally {
      this.busy = false;
      this.updateUI();
    }
  }

  addChip(item) {
    const chip = el("div", "vfs-chip");
    const img = el("img");
    img.src = api.apiURL(`/view?filename=${encodeURIComponent(item.filename)}&type=output&subfolder=${encodeURIComponent(item.subfolder || "")}`);
    img.draggable = false;
    chip.title = `${item.subfolder ? item.subfolder + "/" : ""}${item.filename}\nClick: jump to frame ${item.frame} · Double-click: open image`;
    chip.append(img, el("span", null, `#${item.frame}`));
    chip.addEventListener("click", () => { this.pause(); this.setIndex(item.frame); });
    chip.addEventListener("dblclick", () => window.open(img.src, "_blank"));
    this.gallery.append(chip);
    this.gallery.scrollLeft = this.gallery.scrollWidth;
  }

  renderMarkers() {
    this.markers.innerHTML = "";
    if (this.count < 2) return;
    for (const f of new Set(this.extracted.map((x) => x.frame))) {
      const m = el("div", "vfs-marker");
      m.style.left = `${(f / (this.count - 1)) * 100}%`;
      this.markers.append(m);
    }
  }

  toast(msg, isErr = false) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.toggle("err", isErr);
    this.toastEl.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove("show"), isErr ? 4500 : 2600);
  }

  // ---------- node integration
  widget(name) {
    return this.node.widgets?.find((w) => w.name === name);
  }

  syncWidget() {
    const w = this.widget("frame_index");
    if (w && this.count && w.value !== this.index) {
      w.value = this.index;
      this.node.setDirtyCanvas?.(true, false);
    }
    this.persist();
  }

  persist() {
    if (!this.info) return;
    this.node.properties = this.node.properties || {};
    this.node.properties.vfs_state = {
      info: { ...this.info, index: this.index },
      extracted: this.extracted,
    };
  }

  restore(state) {
    if (!state?.info) return;
    this.extracted = state.extracted || [];
    this.gallery.innerHTML = "";
    this.extracted.forEach((x) => this.addChip(x));
    this.load(state.info, { restore: true });
  }

  destroy() {
    this.pause();
    this.session = null;
    this.resizeObs?.disconnect();
  }
}

// ------------------------------------------------------------------ registration
app.registerExtension({
  name: "comfy.VideoFrameScrubber",

  async beforeRegisterNodeDef(nodeType, nodeData) {
    if (nodeData.name !== NODE_TYPE) return;
    injectStyle();

    const onNodeCreated = nodeType.prototype.onNodeCreated;
    nodeType.prototype.onNodeCreated = function () {
      const r = onNodeCreated?.apply(this, arguments);
      const scrubber = (this.vfs = new FrameScrubber(this));
      this.addDOMWidget("frame_scrubber", "vfs_player", scrubber.root, {
        serialize: false,
        hideOnZoom: false,
        getMinHeight: () => 400,
      });

      // Typing a number into frame_index moves the scrubber too.
      const fw = scrubber.widget("frame_index");
      if (fw) {
        const cb = fw.callback;
        fw.callback = function (v) {
          const res = cb?.apply(this, arguments);
          if (scrubber.count && !scrubber.playing) scrubber.setIndex(Number(v), { sync: false });
          return res;
        };
      }
      const fpsW = scrubber.widget("fps");
      if (fpsW) {
        const cb = fpsW.callback;
        fpsW.callback = function (v) {
          const res = cb?.apply(this, arguments);
          if (scrubber.info && !scrubber.info.fromVideo) { scrubber.fps = Number(v) || 24; scrubber.updateUI(); }
          return res;
        };
      }

      this.setSize([Math.max(this.size[0], 560), Math.max(this.size[1], 680)]);
      return r;
    };

    const onExecuted = nodeType.prototype.onExecuted;
    nodeType.prototype.onExecuted = function (message) {
      onExecuted?.apply(this, arguments);
      const info = message?.frame_scrubber?.[0];
      if (info && this.vfs) this.vfs.load(info);
    };

    const onConfigure = nodeType.prototype.onConfigure;
    nodeType.prototype.onConfigure = function () {
      const r = onConfigure?.apply(this, arguments);
      const state = this.properties?.vfs_state;
      if (state && this.vfs) setTimeout(() => this.vfs.restore(state), 0);
      return r;
    };

    const onRemoved = nodeType.prototype.onRemoved;
    nodeType.prototype.onRemoved = function () {
      this.vfs?.destroy();
      return onRemoved?.apply(this, arguments);
    };
  },
});
