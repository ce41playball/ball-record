import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileSpreadsheet,
  ListChecks,
  Minus,
  Plus,
  PlusCircle,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  FIELDING_POSITIONS,
  GameRecord,
  PlayerLineupSlot,
  RosterPlayer,
} from '../types/baseball';
import {
  formatGameSummaryText,
  generateCsvExport,
} from '../utils/baseballEngine';

interface LineupAndExportPanelProps {
  activeGame: GameRecord;
  allGames: GameRecord[];
  roster: RosterPlayer[];
  onUpdateGameMeta: (patch: Partial<GameRecord>) => void;
  onUpdateLineupMember: (slot: number, patch: Partial<PlayerLineupSlot>) => void;
  onCreateNewGame: () => void;
  onSwitchGame: (gameId: string) => void;
  onDeleteGame: (gameId: string) => void;
  onOpenRosterPage: () => void;
}

export const LineupAndExportPanel: React.FC<LineupAndExportPanelProps> = ({
  activeGame,
  allGames,
  roster,
  onUpdateGameMeta,
  onUpdateLineupMember,
  onCreateNewGame,
  onSwitchGame,
  onDeleteGame,
  onOpenRosterPage,
}) => {
  const [copiedText, setCopiedText] = useState(false);
  const [manualInputSlots, setManualInputSlots] = useState<
    Record<number, boolean>
  >({});

  const handleCopySummary = async () => {
    const summary = formatGameSummaryText(activeGame);
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // Fallback download if clipboard permission denied
      handleDownloadFile(
        summary,
        `${activeGame.title}_${activeGame.date}_戰報.txt`,
        'text/plain;charset=utf-8'
      );
    }
  };

  const handleDownloadCsv = () => {
    const csv = generateCsvExport(activeGame);
    handleDownloadFile(
      csv,
      `${activeGame.title}_${activeGame.date}_打擊紀錄.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(activeGame, null, 2);
    handleDownloadFile(
      json,
      `${activeGame.title}_${activeGame.date}_備份.json`,
      'application/json;charset=utf-8'
    );
  };

  return (
    <div className="space-y-4">
      {/* Matchup & Opponent Score */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        <h2 className="text-base font-bold text-slate-900">比賽資訊與對手比數</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600">比賽名稱</span>
            <input
              type="text"
              value={activeGame.title}
              onChange={(e) => onUpdateGameMeta({ title: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600">比賽日期</span>
            <input
              type="date"
              value={activeGame.date}
              onChange={(e) => onUpdateGameMeta({ date: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm font-mono-tabular text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600">我方隊名</span>
            <input
              type="text"
              value={activeGame.teamName}
              onChange={(e) => onUpdateGameMeta({ teamName: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600">對手隊名</span>
            <input
              type="text"
              value={activeGame.opponentName}
              onChange={(e) =>
                onUpdateGameMeta({ opponentName: e.target.value })
              }
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
            />
          </label>
        </div>

        {/* Team Attack Order: 先攻 vs 後攻 */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-800">
              我方攻守順序
            </div>
            <div className="text-xs text-slate-500">
              {activeGame.teamAttackOrder === 'second'
                ? '目前設定：後攻（下半局進攻）'
                : '目前設定：先攻（上半局進攻）'}
            </div>
          </div>

          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-xl shrink-0"
            role="group"
            aria-label="我方攻守順序"
          >
            <button
              type="button"
              onClick={() =>
                onUpdateGameMeta({
                  teamAttackOrder: 'first',
                  inningHalf: 'top',
                })
              }
              aria-pressed={activeGame.teamAttackOrder !== 'second'}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeGame.teamAttackOrder !== 'second'
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              先攻（上半）
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateGameMeta({
                  teamAttackOrder: 'second',
                  inningHalf: 'bottom',
                })
              }
              aria-pressed={activeGame.teamAttackOrder === 'second'}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeGame.teamAttackOrder === 'second'
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              後攻（下半）
            </button>
          </div>
        </div>

        {/* Opponent Score Adjustment */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-800">
              {activeGame.opponentName || '對手'} 目前得分
            </div>
            <div className="text-xs text-slate-500">
              我方得分會依據打席紀錄自動累積
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateGameMeta({
                  opponentScore: Math.max(0, activeGame.opponentScore - 1),
                })
              }
              aria-label="減少對手得分"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-800 active:scale-[0.96]"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-display-num text-2xl font-bold w-8 text-center text-slate-900">
              {activeGame.opponentScore}
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateGameMeta({
                  opponentScore: activeGame.opponentScore + 1,
                })
              }
              aria-label="增加對手得分"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-800 active:scale-[0.96]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 1~15 Lineup Roster Editor */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              先發打序名單（1～{activeGame.lineup.length}棒）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              可從下拉選單挑選已登錄球員（自動帶入背號與預設守位）；第 10～15 棒空白代表未安排出場
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenRosterPage}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#1E3A8A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>登錄球員名單</span>
          </button>
        </div>

        {roster.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-600">
              尚未建立本隊球員名單，登錄後即可直接透過選單選擇先發球員
            </span>
            <button
              type="button"
              onClick={onOpenRosterPage}
              className="text-xs font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap"
            >
              前往登錄 →
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] font-semibold text-slate-400 px-0.5">
          <span className="w-8 sm:w-9 shrink-0">棒次</span>
          <span className="w-16 sm:w-[72px] text-center shrink-0">守備位置</span>
          <span className="w-12 sm:w-14 text-center shrink-0">背號</span>
          <span className="flex-1 min-w-0">球員姓名</span>
        </div>

        <div className="space-y-2">
          {activeGame.lineup.map((member) => {
            const currentPos = member.position ?? '';
            const isCustomLegacyPos =
              currentPos !== '' &&
              !(FIELDING_POSITIONS as readonly string[]).includes(currentPos);

            const trimmedName = member.name.trim();
            const matchedRosterPlayer = trimmedName
              ? roster.find(
                  (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
                )
              : undefined;
            const isManualMode = Boolean(manualInputSlots[member.slot]);
            const selectValue = matchedRosterPlayer
              ? `player:${matchedRosterPlayer.id}`
              : trimmedName === ''
              ? '__empty__'
              : '__legacy__';

            return (
              <div
                key={member.slot}
                className="flex items-center gap-1.5 sm:gap-2"
              >
                <span className="font-mono-tabular text-xs font-bold text-[#1E3A8A] w-8 sm:w-9 shrink-0">
                  {member.slot}棒
                </span>
                <div className="relative w-16 sm:w-[72px] shrink-0">
                  <select
                    value={currentPos}
                    onChange={(e) =>
                      onUpdateLineupMember(member.slot, {
                        position: e.target.value,
                      })
                    }
                    aria-label={`${member.slot}棒守備位置`}
                    className={`w-full h-11 pl-2 pr-6 rounded-xl border border-slate-200 bg-slate-50 appearance-none text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:border-[#1E3A8A] cursor-pointer ${
                      currentPos ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    <option value="">守位</option>
                    {isCustomLegacyPos && (
                      <option value={currentPos}>{currentPos}</option>
                    )}
                    {FIELDING_POSITIONS.map((pos) => (
                      <option key={pos} value={pos} className="text-slate-900">
                        {pos}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  placeholder="背號"
                  value={member.number}
                  onChange={(e) =>
                    onUpdateLineupMember(member.slot, { number: e.target.value })
                  }
                  aria-label={`${member.slot}棒背號`}
                  className="w-12 sm:w-14 h-11 px-1.5 sm:px-2 rounded-xl border border-slate-200 bg-slate-50 text-center font-mono-tabular text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#1E3A8A] shrink-0"
                />

                {isManualMode ? (
                  <div className="flex-1 min-w-0 flex items-center gap-1">
                    <input
                      type="text"
                      placeholder={
                        member.slot >= 10
                          ? `第 ${member.slot} 棒姓名（空白代表未出場）`
                          : `第 ${member.slot} 棒球員姓名`
                      }
                      value={member.name}
                      onChange={(e) =>
                        onUpdateLineupMember(member.slot, {
                          name: e.target.value,
                        })
                      }
                      aria-label={`${member.slot}棒姓名`}
                      className="flex-1 min-w-0 h-11 px-2.5 sm:px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setManualInputSlots((prev) => ({
                          ...prev,
                          [member.slot]: false,
                        }))
                      }
                      title="切換回名單選單"
                      aria-label={`第 ${member.slot} 棒切換回名單選單`}
                      className="min-h-[44px] min-w-[40px] px-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
                    >
                      <ListChecks className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="relative flex-1 min-w-0">
                    <select
                      value={selectValue}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__manual__') {
                          setManualInputSlots((prev) => ({
                            ...prev,
                            [member.slot]: true,
                          }));
                          return;
                        }
                        if (val === '__empty__') {
                          onUpdateLineupMember(member.slot, {
                            name: '',
                            number: member.slot >= 10 ? '' : member.number,
                            position: member.slot >= 10 ? '' : member.position,
                          });
                          return;
                        }
                        if (val === '__legacy__') return;
                        if (val.startsWith('player:')) {
                          const targetId = val.slice('player:'.length);
                          const chosen = roster.find((p) => p.id === targetId);
                          if (!chosen) return;
                          onUpdateLineupMember(member.slot, {
                            name: chosen.name,
                            number: chosen.number,
                            ...(chosen.defaultPosition
                              ? { position: chosen.defaultPosition }
                              : {}),
                          });
                        }
                      }}
                      aria-label={`${member.slot}棒姓名`}
                      className="peer opacity-0 absolute inset-0 w-full h-full cursor-pointer z-10"
                    >
                      <option value="__empty__">
                        {member.slot >= 10
                          ? `第 ${member.slot} 棒（未安排出場）`
                          : `選擇第 ${member.slot} 棒球員...`}
                      </option>
                      {selectValue === '__legacy__' && (
                        <option value="__legacy__" className="text-slate-900">
                          {trimmedName}（目前設定）
                        </option>
                      )}
                      {roster.map((player) => {
                        const assignedSlot = activeGame.lineup.find(
                          (other) =>
                            other.slot !== member.slot &&
                            other.name.trim().toLowerCase() ===
                              player.name.trim().toLowerCase()
                        )?.slot;
                        const labelParts = [
                          player.number ? `#${player.number}` : '',
                          player.name,
                          player.defaultPosition
                            ? `(${player.defaultPosition})`
                            : '',
                          assignedSlot ? `[已排${assignedSlot}棒]` : '',
                        ].filter(Boolean);
                        return (
                          <option
                            key={player.id}
                            value={`player:${player.id}`}
                            className="text-slate-900"
                          >
                            {labelParts.join(' ')}
                          </option>
                        );
                      })}
                      <option value="__manual__" className="text-[#1E3A8A]">
                        ✎ 手動輸入其他姓名...
                      </option>
                    </select>
                    <div
                      aria-hidden="true"
                      className={`w-full h-11 pl-2.5 sm:pl-3 pr-8 rounded-xl border border-slate-200 bg-white flex items-center text-sm font-medium peer-focus:border-[#1E3A8A] pointer-events-none ${
                        trimmedName ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      <span className="truncate">
                        {trimmedName ||
                          (member.slot >= 10
                            ? `第 ${member.slot} 棒（未安排出場）`
                            : `選擇第 ${member.slot} 棒球員...`)}
                      </span>
                    </div>
                    <ChevronDown
                      className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Export Summary Section */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            匯出比賽紀錄摘要
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            所有資料皆自動儲存於本機瀏覽器，亦可隨時匯出保存或分享
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 text-white text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            {copiedText ? (
              <>
                <Check className="w-4 h-4" />
                <span>已複製戰報</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>複製文字戰報</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>下載 CSV 報表</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>下載 JSON 備份</span>
          </button>
        </div>
      </section>

      {/* Saved Games Switcher */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            本機比賽紀錄管理
          </h2>
          <button
            type="button"
            onClick={onCreateNewGame}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-[0.97] whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>開新比賽</span>
          </button>
        </div>

        <ul className="divide-y divide-slate-100">
          {allGames.map((g) => {
            const isCurrent = g.id === activeGame.id;
            return (
              <li
                key={g.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onSwitchGame(g.id)}
                  className="flex-1 min-w-0 text-left py-1 space-y-0.5"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-bold truncate ${
                        isCurrent ? 'text-[#1E3A8A]' : 'text-slate-900'
                      }`}
                    >
                      {g.title}
                    </span>
                    {isCurrent && (
                      <span className="text-xs font-semibold text-emerald-700 shrink-0">
                        目前場次
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 font-mono-tabular">
                    {g.date} · {g.teamName} vs {g.opponentName} ·{' '}
                    {g.plateAppearances.length} 打席
                  </div>
                </button>

                {allGames.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteGame(g.id)}
                    aria-label={`刪除比賽 ${g.title}`}
                    className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};

function handleDownloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
