import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, SQUARES, type Square, type PieceSymbol } from 'chess.js';
import './chess.css';

import ChessPiece from './ChessPiece';
const names = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const sides = { w: 'White', b: 'Black' };
const promotions: PieceSymbol[] = ['q', 'r', 'b', 'n'];
type Mode = 'w' | 'b' | 'local';

function outcome(game: Chess) {
  if (game.isCheckmate()) return 'Checkmate! ' + (game.turn() === 'w' ? 'Black' : 'White') + ' wins.';
  if (game.isStalemate()) return 'Draw by stalemate.';
  if (game.isInsufficientMaterial()) return 'Draw by insufficient material.';
  if (game.isThreefoldRepetition()) return 'Draw by repetition.';
  if (game.isDraw()) return 'Draw by the fifty-move rule.';
  return '';
}

export default function ChessGame() {
  const [moves, record] = useState<string[]>([]);
  const [mode, choose] = useState<Mode>('w');
  const [depth, level] = useState(2);
  const [flip, rotate] = useState(false);
  const [from, select] = useState<Square>();
  const [target, promote] = useState<Square>();
  const [options, configure] = useState(false);
  const [failed, fail] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const game = useMemo(() => {
    const c = new Chess();
    moves.forEach((m) => c.move(m));
    return c;
  }, [moves]);
  const history = game.history({ verbose: true });
  const last = history.at(-1);
  const end = outcome(game);
  const thinking = !end && mode !== 'local' && mode !== game.turn();
  const legal = from ? game.moves({ square: from, verbose: true }) : [];
  const status =
    end ||
    (thinking ? 'Computer thinking...' : sides[game.turn()] + ' to move') + (game.inCheck() ? ' • Check' : '');
  useEffect(() => {
    if (!thinking || options) return;
    const worker = new Worker(new URL('./chess.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      record([...moves, data]);
      worker.terminate();
    };
    worker.onerror = () => {
      fail(true);
      choose('local');
      worker.terminate();
    };
    const timer = setTimeout(() => worker.postMessage({ fen: game.fen(), depth }), 250);
    return () => {
      clearTimeout(timer);
      worker.terminate();
    };
  }, [game, moves, thinking, depth, options]);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [moves]);
  useEffect(() => {
    if (game.isCheckmate() && mode !== game.turn()) window.dispatchEvent(new Event('champion'));
  }, [game, mode]);
  function clear() {
    select(undefined);
    promote(undefined);
  }
  function play(to: Square, promotion?: PieceSymbol) {
    const move = legal.find((m) => m.to === to && m.promotion === promotion);
    if (move) record([...moves, move.san]);
    clear();
  }
  function click(square: Square) {
    if (thinking || end || target || options) return;
    const move = legal.find((m) => m.to === square);
    if (move?.promotion) {
      promote(square);
      return;
    }
    if (move) {
      play(square);
      return;
    }
    select(from !== square && game.get(square)?.color === game.turn() ? square : undefined);
  }
  function undo() {
    clear();
    record(moves.slice(0, mode === 'local' || mode !== game.turn() ? -1 : -2));
  }
  return (
    <div
      className="chess95"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          clear();
          configure(false);
        }
      }}
    >
      <div className="chessTools">
        <button
          onClick={() => {
            clear();
            configure(true);
          }}
        >
          <u>N</u>ew Game...
        </button>
        <button disabled={moves.length <= (mode === 'b' ? 1 : 0)} onClick={undo}>
          Undo
        </button>
        <button onClick={() => rotate(!flip)}>Flip Board</button>
        <span>{mode === 'local' ? 'Two players' : 'You: ' + sides[mode]}</span>
      </div>
      <div className="chessField">
        <div className="chessBoard win95-bevel-inset">
          {(flip ? [...SQUARES].reverse() : SQUARES).map((square, i) => {
            const piece = game.get(square);
            const hint = legal.some((m) => m.to === square);
            const checked = piece?.type === 'k' && piece.color === game.turn() && game.inCheck();
            const label = square + (piece ? ' ' + sides[piece.color] + ' ' + names[piece.type] : '');
            return (
              <button
                key={square}
                type="button"
                aria-label={label}
                aria-pressed={from === square}
                title={label}
                onClick={() => click(square)}
                className={[
                  (i + Math.floor(i / 8)) % 2 ? 'dark' : 'light',
                  hint ? 'legal' : '',
                  piece ? 'occupied' : '',
                  checked ? 'check' : '',
                  last?.from === square || last?.to === square ? 'last' : '',
                ].join(' ')}
              >
                {piece && <ChessPiece type={piece.type} color={piece.color} />}
              </button>
            );
          })}
        </div>
        <aside>
          <b>Move List</b>
          <div className="chessLog win95-bevel-inset" ref={log}>
            {moves.length === 0 && <i>No moves yet</i>}
            {moves.map(
              (m, i) =>
                i % 2 === 0 && (
                  <div key={i}>
                    <span>{i / 2 + 1}.</span>
                    <span>{m}</span>
                    <span>{moves[i + 1]}</span>
                  </div>
                ),
            )}
          </div>
          {(['w', 'b'] as const).map((color) => (
            <div key={color} className="taken">
              <b>{sides[color]} took</b>
              <div>
                {history
                  .filter((m) => m.color === color && m.captured)
                  .map((m, i) => (
                    <ChessPiece key={i} type={m.captured!} color={color === 'w' ? 'b' : 'w'} />
                  ))}
              </div>
            </div>
          ))}
        </aside>
      </div>
      <div role="status" className="chessStatus win95-bevel-inset">
        {failed ? 'Computer unavailable. Two players. ' : ''}
        {status}
        <span>{last ? last.from + ' → ' + last.to : 'Select a piece'}</span>
      </div>
      {(options || target) && (
        <div className="chessShade">
          <div className="chessDialog win95-bevel" role="dialog" aria-label={target ? 'Promote pawn' : 'New Game'}>
            <b className="win95-title-bar">{target ? 'Promote pawn' : 'New Game'}</b>
            {target ? (
              <div>
                {promotions.map((p) => (
                  <button key={p} onClick={() => play(target, p)}>
                    {names[p]}
                  </button>
                ))}
                <button onClick={clear}>Cancel</button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  const side = data.get('side') as Mode;
                  choose(side);
                  rotate(side === 'b');
                  level(Number(data.get('level')));
                  record([]);
                  configure(false);
                  fail(false);
                }}
              >
                <label>
                  Players
                  <select name="side" defaultValue={mode}>
                    <option value="w">Play White vs PC</option>
                    <option value="b">Play Black vs PC</option>
                    <option value="local">Two players</option>
                  </select>
                </label>
                <label>
                  Computer
                  <select name="level" defaultValue={depth}>
                    <option value="1">Beginner</option>
                    <option value="2">Standard</option>
                  </select>
                </label>
                <div>
                  <button autoFocus>Start</button>
                  <button type="button" onClick={() => configure(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
