let studioPending = false;
function drawStudio(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1e1452';
  ctx.fillRect(0, 0, 1000, 640);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = '#ff94ac';
    ctx.fillRect((i * 173) % 1000, (i * 103) % 300, 4, 4);
  }
  ctx.fillStyle = '#ffbb68';
  ctx.beginPath();
  ctx.arc(500, 310, 150, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 50; i++) {
    const h = 80 + ((i * 147) % 220);
    ctx.fillStyle = '#090827';
    ctx.fillRect(i * 20, 600 - h, 20, h);
    ctx.fillStyle = '#27e8bb';
    ctx.fillRect(i * 20, 600 - h, 16, 8);
  }
  ctx.fillStyle = '#ff94ac';
  ctx.font = 'bold 48px monospace';
  ctx.fillText('ADRIEN  /  NIGHT MIX', 200, 590);
}
window.addEventListener('studio-art', () => {
  studioPending = true;
});
export function loadStudio(canvas: HTMLCanvasElement) {
  if (!studioPending) return false;
  studioPending = false;
  drawStudio(canvas);
  return true;
}
