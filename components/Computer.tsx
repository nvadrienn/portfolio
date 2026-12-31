import { playPowerSound, unlockPowerAudio, whenPowerAudioRuns } from './powerAudio';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import App from '../App';
import { read, defaults } from './catalog';
import { drawBootLogo, drawSky } from './bootArt';
import './computer.css';

import { PowerContext, type Destination, type Power } from './PowerContext';
type Phase = 'bios' | 'menu' | 'splash' | 'loading' | 'desktop' | 'stopping' | 'off';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const menuItems = ['Normal', 'Safe mode', 'MS-DOS Prompt'];

function Splash({ skip }: { skip: () => void }) {
  const sky = useRef<HTMLCanvasElement>(null),
    logo = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    drawSky(sky.current!);
    drawBootLogo(logo.current!);
  }, []);
  return (
    <button className="bootSky" aria-label="Skip startup" onClick={skip}>
      <canvas ref={sky} className="bootClouds" />
      <canvas ref={logo} className="bootLogo" />
      <strong className="bootBrand">Adrien N.</strong>
      <span className="bootSkip">Esc / Click to skip</span>
      <span className="bootStrip" />
    </button>
  );
}

export default function Computer() {
  const [phase, change] = useState<Phase>(() =>
    location.hash || reduced() || read('preferences', defaults).startup === false ? 'desktop' : 'bios',
  );
  const [mode, setMode] = useState<Destination>('normal');
  const [choice, select] = useState(0);
  const [visible, setVisible] = useState(() => !document.hidden);
  const [restored, setRestored] = useState(false);
  const played = useRef(false);
  useEffect(() => {
    const visibility = () => setVisible(!document.hidden);
    const onShow = (e: PageTransitionEvent) => {
      visibility();
      if (
        !e.persisted ||
        !soundEnabled() ||
        mode !== 'normal' ||
        location.hash ||
        reduced() ||
        read('preferences', defaults).startup === false
      )
        return;
      // A back/forward cache restore keeps this component and its refs alive.
      if (phase === 'desktop' || phase === 'loading' || phase === 'splash') {
        played.current = false;
        setRestored(true);
      }
    };
    window.addEventListener('pageshow', onShow);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('pageshow', onShow);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [mode, phase]);
  const soundEnabled = () => read('preferences', defaults).powerSounds !== false;
  const startSound = useCallback((gesture: boolean) => {
    if (played.current || !soundEnabled()) return;
    played.current = playPowerSound(true, gesture);
  }, []);
  useEffect(() => {
    if (!visible || mode !== 'normal' || played.current || !soundEnabled()) return;
    const returning = restored && (phase === 'desktop' || phase === 'loading');
    if (phase === 'bios' || phase === 'splash' || returning) unlockPowerAudio();
    if (phase !== 'splash' && !returning) return;
    const unsubscribe = whenPowerAudioRuns(() => {
      if (!document.hidden) {
        startSound(false);
        if (restored) setRestored(false);
      }
    });
    // Do not let a blocked sound fire much later during desktop use.
    const timeout = restored ? window.setTimeout(() => setRestored(false), 3000) : undefined;
    return () => {
      clearTimeout(timeout);
      unsubscribe?.();
    };
  }, [phase, mode, startSound, visible, restored]);
  function skip() {
    change('desktop');
  }
  const next = useRef<Power>('off');
  const power = useCallback(
    (action: Power) => {
      setRestored(false);
      if (mode !== 'safe' && soundEnabled()) playPowerSound(false);
      next.current = action;
      change('stopping');
    },
    [mode],
  );
  function boot(which: number) {
    if (which === 0) startSound(true);
    setMode((['normal', 'safe', 'dos'] as const)[which]);
    select(0);
    change(which === 0 && !reduced() ? 'splash' : 'desktop');
  }
  function restart() {
    played.current = false;
    if (soundEnabled()) unlockPowerAudio();
    if (reduced()) startSound(true);
    setMode('normal');
    select(0);
    change(reduced() ? 'desktop' : 'bios');
  }
  useLayoutEffect(() => {
    if (phase !== 'desktop') document.body.classList.remove('crt', 'flicker');
  }, [phase]);
  useEffect(() => {
    if (phase === 'desktop' || (!visible && (phase === 'bios' || phase === 'splash'))) return;
    let timer: number | undefined;
    if (phase === 'bios') timer = window.setTimeout(() => change('splash'), 1150);
    if (phase === 'splash') timer = window.setTimeout(() => change('loading'), 3050);
    if (phase === 'loading') timer = window.setTimeout(() => change('desktop'), 280);
    if (phase === 'stopping')
      timer = window.setTimeout(
        () => {
          if (next.current === 'off') change('off');
          else if (next.current === 'dos') boot(2);
          else restart();
        },
        reduced() ? 0 : 1050,
      );
    function keys(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
      if (phase === 'menu') {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          select((choice + (e.key === 'ArrowDown' ? 1 : 2)) % 3);
        } else if (/^[1-3]$/.test(e.key)) {
          e.preventDefault();
          boot(+e.key - 1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          boot(choice);
        } else if (e.key === 'Escape') boot(0);
      } else if (phase === 'bios' || phase === 'splash') {
        if (e.key === 'F8') {
          e.preventDefault();
          change('menu');
        } else if (e.key !== 'Escape' && e.target instanceof HTMLButtonElement) {
          return;
        } else if (['Escape', 'Enter', ' '].includes(e.key)) {
          e.preventDefault();
          skip();
        }
      } else if (phase === 'off' && e.key === 'Enter') {
        e.preventDefault();
        restart();
      }
    }
    window.addEventListener('keydown', keys);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', keys);
    };
  }, [phase, choice, visible]);
  if (phase === 'desktop')
    return (
      <PowerContext.Provider value={{ power, mode }}>
        <App />
      </PowerContext.Provider>
    );
  return (
    <main className="boot95">
      {phase === 'bios' && (
        <div
          className="bootText"
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest('button')) skip();
          }}
        >
          <div className="biosChip">AN</div>
          <strong>Adrien Systems BIOS v4.95</strong>
          <br />
          Copyright (C) 1995, Adrien N.
          <p>
            Portfolio PC • 80486 DX2 at 66 MHz
            <br />
            Memory Test : 16384K OK
          </p>
          <p className="postDrives">
            Primary Master &nbsp;: Portfolio HD
            <br />
            Secondary Master: Music CD-ROM
          </p>
          <p className="postLoad">
            Starting Windows 95<span className="bootBlink">...</span>
          </p>
          <footer>
            <button onClick={() => change('menu')}>F8 • Startup menu</button>
            <button onClick={skip}>Esc • Skip</button>
          </footer>
        </div>
      )}
      {phase === 'menu' && (
        <div className="bootText">
          <strong>Windows 95 Startup Menu</strong>
          <br />
          =======================
          <p>Choose how to start Adrien’s portfolio.</p>
          {menuItems.map((item, i) => (
            <button
              className="bootOption"
              key={item}
              aria-pressed={choice === i}
              onFocus={() => select(i)}
              onClick={() => boot(i)}
            >
              {i + 1}. {item}
            </button>
          ))}
          <p>
            {
              [
                'Load the desktop with your saved settings.',
                'Start without wallpaper, screen effects or sound effects.',
                'Open the portfolio command prompt. Type EXIT to return.',
              ][choice]
            }
          </p>
          <footer>↑ ↓ Select &nbsp; Enter Start</footer>
        </div>
      )}
      {phase === 'splash' && <Splash skip={skip} />}
      {phase === 'loading' && (
        <div className="bootTeal" role="status" aria-label="Starting desktop">
          <svg viewBox="0 0 16 24" width="16" height="24" fill="white" stroke="black" strokeWidth="2">
            <path d="M1 1H15M3 2V7L8 12L3 17V22H13V17L8 12L13 7V2ZM1 23H15" />
            <path fill="black" stroke="none" d="M5 6H11L8 9ZM5 20L8 17L11 20Z" />
          </svg>
        </div>
      )}
      {phase === 'stopping' && (
        <div className="bootWait" role="status">
          <img src="/windowsstarticon.png" alt="" />
          Please wait while your computer shuts down.
        </div>
      )}
      {phase === 'off' && (
        <div className="bootOff">
          <p>It’s now safe to turn off your computer.</p>
          <button onClick={restart}>Power on</button>
        </div>
      )}
    </main>
  );
}
