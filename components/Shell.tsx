import { playPowerSound, stopPowerSound } from './powerAudio';
import { PowerContext, type Power } from './PowerContext';
import React, { useEffect, useState, useRef } from 'react';
import {
  apps,
  background,
  copyLink,
  defaults,
  descriptions,
  folders,
  read,
  save,
  titles,
  type MenuItem,
  type Prefs,
} from './catalog';
import { ShellContext, type Point } from './ShellContext';
import { Clock, Display, Prompt } from './Utilities';
import { Saver } from './Saver';
import Desktop from './Desktop';
import { loadPlaylist, player, type PlaylistItem } from './WebampPlayer';
import type { DesktopAppId, WindowData } from '../types';

type Props = {
  windows: Record<DesktopAppId, WindowData>;
  setWindows: React.Dispatch<React.SetStateAction<Record<DesktopAppId, WindowData>>>;
  open: (id: DesktopAppId) => void;
  empty: (v: boolean) => void;
  files: { name: string; url?: string; fileType?: string; folderKey?: string; parent: string }[];
  image: (title: string, src: string) => void;
  desktop: Record<string, React.ReactNode>;
  children: React.ReactNode;
};
let audio: AudioContext | undefined;
function beep(hz: number) {
  try {
    audio ??= new AudioContext();
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.value = hz;
    gain.gain.value = 0.04;
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.13);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.14);
  } catch {}
}
function useSaved<T>(key: string, value: T) {
  const [v, set] = useState(() => read(key, value));
  useEffect(() => save(key, v), [v, key]);
  return [v, set] as const;
}
export default function Shell({ windows, setWindows, open, empty, files, image, desktop, children }: Props) {
  const { mode, power } = React.useContext(PowerContext);
  const [saved, apply] = useSaved('preferences', defaults);
  const prefs = React.useMemo(
    () =>
      mode === 'safe' ? { ...defaults, powerSounds: false, crt: false, wall: 'None' } : { ...defaults, ...saved },
    [saved, mode],
  );
  const [dosBoot, setDosBoot] = useState(mode === 'dos');
  const [action, setAction] = useState<Power>('off');
  const [dialog, show] = useState(mode === 'dos' ? 'dos' : prefs.welcome ? 'welcome' : '');
  const [history, back] = useState<string[]>([]);
  const [recent, remember] = useSaved<string[]>('recent', []);
  const [links, setLinks] = useSaved<string[]>('links', []);
  const [custom, setCustom] = useSaved<Record<string, string>>('custom', {});
  const [contents, setContents] = useSaved<Record<string, string[]>>('contents', {});
  const [order, arrange] = useSaved('order', '');
  const [redraw, refresh] = useState(0);
  const [tracks, setTracks] = useState<PlaylistItem[]>([]);
  const [track, playing] = useState('');
  const [volume, setVolume] = useSaved('volume', 70);
  const [popup, pop] = useState<{ x: number; y: number; items: MenuItem[] }>();
  const [saver, preview] = useState<Prefs>();
  const [unlocked, unlock] = useSaved('champion', false);
  const [details, toggle] = useSaved('details', false);
  const [query, search] = useState('');
  const [tip, next] = useState(() => Math.floor(Math.random() * 4));
  const [point, move] = useState<Point>();
  useEffect(() => {
    move(read<Point | undefined>('position-' + dialog, undefined));
  }, [dialog]);
  const [clip, copy] = useState('');
  const [hidden, hide] = useState(false);

  const [toast, notify] = useState('');
  const skip = useRef(false);
  const [pending, queue] = useState<number>();
  const [loading, wait] = useState(false);
  const active = Object.values(windows)
    .filter((w) => w.isOpen && !w.isMinimized)
    .sort((a, b) => b.zIndex - a.zIndex)[0]?.id;
  const names: Record<string, string> = { ...titles, ...custom };
  const tree: Record<string, string[]> = { ...folders, cd: [], certificates: [] };
  for (const k of Object.keys(custom)) tree[k] = contents[k] || [];
  tracks.forEach((t, i) => {
    names['mp3-' + i] = (t.title || t.url) + '.mp3';
    tree.cd.push('mp3-' + i);
  });
  files.forEach((file, i) => {
    names['file-' + i] = file.name;
    (tree[file.parent] ??= []).push('file-' + i);
  });
  const addLink = (key: string) => {
    if (!names[key]) return;
    setLinks((prev) => [...new Set([...prev, key])]);
    notify('Shortcut added to the desktop.');
  };
  const menu = (x: number, y: number, items: MenuItem[]) =>
    pop({
      x: Math.max(0, Math.min(innerWidth - 214, x)),
      y: Math.max(0, Math.min(innerHeight - items.length * 31 - 10, y)),
      items,
    });
  function context(e: React.MouseEvent, id: string, launch = () => run(id)) {
    e.stopPropagation();
    e.preventDefault();
    const items: MenuItem[] = [
      ['Open', launch],
      [
        'Explore',
        () =>
          run(
            'explore:' +
              (tree[id]
                ? id
                : (id.startsWith('file-') ? files[Number(id.slice(5))]?.parent : undefined) ||
                  (id.startsWith('mp3-') ? 'cd' : 'docs')),
          ),
      ],
      ['Create Shortcut', () => addLink(id)],
      ['Copy Link', () => copyLink(id)],
      ['Copy Shortcut', () => copy(id)],
    ];
    if (id.startsWith('local')) items.splice(3, 1);
    if (dialog.startsWith('local') && tree[dialog]?.includes(id))
      items.push([
        'Remove from Folder',
        () => setContents({ ...contents, [dialog]: tree[dialog].filter((k) => k !== id) }),
      ]);
    if (links.includes(id)) items.push(['Remove Shortcut', () => setLinks(links.filter((k) => k !== id))]);
    items.push(['Properties', () => run(id === 'my-computer' ? 'system' : 'prop:' + id)]);
    menu(e.clientX, e.clientY, items);
  }
  function layout(mode: string) {
    setWindows((old) => {
      const wins = Object.values(old).filter((w) => w.isOpen && (mode === 'restore' || !w.isMinimized));
      const list = wins.filter((w) => w.showChrome !== false);
      const next = { ...old },
        cols = Math.max(1, Math.ceil(Math.sqrt(list.length))),
        rows = Math.ceil(list.length / cols);
      wins.forEach((w) => {
        const key = w.id as DesktopAppId;
        if (mode === 'minimize' || mode === 'restore') {
          next[key] = { ...w, isMinimized: mode === 'minimize' };
          return;
        }
        if (w.showChrome === false) return;
        const i = list.indexOf(w),
          tile = mode === 'tile',
          width = Math.floor(innerWidth / cols),
          height = Math.floor((innerHeight - 48) / rows);
        next[key] = {
          ...w,
          isMaximized: false,
          position: tile
            ? { x: (i % cols) * width, y: Math.floor(i / cols) * height }
            : { x: 24 + i * 26, y: 20 + i * 26 },
          size: tile && !w.fixedSize ? { width, height } : w.size,
          zIndex: 20 + i,
        };
      });
      return next;
    });
  }
  const skipTimer = useRef<number | undefined>(undefined);
  function playTrack(index: number) {
    const p = player.current;
    if (!p) return;
    clearTimeout(skipTimer.current);
    p.setCurrentTrack(index);
    p.play();
    if (skip.current) {
      skip.current = false;
      skipTimer.current = window.setTimeout(() => {
        if (player.current === p && p.getMediaStatus() === 'PLAYING') {
          p.seekForward(3);
          notify('Oops. It skipped the best part.');
        }
      }, 2300);
    }
  }
  function run(key: string) {
    if (dosBoot && key !== 'dos') setDosBoot(false);
    if (key === 'hide' || key === 'unhide') {
      hide(key === 'hide');
      return;
    }
    pop(undefined);
    hide(false);
    search('');
    move(undefined);
    if (prefs.sounds) beep(key === 'close' ? 330 : 660);
    if (key === 'close') {
      show('');
      back([]);
      return;
    }
    if (key === 'back') {
      show(history.at(-1) || '');
      back(history.slice(0, -1));
      return;
    }
    if (key === 'help') key = 'welcome';
    if (key === 'sound') key = 'display';
    if (key === 'music') key = 'cd';
    if (key === 'image-viewer') {
      const i = files.findIndex((f) => f.name === windows['image-viewer'].title);
      if (i >= 0) key = 'file-' + i;
    }
    if (key === 'reset' || key === 'sort' || key === 'redraw') {
      if (key !== 'redraw') {
        save('icons', {});
        arrange(key);
      }
      refresh((n) => n + 1);
      return;
    }
    if (key === 'addHere') {
      if (clip && !clip.startsWith('local'))
        setContents({ ...contents, [dialog]: Array.from(new Set([...tree[dialog], clip])) });
      else notify('Copy an app or file shortcut first.');
      return;
    }
    if (key === 'paste') {
      if (clip) addLink(clip);
      else notify('Copy a shortcut first.');
      return;
    }
    if (['minimize', 'restore', 'tile', 'cascade'].includes(key)) {
      layout(key);
      hide(key === 'minimize');
      return;
    }
    if (key === 'details') {
      toggle(!details);
      hide(true);
      return;
    }
    if (key === 'refill') {
      empty(false);
      return;
    }
    if (key === 'emptyNow') {
      empty(true);
      show('');
      return;
    }
    if (key === 'shutdown') setAction('off');
    if (key.startsWith('bin:')) {
      const bin = key.slice(4);
      if (bin.startsWith('mp3')) skip.current = true;
      key = bin.startsWith('Untitled')
        ? 'secret'
        : bin.startsWith('definitely')
          ? 'error'
          : bin.startsWith('do_not')
            ? 'crash'
            : bin.startsWith('mp3')
              ? 'mp3-0'
              : 'note:' + bin;
    }
    if (key === 'secret' && windows.paint.isOpen) {
      notify('Close Paint first to protect your drawing.');
      return;
    }
    if (key === 'secret') {
      window.dispatchEvent(new Event('studio-art'));
      key = 'paint';
    }
    if (key.startsWith('mp3-')) {
      const index = Number(key.slice(4));
      if (player.current) playTrack(index);
      else queue(index);
      key = 'winamp';
    }
    if (key.startsWith('file-')) {
      const f = files[Number(key.slice(5))];
      if (!f?.url) {
        notify('This file has not been published yet.');
        return;
      }
      if (f.fileType === 'image') image(f.name, f.url);
      else window.open(f.url, '_blank', 'noopener,noreferrer');
    }
    if (
      names[key] &&
      (key.startsWith('projects') || key.startsWith('file-') || ['about', 'certificates'].includes(key))
    )
      remember((old) => [key, ...old.filter((k) => k !== key)].slice(0, 7));
    if (Object.hasOwn(apps, key) || key.startsWith('file-')) {
      if (Object.hasOwn(apps, key)) open(key as DesktopAppId);
      if (key === 'winamp' && !player.current) wait(true);
      show('');
      back([]);
      return;
    }
    if (!dialog && ['cd', 'drive', 'floppy', 'panel'].includes(key) && windows['my-computer'].isOpen)
      back(['explore:my-computer']);
    else if (dialog && dialog !== key) back((old) => [...old, dialog].slice(-10));
    else if (!dialog) back([]);
    show(key);
  }
  const current = useRef(run);
  current.current = run;
  useEffect(() => {
    loadPlaylist().then(setTracks);
    const hash = () => {
      try {
        const k = decodeURIComponent(location.hash.slice(1));
        if (/^file-\d+$/.test(k) && files[+k.slice(5)]?.fileType !== 'image') {
          current.current('prop:' + k);
        } else if (
          Object.hasOwn(apps, k) ||
          Object.hasOwn(folders, k) ||
          /^file-\d+$/.test(k) ||
          [
            'cd',
            'system',
            'dos',
            'clock',
            'network',
            'volume',
            'display',
            'note',
            'welcome',
            'find',
            'run',
            'song',
          ].includes(k)
        )
          current.current(k);
        else if (k === 'secret' || k === 'crash' || /^mp3-\d+$/.test(k)) current.current('prop:' + k);
      } catch {}
    };
    if (mode === 'normal') hash();
    window.addEventListener('hashchange', hash);
    const won = () => {
      unlock(true);
      notify('Champion wallpaper unlocked! See Display Properties.');
    };
    window.addEventListener('champion', won);
    return () => {
      window.removeEventListener('hashchange', hash);
      window.removeEventListener('champion', won);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle('crt', prefs.crt);
    document.body.classList.toggle('flicker', prefs.crt);
    document.documentElement.style.setProperty(
      '--title95',
      prefs.gradient ? 'linear-gradient(90deg,' + prefs.bar + ',#1084d0)' : prefs.bar,
    );
    document.documentElement.style.setProperty('--icon95', prefs.size + 'px');
  }, [prefs]);
  useEffect(() => {
    let timer: number;
    function reset() {
      clearTimeout(timer);
      if (prefs.saver !== 'None' && !saver && dialog !== 'crash')
        timer = window.setTimeout(() => preview(prefs), prefs.delay * 60000);
    }
    reset();
    const events = ['pointermove', 'keydown', 'pointerdown', 'wheel'];
    events.forEach((e) => window.addEventListener(e, reset));
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [prefs, saver, dialog]);
  useEffect(() => {
    const update = () => {
      const p = player.current;
      if (!p) {
        if (!windows.winamp.isOpen) {
          playing('');
          wait(false);
          queue(undefined);
        }
        return;
      }
      wait(false);
      p.setVolume(volume);
      if (pending !== undefined && tracks[pending]) {
        playTrack(pending);
        queue(undefined);
      }
    };
    update();
    window.addEventListener('player-ready', update);
    const failed = () => {
      wait(false);
      notify('Unable to start Winamp. Close it and try again.');
    };
    window.addEventListener('player-error', failed);
    const song = (e: Event) => {
      playing((e as CustomEvent).detail);
    };
    window.addEventListener('song', song);
    return () => {
      window.removeEventListener('player-error', failed);
      window.removeEventListener('player-ready', update);
      window.removeEventListener('song', song);
    };
  }, [volume, pending, tracks, windows.winamp.isOpen]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => notify(''), 3200);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      const node = e.target as Element;
      if (!node.closest('.popup95')) pop(undefined);
      if (node.closest('[data-window],#webamp')) hide(true);
      if (node.closest('#webamp') && active !== 'winamp') open('winamp');
    };
    const keys = (e: KeyboardEvent) => {
      if (saver) {
        preview(undefined);
        e.preventDefault();
        return;
      }
      if (dialog === 'crash') {
        e.preventDefault();
        show('');
        return;
      }
      if (e.key === 'Escape') {
        if (popup) pop(undefined);
        else if (dialog && !hidden) run('close');
        return;
      }
      if (dosBoot && dialog === 'dos') return;
      if ((e.altKey && e.key === 'Tab') || e.key === 'F6') {
        e.preventDefault();
        const list = Object.values(windows).filter((w) => w.isOpen);
        const ids = list.map((w) => w.id);
        if (dialog) ids.push('utility');
        const i = ids.indexOf(dialog && !hidden ? 'utility' : active);
        const next = ids[(i + (e.shiftKey ? ids.length - 1 : 1)) % ids.length];
        if (next === 'utility') hide(false);
        else if (next) {
          hide(true);
          open(next as DesktopAppId);
          notify(windows[next as DesktopAppId].title);
        }
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', keys);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', keys);
    };
  });
  const tips = [
    'Open Winamp to hear Adrien’s original music.',
    'Try Master RNG in My Projects → games.',
    'Right-click the desktop to change the wallpaper.',
    'The floppy disk holds a drawing you can edit in Paint.',
  ];
  const id = dialog.replace(/^explore:|^prop:/, '');
  const drag = useRef<Point | null>(null);
  const list = (keys: string[]) => (
    <div className={'folder95 ' + (details ? 'list95' : '')}>
      {!keys.length && (
        <span className="col-span-full p-2">
          {dialog === 'find' ? 'No matching files.' : 'This folder is empty.'}
        </span>
      )}
      {keys.map((k) => (
        <button key={k} title={names[k]} onClick={() => run(k)} onContextMenu={(e) => context(e, k)}>
          <img
            alt=""
            src={
              k === 'chess'
                ? '/chess.svg'
                : k === 'cd' || k.startsWith('mp3-') || k === 'winamp'
                  ? '/winamplogo.png'
                  : k === 'panel' || k === 'drive' || k === 'system'
                    ? '/mycomputericon.png'
                    : k === 'paint' || k === 'secret'
                      ? '/painttttttt.png'
                      : tree[k]
                        ? '/foldericon.png'
                        : '/notepadicon.png'
            }
          />
          <span>{names[k]}</span>
          {details && <small>{tree[k] ? 'Folder' : k.startsWith('mp3-') ? 'Audio' : 'Shortcut'}</small>}
        </button>
      ))}
    </div>
  );

  function content() {
    if (dialog.startsWith('prop:'))
      return (
        <>
          <b>{names[id] || id}</b>
          <hr />
          <p>{descriptions[id] || (tree[id] ? 'Folder • ' + tree[id].length + ' items' : 'Portfolio shortcut')}</p>
          {id.startsWith('projects-') && (
            <p>
              Creator: Adrien
              <br />
              Category: {id === 'projects-websites' ? 'Web' : 'Games'}
            </p>
          )}
          <footer>
            <button onClick={() => run(id)}>Open</button>
            <button onClick={() => run('close')}>OK</button>
          </footer>
        </>
      );
    if (tree[id])
      return (
        <>
          <div className="flex gap-1">
            <button disabled={!history.length} onClick={() => run('back')}>
              ◄ Back
            </button>
            <button onClick={() => toggle(!details)}>{details ? 'Large Icons' : 'Details'}</button>
            {id.startsWith('local') && <button onClick={() => run('addHere')}>Paste Shortcut</button>}
            {id === 'cd' && <button onClick={() => run('mp3-0')}>Play CD</button>}
          </div>
          {list(tree[id])}
          <div className="win95-bevel-inset px-2">
            {tree[id].length} object(s){id === 'my-computer' ? '  |  Virtual drives' : ''}
          </div>
        </>
      );
    switch (dialog) {
      case 'display':
        return (
          <Display
            prefs={mode === 'safe' ? { ...defaults, ...saved } : prefs}
            apply={apply}
            preview={preview}
            unlocked={unlocked}
            close={() => run('close')}
          />
        );
      case 'clock':
        return <Clock />;
      case 'run':
      case 'dos':
        return <Prompt tree={tree} names={names} dos={id === 'dos'} run={run} />;
      case 'welcome':
        return (
          <>
            <div className="text-white bg-gradient-to-r from-[#000080] to-sky-600 p-4 text-3xl font-bold italic">
              Adrien<span className="font-normal"> 95</span>
            </div>
            <fieldset className="p-3">
              <legend>Did you know...</legend>
              <p className="min-h-12">{tips[tip]}</p>
              <button onClick={() => next((tip + 1) % tips.length)}>Next Tip</button>
            </fieldset>
            <label>
              <input
                type="checkbox"
                checked={prefs.welcome}
                onChange={(e) => apply({ ...prefs, welcome: e.target.checked })}
              />{' '}
              Show this screen at startup
            </label>
            <footer>
              <button onClick={() => run('projects')}>Explore Projects</button>
              <button onClick={() => run('mp3-0')}>Play Music</button>
              <button onClick={() => run('close')}>Close</button>
            </footer>
          </>
        );
      case 'find':
        return (
          <>
            <label>
              Named: <input autoFocus value={query} onChange={(e) => search(e.target.value)} />
            </label>
            {list(
              Object.keys(names).filter(
                (k) =>
                  (Object.hasOwn(apps, k) || tree[k] || k.startsWith('mp3-') || k.startsWith('file-')) &&
                  names[k].toLowerCase().includes(query.toLowerCase()),
              ),
            )}
          </>
        );
      case 'network':
        return (
          <>
            <b>Portfolio Network</b>
            <p>Simulated connection • 56 Kbps</p>
            <p>Browser status: {navigator.onLine ? 'Online' : 'Offline'}</p>
            <button onClick={() => run('internet-explorer')}>Open Internet Explorer</button>
          </>
        );
      case 'volume':
        return (
          <div className="grid justify-items-center gap-2">
            <label htmlFor="vol95">Winamp • {volume}%</label>
            <input
              id="vol95"
              type="range"
              min="0"
              max="100"
              style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
              value={volume}
              onChange={(e) => setVolume(+e.target.value)}
            />
            <button onClick={() => setVolume(volume ? 0 : 70)}>{volume ? 'Mute' : 'Unmute'}</button>
            <label>
              <input
                type="checkbox"
                checked={prefs.sounds}
                onChange={(e) => apply({ ...prefs, sounds: e.target.checked })}
              />{' '}
              Desktop sounds
            </label>
            <label>
              <input
                type="checkbox"
                checked={prefs.powerSounds}
                disabled={mode === 'safe'}
                onChange={(e) => {
                  if (!e.target.checked) stopPowerSound();
                  apply({ ...prefs, powerSounds: e.target.checked });
                }}
              />{' '}
              Startup and shutdown sounds
            </label>
            <div className="flex gap-2">
              <button disabled={!prefs.powerSounds} onClick={() => playPowerSound(true)}>
                Test startup
              </button>
              <button disabled={!prefs.powerSounds} onClick={() => playPowerSound(false)}>
                Test shutdown
              </button>
            </div>
          </div>
        );
      case 'song':
        return (
          <>
            <p>{track || 'No track loaded'}</p>
            <footer>
              <button onClick={() => run('cd')}>Browse CD</button>
              <button onClick={() => run('winamp')}>Winamp</button>
            </footer>
          </>
        );
      case 'system':
        return (
          <div className="flex gap-5 p-3">
            <img src="/mycomputericon.png" className="w-20 h-20" alt="" />
            <div>
              <b>Adrien OS 95</b>
              <p>Version 4.00.950</p>
              <br />
              Registered to:<p>Adrien</p>
              <br />
              Skills:
              <p>
                Game development
                <br />
                Music production
                <br />
                Sound design
              </p>
              <br />
              Installed tools:<p>FL Studio</p>
              <button onClick={() => run('certificates')}>Certificates</button>
            </div>
          </div>
        );
      case 'shutdown':
        return (
          <>
            <div className="flex gap-4 p-2">
              <img alt="" src="/mycomputericon.png" className="w-10 h-10" />
              <div className="grid gap-2">
                <p>What do you want the computer to do?</p>
                {(['off', 'restart', 'dos'] as const).map((value, i) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="power"
                      checked={action === value}
                      onChange={() => setAction(value)}
                    />{' '}
                    {['Shut down the computer', 'Restart the computer', 'Restart in MS-DOS mode'][i]}
                  </label>
                ))}
                <small>Only this virtual desktop will be affected.</small>
              </div>
            </div>
            <footer>
              <button
                onClick={() => {
                  if (
                    windows.paint.isOpen &&
                    !window.dispatchEvent(new Event('paint-close', { cancelable: true }))
                  )
                    return;
                  clearTimeout(skipTimer.current);
                  player.current?.pause();
                  if (location.hash) window.history.replaceState(null, '', location.pathname + location.search);
                  power(action);
                }}
              >
                OK
              </button>
              <button onClick={() => run('close')}>Cancel</button>
            </footer>
          </>
        );
      case 'empty':
        return (
          <>
            <p>Empty the simulated Recycle Bin?</p>
            <footer>
              <button onClick={() => run('emptyNow')}>OK</button>
              <button onClick={() => run('close')}>Cancel</button>
            </footer>
          </>
        );
      case 'new':
        return (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!query.trim()) return;
              const k = 'local' + Date.now();
              setCustom({ ...custom, [k]: query.trim() });
              setLinks([...links, k]);
              run('close');
            }}
          >
            <label>
              Name: <input autoFocus maxLength={30} value={query} onChange={(e) => search(e.target.value)} />
            </label>{' '}
            <button>Create</button>
          </form>
        );
      case 'error':
        return (
          <>
            <p>This program has performed an illegal operation.</p>
            <p>It tried to open FL Studio before saving the project.</p>
            <footer>
              <button onClick={() => run('close')}>OK</button>
            </footer>
          </>
        );
      case 'note':
        return (
          <div className="win95-bevel-inset bg-white p-4 font-mono">
            Studio disk #1
            <br />
            <br />
            Open Studio.bmp to finish my sketch. Win a game of Minesweeper or Solitaire for a secret wallpaper.
          </div>
        );
      default:
        return (
          <div className="win95-bevel-inset bg-white p-4 font-mono">
            {dialog.includes('homework')
              ? 'Final draft, version twelve. The first eleven are also final.'
              : dialog.includes('taxes')
                ? 'Expenses: 1 new synth. Income: ask again later.'
                : dialog.includes('keyboard')
                  ? 'Space bar: 17 crumbs. Enter: 4. Escape: missing.'
                  : dialog.includes('htm')
                    ? 'Under construction since 1998. Please sign the guestbook.'
                    : 'You found the studio archives. Try the floppy drive in My Computer.'}
          </div>
        );
    }
  }
  return (
    <ShellContext.Provider
      value={{
        run,
        names,
        tree,
        menu,
        context,
        recent: recent.filter((k) => names[k]),
        utility: dialog ? names[id] || id : '',
        hidden,
        active: dialog && !hidden ? dialog : active,
        track,
        details,
        volume,
      }}
    >
      <div
        className={
          'relative h-[100dvh] w-full overflow-hidden select-none bg-no-repeat bg-center ' +
          (loading ? 'wait95 ' : '') +
          (details ? 'details95' : '')
        }
        style={background(prefs)}
      >
        {mode === 'safe' && <b className="absolute right-2 top-2 text-white text-xs">Safe Mode</b>}
        <div style={{ display: dosBoot && dialog === 'dos' ? 'none' : 'contents' }}>
          <Desktop key={redraw} links={links} order={order} icons={desktop} />
          {children}
        </div>
        {dialog && dialog !== 'crash' && (
          <section
            className={'utility95 win95-bevel' + (dosBoot && dialog === 'dos' ? ' fullDos' : '')}
            role="dialog"
            aria-label={names[id] || id}
            style={
              hidden
                ? { display: 'none' }
                : point && innerWidth >= 640
                  ? {
                      left: Math.max(0, Math.min(point.x, innerWidth - 460)),
                      top: Math.max(0, Math.min(point.y, innerHeight - 160)),
                      transform: 'none',
                    }
                  : undefined
            }
          >
            <header
              className="win95-title-bar flex items-center justify-between p-1 text-white font-bold touch-none"
              onPointerDown={(e) => {
                if ((e.target as Element).closest('button')) return;
                const r = e.currentTarget.getBoundingClientRect();
                drag.current = { x: e.clientX - r.x, y: e.clientY - r.y };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (drag.current)
                  move({
                    x: Math.max(
                      0,
                      Math.min(innerWidth - e.currentTarget.offsetWidth - 4, e.clientX - drag.current.x),
                    ),
                    y: Math.max(0, Math.min(innerHeight - 82, e.clientY - drag.current.y)),
                  });
              }}
              onPointerUp={() => {
                if (point) save('position-' + dialog, point);
                drag.current = null;
              }}
              onPointerCancel={() => (drag.current = null)}
            >
              <span className="truncate">
                {dialog.startsWith('prop:') ? 'Properties — ' : ''}
                {names[id] || id.slice(5)}
              </span>
              <span className="shrink-0">
                <button aria-label="Minimize dialog" onClick={() => hide(true)}>
                  _
                </button>{' '}
                <button aria-label="Close dialog" onClick={() => run('close')}>
                  X
                </button>
              </span>
            </header>
            <div key={dialog} className="grid gap-3 p-3 overflow-auto">
              {content()}
            </div>
          </section>
        )}

        {popup && (
          <div className="popup95 win95-bevel" style={{ left: popup.x, top: popup.y }}>
            {popup.items.map(([label, fn, disabled]) => (
              <button
                key={label}
                disabled={disabled}
                onClick={() => {
                  pop(undefined);
                  fn();
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {toast && (
          <div
            role="status"
            className="fixed right-2 bottom-14 z-[20001] bg-yellow-100 border border-black p-2 text-xs"
          >
            {toast}
          </div>
        )}
        {dialog === 'crash' && (
          <button
            className="fixed inset-0 bg-[#0000aa] z-[30000] text-white font-mono p-6"
            onClick={() => show('')}
          >
            <b className="text-[#000080] bg-gray-300 px-3">Adrien 95</b>
            <br />
            <br />
            Studio overload. Too many plugins in the mixer.
            <br />
            <br />
            Press any key or tap to return to the desktop.
          </button>
        )}
        {saver && <Saver prefs={saver} exit={() => preview(undefined)} />}
      </div>
    </ShellContext.Provider>
  );
}
