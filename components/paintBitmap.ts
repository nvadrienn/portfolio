export type Point = { x: number; y: number };
export type Box = Point & { w: number; h: number };
export type Ctx = CanvasRenderingContext2D;
export const palette = [
  '000000',
  '808080',
  '800000',
  '808000',
  '008000',
  '008080',
  '000080',
  '800080',
  '808040',
  '004040',
  '0080ff',
  '004080',
  '4000ff',
  '804000',
  'ffffff',
  'c0c0c0',
  'ff0000',
  'ffff00',
  '00ff00',
  '00ffff',
  '0000ff',
  'ff00ff',
  'ffff80',
  '00ff80',
  '80ffff',
  '8080ff',
  'ff0080',
  'ff8040',
].map((v) => '#' + v);

export function box(a: Point, b: Point): Box {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 };
}
export function inside(p: Point, b: Box) {
  return p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h;
}
export function bitmap(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
export function snapshot(ctx: Ctx) {
  return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
}
export function colorAt(ctx: Ctx, p: Point) {
  return (
    '#' +
    Array.from(ctx.getImageData(p.x, p.y, 1, 1).data.slice(0, 3), (n) => n.toString(16).padStart(2, '0')).join('')
  );
}
export function flood(ctx: Ctx, p: Point, color: string) {
  const image = snapshot(ctx),
    { width: w, height: h } = image;
  const pixels = new Uint32Array(image.data.buffer);
  const first = p.y * w + p.x,
    old = pixels[first];
  const rgb = parseInt(color.slice(1), 16);
  const fill = new Uint32Array(Uint8Array.of(rgb >> 16, rgb >> 8, rgb, 255).buffer)[0];
  if (old === fill) return;
  const stack = new Uint32Array(w * h);
  let count = 0;
  function add(i: number) {
    if (pixels[i] === old) {
      pixels[i] = fill;
      stack[count++] = i;
    }
  }
  add(first);
  while (count) {
    const i = stack[--count];
    if (i % w) add(i - 1);
    if (i % w !== w - 1) add(i + 1);
    if (i >= w) add(i - w);
    if (i < w * (h - 1)) add(i + w);
  }
  ctx.putImageData(image, 0, 0);
}
export function stroke(ctx: Ctx, a: Point, b: Point, size: number, tip: string) {
  const steps = Math.max(1, Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(a.x + ((b.x - a.x) * i) / steps),
      y = Math.round(a.y + ((b.y - a.y) * i) / steps);
    if (size === 1 || tip === 'square') ctx.fillRect(x - (size >> 1), y - (size >> 1), size, size);
    else
      for (let j = 0; j < size; j++) {
        const v = j - (size >> 1);
        if (tip === 'round') {
          const r = Math.floor(Math.sqrt((size / 2) ** 2 - v * v));
          ctx.fillRect(x - r, y + v, r * 2 + 1, 1);
        } else ctx.fillRect(x + (tip === 'slash' ? -v : v), y + v, 2, 1);
      }
  }
}
export function spray(ctx: Ctx, p: Point, r: number) {
  for (let i = 0; i < r; i++) {
    const angle = Math.random() * Math.PI * 2,
      d = Math.sqrt(Math.random()) * r;
    ctx.fillRect(Math.round(p.x + d * Math.cos(angle)), Math.round(p.y + d * Math.sin(angle)), 1, 1);
  }
}
export function bmp(ctx: Ctx) {
  const { width: w, height: h, data } = snapshot(ctx);
  const stride = (w * 3 + 3) & ~3;
  const bytes = new Uint8Array(54 + stride * h),
    v = new DataView(bytes.buffer);
  bytes.set([66, 77]);
  v.setUint32(2, bytes.length, true);
  v.setUint32(10, 54, true);
  v.setUint32(14, 40, true);
  v.setUint32(18, w, true);
  v.setUint32(22, h, true);
  v.setUint16(26, 1, true);
  v.setUint16(28, 24, true);
  v.setUint32(34, h * stride, true);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const src = (y * w + x) * 4,
        dst = 54 + (h - 1 - y) * stride + x * 3;
      bytes[dst] = data[src + 2];
      bytes[dst + 1] = data[src + 1];
      bytes[dst + 2] = data[src];
    }
  return new Blob([bytes], { type: 'image/bmp' });
}
