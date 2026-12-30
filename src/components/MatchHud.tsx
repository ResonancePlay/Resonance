import React from 'react';
import { Flame, ShieldAlert, Skull, Trophy, Zap } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  LossAction,
  type MatchState,
  WinConditionType,
} from '../shared/matchSystem';
import type { AppLocale, RoomSeat } from '../shared/protocol';

interface MatchHudProps {
  match: MatchState;
  seats: RoomSeat[];
  yourSeat: number;
  isSpectator?: boolean;
  compact?: boolean;
}

const COPY: Record<
  AppLocale,
  {
    scoreTargetBadge: (t: number) => string;
    lossCapBadge: (m: number) => string;
    singleRoundBadge: string;
    roundOf: (n: number) => string;
    pts: (cur: number, target: number) => string;
    strikes: (cur: number, max: number) => string;
    winsLabel: (n: number) => string;
    eliminated: string;
    tieBreakerBanner: string;
    roundEndTitle: (r: number) => string;
    matchEndTitle: string;
    overshootNote: string;
    botReplaceNote: string;
    forfeitNote: string;
    eliminateAction: string;
    endMatchAction: string;
    youTag: string;
    winnerTag: string;
    roundDelta: (d: number) => string;
    sittingOut: string;
  }
> = {
  en: {
    scoreTargetBadge: (t) => `First to ${t} pts`,
    lossCapBadge: (m) => `Strike Limit: ${m}`,
    singleRoundBadge: 'Single Round',
    roundOf: (n) => `Round ${n}`,
    pts: (cur, target) => `${cur} / ${target}`,
    strikes: (cur, max) => `Strikes: ${cur} / ${max}`,
    winsLabel: (n) => `${n}W`,
    eliminated: 'ELIMINATED',
    tieBreakerBanner: 'Sudden-Death Tie-Breaker Round!',
    roundEndTitle: (r) => `Round ${r} Complete`,
    matchEndTitle: 'Match Complete',
    overshootNote: 'Exceeding target wins immediately (≥)',
    botReplaceNote: 'Disconnect: Bot takeover',
    forfeitNote: 'Disconnect: Forfeit',
    eliminateAction: 'Eliminate player',
    endMatchAction: 'End match',
    youTag: 'You',
    winnerTag: 'Winner',
    roundDelta: (d) => `+${d}`,
    sittingOut: 'Watching round',
  },
  es: {
    scoreTargetBadge: (t) => `Primero a ${t} pts`,
    lossCapBadge: (m) => `Límite de faltas: ${m}`,
    singleRoundBadge: 'Ronda única',
    roundOf: (n) => `Ronda ${n}`,
    pts: (cur, target) => `${cur} / ${target}`,
    strikes: (cur, max) => `Faltas: ${cur} / ${max}`,
    winsLabel: (n) => `${n}V`,
    eliminated: 'ELIMINADO',
    tieBreakerBanner: '¡Ronda de desempate a muerte súbita!',
    roundEndTitle: (r) => `Ronda ${r} completada`,
    matchEndTitle: 'Partida finalizada',
    overshootNote: 'Superar la meta gana al instante (≥)',
    botReplaceNote: 'Desconexión: Bot reemplaza',
    forfeitNote: 'Desconexión: Abandono',
    eliminateAction: 'Eliminar jugador',
    endMatchAction: 'Terminar partida',
    youTag: 'Tú',
    winnerTag: 'Ganador',
    roundDelta: (d) => `+${d}`,
    sittingOut: 'Observando ronda',
  },
  ar: {
    scoreTargetBadge: (t) => `أول من يصل إلى ${t} نقطة`,
    lossCapBadge: (m) => `حد الخسارات: ${m}`,
    singleRoundBadge: 'جولة واحدة',
    roundOf: (n) => `الجولة ${n}`,
    pts: (cur, target) => `${cur} / ${target}`,
    strikes: (cur, max) => `الخسارات: ${cur} / ${max}`,
    winsLabel: (n) => `${n}ف`,
    eliminated: 'مُقصى',
    tieBreakerBanner: 'جولة فاصلة حاسمة لكسر التعادل!',
    roundEndTitle: (r) => `اكتملت الجولة ${r}`,
    matchEndTitle: 'انتهت المباراة',
    overshootNote: 'تجاوز الهدف يمنح الفوز فوراً (≥)',
    botReplaceNote: 'عند الانقطاع: استبدال ببوت',
    forfeitNote: 'عند الانقطاع: انسحاب',
    eliminateAction: 'إقصاء اللاعب',
    endMatchAction: 'إنهاء المباراة',
    youTag: 'أنت',
    winnerTag: 'الفائز',
    roundDelta: (d) => `+${d}`,
    sittingOut: 'يتابع الجولة',
  },
  pl: {
    scoreTargetBadge: (t) => `Do ${t} pkt`,
    lossCapBadge: (m) => `Limit porażek: ${m}`,
    singleRoundBadge: 'Jedna runda',
    roundOf: (n) => `Runda ${n}`,
    pts: (cur, target) => `${cur} / ${target}`,
    strikes: (cur, max) => `Porażki: ${cur} / ${max}`,
    winsLabel: (n) => `${n}Z`,
    eliminated: 'WYELIMINOWANY',
    tieBreakerBanner: 'Dogrywka o wszystko (nagła śmierć)!',
    roundEndTitle: (r) => `Koniec rundy ${r}`,
    matchEndTitle: 'Mecz zakończony',
    overshootNote: 'Przekroczenie celu daje wygraną (≥)',
    botReplaceNote: 'Rozłączenie: bot przejmuje',
    forfeitNote: 'Rozłączenie: walkower',
    eliminateAction: 'Eliminacja gracza',
    endMatchAction: 'Koniec meczu',
    youTag: 'Ty',
    winnerTag: 'Zwycięzca',
    roundDelta: (d) => `+${d}`,
    sittingOut: 'Ogląda rundę',
  },
};

export const MatchHud: React.FC<MatchHudProps> = ({
  match,
  seats,
  yourSeat,
  isSpectator = false,
  compact = false,
}) => {
  const { locale } = useLanguage();
  const copy = COPY[locale];
  const { config } = match;
  const isScoreTarget = config.matchMode === WinConditionType.SCORE_TARGET;
  const isLossCap = config.matchMode === WinConditionType.LOSS_CAP;
  const targetScore = config.targetScore ?? 100;
  const maxLosses = config.maxLosses ?? 3;

  const isSittingOut =
    !isSpectator &&
    yourSeat >= 0 &&
    (match.scoreboard[yourSeat]?.eliminated ||
      (match.phase === 'TIE_BREAKER' && !match.tieBreakerSeats.includes(yourSeat)));

  if (compact) {
    if (config.matchMode === WinConditionType.SINGLE_ROUND && match.phase === 'ACTIVE') {
      return null;
    }
    return (
      <div
        aria-label="Match scoreboard"
        className="shrink-0 rounded-xl bg-[#141921] border border-[#262F3B] px-2.5 py-1.5 flex items-center gap-2 overflow-x-auto text-[11px] tabular-nums"
      >
        <span className="inline-flex items-center gap-1 font-bold text-[#F8FAFC] shrink-0 whitespace-nowrap">
          {isScoreTarget ? (
            <Trophy className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
          ) : isLossCap ? (
            <ShieldAlert className="w-3.5 h-3.5 text-[#F87171]" aria-hidden="true" />
          ) : (
            <Zap className="w-3.5 h-3.5 text-[#2DC4B6]" aria-hidden="true" />
          )}
          <span>{copy.roundOf(match.roundNumber)}</span>
          {isScoreTarget && <span className="text-[#94A3B8]">· {targetScore}</span>}
          {isLossCap && <span className="text-[#94A3B8]">· {maxLosses}</span>}
        </span>

        {match.phase === 'TIE_BREAKER' && (
          <span className="px-1.5 py-0.5 rounded bg-[#E5A93B]/20 text-[#FDE68A] font-extrabold shrink-0 whitespace-nowrap">
            {copy.tieBreakerBanner}
          </span>
        )}

        {config.matchMode !== WinConditionType.SINGLE_ROUND && (
          <div className="flex items-center gap-1.5 ms-auto shrink-0">
            {seats.map((seat) => {
              const entry = match.scoreboard[seat.seatIndex];
              if (!entry) return null;
              const isYou = !isSpectator && seat.seatIndex === yourSeat;
              const isWinner = match.phase === 'MATCH_END' && match.winnerSeat === seat.seatIndex;
              return (
                <span
                  key={seat.id}
                  className={`px-2 py-0.5 rounded-lg border whitespace-nowrap ${
                    entry.eliminated
                      ? 'bg-[#11151B]/60 border-[#7F1D1D]/50 text-[#FCA5A5] opacity-70'
                      : isWinner
                        ? 'bg-[#E5A93B]/20 border-[#E5A93B] text-[#FDE68A] font-bold'
                        : isYou
                          ? 'bg-[#11151B] border-[#2DC4B6]/60 text-[#F1F5F9] font-semibold'
                          : 'bg-[#11151B] border-[#222B36] text-[#CBD5E1]'
                  }`}
                >
                  <span className="max-w-[68px] inline-block truncate align-bottom">
                    {isYou ? copy.youTag : seat.name}
                  </span>{' '}
                  {entry.eliminated
                    ? '✕'
                    : isScoreTarget
                      ? `${entry.score}/${targetScore}`
                      : `${entry.lossCount}/${maxLosses}`}
                </span>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-3 sm:p-3.5 space-y-2.5"
      aria-label="Match scoreboard"
    >
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-bold text-[#F8FAFC]">
          {isScoreTarget ? (
            <Trophy className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
          ) : isLossCap ? (
            <ShieldAlert className="w-4 h-4 text-[#F87171] shrink-0" aria-hidden="true" />
          ) : (
            <Zap className="w-4 h-4 text-[#2DC4B6] shrink-0" aria-hidden="true" />
          )}
          <span>
            {isScoreTarget
              ? copy.scoreTargetBadge(targetScore)
              : isLossCap
                ? copy.lossCapBadge(maxLosses)
                : copy.singleRoundBadge}
          </span>
          <span className="text-[#64748B]">·</span>
          <span className="text-[#94A3B8] tabular-nums">{copy.roundOf(match.roundNumber)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#94A3B8]">
          {isScoreTarget && <span>{copy.overshootNote}</span>}
          {isLossCap && (
            <span>
              {config.lossAction === LossAction.END_MATCH
                ? copy.endMatchAction
                : copy.eliminateAction}
            </span>
          )}
          <span>
            {config.disconnectPolicy === 'FORFEIT' ? copy.forfeitNote : copy.botReplaceNote}
          </span>
        </div>
      </div>

      {/* Special Phase Banner */}
      {match.phase === 'TIE_BREAKER' && (
        <div
          role="status"
          className="rounded-xl bg-[#E5A93B]/20 border border-[#E5A93B]/60 px-3 py-2 text-xs font-extrabold text-[#FDE68A] flex items-center gap-2"
        >
          <Flame className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
          <span>{copy.tieBreakerBanner}</span>
        </div>
      )}

      {(match.phase === 'ROUND_END' || match.phase === 'MATCH_END') &&
        match.lastRoundReason && (
          <div
            role="status"
            className={`rounded-xl border px-3 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
              match.phase === 'MATCH_END'
                ? 'bg-[#2DC4B6]/15 border-[#2DC4B6]/60 text-[#CCFBF1]'
                : 'bg-[#11151B] border-[#334155] text-[#E2E8F0]'
            }`}
          >
            <span className="font-bold">
              {match.phase === 'MATCH_END'
                ? copy.matchEndTitle
                : copy.roundEndTitle(match.roundNumber)}
            </span>
            <span className="text-[11px] opacity-90">{match.lastRoundReason}</span>
          </div>
        )}

      {/* Per-Player Progress Grid */}
      {config.matchMode !== WinConditionType.SINGLE_ROUND && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {seats.map((seat) => {
            const entry = match.scoreboard[seat.seatIndex];
            if (!entry) return null;
            const isWinner = match.phase === 'MATCH_END' && match.winnerSeat === seat.seatIndex;
            const isYou = !isSpectator && seat.seatIndex === yourSeat;
            const pct = isScoreTarget
              ? Math.min(100, Math.round((entry.score / Math.max(1, targetScore)) * 100))
              : 0;
            const strikesRatio = isLossCap
              ? Math.min(100, Math.round((entry.lossCount / Math.max(1, maxLosses)) * 100))
              : 0;
            const danger = isLossCap && entry.lossCount >= maxLosses - 1 && !entry.eliminated;

            return (
              <div
                key={seat.id}
                className={`rounded-xl border px-3 py-2 transition-colors ${
                  entry.eliminated
                    ? 'bg-[#11151B]/60 border-[#7F1D1D]/50 opacity-65'
                    : isWinner
                      ? 'bg-[#E5A93B]/15 border-[#E5A93B]'
                      : isYou
                        ? 'bg-[#11151B] border-[#2DC4B6]/60'
                        : 'bg-[#11151B] border-[#222B36]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 text-xs mb-1">
                  <div className="flex items-center gap-1 min-w-0">
                    {isWinner && (
                      <Trophy className="w-3.5 h-3.5 text-[#E5A93B] shrink-0" aria-hidden="true" />
                    )}
                    {entry.eliminated && (
                      <Skull className="w-3.5 h-3.5 text-[#F87171] shrink-0" aria-hidden="true" />
                    )}
                    <span className="font-bold text-[#F1F5F9] truncate">{seat.name}</span>
                    {isYou && (
                      <span className="text-[10px] text-[#6CE8DB] shrink-0">({copy.youTag})</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                    {entry.lastRoundDelta > 0 && (
                      <span className="text-[10px] font-extrabold text-[#4ADE80]">
                        {copy.roundDelta(entry.lastRoundDelta)}
                      </span>
                    )}
                    {entry.eliminated ? (
                      <span className="text-[10px] font-extrabold text-[#FCA5A5]">
                        {copy.eliminated}
                      </span>
                    ) : isWinner ? (
                      <span className="text-[10px] font-extrabold text-[#FDE68A]">
                        {copy.winnerTag}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#94A3B8]">
                        {copy.winsLabel(entry.roundsWon)}
                      </span>
                    )}
                  </div>
                </div>

                {isScoreTarget && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="font-extrabold text-[#F4C462]">
                        {copy.pts(entry.score, targetScore)}
                      </span>
                      <span className="text-[#64748B]">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#1E2530] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#E5A93B] to-[#FDE68A] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}

                {isLossCap && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span
                        className={`font-extrabold ${
                          entry.eliminated || danger ? 'text-[#FCA5A5]' : 'text-[#E2E8F0]'
                        }`}
                      >
                        {copy.strikes(entry.lossCount, maxLosses)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#1E2530] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          entry.eliminated
                            ? 'bg-[#991B1B]'
                            : danger
                              ? 'bg-[#EF4444]'
                              : 'bg-[#F97316]'
                        }`}
                        style={{ width: `${strikesRatio}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {isSittingOut && (
        <p className="text-[11px] text-[#FCA5A5] font-semibold">
          {copy.eliminated} · {copy.sittingOut}
        </p>
      )}
    </div>
  );
};
