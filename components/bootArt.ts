// A deterministic, low-colour sky. Keep it separate from the 4:3 logo so
// widescreen displays and portrait phones never crop the lettering.
export function drawSky(canvas: HTMLCanvasElement) {
  const w = (canvas.width = 800),
    h = (canvas.height = 480);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  let seed = 95;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const field = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let a = x - i,
      b = y - j;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    const k = (i + j * 256) & 65535;
    return (
      (field[k] * (1 - a) + field[(k + 1) & 65535] * a) * (1 - b) +
      (field[(k + 256) & 65535] * (1 - a) + field[(k + 257) & 65535] * a) * b
    );
  }
  const clouds = [
    [160, 59, 180, 102, 1.3],
    [22, 210, 118, 67, 0.68],
    [335, 267, 158, 53, 0.6],
    [551, 250, 151, 46, 0.68],
    [776, 76, 110, 90, 0.9],
    [677, 470, 167, 56, 0.56],
    [255, 414, 90, 32, 0.22],
  ];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const n =
        noise(x / 81, y / 69) +
        noise(x / 34, y / 29) * 0.52 +
        noise(x / 14, y / 11) * 0.29 +
        noise(x / 6, y / 5) * 0.14 +
        noise(x / 3, y / 2) * 0.07;
      let amount = 0;
      for (const [cx, cy, rx, ry, f] of clouds) {
        const u = (x - cx) / rx,
          v = (y - cy) / ry;
        amount += f * Math.exp(-u * u - v * v);
      }
      const cloud = Math.min(1, Math.max(0, amount + (n * 0.57 - 0.07) * Math.min(1, amount * 3)));
      const grain = (rand() - 0.5) * 5;
      const k = (y * w + x) * 4;
      const shade = 120 + y * 0.014 + 9 * n;
      img.data[k] = Math.round((shade + (247 - shade) * cloud + grain) / 4) * 4;
      img.data[k + 1] = Math.round((174 + 7 * n + 74 * cloud + grain) / 4) * 4;
      img.data[k + 2] = Math.round((215 + 5 * n + 35 * cloud + grain) / 4) * 4;
      img.data[k + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
}

export function drawBootLogo(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!;
  canvas.width = 640;
  canvas.height = 480;
  // Map rows along the rippling top and bottom edges of the supplied flag.
  function vertex(u: number, v: number) {
    const x = 346 + u * 114 - v * 63;
    const y = 130 + 43 * u + 157 * v - 14 * Math.sin(Math.PI * u);
    return [x, y] as const;
  }
  function tile(left: number, top: number, right: number, bottom: number, paint: string | CanvasGradient) {
    c.beginPath();
    for (let i = 0; i <= 16; i++) c.lineTo(...vertex(left + ((right - left) * i) / 16, top));
    for (let i = 16; i >= 0; i--) c.lineTo(...vertex(left + ((right - left) * i) / 16, bottom));
    c.closePath();
    c.fillStyle = paint;
    c.fill();
  }
  c.shadowColor = 'rgba(0,0,0,.55)';
  c.shadowBlur = 9;
  c.shadowOffsetY = 9;
  tile(0, 0, 1, 1, 'black');
  c.shadowColor = 'transparent';
  const panes = ['#ee7126', '#64aa3d', '#477ab6', '#ffd228'];
  for (let i = 0; i < 4; i++) {
    const u = i % 2 ? 0.54 : 0.04,
      v = i < 2 ? 0.13 : 0.54;
    const [x, y] = vertex(u + 0.14, v + 0.19);
    const g = c.createRadialGradient(x, y, 2, x, y, 51);
    g.addColorStop(0, ['#ffa366', '#b8d99f', '#91b8dc', '#fff188'][i]);
    g.addColorStop(1, panes[i]);
    tile(u, v, u + 0.34, v + 0.3, g);
  }
  // The stream of coloured pixels is part of the silhouette, not a moving flag.
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 6; col++) {
      const frac = r / 7;
      const x = 343 - 63 * frac - col * 23;
      const y = 130 + 157 * frac - 44 * (col / 5) ** 2;
      const length = 22 - col * 2.35;
      const height = 21 - col * 2.6;
      const slope = col * 2.1;
      const dark = r === 0 || r === 3 || r === 6 || col === 0 || (col === 3 && r === 5);
      c.fillStyle = dark ? '#030406' : r < 3 ? '#ed7431' : '#407ab8';
      c.shadowColor = 'rgba(0,0,0,.28)';
      c.shadowBlur = 5;
      c.shadowOffsetY = 5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - length, y - slope * 0.35);
      c.lineTo(x - length - height * 0.4, y + height - slope * 0.35);
      c.lineTo(x - height * 0.4, y + height);
      c.closePath();
      c.fill();
    }
  c.shadowColor = 'transparent';
  function word(
    value: string,
    x: number,
    y: number,
    width: number,
    font: string,
    fill: string,
    spacing: number,
    stroke = 0,
  ) {
    c.save();
    c.font = font;
    c.fillStyle = fill;
    c.strokeStyle = fill;
    c.lineWidth = stroke;
    const chars = [...value],
      length = chars.reduce((n, ch) => n + c.measureText(ch).width + spacing, 0) - spacing;
    c.translate(x, y);
    c.scale(width / length, 1);
    let offset = 0;
    for (const ch of chars) {
      c.fillText(ch, offset, 0);
      if (stroke) c.strokeText(ch, offset, 0);
      offset += c.measureText(ch).width + spacing;
    }
    c.restore();
  }
  word("Adrien's", 101, 352, 180, '41px Arial', 'white', -2);
  word('Windows', 130, 406, 320, 'bold 74px Arial', 'black', -6, 2.3);
  word('95', 452, 406, 89, '78px Arial', 'white', -7);
  word('®', 446, 371, 9, 'bold 12px Arial', 'black', 0);
}
