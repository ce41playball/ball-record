import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { FIELDING_POSITIONS, RosterPlayer } from '../types/baseball';

interface TeamRosterPageProps {
  roster: RosterPlayer[];
  teamName: string;
  unregisteredFromGamesCount: number;
  onAddPlayer: (player: {
    name: string;
    number: string;
    defaultPosition: string;
  }) => { ok: boolean; error?: string };
  onBatchAddPlayers: (
    players: { name: string; number: string; defaultPosition: string }[]
  ) => number;
  onUpdatePlayer: (
    id: string,
    patch: Partial<Omit<RosterPlayer, 'id' | 'createdAt'>>
  ) => { ok: boolean; error?: string };
  onDeletePlayer: (id: string) => void;
  onImportFromGames: () => number;
  onGoToLineupExport: () => void;
}

type RosterSortBy = 'created' | 'number' | 'name';

export const TeamRosterPage: React.FC<TeamRosterPageProps> = ({
  roster,
  teamName,
  unregisteredFromGamesCount,
  onAddPlayer,
  onBatchAddPlayers,
  onUpdatePlayer,
  onDeletePlayer,
  onImportFromGames,
  onGoToLineupExport,
}) => {
  const [newName, setNewName] = useState('');
  const [newNumber, setNewNumber] = useState('');
  const [newPosition, setNewPosition] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [showBatchInput, setShowBatchInput] = useState(false);
  const [batchText, setBatchText] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<RosterSortBy>('created');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNumber, setEditNumber] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddPlayer({
      name: newName,
      number: newNumber,
      defaultPosition: newPosition,
    });
    if (!res.ok) {
      setFormError(res.error || '無法新增球員');
      return;
    }
    setNewName('');
    setNewNumber('');
    setNewPosition('');
    setFormError(null);
  };

  const handleBatchSubmit = () => {
    const lines = batchText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const validPositions = new Set<string>(FIELDING_POSITIONS);
    const parsed = lines
      .map((line) => {
        const tokens = line.split(/[\s,，、\t]+/).filter(Boolean);
        if (tokens.length === 0) return null;

        let number = '';
        let name = '';
        let defaultPosition = '';

        if (tokens.length === 1) {
          name = tokens[0];
        } else {
          const firstDigits = tokens[0].replace(/^#/, '');
          if (/^\d{1,3}$/.test(firstDigits)) {
            number = firstDigits;
            const lastToken = tokens[tokens.length - 1];
            if (tokens.length >= 3 && validPositions.has(lastToken)) {
              defaultPosition = lastToken;
              name = tokens.slice(1, -1).join(' ');
            } else {
              name = tokens.slice(1).join(' ');
            }
          } else {
            const lastToken = tokens[tokens.length - 1];
            if (tokens.length >= 2 && validPositions.has(lastToken)) {
              defaultPosition = lastToken;
              name = tokens.slice(0, -1).join(' ');
            } else {
              name = tokens.join(' ');
            }
          }
        }

        if (!name.trim()) return null;
        return {
          name: name.trim(),
          number,
          defaultPosition,
        };
      })
      .filter(
        (
          item
        ): item is { name: string; number: string; defaultPosition: string } =>
          item !== null
      );

    if (parsed.length === 0) return;
    onBatchAddPlayers(parsed);
    setBatchText('');
    setShowBatchInput(false);
  };

  const startEditing = (player: RosterPlayer) => {
    setEditingId(player.id);
    setEditName(player.name);
    setEditNumber(player.number);
    setEditPosition(player.defaultPosition ?? '');
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError(null);
  };

  const saveEditing = (id: string) => {
    const res = onUpdatePlayer(id, {
      name: editName,
      number: editNumber,
      defaultPosition: editPosition,
    });
    if (!res.ok) {
      setEditError(res.error || '更新失敗');
      return;
    }
    setEditingId(null);
    setEditError(null);
  };

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? roster.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.number.toLowerCase().includes(q) ||
            (p.defaultPosition ?? '').toLowerCase().includes(q)
        )
      : [...roster];

    if (sortBy === 'number') {
      list.sort((a, b) => {
        const numA = a.number.trim() === '' ? 9999 : Number(a.number);
        const numB = b.number.trim() === '' ? 9999 : Number(b.number);
        if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
          return numA - numB;
        }
        return a.name.localeCompare(b.name, 'zh-Hant');
      });
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
    }

    return list;
  }, [roster, searchQuery, sortBy]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Add & Import Players */}
      <div className="lg:col-span-5 space-y-4">
        <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <div>
            <h1 className="text-base font-bold text-slate-900">
              新增本隊球員
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              登錄後即可於「名單匯出」頁面直接透過選單安排先發打序與自動帶入背號
            </p>
          </div>

          <form onSubmit={handleSubmitNew} className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">
                球員姓名 <span className="text-rose-600">*</span>
              </span>
              <input
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="輸入球員姓名（例如：王小明）"
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">
                  背號
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  value={newNumber}
                  onChange={(e) => setNewNumber(e.target.value)}
                  placeholder="例如：07"
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white font-mono-tabular text-sm text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">
                  預設守備位置
                </span>
                <div className="relative">
                  <select
                    value={newPosition}
                    onChange={(e) => setNewPosition(e.target.value)}
                    className={`w-full h-11 pl-3 pr-8 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white appearance-none text-sm font-semibold focus:outline-none focus:border-[#1E3A8A] cursor-pointer ${
                      newPosition ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    <option value="">不指定</option>
                    {FIELDING_POSITIONS.map((pos) => (
                      <option
                        key={pos}
                        value={pos}
                        className="text-slate-900"
                      >
                        {pos}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                </div>
              </label>
            </div>

            {formError && (
              <p className="text-xs font-medium text-rose-600" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-blue-900 text-white text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>新增球員至名單</span>
            </button>
          </form>

          {/* Secondary Quick Import Actions */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            {unregisteredFromGamesCount > 0 && (
              <button
                type="button"
                onClick={onImportFromGames}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
              >
                <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  從歷史比賽帶入未登錄球員（{unregisteredFromGamesCount} 位）
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowBatchInput((prev) => !prev)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{showBatchInput ? '收合批次貼上' : '批次貼上多人名單'}</span>
            </button>

            {showBatchInput && (
              <div className="space-y-2 pt-1">
                <p className="text-xs text-slate-500">
                  每行一位球員，格式支援「姓名」或「背號 姓名」或「背號 姓名 守位」
                </p>
                <textarea
                  rows={5}
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                  placeholder={'07 王小明 遊\n12 陳大華 捕\n林志豪'}
                  className="w-full p-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1E3A8A] font-mono-tabular"
                />
                <button
                  type="button"
                  onClick={handleBatchSubmit}
                  disabled={!batchText.trim()}
                  className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    batchText.trim()
                      ? 'bg-slate-900 hover:bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  批次加入名單
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Right: Roster List */}
      <div className="lg:col-span-7">
        <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                本隊登錄名單
              </h2>
              <div className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                <span>{teamName || '我方球隊'}</span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>共 {roster.length} 位球員</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToLineupExport}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#1E3A8A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <span>前往安排先發打序</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋球員姓名、背號或守備位置..."
                aria-label="搜尋球員名單"
                className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div
              className="inline-flex items-center p-1 bg-slate-100 rounded-xl shrink-0"
              role="group"
              aria-label="排序方式"
            >
              {(
                [
                  { id: 'created', label: '登錄序' },
                  { id: 'number', label: '背號' },
                  { id: 'name', label: '姓名' },
                ] as { id: RosterSortBy; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    sortBy === opt.id
                      ? 'bg-white text-[#1E3A8A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* List */}
          {roster.length === 0 ? (
            <div className="py-10 text-center space-y-2 border-t border-slate-100">
              <p className="text-sm font-semibold text-slate-700">
                尚未登錄任何本隊球員
              </p>
              <p className="text-xs text-slate-500">
                請由左側表單新增球員，登錄後即可在「名單匯出」頁面直接透過下拉選單挑選先發打序
              </p>
            </div>
          ) : filteredRoster.length === 0 ? (
            <div className="py-10 text-center space-y-1 border-t border-slate-100">
              <p className="text-sm font-semibold text-slate-700">
                找不到符合「{searchQuery}」的球員
              </p>
              <p className="text-xs text-slate-500">
                請試著清除搜尋關鍵字或改以背號搜尋
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {filteredRoster.map((player) => {
                const isEditing = editingId === player.id;

                if (isEditing) {
                  return (
                    <li key={player.id} className="py-3 space-y-2">
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={3}
                          value={editNumber}
                          onChange={(e) => setEditNumber(e.target.value)}
                          placeholder="背號"
                          aria-label="編輯背號"
                          className="w-16 h-11 px-2 rounded-xl border border-slate-200 bg-slate-50 text-center font-mono-tabular text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#1E3A8A]"
                        />

                        <div className="relative w-24 shrink-0">
                          <select
                            value={editPosition}
                            onChange={(e) => setEditPosition(e.target.value)}
                            aria-label="編輯預設守備位置"
                            className={`w-full h-11 pl-2.5 pr-7 rounded-xl border border-slate-200 bg-slate-50 appearance-none text-sm font-semibold focus:bg-white focus:outline-none focus:border-[#1E3A8A] ${
                              editPosition ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            <option value="">守位</option>
                            {FIELDING_POSITIONS.map((pos) => (
                              <option
                                key={pos}
                                value={pos}
                                className="text-slate-900"
                              >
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
                          value={editName}
                          onChange={(e) => {
                            setEditName(e.target.value);
                            if (editError) setEditError(null);
                          }}
                          placeholder="球員姓名"
                          aria-label="編輯球員姓名"
                          className="flex-1 min-w-[120px] h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1E3A8A]"
                        />

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => saveEditing(player.id)}
                            aria-label="儲存變更"
                            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#1E3A8A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-blue-900"
                          >
                            <Check className="w-4 h-4" aria-hidden="true" />
                            <span>儲存</span>
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditing}
                            aria-label="取消編輯"
                            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      {editError && (
                        <p className="text-xs font-medium text-rose-600">
                          {editError}
                        </p>
                      )}
                    </li>
                  );
                }

                return (
                  <li
                    key={player.id}
                    className="py-2.5 flex items-center justify-between gap-3 min-h-[56px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-tabular text-sm font-bold text-[#1E3A8A] w-10 text-center shrink-0">
                        {player.number ? `#${player.number}` : '—'}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {player.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {player.defaultPosition
                            ? `預設守位：${player.defaultPosition}`
                            : '未指定預設守位'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditing(player)}
                        aria-label={`編輯 ${player.name}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-[#1E3A8A] hover:bg-slate-100 flex items-center justify-center transition-colors"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePlayer(player.id)}
                        aria-label={`刪除 ${player.name}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
