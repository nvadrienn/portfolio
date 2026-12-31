import { Chess, type PieceSymbol } from 'chess.js';

const price: Record<PieceSymbol, number> = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 };

function evaluate(board: Chess) {
  let total = 0;
  for (const [y, row] of board.board().entries()) {
    for (const [x, piece] of row.entries()) {
      if (!piece) continue;
      const center = 7 - Math.abs(x - 3.5) - Math.abs(y - 3.5);
      const advance = piece.color === 'w' ? 6 - y : y - 1;
      const bonus = piece.type === 'p' ? advance * 9 + center * 3 : piece.type === 'k' ? -center * 5 : center * 5;
      total += (piece.color === board.turn() ? 1 : -1) * (price[piece.type] + bonus);
    }
  }
  return total;
}

function score(board: Chess, depth: number, alpha: number, beta: number): number {
  if (board.isCheckmate()) return -100000 - depth;
  if (board.isDraw()) return 0;
  if (!depth) return evaluate(board);
  const moves = board
    .moves({ verbose: true })
    .sort((a, b) => (b.captured ? price[b.captured] : 0) - (a.captured ? price[a.captured] : 0));
  for (const move of moves) {
    board.move(move);
    const result = -score(board, depth - 1, -beta, -alpha);
    board.undo();
    alpha = Math.max(alpha, result);
    if (alpha >= beta) break;
  }
  return alpha;
}

self.onmessage = ({ data }: { data: { fen: string; depth: number } }) => {
  const board = new Chess(data.fen);
  let best = -Infinity,
    choice = '';
  for (const move of board.moves({ verbose: true })) {
    board.move(move);
    const value = -score(board, data.depth - 1, -Infinity, Infinity) + Math.random() * 6;
    board.undo();
    if (value > best) {
      choice = move.san;
      best = value;
    }
  }
  self.postMessage(choice);
};
