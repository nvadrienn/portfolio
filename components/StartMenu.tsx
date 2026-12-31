import React, { useState, useEffect, useRef } from 'react';
import { Shell3220, Shell3221, Shell3222, Shell3223, Shell3224, Shell3225, Shell3228 } from '@react95/icons';
import { useShell } from './ShellContext';
const icons = [Shell3220, Shell3221, Shell3222, Shell3223, Shell3224, Shell3225, Shell3228];
const root = ['programs', 'recent', 'settings', 'find', 'help', 'run', 'shutdown'];
export default function StartMenu({ onClose }: { onClose: () => void }) {
  const { names, tree, run, recent } = useShell();
  const [offsets, align] = useState<number[]>([]);
  const [path, set] = useState<string[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dismiss = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !(e.target as Element).closest('[data-start]')) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', key);
    };
  }, [onClose]);
  const branch = (k: string) =>
    k === 'recent'
      ? recent.length
        ? recent
        : ['about', 'projects', 'certificates']
      : ['programs', 'accessories', 'games', 'settings'].includes(k)
        ? tree[k]
        : undefined;
  return (
    <div ref={ref} className="start-tree">
      {['root', ...path].map((key, level) => (
        <div
          className="win95-bevel start-column"
          key={key}
          style={level && innerWidth >= 640 ? { marginTop: offsets[level - 1] } : {}}
        >
          {!level && (
            <strong className="start-brand">
              Windows<span className="font-normal">95</span>
            </strong>
          )}
          <div className="flex-1 overflow-auto">
            {level > 0 && (
              <button className="sm:hidden" onClick={() => set(path.slice(0, level - 1))}>
                ◄ Back
              </button>
            )}
            {(level ? branch(key)! : root).map((id, i) => {
              const Icon = icons[i];
              const sub = branch(id);
              const show = (el: HTMLElement) => {
                const top = ref.current!.getBoundingClientRect().top;
                align([
                  ...offsets.slice(0, level),
                  Math.max(
                    0,
                    Math.min(
                      el.getBoundingClientRect().top - top - 4,
                      innerHeight - 50 - top - (sub?.length || 0) * 34 - 12,
                    ),
                  ),
                ]);
                set([...path.slice(0, level), ...(sub ? [id] : [])]);
              };
              return (
                <button
                  key={id}
                  aria-expanded={sub ? path[level] === id : undefined}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && innerWidth >= 640) show(e.currentTarget);
                  }}
                  onClick={(e) => {
                    if (sub) show(e.currentTarget);
                    else {
                      onClose();
                      run(id);
                    }
                  }}
                >
                  {!level ? (
                    <Icon variant="32x32_4" className="h-14 w-14 shrink-0" />
                  ) : (
                    <img
                      src={
                        id === 'chess'
                          ? '/chess.svg'
                          : id === 'winamp'
                            ? '/winamplogo.png'
                            : id === 'about'
                              ? '/notepadicon.png'
                              : '/foldericon.png'
                      }
                      alt=""
                      className="w-5 h-5"
                    />
                  )}
                  <span className="flex-1 text-left">
                    {id === 'programs' ? 'Programs' : id === 'find' ? 'Find' : names[id]}
                  </span>
                  {sub && '▶'}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
