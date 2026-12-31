import React, { useState, useEffect, useRef } from 'react';
import { background, folders, titles, type Action, type Prefs } from './catalog';

export function Display({
  prefs,
  apply,
  preview,
  unlocked,
  close,
}: {
  prefs: Prefs;
  apply: (p: Prefs) => void;
  preview: (p: Prefs) => void;
  unlocked: boolean;
  close: () => void;
}) {
  const [p, set] = useState(prefs),
    [tab, choose] = useState('Background');
  const update = (change: Partial<Prefs>) => set({ ...p, ...change });
  const check = (key: 'crt' | 'sounds' | 'powerSounds' | 'gradient' | 'startup', label: string) => (
    <label>
      <input type="checkbox" checked={p[key]} onChange={(e) => update({ [key]: e.target.checked })} /> {label}
    </label>
  );
  return (
    <>
      <div className="flex flex-wrap">
        {['Background', 'Screen Saver', 'Appearance', 'Sounds'].map((t) => (
          <button key={t} aria-pressed={t === tab} onClick={() => choose(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="win95-bevel p-3 grid gap-3">
        <div className="mx-auto w-44 bg-[#aaa] win95-bevel p-2">
          <div className="win95-bevel-inset h-24 grid place-items-center" style={background(p)}>
            <div className="win95-bevel bg-[#c0c0c0] p-0.5 w-28 text-[11px]">
              <b
                className="block text-white px-1"
                style={{ background: p.gradient ? 'linear-gradient(90deg,' + p.bar + ',#1084d0)' : p.bar }}
              >
                Active Window
              </b>
              <div className="p-1">Sample text</div>
            </div>
          </div>
          <div className="ml-auto w-2 h-1 mt-1 bg-green-300" />
        </div>
        {tab === 'Background' ? (
          <>
            <label>
              Wallpaper{' '}
              <select value={p.wall} onChange={(e) => update({ wall: e.target.value })}>
                {[
                  'Original',
                  'None',
                  'Clouds',
                  'Brick',
                  'Circuit Board',
                  'Adrien 95',
                  ...(unlocked ? ['Champion'] : []),
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Desktop color{' '}
              <input
                type="color"
                value={p.color}
                onChange={(e) => update({ color: e.target.value, wall: 'None' })}
              />
            </label>
          </>
        ) : tab === 'Screen Saver' ? (
          <>
            <div>
              <select
                aria-label="Screen saver"
                value={p.saver}
                onChange={(e) => update({ saver: e.target.value })}
              >
                {['None', '3D Pipes', 'Starfield', 'Bouncing Text', 'Mystify', 'Marquee', 'Spectrum'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>{' '}
              <button disabled={p.saver === 'None'} onClick={() => preview(p)}>
                Preview
              </button>
            </div>
            <label>
              Wait{' '}
              <input
                type="number"
                className="w-16"
                min="1"
                max="60"
                value={p.delay}
                onChange={(e) => update({ delay: Math.max(1, Math.min(60, +e.target.value)) })}
              />{' '}
              minutes
            </label>
            <label>
              Text <input value={p.marquee} maxLength={48} onChange={(e) => update({ marquee: e.target.value })} />
            </label>
          </>
        ) : tab === 'Appearance' ? (
          <>
            <label>
              Title color <input type="color" value={p.bar} onChange={(e) => update({ bar: e.target.value })} />
            </label>
            {check('gradient', 'Gradient title bars')}
            {check('crt', 'CRT scanlines and flicker')}
            {check('startup', 'Show startup sequence on page load')}
            <label>
              Icon size{' '}
              <select value={p.size} onChange={(e) => update({ size: +e.target.value })}>
                {[32, 40, 48, 56].map((n) => (
                  <option key={n} value={n}>
                    {n} pixels
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <>
            {check('sounds', 'Play desktop sound effects')}
            {check('powerSounds', 'Startup and shutdown sounds')}
          </>
        )}
      </div>
      <footer>
        <button
          onClick={() => {
            apply(p);
            close();
          }}
        >
          OK
        </button>
        <button onClick={close}>Cancel</button>
        <button onClick={() => apply(p)}>Apply</button>
      </footer>
    </>
  );
}

export function Clock() {
  const [now, set] = useState(new Date());
  const [month, change] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  useEffect(() => {
    const t = setInterval(() => set(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const shift = (n: number) => change(new Date(month.getFullYear(), month.getMonth() + n, 1));
  return (
    <div className="flex flex-wrap items-center justify-evenly gap-3">
      <div>
        <div className="flex items-center justify-between">
          <button onClick={() => shift(-1)}>&lt;</button>
          {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          <button onClick={() => shift(1)}>&gt;</button>
        </div>
        <div className="grid grid-cols-7 bg-white win95-bevel-inset text-center p-1">
          {'SMTWTFS'.split('').map((v, i) => (
            <b key={i}>{v}</b>
          ))}
          {Array.from(
            { length: month.getDay() + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() },
            (_, i) => {
              const d = i - month.getDay() + 1;
              return (
                <span
                  key={i}
                  className={
                    'p-1 ' +
                    (new Date(month.getFullYear(), month.getMonth(), d).toDateString() === now.toDateString()
                      ? 'bg-[#000080] text-white'
                      : '')
                  }
                >
                  {d > 0 ? d : ''}
                </span>
              );
            },
          )}
        </div>
      </div>
      <div className="text-center">
        <svg width="130" height="130" viewBox="-65 -65 130 130">
          <circle r="61" fill="white" stroke="gray" strokeWidth="3" />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0 -55 V-49" stroke="black" strokeWidth="3" transform={'rotate(' + i * 30 + ')'} />
          ))}
          {[now.getHours() * 30 + now.getMinutes() / 2, now.getMinutes() * 6, now.getSeconds() * 6].map(
            (angle, i) => (
              <line
                key={i}
                y2={-28 - i * 10}
                strokeWidth={5 - i * 2}
                stroke={i === 2 ? 'red' : 'black'}
                transform={'rotate(' + angle + ')'}
              />
            ),
          )}
        </svg>
        {now.toLocaleTimeString()}
      </div>
    </div>
  );
}

export function Prompt({
  dos,
  run,
  tree,
  names,
}: {
  dos: boolean;
  run: Action;
  tree: typeof folders;
  names: typeof titles;
}) {
  const [path, cd] = useState(['drive']),
    [lines, log] = useState(['Adrien OS 95    Type HELP for commands or EXIT for Windows.']),
    [value, set] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const dir = path[path.length - 1],
    prompt =
      (path[0] === 'cd' ? 'D' : path[0] === 'floppy' ? 'A' : 'C') +
      ':\\' +
      path
        .slice(1)
        .map((k) => names[k])
        .join('\\') +
      '>';
  useEffect(() => {
    input.current?.scrollIntoView({ block: 'nearest' });
  }, [lines]);
  function execute() {
    const raw = value.trim().toLowerCase().replaceAll('"', ''),
      cmd = raw.replace(/^cd +|^start +/, '').replace(/\.exe$/, '');
    const aliases: Record<string, string> = {
      notepad: 'about',
      'about me.txt': 'about',
      help: 'welcome',
      explorer: 'my-computer',
      control: 'panel',
      mspaint: 'paint',
      cmd: 'dos',
      exit: 'close',
      win: 'close',
      music: 'cd',
      'c:': 'drive',
      'd:': 'cd',
      'a:': 'floppy',
    };
    const match = (k: string) => k === cmd || names[k]?.toLowerCase() === cmd;
    const id =
      tree[dir]?.find(match) ||
      (Object.hasOwn(aliases, cmd) ? aliases[cmd] : undefined) ||
      Object.keys(names).find(match);
    let text = '';
    if (raw === 'cls' && dos) {
      log([]);
      set('');
      return;
    }
    if (raw === 'help' && dos)
      text =
        'DIR   CD <folder>   CD ..   CLS   VER   EXIT\nABOUT   PROJECTS   WINAMP   CONTACT   PAINT   EXPLORER\nType a file name to open it.';
    else if (raw === 'ver') text = 'Adrien OS 95 [Version 4.00.950]';
    else if (!dos) {
      if (id) run(id);
      else text = 'Program not found. Try cmd, winamp or projects.';
    } else if (raw === 'dir')
      text = tree[dir]?.map((k) => (tree[k] ? '<DIR>  ' : '       ') + names[k]).join('\n') || 'Empty directory';
    else if (raw === 'cd ..' || raw === 'cd..') cd(path.slice(0, -1).length ? path.slice(0, -1) : ['drive']);
    else if (raw === 'cd\\' || raw === 'cd \\') cd(['drive']);
    else if (!id || (!Object.hasOwn(names, id) && id !== 'close'))
      text = 'Bad command or file name. Type HELP for commands.';
    else if (raw.startsWith('cd ') || raw.endsWith(':')) {
      if (tree[id]) cd(raw.endsWith(':') ? [id] : [...path, id]);
      else text = 'Invalid directory';
    } else run(id);
    log([...lines, prompt + value, text].slice(-100));
    set('');
  }
  return (
    <form
      className={dos ? 'dos' : 'grid gap-3'}
      onClick={() => input.current?.focus()}
      onSubmit={(e) => {
        e.preventDefault();
        execute();
      }}
    >
      {dos ? (
        <pre className="whitespace-pre-wrap">{lines.join('\n')}</pre>
      ) : (
        <>
          <p>Type a program or folder name, such as winamp, paint, cmd or projects.</p>
          <p>{lines.length > 1 ? lines.at(-1) : ''}</p>
        </>
      )}
      <label className="flex">
        {dos ? prompt : 'Open: '}
        <input
          className="flex-1 min-w-0"
          autoFocus
          ref={input}
          value={value}
          onChange={(e) => set(e.target.value)}
          autoComplete="off"
          aria-label={dos ? 'Command line' : 'Open'}
          autoCapitalize="off"
          spellCheck={false}
        />
      </label>
      {!dos && (
        <footer>
          <button>OK</button>
          <button type="button" onClick={() => run('close')}>
            Cancel
          </button>
        </footer>
      )}
    </form>
  );
}
