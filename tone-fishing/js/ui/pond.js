// A strip of water with fish (DOM elements) swimming left and right.
// Each fish is flipped so it always faces the way it swims.

export class Pond {
  /** @param host element with position:relative; fish are absolutely positioned inside */
  constructor(host) {
    this.host = host;
    this.fish = [];
    this.running = false;
    this.last = 0;
    this.tick = this.tick.bind(this);
  }

  /**
   * Add a fish element. opts: { lane 0..1 (vertical position), speed px/s, x 0..1 }
   * The element's first child is the picture that gets flipped.
   */
  add(el, { lane = Math.random(), speed = 30 + Math.random() * 25, x = Math.random() } = {}) {
    el.classList.add('pond-fish');
    this.host.appendChild(el);
    const f = { el, lane, speed, x, dir: Math.random() < 0.5 ? -1 : 1, phase: Math.random() * 6.28, pause: 0, frozen: false };
    this.fish.push(f);
    // A fish holds still under the pointer, so it is easy to click
    el.addEventListener('pointerenter', () => { f.hover = true; });
    el.addEventListener('pointerleave', () => { f.hover = false; });
    this.place(f, 0);
    return f;
  }

  clear() {
    for (const f of this.fish) f.el.remove();
    this.fish = [];
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.tick);
  }

  stop() { this.running = false; }

  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    for (const f of this.fish) this.place(f, dt);
    requestAnimationFrame(this.tick);
  }

  place(f, dt) {
    const W = this.host.clientWidth, H = this.host.clientHeight;
    const w = f.el.offsetWidth || 80, h = f.el.offsetHeight || 50;
    const span = Math.max(1, W - w);
    if (!f.frozen && !f.hover && dt) {
      if (f.pause > 0) f.pause -= dt;
      else {
        f.x += (f.dir * f.speed * dt) / span;
        if (f.x > 1) { f.x = 1; f.dir = -1; }
        if (f.x < 0) { f.x = 0; f.dir = 1; }
        if (Math.random() < dt * 0.12) f.dir *= -1;           // turn now and then
        if (Math.random() < dt * 0.08) f.pause = 0.6 + Math.random(); // rest a little
      }
      f.phase += dt * 2.2;
    }
    const y = f.lane * Math.max(0, H - h) + Math.sin(f.phase) * 4;
    f.el.style.transform = `translate(${(f.x * span).toFixed(1)}px, ${y.toFixed(1)}px)`;
    const pic = f.el.firstElementChild;
    if (pic) pic.style.transform = `scaleX(${f.dir})`;
  }
}
