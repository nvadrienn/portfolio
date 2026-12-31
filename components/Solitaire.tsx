import React, { useEffect, useRef, useState } from 'react';
import {
  HOME,
  WASTE,
  defaults,
  canMove,
  canRecycle,
  draw,
  flip,
  deal,
  move,
  nameOf,
  points,
  won,
  type State,
  type Options,
  type Source,
} from './klondike';
import { Card, backNames } from './SolitaireArt';
import { read, save, type MenuItem } from './catalog';
import { useShell } from './ShellContext';
import './solitaire.css';

const columns = [0, 1, 2, 3, 4, 5, 6];
const same = (a: Source | undefined, b: Source) => a?.pile === b.pile && a.index === b.index;
const faceStep = 15;
type Overlay = 'Select Card Back' | 'Options' | 'Help' | 'About Solitaire' | 'Game Won';
type Drag = { src: Source; x: number; y: number; dx: number; dy: number; width: number; moving: boolean };

export default function Solitaire() {
  const { active, menu } = useShell();
  const [options, setOptions] = useState(() => read('solitaire.options', defaults));
  const [back, setBack] = useState(() => read<number>('solitaire.back', 3));
  const [draft, edit] = useState(options),
    [sample, sampleBack] = useState(back);
  const [g, set] = useState(() => deal(options, options.keep ? read('solitaire.balance', 0) : 0));
  const [prior, remember] = useState<State>();
  const [selected, select] = useState<Source>();
  const [seconds, time] = useState(0),
    [started, start] = useState(false);
  const [modal, show] = useState<Overlay>();
  const [ghost, float] = useState<Drag>();
  const drag = useRef<Drag | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const [celebrating, celebrate] = useState(false);
  const [height, setHeight] = useState(365);
  const win = won(g),
    canDraw = g.stock.length > 0 || canRecycle(g, options);
  const bonus =
    win && seconds >= 30 && options.scoring === 'Standard' && options.timed ? Math.floor(700000 / seconds) : 0;
  const score = g.score + bonus;
  const scoreText = options.scoring === 'Vegas' ? (score < 0 ? '-$' : '$') + Math.abs(score) : score;
  const waste = g.piles[WASTE];
  const lastTap = useRef<{ src: Source; t: number } | undefined>(undefined);
  const wasteFrom = waste.length - g.packet;
  const paused = !!modal || active !== 'solitaire' || !started || win || !options.timed;
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width) setHeight((height * 586) / width);
    });
    observer.observe(field.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => time((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [paused]);
  useEffect(() => {
    if (!seconds || seconds % 10 !== 0 || win) return;
    set((old) => ({ ...old, score: points(old, options, -2) }));
  }, [seconds]);
  useEffect(() => {
    if (options.scoring === 'Vegas' && options.keep) save('solitaire.balance', g.score);
  }, [g.score, options]);
  useEffect(() => {
    if (!win) return;
    window.dispatchEvent(new Event('champion'));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) show('Game Won');
    else celebrate(true);
  }, [win]);
  function clear() {
    drag.current = null;
    select(undefined);
    float(undefined);
    lastTap.current = undefined;
  }
  function dealAgain(o = options) {
    clear();
    set(deal(o, o.keep && options.keep && options.scoring === 'Vegas' ? g.score : 0));
    time(0);
    start(false);
    remember(undefined);
    show(undefined);
    celebrate(false);
  }
  function commit(next: State | null) {
    if (!next) return false;
    remember(g);
    set(next);
    clear();
    start(true);
    return true;
  }
  function undo() {
    if (!prior || win) return;
    set({ ...prior, score: points(prior, options, -2) });
    remember(undefined);
    clear();
  }
  function open(m: Overlay) {
    clear();
    edit(options);
    sampleBack(back);
    show(m);
  }
  function auto(src: Source) {
    const dest = HOME.find((i) => canMove(g, src, i));
    if (dest !== undefined) commit(move(g, options, src, dest));
  }
  function tap(src: Source) {
    if (selected && !same(selected, src) && commit(move(g, options, selected, src.pile))) return;
    if (src.index < g.hidden[src.pile]) {
      commit(flip(g, options, src.pile));
      return;
    }
    if (same(selected, src)) {
      if (lastTap.current && same(lastTap.current.src, src) && performance.now() - lastTap.current.t < 500)
        auto(src);
      clear();
      return;
    }
    select(src);
    lastTap.current = { src, t: performance.now() };
  }
  function down(e: React.PointerEvent<HTMLButtonElement>, src: Source) {
    if (e.button !== 0 || !e.isPrimary || win || modal) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = {
      src,
      x: e.clientX,
      y: e.clientY,
      dx: e.clientX - r.x,
      dy: e.clientY - r.y,
      width: r.width,
      moving: false,
    };
  }
  function slide(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.src.index < g.hidden[d.src.pile]) return;
    if (!d.moving && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
    d.moving = true;
    float({ ...d, x: e.clientX, y: e.clientY });
  }
  function drop(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (!d.moving) {
      tap(d.src);
      return;
    }
    const hit = (x: number, y: number) => {
      const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-pile]');
      if (!el || !field.current?.contains(el)) return false;
      return commit(move(g, options, d.src, Number(el.dataset.pile)));
    };
    if (!hit(e.clientX, e.clientY)) hit(e.clientX - d.dx + d.width / 2, e.clientY - d.dy + d.width * 0.65);
    clear();
  }
  function step(i: number) {
    const n = g.piles[i].length - g.hidden[i];
    return Math.max(8, Math.min(faceStep, Math.floor((height - 208 - 3 * g.hidden[i]) / Math.max(1, n - 1))));
  }
  function card(src: Source, top: number, left = 0) {
    const { pile, index } = src,
      hidden = index < g.hidden[pile],
      id = g.piles[pile][index];
    const lifted = ghost?.src.pile === pile && index >= ghost.src.index;
    const highlight = !ghost && selected?.pile === pile && index >= selected.index;
    return (
      <button
        key={id}
        aria-label={hidden ? 'Turn over column ' + (pile + 1) : nameOf(id)}
        className={'solPiece' + (highlight ? ' picked' : '')}
        style={{ top: unit(top), left: unit(left), visibility: lifted ? 'hidden' : undefined }}
        disabled={(hidden || pile === WASTE) && index !== g.piles[pile].length - 1}
        onPointerDown={(e) => down(e, src)}
        onClick={(e) => {
          if (!e.detail) tap(src);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.ctrlKey) {
            e.preventDefault();
            auto(src);
          }
        }}
      >
        <Card id={hidden ? undefined : id} back={back} />
      </button>
    );
  }
  function gameMenu(el: HTMLElement) {
    const r = el.getBoundingClientRect();
    const items: MenuItem[] = [
      ['Deal     F2', () => dealAgain()],
      ['Undo     Ctrl+Z', undo, !prior || win],
      ['Deck...', () => open('Select Card Back')],
      ['Options...', () => open('Options')],
      ['Exit', () => window.dispatchEvent(new Event('solitaire-exit'))],
    ];
    menu(r.left, r.bottom, items);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (active !== 'solitaire') return;
      if (celebrating) {
        celebrate(false);
        show('Game Won');
        return;
      }
      if (e.key === 'Escape') {
        clear();
        show(undefined);
        return;
      }
      if (modal) return;
      if (e.key === 'F2') {
        e.preventDefault();
        dealAgain();
      }
      if (e.key === 'F1') {
        e.preventDefault();
        open('Help');
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  function confirm() {
    if (modal === 'Select Card Back') {
      setBack(sample);
      save('solitaire.back', sample);
    }
    if (modal === 'Options') {
      setOptions(draft);
      save('solitaire.options', draft);
      if (draft.scoring !== options.scoring || draft.draw !== options.draw || draft.keep !== options.keep)
        dealAgain(draft);
    }
    if (modal === 'Game Won') dealAgain();
    show(undefined);
  }
  const unit = (v: number) => v / 5.86 + 'cqw';
  return (
    <div className="sol95">
      <div className="solMenu">
        <button onClick={(e) => gameMenu(e.currentTarget)}>
          <u>G</u>ame
        </button>
        <button
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            menu(r.left, r.bottom, [
              ['How to Play', () => open('Help')],
              ['About Solitaire', () => open('About Solitaire')],
            ]);
          }}
        >
          <u>H</u>elp
        </button>
      </div>
      <div
        className="solField"
        ref={field}
        style={{ background: options.olive ? '#478f13' : '#00a854' }}
        onPointerMove={slide}
        onPointerUp={drop}
        onPointerCancel={clear}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) clear();
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <button
          className="solStock"
          style={{ left: unit(11), top: unit(5) }}
          disabled={!canDraw}
          aria-label={g.stock.length ? 'Draw cards' : 'Recycle waste'}
          onClick={() => commit(draw(g, options))}
        >
          {g.stock.length ? (
            <Card back={back} />
          ) : (
            <span className={canDraw ? 'recycle' : 'noRecycle'}>{canDraw ? '' : '×'}</span>
          )}
        </button>
        <div data-pile={WASTE} className="solPile" style={{ left: unit(93), top: unit(5) }}>
          {waste.slice(wasteFrom).map((_, i) => card({ pile: WASTE, index: wasteFrom + i }, 0, i * 14))}
        </div>
        {HOME.map((pile, i) => (
          <div key={pile} data-pile={pile} className="solPile" style={{ left: unit(257 + i * 82), top: unit(5) }}>
            {g.piles[pile].length ? (
              card({ pile, index: g.piles[pile].length - 1 }, 0)
            ) : (
              <button
                className="solEmpty"
                aria-label={'Foundation ' + (i + 1)}
                onClick={() => selected && commit(move(g, options, selected, pile))}
              />
            )}
          </div>
        ))}
        {columns.map((pile) => {
          const hidden = g.hidden[pile];
          return (
            <div
              className="solPile column"
              data-pile={pile}
              key={pile}
              style={{ left: unit(11 + pile * 82), top: unit(107) }}
            >
              {g.piles[pile].length ? (
                g.piles[pile].map((_, index) =>
                  card({ pile, index }, Math.min(index, hidden) * 3 + Math.max(0, index - hidden) * step(pile)),
                )
              ) : (
                <button
                  className="solEmpty"
                  aria-label={'Empty column ' + (pile + 1)}
                  onClick={() => selected && commit(move(g, options, selected, pile))}
                />
              )}
            </div>
          );
        })}
        {ghost && (
          <div
            className="solGhost"
            style={{ left: ghost.x - ghost.dx, top: ghost.y - ghost.dy, width: ghost.width }}
          >
            {g.piles[ghost.src.pile].slice(ghost.src.index).map((id, i) => (
              <span key={id} style={{ top: (i * ghost.width * 15) / 71 }}>
                <Card id={id} back={back} />
              </span>
            ))}
          </div>
        )}
        {celebrating && (
          <Victory
            piles={g.piles}
            finish={() => {
              celebrate(false);
              show('Game Won');
            }}
          />
        )}
      </div>
      {options.bar && (
        <div className="solBar">
          {!canDraw && !g.stock.length && waste.length > 0 && <span>End of deck</span>}{' '}
          {options.scoring !== 'None' && 'Score: ' + scoreText} {options.timed && 'Time: ' + seconds}
        </div>
      )}
      {modal && (
        <div className="solOverlay">
          <div role="dialog" aria-label={modal} className="solDialog win95-bevel">
            <header className="win95-title-bar">
              {modal}
              <button aria-label="Close dialog" onClick={() => show(undefined)}>
                ×
              </button>
            </header>
            {modal === 'Select Card Back' ? (
              <div className="solBacks">
                {backNames.map((name, i) => (
                  <button
                    key={name}
                    aria-label={name}
                    title={name}
                    aria-pressed={i === sample}
                    onClick={() => sampleBack(i)}
                    onDoubleClick={() => {
                      setBack(i);
                      save('solitaire.back', i);
                      show(undefined);
                    }}
                  >
                    <Card back={i} />
                  </button>
                ))}
              </div>
            ) : modal === 'Options' ? (
              <div className="solOptions">
                <fieldset>
                  <legend>Draw</legend>
                  {([1, 3] as const).map((n) => (
                    <label key={n}>
                      <input
                        type="radio"
                        checked={draft.draw === n}
                        onChange={() => edit({ ...draft, draw: n })}
                      />{' '}
                      Draw {n === 1 ? 'one' : 'three'}
                    </label>
                  ))}
                </fieldset>
                <fieldset>
                  <legend>Scoring</legend>
                  {(['Standard', 'Vegas', 'None'] as const).map((scoring) => (
                    <label key={scoring}>
                      <input
                        type="radio"
                        checked={draft.scoring === scoring}
                        onChange={() => edit({ ...draft, scoring })}
                      />{' '}
                      {scoring}
                    </label>
                  ))}
                </fieldset>
                {(['timed', 'bar', 'keep', 'olive'] as const).map((k, i) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      disabled={k === 'keep' && draft.scoring !== 'Vegas'}
                      checked={draft[k]}
                      onChange={(e) => edit({ ...draft, [k]: e.target.checked })}
                    />{' '}
                    {['Timed game', 'Status bar', 'Keep Vegas score', 'Olive green table'][i]}
                  </label>
                ))}
                <small>Changing the draw or scoring deals a new game.</small>
              </div>
            ) : modal === 'Help' ? (
              <p>
                Build columns downward in alternating colors. Only Kings may start empty columns. Click an exposed
                face-down card to flip it. Drag cards or tap a card and its destination. Double-click a top card to
                send it home, starting with Aces and building up by suit.
                <br />
                <br />
                F2 deals. Ctrl+Z undoes. Choose Game → Deck to change card backs.
              </p>
            ) : modal === 'Game Won' ? (
              <p>You won! {options.scoring !== 'None' && 'Score: ' + scoreText} Play again?</p>
            ) : (
              <p>
                Solitaire • Adrien OS 95
                <br />
                Klondike for one player.
              </p>
            )}
            <footer>
              <button autoFocus onClick={confirm}>
                {modal === 'Game Won' ? 'Yes' : 'OK'}
              </button>
              {!['About Solitaire', 'Help'].includes(modal) && (
                <button onClick={() => show(undefined)}>{modal === 'Game Won' ? 'No' : 'Cancel'}</button>
              )}
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}

function Victory({ piles, finish }: { piles: number[][]; finish: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      context = canvas.getContext('2d')!;
    const w = (canvas.width = canvas.clientWidth),
      h = (canvas.height = canvas.clientHeight);
    const cards = Array.from(canvas.parentElement!.querySelectorAll<HTMLElement>('.solFrames .solCard'));
    const cw = Math.round((w * 71) / 586),
      ch = Math.round((cw * 96) / 71);
    context.imageSmoothingEnabled = false;
    const balls: { i: number; x: number; y: number; vx: number; vy: number }[] = [];
    let count = 0,
      frame = 0,
      last = 0,
      next = 0;
    function animate(t: number) {
      frame = requestAnimationFrame(animate);
      if (t - last < 15) return;
      last = t;
      if (count < 52 && t >= next) {
        const id = piles[HOME[count % 4]][12 - Math.floor(count / 4)];
        balls.push({
          i: id,
          x: (w * (257 + 82 * (count % 4))) / 586,
          y: 5,
          vx: (count % 4 === 0 || Math.random() < 0.62 ? -1 : 1) * w * (0.009 + Math.random() * 0.009),
          vy: 0,
        });
        count++;
        next = t + 180;
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        const ball = balls[i];
        ball.vy += h / 960;
        ball.x += ball.vx;
        ball.y += ball.vy;
        if (ball.y > h - ch) {
          ball.y = h - ch;
          ball.vy = -Math.abs(ball.vy) * 0.82;
        }
        if (ball.x > w || ball.x < -cw) {
          balls.splice(i, 1);
          continue;
        }
        const x = Math.round(ball.x),
          y = Math.round(ball.y);
        context.fillStyle = 'white';
        context.fillRect(x, y, cw, ch);
        context.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
        cards[ball.i].querySelectorAll('img').forEach((img) => {
          if (!img.complete || !img.naturalWidth) return;
          if (img.classList.contains('solRoyal'))
            context.drawImage(img, x + cw * 0.17, y + ch * 0.115, cw * 0.66, ch * 0.77);
          else context.drawImage(img, x + 1, y + 1, cw - 2, ch - 2);
        });
      }
      if (count === 52 && !balls.length) {
        cancelAnimationFrame(frame);
        finish();
      }
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [piles]);
  return (
    <>
      <div hidden className="solFrames">
        {Array.from({ length: 52 }, (_, id) => (
          <Card key={id} id={id} back={0} />
        ))}
      </div>
      <canvas ref={ref} className="solVictory" onClick={finish} />
    </>
  );
}
