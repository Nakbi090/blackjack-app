import React, { useMemo, useState } from "react";

// --- Utilitaires jeu ---
const RANKS = [
  { k: "Deux", s: "2", v: 2 },
  { k: "Trois", s: "3", v: 3 },
  { k: "Quatre", s: "4", v: 4 },
  { k: "Cinq", s: "5", v: 5 },
  { k: "Six", s: "6", v: 6 },
  { k: "Sept", s: "7", v: 7 },
  { k: "Huit", s: "8", v: 8 },
  { k: "Neuf", s: "9", v: 9 },
  { k: "Dix", s: "10", v: 10 },
  { k: "Valet", s: "V", v: 10 },
  { k: "Dame", s: "D", v: 10 },
  { k: "Roi", s: "R", v: 10 },
  { k: "As", s: "A", v: 11 },
];
const SUITS = [
  { k: "Coeur", sym: "♥" },
  { k: "Carreau", sym: "♦" },
  { k: "Trèfle", sym: "♣" },
  { k: "Pique", sym: "♠" },
];

function createDeck() {
  const deck = [];
  for (const r of RANKS) {
    for (const s of SUITS) {
      deck.push({ rank: r.k, rS: r.s, suit: s.k, sS: s.sym, value: r.v, id: `${r.k}-${s.k}` });
    }
  }
  return deck;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function handValue(hand) {
  let total = hand.reduce((acc, c) => acc + c.value, 0);
  let aces = hand.filter((c) => c.rank === "As").length;
  while (total > 21 && aces > 0) {
    total -= 10; // Compter un As comme 1 au lieu de 11
    aces -= 1;
  }
  return total;
}

function isBlackjack(hand) {
  return hand.length === 2 && handValue(hand) === 21;
}

// --- Cartes UI ---
function Card({ card }) {
  const isRed = card.sS === "♥" || card.sS === "♦";
  return (
    <div className={`w-16 h-24 rounded-xl border shadow p-2 bg-white flex flex-col justify-between ${
      isRed ? "text-red-600" : "text-gray-900"
    }`}>
      <div className="text-sm font-semibold">{card.rS}</div>
      <div className="text-center text-2xl leading-none">{card.sS}</div>
      <div className="text-right text-sm">{card.rS}</div>
    </div>
  );
}

function HiddenCard() {
  return (
    <div className="w-16 h-24 rounded-xl border shadow p-2 bg-gray-800 flex items-center justify-center">
      <div className="w-10 h-16 rounded-md bg-gray-600" />
    </div>
  );
}

// --- Application ---
export default function BlackjackApp() {
  const freshDeck = useMemo(() => createDeck(), []);

  const [bankroll, setBankroll] = useState(1000);
  const [bet, setBet] = useState(10);
  const [minBet] = useState(1);
  const [maxBet] = useState(500);

  const [deck, setDeck] = useState(shuffle(freshDeck));
  const [player, setPlayer] = useState([]);
  const [dealer, setDealer] = useState([]);

  const [phase, setPhase] = useState("betting"); // betting | player | dealer | reveal | finished
  const [message, setMessage] = useState("");

  function reshuffle() {
    setDeck(shuffle(createDeck()));
  }

  function draw(n = 1) {
    let d = deck.slice();
    const cards = [];
    for (let i = 0; i < n; i++) {
      if (d.length === 0) d = shuffle(createDeck());
      cards.push(d.pop());
    }
    setDeck(d);
    return cards;
  }

  function startHand() {
    if (phase !== "betting") return;
    const b = Math.max(minBet, Math.min(maxBet, Math.floor(bet)));
    if (b > bankroll) {
      setMessage("Mise supérieure au solde.");
      return;
    }
    if (b < minBet) {
      setMessage(`Mise minimum ${minBet}.`);
      return;
    }
    // deal
    const d1 = draw(2);
    const d2 = draw(2);
    setPlayer(d1);
    setDealer(d2);
    setMessage("");

    // Natural blackjack
    const pj = isBlackjack(d1);
    const dj = isBlackjack(d2);
    if (pj || dj) {
      settle(d1, d2, b, true);
    } else {
      setPhase("player");
    }
  }

  function hit() {
    if (phase !== "player") return;
    const newCard = draw(1)[0];
    const newHand = [...player, newCard];
    setPlayer(newHand);
    const v = handValue(newHand);
    if (v > 21) {
      // bust
      settle(newHand, dealer, bet, false, "Vous avez dépassé 21. C'est perdu.");
    }
  }

  function stand() {
    if (phase !== "player") return;
    setPhase("dealer");
    // Dealer play to 17
    let dHand = [...dealer];
    while (handValue(dHand) < 17) {
      dHand.push(draw(1)[0]);
    }
    setDealer(dHand);
    settle(player, dHand, bet);
  }

  function settle(pHand, dHand, theBet, naturalCheck = false, presetMsg = "") {
    const pv = handValue(pHand);
    const dv = handValue(dHand);

    let result = "égalité";
    let delta = 0;

    if (naturalCheck) {
      const pNat = isBlackjack(pHand);
      const dNat = isBlackjack(dHand);
      if (pNat && dNat) {
        result = "égalité";
        delta = 0;
      } else if (pNat) {
        // Paiement 3:2 pour blackjack naturel
        delta = Math.floor(theBet * 1.5);
        result = "blackjack";
      } else if (dNat) {
        delta = -theBet;
        result = "perdu";
      }
    } else {
      if (pv > 21) {
        result = "perdu";
        delta = -theBet;
      } else if (dv > 21) {
        result = "gagné";
        delta = theBet;
      } else if (pv > dv) {
        result = "gagné";
        delta = theBet;
      } else if (pv < dv) {
        result = "perdu";
        delta = -theBet;
      } else {
        result = "égalité";
        delta = 0;
      }
    }

    setBankroll((x) => x + delta);
    setPhase("reveal");
    setMessage(
      presetMsg ||
        (result === "blackjack"
          ? `Blackjack ! +${Math.floor(theBet * 1.5)} $`
          : result === "gagné"
          ? `Vous gagnez +${theBet} $`
          : result === "perdu"
          ? `Vous perdez -${theBet} $`
          : `Égalité, mise rendue`)
    );
  }

  function nextRound() {
    setPlayer([]);
    setDealer([]);
    setMessage("");
    setPhase("betting");
    if (deck.length < 15) reshuffle();
  }

  const pv = handValue(player);
  const dv = handValue(dealer);

  const canPlay = bankroll >= minBet;

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-emerald-50 to-emerald-100 text-gray-900 p-6">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Blackjack</h1>
          <div className="text-right">
            <div className="text-sm text-gray-600">Solde</div>
            <div className="text-xl font-semibold">{bankroll} $</div>
          </div>
        </header>

        {/* Zone de mise */}
        <div className="bg-white rounded-2xl shadow p-4 mb-6">
          {phase === "betting" ? (
            <div className="flex items-end gap-4 flex-wrap">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Mise</label>
                <input
                  type="number"
                  min={minBet}
                  max={Math.min(maxBet, bankroll)}
                  value={bet}
                  onChange={(e) => setBet(Number(e.target.value))}
                  className="border rounded-xl px-3 py-2 w-36"
                />
                <div className="text-xs text-gray-500 mt-1">
                  Min {minBet} • Max {Math.min(maxBet, bankroll)}
                </div>
              </div>
              <button
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white shadow hover:bg-emerald-700 disabled:opacity-50"
                onClick={startHand}
                disabled={!canPlay}
              >
                Distribuer
              </button>
              {!canPlay && (
                <div className="text-red-600 font-medium">Solde insuffisant.</div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">Mise</div>
              <div className="text-lg font-semibold">{Math.min(Math.max(bet, minBet), maxBet)} $</div>
            </div>
          )}
        </div>

        {/* Croupier */}
        <section className="bg-white rounded-2xl shadow p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold">Croupier</h2>
            <div className="text-sm text-gray-600">
              {phase === "player" ? (
                <>Total visible : {dealer[0] ? dealer[0].value : 0}</>
              ) : (
                <>Total : {dv}</>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {dealer.map((c, i) =>
              phase === "player" && i === 1 ? <HiddenCard key={"hidden"} /> : <Card card={c} key={c.id + i} />
            )}
          </div>
        </section>

        {/* Joueur */}
        <section className="bg-white rounded-2xl shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold">Joueur</h2>
            <div className="text-sm text-gray-600">Total : {pv}</div>
          </div>
          <div className="flex gap-2 mb-4">
            {player.map((c, i) => (
              <Card card={c} key={c.id + i} />
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            {phase === "player" && (
              <>
                <button
                  className="px-4 py-2 rounded-xl border shadow hover:bg-gray-50"
                  onClick={hit}
                >
                  Prendre (c)
                </button>
                <button
                  className="px-4 py-2 rounded-xl border shadow hover:bg-gray-50"
                  onClick={stand}
                >
                  Rester (r)
                </button>
              </>
            )}
            {phase === "reveal" && (
              <button
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white shadow hover:bg-emerald-700"
                onClick={nextRound}
              >
                Nouvelle manche
              </button>
            )}
          </div>
        </section>

        {/* Message */}
        {message && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
            {message}
          </div>
        )}

        <footer className="mt-6 text-xs text-gray-500">
          Règles: As vaut 11 ou 1 automatiquement. Le croupier tire jusqu'à 17. Blackjack naturel paie 3:2.
        </footer>
      </div>
    </div>
  );
}
