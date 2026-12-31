import './mines.css';
import { useShell } from './ShellContext';
import React, { useState } from 'react';

type GameStatus = 'ready' | 'playing' | 'won' | 'lost';

interface Cell {
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  adjacentMines: number;
}

const ROWS = 16;
const COLS = 16;
const MINES = 40;

const palette: Record<number, string> = {
  0: 'transparent',
  1: '#0000ff',
  2: '#008000',
  3: '#ff0000',
  4: '#000080',
  5: '#800000',
  6: '#008080',
  7: '#000000',
  8: '#b7b7b7',
  9: '#ffffff',
};

const digitMasks: Record<number, number[][]> = {
  1: [
    [0, 1, 1, 0, 0],
    [1, 1, 1, 0, 0],
    [0, 1, 1, 0, 0],
    [0, 1, 1, 0, 0],
    [0, 1, 1, 0, 0],
    [0, 1, 1, 0, 0],
    [1, 1, 1, 1, 1],
  ],
  2: [
    [1, 1, 1, 1, 1],
    [0, 0, 0, 1, 1],
    [0, 0, 1, 1, 0],
    [0, 1, 1, 0, 0],
    [1, 1, 0, 0, 0],
    [1, 1, 0, 0, 0],
    [1, 1, 1, 1, 1],
  ],
  3: [
    [1, 1, 1, 1, 1],
    [0, 0, 0, 1, 1],
    [0, 0, 1, 1, 0],
    [0, 0, 1, 1, 0],
    [0, 0, 0, 1, 1],
    [0, 0, 0, 1, 1],
    [1, 1, 1, 1, 1],
  ],
  4: [
    [1, 1, 0, 1, 1],
    [1, 1, 0, 1, 1],
    [1, 1, 0, 1, 1],
    [1, 1, 1, 1, 1],
    [0, 0, 0, 1, 1],
    [0, 0, 0, 1, 1],
    [0, 0, 0, 1, 1],
  ],
  5: [
    [1, 1, 1, 1, 1],
    [1, 1, 0, 0, 0],
    [1, 1, 1, 1, 0],
    [0, 0, 0, 1, 1],
    [0, 0, 0, 1, 1],
    [0, 0, 0, 1, 1],
    [1, 1, 1, 1, 1],
  ],
  6: [
    [1, 1, 1, 1, 1],
    [1, 1, 0, 0, 0],
    [1, 1, 1, 1, 0],
    [1, 1, 0, 1, 1],
    [1, 1, 0, 1, 1],
    [1, 1, 0, 1, 1],
    [1, 1, 1, 1, 1],
  ],
  7: [
    [1, 1, 1, 1, 1],
    [0, 0, 0, 1, 1],
    [0, 0, 1, 1, 0],
    [0, 0, 1, 1, 0],
    [0, 1, 1, 0, 0],
    [0, 1, 1, 0, 0],
    [0, 1, 1, 0, 0],
  ],
  8: [
    [1, 1, 1, 1, 1],
    [1, 1, 0, 1, 1],
    [1, 1, 0, 1, 1],
    [1, 1, 1, 1, 1],
    [1, 1, 0, 1, 1],
    [1, 1, 0, 1, 1],
    [1, 1, 1, 1, 1],
  ],
};

const numberColorId: Record<number, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
};

const flagGlyph = [
  [0, 0, 3, 3, 3, 0, 0],
  [0, 3, 3, 3, 3, 0, 0],
  [0, 0, 3, 3, 3, 0, 0],
  [0, 0, 0, 7, 0, 0, 0],
  [0, 0, 0, 7, 0, 0, 0],
  [0, 0, 0, 7, 0, 0, 0],
  [0, 7, 7, 7, 7, 7, 0],
  [0, 0, 0, 0, 0, 0, 0],
];

const mineGlyph = [
  [0, 0, 0, 7, 0, 0, 0],
  [0, 7, 0, 7, 0, 7, 0],
  [0, 0, 7, 7, 7, 0, 0],
  [7, 7, 7, 7, 7, 7, 7],
  [0, 0, 7, 7, 7, 0, 0],
  [0, 7, 0, 7, 0, 7, 0],
  [0, 0, 0, 7, 0, 0, 0],
  [0, 0, 9, 0, 0, 0, 0],
];

const makeEmptyBoard = (): Cell[][] =>
  Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ({
      isMine: false,
      isRevealed: false,
      isFlagged: false,
      adjacentMines: 0,
    })),
  );

const neighbors = (row: number, col: number): Array<{ row: number; col: number }> => {
  const points: Array<{ row: number; col: number }> = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nextRow = row + dr;
      const nextCol = col + dc;
      if (nextRow < 0 || nextRow >= ROWS || nextCol < 0 || nextCol >= COLS) continue;
      points.push({ row: nextRow, col: nextCol });
    }
  }
  return points;
};

const withMines = (safeRow: number, safeCol: number): Cell[][] => {
  const next = makeEmptyBoard();
  let planted = 0;

  while (planted < MINES) {
    const row = Math.floor(Math.random() * ROWS);
    const col = Math.floor(Math.random() * COLS);
    if ((row === safeRow && col === safeCol) || next[row][col].isMine) continue;
    next[row][col].isMine = true;
    planted += 1;
  }

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      if (next[row][col].isMine) continue;
      next[row][col].adjacentMines = neighbors(row, col).reduce(
        (total, point) => total + (next[point.row][point.col].isMine ? 1 : 0),
        0,
      );
    }
  }

  return next;
};

const revealFlood = (board: Cell[][], startRow: number, startCol: number): number => {
  const queue: Array<{ row: number; col: number }> = [{ row: startRow, col: startCol }];
  let revealed = 0;

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;
    const cell = board[current.row][current.col];
    if (cell.isRevealed || cell.isFlagged) continue;
    cell.isRevealed = true;
    revealed += 1;
    if (cell.adjacentMines !== 0 || cell.isMine) continue;
    for (const point of neighbors(current.row, current.col)) {
      const next = board[point.row][point.col];
      if (!next.isRevealed && !next.isMine && !next.isFlagged) {
        queue.push(point);
      }
    }
  }

  return revealed;
};

const segments = [
  '1111110',
  '0110000',
  '1101101',
  '1111001',
  '0110011',
  '1011011',
  '1011111',
  '1110000',
  '1111111',
  '1111011',
];
function Counter({ value, label }: { value: number; label: string }) {
  const digits =
    value < 0
      ? '-' + String(Math.min(99, -value)).padStart(2, '0')
      : String(Math.min(999, value)).padStart(3, '0');
  return (
    <div className="msCounter" aria-label={label + ' ' + value}>
      {[...digits].map((n, i) => (
        <svg key={i} width="13" height="23" viewBox="0 0 13 23" shapeRendering="crispEdges">
          {[
            'M1 1H12L9 4H4Z',
            'M12 2V11L9 9V5Z',
            'M12 12V21L9 18V14Z',
            'M1 22L4 19H9L12 22Z',
            'M1 12L4 14V18L1 21Z',
            'M1 2L4 5V9L1 11Z',
            'M2 11L4 10H9L11 11L9 13H4Z',
          ].map((d, j) => (
            <path key={j} d={d} fill={(segments[+n] || '0000001')[j] === '1' ? 'red' : '#440000'} />
          ))}
        </svg>
      ))}
    </div>
  );
}

const PixelGlyph: React.FC<{ map: number[][]; pixelSize?: number }> = ({ map, pixelSize = 2 }) => (
  <div
    className="grid"
    style={{
      gridTemplateColumns: `repeat(${map[0].length}, ${pixelSize}px)`,
      gridTemplateRows: `repeat(${map.length}, ${pixelSize}px)`,
      lineHeight: 0,
    }}
  >
    {map.flat().map((code, i) => (
      <span
        key={i}
        style={{
          width: `${pixelSize}px`,
          height: `${pixelSize}px`,
          backgroundColor: palette[code],
        }}
      />
    ))}
  </div>
);

const NumberGlyph: React.FC<{ value: number }> = ({ value }) => {
  const mask = digitMasks[value];
  const colorCode = numberColorId[value];
  const map = mask.map((row) => row.map((pixel) => (pixel === 1 ? colorCode : 0)));
  return <PixelGlyph map={map} pixelSize={2} />;
};

function FaceIcon({ status, held }: { status: GameStatus; held: boolean }) {
  const lost = status === 'lost';
  const won = status === 'won';
  return (
    <svg width="18" height="18" viewBox="0 0 22 22" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M7 1h8v1h2v1h1v1h1v1h1v2h1v8h-1v2h-1v1h-1v1h-1v1h-2v1H7v-1H5v-1H4v-1H3v-1H2v-2H1V7h1V5h1V4h1V3h1V2h2z" />
      <path fill="#ff0" d="M7 2h8v1h2v1h1v1h1v2h1v8h-1v2h-1v1h-1v1h-2v1H7v-1H5v-1H4v-1H3v-2H2V7h1V5h1V4h1V3h2z" />
      {lost ? (
        <path stroke="black" strokeWidth="1.5" d="M6 6l4 4m0-4l-4 4m6-4l4 4m0-4l-4 4" />
      ) : won ? (
        <path d="M2 7h18v1h-2v2h-1v1h-4v-1h-1V8h-2v2H9v1H5v-1H4V8H2z" />
      ) : (
        <path d="M7 6h2v4H7zM13 6h2v4h-2z" />
      )}
      {held && !lost && !won ? (
        <path fill="none" stroke="black" strokeWidth="1.5" d="M9 13h1v-1h2v1h1v3h-1v1h-2v-1H9z" />
      ) : (
        <path
          transform={lost ? 'translate(0 29) scale(1 -1)' : undefined}
          d="M6 12h1v2h1v1h1v1h4v-1h1v-1h1v-2h1v3h-1v1h-1v1H8v-1H7v-1H6z"
        />
      )}
    </svg>
  );
}

const MinesweeperContent: React.FC = () => {
  const [held, setHeld] = useState(false);
  React.useEffect(() => {
    const release = () => setHeld(false);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, []);
  const [board, setBoard] = useState<Cell[][]>(() => makeEmptyBoard());
  const [status, setStatus] = useState<GameStatus>('ready');
  const [revealedSafe, setRevealedSafe] = useState(0);
  const { menu } = useShell();
  const [seconds, tick] = useState(0);
  const [help, setHelp] = useState(false);
  const remaining = MINES - board.flat().filter((c) => c.isFlagged).length;
  React.useEffect(() => {
    if (status !== 'playing') return;
    const started = Date.now();
    const timer = setInterval(() => tick(Math.min(999, Math.floor((Date.now() - started) / 1000))), 250);
    return () => clearInterval(timer);
  }, [status]);
  const [isFlagMode, setIsFlagMode] = useState(false);

  const reset = () => {
    setBoard(makeEmptyBoard());
    setStatus('ready');
    setRevealedSafe(0);
    tick(0);
    setHelp(false);
    setIsFlagMode(false);
  };

  const revealAllMines = (nextBoard: Cell[][]) => {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        if (nextBoard[row][col].isMine) nextBoard[row][col].isRevealed = true;
      }
    }
  };

  const handleReveal = (row: number, col: number) => {
    if (status === 'lost' || status === 'won') return;

    const existing = board[row][col];
    if (existing.isRevealed || existing.isFlagged) return;

    let nextBoard = board.map((boardRow) => boardRow.map((cell) => ({ ...cell })));
    if (status === 'ready') {
      nextBoard = withMines(row, col);
      nextBoard.forEach((r, i) => r.forEach((cell, j) => (cell.isFlagged = board[i][j].isFlagged)));
      setStatus('playing');
    }

    const clicked = nextBoard[row][col];
    if (clicked.isMine) {
      clicked.isRevealed = true;
      revealAllMines(nextBoard);
      setBoard(nextBoard);
      setStatus('lost');
      return;
    }

    const revealedNow = revealFlood(nextBoard, row, col);
    const nextRevealedSafe = revealedSafe + revealedNow;

    setBoard(nextBoard);
    setRevealedSafe(nextRevealedSafe);
    if (nextRevealedSafe === ROWS * COLS - MINES) {
      setStatus('won');
      window.dispatchEvent(new Event('champion'));
      return;
    }
    setStatus('playing');
  };

  const handleFlag = (e: React.MouseEvent, row: number, col: number) => {
    e.preventDefault();
    if (status === 'lost' || status === 'won') return;
    if (board[row][col].isRevealed) return;

    const nextBoard = board.map((boardRow) => boardRow.map((cell) => ({ ...cell })));
    nextBoard[row][col].isFlagged = !nextBoard[row][col].isFlagged;
    setBoard(nextBoard);
  };

  return (
    <div className="msGame">
      <div className="msMenus">
        <button
          onClick={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            menu(b.x, b.bottom, [
              ['New Game', reset],
              [isFlagMode ? 'Open mode' : 'Flag mode', () => setIsFlagMode(!isFlagMode)],
            ]);
          }}
        >
          <u>G</u>ame
        </button>
        <button onClick={() => setHelp(!help)}>
          <u>H</u>elp
        </button>
        {isFlagMode && <button onClick={() => setIsFlagMode(false)}>Flag mode</button>}
      </div>
      <div className="msPanel">
        <div className="msHeader">
          <Counter label="Mines remaining" value={status === 'won' ? 0 : remaining} />
          <button className="msFace" onClick={reset} aria-label="Reset Minesweeper" title="New Game">
            <FaceIcon status={status} held={held} />
          </button>
          <Counter label="Elapsed seconds" value={seconds} />
        </div>
        <div className="msBoard">
          {board.map((row, rowIndex) =>
            row.map((cell, colIndex) => (
              <button
                key={`${rowIndex}-${colIndex}`}
                onPointerDown={(e) => {
                  if (e.button === 0 && !cell.isRevealed && !cell.isFlagged && !isFlagMode) setHeld(true);
                }}
                type="button"
                onClick={(e) => {
                  if (isFlagMode) {
                    handleFlag(e, rowIndex, colIndex);
                    return;
                  }
                  handleReveal(rowIndex, colIndex);
                }}
                onContextMenu={(e) => handleFlag(e, rowIndex, colIndex)}
                className={cell.isRevealed ? 'open' : ''}
                aria-label={`Cell ${rowIndex + 1}, ${colIndex + 1}`}
              >
                {cell.isFlagged && <PixelGlyph map={flagGlyph} pixelSize={1.5} />}
                {cell.isRevealed && cell.isMine && <PixelGlyph map={mineGlyph} pixelSize={1.5} />}
                {cell.isRevealed && !cell.isMine && cell.adjacentMines > 0 && (
                  <NumberGlyph value={cell.adjacentMines} />
                )}
              </button>
            )),
          )}
        </div>
      </div>
      {help && (
        <div className="msHelp win95-bevel">
          Open all safe squares. Numbers count adjacent mines. Right-click to flag a square or use Flag mode in
          Game on touchscreens. Click the face to restart.
          <button className="win95-bevel" onClick={() => setHelp(false)}>
            OK
          </button>
        </div>
      )}
    </div>
  );
};

export default MinesweeperContent;
