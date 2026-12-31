import React, { useEffect, useRef } from 'react';
import {
  DoorOpen,
  Download,
  Gamepad2,
  Plus,
  Users,
} from 'lucide-react';
import type { ConnectionState } from '../hooks/useMultiplayer';
import { useLanguage } from '../i18n/LanguageContext';
import { GAME_CATALOG, type GameType, type TableSummary } from '../shared/protocol';

export interface LocalStats {
  wins: number;
  losses: number;
  draws: number;
}

interface LobbyViewProps {
  playerName: string;
  onChangeName: (name: string) => void;
  connectionState: ConnectionState;
  onlineCount: number;
  tables: TableSummary[];
  pendingRequestsCount: number;
  isQueued: boolean;
  queuedGame: GameType;
  waitingCount: number;
  roomError: string | null;
  roomNotice: string | null;
  stats: LocalStats;
  isInstalled: boolean;
  onJoinQueue: (gameType: GameType) => void;
  onOpenCreateTable: () => void;
  onOpenJoinTable: () => void;
  onSelectGame?: (gameType: GameType) => void;
  onOpenCommunity: () => void;
  onOpenInstall: () => void;
  onClearError: () => void;
  onClearNotice: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  playerName,
  onChangeName,
  connectionState,
  onlineCount,
  tables,
  pendingRequestsCount,
  roomError,
  roomNotice,
  stats,
  isInstalled,
  onOpenCreateTable,
  onOpenJoinTable,
  onSelectGame,
  onOpenCommunity,
  onOpenInstall,
  onClearError,
  onClearNotice,
}) => {
  const { locale, t } = useLanguage();
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const frame = window.requestAnimationFrame(() => {
      headingRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const openTablesCount = tables.filter(
    (tb) => tb.status === 'waiting' && tb.playerCount < tb.maxPlayers
  ).length;

  const copy =
    locale === 'ar'
      ? {
          createBtn: 'إنشاء طاولة',
          createDesc: 'اختر اللعبة وأنشئ طاولتك الخاصة أو العب ضد البوتات.',
          joinBtn:
            openTablesCount > 0
              ? `الانضمام إلى طاولة (${openTablesCount})`
              : 'الانضمام إلى طاولة',
          joinDesc:
            openTablesCount > 0
              ? `توجد ${openTablesCount} طاولات مفتوحة للانضمام الآن.`
              : 'تصفح الطاولات التي أنشأها اللاعبون الآخرون.',
        }
      : locale === 'pl'
        ? {
            createBtn: 'Utwórz stół',
            createDesc: 'Wybierz grę i otwórz własny stół albo zagraj z botami.',
            joinBtn:
              openTablesCount > 0
                ? `Dołącz do stołu (${openTablesCount})`
                : 'Dołącz do stołu',
            joinDesc:
              openTablesCount > 0
                ? `Otwarte stoły czekające na graczy: ${openTablesCount}.`
                : 'Przeglądaj tylko stoły utworzone przez innych graczy.',
          }
        : locale === 'es'
          ? {
              createBtn: 'Crear una mesa',
              createDesc: 'Elige un juego y abre una nueva mesa, o practica contra bots.',
              joinBtn:
                openTablesCount > 0
                  ? `Unirse a una mesa (${openTablesCount})`
                  : 'Unirse a una mesa',
              joinDesc:
                openTablesCount > 0
                  ? `Hay ${openTablesCount} ${openTablesCount === 1 ? 'mesa abierta' : 'mesas abiertas'} esperando jugadores.`
                  : 'Explora las mesas creadas por otros jugadores.',
            }
          : {
              createBtn: 'Create a Table',
              createDesc: 'Choose a game and open a new table, or practice against bots.',
              joinBtn:
                openTablesCount > 0
                  ? `Join a Table (${openTablesCount})`
                  : 'Join a Table',
              joinDesc:
                openTablesCount > 0
                  ? `${openTablesCount} open ${openTablesCount === 1 ? 'table is' : 'tables are'} waiting for players.`
                  : 'Browse tables created by other players.',
            };

  const browseTitle =
    locale === 'ar'
      ? 'تصفح الألعاب'
      : locale === 'pl'
        ? 'Przeglądaj gry'
        : locale === 'es'
          ? 'Explorar juegos'
          : 'Browse Games';
  const playersWord =
    locale === 'ar'
      ? 'لاعبين'
      : locale === 'pl'
        ? 'graczy'
        : locale === 'es'
          ? 'jug.'
          : 'players';
  const gameList = Object.values(GAME_CATALOG);

  return (
    <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-24 space-y-6">
      {/* Clean Resonance Hero — no games listed on homepage */}
      <section className="rounded-3xl bg-gradient-to-br from-[#1A2029] via-[#151A22] to-[#11151C] border border-[#262F3B] p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC] leading-[1.1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] rounded-md"
            >
              {t.heroTitle}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              {t.heroSubtitle}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#94A3B8] tabular-nums">
              <span>
                {connectionState === 'online'
                  ? t.playersOnline(onlineCount)
                  : connectionState === 'offline'
                    ? t.offlineMode
                    : t.connectingLobby}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.screenReaderReady}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCommunity}
            className="min-h-[44px] px-4 rounded-xl bg-[#11151B] border border-[#2C3746] text-xs font-semibold text-white hover:bg-[#1E2530] flex items-center gap-2 shrink-0 whitespace-nowrap"
          >
            <Users className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
            <span>{t.onlinePlayersBtn(onlineCount, pendingRequestsCount)}</span>
          </button>
        </div>
      </section>

      {/* Notices & Errors */}
      {roomNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl bg-[#161B22] border border-[#262F3B] px-4 py-3 text-sm text-[#CBD5E1]"
        >
          <span>{roomNotice}</span>
          <button
            type="button"
            onClick={onClearNotice}
            className="text-xs text-[#E5A93B] hover:underline whitespace-nowrap shrink-0"
          >
            {t.dismiss}
          </button>
        </div>
      )}

      {roomError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl bg-[#7F1D1D]/25 border border-[#EF4444]/35 px-4 py-3 text-sm text-[#FCA5A5]"
        >
          <span>{roomError}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-xs text-[#F8FAFC] hover:underline whitespace-nowrap shrink-0"
          >
            {t.dismiss}
          </button>
        </div>
      )}

      {/* Primary Two-Action Homepage: Create a Table OR Join a Table */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onOpenCreateTable}
          className="group rounded-2xl bg-[#161B22] border-2 border-[#E5A93B]/60 hover:border-[#E5A93B] p-6 text-start transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] flex flex-col justify-between gap-5 shadow-lg"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#E5A93B]/15 border border-[#E5A93B]/40 flex items-center justify-center">
            <Plus className="w-6 h-6 text-[#E5A93B]" aria-hidden="true" />
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold text-[#F8FAFC]">
              {copy.createBtn}
            </div>
            <p className="mt-1.5 text-sm text-[#94A3B8] leading-relaxed">
              {copy.createDesc}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenJoinTable}
          className="group rounded-2xl bg-[#161B22] border-2 border-[#2DC4B6]/60 hover:border-[#2DC4B6] p-6 text-start transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DC4B6] flex flex-col justify-between gap-5 shadow-lg"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#2DC4B6]/15 border border-[#2DC4B6]/40 flex items-center justify-center">
            <DoorOpen className="w-6 h-6 text-[#2DC4B6]" aria-hidden="true" />
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold text-[#F8FAFC]">
              {copy.joinBtn}
            </div>
            <p className="mt-1.5 text-sm text-[#94A3B8] leading-relaxed">
              {copy.joinDesc}
            </p>
          </div>
        </button>
      </div>

      {/* Browse & Select Games */}
      <section aria-labelledby="browse-games-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="browse-games-heading"
            className="font-display text-lg font-extrabold text-[#F8FAFC] flex items-center gap-2"
          >
            <Gamepad2 className="w-5 h-5 text-[#E5A93B]" aria-hidden="true" />
            <span>{browseTitle}</span>
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {gameList.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => {
                if (onSelectGame) onSelectGame(game.id);
                else onOpenCreateTable();
              }}
              className="rounded-2xl bg-[#161B22] border border-[#262F3B] hover:border-[#E5A93B]/65 p-3.5 text-start flex flex-col justify-between gap-2 transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B]"
            >
              <div className="text-sm font-bold text-[#F8FAFC] leading-tight">
                {game.name}
              </div>
              <div className="text-[11px] font-medium text-[#94A3B8] tabular-nums">
                {game.minPlayers === game.maxPlayers
                  ? `${game.minPlayers} ${playersWord}`
                  : `${game.minPlayers}–${game.maxPlayers} ${playersWord}`}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Compact Nickname & Stats Card */}
      <section className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex-1 min-w-0">
          <label
            htmlFor="player-name-input"
            className="block text-sm font-semibold text-[#F1F5F9]"
          >
            {t.yourPlayerName}
          </label>
          <input
            id="player-name-input"
            type="text"
            value={playerName}
            maxLength={24}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder={t.enterYourName}
            className="mt-2 w-full sm:max-w-xs min-h-[44px] rounded-xl bg-[#11151B] border border-[#262F3B] px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
          />
        </div>

        <div className="grid grid-cols-3 gap-6 text-center shrink-0">
          <div>
            <div className="text-xl font-bold text-[#E5A93B] font-display tabular-nums">
              {stats.wins}
            </div>
            <div className="text-xs text-[#94A3B8]">{t.wins}</div>
          </div>
          <div>
            <div className="text-xl font-bold text-[#CBD5E1] font-display tabular-nums">
              {stats.draws}
            </div>
            <div className="text-xs text-[#94A3B8]">{t.draws}</div>
          </div>
          <div>
            <div className="text-xl font-bold text-[#2DC4B6] font-display tabular-nums">
              {stats.losses}
            </div>
            <div className="text-xs text-[#94A3B8]">{t.losses}</div>
          </div>
        </div>
      </section>

      {!isInstalled && (
        <button
          type="button"
          onClick={onOpenInstall}
          className="w-full rounded-2xl bg-[#161B22] border border-[#262F3B] hover:border-[#E5A93B]/50 p-4 flex items-center justify-between gap-4 text-start transition-colors"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Resonance icon"
              className="w-11 h-11 rounded-xl border border-[#262F3B] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#F1F5F9] truncate">
                {t.installCardTitle}
              </div>
              <div className="text-xs text-[#94A3B8] truncate">
                {t.installCardDesc}
              </div>
            </div>
          </div>
          <span className="min-h-[38px] px-3.5 rounded-xl bg-[#1E2530] text-[#E5A93B] text-xs font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {t.install}
          </span>
        </button>
      )}
    </main>
  );
};
