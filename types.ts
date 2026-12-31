import React from 'react';

export interface WindowData {
  id: string;
  title: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized?: boolean;
  fixedSize?: boolean;
  zIndex: number;
  position: { x: number; y: number };
  size?: { width: number; height: number };
  minSize?: { width: number; height: number };
  icon: React.ReactNode;
  content: React.ReactNode;
  showChrome?: boolean;
  showMenuBar?: boolean;
}

export type DesktopAppId =
  | 'my-computer'
  | 'about'
  | 'projects'
  | 'projects-games'
  | 'projects-websites'
  | 'projects-master-rng'
  | 'projects-avocado-clicker'
  | 'projects-platform-bouncer'
  | 'image-viewer'
  | 'certificates'
  | 'contact'
  | 'internet-explorer'
  | 'trash'
  | 'winamp'
  | 'paint'
  | 'solitaire'
  | 'minesweeper'
  | 'chess'
  | 'tetris';
