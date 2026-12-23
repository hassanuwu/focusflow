// The drops on the window. Each one is drawn as a small lens into a canvas: red and green say
// which way the glass bends there. The shader in scene.ts reads it and bends the lights.

type Drop = { x: number; y: number; r: number; speed: number; wait: number; trailAt: number; full: number };

const SPRITE = 64;

function lensSprite(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SPRITE;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(SPRITE, SPRITE);
  for (let py = 0; py < SPRITE; py++) {
    for (let px = 0; px < SPRITE; px++) {
      const x = ((px + 0.5) / SPRITE) * 2 - 1;
      const y = ((py + 0.5) / SPRITE) * 2 - 1;
      const r = Math.hypot(x, y);
      const i = (py * SPRITE + px) * 4;
      image.data[i] = 127.5 + 127.5 * x;
      image.data[i + 1] = 127.5 + 127.5 * y;
      image.data[i + 2] = 255;
      image.data[i + 3] = 255 * Math.min(1, Math.max(0, (1 - r) * 5));
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

export class Rain {
  readonly canvas = document.createElement("canvas");
  /** 0 is a dry evening with a few old drops, 1 is steady rain. */
  intensity = 0;
  private readonly context = this.canvas.getContext("2d")!;
  private readonly sprite = lensSprite();
  private drops: Drop[] = [];
  private debt = 0;

  resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.drops = [];
    const count = Math.round((width * height) / 6500);
    for (let i = 0; i < count; i++) this.add(Math.random() * width, Math.random() * height, this.size() * 0.8);
    // These have been on the glass for a while, so they do not grow in.
    for (const drop of this.drops) drop.r = drop.full;
  }

  /** Mostly fine drops, a few big ones. */
  private size() {
    return 1.8 + Math.pow(Math.random(), 3.2) * 13;
  }

  private add(x: number, y: number, full: number) {
    this.drops.push({ x, y, r: 0.4, full, speed: 0, wait: Math.random() * 2, trailAt: y });
  }

  step(seconds: number) {
    const { width, height } = this.canvas;
    this.debt += seconds * this.intensity * (width * height) / 14000;
    while (this.debt > 1) {
      this.debt -= 1;
      this.add(Math.random() * width, Math.random() * height, this.size());
    }

    const born: [number, number, number][] = [];
    for (const drop of this.drops) {
      if (drop.r < drop.full) drop.r = Math.min(drop.full, drop.r + seconds * 14);
      const heavy = drop.r > 9.5;
      if (!heavy) continue;
      // Heavy drops stick, let go, run and stick again.
      drop.wait -= seconds;
      if (drop.wait < 0) {
        drop.speed = Math.random() < 0.3 ? 0 : 30 + Math.random() * 190;
        drop.wait = 0.2 + Math.random() * 0.9;
      }
      drop.y += drop.speed * seconds;
      if (drop.y - drop.trailAt > 14 + Math.random() * 22) {
        born.push([drop.x + (Math.random() - 0.5) * 2, drop.y - drop.r * 1.6, 1.2 + Math.random() * 2.6]);
        drop.trailAt = drop.y;
        drop.full *= 0.985;
        drop.r *= 0.985;
      }
      if (drop.speed === 0) continue;
      for (const other of this.drops) {
        if (other === drop || other.r <= 0 || other.r > drop.r) continue;
        if (Math.abs(other.x - drop.x) < drop.r + other.r * 0.5 && Math.abs(other.y - drop.y) < drop.r + other.r) {
          drop.full = Math.min(16, Math.cbrt(drop.full ** 3 + other.r ** 3));
          drop.x += (other.x - drop.x) * 0.12;
          other.r = -1;
        }
      }
    }
    for (const [x, y, full] of born) this.add(x, y, full);
    const most = Math.round((width * height) / 900);
    this.drops = this.drops.filter((drop) => drop.r > 0 && drop.y - drop.r < height);
    if (this.drops.length > most) this.drops.splice(0, this.drops.length - most);
  }

  draw() {
    const { context, canvas } = this;
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const { x, y, r, speed } of this.drops) {
      const long = r > 9.5 ? 1.25 + speed / 500 : 1.05;
      context.drawImage(this.sprite, x - r, y - r * long, r * 2, r * 2 * long);
    }
  }
}
