import { useState, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';

const ICONS = ['🩺', '💊', '❤️', '🧬', '🩹', '🌡️'];

const createDeck = () =>
  [...ICONS, ...ICONS]
    .sort(() => Math.random() - 0.5)
    .map((icon, idx) => ({ id: idx, icon, matched: false }));

export default function MemoryMatch() {
  const [cards, setCards] = useState(createDeck);
  const [flipped, setFlipped] = useState([]);
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [first, second] = flipped;
    setMoves((m) => m + 1);

    if (cards[first].icon === cards[second].icon) {
      setCards((prev) =>
        prev.map((c, idx) =>
          idx === first || idx === second ? { ...c, matched: true } : c
        )
      );
      setFlipped([]);
    } else {
      const timer = setTimeout(() => setFlipped([]), 650);
      return () => clearTimeout(timer);
    }
  }, [flipped, cards]);

  const handleFlip = (idx) => {
    if (flipped.length === 2 || flipped.includes(idx) || cards[idx].matched) return;
    setFlipped((prev) => [...prev, idx]);
  };

  const reset = () => {
    setCards(createDeck());
    setFlipped([]);
    setMoves(0);
  };

  const allMatched = cards.every((c) => c.matched);

  return (
    <div className="flex flex-col items-center">
      <p className="mb-3 text-sm font-semibold text-slate-700">
        {allMatched ? `Completed in ${moves} moves!` : `Moves: ${moves}`}
      </p>

      <div className="grid grid-cols-4 gap-2">
        {cards.map((card, idx) => {
          const isOpen = flipped.includes(idx) || card.matched;
          return (
            <button
              key={card.id}
              onClick={() => handleFlip(idx)}
              className={`flex h-14 w-14 items-center justify-center rounded-xl border text-xl transition sm:h-16 sm:w-16 ${
                isOpen
                  ? 'border-teal-300 bg-teal-50'
                  : 'border-slate-200 bg-slate-800 text-transparent hover:bg-slate-700'
              }`}
            >
              {isOpen ? card.icon : '?'}
            </button>
          );
        })}
      </div>

      <button
        onClick={reset}
        className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        New Game
      </button>
    </div>
  );
}