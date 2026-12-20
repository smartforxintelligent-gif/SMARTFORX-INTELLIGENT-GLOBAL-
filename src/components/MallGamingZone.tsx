import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Cpu,
  Dices,
  Flame,
  Gamepad2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import type {
  GamingLeaderboardEntry,
  GamingLiveRoom,
  GamingOverviewResponse,
  GamingPlayMode,
  GamingPlaySessionRecord,
  GamingZoneConfig,
  GamingZoneGameId,
} from '../types';

interface MallGamingZoneProps {
  initialFloor?: 'casino' | 'arcade' | 'strategy' | 'live';
  floorSignal?: number;
  boardToken?: string | null;
  onOpenOwnerMonitor?: () => void;
}

type GamingFloorTab = 'casino' | 'arcade' | 'strategy' | 'live';
type ArcadeState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

const CHIPS_STORAGE_KEY = 'smartforx_gaming_chips_v1';
const PLAYER_STORAGE_KEY = 'smartforx_gaming_alias_v1';
const OUTBOX_STORAGE_KEY = 'smartforx_gaming_outbox_v1';
const OVERVIEW_CACHE_KEY = 'smartforx_gaming_overview_v1';

const DEFAULT_CONFIG: GamingZoneConfig = {
  enabled: true,
  casinoEnabled: true,
  liveArenaEnabled: true,
  offlineModeEnabled: true,
  defaultStartingChips: 2500,
  maxCasinoBetChips: 1000,
  tournamentPrizePoolUsd: 25000,
  houseEdgePct: 2.7,
  updatedAt: new Date().toISOString(),
  updatedBy: 'C.E.O THE FOUNDER',
};

interface QueuedOfflinePlay {
  clientSessionId: string;
  gameId: GamingZoneGameId;
  mode: 'offline-sync';
  playerName: string;
  roomId?: string | null;
  score: number;
  wageredChips: number;
  wonChips: number;
  outcome: 'win' | 'loss' | 'draw' | 'completed';
  durationSec: number;
  createdAt: string;
}

const RED_ROULETTE_NUMS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

type CardSuit = '♠' | '♥' | '♦' | '♣';
interface PlayingCard {
  rank: string;
  suit: CardSuit;
  value: number;
}

function buildShuffledDeck(): PlayingCard[] {
  const suits: CardSuit[] = ['♠', '♥', '♦', '♣'];
  const ranks: [string, number][] = [
    ['A', 11],
    ['2', 2],
    ['3', 3],
    ['4', 4],
    ['5', 5],
    ['6', 6],
    ['7', 7],
    ['8', 8],
    ['9', 9],
    ['10', 10],
    ['J', 10],
    ['Q', 10],
    ['K', 10],
  ];
  const deck: PlayingCard[] = [];
  for (const suit of suits) {
    for (const [rank, value] of ranks) {
      deck.push({ rank, suit, value });
    }
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

function scoreBlackjackHand(hand: PlayingCard[]): number {
  let total = hand.reduce((sum, c) => sum + c.value, 0);
  let aces = hand.filter((c) => c.rank === 'A').length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function playSynthTone(enabled: boolean, kind: 'click' | 'win' | 'lose' | 'spin' | 'score') {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (kind === 'win') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (kind === 'lose') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.25);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.27);
    } else if (kind === 'spin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.14);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === 'score') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.07);
    }
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 450);
  } catch {
    // Ignore blocked audio contexts cleanly
  }
}

export default function MallGamingZone({
  initialFloor = 'casino',
  floorSignal = 0,
  boardToken,
  onOpenOwnerMonitor,
}: MallGamingZoneProps) {
  const [floor, setFloor] = useState<GamingFloorTab>(initialFloor);
  const [casinoGame, setCasinoGame] = useState<'roulette' | 'blackjack' | 'baccarat_vip' | 'slots_dice'>('roulette');
  const [arcadeGame, setArcadeGame] = useState<'orbital_dodger' | 'neon_brick_breaker' | 'reflex_arena'>('orbital_dodger');
  const [strategyGame, setStrategyGame] = useState<'connect_four' | 'quantum_gomoku' | 'vault_2048'>('connect_four');

  const [playerName, setPlayerName] = useState<string>(() => {
    if (typeof window === 'undefined') return 'SMARTFORX Player';
    try {
      return window.localStorage.getItem(PLAYER_STORAGE_KEY) || 'SMARTFORX Player';
    } catch {
      return 'SMARTFORX Player';
    }
  });
  const [chips, setChips] = useState<number>(() => {
    if (typeof window === 'undefined') return 2500;
    try {
      const raw = Number(window.localStorage.getItem(CHIPS_STORAGE_KEY));
      return Number.isFinite(raw) && raw >= 0 ? Math.round(raw) : 2500;
    } catch {
      return 2500;
    }
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [outbox, setOutbox] = useState<QueuedOfflinePlay[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem(OUTBOX_STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [syncingOutbox, setSyncingOutbox] = useState(false);

  const [config, setConfig] = useState<GamingZoneConfig>(DEFAULT_CONFIG);
  const [liveRooms, setLiveRooms] = useState<GamingLiveRoom[]>([]);
  const [leaderboard, setLeaderboard] = useState<GamingLeaderboardEntry[]>([]);
  const [recentPlays, setRecentPlays] = useState<GamingPlaySessionRecord[]>([]);
  const [zoneNotice, setZoneNotice] = useState<string | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  useEffect(() => {
    setFloor(initialFloor);
  }, [initialFloor, floorSignal]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(CHIPS_STORAGE_KEY, String(chips));
      } catch {
        // Ignore storage quota/security errors
      }
    }
  }, [chips]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PLAYER_STORAGE_KEY, playerName);
      } catch {
        // Ignore storage quota/security errors
      }
    }
  }, [playerName]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(outbox));
      } catch {
        // Ignore storage quota/security errors
      }
    }
  }, [outbox]);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/mall/gaming/overview');
      const data = res.ok ? ((await res.json().catch(() => null)) as GamingOverviewResponse | null) : null;
      if (res.ok && data) {
        setConfig(data.config || DEFAULT_CONFIG);
        setLiveRooms(Array.isArray(data.liveRooms) ? data.liveRooms : []);
        setLeaderboard(Array.isArray(data.leaderboard) ? data.leaderboard : []);
        setRecentPlays(Array.isArray(data.recentPlays) ? data.recentPlays : []);
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(OVERVIEW_CACHE_KEY, JSON.stringify(data));
          } catch {
            // Ignore storage quota/security errors
          }
        }
      }
    } catch {
      if (typeof window !== 'undefined') {
        try {
          const cached = JSON.parse(window.localStorage.getItem(OVERVIEW_CACHE_KEY) || 'null') as GamingOverviewResponse | null;
          if (cached) {
            setConfig(cached.config || DEFAULT_CONFIG);
            setLiveRooms(cached.liveRooms || []);
            setLeaderboard(cached.leaderboard || []);
            setRecentPlays(cached.recentPlays || []);
          }
        } catch {
          // keep defaults
        }
      }
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const flushOfflineOutbox = useCallback(
    async (queueSnapshot?: QueuedOfflinePlay[]) => {
      const items = queueSnapshot ?? outbox;
      if (items.length === 0 || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
      setSyncingOutbox(true);
      try {
        const res = await fetch('/api/mall/gaming/sync-offline', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessions: items }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setOutbox([]);
          if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
          if (Array.isArray(data.recentPlays)) setRecentPlays(data.recentPlays);
          setZoneNotice(
            `Synced ${data.syncedCount ?? items.length} offline game session(s) cleanly to the leaderboard.`,
          );
          void loadOverview();
        }
      } catch {
        // Keep queue intact until connection returns
      } finally {
        setSyncingOutbox(false);
      }
    },
    [outbox, loadOverview],
  );

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void flushOfflineOutbox();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [flushOfflineOutbox]);

  const submitGameSession = useCallback(
    async (payload: {
      gameId: GamingZoneGameId;
      mode?: GamingPlayMode;
      score: number;
      wageredChips: number;
      wonChips: number;
      outcome: 'win' | 'loss' | 'draw' | 'completed';
      durationSec?: number;
    }) => {
      const resolvedMode: GamingPlayMode =
        !isOnline ? 'offline-sync' : payload.mode ?? (activeRoomId ? 'live' : 'online');
      const clientSessionId = `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      const cleanName = playerName.trim() || 'SMARTFORX Player';

      if (!isOnline) {
        const queued: QueuedOfflinePlay = {
          clientSessionId,
          gameId: payload.gameId,
          mode: 'offline-sync',
          playerName: cleanName,
          roomId: activeRoomId,
          score: Math.round(payload.score),
          wageredChips: Math.round(payload.wageredChips),
          wonChips: Math.round(payload.wonChips),
          outcome: payload.outcome,
          durationSec: payload.durationSec ?? 35,
          createdAt: new Date().toISOString(),
        };
        setOutbox((prev) => [queued, ...prev].slice(0, 50));
        setZoneNotice('Offline Mode: match saved locally and queued for automatic cloud sync.');
        return;
      }

      try {
        const res = await fetch('/api/mall/gaming/play', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientSessionId,
            gameId: payload.gameId,
            mode: resolvedMode,
            playerName: cleanName,
            roomId: activeRoomId,
            score: Math.round(payload.score),
            wageredChips: Math.round(payload.wageredChips),
            wonChips: Math.round(payload.wonChips),
            outcome: payload.outcome,
            durationSec: payload.durationSec ?? 35,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard);
          if (Array.isArray(data.liveRooms)) setLiveRooms(data.liveRooms);
          if (data.session) {
            setRecentPlays((prev) => [data.session as GamingPlaySessionRecord, ...prev].slice(0, 24));
          }
        }
      } catch {
        const queued: QueuedOfflinePlay = {
          clientSessionId,
          gameId: payload.gameId,
          mode: 'offline-sync',
          playerName: cleanName,
          roomId: activeRoomId,
          score: Math.round(payload.score),
          wageredChips: Math.round(payload.wageredChips),
          wonChips: Math.round(payload.wonChips),
          outcome: payload.outcome,
          durationSec: payload.durationSec ?? 35,
          createdAt: new Date().toISOString(),
        };
        setOutbox((prev) => [queued, ...prev].slice(0, 50));
      }
    },
    [isOnline, activeRoomId, playerName],
  );

  const handleRefillChips = () => {
    const target = Math.max(config.defaultStartingChips || 2500, 1500);
    setChips((prev) => (prev < target ? target : prev + 500));
    playSynthTone(soundEnabled, 'win');
    setZoneNotice(`Chip vault credited (+500 chips). Balance is ready for Casino Floor inside Gaming Zone.`);
  };

  // --------------------------------------------------------------------------
  // 1. ROULETTE STATE (Inside Casino Floor -> Inside Gaming Zone)
  // --------------------------------------------------------------------------
  const [rouletteBet, setRouletteBet] = useState(50);
  const [rouletteChoice, setRouletteChoice] = useState<'red' | 'black' | 'even' | 'odd' | 'dozen1' | 'zero'>('red');
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [rouletteAngle, setRouletteAngle] = useState(0);
  const [rouletteOutcome, setRouletteOutcome] = useState<{
    number: number;
    color: 'green' | 'red' | 'black';
    wonChips: number;
    message: string;
  } | null>(null);

  const handleSpinRoulette = () => {
    if (!config.enabled || !config.casinoEnabled || rouletteSpinning) return;
    const bet = Math.min(config.maxCasinoBetChips, Math.max(10, rouletteBet));
    if (chips < bet) {
      setZoneNotice('Not enough chips in bankroll. Click Refill Chips above to continue playing.');
      return;
    }
    setChips((prev) => prev - bet);
    setRouletteSpinning(true);
    setRouletteOutcome(null);
    playSynthTone(soundEnabled, 'spin');

    const landed = Math.floor(Math.random() * 37);
    const extraSpins = 720 + Math.floor(Math.random() * 360);
    setRouletteAngle((prev) => prev + extraSpins + landed * (360 / 37));

    window.setTimeout(() => {
      const color: 'green' | 'red' | 'black' =
        landed === 0 ? 'green' : RED_ROULETTE_NUMS.has(landed) ? 'red' : 'black';
      let multiplier = 0;
      if (rouletteChoice === 'zero' && landed === 0) multiplier = 36;
      else if (rouletteChoice === 'red' && color === 'red') multiplier = 2;
      else if (rouletteChoice === 'black' && color === 'black') multiplier = 2;
      else if (rouletteChoice === 'even' && landed > 0 && landed % 2 === 0) multiplier = 2;
      else if (rouletteChoice === 'odd' && landed > 0 && landed % 2 === 1) multiplier = 2;
      else if (rouletteChoice === 'dozen1' && landed >= 1 && landed <= 12) multiplier = 3;

      const won = bet * multiplier;
      if (won > 0) {
        setChips((prev) => prev + won);
        playSynthTone(soundEnabled, 'win');
      } else {
        playSynthTone(soundEnabled, 'lose');
      }
      const message =
        won > 0
          ? `Ball landed ${landed} (${color.toUpperCase()}) — You won +${won.toLocaleString()} chips!`
          : `Ball landed ${landed} (${color.toUpperCase()}) — Try another spin.`;
      setRouletteOutcome({ number: landed, color, wonChips: won, message });
      setRouletteSpinning(false);
      void submitGameSession({
        gameId: 'roulette',
        score: won > 0 ? won * 8 : 150,
        wageredChips: bet,
        wonChips: won,
        outcome: won > 0 ? 'win' : 'loss',
        durationSec: 18,
      });
    }, 1050);
  };

  // --------------------------------------------------------------------------
  // 2. ROYAL BLACKJACK 21 (Inside Casino Floor -> Inside Gaming Zone)
  // --------------------------------------------------------------------------
  const [bjBet, setBjBet] = useState(50);
  const [bjDeck, setBjDeck] = useState<PlayingCard[]>([]);
  const [bjPlayer, setBjPlayer] = useState<PlayingCard[]>([]);
  const [bjDealer, setBjDealer] = useState<PlayingCard[]>([]);
  const [bjPhase, setBjPhase] = useState<'betting' | 'player-turn' | 'settled'>('betting');
  const [bjMessage, setBjMessage] = useState('Place chip wager and click Deal Hand.');
  const [bjActiveWager, setBjActiveWager] = useState(0);

  const settleBlackjack = useCallback(
    (finalPlayer: PlayingCard[], initialDealer: PlayingCard[], currentDeck: PlayingCard[], wager: number) => {
      const pScore = scoreBlackjackHand(finalPlayer);
      const nextDeck = [...currentDeck];
      const dHand = [...initialDealer];

      if (pScore <= 21) {
        while (scoreBlackjackHand(dHand) < 17 && nextDeck.length > 0) {
          dHand.push(nextDeck.pop()!);
        }
      }
      const dScore = scoreBlackjackHand(dHand);
      setBjDealer(dHand);
      setBjDeck(nextDeck);
      setBjPhase('settled');

      let wonChips = 0;
      let outcome: 'win' | 'loss' | 'draw' = 'loss';
      let msg = '';

      const playerNatural21 = finalPlayer.length === 2 && pScore === 21;
      if (pScore > 21) {
        msg = `Bust at ${pScore}. Dealer wins round.`;
        playSynthTone(soundEnabled, 'lose');
      } else if (playerNatural21 && dScore !== 21) {
        wonChips = Math.round(wager * 2.5);
        outcome = 'win';
        msg = `NATURAL BLACKJACK 21! Paid +${wonChips.toLocaleString()} chips.`;
        playSynthTone(soundEnabled, 'win');
      } else if (dScore > 21 || pScore > dScore) {
        wonChips = wager * 2;
        outcome = 'win';
        msg = `You win ${pScore} vs Dealer ${dScore}! Paid +${wonChips.toLocaleString()} chips.`;
        playSynthTone(soundEnabled, 'win');
      } else if (pScore === dScore) {
        wonChips = wager;
        outcome = 'draw';
        msg = `Push (${pScore} vs ${dScore}). Wager returned.`;
        playSynthTone(soundEnabled, 'click');
      } else {
        msg = `Dealer stands ${dScore} vs your ${pScore}.`;
        playSynthTone(soundEnabled, 'lose');
      }

      if (wonChips > 0) setChips((prev) => prev + wonChips);
      setBjMessage(msg);
      void submitGameSession({
        gameId: 'blackjack',
        score: outcome === 'win' ? wonChips * 6 : pScore * 40,
        wageredChips: wager,
        wonChips,
        outcome,
        durationSec: 28,
      });
    },
    [soundEnabled, submitGameSession],
  );

  const handleBjDeal = () => {
    if (!config.enabled || !config.casinoEnabled) return;
    const bet = Math.min(config.maxCasinoBetChips, Math.max(10, bjBet));
    if (chips < bet) {
      setZoneNotice('Insufficient chips for Blackjack hand. Refill chips above.');
      return;
    }
    setChips((prev) => prev - bet);
    setBjActiveWager(bet);
    const deck = buildShuffledDeck();
    const pHand = [deck.pop()!, deck.pop()!];
    const dHand = [deck.pop()!, deck.pop()!];
    setBjPlayer(pHand);
    setBjDealer(dHand);
    setBjDeck(deck);
    playSynthTone(soundEnabled, 'click');

    if (scoreBlackjackHand(pHand) === 21) {
      settleBlackjack(pHand, dHand, deck, bet);
    } else {
      setBjPhase('player-turn');
      setBjMessage('Your turn: Hit, Stand, or Double Down.');
    }
  };

  const handleBjHit = () => {
    if (bjPhase !== 'player-turn' || bjDeck.length === 0) return;
    const nextDeck = [...bjDeck];
    const card = nextDeck.pop()!;
    const nextPlayer = [...bjPlayer, card];
    setBjPlayer(nextPlayer);
    setBjDeck(nextDeck);
    playSynthTone(soundEnabled, 'click');
    if (scoreBlackjackHand(nextPlayer) >= 21) {
      settleBlackjack(nextPlayer, bjDealer, nextDeck, bjActiveWager);
    }
  };

  const handleBjStand = () => {
    if (bjPhase !== 'player-turn') return;
    settleBlackjack(bjPlayer, bjDealer, bjDeck, bjActiveWager);
  };

  const handleBjDouble = () => {
    if (bjPhase !== 'player-turn' || bjDeck.length === 0 || chips < bjActiveWager) return;
    const newWager = bjActiveWager * 2;
    setChips((prev) => prev - bjActiveWager);
    setBjActiveWager(newWager);
    const nextDeck = [...bjDeck];
    const nextPlayer = [...bjPlayer, nextDeck.pop()!];
    setBjPlayer(nextPlayer);
    setBjDeck(nextDeck);
    settleBlackjack(nextPlayer, bjDealer, nextDeck, newWager);
  };

  // --------------------------------------------------------------------------
  // 3. PLATINUM VAULT 777 SLOTS & DICE (Inside Casino Floor -> Inside Gaming Zone)
  // --------------------------------------------------------------------------
  const SLOT_ICONS = ['777', 'GOLD', 'CROWN', 'STAR', 'GEM'];
  const [slotBet, setSlotBet] = useState(25);
  const [reels, setReels] = useState<[string, string, string]>(['777', 'CROWN', '777']);
  const [spinningSlots, setSpinningSlots] = useState(false);
  const [slotMessage, setSlotMessage] = useState('Spin the Platinum Reels or roll High-Low Vault Dice.');
  const [dicePick, setDicePick] = useState<'under7' | 'exact7' | 'over7'>('over7');
  const [dicePair, setDicePair] = useState<[number, number]>([4, 5]);

  const handleSpinSlots = () => {
    if (!config.enabled || !config.casinoEnabled || spinningSlots) return;
    const bet = Math.min(config.maxCasinoBetChips, Math.max(10, slotBet));
    if (chips < bet) {
      setZoneNotice('Insufficient chips. Click Refill Chips above.');
      return;
    }
    setChips((prev) => prev - bet);
    setSpinningSlots(true);
    playSynthTone(soundEnabled, 'spin');

    window.setTimeout(() => {
      const r1 = SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)];
      const r2 = SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)];
      const r3 = SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)];
      setReels([r1, r2, r3]);

      let mult = 0;
      if (r1 === '777' && r2 === '777' && r3 === '777') mult = 15;
      else if (r1 === r2 && r2 === r3) mult = 7;
      else if (r1 === r2 || r2 === r3 || r1 === r3) mult = 2;

      const won = bet * mult;
      if (won > 0) {
        setChips((prev) => prev + won);
        playSynthTone(soundEnabled, 'win');
      } else {
        playSynthTone(soundEnabled, 'lose');
      }
      setSlotMessage(
        won > 0
          ? `${r1} · ${r2} · ${r3} — ${mult}x Payout (+${won.toLocaleString()} chips)!`
          : `${r1} · ${r2} · ${r3} — No match. Spin again.`,
      );
      setSpinningSlots(false);
      void submitGameSession({
        gameId: 'slots_dice',
        score: won > 0 ? won * 10 : 100,
        wageredChips: bet,
        wonChips: won,
        outcome: won > 0 ? 'win' : 'loss',
        durationSec: 10,
      });
    }, 550);
  };

  const handleRollDice = () => {
    if (!config.enabled || !config.casinoEnabled) return;
    const bet = Math.min(config.maxCasinoBetChips, Math.max(10, slotBet));
    if (chips < bet) {
      setZoneNotice('Insufficient chips. Click Refill Chips above.');
      return;
    }
    setChips((prev) => prev - bet);
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const total = d1 + d2;
    setDicePair([d1, d2]);

    let mult = 0;
    if (dicePick === 'under7' && total < 7) mult = 2;
    else if (dicePick === 'over7' && total > 7) mult = 2;
    else if (dicePick === 'exact7' && total === 7) mult = 5;

    const won = bet * mult;
    if (won > 0) {
      setChips((prev) => prev + won);
      playSynthTone(soundEnabled, 'win');
    } else {
      playSynthTone(soundEnabled, 'lose');
    }
    setSlotMessage(
      won > 0
        ? `Dice rolled ${d1} + ${d2} = ${total}! Won +${won.toLocaleString()} chips.`
        : `Dice rolled ${d1} + ${d2} = ${total}. Better luck next roll!`,
    );
    void submitGameSession({
      gameId: 'slots_dice',
      score: won > 0 ? won * 8 : total * 25,
      wageredChips: bet,
      wonChips: won,
      outcome: won > 0 ? 'win' : 'loss',
      durationSec: 8,
    });
  };

  // --------------------------------------------------------------------------
  // 3B. CASINO: VIP BACCARAT ROYALE (PLAYER / BANKER / TIE)
  // --------------------------------------------------------------------------
  const [bacBet, setBacBet] = useState(100);
  const [bacPick, setBacPick] = useState<'player' | 'banker' | 'tie'>('player');
  const [bacPlayerCards, setBacPlayerCards] = useState<PlayingCard[]>([]);
  const [bacBankerCards, setBacBankerCards] = useState<PlayingCard[]>([]);
  const [bacMessage, setBacMessage] = useState(
    'Pick Player (2x), Banker (1.95x), or Tie (9x) and click Deal Punto Banco.',
  );

  const scoreBaccaratHand = (cards: PlayingCard[]): number => {
    const sum = cards.reduce((acc, card) => {
      if (card.rank === 'A') return acc + 1;
      if (card.rank === '10' || card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') return acc;
      return acc + card.value;
    }, 0);
    return sum % 10;
  };

  const handleDealBaccarat = () => {
    if (!config.enabled || !config.casinoEnabled) return;
    const bet = Math.min(config.maxCasinoBetChips, Math.max(10, bacBet));
    if (chips < bet) {
      setZoneNotice('Not enough chips in bankroll. Click Refill above to continue playing.');
      return;
    }
    setChips((prev) => prev - bet);
    const deck = buildShuffledDeck();
    const pHand = [deck.pop()!, deck.pop()!];
    const bHand = [deck.pop()!, deck.pop()!];
    let pScore = scoreBaccaratHand(pHand);
    let bScore = scoreBaccaratHand(bHand);

    if (pScore < 8 && bScore < 8) {
      let playerThirdVal: number | null = null;
      if (pScore <= 5) {
        const c3 = deck.pop()!;
        pHand.push(c3);
        playerThirdVal = scoreBaccaratHand([c3]);
        pScore = scoreBaccaratHand(pHand);
      }
      if (playerThirdVal === null) {
        if (bScore <= 5) {
          bHand.push(deck.pop()!);
        }
      } else if (
        bScore <= 2 ||
        (bScore === 3 && playerThirdVal !== 8) ||
        (bScore === 4 && playerThirdVal >= 2 && playerThirdVal <= 7) ||
        (bScore === 5 && playerThirdVal >= 4 && playerThirdVal <= 7) ||
        (bScore === 6 && (playerThirdVal === 6 || playerThirdVal === 7))
      ) {
        bHand.push(deck.pop()!);
      }
      bScore = scoreBaccaratHand(bHand);
    }

    setBacPlayerCards(pHand);
    setBacBankerCards(bHand);

    const winner: 'player' | 'banker' | 'tie' =
      pScore > bScore ? 'player' : bScore > pScore ? 'banker' : 'tie';
    let won = 0;
    if (winner === bacPick) {
      if (bacPick === 'player') won = bet * 2;
      else if (bacPick === 'banker') won = Math.floor(bet * 1.95);
      else won = bet * 9;
    }

    if (won > 0) {
      setChips((prev) => prev + won);
      playSynthTone(soundEnabled, 'win');
      setBacMessage(
        `${winner.toUpperCase()} wins (${pScore} vs ${bScore})! Your ${bacPick.toUpperCase()} bet won +${won.toLocaleString()} chips!`,
      );
    } else {
      playSynthTone(soundEnabled, 'lose');
      setBacMessage(
        `${winner.toUpperCase()} wins (${pScore} vs ${bScore}). Placed ${bet} chips on ${bacPick.toUpperCase()}.`,
      );
    }

    void submitGameSession({
      gameId: 'baccarat_vip',
      score: won > 0 ? won * 7 : 180,
      wageredChips: bet,
      wonChips: won,
      outcome: won > 0 ? 'win' : winner === 'tie' ? 'draw' : 'loss',
      durationSec: 16,
    });
  };

  // --------------------------------------------------------------------------
  // 4. ARCADE: QUANTUM ORBITAL DODGER (60fps HTML5 CANVAS)
  // --------------------------------------------------------------------------
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [arcadeState, setArcadeState] = useState<ArcadeState>('TITLE_MENU');
  const [arcadeScore, setArcadeScore] = useState(0);
  const [arcadeHighScore, setArcadeHighScore] = useState(0);
  const arcadeRuntimeRef = useRef<{
    shipX: number;
    targetX: number;
    lives: number;
    score: number;
    wave: number;
    obstacles: { x: number; y: number; r: number; speed: number; kind: 'meteor' | 'core' }[];
    startedAt: number;
  }>({
    shipX: 240,
    targetX: 240,
    lives: 3,
    score: 0,
    wave: 1,
    obstacles: [],
    startedAt: Date.now(),
  });

  const startOrbitalDodger = () => {
    arcadeRuntimeRef.current = {
      shipX: 240,
      targetX: 240,
      lives: 3,
      score: 0,
      wave: 1,
      obstacles: [],
      startedAt: Date.now(),
    };
    setArcadeScore(0);
    setArcadeState('PLAYING');
    playSynthTone(soundEnabled, 'click');
  };

  useEffect(() => {
    if (floor !== 'arcade' || arcadeGame !== 'orbital_dodger') return;
    if (arcadeState !== 'PLAYING') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let frame = 0;
    const keys = { left: false, right: false };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
      if (e.key === ' ' || e.key === 'Escape') {
        setArcadeState('PAUSED');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const loop = () => {
      const rt = arcadeRuntimeRef.current;
      frame += 1;
      const w = canvas.width;
      const h = canvas.height;

      if (keys.left) rt.targetX -= 6;
      if (keys.right) rt.targetX += 6;
      rt.targetX = Math.max(22, Math.min(w - 22, rt.targetX));
      rt.shipX += (rt.targetX - rt.shipX) * 0.28;

      if (frame % Math.max(12, 28 - rt.wave * 2) === 0) {
        const isCore = Math.random() < 0.28;
        rt.obstacles.push({
          x: 20 + Math.random() * (w - 40),
          y: -20,
          r: isCore ? 10 : 12 + Math.random() * 10,
          speed: 2.6 + rt.wave * 0.55 + Math.random() * 1.4,
          kind: isCore ? 'core' : 'meteor',
        });
      }

      rt.score += 1;
      rt.wave = 1 + Math.floor(rt.score / 550);
      if (frame % 4 === 0) setArcadeScore(rt.score);

      ctx.fillStyle = '#070912';
      ctx.fillRect(0, 0, w, h);

      // Subtle starfield grid
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.08)';
      ctx.lineWidth = 1;
      const gridOffset = (frame * 2) % 40;
      for (let gy = gridOffset; gy < h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const shipY = h - 38;
      const surviving: typeof rt.obstacles = [];
      let ended = false;

      for (const ob of rt.obstacles) {
        ob.y += ob.speed;
        const dx = ob.x - rt.shipX;
        const dy = ob.y - shipY;
        const dist = Math.hypot(dx, dy);

        if (dist < ob.r + 14) {
          if (ob.kind === 'core') {
            rt.score += 180;
            playSynthTone(soundEnabled, 'score');
            continue;
          } else {
            rt.lives -= 1;
            playSynthTone(soundEnabled, 'lose');
            if (rt.lives <= 0) {
              ended = true;
            }
            continue;
          }
        }

        if (ob.y < h + 28) {
          surviving.push(ob);
          ctx.beginPath();
          if (ob.kind === 'core') {
            ctx.fillStyle = '#10B981';
            ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#A7F3D0';
            ctx.lineWidth = 2;
            ctx.stroke();
          } else {
            ctx.fillStyle = '#F43F5E';
            ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FDA4AF';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
      }
      rt.obstacles = surviving;

      // Draw Craft
      ctx.fillStyle = '#D4AF37';
      ctx.beginPath();
      ctx.moveTo(rt.shipX, shipY - 16);
      ctx.lineTo(rt.shipX - 15, shipY + 13);
      ctx.lineTo(rt.shipX, shipY + 7);
      ctx.lineTo(rt.shipX + 15, shipY + 13);
      ctx.closePath();
      ctx.fill();

      // HUD
      ctx.fillStyle = '#FAFAFA';
      ctx.font = '600 12px monospace';
      ctx.fillText(`SCORE ${rt.score}  |  WAVE ${rt.wave}  |  SHIELDS ${Math.max(0, rt.lives)}`, 14, 22);

      if (ended) {
        const finalScore = rt.score;
        const rewardChips = Math.max(20, Math.floor(finalScore / 15));
        setArcadeScore(finalScore);
        setArcadeHighScore((prev) => Math.max(prev, finalScore));
        setChips((prev) => prev + rewardChips);
        setArcadeState('GAME_OVER');
        void submitGameSession({
          gameId: 'orbital_dodger',
          score: finalScore,
          wageredChips: 0,
          wonChips: rewardChips,
          outcome: 'completed',
          durationSec: Math.max(5, Math.round((Date.now() - rt.startedAt) / 1000)),
        });
        return;
      }

      animId = window.requestAnimationFrame(loop);
    };

    animId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [floor, arcadeGame, arcadeState, soundEnabled, submitGameSession]);

  // --------------------------------------------------------------------------
  // 5. ARCADE: OMNI SPEED REFLEX ARENA
  // --------------------------------------------------------------------------
  const [reflexRunning, setReflexRunning] = useState(false);
  const [reflexTimeLeft, setReflexTimeLeft] = useState(25);
  const [reflexScore, setReflexScore] = useState(0);
  const [reflexActiveCell, setReflexActiveCell] = useState<number>(4);
  const [reflexStreak, setReflexStreak] = useState(0);
  const reflexScoreRef = useRef(0);

  useEffect(() => {
    reflexScoreRef.current = reflexScore;
  }, [reflexScore]);

  useEffect(() => {
    if (!reflexRunning) return;
    if (reflexTimeLeft <= 0) {
      setReflexRunning(false);
      const finalPts = reflexScoreRef.current;
      const bonusChips = Math.max(15, Math.floor(finalPts / 20));
      setChips((prev) => prev + bonusChips);
      playSynthTone(soundEnabled, 'win');
      void submitGameSession({
        gameId: 'reflex_arena',
        score: finalPts,
        wageredChips: 0,
        wonChips: bonusChips,
        outcome: 'completed',
        durationSec: 25,
      });
      return;
    }
    const timer = window.setTimeout(() => setReflexTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [reflexRunning, reflexTimeLeft, soundEnabled, submitGameSession]);

  const startReflexArena = () => {
    setReflexScore(0);
    setReflexStreak(0);
    setReflexTimeLeft(25);
    setReflexActiveCell(Math.floor(Math.random() * 9));
    setReflexRunning(true);
    playSynthTone(soundEnabled, 'click');
  };

  const hitReflexCell = (idx: number) => {
    if (!reflexRunning) return;
    if (idx === reflexActiveCell) {
      const nextStreak = reflexStreak + 1;
      setReflexStreak(nextStreak);
      setReflexScore((s) => s + 100 + nextStreak * 15);
      let nextIdx = Math.floor(Math.random() * 9);
      if (nextIdx === idx) nextIdx = (idx + 3) % 9;
      setReflexActiveCell(nextIdx);
      playSynthTone(soundEnabled, 'score');
    } else {
      setReflexStreak(0);
      setReflexScore((s) => Math.max(0, s - 35));
      playSynthTone(soundEnabled, 'lose');
    }
  };

  // --------------------------------------------------------------------------
  // 5B. ARCADE: CYBER NEON BREAKER (60fps HTML5 CANVAS BRICK BREAKER)
  // --------------------------------------------------------------------------
  const breakerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [breakerState, setBreakerState] = useState<ArcadeState>('TITLE_MENU');
  const [breakerScore, setBreakerScore] = useState(0);
  const [breakerHighScore, setBreakerHighScore] = useState(0);
  const breakerRuntimeRef = useRef<{
    paddleX: number;
    targetX: number;
    ballX: number;
    ballY: number;
    vx: number;
    vy: number;
    score: number;
    bricks: { x: number; y: number; w: number; h: number; alive: boolean; color: string; pts: number }[];
  }>({
    paddleX: 240,
    targetX: 240,
    ballX: 240,
    ballY: 220,
    vx: 3.1,
    vy: -3.2,
    score: 0,
    bricks: [],
  });

  const buildBreakerBricks = () => {
    const colors = ['#D4AF37', '#34D399', '#38BDF8', '#FB7185'];
    const list: { x: number; y: number; w: number; h: number; alive: boolean; color: string; pts: number }[] = [];
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        list.push({
          x: 22 + c * 55,
          y: 38 + r * 24,
          w: 48,
          h: 15,
          alive: true,
          color: colors[r % colors.length],
          pts: (4 - r) * 50,
        });
      }
    }
    return list;
  };

  const startBreakerGame = () => {
    breakerRuntimeRef.current = {
      paddleX: 240,
      targetX: 240,
      ballX: 240,
      ballY: 230,
      vx: Math.random() > 0.5 ? 3.2 : -3.2,
      vy: -3.4,
      score: 0,
      bricks: buildBreakerBricks(),
    };
    setBreakerScore(0);
    setBreakerState('PLAYING');
    playSynthTone(soundEnabled, 'click');
  };

  useEffect(() => {
    if (floor !== 'arcade' || arcadeGame !== 'neon_brick_breaker' || breakerState !== 'PLAYING') {
      return;
    }
    let animId = 0;
    const keys = { left: false, right: false };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const loop = () => {
      const canvas = breakerCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rt = breakerRuntimeRef.current;
      const W = canvas.width;
      const H = canvas.height;
      const paddleW = 86;

      if (keys.left) rt.targetX = Math.max(paddleW / 2, rt.targetX - 7);
      if (keys.right) rt.targetX = Math.min(W - paddleW / 2, rt.targetX + 7);
      rt.paddleX += (rt.targetX - rt.paddleX) * 0.3;

      rt.ballX += rt.vx;
      rt.ballY += rt.vy;

      if (rt.ballX <= 8 || rt.ballX >= W - 8) rt.vx *= -1;
      if (rt.ballY <= 8) rt.vy *= -1;

      if (
        rt.vy > 0 &&
        rt.ballY >= H - 30 &&
        rt.ballY <= H - 16 &&
        Math.abs(rt.ballX - rt.paddleX) <= paddleW / 2 + 6
      ) {
        const hitOffset = (rt.ballX - rt.paddleX) / (paddleW / 2);
        rt.vx = Math.max(-5.2, Math.min(5.2, hitOffset * 4.4));
        rt.vy = -Math.abs(rt.vy) * 1.02;
        playSynthTone(soundEnabled, 'click');
      }

      for (const b of rt.bricks) {
        if (!b.alive) continue;
        if (
          rt.ballX >= b.x - 6 &&
          rt.ballX <= b.x + b.w + 6 &&
          rt.ballY >= b.y - 6 &&
          rt.ballY <= b.y + b.h + 6
        ) {
          b.alive = false;
          rt.vy *= -1;
          rt.score += b.pts;
          setBreakerScore(rt.score);
          playSynthTone(soundEnabled, 'score');
          break;
        }
      }

      ctx.fillStyle = '#070912';
      ctx.fillRect(0, 0, W, H);
      for (const b of rt.bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }

      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(rt.paddleX - paddleW / 2, H - 22, paddleW, 10);

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(rt.ballX, rt.ballY, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#E4E4E7';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`SCORE ${rt.score}`, 14, 20);

      const remaining = rt.bricks.filter((b) => b.alive).length;
      if (remaining === 0 || rt.ballY > H + 12) {
        const wonWave = remaining === 0;
        const finalScore = rt.score + (wonWave ? 600 : 0);
        const bonusChips = Math.max(25, Math.floor(finalScore / 14));
        setBreakerScore(finalScore);
        setBreakerHighScore((prev) => Math.max(prev, finalScore));
        setBreakerState('GAME_OVER');
        setChips((prev) => prev + bonusChips);
        playSynthTone(soundEnabled, wonWave ? 'win' : 'lose');
        void submitGameSession({
          gameId: 'neon_brick_breaker',
          score: finalScore,
          wageredChips: 0,
          wonChips: bonusChips,
          outcome: wonWave ? 'win' : 'completed',
          durationSec: 45,
        });
        return;
      }

      animId = window.requestAnimationFrame(loop);
    };

    animId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [floor, arcadeGame, breakerState, soundEnabled, submitGameSession]);

  // --------------------------------------------------------------------------
  // 6. STRATEGY: TACTICAL CONNECT-4 (VS AI BOT OR 2-PLAYER OFFLINE PASS & PLAY)
  // --------------------------------------------------------------------------
  const ROWS = 6;
  const COLS = 7;
  const createEmptyC4 = () => Array.from({ length: ROWS }, () => Array<0 | 1 | 2>(COLS).fill(0));
  const [c4Board, setC4Board] = useState<(0 | 1 | 2)[][]>(createEmptyC4);
  const [c4Turn, setC4Turn] = useState<1 | 2>(1);
  const [c4VsAi, setC4VsAi] = useState(true);
  const [c4Winner, setC4Winner] = useState<0 | 1 | 2 | 'draw'>(0);

  const checkC4Win = (grid: (0 | 1 | 2)[][], player: 1 | 2): boolean => {
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        if (c + 3 < COLS && grid[r][c] === player && grid[r][c + 1] === player && grid[r][c + 2] === player && grid[r][c + 3] === player) return true;
        if (r + 3 < ROWS && grid[r][c] === player && grid[r + 1][c] === player && grid[r + 2][c] === player && grid[r + 3][c] === player) return true;
        if (r + 3 < ROWS && c + 3 < COLS && grid[r][c] === player && grid[r + 1][c + 1] === player && grid[r + 2][c + 2] === player && grid[r + 3][c + 3] === player) return true;
        if (r - 3 >= 0 && c + 3 < COLS && grid[r][c] === player && grid[r - 1][c + 1] === player && grid[r - 2][c + 2] === player && grid[r - 3][c + 3] === player) return true;
      }
    }
    return false;
  };

  const dropC4Piece = (grid: (0 | 1 | 2)[][], col: number, player: 1 | 2): (0 | 1 | 2)[][] | null => {
    for (let r = ROWS - 1; r >= 0; r -= 1) {
      if (grid[r][col] === 0) {
        const next = grid.map((row) => [...row]);
        next[r][col] = player;
        return next;
      }
    }
    return null;
  };

  const handleC4Move = (col: number) => {
    if (c4Winner !== 0) return;
    const afterPlayer = dropC4Piece(c4Board, col, c4Turn);
    if (!afterPlayer) return;
    playSynthTone(soundEnabled, 'click');

    if (checkC4Win(afterPlayer, c4Turn)) {
      setC4Board(afterPlayer);
      setC4Winner(c4Turn);
      if (c4Turn === 1) {
        setChips((prev) => prev + 250);
        playSynthTone(soundEnabled, 'win');
      }
      void submitGameSession({
        gameId: 'connect_four',
        score: c4Turn === 1 ? 1850 : 600,
        wageredChips: 0,
        wonChips: c4Turn === 1 ? 250 : 0,
        outcome: c4Turn === 1 ? 'win' : 'loss',
        durationSec: 45,
      });
      return;
    }

    const fullBoard = afterPlayer.every((row) => row.every((cell) => cell !== 0));
    if (fullBoard) {
      setC4Board(afterPlayer);
      setC4Winner('draw');
      void submitGameSession({
        gameId: 'connect_four',
        score: 750,
        wageredChips: 0,
        wonChips: 75,
        outcome: 'draw',
        durationSec: 45,
      });
      return;
    }

    if (!c4VsAi) {
      setC4Board(afterPlayer);
      setC4Turn(c4Turn === 1 ? 2 : 1);
      return;
    }

    // AI Bot Move (Win > Block Player > Center Priority)
    setC4Board(afterPlayer);
    const validCols = Array.from({ length: COLS }, (_, c) => c).filter((c) => afterPlayer[0][c] === 0);
    let aiCol = validCols[0] ?? 0;

    for (const c of validCols) {
      const testWin = dropC4Piece(afterPlayer, c, 2);
      if (testWin && checkC4Win(testWin, 2)) {
        aiCol = c;
        break;
      }
    }
    if (aiCol === (validCols[0] ?? 0)) {
      for (const c of validCols) {
        const testBlock = dropC4Piece(afterPlayer, c, 1);
        if (testBlock && checkC4Win(testBlock, 1)) {
          aiCol = c;
          break;
        }
      }
      if (validCols.includes(3) && afterPlayer[0][3] === 0 && aiCol === validCols[0]) {
        const anyBlock = validCols.some((c) => {
          const t = dropC4Piece(afterPlayer, c, 1);
          return Boolean(t && checkC4Win(t, 1));
        });
        if (!anyBlock) aiCol = 3;
      }
    }

    window.setTimeout(() => {
      const afterAi = dropC4Piece(afterPlayer, aiCol, 2);
      if (!afterAi) return;
      setC4Board(afterAi);
      if (checkC4Win(afterAi, 2)) {
        setC4Winner(2);
        playSynthTone(soundEnabled, 'lose');
        void submitGameSession({
          gameId: 'connect_four',
          score: 500,
          wageredChips: 0,
          wonChips: 0,
          outcome: 'loss',
          durationSec: 50,
        });
      }
    }, 220);
  };

  const resetC4 = () => {
    setC4Board(createEmptyC4());
    setC4Turn(1);
    setC4Winner(0);
  };

  // --------------------------------------------------------------------------
  // 7. STRATEGY: VAULT BREAKER 2048
  // --------------------------------------------------------------------------
  const spawn2048Tile = (grid: number[][]): number[][] => {
    const empties: [number, number][] = [];
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (grid[r][c] === 0) empties.push([r, c]);
      }
    }
    if (empties.length === 0) return grid;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    const next = grid.map((row) => [...row]);
    next[r][c] = Math.random() < 0.85 ? 2 : 4;
    return next;
  };

  const init2048Board = (): number[][] => {
    let g = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    g = spawn2048Tile(g);
    g = spawn2048Tile(g);
    return g;
  };

  const [board2048, setBoard2048] = useState<number[][]>(init2048Board);
  const [score2048, setScore2048] = useState(0);
  const [over2048, setOver2048] = useState(false);

  const slideLineLeft = (line: number[]): { next: number[]; gained: number } => {
    const compact = line.filter((n) => n !== 0);
    const out: number[] = [];
    let gained = 0;
    for (let i = 0; i < compact.length; i += 1) {
      if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
        const merged = compact[i] * 2;
        out.push(merged);
        gained += merged;
        i += 1;
      } else {
        out.push(compact[i]);
      }
    }
    while (out.length < 4) out.push(0);
    return { next: out, gained };
  };

  const canMove2048 = (grid: number[][]): boolean => {
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (grid[r][c] === 0) return true;
        if (r + 1 < 4 && grid[r][c] === grid[r + 1][c]) return true;
        if (c + 1 < 4 && grid[r][c] === grid[r][c + 1]) return true;
      }
    }
    return false;
  };

  const move2048 = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (over2048) return;
      let changed = false;
      let gainedTotal = 0;
      const next = board2048.map((row) => [...row]);

      if (dir === 'left' || dir === 'right') {
        for (let r = 0; r < 4; r += 1) {
          const src = dir === 'right' ? [...next[r]].reverse() : next[r];
          const { next: slid, gained } = slideLineLeft(src);
          const finalRow = dir === 'right' ? slid.reverse() : slid;
          if (finalRow.some((v, idx) => v !== next[r][idx])) changed = true;
          next[r] = finalRow;
          gainedTotal += gained;
        }
      } else {
        for (let c = 0; c < 4; c += 1) {
          const col = [next[0][c], next[1][c], next[2][c], next[3][c]];
          const src = dir === 'down' ? [...col].reverse() : col;
          const { next: slid, gained } = slideLineLeft(src);
          const finalCol = dir === 'down' ? slid.reverse() : slid;
          for (let r = 0; r < 4; r += 1) {
            if (finalCol[r] !== next[r][c]) changed = true;
            next[r][c] = finalCol[r];
          }
          gainedTotal += gained;
        }
      }

      if (!changed) return;
      const afterSpawn = spawn2048Tile(next);
      const nextScore = score2048 + gainedTotal;
      setBoard2048(afterSpawn);
      setScore2048(nextScore);
      if (gainedTotal > 0) playSynthTone(soundEnabled, 'score');

      if (!canMove2048(afterSpawn)) {
        setOver2048(true);
        const reward = Math.max(20, Math.floor(nextScore / 12));
        setChips((prev) => prev + reward);
        void submitGameSession({
          gameId: 'vault_2048',
          score: nextScore,
          wageredChips: 0,
          wonChips: reward,
          outcome: nextScore >= 1024 ? 'win' : 'completed',
          durationSec: 90,
        });
      }
    },
    [board2048, over2048, score2048, soundEnabled, submitGameSession],
  );

  useEffect(() => {
    if (floor !== 'strategy' || strategyGame !== 'vault_2048') return;
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        if (e.key === 'ArrowLeft') move2048('left');
        if (e.key === 'ArrowRight') move2048('right');
        if (e.key === 'ArrowUp') move2048('up');
        if (e.key === 'ArrowDown') move2048('down');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [floor, strategyGame, move2048]);

  const reset2048 = () => {
    setBoard2048(init2048Board());
    setScore2048(0);
    setOver2048(false);
  };

  // --------------------------------------------------------------------------
  // 7B. STRATEGY: QUANTUM 5-IN-A-ROW GOMOKU (7x7 BOARD · AI OR 2-PLAYER OFFLINE)
  // --------------------------------------------------------------------------
  const GOMOKU_SIZE = 7;
  const createEmptyGomoku = () =>
    Array.from({ length: GOMOKU_SIZE }, () => Array<0 | 1 | 2>(GOMOKU_SIZE).fill(0));
  const [gomokuBoard, setGomokuBoard] = useState<(0 | 1 | 2)[][]>(createEmptyGomoku);
  const [gomokuTurn, setGomokuTurn] = useState<1 | 2>(1);
  const [gomokuVsAi, setGomokuVsAi] = useState(true);
  const [gomokuWinner, setGomokuWinner] = useState<0 | 1 | 2 | 'draw'>(0);

  const checkGomokuWin = (grid: (0 | 1 | 2)[][], player: 1 | 2): boolean => {
    const dirs = [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, -1],
    ];
    for (let r = 0; r < GOMOKU_SIZE; r += 1) {
      for (let c = 0; c < GOMOKU_SIZE; c += 1) {
        if (grid[r][c] !== player) continue;
        for (const [dr, dc] of dirs) {
          let count = 1;
          for (let step = 1; step < 5; step += 1) {
            const nr = r + dr * step;
            const nc = c + dc * step;
            if (
              nr >= 0 &&
              nr < GOMOKU_SIZE &&
              nc >= 0 &&
              nc < GOMOKU_SIZE &&
              grid[nr][nc] === player
            ) {
              count += 1;
            } else {
              break;
            }
          }
          if (count >= 5) return true;
        }
      }
    }
    return false;
  };

  const resetGomoku = () => {
    setGomokuBoard(createEmptyGomoku());
    setGomokuTurn(1);
    setGomokuWinner(0);
  };

  const handleGomokuMove = (row: number, col: number) => {
    if (gomokuWinner !== 0 || gomokuBoard[row][col] !== 0) return;
    const afterPlayer = gomokuBoard.map((r) => [...r]);
    afterPlayer[row][col] = gomokuTurn;
    playSynthTone(soundEnabled, 'click');

    if (checkGomokuWin(afterPlayer, gomokuTurn)) {
      setGomokuBoard(afterPlayer);
      setGomokuWinner(gomokuTurn);
      if (gomokuTurn === 1) {
        setChips((prev) => prev + 320);
        playSynthTone(soundEnabled, 'win');
      }
      void submitGameSession({
        gameId: 'quantum_gomoku',
        score: gomokuTurn === 1 ? 2400 : 750,
        wageredChips: 0,
        wonChips: gomokuTurn === 1 ? 320 : 0,
        outcome: gomokuTurn === 1 ? 'win' : 'loss',
        durationSec: 60,
      });
      return;
    }

    if (afterPlayer.every((r) => r.every((cell) => cell !== 0))) {
      setGomokuBoard(afterPlayer);
      setGomokuWinner('draw');
      setChips((prev) => prev + 80);
      return;
    }

    if (!gomokuVsAi) {
      setGomokuBoard(afterPlayer);
      setGomokuTurn(gomokuTurn === 1 ? 2 : 1);
      return;
    }

    // Tactical OMNI AI picks center-weighted or winning/blocking cell
    const emptyCells: [number, number][] = [];
    for (let r = 0; r < GOMOKU_SIZE; r += 1) {
      for (let c = 0; c < GOMOKU_SIZE; c += 1) {
        if (afterPlayer[r][c] === 0) emptyCells.push([r, c]);
      }
    }

    let chosen = emptyCells[0];
    for (const [r, c] of emptyCells) {
      const testAi = afterPlayer.map((rowArr) => [...rowArr]);
      testAi[r][c] = 2;
      if (checkGomokuWin(testAi, 2)) {
        chosen = [r, c];
        break;
      }
      const testBlock = afterPlayer.map((rowArr) => [...rowArr]);
      testBlock[r][c] = 1;
      if (checkGomokuWin(testBlock, 1)) {
        chosen = [r, c];
      }
    }
    if (chosen === emptyCells[0] && emptyCells.length > 1) {
      const scored = emptyCells.sort((a, b) => {
        const distA = Math.abs(a[0] - 3) + Math.abs(a[1] - 3);
        const distB = Math.abs(b[0] - 3) + Math.abs(b[1] - 3);
        return distA - distB;
      });
      chosen = scored[Math.min(Math.floor(Math.random() * 2), scored.length - 1)];
    }

    const afterAi = afterPlayer.map((r) => [...r]);
    afterAi[chosen[0]][chosen[1]] = 2;
    setGomokuBoard(afterAi);

    if (checkGomokuWin(afterAi, 2)) {
      setGomokuWinner(2);
      playSynthTone(soundEnabled, 'lose');
      void submitGameSession({
        gameId: 'quantum_gomoku',
        score: 700,
        wageredChips: 0,
        wonChips: 20,
        outcome: 'loss',
        durationSec: 60,
      });
    } else if (afterAi.every((r) => r.every((cell) => cell !== 0))) {
      setGomokuWinner('draw');
      setChips((prev) => prev + 80);
    }
  };

  // --------------------------------------------------------------------------
  // 8. LIVE ARENA ROOM CREATION & JOINING
  // --------------------------------------------------------------------------
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [newRoomGameId, setNewRoomGameId] = useState<GamingZoneGameId>('roulette');
  const [newRoomMinChips, setNewRoomMinChips] = useState('25');
  const [creatingRoom, setCreatingRoom] = useState(false);

  const handleCreateLiveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomTitle.trim() || creatingRoom) return;
    setCreatingRoom(true);
    try {
      const res = await fetch('/api/mall/gaming/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newRoomTitle.trim(),
          hostName: playerName.trim() || 'Mall Player Host',
          gameId: newRoomGameId,
          minChips: Number(newRoomMinChips) || 0,
          prizePoolChips: 5000,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Unable to create Live Room.');
      if (Array.isArray(data.liveRooms)) setLiveRooms(data.liveRooms);
      if (data.room?.id) setActiveRoomId(data.room.id);
      setNewRoomTitle('');
      setZoneNotice(`Live Room "${data.room?.title || 'Challenge'}" opened!`);
    } catch (err) {
      setZoneNotice(err instanceof Error ? err.message : 'Unable to create Live Room.');
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleJoinRoom = (room: GamingLiveRoom) => {
    if (room.status !== 'LIVE') return;
    setActiveRoomId(room.id);
    if (room.category === 'casino') {
      setFloor('casino');
      if (
        room.gameId === 'roulette' ||
        room.gameId === 'blackjack' ||
        room.gameId === 'baccarat_vip' ||
        room.gameId === 'slots_dice'
      ) {
        setCasinoGame(room.gameId);
      }
    } else if (room.category === 'arcade') {
      setFloor('arcade');
      if (
        room.gameId === 'orbital_dodger' ||
        room.gameId === 'neon_brick_breaker' ||
        room.gameId === 'reflex_arena'
      ) {
        setArcadeGame(room.gameId);
      }
    } else {
      setFloor('strategy');
      if (
        room.gameId === 'connect_four' ||
        room.gameId === 'quantum_gomoku' ||
        room.gameId === 'vault_2048'
      ) {
        setStrategyGame(room.gameId);
      }
    }
    setZoneNotice(`Joined Live Room: ${room.title}. All wins sync directly to the Live Leaderboard.`);
  };

  const activeRoom = useMemo(
    () => liveRooms.find((r) => r.id === activeRoomId) ?? null,
    [liveRooms, activeRoomId],
  );

  const playerHighest2048 = useMemo(
    () => Math.max(...board2048.flat()),
    [board2048],
  );

  return (
    <div className="mt-6 space-y-6">
      {/* Unified Gaming Zone + Casino Header */}
      <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#111114] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[#D4AF37]">
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>Market Hub Mall · Sovereign Gaming Zone &amp; Casino</span>
            </p>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Live Casino Floor, Arcade Action &amp; Offline-Ready Strategy Arena
            </h2>
            <p className="text-xs text-[#A1A1AA] max-w-2xl">
              Play Casino tables inside the Gaming Zone, real-time 60fps Arcade challenges, and Strategy vaults online, live in multiplayer Challenge Rooms, or completely offline with automatic sync.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-[11px] font-semibold ${
                isOnline
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
              }`}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              <span>{isOnline ? 'Online & Live Arena Ready' : 'Offline Mode Active'}</span>
            </span>

            {outbox.length > 0 && (
              <button
                type="button"
                onClick={() => void flushOfflineOutbox()}
                disabled={!isOnline || syncingOutbox}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingOutbox ? 'animate-spin' : ''}`} />
                <span>Sync Offline ({outbox.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#D4AF37]" /> : <VolumeX className="h-3.5 w-3.5 text-[#71717A]" />}
              <span>{soundEnabled ? 'SFX On' : 'Muted'}</span>
            </button>

            {boardToken && onOpenOwnerMonitor && (
              <button
                type="button"
                onClick={onOpenOwnerMonitor}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Owner Gaming Monitor</span>
              </button>
            )}
          </div>
        </div>

        {/* Player Profile & Chip Bankroll Bar */}
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
            <label htmlFor="gaming-player-alias" className="block font-mono text-[10px] uppercase text-[#71717A]">
              Player Alias
            </label>
            <input
              id="gaming-player-alias"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={32}
              className="mt-1 w-full rounded border border-white/15 bg-[#111114] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-3">
            <div>
              <p className="font-mono text-[10px] uppercase text-[#71717A]">Vault Chip Bankroll</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                {chips.toLocaleString()} Chips
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefillChips}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-2.5 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] shrink-0"
            >
              <Coins className="h-3.5 w-3.5" />
              <span>Refill</span>
            </button>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
            <p className="font-mono text-[10px] uppercase text-[#71717A]">Active Challenge Room</p>
            <p className="mt-1 truncate text-xs font-semibold text-white">
              {activeRoom ? activeRoom.title : 'Solo Online / Offline Mode'}
            </p>
            {activeRoom && (
              <button
                type="button"
                onClick={() => setActiveRoomId(null)}
                className="mt-1 text-[11px] font-medium text-sky-300 hover:underline"
              >
                Leave Live Room
              </button>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
            <p className="font-mono text-[10px] uppercase text-[#71717A]">Zone &amp; Casino Status</p>
            <p className="mt-1 text-xs font-semibold text-emerald-300 tabular-nums">
              {config.enabled ? 'Zone Active' : 'Paused'} · Casino {config.casinoEnabled ? 'Open Inside' : 'Paused'} · Prize ${config.tournamentPrizePoolUsd.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[10px] text-[#71717A]">
              {liveRooms.filter((r) => r.status === 'LIVE').length} live rooms · {outbox.length} offline queued
            </p>
          </div>
        </div>

        {/* Floor Switcher */}
        <div className="grid gap-2 sm:grid-cols-4">
          {(
            [
              { id: 'casino', label: 'Casino Floor (Inside Zone)', desc: 'Roulette, Blackjack 21, VIP Baccarat, 777 & Dice', icon: Dices },
              { id: 'arcade', label: 'Arcade & Action Arena', desc: 'Orbital Dodger, Neon Breaker & Reflex Grid', icon: Flame },
              { id: 'strategy', label: 'Strategy & Brain Vault', desc: 'Connect-4, 5-in-a-Row Gomoku & 2048', icon: Cpu },
              { id: 'live', label: 'Live Rooms & Leaderboard', desc: 'Live Challenges & Rankings', icon: Trophy },
            ] as { id: GamingFloorTab; label: string; desc: string; icon: typeof Dices }[]
          ).map((item) => {
            const Icon = item.icon;
            const active = floor === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFloor(item.id)}
                className={`flex min-h-[56px] items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-white'
                    : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/25 hover:text-white'
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-[#D4AF37]' : 'text-[#71717A]'}`} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{item.label}</p>
                  <p className="truncate text-[10px] text-[#71717A]">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {zoneNotice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-400/35 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-100">
            <span>{zoneNotice}</span>
            <button
              type="button"
              onClick={() => setZoneNotice(null)}
              className="font-mono text-[10px] uppercase text-sky-300 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* FLOOR 1: CASINO FLOOR (STRICTLY INSIDE GAMING ZONE)                   */}
      {/* ==================================================================== */}
      {floor === 'casino' && (
        <div className="space-y-5">
          {!config.casinoEnabled ? (
            <div className="rounded-2xl border border-amber-500/40 bg-[#111114] p-8 text-center space-y-2">
              <p className="font-display text-lg font-bold text-amber-200">
                Casino Floor Inside Gaming Zone is Temporarily Paused by the Owner
              </p>
              <p className="text-xs text-[#A1A1AA]">
                Arcade Action and Strategy games remain playable online &amp; offline.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'roulette', label: 'Sovereign European Roulette' },
                    { id: 'blackjack', label: 'Royal Blackjack 21' },
                    { id: 'baccarat_vip', label: 'VIP Baccarat Royale' },
                    { id: 'slots_dice', label: 'Platinum Vault 777 & Dice' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCasinoGame(tab.id)}
                    className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                      casinoGame === tab.id
                        ? 'bg-[#D4AF37] text-[#09090B]'
                        : 'border border-white/15 bg-[#111114] text-[#D4D4D8] hover:border-[#D4AF37]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {casinoGame === 'roulette' && (
                <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#111114] p-6 lg:grid-cols-12">
                  <div className="flex flex-col items-center justify-center gap-4 lg:col-span-5">
                    <div className="relative flex h-56 w-56 items-center justify-center">
                      <svg
                        viewBox="0 0 200 200"
                        className="h-full w-full transition-transform duration-1000 ease-out"
                        style={{ transform: `rotate(${rouletteAngle}deg)` }}
                        aria-label="European Roulette Wheel"
                      >
                        <circle cx="100" cy="100" r="95" fill="#09090B" stroke="#D4AF37" strokeWidth="5" />
                        <circle cx="100" cy="100" r="76" fill="#141418" stroke="#D4AF37" strokeWidth="2" />
                        {Array.from({ length: 12 }, (_, i) => {
                          const angle = i * 30;
                          const rad = (angle * Math.PI) / 180;
                          const x2 = 100 + Math.cos(rad) * 76;
                          const y2 = 100 + Math.sin(rad) * 76;
                          return (
                            <line
                              key={i}
                              x1="100"
                              y1="100"
                              x2={x2}
                              y2={y2}
                              stroke={i === 0 ? '#10B981' : i % 2 === 0 ? '#EF4444' : '#D4AF37'}
                              strokeWidth="3"
                            />
                          );
                        })}
                        <circle cx="100" cy="100" r="24" fill="#D4AF37" />
                        <circle cx="100" cy="100" r="9" fill="#09090B" />
                      </svg>
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 h-4 w-3 bg-[#D4AF37]" style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }} />
                    </div>
                    {rouletteOutcome && (
                      <div className="w-full rounded-xl border border-[#D4AF37]/40 bg-[#09090B] p-3 text-center">
                        <p className="font-mono text-xs font-bold text-[#D4AF37] tabular-nums">
                          Result: #{rouletteOutcome.number} ({rouletteOutcome.color.toUpperCase()})
                        </p>
                        <p className="mt-1 text-xs text-white">{rouletteOutcome.message}</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 lg:col-span-7">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">
                        Sovereign European Roulette (Casino Inside Gaming Zone)
                      </h3>
                      <p className="mt-1 text-xs text-[#A1A1AA]">
                        Pick your table bet, stake up to {config.maxCasinoBetChips.toLocaleString()} chips per spin, and play live or offline.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#D4D4D8]">
                        Stake Chips (Max {config.maxCasinoBetChips.toLocaleString()})
                      </label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {[25, 50, 100, 250, 500].filter((v) => v <= config.maxCasinoBetChips).map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setRouletteBet(amt)}
                            className={`min-h-[44px] rounded-lg border px-4 font-mono text-xs font-bold tabular-nums ${
                              rouletteBet === amt
                                ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                                : 'border-white/15 bg-[#09090B] text-white'
                            }`}
                          >
                            {amt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#D4D4D8]">Select Bet Option</label>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {(
                          [
                            { id: 'red', label: 'Red (2x)' },
                            { id: 'black', label: 'Black (2x)' },
                            { id: 'even', label: 'Even (2x)' },
                            { id: 'odd', label: 'Odd (2x)' },
                            { id: 'dozen1', label: '1st Dozen 1–12 (3x)' },
                            { id: 'zero', label: 'Zero 0 Green (36x)' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setRouletteChoice(opt.id)}
                            className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold ${
                              rouletteChoice === opt.id
                                ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37]'
                                : 'border-white/15 bg-[#09090B] text-[#D4D4D8]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSpinRoulette}
                      disabled={rouletteSpinning || chips < rouletteBet}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
                    >
                      <Dices className="h-4 w-4" />
                      <span>{rouletteSpinning ? 'Wheel Spinning...' : `Spin Wheel (${rouletteBet} Chips)`}</span>
                    </button>
                  </div>
                </div>
              )}

              {casinoGame === 'blackjack' && (
                <div className="space-y-5 rounded-2xl border border-white/10 bg-[#111114] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">Royal Blackjack 21</h3>
                      <p className="text-xs text-[#A1A1AA]">
                        Natural 21 pays 2.5x · Dealer hits under 17 · Double Down supported.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {[25, 50, 100, 250].filter((v) => v <= config.maxCasinoBetChips).map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={bjPhase === 'player-turn'}
                          onClick={() => setBjBet(amt)}
                          className={`min-h-[40px] rounded-lg border px-3 font-mono text-xs font-bold tabular-nums ${
                            bjBet === amt
                              ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                              : 'border-white/15 bg-[#09090B] text-white'
                          } disabled:opacity-50`}
                        >
                          {amt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono uppercase text-[#71717A]">Dealer Hand</span>
                        <span className="font-mono font-bold text-white tabular-nums">
                          {bjDealer.length === 0
                            ? '—'
                            : bjPhase === 'player-turn'
                              ? `${bjDealer[0].value} + ?`
                              : scoreBlackjackHand(bjDealer)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 min-h-[76px]">
                        {bjDealer.map((card, i) => {
                          const hidden = bjPhase === 'player-turn' && i === 1;
                          const isRed = card.suit === '♥' || card.suit === '♦';
                          return (
                            <div
                              key={`${card.rank}${card.suit}-${i}`}
                              className={`flex h-18 w-13 flex-col items-center justify-center rounded-lg border font-mono text-sm font-bold ${
                                hidden
                                  ? 'border-[#D4AF37]/50 bg-[#18181B] text-[#D4AF37]'
                                  : `border-white/20 bg-white ${isRed ? 'text-rose-600' : 'text-zinc-900'}`
                              }`}
                            >
                              {hidden ? 'SFX' : `${card.rank}${card.suit}`}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-xl border border-emerald-500/30 bg-[#09090B] p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono uppercase text-emerald-300">Your Hand</span>
                        <span className="font-mono font-bold text-emerald-300 tabular-nums">
                          {bjPlayer.length > 0 ? scoreBlackjackHand(bjPlayer) : '—'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 min-h-[76px]">
                        {bjPlayer.map((card, i) => {
                          const isRed = card.suit === '♥' || card.suit === '♦';
                          return (
                            <div
                              key={`${card.rank}${card.suit}-${i}`}
                              className={`flex h-18 w-13 flex-col items-center justify-center rounded-lg border border-white/20 bg-white font-mono text-sm font-bold ${
                                isRed ? 'text-rose-600' : 'text-zinc-900'
                              }`}
                            >
                              {card.rank}
                              {card.suit}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <p className="rounded-lg border border-white/10 bg-[#09090B] px-4 py-2.5 text-xs font-medium text-[#FAFAFA]">
                    {bjMessage}
                  </p>

                  <div className="flex flex-wrap gap-2.5">
                    {bjPhase !== 'player-turn' ? (
                      <button
                        type="button"
                        onClick={handleBjDeal}
                        disabled={chips < bjBet}
                        className="min-h-[46px] flex-1 rounded-xl bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
                      >
                        {bjPhase === 'settled' ? `Deal Next Hand (${bjBet} Chips)` : `Deal Hand (${bjBet} Chips)`}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleBjHit}
                          className="min-h-[46px] flex-1 rounded-xl bg-emerald-500 px-5 text-sm font-bold text-[#09090B] hover:bg-emerald-400"
                        >
                          Hit (+ Card)
                        </button>
                        <button
                          type="button"
                          onClick={handleBjStand}
                          className="min-h-[46px] flex-1 rounded-xl bg-[#D4AF37] px-5 text-sm font-bold text-[#09090B] hover:bg-[#E0BE4A]"
                        >
                          Stand
                        </button>
                        <button
                          type="button"
                          onClick={handleBjDouble}
                          disabled={chips < bjActiveWager}
                          className="min-h-[46px] rounded-xl border border-[#D4AF37] px-5 text-sm font-bold text-[#D4AF37] hover:bg-[#D4AF37]/15 disabled:opacity-40"
                        >
                          Double ({bjActiveWager})
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {casinoGame === 'slots_dice' && (
                <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#111114] p-6 lg:grid-cols-2">
                  {/* Platinum 777 Slots */}
                  <div className="space-y-4 rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-white">
                        Platinum Vault 777 Reels
                      </h3>
                      <span className="font-mono text-xs text-[#D4AF37]">777 Jackpot = 15x</span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 py-2">
                      {reels.map((sym, idx) => (
                        <div
                          key={idx}
                          className="flex h-24 items-center justify-center rounded-xl border border-[#D4AF37]/50 bg-[#141418] font-mono text-lg font-extrabold text-[#D4AF37] tracking-wider"
                        >
                          {spinningSlots ? '...' : sym}
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {[10, 25, 50, 100].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setSlotBet(v)}
                          className={`min-h-[40px] rounded-lg border px-3 font-mono text-xs font-bold ${
                            slotBet === v ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]' : 'border-white/15 bg-[#111114] text-white'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleSpinSlots}
                      disabled={spinningSlots || chips < slotBet}
                      className="min-h-[46px] w-full rounded-xl bg-[#D4AF37] px-5 text-sm font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
                    >
                      {spinningSlots ? 'Reels Spinning...' : `Spin Vault Reels (${slotBet} Chips)`}
                    </button>
                  </div>

                  {/* High-Low Vault Dice */}
                  <div className="space-y-4 rounded-xl border border-emerald-400/35 bg-[#09090B] p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-white">High-Low 2d6 Vault Dice</h3>
                      <span className="font-mono text-xs text-emerald-300 tabular-nums">
                        Sum: {dicePair[0] + dicePair[1]}
                      </span>
                    </div>

                    <div className="flex items-center justify-center gap-4 py-3">
                      {dicePair.map((val, i) => (
                        <div
                          key={i}
                          className="flex h-20 w-20 items-center justify-center rounded-xl border border-emerald-400/50 bg-[#111820] font-mono text-3xl font-black text-white tabular-nums"
                        >
                          {val}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'under7', label: 'Under 7 (2x)' },
                          { id: 'exact7', label: 'Exact 7 (5x)' },
                          { id: 'over7', label: 'Over 7 (2x)' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDicePick(opt.id)}
                          className={`min-h-[44px] rounded-lg border px-2 text-xs font-semibold ${
                            dicePick === opt.id
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border-white/15 bg-[#111114] text-[#D4D4D8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleRollDice}
                      disabled={chips < slotBet}
                      className="min-h-[46px] w-full rounded-xl bg-emerald-500 px-5 text-sm font-bold text-[#09090B] hover:bg-emerald-400 disabled:opacity-50"
                    >
                      Roll Dice ({slotBet} Chips)
                    </button>
                  </div>

                  <p className="lg:col-span-2 rounded-lg border border-white/10 bg-[#09090B] px-4 py-2.5 text-xs text-white">
                    {slotMessage}
                  </p>
                </div>
              )}

              {casinoGame === 'baccarat_vip' && (
                <div className="space-y-5 rounded-2xl border border-[#D4AF37]/35 bg-[#111114] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">
                        VIP Baccarat Royale (Punto Banco)
                      </h3>
                      <p className="text-xs text-[#A1A1AA]">
                        High-limit salon table inside Gaming Zone. Natural 8 or 9 stands automatically.
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#D4AF37]">
                      Player 2x · Banker 1.95x · Tie 9x
                    </span>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-sky-400/30 bg-[#09090B] p-4 space-y-2">
                      <p className="font-mono text-xs uppercase text-sky-300">
                        Player Hand ({bacPlayerCards.length ? scoreBaccaratHand(bacPlayerCards) : '-'})
                      </p>
                      <div className="flex flex-wrap gap-2 min-h-[76px] items-center">
                        {bacPlayerCards.map((c, idx) => (
                          <div
                            key={idx}
                            className={`flex h-16 w-12 flex-col items-center justify-center rounded-lg border bg-[#FAFAFA] font-mono text-sm font-black ${
                              c.suit === '♥' || c.suit === '♦'
                                ? 'border-red-300 text-red-600'
                                : 'border-zinc-300 text-zinc-900'
                            }`}
                          >
                            <span>{c.rank}</span>
                            <span>{c.suit}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#D4AF37]/35 bg-[#09090B] p-4 space-y-2">
                      <p className="font-mono text-xs uppercase text-[#D4AF37]">
                        Banker Hand ({bacBankerCards.length ? scoreBaccaratHand(bacBankerCards) : '-'})
                      </p>
                      <div className="flex flex-wrap gap-2 min-h-[76px] items-center">
                        {bacBankerCards.map((c, idx) => (
                          <div
                            key={idx}
                            className={`flex h-16 w-12 flex-col items-center justify-center rounded-lg border bg-[#FAFAFA] font-mono text-sm font-black ${
                              c.suit === '♥' || c.suit === '♦'
                                ? 'border-red-300 text-red-600'
                                : 'border-zinc-300 text-zinc-900'
                            }`}
                          >
                            <span>{c.rank}</span>
                            <span>{c.suit}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'player', label: 'Player (2x)' },
                        { id: 'banker', label: 'Banker (1.95x)' },
                        { id: 'tie', label: 'Tie (9x)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBacPick(opt.id)}
                        className={`min-h-[44px] rounded-xl border text-xs font-bold ${
                          bacPick === opt.id
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                            : 'border-white/15 bg-[#09090B] text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {[25, 50, 100, 250, 500].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setBacBet(Math.min(config.maxCasinoBetChips, v))}
                          className={`min-h-[40px] rounded-lg border px-3 font-mono text-xs font-bold ${
                            bacBet === v ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37]' : 'border-white/15 bg-[#09090B] text-[#A1A1AA]'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleDealBaccarat}
                      disabled={chips < bacBet}
                      className="min-h-[46px] rounded-xl bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
                    >
                      Deal Punto Banco ({bacBet} Chips)
                    </button>
                  </div>

                  <p className="rounded-lg border border-white/10 bg-[#09090B] px-4 py-2.5 text-xs text-white">
                    {bacMessage}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* FLOOR 2: ARCADE & ACTION ARENA                                       */}
      {/* ==================================================================== */}
      {floor === 'arcade' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setArcadeGame('orbital_dodger')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold ${
                arcadeGame === 'orbital_dodger'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 bg-[#111114] text-[#D4D4D8]'
              }`}
            >
              Quantum Orbital Dodger (60fps)
            </button>
            <button
              type="button"
              onClick={() => setArcadeGame('neon_brick_breaker')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold ${
                arcadeGame === 'neon_brick_breaker'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 bg-[#111114] text-[#D4D4D8]'
              }`}
            >
              Cyber Neon Breaker (60fps)
            </button>
            <button
              type="button"
              onClick={() => setArcadeGame('reflex_arena')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold ${
                arcadeGame === 'reflex_arena'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 bg-[#111114] text-[#D4D4D8]'
              }`}
            >
              Omni Speed Reflex Arena
            </button>
          </div>

          {arcadeGame === 'orbital_dodger' && (
            <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#111114] p-6 lg:grid-cols-12">
              <div className="relative flex flex-col items-center justify-center rounded-xl border border-white/15 bg-[#070912] p-3 lg:col-span-7">
                <canvas
                  ref={canvasRef}
                  width={480}
                  height={320}
                  onMouseMove={(e) => {
                    if (arcadeState !== 'PLAYING' || !canvasRef.current) return;
                    const rect = canvasRef.current.getBoundingClientRect();
                    const relX = ((e.clientX - rect.left) / rect.width) * 480;
                    arcadeRuntimeRef.current.targetX = relX;
                  }}
                  onTouchMove={(e) => {
                    if (arcadeState !== 'PLAYING' || !canvasRef.current || !e.touches[0]) return;
                    const rect = canvasRef.current.getBoundingClientRect();
                    const relX = ((e.touches[0].clientX - rect.left) / rect.width) * 480;
                    arcadeRuntimeRef.current.targetX = relX;
                  }}
                  className="w-full max-w-[480px] rounded-lg border border-white/10 touch-none"
                />

                {arcadeState === 'TITLE_MENU' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#070912]/90 p-6 text-center">
                    <Zap className="h-8 w-8 text-[#D4AF37]" />
                    <h3 className="font-display text-xl font-bold text-white">Quantum Orbital Dodger</h3>
                    <p className="max-w-xs text-xs text-[#CBD5E1]">
                      Steer with Mouse, Touch, or A/D/Arrow keys. Collect Green Cores (+180 pts) and dodge Red Meteors.
                    </p>
                    <button
                      type="button"
                      onClick={startOrbitalDodger}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B]"
                    >
                      <Play className="h-4 w-4" />
                      <span>Launch Craft</span>
                    </button>
                  </div>
                )}

                {arcadeState === 'PAUSED' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#070912]/90 p-6 text-center">
                    <h3 className="font-display text-xl font-bold text-white">Mission Paused</h3>
                    <button
                      type="button"
                      onClick={() => setArcadeState('PLAYING')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B]"
                    >
                      <Play className="h-4 w-4" />
                      <span>Resume Flight</span>
                    </button>
                  </div>
                )}

                {arcadeState === 'GAME_OVER' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#070912]/92 p-6 text-center">
                    <p className="font-mono text-xs uppercase text-[#D4AF37]">Run Complete</p>
                    <h3 className="font-display text-2xl font-bold text-white tabular-nums">
                      Score: {arcadeScore.toLocaleString()}
                    </h3>
                    <p className="text-xs text-emerald-300 tabular-nums">
                      Bonus Credited: +{Math.max(20, Math.floor(arcadeScore / 15))} Chips
                    </p>
                    <button
                      type="button"
                      onClick={startOrbitalDodger}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Play Again Immediately</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
                <div className="space-y-2">
                  <h3 className="font-display text-lg font-bold text-white">
                    Live Telemetry &amp; Touch Steer
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Works seamlessly both Online and completely Offline in your browser.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
                      <p className="text-[11px] text-[#71717A]">Current Score</p>
                      <p className="mt-1 font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                        {arcadeScore.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
                      <p className="text-[11px] text-[#71717A]">Personal Best</p>
                      <p className="mt-1 font-mono text-xl font-bold text-emerald-300 tabular-nums">
                        {Math.max(arcadeHighScore, arcadeScore).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      arcadeRuntimeRef.current.targetX = Math.max(24, arcadeRuntimeRef.current.targetX - 48);
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#09090B] text-xs font-bold text-white hover:border-[#D4AF37]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Steer Left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      arcadeRuntimeRef.current.targetX = Math.min(456, arcadeRuntimeRef.current.targetX + 48);
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#09090B] text-xs font-bold text-white hover:border-[#D4AF37]"
                  >
                    <span>Steer Right</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {arcadeState === 'PLAYING' ? (
                  <button
                    type="button"
                    onClick={() => setArcadeState('PAUSED')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-[#09090B] text-xs font-semibold text-white"
                  >
                    <Pause className="h-4 w-4" />
                    <span>Pause Run</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startOrbitalDodger}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-xs font-bold text-[#09090B]"
                  >
                    <Play className="h-4 w-4" />
                    <span>Start New Run</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {arcadeGame === 'reflex_arena' && (
            <div className="space-y-5 rounded-2xl border border-white/10 bg-[#111114] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">Omni Speed Reflex Arena</h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Hit illuminated gold nodes within 25 seconds to build streak multipliers!
                  </p>
                </div>
                <div className="flex items-center gap-4 font-mono text-sm tabular-nums">
                  <span className="text-white">Score: <strong className="text-[#D4AF37]">{reflexScore}</strong></span>
                  <span className="text-white">Streak: <strong className="text-emerald-300">{reflexStreak}x</strong></span>
                  <span className="text-white">Time: <strong className="text-sky-300">{reflexTimeLeft}s</strong></span>
                </div>
              </div>

              <div className="mx-auto grid max-w-md grid-cols-3 gap-3">
                {Array.from({ length: 9 }, (_, i) => {
                  const isTarget = reflexRunning && i === reflexActiveCell;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => hitReflexCell(i)}
                      className={`h-24 rounded-xl border text-xs font-bold transition-transform active:scale-95 ${
                        isTarget
                          ? 'border-[#D4AF37] bg-[#D4AF37] text-[#09090B]'
                          : 'border-white/15 bg-[#09090B] text-[#71717A] hover:border-white/30'
                      }`}
                    >
                      {isTarget ? 'STRIKE' : `NODE ${i + 1}`}
                    </button>
                  );
                })}
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={startReflexArena}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B] hover:bg-[#E0BE4A]"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{reflexRunning ? 'Restart 25s Sprint' : 'Start 25s Reflex Sprint'}</span>
                </button>
              </div>
            </div>
          )}

          {arcadeGame === 'neon_brick_breaker' && (
            <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#111114] p-6 lg:grid-cols-12">
              <div className="relative flex flex-col items-center justify-center rounded-xl border border-white/15 bg-[#070912] p-3 lg:col-span-7">
                <canvas
                  ref={breakerCanvasRef}
                  width={480}
                  height={320}
                  onMouseMove={(e) => {
                    if (breakerState !== 'PLAYING' || !breakerCanvasRef.current) return;
                    const rect = breakerCanvasRef.current.getBoundingClientRect();
                    breakerRuntimeRef.current.targetX = ((e.clientX - rect.left) / rect.width) * 480;
                  }}
                  onTouchMove={(e) => {
                    if (breakerState !== 'PLAYING' || !breakerCanvasRef.current || !e.touches[0]) return;
                    const rect = breakerCanvasRef.current.getBoundingClientRect();
                    breakerRuntimeRef.current.targetX = ((e.touches[0].clientX - rect.left) / rect.width) * 480;
                  }}
                  className="w-full max-w-[480px] rounded-lg border border-white/10 touch-none"
                />

                {breakerState === 'TITLE_MENU' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#070912]/90 p-6 text-center">
                    <Flame className="h-8 w-8 text-[#D4AF37]" />
                    <h3 className="font-display text-xl font-bold text-white">Cyber Neon Breaker</h3>
                    <p className="max-w-xs text-xs text-[#CBD5E1]">
                      Deflect the plasma orb with Mouse, Touch, or A/D keys to smash all 32 cyber bricks and win bonus chips.
                    </p>
                    <button
                      type="button"
                      onClick={startBreakerGame}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B]"
                    >
                      <Play className="h-4 w-4" />
                      <span>Start Breaker</span>
                    </button>
                  </div>
                )}

                {breakerState === 'GAME_OVER' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#070912]/92 p-6 text-center">
                    <p className="font-mono text-xs uppercase text-[#D4AF37]">Stage Complete</p>
                    <h3 className="font-display text-2xl font-bold text-white tabular-nums">
                      Score: {breakerScore.toLocaleString()}
                    </h3>
                    <p className="text-xs text-emerald-300 tabular-nums">
                      Bonus Credited: +{Math.max(25, Math.floor(breakerScore / 14))} Chips
                    </p>
                    <button
                      type="button"
                      onClick={startBreakerGame}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-6 text-sm font-bold text-[#09090B]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Play Again Immediately</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
                <div className="space-y-2">
                  <h3 className="font-display text-lg font-bold text-white">Cyber Neon Breaker</h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Works seamlessly both Online and completely Offline in your browser.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
                      <p className="text-[11px] text-[#71717A]">Current Score</p>
                      <p className="mt-1 font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                        {breakerScore.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
                      <p className="text-[11px] text-[#71717A]">Personal Best</p>
                      <p className="mt-1 font-mono text-xl font-bold text-emerald-300 tabular-nums">
                        {Math.max(breakerHighScore, breakerScore).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      breakerRuntimeRef.current.targetX = Math.max(43, breakerRuntimeRef.current.targetX - 54);
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#09090B] text-xs font-bold text-white hover:border-[#D4AF37]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Paddle Left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      breakerRuntimeRef.current.targetX = Math.min(437, breakerRuntimeRef.current.targetX + 54);
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#09090B] text-xs font-bold text-white hover:border-[#D4AF37]"
                  >
                    <span>Paddle Right</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={startBreakerGame}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-xs font-bold text-[#09090B]"
                >
                  <Play className="h-4 w-4" />
                  <span>Launch / Restart Brick Breaker</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* FLOOR 3: STRATEGY & BRAIN VAULT                                      */}
      {/* ==================================================================== */}
      {floor === 'strategy' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStrategyGame('connect_four')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold ${
                strategyGame === 'connect_four'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 bg-[#111114] text-[#D4D4D8]'
              }`}
            >
              Tactical Connect-4 (AI / 2-Player Offline)
            </button>
            <button
              type="button"
              onClick={() => setStrategyGame('quantum_gomoku')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold ${
                strategyGame === 'quantum_gomoku'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 bg-[#111114] text-[#D4D4D8]'
              }`}
            >
              Quantum 5-in-a-Row (Gomoku 7x7)
            </button>
            <button
              type="button"
              onClick={() => setStrategyGame('vault_2048')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold ${
                strategyGame === 'vault_2048'
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'border border-white/15 bg-[#111114] text-[#D4D4D8]'
              }`}
            >
              Vault Breaker 2048
            </button>
          </div>

          {strategyGame === 'connect_four' && (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#111114] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">Tactical Connect-4</h3>
                  <p className="text-xs text-[#A1A1AA]">
                    {c4Winner === 1
                      ? 'Player 1 (Gold) Connected 4! +250 Bonus Chips'
                      : c4Winner === 2
                        ? c4VsAi
                          ? 'OMNI AI Bot Connected 4!'
                          : 'Player 2 (Emerald) Connected 4!'
                        : c4Winner === 'draw'
                          ? 'Stalemate Draw! +75 Chips'
                          : c4VsAi
                            ? 'Your Turn (Gold) vs Tactical AI Bot'
                            : `Player ${c4Turn}'s Turn (${c4Turn === 1 ? 'Gold' : 'Emerald'})`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setC4VsAi((prev) => !prev);
                      resetC4();
                    }}
                    className="min-h-[40px] rounded-lg border border-sky-400/40 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200"
                  >
                    Mode: {c4VsAi ? 'vs OMNI AI Bot' : '2-Player Pass & Play (Offline)'}
                  </button>
                  <button
                    type="button"
                    onClick={resetC4}
                    className="min-h-[40px] rounded-lg bg-[#D4AF37] px-3.5 text-xs font-bold text-[#09090B]"
                  >
                    New Match
                  </button>
                </div>
              </div>

              <div className="mx-auto max-w-md space-y-2">
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: COLS }, (_, c) => (
                    <button
                      key={c}
                      type="button"
                      disabled={c4Winner !== 0 || c4Board[0][c] !== 0}
                      onClick={() => handleC4Move(c)}
                      className="min-h-[40px] rounded-lg border border-[#D4AF37]/40 bg-[#09090B] font-mono text-xs font-bold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B] disabled:opacity-35"
                    >
                      Drop
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5 rounded-xl border border-white/15 bg-[#09090B] p-2.5">
                  {c4Board.map((row, rIdx) =>
                    row.map((cell, cIdx) => (
                      <button
                        key={`${rIdx}-${cIdx}`}
                        type="button"
                        onClick={() => handleC4Move(cIdx)}
                        aria-label={`Column ${cIdx + 1} Row ${rIdx + 1}`}
                        className={`aspect-square rounded-full border transition-colors ${
                          cell === 1
                            ? 'border-[#D4AF37] bg-[#D4AF37]'
                            : cell === 2
                              ? 'border-emerald-400 bg-emerald-400'
                              : 'border-white/10 bg-[#141418]'
                        }`}
                      />
                    )),
                  )}
                </div>
              </div>
            </div>
          )}

          {strategyGame === 'vault_2048' && (
            <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#111114] p-6 lg:grid-cols-12">
              <div className="mx-auto w-full max-w-xs space-y-3 lg:col-span-6">
                <div className="grid grid-cols-4 gap-2 rounded-xl border border-white/15 bg-[#09090B] p-2.5">
                  {board2048.flat().map((val, idx) => (
                    <div
                      key={idx}
                      className={`flex aspect-square items-center justify-center rounded-lg font-mono text-base font-extrabold tabular-nums ${
                        val === 0
                          ? 'bg-[#141418] text-transparent'
                          : val >= 128
                            ? 'bg-[#D4AF37] text-[#09090B]'
                            : val >= 16
                              ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                              : 'bg-sky-500/20 text-sky-200 border border-sky-400/35'
                      }`}
                    >
                      {val || '0'}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
                <div className="space-y-2">
                  <h3 className="font-display text-lg font-bold text-white">Vault Breaker 2048</h3>
                  <p className="text-xs text-[#A1A1AA]">
                    Use Keyboard Arrow Keys or the touch D-Pad below. Merge matching vault ciphers to unlock chip rewards.
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
                      <p className="text-[11px] text-[#71717A]">Puzzle Score</p>
                      <p className="mt-1 font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                        {score2048.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
                      <p className="text-[11px] text-[#71717A]">Highest Vault Tile</p>
                      <p className="mt-1 font-mono text-xl font-bold text-emerald-300 tabular-nums">
                        {playerHighest2048}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Touch D-Pad */}
                <div className="mx-auto grid w-44 grid-cols-3 gap-2">
                  <div />
                  <button
                    type="button"
                    aria-label="Move Up"
                    onClick={() => move2048('up')}
                    className="flex h-12 items-center justify-center rounded-lg border border-white/15 bg-[#09090B] text-white hover:border-[#D4AF37]"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <div />
                  <button
                    type="button"
                    aria-label="Move Left"
                    onClick={() => move2048('left')}
                    className="flex h-12 items-center justify-center rounded-lg border border-white/15 bg-[#09090B] text-white hover:border-[#D4AF37]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move Down"
                    onClick={() => move2048('down')}
                    className="flex h-12 items-center justify-center rounded-lg border border-white/15 bg-[#09090B] text-white hover:border-[#D4AF37]"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move Right"
                    onClick={() => move2048('right')}
                    className="flex h-12 items-center justify-center rounded-lg border border-white/15 bg-[#09090B] text-white hover:border-[#D4AF37]"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={reset2048}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-bold text-[#09090B]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{over2048 ? 'Game Over — Reset Vault' : 'Reset 2048 Grid'}</span>
                </button>
              </div>
            </div>
          )}

          {strategyGame === 'quantum_gomoku' && (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#111114] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Quantum 5-in-a-Row (Gomoku 7x7)
                  </h3>
                  <p className="text-xs text-[#A1A1AA]">
                    {gomokuWinner === 1
                      ? 'Player 1 (Gold) Aligned 5 Stones! +320 Bonus Chips'
                      : gomokuWinner === 2
                        ? gomokuVsAi
                          ? 'OMNI AI Bot Aligned 5 Stones!'
                          : 'Player 2 (Emerald) Aligned 5 Stones!'
                        : gomokuWinner === 'draw'
                          ? 'Board Drawn! +80 Chips'
                          : gomokuVsAi
                            ? 'Place 5 Gold Stones in a Row (Row, Col, or Diagonal) vs OMNI AI'
                            : `Player ${gomokuTurn}'s Turn (${gomokuTurn === 1 ? 'Gold' : 'Emerald'})`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGomokuVsAi((prev) => !prev);
                      resetGomoku();
                    }}
                    className="min-h-[40px] rounded-lg border border-sky-400/40 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200"
                  >
                    Mode: {gomokuVsAi ? 'vs OMNI AI Bot' : '2-Player Pass & Play (Offline)'}
                  </button>
                  <button
                    type="button"
                    onClick={resetGomoku}
                    className="min-h-[40px] rounded-lg bg-[#D4AF37] px-3.5 text-xs font-bold text-[#09090B]"
                  >
                    Reset 7x7 Board
                  </button>
                </div>
              </div>

              <div className="mx-auto grid max-w-sm grid-cols-7 gap-1.5 rounded-xl border border-white/15 bg-[#09090B] p-3">
                {gomokuBoard.map((row, rIdx) =>
                  row.map((cell, cIdx) => (
                    <button
                      key={`gm-${rIdx}-${cIdx}`}
                      type="button"
                      disabled={gomokuWinner !== 0 || cell !== 0}
                      onClick={() => handleGomokuMove(rIdx, cIdx)}
                      aria-label={`Gomoku Row ${rIdx + 1} Col ${cIdx + 1}`}
                      className={`aspect-square rounded-lg border transition-colors ${
                        cell === 1
                          ? 'border-[#D4AF37] bg-[#D4AF37]'
                          : cell === 2
                            ? 'border-emerald-400 bg-emerald-400'
                            : 'border-white/10 bg-[#141418] hover:border-[#D4AF37]/50'
                      }`}
                    />
                  )),
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* FLOOR 4: LIVE ARENA ROOMS & GLOBAL LEADERBOARD                      */}
      {/* ==================================================================== */}
      {floor === 'live' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#D4AF37]" />
                  <span>Live Casino &amp; Gaming Arena Rooms ({liveRooms.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => void loadOverview()}
                  disabled={loadingOverview}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#D4AF37] hover:border-[#D4AF37]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="space-y-3">
                {liveRooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#09090B] p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-white">{room.title}</span>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            room.status === 'LIVE'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : room.status === 'PAUSED'
                                ? 'bg-amber-500/20 text-amber-200'
                                : 'bg-red-500/20 text-red-200'
                          }`}
                        >
                          {room.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#A1A1AA] tabular-nums">
                        {room.hostName} · {room.playersCount} active · Prize Pool {room.prizePoolChips.toLocaleString()} chips · Top: {room.topPlayerName} ({room.topScore.toLocaleString()} pts)
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={room.status !== 'LIVE'}
                      onClick={() => handleJoinRoom(room)}
                      className="min-h-[40px] rounded-lg bg-[#D4AF37] px-4 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-40"
                    >
                      {room.status === 'LIVE' ? 'Join & Play Live' : room.status}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleCreateLiveRoom}
              className="rounded-2xl border border-[#D4AF37]/35 bg-[#111114] p-5 space-y-3"
            >
              <h4 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#D4AF37]" />
                <span>Open New Live Challenge Room</span>
              </h4>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={newRoomTitle}
                  onChange={(e) => setNewRoomTitle(e.target.value)}
                  placeholder="Room name (e.g. Nairobi Royale Table)"
                  className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
                <select
                  value={newRoomGameId}
                  onChange={(e) => setNewRoomGameId(e.target.value as GamingZoneGameId)}
                  className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="roulette">Casino: European Roulette</option>
                  <option value="blackjack">Casino: Blackjack 21</option>
                  <option value="baccarat_vip">Casino: VIP Baccarat Royale</option>
                  <option value="slots_dice">Casino: 777 &amp; Dice</option>
                  <option value="orbital_dodger">Arcade: Orbital Dodger</option>
                  <option value="neon_brick_breaker">Arcade: Cyber Neon Breaker</option>
                  <option value="reflex_arena">Arcade: Reflex Arena</option>
                  <option value="connect_four">Strategy: Connect-4</option>
                  <option value="quantum_gomoku">Strategy: 5-in-a-Row Gomoku</option>
                  <option value="vault_2048">Strategy: Vault 2048</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={newRoomMinChips}
                  onChange={(e) => setNewRoomMinChips(e.target.value)}
                  placeholder="Min chips"
                  className="rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={creatingRoom || !isOnline || !config.liveArenaEnabled}
                className="min-h-[42px] rounded-xl bg-[#D4AF37] px-5 text-xs font-bold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-50"
              >
                {creatingRoom ? 'Opening Room...' : 'Launch Live Room'}
              </button>
            </form>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#D4AF37]" />
                <span>Gaming Zone Leaderboard</span>
              </h3>
              <div className="space-y-2">
                {leaderboard.map((row) => (
                  <div
                    key={`${row.rank}-${row.playerName}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">
                        <span className="font-mono text-[#D4AF37] mr-2">#{row.rank}</span>
                        {row.playerName}
                      </p>
                      <p className="truncate text-[10px] text-[#71717A]">
                        {row.favoriteGame} · {row.totalWins} wins / {row.gamesPlayed} plays
                      </p>
                    </div>
                    <span className="font-mono font-bold text-emerald-300 tabular-nums shrink-0">
                      {row.totalScore.toLocaleString()} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111114] p-5 space-y-3">
              <h4 className="font-display text-sm font-bold text-white">Recent Live &amp; Synced Sessions</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {recentPlays.slice(0, 10).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">
                        {p.playerName} · {p.gameTitle}
                      </p>
                      <p className="text-[#71717A] uppercase font-mono text-[10px]">
                        {p.mode} · {p.category} · {p.outcome}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#D4AF37] tabular-nums shrink-0">
                      {p.score.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
