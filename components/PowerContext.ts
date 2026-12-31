import { createContext } from 'react';
export type Destination = 'normal' | 'dos' | 'safe';
export type Power = 'off' | 'restart' | 'dos';
export const PowerContext = createContext<{ mode: Destination; power: (p: Power) => void }>({
  mode: 'normal',
  power: () => {},
});
