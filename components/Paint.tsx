import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PaintIcon, tools, type Tool } from './PaintIcons';
import {
  bitmap,
  bmp,
  box,
  colorAt,
  flood,
  inside,
  palette,
  snapshot,
  spray,
  stroke,
  type Box,
  type Point,
} from './paintBitmap';
import { loadStudio } from './studio';
import { useShell } from './ShellContext';
import type { MenuItem } from './catalog';
import './paint.css';

type Selection = Box & { image: HTMLCanvasElement; under?: ImageData };
type Drag = {
  a: Point;
  last: Point;
  before: ImageData;
  ink: string;
  paper: string;
  path: Point[];
  copy?: boolean;
  move?: Selection;
  timer?: number;
};
type Stage = { base: ImageData; points: Point[]; ink: string; paper: string };
const shapes: Tool[] = ['Rectangle', 'Ellipse', 'Rounded Rectangle', 'Polygon'];
const selectors: Tool[] = ['Free-form Select', 'Select'];
const drawing: Tool[] = ['Brush', 'Pencil', 'Airbrush', 'Eraser'];
const tips: Record<string, string> = {
  'Free-form Select': 'Drag around an area, then drag inside to move it.',
  Select: 'Drag to select. Drag inside to move. Ctrl+drag copies.',
  Curve: 'Draw a line, then click twice to set the two bends.',
  Polygon: 'Click each corner. Double-click or click the first point to finish.',
  Magnifier: 'Click to zoom in. Right-click to return to actual size.',
  Text: 'Click to type. Ctrl+Enter applies text. Esc cancels.',
  'Pick Color': 'Click a pixel to sample its color.',
  'Fill With Color': 'Fills a connected area with the selected color.',
  Eraser: 'Erases to the background color.',
};
export default function Paint() {
  const shell = useShell();
  const canvas = useRef<HTMLCanvasElement>(null),
    viewport = useRef<HTMLDivElement>(null),
    file = useRef<HTMLInputElement>(null);
  const ctx = () => canvas.current!.getContext('2d', { willReadFrequently: true })!;
  const [tool, choose] = useState<Tool>('Pencil');
  const [colors, setColors] = useState(palette),
    [fg, front] = useState('#000000'),
    [bg, back] = useState('#ffffff');
  const [size, resize] = useState({ w: 600, h: 350 });
  const [width, line] = useState(1),
    [tip, brush] = useState('round'),
    [diameter, setDiameter] = useState(5),
    [rubber, erase] = useState(6),
    [radius, setRadius] = useState(10);
  const [fill, style] = useState(0),
    [zoom, scale] = useState(1),
    [factor, magnify] = useState(2);
  const [grid, showGrid] = useState(false),
    [boxVisible, showBox] = useState(true),
    [paletteVisible, showPalette] = useState(true),
    [statusVisible, showStatus] = useState(true);
  const [selection, select] = useState<Selection>(),
    [transparent, transparency] = useState(false);
  const [pos, point] = useState<Point>(),
    [hint, help] = useState('');
  const [text, type] = useState<Point>(),
    [font, fontSize] = useState(18),
    [bold, weight] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const drag = useRef<Drag | null>(null),
    stage = useRef<Stage | null>(null);
  const undo = useRef<ImageData[]>([]),
    redo = useRef<ImageData[]>([]),
    clipboard = useRef<HTMLCanvasElement | null>(null);
  const dirty = useRef(false),
    ready = useRef(false);
  const previous = useRef<Tool>('Pencil');
  const [modal, dialog] = useState(''),
    [name, title] = useState('untitled');
  const [bounds, outline] = useState<Box>();
  const colorEdit = useRef<HTMLInputElement>(null),
    editing = useRef(0);
  function dimensions(w: number, h: number) {
    const c = canvas.current!;
    c.width = w;
    c.height = h;
    resize({ w, h });
  }
  function restore(image: ImageData) {
    if (canvas.current!.width !== image.width || canvas.current!.height !== image.height)
      dimensions(image.width, image.height);
    ctx().putImageData(image, 0, 0);
  }
  function remember(image = snapshot(ctx())) {
    const list = undo.current;
    list.push(image);
    while (list.length > 30 || (list.length > 1 && list.reduce((n, i) => n + i.data.byteLength, 0) > 48000000))
      list.shift();
    redo.current = [];
    dirty.current = true;
  }
  function cancel() {
    if (drag.current) {
      clearInterval(drag.current.timer);
      restore(drag.current.before);
      drag.current = null;
    }
    if (stage.current) {
      restore(stage.current.base);
      stage.current = null;
    }
    select(undefined);
    outline(undefined);
    type(undefined);
  }
  function history(reverse = false) {
    if (drag.current || stage.current || text) {
      cancel();
      return;
    }
    const from = reverse ? redo : undo,
      to = reverse ? undo : redo;
    const image = from.current.pop();
    if (!image) return;
    to.current.push(snapshot(ctx()));
    restore(image);
    select(undefined);
    dirty.current = true;
  }
  useLayoutEffect(() => {
    if (ready.current) return;
    ready.current = true;
    dimensions(1000, 640);
    if (loadStudio(canvas.current!)) {
      title('Studio');
      scale(0.5);
    } else {
      dimensions(
        Math.min(600, Math.max(200, viewport.current!.clientWidth - 16)),
        Math.min(350, Math.max(180, viewport.current!.clientHeight - 16)),
      );
      ctx().fillStyle = 'white';
      ctx().fillRect(0, 0, canvas.current!.width, canvas.current!.height);
    }
  }, []);
  useEffect(() => {
    const guard = (e: Event) => {
      if (
        (dirty.current || input.current?.value || stage.current) &&
        !confirm('Close Paint and discard unsaved changes?')
      )
        e.preventDefault();
    };
    window.addEventListener('paint-close', guard);
    return () => {
      clearInterval(drag.current?.timer);
      window.removeEventListener('paint-close', guard);
    };
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('paint-title', { detail: name + ' - Paint' }));
  }, [name]);
  function applyText() {
    if (!text) return;
    const value = input.current?.value || '';
    if (value) {
      const c = ctx();
      remember();
      c.font = (bold ? 'bold ' : '') + font + 'px Arial';
      c.textBaseline = 'top';
      value.split('\n').forEach((row, i) => {
        const y = text.y + i * (font + 3);
        if (!transparent) {
          c.fillStyle = bg;
          c.fillRect(text.x, y, c.measureText(row).width, font + 3);
        }
        c.fillStyle = fg;
        c.fillText(row, text.x, y);
      });
    }
    type(undefined);
  }
  function pick(t: Tool) {
    applyText();
    if (stage.current && stage.current.points.length > 1) {
      const s = stage.current;
      if (tool === 'Polygon') staged(s, s.points[0], true);
      remember(s.base);
      stage.current = null;
    }
    cancel();
    if (t === 'Pick Color' && tool !== 'Pick Color') previous.current = tool;
    choose(t);
  }
  function region(b: Box, path?: Point[]) {
    const image = bitmap(b.w, b.h),
      c = image.getContext('2d')!;
    if (path) {
      c.beginPath();
      path.forEach((p) => c.lineTo(p.x - b.x, p.y - b.y));
      c.closePath();
      c.clip();
    }
    c.drawImage(canvas.current!, -b.x, -b.y);
    if (transparent) {
      const pixels = snapshot(c),
        rgb = parseInt(bg.slice(1), 16),
        a = pixels.data;
      for (let i = 0; i < a.length; i += 4) if (((a[i] << 16) | (a[i + 1] << 8) | a[i + 2]) === rgb) a[i + 3] = 0;
      c.putImageData(pixels, 0, 0);
    }
    select({ ...b, image });
  }
  function clearRegion(s: Selection) {
    if (s.under) {
      restore(s.under);
      return;
    }
    const mask = bitmap(s.w, s.h),
      c = mask.getContext('2d')!;
    c.drawImage(s.image, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = bg;
    c.fillRect(0, 0, s.w, s.h);
    ctx().drawImage(mask, s.x, s.y);
  }
  function remove() {
    if (selection) {
      remember();
      clearRegion(selection);
      select(undefined);
    }
  }
  function copy(cut = false) {
    if (selection) {
      clipboard.current = selection.image;
      if (cut) remove();
    }
  }
  function paste() {
    const image = clipboard.current;
    if (!image) return;
    cancel();
    const under = snapshot(ctx());
    remember(under);
    ctx().drawImage(image, 0, 0);
    choose('Select');
    select({ x: 0, y: 0, w: image.width, h: image.height, image, under });
    viewport.current?.scrollTo(0, 0);
  }
  function all() {
    cancel();
    choose('Select');
    region({ x: 0, y: 0, ...size });
  }
  function save(format = 'bmp') {
    applyText();
    if (stage.current) {
      remember(stage.current.base);
      stage.current = null;
    }
    const download = (blob: Blob | null) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name + '.' + format;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      dirty.current = false;
    };
    if (format === 'bmp') download(bmp(ctx()));
    else canvas.current!.toBlob(download);
  }
  function openImage(f: File) {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      if (!canvas.current) return;
      if (img.width * img.height > 4194304 || img.width > 4096 || img.height > 4096) {
        dialog('Choose an image up to 4 megapixels and 4096 pixels per side.');
        return;
      }
      cancel();
      remember();
      dimensions(img.width, img.height);
      ctx().fillStyle = '#fff';
      ctx().fillRect(0, 0, img.width, img.height);
      ctx().drawImage(img, 0, 0);
      title(f.name.replace(/\.[^.]+$/, ''));
      scale(1);
      dirty.current = false;
    };
    img.onerror = () => {
      URL.revokeObjectURL(img.src);
      dialog('Paint cannot open this image.');
    };
    img.src = URL.createObjectURL(f);
  }
  function transform(action: string, w = size.w, h = size.h) {
    cancel();
    const c = ctx(),
      old = snapshot(c);
    remember(old);
    if (action === 'invert') {
      const img = snapshot(c);
      for (let i = 0; i < img.data.length; i++) if (i % 4 !== 3) img.data[i] = 255 - img.data[i];
      restore(img);
      return;
    }
    if (action === 'rotate') {
      w = size.h;
      h = size.w;
    }
    dimensions(w, h);
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    if (action === 'clear' || action === 'new') {
      if (action === 'new') {
        title('untitled');
        scale(1);
        dirty.current = false;
      }
      return;
    }
    const source = bitmap(old.width, old.height);
    source.getContext('2d')!.putImageData(old, 0, 0);
    c.save();
    if (action === 'flip') {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    if (action === 'vertical') {
      c.translate(0, h);
      c.scale(1, -1);
    }
    if (action === 'rotate') {
      c.translate(w, 0);
      c.rotate(Math.PI / 2);
    }
    c.imageSmoothingEnabled = false;
    if (action === 'stretch') c.drawImage(source, 0, 0, w, h);
    else c.drawImage(source, 0, 0);
    c.restore();
  }
  function newFile() {
    if (!(dirty.current || input.current?.value || stage.current) || confirm('Start a new drawing?'))
      transform('new');
  }
  function menus(): Record<string, MenuItem[]> {
    return {
      File: [
        ['New     Ctrl+N', newFile],
        ['Open...     Ctrl+O', () => file.current?.click()],
        ['Save BMP     Ctrl+S', () => save()],
        ['Save as PNG...', () => save('png')],
        ['Exit', () => window.dispatchEvent(new Event('paint-exit'))],
      ],
      Edit: [
        ['Undo     Ctrl+Z', () => history(), !undo.current.length && !stage.current],
        ['Redo     Ctrl+Y', () => history(true), !redo.current.length],
        ['Cut     Ctrl+X', () => copy(true), !selection],
        ['Copy     Ctrl+C', () => copy(), !selection],
        ['Paste     Ctrl+V', paste, !clipboard.current],
        ['Clear Selection', remove, !selection],
        ['Select All     Ctrl+A', all],
      ],
      View: [
        ['Tool Box', () => showBox(!boxVisible)],
        ['Color Box', () => showPalette(!paletteVisible)],
        ['Status Bar', () => showStatus(!statusVisible)],
        ['Actual Size', () => scale(1)],
        ['Zoom In', () => scale(Math.min(8, zoom * 2))],
        ['Zoom Out', () => scale(Math.max(0.25, zoom / 2))],
        [
          'Show Grid',
          () => {
            if (!grid) scale(Math.max(4, zoom));
            showGrid(!grid);
          },
        ],
      ],
      Image: [
        ['Flip Horizontal', () => transform('flip')],
        ['Flip Vertical', () => transform('vertical')],
        ['Rotate 90°', () => transform('rotate')],
        ['Stretch...', () => dialog('Stretch')],
        ['Invert Colors', () => transform('invert')],
        ['Attributes...', () => dialog('Attributes')],
        ['Clear Image', () => transform('clear')],
        ['Draw Opaque ' + (transparent ? '' : '✓'), () => transparency(!transparent)],
      ],
      Options: [
        [
          'Edit Colors...',
          () => {
            editing.current = Math.max(0, colors.indexOf(fg));
            colorEdit.current!.value = fg;
            colorEdit.current!.click();
          },
        ],
        ['Reset Palette', () => setColors(palette)],
      ],
      Help: [
        [
          'Help Topics',
          () =>
            dialog(
              'Select a tool on the left. Click a swatch for foreground, right-click for background. Shift constrains shapes and lines. Use Ctrl+Z to undo. Save BMP or PNG to download a copy.',
            ),
        ],
        ['About Paint', () => dialog('Paint for Adrien OS 95 • Bitmap editor')],
      ],
    };
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (shell.active !== 'paint') return;
      if (e.key === 'Escape') {
        cancel();
        dialog('');
        return;
      }
      if (text && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
        return;
      }
      if (modal || text || e.target instanceof HTMLInputElement) return;
      if (e.key === 'Delete') {
        remove();
        return;
      }
      if (!e.ctrlKey && !e.metaKey) return;
      const cmd: Record<string, () => void> = {
        z: () => history(e.shiftKey),
        y: () => history(true),
        a: all,
        c: () => copy(),
        x: () => copy(true),
        v: paste,
        s: () => save(),
        o: () => file.current?.click(),
        n: newFile,
      };
      const fn = cmd[e.key.toLowerCase()];
      if (fn) {
        e.preventDefault();
        fn();
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  function locationOf(e: React.PointerEvent): Point {
    const r = canvas.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(size.w - 1, Math.floor((e.clientX - r.left) / zoom))),
      y: Math.max(0, Math.min(size.h - 1, Math.floor((e.clientY - r.top) / zoom))),
    };
  }
  function constrained(a: Point, p: Point, shift: boolean) {
    if (!shift) return p;
    const dx = p.x - a.x,
      dy = p.y - a.y,
      d = Math.max(Math.abs(dx), Math.abs(dy));
    if (tool === 'Line') {
      if (Math.abs(dx) < d * 0.4) return { ...p, x: a.x };
      if (Math.abs(dy) < d * 0.4) return { ...p, y: a.y };
    }
    if (tool === 'Line' || shapes.includes(tool))
      return { x: a.x + (dx < 0 ? -d : d), y: a.y + (dy < 0 ? -d : d) };
    return p;
  }
  function paintShape(ink: string, paper: string) {
    const c = ctx();
    c.lineWidth = width;
    c.strokeStyle = ink;
    c.fillStyle = fill === 1 ? paper : ink;
    if (fill) c.fill();
    if (fill !== 2) c.stroke();
  }
  function staged(s: Stage, p: Point, finish = false) {
    const c = ctx();
    restore(s.base);
    c.beginPath();
    const [a, b, k] = s.points;
    c.moveTo(a.x + 0.5, a.y + 0.5);
    if (tool === 'Polygon') {
      s.points.slice(1).forEach((v) => c.lineTo(v.x + 0.5, v.y + 0.5));
      if (finish) c.closePath();
      else c.lineTo(p.x + 0.5, p.y + 0.5);
      if (finish) {
        paintShape(s.ink, s.paper);
        return;
      }
    } else if (k) c.bezierCurveTo(k.x, k.y, p.x, p.y, b.x, b.y);
    else c.quadraticCurveTo(p.x, p.y, b.x, b.y);
    c.strokeStyle = s.ink;
    c.lineWidth = width;
    c.stroke();
  }
  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary || drag.current || ![0, 2].includes(e.button)) return;
    e.preventDefault();
    if (text) {
      applyText();
      return;
    }
    const a = locationOf(e),
      right = e.button === 2,
      ink = right ? bg : fg,
      paper = right ? fg : bg,
      c = ctx();
    if (tool === 'Magnifier') {
      const next = right || zoom === factor ? 1 : factor;
      scale(next);
      requestAnimationFrame(() => {
        const v = viewport.current;
        if (v) v.scrollTo(a.x * next - v.clientWidth / 2, a.y * next - v.clientHeight / 2);
      });
      return;
    }
    if (tool === 'Pick Color') {
      (right ? back : front)(colorAt(c, a));
      choose(previous.current);
      return;
    }
    if (tool === 'Fill With Color') {
      remember();
      flood(c, a, ink);
      return;
    }
    if (tool === 'Text') {
      type(a);
      return;
    }
    if (tool === 'Polygon') {
      const s = stage.current;
      if (!s) {
        stage.current = { base: snapshot(c), points: [a], ink, paper };
        return;
      }
      const first = s.points[0],
        end = s.points.at(-1)!;
      if (
        s.points.length > 2 &&
        (Math.hypot(first.x - a.x, first.y - a.y) < 5 || Math.hypot(end.x - a.x, end.y - a.y) < 3 || right)
      ) {
        staged(s, a, true);
        remember(s.base);
        stage.current = null;
        return;
      }
      s.points.push(a);
      staged(s, a);
      return;
    }
    if (stage.current && tool === 'Curve') {
      const s = stage.current;
      staged(s, a);
      s.points.push(a);
      if (s.points.length === 4) {
        remember(s.base);
        stage.current = null;
      }
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const d: Drag = { a, last: a, before: snapshot(c), ink, paper, path: [a] };
    drag.current = d;
    if (selection && inside(a, selection)) {
      d.move = selection;
      d.copy = e.ctrlKey;
      return;
    }
    select(undefined);
    if (tool === 'Airbrush') {
      c.fillStyle = ink;
      d.timer = window.setInterval(() => spray(c, d.last, radius), 40);
    }
    if (drawing.includes(tool)) draw(d, a);
  }
  function draw(d: Drag, p: Point) {
    const c = ctx(),
      a = d.a,
      b = box(a, p);
    c.fillStyle = tool === 'Eraser' ? d.paper : d.ink;
    if (d.move) {
      const s = d.move;
      restore(d.before);
      if (!d.copy) clearRegion(s);
      const x = Math.min(size.w - s.w, Math.max(0, s.x + p.x - a.x)),
        y = Math.min(size.h - s.h, Math.max(0, s.y + p.y - a.y));
      c.drawImage(s.image, x, y);
      select({ ...s, x, y, under: d.copy ? d.before : s.under });
    } else if (tool === 'Airbrush') spray(c, p, radius);
    else if (drawing.includes(tool))
      stroke(
        c,
        d.last,
        p,
        tool === 'Eraser' ? rubber : tool === 'Pencil' ? 1 : diameter,
        tool === 'Brush' ? tip : 'square',
      );
    else if (tool === 'Select') outline(b);
    else {
      restore(d.before);
      c.beginPath();
      c.strokeStyle = d.ink;
      c.lineWidth = width;
      if (tool === 'Free-form Select') {
        d.path.push(p);
        c.save();
        c.setLineDash([3, 3]);
        c.lineWidth = 1;
        d.path.forEach((v) => c.lineTo(v.x + 0.5, v.y + 0.5));
        c.stroke();
        c.restore();
      } else if (tool === 'Line' || tool === 'Curve') stroke(c, a, p, width, 'round');
      else {
        const x = b.x + 0.5,
          y = b.y + 0.5,
          w = b.w - 1,
          h = b.h - 1;
        if (tool === 'Rectangle') c.rect(x, y, w, h);
        if (tool === 'Ellipse') c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        if (tool === 'Rounded Rectangle') c.roundRect(x, y, w, h, Math.min(12, w / 3, h / 3));
        paintShape(d.ink, d.paper);
      }
    }
    d.last = p;
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    const p = locationOf(e);
    point(p);
    const d = drag.current;
    if (d) draw(d, constrained(d.a, p, e.shiftKey));
    else if (stage.current) staged(stage.current, p);
  }
  function stop(e: React.PointerEvent<HTMLCanvasElement>) {
    const d = drag.current;
    if (!d) return;
    const p = constrained(d.a, locationOf(e), e.shiftKey);
    draw(d, p);
    clearInterval(d.timer);
    drag.current = null;
    outline(undefined);
    if (d.move) {
      remember(d.before);
      return;
    }
    if (tool === 'Select') {
      const b = box(d.a, p);
      if (b.w * b.h > 1) region(b);
      return;
    }
    if (tool === 'Free-form Select') {
      restore(d.before);
      if (d.path.length > 3) {
        const xs = d.path.map((v) => v.x),
          ys = d.path.map((v) => v.y);
        region(
          box({ x: Math.min(...xs), y: Math.min(...ys) }, { x: Math.max(...xs), y: Math.max(...ys) }),
          d.path,
        );
      }
      return;
    }
    if (tool === 'Curve') {
      stage.current = { base: d.before, points: [d.a, p], ink: d.ink, paper: d.paper };
      return;
    }
    remember(d.before);
  }
  const frame = selection || bounds;
  const mark = (b: Box) => ({ left: b.x * zoom, top: b.y * zoom, width: b.w * zoom, height: b.h * zoom });
  const options = () => {
    if (tool === 'Eraser')
      return [4, 6, 8, 10].map((n) => (
        <button key={n} aria-label={n + ' pixel eraser'} aria-pressed={rubber === n} onClick={() => erase(n)}>
          <i style={{ width: n, height: n, background: 'currentColor' }} />
        </button>
      ));
    if (tool === 'Airbrush')
      return [5, 10, 16].map((n) => (
        <button key={n} aria-label={'Spray radius ' + n} aria-pressed={radius === n} onClick={() => setRadius(n)}>
          <i className="paintDots" style={{ width: n, height: n }} />
        </button>
      ));
    if (tool === 'Magnifier')
      return [1, 2, 6, 8].map((n) => (
        <button
          key={n}
          aria-pressed={factor === n}
          onClick={() => {
            magnify(n);
            scale(n);
          }}
        >
          {n}x
        </button>
      ));
    if (tool === 'Brush')
      return ['round', 'square', 'slash', 'backslash'].flatMap((t) =>
        [7, 5, 3].map((n) => (
          <button
            key={t + n}
            aria-label={t + ' ' + n}
            aria-pressed={diameter === n && tip === t}
            onClick={() => {
              brush(t);
              setDiameter(n);
            }}
          >
            <i
              style={{
                width: n,
                height: t === 'round' || t === 'square' ? n : 2,
                borderRadius: t === 'round' ? '50%' : 0,
                transform: t === 'slash' ? 'rotate(-45deg)' : t === 'backslash' ? 'rotate(45deg)' : '',
                background: 'currentColor',
              }}
            />
          </button>
        )),
      );
    if (tool === 'Line' || tool === 'Curve')
      return [1, 2, 3, 4, 5].map((n) => (
        <button key={n} aria-label={'Line width ' + n} aria-pressed={width === n} onClick={() => line(n)}>
          <i style={{ width: 29, height: n, background: 'currentColor' }} />
        </button>
      ));
    if (shapes.includes(tool))
      return ['Outline', 'Outline and fill', 'Solid'].map((label, i) => (
        <button key={i} aria-label={label} title={label} aria-pressed={fill === i} onClick={() => style(i)}>
          <i
            style={{
              width: 24,
              height: 13,
              border: i === 2 ? 'none' : '2px solid currentColor',
              background: i ? '#808080' : 'transparent',
            }}
          />
        </button>
      ));
    if (selectors.includes(tool) || tool === 'Text')
      return [false, true].map((t) => (
        <button
          key={String(t)}
          aria-pressed={transparent === t}
          title={t ? 'Transparent' : 'Opaque'}
          aria-label={t ? 'Transparent' : 'Opaque'}
          onClick={() => transparency(t)}
        >
          <svg width="30" height="24">
            <circle fill="gold" cx="10" cy="10" r="8" />
            {!t && <rect fill="white" x="10" y="6" width="19" height="18" />}
            <path fill="#008080" d="M10 22L19 6L28 22Z" />
          </svg>
        </button>
      ));
  };

  return (
    <div className="paint95" onContextMenu={(e) => e.preventDefault()}>
      <input
        hidden
        ref={file}
        type="file"
        accept="image/png,image/jpeg,image/bmp,image/webp,image/gif"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) openImage(f);
          e.target.value = '';
        }}
      />
      <input
        hidden
        type="color"
        ref={colorEdit}
        onChange={(e) => {
          const v = e.target.value;
          setColors(colors.map((c, i) => (i === editing.current ? v : c)));
          front(v);
        }}
      />
      <div className="paintMenu">
        {Object.keys(menus()).map((label) => (
          <button
            key={label}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              shell.menu(r.left, r.bottom, menus()[label]);
            }}
          >
            <u>{label[0]}</u>
            {label.slice(1)}
          </button>
        ))}
      </div>
      {tool === 'Text' && (
        <div className="paintFont">
          <select aria-label="Font size" value={font} onChange={(e) => fontSize(+e.target.value)}>
            {[8, 10, 12, 14, 18, 24, 36, 48, 72].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <button className="win95-bevel font-bold" aria-pressed={bold} onClick={() => weight(!bold)}>
            B
          </button>
          <button className="win95-bevel" onClick={applyText}>
            Apply text
          </button>
        </div>
      )}
      <div className="paintMain">
        {boxVisible && (
          <div className="paintBox">
            <div className="paintTools">
              {tools.map((t) => (
                <button
                  className="win95-bevel"
                  key={t}
                  title={t}
                  aria-label={t}
                  aria-pressed={tool === t}
                  onMouseEnter={() => help(t)}
                  onMouseLeave={() => help('')}
                  onClick={() => pick(t)}
                >
                  <PaintIcon tool={t} />
                </button>
              ))}
            </div>
            <div className={'paintChoices win95-bevel-inset ' + (tool === 'Brush' ? 'tips' : '')}>{options()}</div>
          </div>
        )}
        <div className="paintViewport win95-bevel-inset" ref={viewport}>
          <div className="paintPage" style={{ width: size.w * zoom, height: size.h * zoom }}>
            <canvas
              data-tool={tool}
              aria-label="Paint canvas"
              ref={canvas}
              style={{
                cursor:
                  tool === 'Text'
                    ? 'text'
                    : tool === 'Magnifier'
                      ? 'zoom-in'
                      : selection && pos && inside(pos, selection)
                        ? 'move'
                        : 'crosshair',
              }}
              onPointerDown={start}
              onPointerMove={move}
              onPointerUp={stop}
              onPointerCancel={cancel}
              onPointerLeave={() => point(undefined)}
            />
            {pos && tool === 'Eraser' && (
              <div
                className="paintRubber"
                style={mark({ x: pos.x - (rubber >> 1), y: pos.y - (rubber >> 1), w: rubber, h: rubber })}
              />
            )}
            {grid && zoom >= 4 && (
              <div className="paintGrid" style={{ backgroundSize: zoom + 'px ' + zoom + 'px' }} />
            )}
            {frame && <div className="paintFrame" style={mark(frame)} />}
            {text && (
              <textarea
                aria-label="Insert text"
                ref={input}
                autoFocus
                wrap="off"
                style={{
                  left: text.x * zoom,
                  top: text.y * zoom,
                  width: Math.max(60, (size.w - text.x) * zoom),
                  color: fg,
                  background: transparent ? 'transparent' : bg,
                  font: (bold ? 'bold ' : '') + font * zoom + 'px/' + (font + 3) * zoom + 'px Arial',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.ctrlKey) applyText();
                }}
              />
            )}
            {['right', 'bottom', 'corner'].map((handle) => (
              <button
                key={handle}
                aria-label={'Resize canvas ' + handle}
                className={'paintHandle ' + handle}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  outline({ x: 0, y: 0, ...size });
                }}
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const r = canvas.current!.getBoundingClientRect();
                  outline({
                    x: 0,
                    y: 0,
                    w:
                      handle === 'bottom'
                        ? size.w
                        : Math.max(1, Math.min(2048, Math.round((e.clientX - r.left) / zoom))),
                    h:
                      handle === 'right'
                        ? size.h
                        : Math.max(1, Math.min(2048, Math.round((e.clientY - r.top) / zoom))),
                  });
                }}
                onPointerUp={() => {
                  if (bounds) transform('resize', bounds.w, bounds.h);
                  outline(undefined);
                }}
                onPointerCancel={() => outline(undefined)}
              />
            ))}
          </div>
        </div>
      </div>
      {paletteVisible && (
        <div className="paintColors">
          <button
            className="paintPair win95-bevel-inset"
            title="Swap foreground and background"
            onClick={() => {
              front(bg);
              back(fg);
            }}
          >
            <i style={{ background: bg }} />
            <i style={{ background: fg }} />
          </button>
          <div className="paintSwatches">
            {colors.map((c, i) => (
              <button
                key={i}
                aria-label={'Color ' + c}
                title={c + ' — right-click for background'}
                style={{ background: c }}
                onClick={(e) => {
                  if (e.shiftKey) back(c);
                  else front(c);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  back(c);
                }}
                onDoubleClick={() => {
                  editing.current = i;
                  colorEdit.current!.value = c;
                  colorEdit.current!.click();
                }}
              />
            ))}
          </div>
        </div>
      )}
      {statusVisible && (
        <div className="paintStatus">
          <span>{hint || tips[tool] || 'For Help, click Help Topics on the Help Menu.'}</span>
          <span>{pos ? pos.x + ', ' + pos.y : zoom * 100 + '%'}</span>
          <span>{(frame || size).w + ' × ' + (frame || size).h}</span>
        </div>
      )}
      {modal && (
        <div className="paintOverlay">
          <form
            role="dialog"
            className="win95-bevel"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              if (data.has('w'))
                transform(
                  modal === 'Stretch' ? 'stretch' : 'resize',
                  Number(data.get('w')),
                  Number(data.get('h')),
                );
              dialog('');
            }}
          >
            <b className="win95-title-bar">{modal === 'Attributes' || modal === 'Stretch' ? modal : 'Paint'}</b>
            {modal === 'Attributes' || modal === 'Stretch' ? (
              <div>
                {(['w', 'h'] as const).map((k) => (
                  <label key={k}>
                    {k === 'w' ? 'Width' : 'Height'}{' '}
                    <input name={k} required min="1" max="2048" type="number" defaultValue={size[k]} /> px
                  </label>
                ))}
              </div>
            ) : (
              <p>{modal}</p>
            )}
            <button className="win95-bevel">OK</button>
            <button type="button" className="win95-bevel" onClick={() => dialog('')}>
              Cancel
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
