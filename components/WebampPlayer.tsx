import React, { useEffect, useRef } from 'react';

export interface PlaylistItem {
  url: string;
  artist?: string;
  title?: string;
  duration?: number;
}

interface WebampTrack {
  url: string;
  duration?: number;
  metaData: {
    artist: string;
    title: string;
  };
}

export const player: { current: WebampInstance | null } = { current: null };
interface WebampInstance {
  seekForward(seconds: number): void;
  play(): void;
  pause(): void;
  setVolume(n: number): void;
  setCurrentTrack(n: number): void;
  getMediaStatus(): string;
  media?: { getAnalyser(): AnalyserNode };
  onTrackDidChange(cb: (track: { url: string } | null) => void): () => void;
  renderWhenReady: (container: HTMLElement) => Promise<void>;
  dispose: () => void;
  onClose?: (cb: () => void) => () => void;
  onMinimize?: (cb: () => void) => () => void;
}

interface WebampConstructor {
  new (options: {
    initialSkin?: { url: string };
    initialTracks?: WebampTrack[];
    windowLayout?: {
      main?: { position: { left: number; top: number } };
      equalizer?: { position: { left: number; top: number } };
      playlist?: { position: { left: number; top: number } };
    };
  }): WebampInstance;
  browserIsSupported?: () => boolean;
}

declare global {
  interface Window {
    Webamp?: WebampConstructor;
  }
}

const WEBAMP_SCRIPT_ID = 'webamp-script';
import WEBAMP_SCRIPT_URL from '../node_modules/webamp/built/webamp.bundle.min.js?url';
const SKIN_URL = '/base-2.91.wsz';

export const loadPlaylist = async (): Promise<PlaylistItem[]> => {
  try {
    const response = await fetch('/music/playlist.json', { cache: 'no-store' });
    if (!response.ok) return [];
    const data = (await response.json()) as PlaylistItem[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const ensureWebampScript = async (): Promise<void> => {
  if (window.Webamp) return;

  const existing = document.getElementById(WEBAMP_SCRIPT_ID) as HTMLScriptElement | null;
  if (existing) {
    await new Promise<void>((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Webamp runtime.')), {
        once: true,
      });
    });
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.id = WEBAMP_SCRIPT_ID;
    script.src = WEBAMP_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Webamp runtime.'));
    document.body.appendChild(script);
  });
};

interface WebampPlayerProps {
  isMinimized: boolean;
  x: number;
  y: number;
  zIndex: number;
  onPlayerClose: () => void;
  onPlayerMinimize: () => void;
}

const WebampPlayerImpl: React.FC<WebampPlayerProps> = ({
  isMinimized,
  x,
  y,
  zIndex,
  onPlayerClose,
  onPlayerMinimize,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const webampRef = useRef<WebampInstance | null>(null);
  const applyWebampRootState = () => {
    const webampRoot = document.getElementById('webamp');
    if (!webampRoot) return;
    const mainWindow = document.querySelector('#webamp #main-window') as HTMLElement | null;
    const equalizerWindow = document.querySelector('#webamp #equalizer-window') as HTMLElement | null;
    const playlistWindow = document.querySelector('#webamp #playlist-window') as HTMLElement | null;

    webampRoot.style.display = 'block';
    webampRoot.style.position = 'absolute';
    webampRoot.style.left = `${x}px`;
    webampRoot.style.top = `${y}px`;
    webampRoot.style.zIndex = String(isMinimized ? 1 : zIndex);
    webampRoot.style.visibility = isMinimized ? 'hidden' : 'visible';
    webampRoot.style.pointerEvents = isMinimized ? 'none' : 'auto';

    // Some Webamp panes can remain visible after minimize; force all panes hidden/shown together.
    const paneDisplay = isMinimized ? 'none' : '';
    if (mainWindow) mainWindow.style.display = paneDisplay;
    if (equalizerWindow) equalizerWindow.style.display = paneDisplay;
    if (playlistWindow) playlistWindow.style.display = paneDisplay;
  };

  useEffect(() => {
    let mounted = true;
    let unsubscribeClose: (() => void) | undefined;
    let unsubscribeMinimize: (() => void) | undefined;

    const init = async () => {
      await ensureWebampScript();
      if (!mounted || !containerRef.current || !window.Webamp) return;
      if (window.Webamp.browserIsSupported && !window.Webamp.browserIsSupported())
        throw new Error('Unsupported browser');

      const playlist = await loadPlaylist();
      if (!mounted || !containerRef.current) return;
      const tracks: WebampTrack[] = playlist.map((track) => ({
        metaData: {
          artist: track.artist ?? 'Unknown Artist',
          title: track.title ?? track.url.split('/').pop() ?? 'Unknown Track',
        },
        url: track.url,
        duration: track.duration,
      }));

      const webamp = new window.Webamp({
        initialSkin: { url: SKIN_URL },
        initialTracks: tracks,
        windowLayout: {
          main: { position: { left: 0, top: 0 } },
          equalizer: { position: { left: 0, top: 116 } },
          playlist: { position: { left: 0, top: 232 } },
        },
      });

      webampRef.current = webamp;
      webamp.onTrackDidChange((t) => {
        if (mounted)
          window.dispatchEvent(
            new CustomEvent('song', {
              detail:
                playlist.find(
                  (p) => new URL(p.url, location.href).href === new URL(t?.url || '/', location.href).href,
                )?.title || '',
            }),
          );
      });
      if (webamp.onClose) {
        unsubscribeClose = webamp.onClose(() => {
          onPlayerClose();
        });
      }
      if (webamp.onMinimize) {
        unsubscribeMinimize = webamp.onMinimize(() => {
          onPlayerMinimize();
        });
      }

      await webamp.renderWhenReady(containerRef.current);
      if (!mounted) return;
      player.current = webamp;
      window.dispatchEvent(new Event('player-ready'));
      applyWebampRootState();
    };

    init().catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Failed to start Webamp.';
      if (mounted) window.dispatchEvent(new Event('player-error'));
      console.error(message);
    });

    return () => {
      mounted = false;
      player.current = null;
      if (unsubscribeClose) unsubscribeClose();
      if (unsubscribeMinimize) unsubscribeMinimize();
      if (webampRef.current) {
        webampRef.current.dispose();
        webampRef.current = null;
      }
    };
  }, [onPlayerClose, onPlayerMinimize]);

  useEffect(() => {
    applyWebampRootState();
  }, [isMinimized, x, y, zIndex]);

  return (
    <div ref={containerRef} className="absolute inset-0 bg-transparent overflow-visible pointer-events-none" />
  );
};

export default WebampPlayerImpl;
