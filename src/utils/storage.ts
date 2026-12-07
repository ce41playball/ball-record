import { GameRecord, PlayerLineupSlot, RosterPlayer } from '../types/baseball';

const STORAGE_KEY = 'diamondlog_baseball_tracker_v1';

export interface StoredAppState {
  activeGameId: string;
  games: GameRecord[];
  roster: RosterPlayer[];
}

export const MAX_LINEUP_SLOTS = 15;

const LEGACY_STARTER_DEFAULT_NAMES: Record<number, string> = {
  1: '第一棒選手',
  2: '第二棒選手',
  3: '第三棒選手',
  4: '第四棒選手',
  5: '第五棒選手',
  6: '第六棒選手',
  7: '第七棒選手',
  8: '第八棒選手',
  9: '第九棒選手',
};

const LEGACY_EXTRA_DEFAULT_NAMES: Record<number, string> = {
  10: '第十棒選手',
  11: '第十一棒選手',
  12: '第十二棒選手',
  13: '第十三棒選手',
  14: '第十四棒選手',
  15: '第十五棒選手',
};

const DEFAULT_STARTER_PLACEHOLDERS = new Set([
  '第一棒',
  '第二棒',
  '第三棒',
  '第四棒',
  '第五棒',
  '第六棒',
  '第七棒',
  '第八棒',
  '第九棒',
  ...Object.values(LEGACY_STARTER_DEFAULT_NAMES),
  ...Object.values(LEGACY_EXTRA_DEFAULT_NAMES),
]);

export function isPlaceholderPlayerName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed === '' || DEFAULT_STARTER_PLACEHOLDERS.has(trimmed);
}

export function extractUnregisteredPlayersFromGames(
  games: GameRecord[],
  existingRoster: RosterPlayer[] = []
): Omit<RosterPlayer, 'id' | 'createdAt'>[] {
  const existingNames = new Set(
    existingRoster.map((p) => p.name.trim().toLowerCase())
  );
  const discovered: Omit<RosterPlayer, 'id' | 'createdAt'>[] = [];
  const seen = new Set<string>();

  for (const game of games) {
    for (const member of game.lineup) {
      const trimmedName = member.name.trim();
      if (isPlaceholderPlayerName(trimmedName)) continue;
      const key = trimmedName.toLowerCase();
      if (existingNames.has(key) || seen.has(key)) continue;
      seen.add(key);
      discovered.push({
        name: trimmedName,
        number: member.number.trim(),
        defaultPosition: member.position?.trim() || '',
      });
    }
  }

  return discovered;
}

export function createDefaultLineup(): PlayerLineupSlot[] {
  const defaultNumbers = [
    '01', '06', '24', '55', '18',
    '09', '12', '27', '04', '',
    '', '', '', '', '',
  ];
  const defaultNames = [
    '第一棒',
    '第二棒',
    '第三棒',
    '第四棒',
    '第五棒',
    '第六棒',
    '第七棒',
    '第八棒',
    '第九棒',
    '',
    '',
    '',
    '',
    '',
    '',
  ];

  return Array.from({ length: MAX_LINEUP_SLOTS }, (_, i) => ({
    slot: i + 1,
    number: defaultNumbers[i],
    name: defaultNames[i],
    position: '',
  }));
}

function normalizeLineup(
  existing?: PlayerLineupSlot[],
  plateAppearances: GameRecord['plateAppearances'] = []
): PlayerLineupSlot[] {
  const defaults = createDefaultLineup();
  if (!Array.isArray(existing) || existing.length === 0) {
    return defaults;
  }
  const bySlot = new Map(existing.map((m) => [m.slot, m]));
  return defaults.map((def) => {
    const saved = bySlot.get(def.slot);
    if (!saved) return def;
    const hasPa = plateAppearances.some((pa) => pa.batterSlot === def.slot);
    if (
      def.slot >= 10 &&
      !hasPa &&
      saved.name === LEGACY_EXTRA_DEFAULT_NAMES[def.slot]
    ) {
      return { ...saved, name: '', number: '', position: saved.position ?? '' };
    }
    if (
      def.slot <= 9 &&
      saved.name === LEGACY_STARTER_DEFAULT_NAMES[def.slot]
    ) {
      return { ...saved, name: def.name, position: saved.position ?? '' };
    }
    return { ...saved, position: saved.position ?? '' };
  });
}

function normalizeRoster(rawRoster?: unknown): RosterPlayer[] {
  if (!Array.isArray(rawRoster)) return [];
  const seen = new Set<string>();
  const normalized: RosterPlayer[] = [];
  rawRoster.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const candidate = item as Partial<RosterPlayer>;
    const name = typeof candidate.name === 'string' ? candidate.name.trim() : '';
    if (!name) return;
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    normalized.push({
      id:
        typeof candidate.id === 'string' && candidate.id.trim()
          ? candidate.id
          : `player_${Date.now()}_${index}`,
      name,
      number: typeof candidate.number === 'string' ? candidate.number.trim() : '',
      defaultPosition:
        typeof candidate.defaultPosition === 'string'
          ? candidate.defaultPosition.trim()
          : '',
      createdAt:
        typeof candidate.createdAt === 'number' ? candidate.createdAt : Date.now(),
    });
  });
  return normalized;
}

export function createNewGame(overrides?: Partial<GameRecord>): GameRecord {
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const id = `game_${now}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    title: overrides?.title || '例行賽紀錄',
    date: overrides?.date || today,
    teamName: overrides?.teamName || '我方球隊',
    opponentName: overrides?.opponentName || '對手球隊',
    teamAttackOrder: overrides?.teamAttackOrder || 'first',
    maxInnings: 9,
    currentInning: 1,
    inningHalf: 'top',
    currentBatterSlot: 1,
    autoAdvanceBatter: true,
    outs: 0,
    bases: { first: false, second: false, third: false },
    opponentScore: 0,
    lineup: createDefaultLineup(),
    plateAppearances: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function loadStoredState(): StoredAppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredAppState>;
      if (parsed && Array.isArray(parsed.games) && parsed.games.length > 0) {
        const normalizedGames = parsed.games.map((g) => ({
          ...g,
          teamAttackOrder: g.teamAttackOrder ?? 'first',
          lineup: normalizeLineup(g.lineup, g.plateAppearances),
        }));
        const activeExists = normalizedGames.some(
          (g) => g.id === parsed.activeGameId
        );
        const hasStoredRoster = Array.isArray(parsed.roster);
        const roster = hasStoredRoster
          ? normalizeRoster(parsed.roster)
          : extractUnregisteredPlayersFromGames(normalizedGames).map(
              (p, idx) => ({
                id: `player_seed_${Date.now()}_${idx}`,
                name: p.name,
                number: p.number,
                defaultPosition: p.defaultPosition,
                createdAt: Date.now() + idx,
              })
            );
        return {
          activeGameId: activeExists
            ? (parsed.activeGameId as string)
            : normalizedGames[0].id,
          games: normalizedGames,
          roster,
        };
      }
    }
  } catch {
    // Fallback to fresh game if localStorage unavailable or corrupted
  }

  const initialGame = createNewGame();
  return {
    activeGameId: initialGame.id,
    games: [initialGame],
    roster: [],
  };
}

export function saveStoredState(state: StoredAppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}
