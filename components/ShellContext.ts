import React from 'react';
import type { Action, MenuItem } from './catalog';
export type Point = { x: number; y: number };
export type ShellState = {
  run: Action;
  names: Record<string, string>;
  tree: Record<string, string[]>;
  menu: (x: number, y: number, items: MenuItem[]) => void;
  context: (e: React.MouseEvent, id: string, open?: () => void) => void;
  recent: string[];
  utility: string;
  hidden: boolean;
  active: string;
  track: string;
  details: boolean;
  volume: number;
};
export const ShellContext = React.createContext<ShellState>(null!);
export const useShell = () => React.useContext(ShellContext);
