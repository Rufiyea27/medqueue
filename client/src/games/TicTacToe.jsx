import { useState } from 'react';
import { RotateCcw } from 'lucide-react';

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const getWinner = (squares) => {
  for (const [a, b, c] of LINES) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return squares[a];
    }
  }
  return null;
};

export default function TicTacToe() {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);

  const winner = getWinner(board);
  const isDraw = !winner && board.every(Boolean);

  const handleClick = (idx) => {
    if (board[idx] || winner) return;
    const next = [...board];
    next[idx] = isXNext ? 'X' : 'O';
    setBoard(next);
    setIsXNext(!isXNext);
  };

  const reset = () => {
    setBoard(Array(9).fill(null));
    setIsXNext(true);
  };

  return (
    <div className="flex flex-col items-center">
      <p className="mb-3 text-sm font-semibold text-slate-700">
        {winner
          ? `Winner: ${winner}!`
          : isDraw
            ? "It's a Draw!"
            : `Next Turn: ${isXNext ? 'X' : 'O'}`}
      </p>

      <div className="grid grid-cols-3 gap-2">
        {board.map((val, i) => (
          <button
            key={i}
            onClick={() => handleClick(i)}
            className="flex h-16 w-16 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-2xl font-bold text-teal-700 transition hover:bg-teal-50 sm:h-20 sm:w-20"
          >
            {val}
          </button>
        ))}
      </div>

      <button
        onClick={reset}
        className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Restart
      </button>
    </div>
  );
}