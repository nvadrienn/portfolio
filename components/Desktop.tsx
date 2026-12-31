import React, { useState, useRef } from 'react';
import DesktopIcon from './DesktopIcon';
import { read, save } from './catalog';
import { useShell, type Point } from './ShellContext';

export default function Desktop({
  icons,
  links,
  order,
}: {
  icons: Record<string, React.ReactNode>;
  links: string[];
  order: string;
}) {
  const { run, menu, context, names } = useShell();
  const [positions, set] = useState<Record<string, Point>>(() => read('icons', {}));
  const [selected, select] = useState<string[]>([]);
  const [rect, box] = useState<React.CSSProperties>();
  const drag = useRef<{ start: Point; key?: string; base: Record<string, Point>; moved: boolean } | undefined>(
    undefined,
  );
  const desktopIds = Object.keys(icons);
  const rows = [...desktopIds, ...links].map((id, i) => ({ id, key: i < desktopIds.length ? id : 'link-' + id }));
  if (order === 'sort') rows.sort((a, b) => (names[a.id] || a.id).localeCompare(names[b.id] || b.id));
  const area = useRef<HTMLDivElement>(null);
  function point(e: React.PointerEvent) {
    return { x: e.clientX, y: e.clientY + area.current!.scrollTop };
  }
  function frames() {
    return Array.from(area.current!.querySelectorAll<HTMLElement>('[data-key]')).map((el) => {
      const r = el.getBoundingClientRect();
      return { key: el.dataset.key!, x: r.x, y: r.y + area.current!.scrollTop, w: r.width, h: r.height };
    });
  }
  function down(e: React.PointerEvent) {
    if (e.button !== 0 || e.pointerType !== 'mouse') return;
    const key = (e.target as HTMLElement).closest<HTMLElement>('[data-key]')?.dataset.key;
    const keys = key
      ? e.ctrlKey
        ? [...new Set([...selected, key])]
        : selected.includes(key)
          ? selected
          : [key]
      : [];
    select(keys);
    drag.current = {
      start: point(e),
      key,
      moved: false,
      base: Object.fromEntries(
        frames()
          .filter((r) => keys.includes(r.key))
          .map((r) => [r.key, { x: r.x, y: r.y }]),
      ),
    };
  }
  function move(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || !(e.buttons & 1)) return;
    const p = point(e),
      dx = p.x - d.start.x,
      dy = p.y - d.start.y;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
    d.moved = true;
    if (d.key) {
      const next = { ...Object.fromEntries(frames().map((r) => [r.key, { x: r.x, y: r.y }])), ...positions };
      for (const [k, b] of Object.entries(d.base))
        next[k] = {
          x: Math.max(0, Math.min(innerWidth - 96, b.x + dx)),
          y: Math.max(0, Math.min(Math.max(area.current!.scrollHeight, innerHeight - 48) - 90, b.y + dy)),
        };
      set(next);
    } else {
      const left = Math.min(d.start.x, p.x),
        top = Math.min(d.start.y, p.y),
        width = Math.abs(dx),
        height = Math.abs(dy);
      box({ left, top, width, height });
      select(
        frames()
          .filter((r) => r.x < left + width && r.x + r.w > left && r.y < top + height && r.y + r.h > top)
          .map((r) => r.key),
      );
    }
  }
  function end() {
    if (drag.current?.moved) save('icons', positions);
    drag.current = undefined;
    box(undefined);
  }
  const [, resize] = useState(0);
  React.useEffect(() => {
    const update = () => resize((n) => n + 1);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return (
    <div
      ref={area}
      className="absolute inset-x-0 top-0 bottom-12 overflow-y-auto px-3 py-4 sm:px-4"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onDragStart={(e) => e.preventDefault()}
      onContextMenu={(e) => {
        e.preventDefault();
        menu(
          e.clientX,
          e.clientY,
          ['sort', 'reset', 'redraw', 'paste', 'new', 'display'].map((id) => [
            id === 'display' ? 'Properties' : names[id],
            () => run(id),
          ]),
        );
      }}
    >
      <div className="grid grid-cols-2 gap-4 sm:flex sm:w-max sm:flex-col sm:gap-6">
        {rows.map(({ id, key }, i) => {
          const pos =
            innerWidth >= 640
              ? (positions[key] ??
                (Object.keys(positions).length
                  ? { x: 128, y: 16 + Math.max(0, i - desktopIds.length) * 108 }
                  : null))
              : null;
          return (
            <div
              key={key}
              data-key={key}
              className={'desk-item ' + (selected.includes(key) ? 'chosen' : '')}
              style={pos ? { position: 'absolute', left: Math.min(pos.x, innerWidth - 96), top: pos.y } : {}}
              onContextMenu={(e) => context(e, id)}
              title={names[id]}
            >
              <DesktopIcon
                label={names[id] || 'Shortcut'}
                icon={icons[id] || <img src="/foldericon.png" alt="" className="w-12 h-12" />}
                onDoubleClick={() => run(id)}
              />
              {key.startsWith('link-') && <b className="absolute left-4 top-9 bg-white text-black text-xs">↗</b>}
            </div>
          );
        })}
      </div>
      {rect && (
        <div
          className="absolute pointer-events-none border border-dotted border-white bg-blue-900/20"
          style={rect}
        />
      )}
    </div>
  );
}
