import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';

// Traced on a 45-unit square to keep the silhouettes consistent across platforms.
const pieces: Record<PieceSymbol, [string, string]> = {
  p: ['M10 39V36Q10 29 18 25C14 23 14 16 20 14A4 4 0 1 1 25 14C31 16 31 23 27 25Q35 29 35 36V39Z', ''],
  r: [
    'M8 39V36H11V32L15 29V16L10 13V6H15V9H20V6H25V9H30V6H35V13L30 16V29L34 32V36H37V39Z',
    'M11 13H34M15 16H30M15 29H30M11 32H34M11 36H34',
  ],
  n: [
    'M10 39L12 35Q23 26 23 17L18 24L12 28L9 32L5 31L3 27L10 14L12 12L10 5L17 9L20 5L22 9Q38 11 38 39Z',
    'M22 10Q34 15 35 33M14 16L12 19L15 17ZM6 28L7 26M10 31L10 28L15 24',
  ],
  b: [
    'M5 39L5 36Q10 33 15 35L21 32V30H14V27H17C9 22 14 15 20 11A3 3 0 1 1 25 11C31 15 36 22 28 27H31V30H24V32L30 35Q35 33 40 36V39Q35 37 31 39Q26 39 22.5 36Q19 39 14 39Q10 37 5 39Z',
    'M18 19H27M22.5 15V23M17 27H28M20 30H25',
  ],
  q: [
    'M10 39L12 35L10 31L10 27L5 12L14 23L13 9L19 22L22.5 7L26 22L32 9L31 23L40 12L35 27V31L33 35L35 39Q22.5 42 10 39Z',
    'M10 27Q22 24 35 27M11 31Q22 28 34 31M12 35Q22 32 33 35M11 38Q22 35 34 38',
  ],
  k: [
    'M10 38V32C-1 26 6 10 18 19Q22 8 27 19C39 10 46 26 35 32V38Q22 43 10 38Z',
    'M10 32Q22 27 35 32M10 35Q22 30 35 35M10 38Q22 33 35 38M18 19Q22 23 22 29Q23 23 27 19',
  ],
};

export default function ChessPiece({ type, color }: { type: PieceSymbol; color: Color }) {
  const [shape, detail] = pieces[type];
  const ivory = '#ffffe3';
  return (
    <svg
      viewBox="0 0 45 45"
      aria-hidden="true"
      fill={color === 'w' ? ivory : 'black'}
      stroke="black"
      strokeWidth="1.5"
      strokeLinejoin="round"
      shapeRendering="crispEdges"
    >
      {type === 'k' && <path d="M22.5 4V15M18 8H27" strokeWidth="1.8" />}
      <path d={shape} />
      {type === 'q' &&
        [
          [5, 11],
          [13, 8],
          [22.5, 6],
          [32, 8],
          [40, 11],
        ].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.9" />)}
      {detail && <path d={detail} stroke={color === 'w' ? 'black' : ivory} fill="none" strokeWidth="1.3" />}
    </svg>
  );
}
