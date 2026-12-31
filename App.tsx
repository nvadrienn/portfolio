import SolitaireContent from './components/Solitaire';
import PaintContent from './components/Paint';
import ChessGame from './components/ChessGame';
import Shell from './components/Shell';
import {useShell} from './components/ShellContext';
import {read,save} from './components/catalog';
﻿import React, { useState, useCallback, useEffect } from 'react';
import Window from './components/Window';
import Taskbar from './components/Taskbar';
import WebampPlayer from './components/WebampPlayer';
import MinesweeperContent from './components/MinesweeperContent';
import { WindowData, DesktopAppId } from './types';
import { Diskcopy1, Drvspace4, CdMusic, Controls3000, Brush, Sol1, Shell3232, Shell3233, Winmine1, Mapi32IconAttach, BatExec, Wangimg128, Regedit204 } from '@react95/icons';

const SolitaireIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <Sol1 variant="32x32_4" className={className} />
);

const RECYCLE_BIN_STORAGE_KEY = 'retroDesktop.recycleBinState';
const TASKBAR_HEIGHT = 48;
const MOBILE_BREAKPOINT = 768;

const RecycleBinIcon: React.FC<{ isEmpty: boolean; className?: string; variant?: '32x32_4' | '16x16_4' }> = ({
  isEmpty,
  className = 'w-4 h-4',
  variant = '32x32_4'
}) => (isEmpty
  ? <Shell3232 variant={variant} className={className} />
  : <Shell3233 variant={variant} className={className} />
);

const ImageViewerContent: React.FC<{ title: string; src: string }> = ({ title, src }) => (
  <div className="flex h-full items-center justify-center bg-[#808080] p-3">
    <img
      src={src}
      alt={title}
      className="max-h-full max-w-full object-contain win95-bevel bg-white p-1"
      draggable={false}
    />
  </div>
);

const App: React.FC = () => {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === 'undefined' ? 1440 : window.innerWidth,
    height: typeof window === 'undefined' ? 900 : window.innerHeight
  }));
  const [activeImage, setActiveImage] = useState<{ title: string; src: string } | null>(null);
  const [isRecycleBinEmpty, setIsRecycleBinEmpty] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(RECYCLE_BIN_STORAGE_KEY) === 'empty';
  });

  const [windows, setWindows] = useState<Record<DesktopAppId, WindowData>>({
    'my-computer': {
      id: 'my-computer',
      title: 'My Computer',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 10,
      position: { x: 118, y: 50 },
      size: { width: 600, height: 420 },
      icon: <img src="/mycomputericon.png" alt="My Computer" className="w-4 h-4 object-contain" draggable={false} />,
      content: <MyComputerContent />
    },
    'about': {
      id: 'about',
      title: 'About Me.txt - Notepad',
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 100, y: 100 },
      size: { width: 520, height: 420 },
      icon: <img src="/notepadicon.png" alt="About Me" className="w-4 h-4 object-contain" draggable={false} />,
      content: <AboutContent />
    },
    'projects': {
      id: 'projects',
      title: 'My Projects',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 150, y: 80 },
      size: { width: 560, height: 420 },
      icon: <Regedit204 variant="16x16_4" className="w-4 h-4" />,
      content: <div />
    },
    'projects-games': {
      id: 'projects-games',
      title: 'games',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 190, y: 100 },
      size: { width: 560, height: 420 },
      icon: <Regedit204 variant="16x16_4" className="w-4 h-4" />,
      content: <div />
    },
    'projects-websites': {
      id: 'projects-websites',
      title: 'websites',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 210, y: 120 },
      size: { width: 560, height: 420 },
      icon: <Regedit204 variant="16x16_4" className="w-4 h-4" />,
      content: <div />
    },
    'projects-master-rng': {
      id: 'projects-master-rng',
      title: 'Master RNG',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 230, y: 140 },
      size: { width: 560, height: 420 },
      icon: <Regedit204 variant="16x16_4" className="w-4 h-4" />,
      content: <div />
    },
    'projects-avocado-clicker': {
      id: 'projects-avocado-clicker',
      title: 'Avocado Clicker',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 250, y: 160 },
      size: { width: 560, height: 420 },
      icon: <Regedit204 variant="16x16_4" className="w-4 h-4" />,
      content: <div />
    },
    'projects-platform-bouncer': {
      id: 'projects-platform-bouncer',
      title: 'Platform Bouncer',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 270, y: 180 },
      size: { width: 560, height: 420 },
      icon: <Regedit204 variant="16x16_4" className="w-4 h-4" />,
      content: <div />
    },
    'image-viewer': {
      id: 'image-viewer',
      title: 'Image Viewer',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 240, y: 70 },
      size: { width: 760, height: 560 },
      minSize: { width: 360, height: 280 },
      icon: <Wangimg128 variant="16x16_4" className="w-4 h-4" />,
      content: <div />,
      showMenuBar: false
    },
    'certificates': {
      id: 'certificates',
      title: 'Certificates',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 180, y: 100 },
      size: { width: 600, height: 420 },
      icon: <Regedit204 variant="16x16_4" className="w-4 h-4" />,
      content: <CertificatesContent />
    },
    'contact': {
      id: 'contact',
      title: 'Contact Me',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 200, y: 120 },
      size: { width: 520, height: 420 },
      icon: <img src="/inboxicon.png" alt="Contact" className="w-4 h-4 object-contain" draggable={false} />,
      content: <ContactContent />
    },
    'internet-explorer': {
      id: 'internet-explorer',
      title: 'Internet Explorer',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 220, y: 70 },
      size: { width: 860, height: 560 },
      icon: <img src="/internetexplorericon.png" alt="Internet Explorer" className="w-4 h-4 object-contain" draggable={false} />,
      content: <InternetExplorerContent />
    },
    'trash': {
      id: 'trash',
      title: 'Recycle Bin',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 300, y: 200 },
      size: { width: 420, height: 320 },
      icon: <RecycleBinIcon isEmpty={false} className="w-4 h-4" variant="16x16_4" />,
      content: <RecycleBinContent isEmpty={false} onEmptyBin={() => {}} />
    },
    'paint': {
      id: 'paint',
      title: 'untitled - Paint',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 260, y: 90 },
      size: { width: 760, height: 520 },
      icon: <img src="/0385f37b8854938a29ec3865012c0266-Photoroom.png" alt="Paint" className="w-4 h-4 object-contain" draggable={false} />,
      showMenuBar: false,
      content: <PaintContent />
    },
    'solitaire': {
      id: 'solitaire',
      title: 'Solitaire',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 90, y: 60 },
      size: { width: 596, height: 434 },
      minSize: { width: 340, height: 320 },
      icon: <SolitaireIcon className="w-4 h-4" />,
      showMenuBar: false,
      content: <SolitaireContent />
    },
    'minesweeper': {
      id: 'minesweeper',
      title: 'Minesweeper',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 140, y: 40 },
      fixedSize: true,
      size: { width: 355, height: 454 },
      minSize: { width: 355, height: 454 },
      icon: <Winmine1 variant="16x16_4" className="w-4 h-4" />,
      showMenuBar: false,
      content: <MinesweeperContent />
    },
    chess: {
      id: 'chess', title: 'Chess', isOpen: false, isMinimized: false, zIndex: 1,
      position: { x: 160, y: 24 }, size: { width: 710, height: 644 },
      minSize: { width: 340, height: 420 }, showMenuBar: false,
      icon: <img src="/chess.svg" alt="" className="w-4 h-4" />,
      content: <ChessGame />
    },
    'tetris': {
      id: 'tetris',
      title: 'TETRIS for Windows',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 120, y: 40 },
      size: { width: 940, height: 710 },
      minSize: { width: 860, height: 650 },
      icon: <img src="/tetrris.png" alt="Tetris" className="w-4 h-4 object-contain" draggable={false} />,
      showMenuBar: false,
      content: <TetrisContent />
    },
    'winamp': {
      id: 'winamp',
      title: 'Winamp',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
      position: { x: 100, y: 100 },
      icon: <img src="/winamplogo.png" alt="Winamp" className="w-4 h-4 object-contain" draggable={false} />,
      content: <div />,
      showChrome: false
    }
  });

  useEffect(() => {
    const frames = read<Record<string,Pick<WindowData,"position"|"size">>>("frames",{});
    setWindows(prev => Object.fromEntries(Object.entries(prev).map(([id,w])=>[id,{...w,...frames[id],size:w.fixedSize?w.size:frames[id]?.size??w.size}])) as typeof prev);
  },[]);
  useEffect(()=>{
    const timer=setTimeout(()=>save("frames",Object.fromEntries(Object.values(windows).map(w=>[w.id,{position:w.position,size:w.size}]))),180);
    return ()=>clearTimeout(timer);
  },[windows]);

  useEffect(() => {
    const handleResize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = viewport.width < MOBILE_BREAKPOINT;
  const desktopHeight = Math.max(320, viewport.height - TASKBAR_HEIGHT);

  const clampWindowFrame = useCallback((windowState: WindowData, nextPosition = windowState.position, nextSize = windowState.size) => {
    if(windowState.fixedSize && windowState.size){
      const {width,height}=viewport.width < 355 || desktopHeight < 454 ? {width:285,height:366} : windowState.size;
      const maxX=Math.max(0,viewport.width-width),maxY=Math.max(0,desktopHeight-height);
      return {size:{width,height},position:{x:Math.min(maxX,Math.max(0,nextPosition.x)),y:Math.min(maxY,Math.max(0,nextPosition.y))}};
    }
    const minWidth = windowState.minSize?.width ?? 300;
    const minHeight = windowState.minSize?.height ?? 220;
    const desiredWidth = nextSize?.width ?? 520;
    const desiredHeight = nextSize?.height ?? 420;

    const maxWidth = Math.max(Math.min(viewport.width - 16, desiredWidth), Math.min(minWidth, viewport.width - 16));
    const maxHeight = Math.max(Math.min(desktopHeight - 16, desiredHeight), Math.min(minHeight, desktopHeight - 16));
    const safeWidth = Math.max(260, maxWidth);
    const safeHeight = Math.max(180, maxHeight);
    const maxX = Math.max(0, viewport.width - safeWidth);
    const maxY = Math.max(0, desktopHeight - safeHeight);

    return {
      position: {
        x: Math.min(Math.max(0, nextPosition.x), maxX),
        y: Math.min(Math.max(0, nextPosition.y), maxY)
      },
      size: {
        width: safeWidth,
        height: safeHeight
      }
    };
  }, [desktopHeight, viewport.height, viewport.width]);

  const bringToFront = useCallback((id: DesktopAppId) => {
    setWindows(prev => {
      const target = prev[id];
      if (!target) return prev;
      const nextZ = Math.max(...Object.values(prev).map((win) => win.zIndex), 1) + 1;
      return {
        ...prev,
        [id]: { ...target, zIndex: nextZ, isMinimized: false, isOpen: true }
      };
    });
  }, []);

  const toggleMinimize = useCallback((id: DesktopAppId) => {
    setWindows(prev => {
      const target = prev[id];
      if (!target) return prev;
      if (target.isMinimized) {
        const nextZ = Math.max(...Object.values(prev).map((win) => win.zIndex), 1) + 1;
        return {
          ...prev,
          [id]: { ...target, isMinimized: false, isOpen: true, zIndex: nextZ }
        };
      }
      return {
        ...prev,
        [id]: { ...target, isMinimized: true }
      };
    });
  }, []);

  const closeWindow = useCallback((id: DesktopAppId) => {
    if(id==="paint"&&!window.dispatchEvent(new Event("paint-close",{cancelable:true})))return;
    setWindows(prev => ({
      ...prev,
      [id]: { ...prev[id], isOpen: false }
    }));
  }, []);

  useEffect(()=>{
    const quit=()=>closeWindow("solitaire");
    window.addEventListener("solitaire-exit",quit);
    const exit=()=>closeWindow("paint");
    const rename=(e:Event)=>setWindows(prev=>({...prev,paint:{...prev.paint,title:(e as CustomEvent).detail}}));
    window.addEventListener("paint-exit",exit);window.addEventListener("paint-title",rename);
    return ()=>{window.removeEventListener("solitaire-exit",quit);window.removeEventListener("paint-exit",exit);window.removeEventListener("paint-title",rename)};
  },[closeWindow]);

  const openWindow = useCallback((id: DesktopAppId) => {
    setWindows(prev => {
      const target = prev[id];
      if (!target) return prev;
      const nextZ = Math.max(...Object.values(prev).map((win) => win.zIndex), 1) + 1;
      return {
        ...prev,
        [id]: {
          ...target,
          isOpen: true,
          isMinimized: false,
          zIndex: nextZ,
        }
      };
    });
  }, []);

  const updatePosition = useCallback((id: DesktopAppId, x: number, y: number) => {
    setWindows(prev => {
      const target = prev[id];
      if (!target) return prev;
      const clamped = clampWindowFrame(target, { x, y }, target.size);
      return {
        ...prev,
        [id]: { ...target, position: clamped.position }
      };
    });
  }, [clampWindowFrame]);

  const updateSize = useCallback((id: DesktopAppId, width: number, height: number) => {
    setWindows(prev => {
      const target = prev[id];
      if (!target) return prev;
      const clamped = clampWindowFrame(target, target.position, { width, height });
      return {
        ...prev,
        [id]: { ...target, position: clamped.position, size: clamped.size }
      };
    });
  }, [clampWindowFrame]);

  const toggleMaximize = useCallback((id: DesktopAppId) => {
    if(id==="minesweeper")return;
    setWindows(prev => {
      const target = prev[id];
      if (!target) return prev;
      const nextZ = Math.max(...Object.values(prev).map((win) => win.zIndex), 1) + 1;
      return {
        ...prev,
        [id]: {
          ...target,
          isMaximized: !target.isMaximized,
          isOpen: true,
          isMinimized: false,
          zIndex: nextZ
        }
      };
    });
  }, []);

  const handleWinampClose = useCallback(() => {
    closeWindow('winamp');
  }, [closeWindow]);

  const openImageViewer = useCallback((title: string, src: string) => {
    setActiveImage({ title, src });
    setWindows(prev => {
      const target = prev['image-viewer'];
      const nextZ = Math.max(...Object.values(prev).map((win) => win.zIndex), 1) + 1;

      return {
        ...prev,
        'image-viewer': {
          ...target,
          title,
          isOpen: true,
          isMinimized: false,
          zIndex: nextZ
        }
      };
    });
  }, []);

  const handleWinampMinimize = useCallback(() => {
    setWindows(prev => ({
      ...prev,
      winamp: { ...prev.winamp, isMinimized: true }
    }));
  }, []);

  useEffect(() => {
    window.localStorage.setItem(RECYCLE_BIN_STORAGE_KEY, isRecycleBinEmpty ? 'empty' : 'full');
    setWindows((prev) => ({
      ...prev,
      trash: {
        ...prev.trash,
        icon: <RecycleBinIcon isEmpty={isRecycleBinEmpty} className="w-4 h-4" variant="16x16_4" />
      }
    }));
  }, [isRecycleBinEmpty]);

  return (
    <Shell windows={windows} setWindows={setWindows} open={openWindow} empty={setIsRecycleBinEmpty} files={searchFiles} image={openImageViewer} desktop={{
      "my-computer": <img src="/mycomputericon.png" alt="My Computer" className="w-12 h-12 object-contain" draggable={false} />,
      "internet-explorer": <img src="/internetexplorericon.png" alt="Internet Explorer" className="w-12 h-12 object-contain" draggable={false} />,
      "about": <img src="/notepadicon.png" alt="About Me" className="w-12 h-12 object-contain" draggable={false} />,
      "projects": <img src="/foldericon.png" alt="Projects" className="w-12 h-12 object-contain" draggable={false} />,
      "certificates": <img src="/foldericon.png" alt="Certificates" className="w-12 h-12 object-contain" draggable={false} />,
      "contact": <img src="/inboxicon.png" alt="Contact" className="w-12 h-12 object-contain" draggable={false} />,
      "winamp": <img src="/winamplogo.png" alt="Winamp" className="w-12 h-12 object-contain" draggable={false} />,
      "trash": <RecycleBinIcon isEmpty={isRecycleBinEmpty} className="w-12 h-12" />,
    }}>
      {(Object.values(windows) as WindowData[]).map((win) => {
        if (!win.isOpen) return null;

        if (win.id === 'winamp') {
          return (
            <div key={win.id}>
              <WebampPlayer
                isMinimized={win.isMinimized}
                x={isMobile?0:win.position.x}
                y={isMobile?0:win.position.y}
                zIndex={win.zIndex}
                onPlayerClose={handleWinampClose}
                onPlayerMinimize={handleWinampMinimize}
              />
            </div>
          );
        }

        const clamped = clampWindowFrame(win);
        const mobileWindow = isMobile && !win.fixedSize && win.showChrome !== false;
        const renderedWindow: WindowData = {
          ...win,
          minSize: win.fixedSize ? clamped.size : win.minSize,
          position: mobileWindow ? { x: 0, y: 0 } : clamped.position,
          size: mobileWindow
            ? { width: viewport.width, height: desktopHeight }
            : clamped.size,
          isMaximized: mobileWindow ? true : win.isMaximized
        };

        return (
          <Window
            key={win.id}
            data={{
              ...renderedWindow,
              content:
                projectWindows[win.id] ? <ClassicFolderView items={projectWindows[win.id]} />
                    : win.id === 'image-viewer' && activeImage
                      ? <ImageViewerContent title={activeImage.title} src={activeImage.src} />
                  : win.id === 'trash'
                    ? <RecycleBinContent isEmpty={isRecycleBinEmpty} onEmptyBin={() => setIsRecycleBinEmpty(true)} />
                  : win.content
            }}
            onClose={() => closeWindow(win.id as DesktopAppId)}
            onMinimize={() => toggleMinimize(win.id as DesktopAppId)}
            onMaximize={() => toggleMaximize(win.id as DesktopAppId)}
            onFocus={() => bringToFront(win.id as DesktopAppId)}
            onMove={(x, y) => updatePosition(win.id as DesktopAppId, x, y)}
            onResize={(width, height) => updateSize(win.id as DesktopAppId, width, height)}
          />
        );
      })}

      <Taskbar
        windows={Object.values(windows) as WindowData[]}
        onAppClick={id => {
          const top=Object.values(windows).filter(w=>w.isOpen&&!w.isMinimized).sort((a,b)=>b.zIndex-a.zIndex)[0];
          if(top?.id===id||windows[id as DesktopAppId].isMinimized)toggleMinimize(id as DesktopAppId);
          else bringToFront(id as DesktopAppId);
        }}
      />
    </Shell>
  );
};

function MyComputerContent(){
  const {names,run,context,details}=useShell();
  const items:[string,React.ReactNode][]=[
    ["floppy",<Diskcopy1 variant="32x32_4" className="w-10 h-10"/>],
    ["drive",<Drvspace4 variant="32x32_4" className="w-10 h-10"/>],
    ["cd",<CdMusic variant="32x32_4" className="w-10 h-10"/>],
    ["panel",<Controls3000 variant="32x32_4" className="w-10 h-10"/>],
    ["paint",<Brush variant="32x32_4" className="w-12 h-12"/>],
    ["solitaire",<SolitaireIcon className="w-12 h-12"/>],
    ["minesweeper",<Winmine1 variant="32x32_4" className="w-12 h-12"/>],
    ["chess",<img src="/chess.svg" alt="" className="w-12 h-12"/>],
    ["tetris",<img src="/tetrris.png" alt="" className="w-12 h-12 object-contain"/>]
  ];
  return <div className="classic-files grid h-full grid-cols-2 content-start gap-4 overflow-auto bg-white p-2 win95-bevel-inset sm:grid-cols-4">
    {items.map(([id,icon],i)=><button type="button" key={id} onClick={()=>run(id)} onDoubleClick={id==="cd"?()=>run("mp3-0"):undefined} onContextMenu={e=>context(e,id)} className="flex flex-col items-center gap-1 hover:bg-blue-100 p-2 text-[11px]">
      {icon}<span>{names[id]}</span>{details&&<span className="ml-auto">{i<3?"Virtual drive":i===3?"Settings":"Application"}</span>}
    </button>)}
  </div>;
}

type TetrisPieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
type TetrisCell = TetrisPieceType | 'locked';

interface ActiveTetrisPiece {
  type: TetrisPieceType;
  rotation: number;
  x: number;
  y: number;
}

interface TetrisState {
  board: (TetrisCell | null)[][];
  current: ActiveTetrisPiece;
  next: TetrisPieceType;
  score: number;
  level: number;
  lines: number;
  isGameOver: boolean;
  isPaused: boolean;
}

const TETRIS_ROWS = 20;
const TETRIS_COLS = 10;
const TETRIS_CELL_SIZE = 27;
const TETRIS_DROP_BASE = 700;

const tetrisShapes: Record<TetrisPieceType, number[][][]> = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]]
  ],
  O: [
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]]
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]]
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2]]
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]]
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]]
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]]
  ]
};

const tetrisColors: Record<TetrisCell, { top: string; left: string; right: string; bottom: string; fill: string }> = {
  I: { top: '#e6ff66', left: '#f7ff9f', right: '#9ea600', bottom: '#6f7600', fill: '#e5e821' },
  O: { top: '#9efcff', left: '#cbffff', right: '#3c9ba3', bottom: '#1d6a72', fill: '#7de2e8' },
  T: { top: '#ff6eff', left: '#ffa5ff', right: '#8b158d', bottom: '#630565', fill: '#d92ee7' },
  S: { top: '#ff6e41', left: '#ff9a7a', right: '#a52b04', bottom: '#751b00', fill: '#e53b10' },
  Z: { top: '#4f39ff', left: '#7a68ff', right: '#1800b5', bottom: '#0a0071', fill: '#2900ef' },
  J: { top: '#b4ff53', left: '#d1ff8c', right: '#4d9e00', bottom: '#2e6900', fill: '#6bd90b' },
  L: { top: '#cfcfcf', left: '#eeeeee', right: '#777777', bottom: '#494949', fill: '#9d9d9d' },
  locked: { top: '#cfcfcf', left: '#eeeeee', right: '#777777', bottom: '#494949', fill: '#9d9d9d' }
};

const createEmptyTetrisBoard = () =>
  Array.from({ length: TETRIS_ROWS }, () => Array.from({ length: TETRIS_COLS }, () => null as TetrisCell | null));

const randomTetrisPiece = (): TetrisPieceType => {
  const pieces: TetrisPieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  return pieces[Math.floor(Math.random() * pieces.length)];
};

const createTetrisPiece = (type: TetrisPieceType): ActiveTetrisPiece => ({
  type,
  rotation: 0,
  x: 3,
  y: 0
});

const getTetrisCells = (piece: ActiveTetrisPiece) =>
  tetrisShapes[piece.type][piece.rotation].map(([x, y]) => ({ x: piece.x + x, y: piece.y + y }));

const isValidTetrisPosition = (board: (TetrisCell | null)[][], piece: ActiveTetrisPiece) =>
  getTetrisCells(piece).every(({ x, y }) => x >= 0 && x < TETRIS_COLS && y < TETRIS_ROWS && (y < 0 || board[y][x] === null));

const rotateTetrisPiece = (piece: ActiveTetrisPiece): ActiveTetrisPiece => ({
  ...piece,
  rotation: (piece.rotation + 1) % 4
});

const mergeTetrisPiece = (board: (TetrisCell | null)[][], piece: ActiveTetrisPiece) => {
  const next = board.map((row) => [...row]);
  getTetrisCells(piece).forEach(({ x, y }) => {
    if (y >= 0 && y < TETRIS_ROWS && x >= 0 && x < TETRIS_COLS) {
      next[y][x] = piece.type;
    }
  });
  return next;
};

const clearTetrisLines = (board: (TetrisCell | null)[][]) => {
  const remaining = board.filter((row) => row.some((cell) => cell === null));
  const cleared = TETRIS_ROWS - remaining.length;
  const filled = Array.from({ length: cleared }, () => Array.from({ length: TETRIS_COLS }, () => null as TetrisCell | null));
  return {
    board: [...filled, ...remaining],
    cleared
  };
};

const tetrisScoreByLines = [0, 40, 100, 300, 1200];

const createInitialTetrisState = (): TetrisState => {
  const currentType = randomTetrisPiece();
  return {
    board: createEmptyTetrisBoard(),
    current: createTetrisPiece(currentType),
    next: randomTetrisPiece(),
    score: 0,
    level: 1,
    lines: 0,
    isGameOver: false,
    isPaused: false
  };
};

const TetrisBlock: React.FC<{ cell: TetrisCell }> = ({ cell }) => {
  const colors = tetrisColors[cell];

  return (
    <div
      className="h-full w-full"
      style={{
        backgroundColor: colors.fill,
        borderTop: `3px solid ${colors.top}`,
        borderLeft: `3px solid ${colors.left}`,
        borderRight: `3px solid ${colors.right}`,
        borderBottom: `3px solid ${colors.bottom}`,
        boxSizing: 'border-box'
      }}
    />
  );
};

const TetrisContent: React.FC = () => {
  const focused=useShell().active==="tetris";
  const [game, setGame] = useState<TetrisState>(() => createInitialTetrisState());
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isCompactLayout, setIsCompactLayout] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );

  const restartGame = useCallback(() => {
    setGame(createInitialTetrisState());
    setIsGameMenuOpen(false);
  }, []);

  const togglePause = useCallback(() => {
    setGame((prev) => {
      if (prev.isGameOver) return prev;
      return { ...prev, isPaused: !prev.isPaused };
    });
    setIsGameMenuOpen(false);
  }, []);

  useEffect(() => {
    const handleResize = () => setIsCompactLayout(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const lockCurrentPiece = useCallback((state: TetrisState): TetrisState => {
    const mergedBoard = mergeTetrisPiece(state.board, state.current);
    const { board: clearedBoard, cleared } = clearTetrisLines(mergedBoard);
    const nextCurrent = createTetrisPiece(state.next);
    const nextState: TetrisState = {
      ...state,
      board: clearedBoard,
      current: nextCurrent,
      next: randomTetrisPiece(),
      lines: state.lines + cleared,
      score: state.score + (tetrisScoreByLines[cleared] ?? 0) * state.level,
      level: Math.min(15, 1 + Math.floor((state.lines + cleared) / 10))
    };

    if (!isValidTetrisPosition(nextState.board, nextCurrent)) {
      return {
        ...nextState,
        isGameOver: true
      };
    }

    return nextState;
  }, []);

  const movePiece = useCallback((dx: number, dy: number) => {
    setGame((prev) => {
      if (prev.isGameOver || prev.isPaused) return prev;
      const candidate = { ...prev.current, x: prev.current.x + dx, y: prev.current.y + dy };

      if (isValidTetrisPosition(prev.board, candidate)) {
        return { ...prev, current: candidate };
      }

      if (dy > 0) {
        return lockCurrentPiece(prev);
      }

      return prev;
    });
  }, [lockCurrentPiece]);

  const rotatePiece = useCallback(() => {
    setGame((prev) => {
      if (prev.isGameOver || prev.isPaused) return prev;
      const rotated = rotateTetrisPiece(prev.current);
      const kicks = [0, -1, 1, -2, 2];

      for (const kick of kicks) {
        const candidate = { ...rotated, x: rotated.x + kick };
        if (isValidTetrisPosition(prev.board, candidate)) {
          return { ...prev, current: candidate };
        }
      }

      return prev;
    });
  }, []);

  const hardDrop = useCallback(() => {
    setGame((prev) => {
      if (prev.isGameOver || prev.isPaused) return prev;
      let candidate = { ...prev.current };

      while (isValidTetrisPosition(prev.board, { ...candidate, y: candidate.y + 1 })) {
        candidate = { ...candidate, y: candidate.y + 1 };
      }

      return lockCurrentPiece({ ...prev, current: candidate, score: prev.score + 2 });
    });
  }, [lockCurrentPiece]);

  useEffect(() => {
    if (!focused || game.isGameOver || game.isPaused) return undefined;

    const dropDelay = Math.max(120, TETRIS_DROP_BASE - (game.level - 1) * 45);
    const timer = window.setInterval(() => {
      movePiece(0, 1);
    }, dropDelay);

    return () => window.clearInterval(timer);
  }, [focused,game.isGameOver, game.isPaused, game.level, movePiece]);

  useEffect(() => {
    if(!focused)return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (game.isGameOver) {
        if (event.key === 'Enter') restartGame();
        return;
      }

      if (event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        setGame((prev) => {
          if (prev.isGameOver) return prev;
          return { ...prev, isPaused: !prev.isPaused };
        });
        return;
      }

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          movePiece(-1, 0);
          break;
        case 'ArrowRight':
          event.preventDefault();
          movePiece(1, 0);
          break;
        case 'ArrowDown':
          event.preventDefault();
          movePiece(0, 1);
          break;
        case 'ArrowUp':
        case 'x':
        case 'X':
          event.preventDefault();
          rotatePiece();
          break;
        case ' ':
          event.preventDefault();
          hardDrop();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focused,game.isGameOver, hardDrop, movePiece, restartGame, rotatePiece]);

  const boardWithPiece = React.useMemo(() => {
    const nextBoard = game.board.map((row) => [...row]);
    getTetrisCells(game.current).forEach(({ x, y }) => {
      if (y >= 0 && y < TETRIS_ROWS && x >= 0 && x < TETRIS_COLS) {
        nextBoard[y][x] = game.current.type;
      }
    });
    return nextBoard;
  }, [game.board, game.current]);

  const nextShape = tetrisShapes[game.next][0];
  const cellSize = isCompactLayout ? 18 : TETRIS_CELL_SIZE;

  return (
    <div
      className="flex h-full flex-col bg-[#c0c0c0] text-black"
      style={{
        fontFamily: `Tahoma, "MS Sans Serif", "Pixelify Sans", sans-serif`,
        fontWeight: 700,
        WebkitFontSmoothing: 'none',
        textRendering: 'geometricPrecision'
      }}
    >
      <div className="border-b border-black bg-[#efefef] px-3 py-1 text-[11px]">
        <div
          className="relative mr-5 inline-block"
          onMouseEnter={() => setIsGameMenuOpen(true)}
          onMouseLeave={() => setIsGameMenuOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsGameMenuOpen((prev) => !prev)}
            className={`px-1 ${isGameMenuOpen ? 'bg-[#0000a8] text-white' : ''}`}
          >
            <u>G</u>ame
          </button>
          {isGameMenuOpen && (
            <div className="absolute left-0 top-full z-20 mt-[1px] min-w-[128px] win95-bevel bg-[#c0c0c0] p-1 text-left text-black">
              <button
                type="button"
                onClick={restartGame}
                className="block w-full px-2 py-1 text-left hover:bg-[#0000a8] hover:text-white"
              >
                New Game
              </button>
              <button
                type="button"
                onClick={togglePause}
                className="block w-full px-2 py-1 text-left hover:bg-[#0000a8] hover:text-white"
              >
                {game.isPaused ? 'Resume Game' : 'Pause Game'}
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          className="mr-5 px-1 hover:bg-[#0000a8] hover:text-white"
        >
          <u>S</u>kill
        </button>
        <button
          type="button"
          className="mr-5 px-1 hover:bg-[#0000a8] hover:text-white"
        >
          <u>O</u>ptions
        </button>
        <button
          type="button"
          className="px-1 hover:bg-[#0000a8] hover:text-white"
        >
          <u>H</u>elp
        </button>
      </div>

      <div
        className={`relative flex flex-1 gap-5 overflow-auto p-3 ${isCompactLayout ? 'flex-col items-center pb-28' : 'items-start'}`}
        style={{
          backgroundColor: '#ff31ff',
          backgroundImage: 'repeating-conic-gradient(from 45deg, #ff31ff 0deg 90deg, #ff3a10 90deg 180deg, #ff31ff 180deg 270deg, #ff3a10 270deg 360deg), linear-gradient(45deg, transparent 0 48%, white 48% 52%, transparent 52% 100%), linear-gradient(-45deg, transparent 0 48%, white 48% 52%, transparent 52% 100%)',
          backgroundSize: '46px 46px, 46px 46px, 46px 46px',
          backgroundPosition: '0 0, 0 0, 0 0'
        }}
      >
        <div className="win95-bevel bg-[#c0c0c0] p-3">
          <div className={`win95-bevel-inset bg-[#d3d3d3] text-center leading-[1.4] ${isCompactLayout ? 'grid grid-cols-4 items-center gap-3 px-3 py-3 text-[12px] w-full' : 'px-5 py-7 text-[18px]'}`}>
            <div className={isCompactLayout ? 'mb-0' : 'mb-4'}>
              <div>Score:</div>
              <div className="text-[#0000ff]">{game.score}</div>
            </div>
            <div className={isCompactLayout ? 'mb-0' : 'mb-4'}>
              <div>Level:</div>
              <div className="text-[#0000ff]">{game.level}</div>
            </div>
            <div className={isCompactLayout ? 'mb-0' : 'mb-4'}>
              <div>Lines:</div>
              <div className="text-[#0000ff]">{game.lines}</div>
            </div>

            <div className={`${isCompactLayout ? 'mt-0 px-2 py-1' : 'mt-6 px-4 py-2'} border border-[#808080] bg-[#d3d3d3]`}>
              <div className={isCompactLayout ? 'mb-1' : 'mb-3'}>Next</div>
              <div className={`mx-auto grid grid-cols-4 grid-rows-4 gap-0.5 bg-black p-1 ${isCompactLayout ? 'h-[56px] w-[56px]' : 'h-[72px] w-[72px]'}`}>
                {Array.from({ length: 16 }, (_, index) => {
                  const x = index % 4;
                  const y = Math.floor(index / 4);
                  const filled = nextShape.some(([shapeX, shapeY]) => shapeX === x && shapeY === y);

                  return (
                    <div key={index} className="h-full w-full">
                      {filled ? <TetrisBlock cell={game.next} /> : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="relative win95-bevel bg-[#c0c0c0] p-3">
          <div className="win95-bevel-inset bg-black p-0">
            <div
              className="relative bg-black"
              style={{
                width: `${TETRIS_COLS * cellSize}px`,
                height: `${TETRIS_ROWS * cellSize}px`
              }}
            >
              <div
                className="grid h-full w-full"
                style={{
                  gridTemplateColumns: `repeat(${TETRIS_COLS}, ${cellSize}px)`,
                  gridTemplateRows: `repeat(${TETRIS_ROWS}, ${cellSize}px)`
                }}
              >
                {boardWithPiece.flatMap((row, rowIndex) =>
                  row.map((cell, colIndex) => (
                    <div key={`${rowIndex}-${colIndex}`} className="h-full w-full bg-black">
                      {cell ? <TetrisBlock cell={cell} /> : null}
                    </div>
                  ))
                )}
              </div>

              {game.isPaused && !game.isGameOver && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-[20px] text-white">
                  Paused
                </div>
              )}

              {game.isGameOver && (
                <div className="absolute inset-0 flex items-center justify-center bg-black">
                  <div className="w-[305px] border-[4px] border-[#0000a8] bg-[#efefef] shadow-[4px_4px_0_#000]">
                    <div className="flex items-center justify-between bg-[#0000a8] px-2 py-1 text-[14px] text-white">
                      <span>TETRIS for Windows</span>
                      <span className="border border-black bg-[#c0c0c0] px-1 text-black">_</span>
                    </div>
                    <div className="px-8 py-7 text-[20px]">Game Over!</div>
                    <div className="pb-6 text-center">
                      <button
                        type="button"
                        onClick={restartGame}
                        className="win95-bevel win95-button min-w-[84px] px-4 py-1 text-[20px]"
                      >
                        OK
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={`absolute text-[11px] text-white ${isCompactLayout ? 'bottom-20 left-3 right-3 text-center' : 'bottom-3 left-3 right-3'}`}>
          <span>Arrows move, Up rotates, Space drops, P pauses.</span>
        </div>

        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => movePiece(-1, 0)}
            className="win95-bevel win95-button min-w-[52px] bg-[#c0c0c0] px-3 py-2 text-black"
          >
            Left
          </button>
          <button
            type="button"
            onClick={() => rotatePiece()}
            className="win95-bevel win95-button min-w-[52px] bg-[#c0c0c0] px-3 py-2 text-black"
          >
            Turn
          </button>
          <button
            type="button"
            onClick={() => movePiece(0, 1)}
            className="win95-bevel win95-button min-w-[52px] bg-[#c0c0c0] px-3 py-2 text-black"
          >
            Down
          </button>
          <button
            type="button"
            onClick={() => movePiece(1, 0)}
            className="win95-bevel win95-button min-w-[52px] bg-[#c0c0c0] px-3 py-2 text-black"
          >
            Right
          </button>
          <button
            type="button"
            onClick={() => hardDrop()}
            className="win95-bevel win95-button min-w-[52px] bg-[#c0c0c0] px-3 py-2 text-black"
          >
            Drop
          </button>
        </div>
      </div>
    </div>
  );
};

interface RecycleBinContentProps {
  isEmpty: boolean;
  onEmptyBin: () => void;
}

const recycleBinItems = [
  { name: 'homework_final_FINAL_v12.doc', type: 'Document', date: '04/01/1998' },
  { name: 'definitely_not_virus.exe', type: 'Application', date: '05/22/1999' },
  { name: 'mp3_that_skips_at_best_part.mp3', type: 'Audio File', date: '08/13/2000' },
  { name: 'Untitled.bmp', type: 'Bitmap Image', date: '11/03/1997' },
  { name: 'taxes_maybe.txt', type: 'Text Document', date: '01/29/2001' },
  { name: 'keyboard_crumbs_inventory.xls', type: 'Worksheet', date: '09/09/1999' },
  { name: 'do_not_open.bat', type: 'MS-DOS Batch', date: '07/07/1998' },
  { name: 'MyCoolWebsiteUnderConstruction.htm', type: 'HTML Document', date: '03/15/2000' },
  { name: 'README_pls_ignore.me', type: 'File', date: '12/31/1999' }
];

const RecycleBinContent: React.FC<RecycleBinContentProps> = ({ isEmpty }) => {
  const {run}=useShell();
  return (
  <div className="bg-white win95-bevel-inset h-full p-2 flex flex-col text-[11px]">
    <div className="win95-bevel bg-[#dfdfdf] px-2 py-1 mb-2 flex items-center justify-between gap-2">
      <span>{isEmpty ? '0 object(s) | 0 bytes' : `${recycleBinItems.length} object(s) | 1.44 MB`}</span>
      <button
        type="button"
        className="win95-bevel win95-button px-2 py-0.5 disabled:opacity-60"
        onClick={()=>run("empty")}
        disabled={isEmpty}
      >
        Empty Recycle Bin
      </button>
    </div>
    <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-x-2 border-b border-[#7f7f7f] px-1 py-1 font-bold sm:grid-cols-[1.6fr_1fr_1fr]">
      <span>Name</span>
      <span>Type</span>
      <span className="hidden sm:block">Date Deleted</span>
    </div>
    <div className="overflow-auto flex-1">
      {isEmpty ? (
        <div className="h-full flex items-center justify-center text-[#5f5f5f]">
          The Recycle Bin is empty. <button className="win95-bevel ml-2 p-1" onClick={()=>run("refill")}>Restore samples</button>
        </div>
      ) : (
        recycleBinItems.map((file) => (
          <button onClick={()=>run("bin:"+file.name)} key={file.name} className="w-full text-left grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-x-2 px-1 py-1 hover:bg-blue-100 sm:grid-cols-[1.6fr_1fr_1fr]">
            <span className="truncate">{file.name}</span>
            <span>{file.type}</span>
            <span className="hidden sm:block">{file.date}</span>
          </button>
        ))
      )}
    </div>
    <div className="win95-bevel bg-[#dfdfdf] px-2 py-1 mt-2">
      {isEmpty ? 'Bin status saved. This icon will stay empty after refresh.' : 'Tip: Emptying this bin may delete your last 3 good ideas.'}
    </div>
  </div>
);};

const AboutContent: React.FC = () => (
  <div className="bg-white win95-bevel-inset p-4 h-full overflow-y-auto text-black font-mono leading-tight">
    <p className="mb-4">HELLO WORLD!</p>
    <p className="mb-2">I love making beats in FL Studio and getting lost in sound design.</p>
    <p className="mb-2">When I am not producing, I am usually playing video games.</p>
    <p className="mb-2">I have always been interested in becoming one of these:</p>
    <ul className="list-disc ml-6 mb-4">
      <li>Composer</li>
      <li>Producer</li>
      <li>Game Developer</li>
    </ul>
    <p>
      Music, games, and creative tech are what keep me inspired. This desktop is a small piece of who I am.
    </p>
  </div>
);

type ClassicFolderItem = {
  name: string;
  kind: 'folder' | 'file';
  bytes?: number;
  url?: string;
  folderKey?: string;
  fileIcon?: 'default' | 'bat-exec' | 'wangimg-128';
  fileType?: 'default' | 'image';
};

const formatFolderBytes = (bytes: number) => `${bytes.toLocaleString()} bytes`;

const FileIconSmall: React.FC = () => (
  <Mapi32IconAttach variant="32x32_4" className="h-12 w-12" />
);

const BatExecIconSmall: React.FC = () => (
  <BatExec variant="32x32_4" className="h-12 w-12" />
);

const Wangimg128IconSmall: React.FC = () => (
  <Wangimg128 variant="32x32_4" className="h-12 w-12" />
);

const FolderIconSmall: React.FC = () => (
  <img src="/foldericon.png" alt="" className="h-11 w-12 object-contain" draggable={false} />
);

const ClassicFolderView: React.FC<{items: ClassicFolderItem[]}> = ({items}) => {
  const shell=useShell();
  const actionFor=(item:ClassicFolderItem)=>item.folderKey?projectFolderWindowMap[item.folderKey as ProjectFolderKey]:"file-"+searchFiles.findIndex(f=>f.name===item.name&&f.url===item.url);
  const totalBytes = items.reduce((sum, item) => sum + (item.bytes ?? 0), 0);

  return (
  <div className="bg-[#c0c0c0] h-full p-1 flex flex-col text-[11px]">
    <div className="win95-bevel-inset bg-[#d9d9d9] flex-1 overflow-auto p-3">
      <div className="classic-files grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-x-3 gap-y-5 content-start">
        {items.map((item) => (
          <button
            key={item.name}
            type="button"
            title={item.name}
            onContextMenu={e=>shell.context(e,actionFor(item))}
            onClick={()=>shell.run(actionFor(item))}
            onMouseDown={(e) => e.stopPropagation()}
            className="flex flex-col items-center gap-2 px-2 py-2 text-center hover:bg-blue-700 hover:text-white"
          >
            {item.kind === 'folder'
              ? <FolderIconSmall />
              : item.fileIcon === 'bat-exec'
                ? <BatExecIconSmall />
                : item.fileIcon === 'wangimg-128'
                  ? <Wangimg128IconSmall />
                : <FileIconSmall />}
            <span className="text-[13px] leading-tight break-all [text-shadow:none]">{item.name}</span>
            {shell.details&&<span className="ml-auto shrink-0">{item.kind==="folder"?"Folder":item.bytes?formatFolderBytes(item.bytes):item.url?"Link":"Unavailable"}</span>}
          </button>
        ))}
      </div>
    </div>
    <div className="mt-1 grid grid-cols-[1.5fr_1fr] gap-1">
      <div className="win95-bevel-inset px-2 py-0.5">{items.length} Objects in Folder.</div>
      <div className="win95-bevel-inset px-2 py-0.5">{formatFolderBytes(totalBytes)}</div>
    </div>
  </div>
  );
};

type ProjectFolderKey = 'root' | 'games' | 'websites' | 'master-rng' | 'avocado-clicker' | 'platform-bouncer';

const projectFolderItems: Record<ProjectFolderKey, ClassicFolderItem[]> = {
  root: [
    { name: 'games', kind: 'folder', folderKey: 'games', bytes: 2506075 },
    { name: 'websites', kind: 'folder', folderKey: 'websites', bytes: 0 }
  ],
  games: [
    { name: 'Master RNG', kind: 'folder', folderKey: 'master-rng', bytes: 652024 },
    { name: 'Avocado Clicker', kind: 'folder', folderKey: 'avocado-clicker', bytes: 765716 },
    { name: 'Platform Bouncer', kind: 'folder', folderKey: 'platform-bouncer', bytes: 1088335 }
  ],
  'master-rng': [
    {
      name: 'Master_RNG_Steam.url',
      kind: 'file',
      url: 'https://store.steampowered.com/app/3135150/Master_RNG/',
      fileIcon: 'bat-exec',
      bytes: 0
    },
    {
      name: 'alnummm.jpg',
      kind: 'file',
      url: '/projects/master%20rng/alnummm.jpg',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 114752
    },
    {
      name: 'library_capsule.jpg',
      kind: 'file',
      url: '/projects/master%20rng/library_capsule.jpg',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 109634
    },
    {
      name: 'library_header.jpg',
      kind: 'file',
      url: '/projects/master%20rng/library_header.jpg',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 197562
    },
    {
      name: 'logo.png',
      kind: 'file',
      url: '/projects/master%20rng/logo.png',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 218985
    },
    {
      name: 'treasIIIIure.png',
      kind: 'file',
      url: '/projects/master%20rng/treasIIIIure.png',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 11091
    }
  ],
  'avocado-clicker': [
    {
      name: 'Avocado_Clicker_Itch.io.url',
      kind: 'file',
      url: 'https://nvadrien.itch.io/avocado-clicker',
      fileIcon: 'bat-exec',
      bytes: 0
    },
    {
      name: 'Screenshot 2024-08-01 224426.png',
      kind: 'file',
      url: '/projects/avacado%20clicker/Screenshot%202024-08-01%20224426.png',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 196846
    },
    {
      name: 'Screenshot 2024-08-01 224535.png',
      kind: 'file',
      url: '/projects/avacado%20clicker/Screenshot%202024-08-01%20224535.png',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 260986
    },
    {
      name: 'Screenshot 2024-08-01 225032.png',
      kind: 'file',
      url: '/projects/avacado%20clicker/Screenshot%202024-08-01%20225032.png',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 307884
    }
  ],
  'platform-bouncer': [
    {
      name: 'Platform_Bouncer_Itch.io.url',
      kind: 'file',
      url: 'https://nvadrien.itch.io/platform-bouncer',
      fileIcon: 'bat-exec',
      bytes: 0
    },
    {
      name: 'feature graphic.png',
      kind: 'file',
      url: '/projects/platform%20bouncer/feature%20graphic.png',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 51756
    },
    {
      name: 'plalala.png',
      kind: 'file',
      url: '/projects/platform%20bouncer/plalala.png',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 270500
    },
    {
      name: 'popoopopop.png',
      kind: 'file',
      url: '/projects/platform%20bouncer/popoopopop.png',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 13623
    },
    {
      name: 'Screenshot 2024-05-31 000900.png',
      kind: 'file',
      url: '/projects/platform%20bouncer/Screenshot%202024-05-31%20000900.png',
      fileIcon: 'wangimg-128',
      fileType: 'image',
      bytes: 746456
    }
  ],
  websites: [
    { name: 'VHS_Filter_Tool.pdf', kind: 'file', bytes: 0 },
    { name: 'BeeperJS.pdf', kind: 'file', bytes: 0 },
    { name: 'Portfolio_Redesign.pdf', kind: 'file', bytes: 0 },
    { name: 'Synth_UI_Concept.pdf', kind: 'file', bytes: 0 }
  ]
};

const certificateFolderItems: ClassicFolderItem[] = [
  {
    name: 'CS50_Certificate.pdf',
    kind: 'file',
    url: 'https://certificates.cs50.io/d3f0827e-d0aa-40e1-ab3a-2fdb685ab596.pdf?size=letter',
    bytes: 0
  },
  {
    name: 'BWSIX_Certificate.pdf',
    kind: 'file',
    url: 'https://courses.bwsix.edly.io/certificates/9a40e5891ee14b88828405f15e9d1749',
    bytes: 0
  },
  {
    name: 'Certificate Of Participation.pdf',
    kind: 'file',
    url: '/certificates/Certificate%20Of%20Participation.pdf',
    bytes: 1011695
  },
  {
    name: 'Certificate Of Appreciation.pdf',
    kind: 'file',
    url: '/certificates/Certificate%20Of%20Appreciation.pdf',
    bytes: 1207715
  },
  {
    name: 'Certificate Of Game Development.pdf',
    kind: 'file',
    url: '/certificates/Certificate%20Of%20Game%20Development.pdf',
    bytes: 408276
  }
];

const searchFiles = [...Object.entries(projectFolderItems).flatMap(([key,items])=>items.filter(i=>i.kind==="file").map(i=>({...i,parent:"projects-"+key}))),...certificateFolderItems.map(i=>({...i,parent:"certificates"}))];
const projectFolderWindowMap: Record<ProjectFolderKey, DesktopAppId> = {
  root: 'projects',
  games: 'projects-games',
  websites: 'projects-websites',
  'master-rng': 'projects-master-rng',
  'avocado-clicker': 'projects-avocado-clicker',
  'platform-bouncer': 'projects-platform-bouncer'
};

const projectWindows:Record<string,ClassicFolderItem[]> = Object.fromEntries(
  Object.entries(projectFolderWindowMap).map(([key,id])=>[id,projectFolderItems[key as ProjectFolderKey]])
);

const CertificatesContent: React.FC = () => (
  <ClassicFolderView items={certificateFolderItems} />
);

const contactAddress = 'adrien.nunez01@gmail.com';
const ContactContent: React.FC = () => (
  <div className="p-6 bg-[#c0c0c0] h-full overflow-y-auto flex flex-col gap-4">
    <div className="flex flex-col gap-1">
      <label className="text-sm">To:</label>
      <div className="bg-white p-1 win95-bevel-inset text-sm">{contactAddress}</div>
    </div>
    <div className="flex flex-col gap-1">
      <label className="text-sm">Message:</label>
      <textarea className="bg-white p-2 win95-bevel-inset h-32 text-sm resize-none focus:outline-none placeholder:text-black" id="contact-message" placeholder="Enter your message here..."></textarea>
    </div>
    <button onClick={() => {
      const message = document.querySelector<HTMLTextAreaElement>("#contact-message")?.value ?? "";
      window.location.href = "mailto:" + contactAddress + "?body=" + encodeURIComponent(message);
    }} className="win95-bevel win95-button bg-[#c0c0c0] px-4 py-1 self-end active:bg-[#d0d0d0]">
      Send Mail
    </button>
  </div>
);

interface DuckIcon {
  URL?: string;
}

interface DuckTopic {
  FirstURL?: string;
  Text?: string;
  Icon?: DuckIcon;
  Topics?: DuckTopic[];
}

interface DuckResponse {
  AbstractText?: string;
  AbstractURL?: string;
  Heading?: string;
  RelatedTopics?: DuckTopic[];
  Results?: DuckTopic[];
}

interface SearchResult {
  title: string;
  snippet: string;
  url: string;
  icon?: string;
}

const luckyQueries = [
  'breathing exercises',
  'elon musk',
  'flappy bird',
  'pizza',
  'northern lights',
  'apples',
  'squidward',
  'star wars',
  'air jordans',
  'pokemon'
];

const flattenTopics = (topics: DuckTopic[] = []): DuckTopic[] => {
  const flat: DuckTopic[] = [];
  topics.forEach((topic) => {
    if (Array.isArray(topic.Topics) && topic.Topics.length > 0) {
      flat.push(...flattenTopics(topic.Topics));
      return;
    }
    flat.push(topic);
  });
  return flat;
};

const toSearchResult = (item: DuckTopic): SearchResult | null => {
  if (!item.FirstURL || !item.Text) return null;
  const splitIndex = item.Text.indexOf(' - ');
  const title = splitIndex >= 0 ? item.Text.slice(0, splitIndex).trim() : item.Text;
  const snippet = splitIndex >= 0 ? item.Text.slice(splitIndex + 3).trim() : item.Text;
  return {
    title,
    snippet,
    url: item.FirstURL,
    icon: item.Icon?.URL ? `https://duckduckgo.com${item.Icon.URL}` : undefined
  };
};

const InternetExplorerContent: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState('');

  const openInNewTab = useCallback((url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const runSearch = useCallback(async (rawQuery: string): Promise<SearchResult[]> => {
    const normalized = rawQuery.trim();
    if (!normalized) return [];
    setIsLoading(true);
    setErrorText('');
    setStatusText(`Searching DuckDuckGo for "${normalized}"...`);
    try {
      const response = await fetch(
        `https://api.duckduckgo.com/?q=${encodeURIComponent(normalized)}&format=json&no_redirect=1&no_html=1`
      );
      if (!response.ok) {
        throw new Error(`DuckDuckGo returned ${response.status}`);
      }
      const payload = (await response.json()) as DuckResponse;
      const primary = (payload.Results ?? [])
        .map(toSearchResult)
        .filter((item): item is SearchResult => item !== null);
      const related = flattenTopics(payload.RelatedTopics ?? [])
        .map(toSearchResult)
        .filter((item): item is SearchResult => item !== null);
      const abstractResult =
        payload.AbstractURL && payload.AbstractText
          ? [{
              title: payload.Heading?.trim() || normalized,
              snippet: payload.AbstractText,
              url: payload.AbstractURL
            }]
          : [];
      const all = [...abstractResult, ...primary, ...related];
      const deduped = all.filter(
        (item, index, arr) => arr.findIndex((candidate) => candidate.url === item.url) === index
      );
      setResults(deduped);
      setSearched(true);
      setStatusText(`${deduped.length} result${deduped.length === 1 ? '' : 's'} found.`);
      return deduped;
    } catch {
      setResults([]);
      setSearched(true);
      setErrorText('Search failed. Try again in a moment.');
      setStatusText('DuckDuckGo request failed.');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleFeelingLucky = useCallback(async () => {
    if (isLoading) return;
    const randomQuery = luckyQueries[Math.floor(Math.random() * luckyQueries.length)];
    setQuery(randomQuery);
    const searchResults = await runSearch(randomQuery);
    if (searchResults.length === 0) {
      setStatusText(`No lucky results for "${randomQuery}". Try again.`);
      return;
    }
    const randomResult = searchResults[Math.floor(Math.random() * searchResults.length)];
    setStatusText(`Lucky query "${randomQuery}" loaded. Top pick: ${randomResult.title}`);
  }, [isLoading, runSearch]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <div className="bg-[#c0c0c0] win95-bevel-inset p-1 flex flex-col gap-1 w-full h-full min-h-0">
      <div className="win95-bevel bg-[#dfdfdf] p-1 flex items-center gap-1 text-[11px]">
        <button className="win95-bevel win95-button px-2 py-0.5" disabled>Back</button>
        <button className="win95-bevel win95-button px-2 py-0.5" disabled>Forward</button>
        <button className="win95-bevel win95-button px-2 py-0.5" disabled={!isLoading}>Stop</button>
        <button className="win95-bevel win95-button px-2 py-0.5" onClick={() => runSearch(query)} disabled={isLoading}>Refresh</button>
        <button
          className="win95-bevel win95-button px-2 py-0.5"
          onClick={() => {
            setQuery('');
            setResults([]);
            setSearched(false);
            setStatusText('Ready');
            setErrorText('');
          }}
        >
          Home
        </button>
      </div>

      <form className="win95-bevel bg-[#dfdfdf] p-1 flex items-center gap-2 text-[11px]" onSubmit={handleSubmit}>
        <span className="whitespace-nowrap">Address</span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the web"
          className="flex-1 bg-white px-2 py-1 win95-bevel-inset focus:outline-none text-[12px]"
        />
        <button type="submit" className="win95-bevel win95-button px-3 py-1" disabled={isLoading}>Go</button>
        <button
          type="button"
          onClick={() => {
            const first = results[0];
            if (first) openInNewTab(first.url);
          }}
          className="win95-bevel win95-button px-3 py-1"
          disabled={results.length === 0}
        >
          Open
        </button>
      </form>

      <div className="flex-1 bg-white win95-bevel-inset overflow-auto p-3 text-black">
        {!searched && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-4">
            <div className="flex flex-wrap gap-2 self-start text-[16px] underline sm:text-[18px]">
              <span className="cursor-pointer">Search</span>
              <span className="cursor-pointer">Images</span>
              <span className="cursor-pointer">News</span>
              <span className="cursor-pointer">Maps</span>
              <span className="cursor-pointer">More</span>
            </div>
            <h1 className="select-none text-5xl leading-none font-serif sm:text-7xl">
              <span className="text-[#1a4dcc]">G</span>
              <span className="text-[#d63a2f]">o</span>
              <span className="text-[#e2b32f]">o</span>
              <span className="text-[#1a4dcc]">g</span>
              <span className="text-[#219653]">l</span>
              <span className="text-[#d63a2f]">e</span>
            </h1>
            <form
              className="w-full max-w-[560px] flex flex-col items-center gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                runSearch(query);
              }}
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full border border-black px-3 py-2 text-[16px] focus:outline-none"
                placeholder="Search Google"
              />
              <div className="flex flex-wrap justify-center gap-2">
                <button type="submit" className="win95-bevel win95-button px-4 py-1 text-sm" disabled={isLoading}>
                  Google Search
                </button>
                <button
                  type="button"
                  className="win95-bevel win95-button px-4 py-1 text-sm"
                  disabled={isLoading}
                  onClick={handleFeelingLucky}
                >
                  I'm Feeling Lucky
                </button>
              </div>
            </form>
          </div>
        )}

        {searched && (
          <div className="flex flex-col gap-4">
            <div className="text-sm flex items-center gap-2">
              <span className="font-bold">Results for:</span>
              <span className="italic">{query || 'query'}</span>
              <button
                type="button"
                className="ml-auto win95-bevel win95-button px-2 py-0.5"
                onClick={() => {
                  setSearched(false);
                  setErrorText('');
                }}
              >
                Back to Search
              </button>
            </div>

            {errorText && <div className="text-red-700 text-sm">{errorText}</div>}

            {!errorText && results.length === 0 && (
              <div className="text-sm">No results found. Try another query.</div>
            )}

            {!errorText && results.length > 0 && (
              <div className="flex flex-col gap-3">
                {results.map((result) => (
                  <button
                    key={result.url}
                    type="button"
                    className="text-left p-2 hover:bg-blue-100 border border-transparent hover:border-blue-300"
                    onClick={() => openInNewTab(result.url)}
                  >
                    <div className="flex items-center gap-2">
                      {result.icon ? (
                        <img src={result.icon} alt="" className="w-4 h-4 object-contain" />
                      ) : (
                        <span className="w-4 h-4 inline-block" />
                      )}
                      <span className="text-blue-800 underline">{result.title}</span>
                    </div>
                    <div className="text-[12px] text-green-700">{result.url}</div>
                    <p className="text-[12px] mt-1">{result.snippet}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="win95-bevel bg-[#dfdfdf] px-2 py-0.5 text-[11px]">
        {statusText}
      </div>
    </div>
  );
};

export default App;
