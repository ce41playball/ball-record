/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { BatterSlotBlock } from './components/BatterSlotBlock';
import { HitDirectionBlock } from './components/HitDirectionBlock';
import { InningSelectorBlock } from './components/InningSelectorBlock';
import { LineupAndExportPanel } from './components/LineupAndExportPanel';
import { LiveFieldBanner } from './components/LiveFieldBanner';
import { MobileBottomNav, MobileTab } from './components/MobileBottomNav';
import { OutcomeSelectorBlock } from './components/OutcomeSelectorBlock';
import { RbiAndRunBlock } from './components/RbiAndRunBlock';
import { StatsAndLogPanel } from './components/StatsAndLogPanel';
import { TeamCumulativeStatsPage } from './components/TeamCumulativeStatsPage';
import { TeamRosterPage } from './components/TeamRosterPage';
import { TopScoreHeader } from './components/TopScoreHeader';
import {
  BasesState,
  GameRecord,
  HitDirectionCode,
  HitTypeCode,
  InningHalf,
  OutcomeCode,
  PlateAppearance,
  PlayerLineupSlot,
  RosterPlayer,
} from './types/baseball';
import {
  calculatePlayerStats,
  getInningHalfLabel,
  HIT_DIRECTION_DEFINITIONS,
  HIT_TYPE_DEFINITIONS,
  OUTCOME_DEFINITIONS,
  predictPlaySimulation,
} from './utils/baseballEngine';
import {
  createNewGame,
  extractUnregisteredPlayersFromGames,
  loadStoredState,
  saveStoredState,
  StoredAppState,
} from './utils/storage';

export default function App() {
  const [appState, setAppState] = useState<StoredAppState>(() =>
    loadStoredState()
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>('record');
  const [desktopPage, setDesktopPage] = useState<
    'game' | 'teamStats' | 'roster'
  >('game');
  const [desktopRightTab, setDesktopRightTab] = useState<'stats' | 'manage'>(
    'stats'
  );
  const [pendingOutcome, setPendingOutcome] = useState<OutcomeCode | null>(
    null
  );
  const [pendingHitDirection, setPendingHitDirection] =
    useState<HitDirectionCode | null>(null);
  const [pendingHitType, setPendingHitType] = useState<HitTypeCode | null>(
    null
  );
  const [pendingRbi, setPendingRbi] = useState(0);
  const [pendingRuns, setPendingRuns] = useState(0);
  const [pendingOutsRecorded, setPendingOutsRecorded] = useState(0);
  const [pendingBasesAfter, setPendingBasesAfter] = useState<BasesState>({
    first: false,
    second: false,
    third: false,
  });
  const [manualRbiEdited, setManualRbiEdited] = useState(false);
  const [manualRunsEdited, setManualRunsEdited] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveStoredState(appState);
  }, [appState]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const activeGame = useMemo(() => {
    return (
      appState.games.find((g) => g.id === appState.activeGameId) ??
      appState.games[0]
    );
  }, [appState]);

  const { players, totals } = useMemo(
    () =>
      calculatePlayerStats(activeGame.lineup, activeGame.plateAppearances),
    [activeGame.lineup, activeGame.plateAppearances]
  );

  const selectedBatter = useMemo(() => {
    return (
      activeGame.lineup.find((p) => p.slot === activeGame.currentBatterSlot) ??
      activeGame.lineup[0]
    );
  }, [activeGame.lineup, activeGame.currentBatterSlot]);

  const unregisteredFromGames = useMemo(
    () => extractUnregisteredPlayersFromGames(appState.games, appState.roster),
    [appState.games, appState.roster]
  );

  const updateActiveGame = (updater: (game: GameRecord) => GameRecord) => {
    setAppState((prev) => ({
      ...prev,
      games: prev.games.map((g) =>
        g.id === prev.activeGameId ? { ...updater(g), updatedAt: Date.now() } : g
      ),
    }));
  };

  const handleSelectInning = (inning: number) => {
    updateActiveGame((g) => ({ ...g, currentInning: inning }));
  };

  const handleSelectHalf = (inningHalf: InningHalf) => {
    updateActiveGame((g) => ({ ...g, inningHalf }));
  };

  const handleAddExtraInning = () => {
    updateActiveGame((g) => {
      const nextMax = Math.min(12, g.maxInnings + 1);
      return {
        ...g,
        maxInnings: nextMax,
        currentInning: nextMax,
      };
    });
  };

  const handleSelectBatter = (slot: number) => {
    updateActiveGame((g) => ({ ...g, currentBatterSlot: slot }));
  };

  const handleToggleAutoAdvance = () => {
    updateActiveGame((g) => ({
      ...g,
      autoAdvanceBatter: !g.autoAdvanceBatter,
    }));
  };

  const handleSetOuts = (outs: number) => {
    updateActiveGame((g) => ({ ...g, outs }));
  };

  const handleToggleBase = (base: keyof BasesState) => {
    updateActiveGame((g) => ({
      ...g,
      bases: { ...g.bases, [base]: !g.bases[base] },
    }));
  };

  const handleClearField = () => {
    updateActiveGame((g) => ({
      ...g,
      outs: 0,
      bases: { first: false, second: false, third: false },
    }));
    setToastMessage('已清空壘包並歸零出局數');
  };

  useEffect(() => {
    if (pendingOutcome === null) {
      setPendingBasesAfter({ ...activeGame.bases });
    }
  }, [activeGame.bases, pendingOutcome]);

  const resetPendingPlay = () => {
    setPendingOutcome(null);
    setPendingHitDirection(null);
    setPendingHitType(null);
    setPendingRbi(0);
    setPendingRuns(0);
    setPendingOutsRecorded(0);
    setPendingBasesAfter({ ...activeGame.bases });
    setManualRbiEdited(false);
    setManualRunsEdited(false);
  };

  const handlePickOutcome = (code: OutcomeCode) => {
    const predicted = predictPlaySimulation(
      code,
      activeGame.bases,
      activeGame.outs
    );
    setPendingOutcome(code);
    if (!manualRbiEdited) {
      setPendingRbi(Math.min(4, predicted.rbi));
    }
    if (!manualRunsEdited) {
      setPendingRuns(Math.min(4, predicted.runsScored));
    }
    setPendingOutsRecorded(predicted.outsRecorded);
    setPendingBasesAfter(predicted.basesAfter);
  };

  const handleConfirmPlateAppearance = (advanceHalfInning: boolean) => {
    if (!pendingOutcome) return;
    const def = OUTCOME_DEFINITIONS[pendingOutcome];
    const detailTags = [
      pendingHitDirection
        ? HIT_DIRECTION_DEFINITIONS[pendingHitDirection].label
        : null,
      pendingHitType ? HIT_TYPE_DEFINITIONS[pendingHitType].label : null,
    ].filter(Boolean);
    const detailSuffix =
      detailTags.length > 0 ? `（${detailTags.join(' · ')}）` : '';
    const outsBefore = activeGame.outs;
    const outsAfter = Math.min(3, outsBefore + pendingOutsRecorded);
    const basesAfterCommit = advanceHalfInning
      ? { first: false, second: false, third: false }
      : pendingBasesAfter;

    const newPa: PlateAppearance = {
      id: `pa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      inning: activeGame.currentInning,
      inningHalf: activeGame.inningHalf,
      batterSlot: selectedBatter.slot,
      batterName: selectedBatter.name,
      batterNumber: selectedBatter.number,
      outcome: pendingOutcome,
      hitDirection: pendingHitDirection,
      hitType: pendingHitType,
      rbi: pendingRbi,
      runsScored: pendingRuns,
      outsRecorded: pendingOutsRecorded,
      basesBefore: { ...activeGame.bases },
      basesAfter: { ...basesAfterCommit },
      outsBefore,
      outsAfter,
      timestamp: Date.now(),
    };

    updateActiveGame((g) => {
      const scheduledSlots = g.lineup
        .filter((m) => m.slot <= 9 || m.name.trim() !== '')
        .map((m) => m.slot);
      const currentIdx = scheduledSlots.indexOf(g.currentBatterSlot);
      const nextBatterSlot = g.autoAdvanceBatter
        ? scheduledSlots[(currentIdx + 1) % Math.max(1, scheduledSlots.length)] ?? 1
        : g.currentBatterSlot;

      let nextInning = g.currentInning;
      let nextHalf = g.inningHalf;
      let nextMaxInnings = g.maxInnings;
      let nextOuts = outsAfter >= 3 ? 2 : outsAfter;
      let nextBases = basesAfterCommit;

      if (advanceHalfInning) {
        nextInning = g.currentInning + 1;
        nextHalf = g.teamAttackOrder === 'second' ? 'bottom' : 'top';
        if (nextInning > nextMaxInnings && nextInning <= 12) {
          nextMaxInnings = nextInning;
        }
        nextOuts = 0;
        nextBases = { first: false, second: false, third: false };
      }

      return {
        ...g,
        currentInning: Math.min(12, nextInning),
        inningHalf: nextHalf,
        maxInnings: nextMaxInnings,
        currentBatterSlot: nextBatterSlot,
        outs: nextOuts,
        bases: nextBases,
        plateAppearances: [...g.plateAppearances, newPa],
      };
    });

    setPendingOutcome(null);
    setPendingHitDirection(null);
    setPendingHitType(null);
    setPendingRbi(0);
    setPendingRuns(0);
    setPendingOutsRecorded(0);
    setManualRbiEdited(false);
    setManualRunsEdited(false);
    setToastMessage(
      advanceHalfInning
        ? `已紀錄 ${selectedBatter.slot}棒 ${def.label}${detailSuffix}，並推進至下一半局`
        : `已紀錄 ${getInningHalfLabel(activeGame.currentInning, activeGame.inningHalf)} · ${selectedBatter.slot}棒 ${def.label}${detailSuffix}`
    );
  };

  const handleUndoLastPa = () => {
    if (activeGame.plateAppearances.length === 0) return;
    const lastPa =
      activeGame.plateAppearances[activeGame.plateAppearances.length - 1];

    updateActiveGame((g) => ({
      ...g,
      currentInning: lastPa.inning,
      inningHalf: lastPa.inningHalf,
      currentBatterSlot: lastPa.batterSlot,
      outs: lastPa.outsBefore,
      bases: { ...lastPa.basesBefore },
      plateAppearances: g.plateAppearances.slice(0, -1),
    }));

    setToastMessage(
      `已復原：${lastPa.batterSlot}棒 ${OUTCOME_DEFINITIONS[lastPa.outcome].label}`
    );
  };

  const handleDeletePlateAppearance = (paId: string) => {
    const isLast =
      activeGame.plateAppearances[activeGame.plateAppearances.length - 1]?.id ===
      paId;
    if (isLast) {
      handleUndoLastPa();
      return;
    }

    updateActiveGame((g) => ({
      ...g,
      plateAppearances: g.plateAppearances.filter((pa) => pa.id !== paId),
    }));
    setToastMessage('已刪除該筆打席紀錄');
  };

  const handleUpdateGameMeta = (patch: Partial<GameRecord>) => {
    updateActiveGame((g) => ({ ...g, ...patch }));
  };

  const handleUpdateLineupMember = (
    slot: number,
    patch: Partial<PlayerLineupSlot>
  ) => {
    updateActiveGame((g) => {
      const updatedLineup = g.lineup.map((m) =>
        m.slot === slot ? { ...m, ...patch } : m
      );
      const clearedActiveExtra =
        slot >= 10 &&
        patch.name !== undefined &&
        patch.name.trim() === '' &&
        g.currentBatterSlot === slot;
      return {
        ...g,
        currentBatterSlot: clearedActiveExtra ? 1 : g.currentBatterSlot,
        lineup: updatedLineup,
      };
    });
  };

  const handleCreateNewGame = () => {
    const fresh = createNewGame({
      title: `新比賽紀錄 #${appState.games.length + 1}`,
      lineup: activeGame.lineup.map((m) => ({ ...m })),
      teamName: activeGame.teamName,
      teamAttackOrder: activeGame.teamAttackOrder,
      inningHalf: activeGame.teamAttackOrder === 'second' ? 'bottom' : 'top',
    });
    setAppState((prev) => ({
      ...prev,
      activeGameId: fresh.id,
      games: [fresh, ...prev.games],
    }));
    setMobileTab('record');
    setToastMessage('已建立新比賽並保留先發名單');
  };

  const handleSwitchGame = (gameId: string) => {
    setAppState((prev) => ({ ...prev, activeGameId: gameId }));
    setToastMessage('已切換比賽場次');
  };

  const handleDeleteGame = (gameId: string) => {
    setAppState((prev) => {
      if (prev.games.length <= 1) return prev;
      const remaining = prev.games.filter((g) => g.id !== gameId);
      const nextActiveId =
        prev.activeGameId === gameId ? remaining[0].id : prev.activeGameId;
      return {
        ...prev,
        activeGameId: nextActiveId,
        games: remaining,
      };
    });
    setToastMessage('已刪除比賽紀錄');
  };

  const handleAddRosterPlayer = (player: {
    name: string;
    number: string;
    defaultPosition: string;
  }): { ok: boolean; error?: string } => {
    const trimmedName = player.name.trim();
    if (!trimmedName) {
      return { ok: false, error: '請輸入球員姓名' };
    }
    const exists = appState.roster.some(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (exists) {
      return { ok: false, error: `名單中已有「${trimmedName}」` };
    }

    const newPlayer: RosterPlayer = {
      id: `player_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      number: player.number.trim(),
      defaultPosition: player.defaultPosition.trim(),
      createdAt: Date.now(),
    };

    setAppState((prev) => ({
      ...prev,
      roster: [...prev.roster, newPlayer],
    }));
    setToastMessage(`已將「${trimmedName}」加入球員名單`);
    return { ok: true };
  };

  const handleBatchAddRosterPlayers = (
    playersToAdd: { name: string; number: string; defaultPosition?: string }[]
  ): number => {
    let addedCount = 0;
    const now = Date.now();
    setAppState((prev) => {
      const existingKeys = new Set(
        prev.roster.map((p) => p.name.trim().toLowerCase())
      );
      const additions: RosterPlayer[] = [];
      playersToAdd.forEach((p, idx) => {
        const trimmedName = p.name.trim();
        if (!trimmedName) return;
        const key = trimmedName.toLowerCase();
        if (existingKeys.has(key)) return;
        existingKeys.add(key);
        additions.push({
          id: `player_${now}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          name: trimmedName,
          number: p.number.trim(),
          defaultPosition: (p.defaultPosition ?? '').trim(),
          createdAt: now + idx,
        });
      });
      addedCount = additions.length;
      if (additions.length === 0) return prev;
      return {
        ...prev,
        roster: [...prev.roster, ...additions],
      };
    });
    if (addedCount > 0) {
      setToastMessage(`已批次加入 ${addedCount} 位球員`);
    } else {
      setToastMessage('名單中皆已包含這些球員');
    }
    return addedCount;
  };

  const handleUpdateRosterPlayer = (
    id: string,
    patch: Partial<Omit<RosterPlayer, 'id' | 'createdAt'>>
  ): { ok: boolean; error?: string } => {
    const trimmedName =
      patch.name !== undefined ? patch.name.trim() : undefined;
    if (trimmedName !== undefined && trimmedName === '') {
      return { ok: false, error: '球員姓名不可空白' };
    }
    if (trimmedName !== undefined) {
      const conflict = appState.roster.some(
        (p) =>
          p.id !== id &&
          p.name.trim().toLowerCase() === trimmedName.toLowerCase()
      );
      if (conflict) {
        return { ok: false, error: `名單中已有「${trimmedName}」` };
      }
    }

    setAppState((prev) => ({
      ...prev,
      roster: prev.roster.map((p) =>
        p.id === id
          ? {
              ...p,
              ...(trimmedName !== undefined ? { name: trimmedName } : {}),
              ...(patch.number !== undefined
                ? { number: patch.number.trim() }
                : {}),
              ...(patch.defaultPosition !== undefined
                ? { defaultPosition: patch.defaultPosition.trim() }
                : {}),
            }
          : p
      ),
    }));
    setToastMessage('已更新球員資料');
    return { ok: true };
  };

  const handleDeleteRosterPlayer = (id: string) => {
    const target = appState.roster.find((p) => p.id === id);
    setAppState((prev) => ({
      ...prev,
      roster: prev.roster.filter((p) => p.id !== id),
    }));
    if (target) {
      setToastMessage(`已從名單移除「${target.name}」`);
    }
  };

  const handleImportFromGames = (): number => {
    return handleBatchAddRosterPlayers(unregisteredFromGames);
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900 pb-20 lg:pb-10">
      <TopScoreHeader
        teamName={activeGame.teamName}
        opponentName={activeGame.opponentName}
        teamRuns={totals.runs}
        opponentScore={activeGame.opponentScore}
        teamAttackOrder={activeGame.teamAttackOrder}
        canUndo={activeGame.plateAppearances.length > 0}
        onUndo={handleUndoLastPa}
      />

      <main className="max-w-6xl mx-auto px-4 pt-4">
        {/* Desktop Page Switcher */}
        <div className="hidden lg:flex items-center justify-between gap-4 mb-4">
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl"
            role="tablist"
            aria-label="頁面切換"
          >
            <button
              type="button"
              role="tab"
              aria-selected={desktopPage === 'game'}
              onClick={() => setDesktopPage('game')}
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                desktopPage === 'game'
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              單場記分與統計
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={desktopPage === 'teamStats'}
              onClick={() => setDesktopPage('teamStats')}
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                desktopPage === 'teamStats'
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              團隊打擊成績
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={desktopPage === 'roster'}
              onClick={() => setDesktopPage('roster')}
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                desktopPage === 'roster'
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              球員名單登錄 ({appState.roster.length})
            </button>
          </div>

          <div className="text-xs text-slate-500 font-mono-tabular">
            <span>目前場次：{activeGame.title}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>本機共 {appState.games.length} 場比賽</span>
          </div>
        </div>

        <div
          className={`${
            mobileTab === 'teamStats' ? 'block' : 'hidden'
          } ${desktopPage === 'teamStats' ? 'lg:block' : 'lg:hidden'}`}
        >
          <TeamCumulativeStatsPage
            games={appState.games}
            activeGameId={activeGame.id}
            onJumpToGame={(gameId) => {
              handleSwitchGame(gameId);
              setDesktopPage('game');
              setMobileTab('record');
            }}
          />
        </div>

        <div
          className={`${
            mobileTab === 'roster' ? 'block' : 'hidden'
          } ${desktopPage === 'roster' ? 'lg:block' : 'lg:hidden'}`}
        >
          <TeamRosterPage
            roster={appState.roster}
            teamName={activeGame.teamName}
            unregisteredFromGamesCount={unregisteredFromGames.length}
            onAddPlayer={handleAddRosterPlayer}
            onBatchAddPlayers={handleBatchAddRosterPlayers}
            onUpdatePlayer={handleUpdateRosterPlayer}
            onDeletePlayer={handleDeleteRosterPlayer}
            onImportFromGames={handleImportFromGames}
            onGoToLineupExport={() => {
              setDesktopPage('game');
              setDesktopRightTab('manage');
              setMobileTab('manage');
            }}
          />
        </div>

        <div
          className={`${
            mobileTab !== 'teamStats' && mobileTab !== 'roster'
              ? 'grid'
              : 'hidden'
          } ${
            desktopPage === 'game' ? 'lg:grid' : 'lg:hidden'
          } grid-cols-1 lg:grid-cols-12 gap-5 items-start`}
        >
          {/* Left / Mobile Record Tab: Live Field + 3 Required Blocks */}
          <div
            className={`lg:col-span-7 space-y-4 ${
              mobileTab === 'record' ? 'block' : 'hidden lg:block'
            }`}
          >
            <InningSelectorBlock
              currentInning={activeGame.currentInning}
              inningHalf={activeGame.inningHalf}
              maxInnings={activeGame.maxInnings}
              onSelectInning={handleSelectInning}
              onSelectHalf={handleSelectHalf}
              onAddExtraInning={handleAddExtraInning}
            />

            <LiveFieldBanner
              currentInning={activeGame.currentInning}
              inningHalf={activeGame.inningHalf}
              outs={activeGame.outs}
              bases={activeGame.bases}
              teamHits={totals.h}
              teamRuns={totals.runs}
              onSetOuts={handleSetOuts}
              onToggleBase={handleToggleBase}
              onClearField={handleClearField}
            />

            <BatterSlotBlock
              players={players}
              currentBatterSlot={activeGame.currentBatterSlot}
              autoAdvance={activeGame.autoAdvanceBatter}
              onSelectBatter={handleSelectBatter}
              onToggleAutoAdvance={handleToggleAutoAdvance}
            />

            <OutcomeSelectorBlock
              selectedBatterSlot={selectedBatter.slot}
              selectedBatterName={selectedBatter.name}
              selectedOutcome={pendingOutcome}
              onPickOutcome={handlePickOutcome}
            />

            <HitDirectionBlock
              selectedBatterSlot={selectedBatter.slot}
              selectedBatterName={selectedBatter.name}
              selectedDirection={pendingHitDirection}
              selectedHitType={pendingHitType}
              onSelectDirection={setPendingHitDirection}
              onSelectHitType={setPendingHitType}
            />

            <RbiAndRunBlock
              inning={activeGame.currentInning}
              inningHalf={activeGame.inningHalf}
              batter={selectedBatter}
              selectedOutcome={pendingOutcome}
              selectedHitDirection={pendingHitDirection}
              selectedHitType={pendingHitType}
              rbi={pendingRbi}
              runsScored={pendingRuns}
              outsRecorded={pendingOutsRecorded}
              currentOuts={activeGame.outs}
              basesAfter={pendingBasesAfter}
              onSelectRbi={(val) => {
                setPendingRbi(val);
                setManualRbiEdited(true);
              }}
              onSelectRuns={(val) => {
                setPendingRuns(val);
                setManualRunsEdited(true);
              }}
              onChangeOutsRecorded={setPendingOutsRecorded}
              onToggleBaseAfter={(base) =>
                setPendingBasesAfter((prev) => ({
                  ...prev,
                  [base]: !prev[base],
                }))
              }
              onResetPending={resetPendingPlay}
              onConfirm={handleConfirmPlateAppearance}
            />
          </div>

          {/* Right / Mobile Stats & Manage Tabs */}
          <div
            className={`lg:col-span-5 space-y-4 ${
              mobileTab !== 'record' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Desktop Right Column Tab Switcher */}
            <div className="hidden lg:flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
              <button
                type="button"
                onClick={() => setDesktopRightTab('stats')}
                className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  desktopRightTab === 'stats'
                    ? 'bg-white text-[#1E3A8A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                打擊統計與流水 ({activeGame.plateAppearances.length})
              </button>
              <button
                type="button"
                onClick={() => setDesktopRightTab('manage')}
                className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  desktopRightTab === 'manage'
                    ? 'bg-white text-[#1E3A8A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                先發名單與匯出
              </button>
            </div>

            {/* Stats View */}
            <div
              className={
                mobileTab === 'stats'
                  ? 'block'
                  : desktopRightTab === 'stats'
                  ? 'hidden lg:block'
                  : 'hidden'
              }
            >
              <StatsAndLogPanel
                game={activeGame}
                onDeletePlateAppearance={handleDeletePlateAppearance}
              />
            </div>

            {/* Lineup & Export View */}
            <div
              className={
                mobileTab === 'manage'
                  ? 'block'
                  : desktopRightTab === 'manage'
                  ? 'hidden lg:block'
                  : 'hidden'
              }
            >
              <LineupAndExportPanel
                activeGame={activeGame}
                allGames={appState.games}
                roster={appState.roster}
                onUpdateGameMeta={handleUpdateGameMeta}
                onUpdateLineupMember={handleUpdateLineupMember}
                onCreateNewGame={handleCreateNewGame}
                onSwitchGame={handleSwitchGame}
                onDeleteGame={handleDeleteGame}
                onOpenRosterPage={() => {
                  setDesktopPage('roster');
                  setMobileTab('roster');
                }}
              />
            </div>
          </div>
        </div>
      </main>



      {/* Transient Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {toastMessage}
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <MobileBottomNav
        activeTab={mobileTab}
        paCount={activeGame.plateAppearances.length}
        onChangeTab={setMobileTab}
      />
    </div>
  );
}
