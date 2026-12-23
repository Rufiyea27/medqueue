import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import TicTacToe from './TicTacToe';
import MemoryMatch from './MemoryMatch';

export default function GamesContainer() {
  const [activeGame, setActiveGame] = useState('tictactoe');

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Gamepad2 className="h-5 w-5 text-teal-600" />
          <h2 className="text-lg font-bold text-slate-900">Waiting Room Mini-Games</h2>
        </div>

        <div className="inline-flex rounded-lg bg-slate-100 p-1">
          <button
            onClick={() => setActiveGame('tictactoe')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              activeGame === 'tictactoe'
                ? 'bg-white text-teal-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tic-Tac-Toe
          </button>
          <button
            onClick={() => setActiveGame('memory')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              activeGame === 'memory'
                ? 'bg-white text-teal-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Memory Match
          </button>
        </div>
      </div>

      <div className="py-2">
        {activeGame === 'tictactoe' ? <TicTacToe /> : <MemoryMatch />}
      </div>
    </div>
  );
}