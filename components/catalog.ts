import type { DesktopAppId } from '../types';

export const apps: Partial<Record<DesktopAppId, string>> = {
  'my-computer': 'My Computer',
  'internet-explorer': 'Internet Explorer',
  about: 'About Me',
  projects: 'My Projects',
  certificates: 'Certificates',
  contact: 'Contact',
  winamp: 'Winamp',
  trash: 'Recycle Bin',
  paint: 'Paint',
  solitaire: 'Solitaire',
  minesweeper: 'Minesweeper',
  chess: 'Chess',
  tetris: 'Tetris',
  'projects-games': 'Games',
  'projects-master-rng': 'Master RNG',
  'projects-platform-bouncer': 'Platform Bouncer',
  'projects-avocado-clicker': 'Avocado Clicker',
  'projects-websites': 'Websites',
};
export const titles: Record<string, string> = {
  ...apps,
  floppy: '3½ Floppy (A:)',
  drive: 'Local Disk (C:)',
  cd: "Adrien's Music (D:)",
  panel: 'Control Panel',
  windows: 'WINDOWS',
  programs: 'Program Files',
  docs: 'My Documents',
  accessories: 'Accessories',
  games: 'Games',
  dos: 'MS-DOS Prompt',
  display: 'Display Properties',
  welcome: 'Welcome to Adrien’s Computer',
  find: 'Find Files',
  run: 'Run...',
  clock: 'Date/Time Properties',
  system: 'System Properties',
  shutdown: 'Shut Down...',
  network: 'Network',
  volume: 'Volume Control',
  song: 'Now Playing',
  secret: 'Studio.bmp',
  crash: 'blue.exe',
  note: 'README.TXT',
  empty: 'Empty Recycle Bin',
  error: 'Application Error',
  new: 'New Folder',
  settings: 'Settings',
  recent: 'Documents',
  help: 'Help',
  sound: 'Sounds',
  music: 'Music',
  redraw: 'Refresh',
  reset: 'Line Up Icons',
  sort: 'Arrange Icons by Name',
  paste: 'Paste Shortcut',
  tile: 'Tile Windows',
  cascade: 'Cascade Windows',
  minimize: 'Minimize All',
  restore: 'Restore All',
};
export const folders: Record<string, string[]> = {
  'my-computer': ['floppy', 'drive', 'cd', 'panel'],
  floppy: ['secret', 'note', 'crash'],
  drive: ['windows', 'programs', 'docs'],
  windows: ['panel', 'dos', 'note'],
  programs: ['accessories', 'games', 'winamp', 'internet-explorer'],
  docs: ['projects', 'certificates', 'about', 'cd'],
  accessories: ['paint', 'dos', 'about'],
  games: ['solitaire', 'minesweeper', 'chess', 'tetris'],
  panel: ['display', 'volume', 'clock', 'network', 'system'],
  settings: ['panel', 'display', 'volume', 'system'],
  projects: ['projects-games', 'projects-websites'],
  'projects-games': ['projects-master-rng', 'projects-avocado-clicker', 'projects-platform-bouncer'],
};
export const descriptions: Record<string, string> = {
  'projects-master-rng': 'Steam game. Open the folder for screenshots and the Steam page.',
  'projects-avocado-clicker': 'Clicker game on itch.io. Open the folder for screenshots and the playable release.',
  'projects-platform-bouncer': 'Platform game on itch.io. Open the folder to visit the itch.io release.',
  about: 'Biography • Notepad document',
  winamp: 'Original music by Adrien N',
  projects: 'Games and web projects by Adrien',
  certificates: 'Course and participation certificates',
  contact: 'Compose a message to Adrien',
  paint: 'Bitmap editor',
};
export function read<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem('adrien95.' + key) || 'null') ?? initial;
  } catch {
    return initial;
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem('adrien95.' + key, JSON.stringify(value));
  } catch {
    /* Session-only in private storage. */
  }
}
export const defaults = {
  wall: 'Original',
  color: '#008080',
  bar: '#000080',
  gradient: true,
  crt: true,
  size: 48,
  saver: 'None',
  delay: 3,
  marquee: 'Adrien 95',
  sounds: false,
  powerSounds: true,
  startup: true,
  welcome: false,
};
export type Prefs = typeof defaults;
export function background(p: Prefs) {
  const patterns: Record<string, string> = {
    Original: 'none',
    Clouds:
      'radial-gradient(ellipse at 25% 60%,white,transparent 40%),radial-gradient(ellipse at 80% 30%,white,transparent 44%),linear-gradient(#5284bf,#beddff)',
    Brick:
      'repeating-linear-gradient(0deg,transparent 0 17px,#333 17px 19px),repeating-linear-gradient(90deg,#9c5040 0 39px,#333 39px 41px)',
    'Circuit Board': 'repeating-linear-gradient(45deg,#005a44 0 12px,#6bb994 12px 14px,#005a44 14px 20px)',
    'Adrien 95': 'repeating-radial-gradient(circle at 65% 50%,#151337 0 14px,#9a6de1 15px 16px,#20164c 17px 24px)',
    Champion: 'repeating-conic-gradient(#000080 0 10deg,#f9cb52 10deg 20deg)',
  };
  return { backgroundColor: p.color, backgroundImage: patterns[p.wall] || 'none', backgroundSize: 'cover' };
}
export type Action = (id: string) => void;
export type MenuItem = [string, () => void, boolean?];
export function copyLink(id: string) {
  const url = new URL(location.href);
  url.hash = encodeURIComponent(id);
  navigator.clipboard?.writeText(url.href).catch(() => window.prompt('Copy link', url.href)) ??
    window.prompt('Copy link', url.href);
}
