import { useShell } from './ShellContext';
import React, { useState, useEffect } from 'react';
import StartMenu from './StartMenu';
import { WindowData } from '../types';

interface TaskbarProps {
  windows: WindowData[];
  onAppClick: (id: string) => void;
}

const Taskbar: React.FC<TaskbarProps> = ({ windows, onAppClick }) => {
  const { run, menu, active, track, volume, utility, hidden } = useShell();
  const [showStart, setShowStart] = useState(false);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault();
        menu(e.clientX, e.clientY, [
          ['Cascade Windows', () => run('cascade')],
          ['Tile Windows', () => run('tile')],
          ['Minimize All', () => run('minimize')],
          ['Restore All', () => run('restore')],
        ]);
      }}
      className="fixed bottom-0 left-0 right-0 z-[9999] flex h-12 items-center gap-1 border-t-2 border-white bg-[#c0c0c0] p-1 sm:gap-2"
    >
      <button
        data-start
        aria-label="Start"
        aria-expanded={showStart}
        className={`win95-bevel flex h-full shrink-0 items-center gap-1 px-2 py-0.5 font-bold text-sm active:win95-bevel-inset ${showStart ? 'win95-bevel-inset' : ''}`}
        onClick={() => setShowStart(!showStart)}
      >
        <img src="/windowsstarticon.png" alt="Start" className="h-4 w-4 object-contain" draggable={false} />
        <span className="hidden sm:inline">Start</span>
      </button>

      {showStart && <StartMenu onClose={() => setShowStart(false)} />}

      <div className="mx-1 hidden h-full w-[1px] bg-gray-500 sm:block"></div>

      <div className="flex min-w-0 h-full flex-1 gap-1 overflow-x-auto overflow-y-hidden pr-1">
        {windows
          .filter((w) => w.isOpen)
          .map((win) => (
            <button
              data-task={win.id}
              key={win.id}
              title={win.id === 'winamp' && track ? track : win.title}
              aria-label={win.title}
              className={`win95-bevel flex h-full min-w-[84px] shrink-0 items-center gap-1 px-2 text-xs transition-none sm:min-w-[100px] sm:max-w-[150px] ${active === win.id ? 'win95-bevel-inset bg-[#dfdfdf] font-bold' : ''}`}
              onClick={() => {
                run('hide');
                onAppClick(win.id);
              }}
            >
              <span>{win.icon}</span>
              <span className="truncate">{win.id === 'winamp' && track ? track : win.title.split(' - ')[0]}</span>
            </button>
          ))}
        {utility && (
          <button
            className={
              'flex shrink-0 items-center max-w-[145px] px-2 text-xs ' +
              (hidden ? 'win95-bevel' : 'win95-bevel-inset bg-[#dfdfdf] font-bold')
            }
            onClick={() => run(hidden ? 'unhide' : 'hide')}
          >
            <img className="w-4 h-4 mr-1" src="/mycomputericon.png" alt="" />
            <span className="truncate">{utility}</span>
          </button>
        )}
      </div>

      <div className="win95-bevel-inset flex h-full shrink-0 items-center gap-1 bg-[#c0c0c0] px-2 text-xs sm:gap-2 sm:px-3">
        <button title={'Winamp volume: ' + volume + '%'} onClick={() => run('volume')}>
          SND
        </button>
        <button title="Display Properties" onClick={() => run('display')}>
          <img src="/mycomputericon.png" alt="Display" className="w-4 h-4" />
        </button>
        <button title={track || 'Now Playing'} onClick={() => run('song')}>
          <img src="/winamplogo.png" alt="Now Playing" className="w-4 h-4" />
        </button>
        <button title="Network" onClick={() => run('network')}>
          <img src="/internetexplorericon.png" alt="Network" className="w-4 h-4" />
        </button>
        <button title="Date/Time Properties" onClick={() => run('clock')} className="font-bold">
          {formatTime(time)}
        </button>
      </div>
    </div>
  );
};

export default Taskbar;
