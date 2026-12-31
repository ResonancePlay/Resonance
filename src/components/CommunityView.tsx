import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  MessageSquare,
  RefreshCw,
  Send,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  type DirectMessage,
  type FriendRequestItem,
  type FriendSummary,
  GAME_CATALOG,
  type LobbyMessage,
  type OnlineUser,
} from '../shared/protocol';
import { StandalonePage } from './StandalonePage';

interface CommunityViewProps {
  playerId: string;
  onlineUsers: OnlineUser[];
  friends: FriendSummary[];
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  lobbyMessages: LobbyMessage[];
  directMessages: DirectMessage[];
  canInviteToRoom: boolean;
  activeRoomCode: string | null;
  socialNotice: string | null;
  onRefresh: () => void;
  onSendFriendRequest: (targetId: string) => void;
  onRespondRequest: (fromId: string, accept: boolean) => void;
  onRemoveFriend: (targetId: string) => void;
  onInviteFriend: (targetId: string) => void;
  onSpectateRoom?: (roomCode: string) => void;
  onSendLobbyMessage: (text: string) => void;
  onSendDirectMessage: (toId: string, text: string) => void;
  onMessageUser?: (userId: string, userName: string) => void;
  onClearNotice: () => void;
  onBackToGames: () => void;
}

export const CommunityView: React.FC<CommunityViewProps> = ({
  playerId,
  onlineUsers,
  friends,
  incomingRequests,
  outgoingRequests,
  lobbyMessages,
  directMessages,
  canInviteToRoom,
  activeRoomCode,
  socialNotice,
  onRefresh,
  onSendFriendRequest,
  onRespondRequest,
  onRemoveFriend,
  onInviteFriend,
  onSpectateRoom,
  onSendLobbyMessage,
  onSendDirectMessage,
  onMessageUser,
  onClearNotice,
  onBackToGames,
}) => {
  const { locale, t } = useLanguage();
  const watchLabel =
    locale === 'ar'
      ? 'مشاهدة'
      : locale === 'pl'
        ? 'Oglądaj'
        : locale === 'es'
          ? 'Ver'
          : 'Watch';
  const spectatingStatus = (gameName: string) =>
    locale === 'ar'
      ? `يشاهد ${gameName}`
      : locale === 'pl'
        ? `Ogląda ${gameName}`
        : locale === 'es'
          ? `Viendo ${gameName}`
          : `Watching ${gameName}`;
  const [chatTarget, setChatTarget] = useState<'lobby' | string>('lobby');
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const msgEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const friendIds = useMemo(() => new Set(friends.map((f) => f.id)), [friends]);
  const outgoingIds = useMemo(() => new Set(outgoingRequests.map((r) => r.toId)), [outgoingRequests]);
  const incomingIds = useMemo(() => new Set(incomingRequests.map((r) => r.fromId)), [incomingRequests]);

  const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;
  const isUserOnline = (u: OnlineUser) => u.online !== false && u.status !== 'recent';

  const { onlineList, recentList, totalOnlineCount, totalRecentCount } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const allOnline: OnlineUser[] = [];
    const allRecent: OnlineUser[] = [];

    for (const u of onlineUsers) {
      if (isUserOnline(u)) {
        allOnline.push(u);
      } else {
        // Enforce 24h sliding window client-side too as time passes
        if (u.lastActiveAt && nowMs - u.lastActiveAt > RECENT_WINDOW_MS) continue;
        allRecent.push(u);
      }
    }

    const filteredOnline = allOnline
      .filter((u) => !q || u.name.toLowerCase().includes(q))
      .sort(
        (a, b) =>
          Number(a.id === playerId) - Number(b.id === playerId) || a.name.localeCompare(b.name)
      );

    const filteredRecent = allRecent
      .filter((u) => !q || u.name.toLowerCase().includes(q))
      .sort((a, b) => (b.lastActiveAt || 0) - (a.lastActiveAt || 0) || a.name.localeCompare(b.name));

    return {
      onlineList: filteredOnline,
      recentList: filteredRecent,
      totalOnlineCount: allOnline.length,
      totalRecentCount: allRecent.length,
    };
  }, [onlineUsers, search, playerId, nowMs]);

  const activeFriend = chatTarget !== 'lobby'
    ? friends.find((f) => f.id === chatTarget) || null
    : null;

  const activeThreadMessages = useMemo(() => {
    if (chatTarget === 'lobby') return [];
    return directMessages.filter(
      (m) =>
        (m.fromId === playerId && m.toId === chatTarget) ||
        (m.fromId === chatTarget && m.toId === playerId)
    );
  }, [chatTarget, directMessages, playerId]);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [lobbyMessages.length, activeThreadMessages.length, chatTarget]);

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    if (chatTarget === 'lobby') {
      onSendLobbyMessage(cleaned);
    } else {
      onSendDirectMessage(chatTarget, cleaned);
    }
    setDraft('');
  };

  const formatLastActive = (lastActiveAt?: number) => {
    if (!lastActiveAt || !Number.isFinite(lastActiveAt)) return t.activeRecently;
    const diffMs = Math.max(0, nowMs - lastActiveAt);
    const diffMins = Math.floor(diffMs / 60_000);
    if (diffMins < 1) return t.activeJustNow;
    if (diffMins < 60) return t.activeMinutesAgo(diffMins);
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return t.activeHoursAgo(diffHours);
    return t.activeRecently;
  };

  const describeStatus = (u: OnlineUser) => {
    if (!isUserOnline(u)) {
      return formatLastActive(u.lastActiveAt);
    }
    if (u.status === 'spectating' && u.gameType) {
      return `${t.onlineNow} · ${spectatingStatus(GAME_CATALOG[u.gameType].name)}`;
    }
    if (u.status === 'playing' && u.gameType) {
      return `${t.onlineNow} · ${t.statusPlaying(GAME_CATALOG[u.gameType].name, Boolean(u.inVoice))}`;
    }
    if (u.status === 'waiting' && u.gameType) {
      return `${t.onlineNow} · ${t.statusWaiting(GAME_CATALOG[u.gameType].name)}`;
    }
    return `${t.onlineNow} · ${t.statusInLobby}`;
  };

  const eyebrowParts = [
    t.onlineLabel(totalOnlineCount),
    ...(totalRecentCount > 0 ? [t.recentLabel(totalRecentCount)] : []),
    t.friendsCount(friends.length),
    ...(incomingRequests.length > 0 ? [t.pendingRequestsCount(incomingRequests.length)] : []),
  ];

  return (
    <StandalonePage
      title={t.communityTitle}
      subtitle={t.communitySubtitle}
      eyebrow={eyebrowParts.join(' · ')}
      icon={<Users className="w-5 h-5 text-[#2DC4B6]" aria-hidden="true" />}
      backLabel={t.backToGames}
      onBack={onBackToGames}
      maxWidthClass="max-w-6xl"
      headerAction={
        <button
          type="button"
          onClick={onRefresh}
          aria-label={t.refresh}
          className="min-h-[40px] px-3 rounded-xl bg-[#161B22] border border-[#262F3B] text-xs font-semibold text-[#CBD5E1] hover:text-[#F1F5F9] hover:bg-[#1E2530] flex items-center gap-1.5 whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{t.refresh}</span>
        </button>
      }
    >

      {socialNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#16272B] border border-[#2DC4B6]/40 px-4 py-3 text-sm text-[#E2E8F0]"
        >
          <span>{socialNotice}</span>
          <button
            type="button"
            onClick={onClearNotice}
            className="text-xs text-[#2DC4B6] hover:underline shrink-0"
          >
            {t.dismiss}
          </button>
        </div>
      )}

      <div className="mt-6 pb-24 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Friend Requests + Online Players + Friends List */}
        <div className="lg:col-span-6 space-y-5">
          {/* Incoming Friend Requests */}
          {incomingRequests.length > 0 && (
            <section
              aria-labelledby="incoming-requests-heading"
              className="rounded-2xl bg-[#161B22] border border-[#E5A93B]/60 p-4 sm:p-5"
            >
              <h2 id="incoming-requests-heading" className="text-sm font-bold text-[#E5A93B] mb-3">
                {t.friendRequestsTitle(incomingRequests.length)}
              </h2>
              <div className="space-y-2.5">
                {incomingRequests.map((req) => (
                  <div
                    key={req.fromId}
                    className="rounded-xl bg-[#11151B] border border-[#262F3B] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F8FAFC] truncate">
                        {req.fromName}
                      </div>
                      <div className="text-xs text-[#94A3B8]">{t.wantsFriend}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRespondRequest(req.fromId, true)}
                        aria-label={`${t.accept}: ${req.fromName}`}
                        className="min-h-[40px] px-3 rounded-lg bg-[#2DC4B6] text-[#081214] text-xs font-bold flex items-center gap-1 hover:bg-[#36D1C2]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {t.accept}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondRequest(req.fromId, false)}
                        aria-label={`${t.dismiss}: ${req.fromName}`}
                        className="min-w-[40px] min-h-[40px] rounded-lg bg-[#262F3B] text-[#CBD5E1] flex items-center justify-center hover:bg-[#334155]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Online & Recently Active (24h) Players Directory */}
          <section
            aria-labelledby="online-players-heading"
            className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 id="online-players-heading" className="text-base font-bold text-[#F8FAFC] font-display flex items-center gap-2">
                <Users className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
                {t.onlinePlayersTitle(totalOnlineCount + totalRecentCount)}
              </h2>
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchOnlinePlaceholder}
              aria-label={t.searchOnlinePlaceholder}
              className="w-full min-h-[44px] rounded-xl bg-[#11151B] border border-[#262F3B] px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60 mb-3"
            />

            <div className="space-y-4 max-h-96 overflow-y-auto pe-1">
              {onlineList.length === 0 && recentList.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-6 text-center">
                  {t.noMatchingPlayers}
                </p>
              ) : (
                <>
                  {onlineList.length > 0 && (
                    <div role="group" aria-labelledby="community-online-group-heading" className="space-y-2">
                      <h3
                        id="community-online-group-heading"
                        className="text-xs font-bold uppercase tracking-wider text-[#2DC4B6] px-1"
                      >
                        {t.onlineSectionTitle(onlineList.length)}
                      </h3>
                      <div role="list" aria-labelledby="community-online-group-heading" className="space-y-2">
                      {onlineList.map((u) => {
                        const isSelf = u.id === playerId;
                        const isFriend = friendIds.has(u.id);
                        const isOutgoing = outgoingIds.has(u.id);
                        const isIncoming = incomingIds.has(u.id);
                        const statusLabel = describeStatus(u);

                        return (
                          <div
                            key={u.id}
                            role="listitem"
                            className="rounded-xl bg-[#11151B] border border-[#222B36] px-3.5 py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                aria-hidden="true"
                                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                  u.status === 'playing'
                                    ? 'bg-[#E5A93B]'
                                    : u.status === 'waiting'
                                      ? 'bg-[#60A5FA]'
                                      : u.status === 'spectating'
                                        ? 'bg-[#A78BFA]'
                                        : 'bg-[#2DC4B6]'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[#F1F5F9] truncate">
                                  {u.name}
                                  {isSelf ? t.youTag : ''}
                                </div>
                                <div className="text-xs text-[#94A3B8] truncate">
                                  {statusLabel}
                                </div>
                              </div>
                            </div>

                            {!isSelf && (
                              <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onMessageUser) onMessageUser(u.id, u.name);
                                    else setChatTarget(u.id);
                                  }}
                                  aria-label={`${t.message}: ${u.name}`}
                                  className="min-h-[38px] px-3 rounded-lg bg-[#262F3B] text-xs font-semibold text-[#F1F5F9] hover:bg-[#334155] flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t.message}</span>
                                </button>
                                {onSpectateRoom && u.roomCode && u.roomCode !== activeRoomCode && u.status !== 'lobby' && (
                                  <button
                                    type="button"
                                    onClick={() => onSpectateRoom(u.roomCode!)}
                                    aria-label={`${watchLabel}: ${u.name}`}
                                    className="min-h-[38px] px-3 rounded-lg bg-[#2DC4B6] text-[#081214] text-xs font-bold hover:bg-[#36D1C2] flex items-center gap-1 whitespace-nowrap"
                                  >
                                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                    {watchLabel}
                                  </button>
                                )}
                                {canInviteToRoom && (
                                  <button
                                    type="button"
                                    onClick={() => onInviteFriend(u.id)}
                                    aria-label={`${t.invite}: ${u.name}`}
                                    className="min-h-[38px] px-3 rounded-lg bg-[#E5A93B] text-[#11151B] text-xs font-bold hover:bg-[#EEB651]"
                                  >
                                    {t.invite}
                                  </button>
                                )}
                                {isFriend ? null : isIncoming ? (
                                  <button
                                    type="button"
                                    onClick={() => onRespondRequest(u.id, true)}
                                    aria-label={`${t.accept}: ${u.name}`}
                                    className="min-h-[38px] px-3 rounded-lg bg-[#2DC4B6] text-[#081214] text-xs font-bold"
                                  >
                                    {t.accept}
                                  </button>
                                ) : isOutgoing ? (
                                  <span className="text-xs text-[#94A3B8] px-2">{t.requestSent}</span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onSendFriendRequest(u.id)}
                                    aria-label={`${t.addFriend}: ${u.name}`}
                                    className="min-h-[38px] px-3 rounded-lg bg-[#1C2430] border border-[#E5A93B]/50 text-[#F4C462] text-xs font-bold hover:bg-[#242F3F] flex items-center gap-1"
                                  >
                                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{t.addFriend}</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      </div>
                    </div>
                  )}

                  {recentList.length > 0 && (
                    <div role="group" aria-labelledby="community-recent-group-heading" className="space-y-2">
                      <h3
                        id="community-recent-group-heading"
                        className="text-xs font-bold uppercase tracking-wider text-[#94A3B8] px-1 pt-1"
                      >
                        {t.recentSectionTitle(recentList.length)}
                      </h3>
                      <div role="list" aria-labelledby="community-recent-group-heading" className="space-y-2">
                      {recentList.map((u) => {
                        const isSelf = u.id === playerId;
                        const isFriend = friendIds.has(u.id);
                        const isOutgoing = outgoingIds.has(u.id);
                        const isIncoming = incomingIds.has(u.id);
                        const statusLabel = formatLastActive(u.lastActiveAt);

                        return (
                          <div
                            key={u.id}
                            role="listitem"
                            className="rounded-xl bg-[#11151B]/80 border border-[#222B36] px-3.5 py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                aria-hidden="true"
                                className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#64748B]"
                              />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[#E2E8F0] truncate">
                                  {u.name}
                                  {isSelf ? t.youTag : ''}
                                </div>
                                <div className="text-xs text-[#94A3B8] truncate">
                                  {statusLabel}
                                </div>
                              </div>
                            </div>

                            {!isSelf && (
                              <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onMessageUser) onMessageUser(u.id, u.name);
                                    else setChatTarget(u.id);
                                  }}
                                  aria-label={`${t.message}: ${u.name}`}
                                  className="min-h-[38px] px-3 rounded-lg bg-[#262F3B] text-xs font-semibold text-[#F1F5F9] hover:bg-[#334155] flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t.message}</span>
                                </button>
                                {canInviteToRoom && (
                                  <button
                                    type="button"
                                    onClick={() => onInviteFriend(u.id)}
                                    aria-label={`${t.invite}: ${u.name}`}
                                    className="min-h-[38px] px-3 rounded-lg bg-[#E5A93B] text-[#11151B] text-xs font-bold hover:bg-[#EEB651]"
                                  >
                                    {t.invite}
                                  </button>
                                )}
                                {isFriend ? null : isIncoming ? (
                                  <button
                                    type="button"
                                    onClick={() => onRespondRequest(u.id, true)}
                                    aria-label={`${t.accept}: ${u.name}`}
                                    className="min-h-[38px] px-3 rounded-lg bg-[#2DC4B6] text-[#081214] text-xs font-bold"
                                  >
                                    {t.accept}
                                  </button>
                                ) : isOutgoing ? (
                                  <span className="text-xs text-[#94A3B8] px-2">{t.requestSent}</span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onSendFriendRequest(u.id)}
                                    aria-label={`${t.addFriend}: ${u.name}`}
                                    className="min-h-[38px] px-3 rounded-lg bg-[#1C2430] border border-[#E5A93B]/50 text-[#F4C462] text-xs font-bold hover:bg-[#242F3F] flex items-center gap-1"
                                  >
                                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>{t.addFriend}</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* Friends List */}
          <section
            aria-labelledby="friends-list-heading"
            className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-4 sm:p-5"
          >
            <h2 id="friends-list-heading" className="text-base font-bold text-[#F8FAFC] font-display mb-3">
              {t.friendsTitle(friends.length)}
            </h2>

            {friends.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-4">
                {t.noFriendsYet}
              </p>
            ) : (
              <div className="space-y-2">
                {friends.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl bg-[#11151B] border border-[#222B36] px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F1F5F9] truncate">{f.name}</div>
                      <div className="text-xs text-[#94A3B8]">
                        {f.online
                          ? f.status === 'spectating' && f.gameType
                            ? `${t.onlineNow} · ${spectatingStatus(GAME_CATALOG[f.gameType].name)}`
                            : f.status === 'playing' && f.gameType
                              ? `${t.onlineNow} · ${t.statusPlaying(GAME_CATALOG[f.gameType].name, false)}`
                              : f.status === 'waiting' && f.gameType
                                ? `${t.onlineNow} · ${t.statusWaiting(GAME_CATALOG[f.gameType].name)}`
                                : t.onlineNow
                          : f.lastActiveAt && nowMs - f.lastActiveAt <= RECENT_WINDOW_MS
                            ? formatLastActive(f.lastActiveAt)
                            : t.offlineLabel}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onSpectateRoom && f.online && f.roomCode && f.roomCode !== activeRoomCode && f.status !== 'lobby' && (
                        <button
                          type="button"
                          onClick={() => onSpectateRoom(f.roomCode!)}
                          aria-label={`${watchLabel}: ${f.name}`}
                          className="min-h-[38px] px-3 rounded-lg bg-[#2DC4B6] text-[#081214] text-xs font-bold hover:bg-[#36D1C2] flex items-center gap-1 whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          {watchLabel}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (onMessageUser) onMessageUser(f.id, f.name);
                          else setChatTarget(f.id);
                        }}
                        aria-label={`${t.message}: ${f.name}`}
                        className="min-h-[38px] px-3 rounded-lg bg-[#262F3B] text-xs font-semibold text-[#F1F5F9] hover:bg-[#334155]"
                      >
                        {t.message}
                      </button>
                      {canInviteToRoom && (f.online || (f.lastActiveAt && nowMs - f.lastActiveAt <= RECENT_WINDOW_MS)) && (
                        <button
                          type="button"
                          onClick={() => onInviteFriend(f.id)}
                          aria-label={`${t.invite}: ${f.name}`}
                          className="min-h-[38px] px-3 rounded-lg bg-[#E5A93B] text-[#11151B] text-xs font-bold"
                        >
                          {t.invite}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveFriend(f.id)}
                        aria-label={f.name}
                        className="min-w-[38px] min-h-[38px] rounded-lg text-[#94A3B8] hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/20 flex items-center justify-center"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Dedicated Communication Hub (Global Lounge & Friend DMs) */}
        <section
          aria-label={t.globalLoungeTitle}
          className="lg:col-span-6 rounded-2xl bg-[#161B22] border border-[#262F3B] p-4 sm:p-5 flex flex-col min-h-[460px]"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#222B36]">
            <div>
              <h2 className="text-base font-bold text-[#F8FAFC] font-display">
                {chatTarget === 'lobby'
                  ? t.globalLoungeTitle
                  : t.directChatTitle(activeFriend?.name || t.friendsTitle(1))}
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {chatTarget === 'lobby'
                  ? t.globalLoungeDesc
                  : activeFriend?.online
                    ? t.privateMessagesOnline
                    : t.privateMessages}
              </p>
            </div>
            {canInviteToRoom && activeRoomCode && (
              <span className="text-xs font-mono text-[#E5A93B] shrink-0">
                {t.roomCodeLabel(activeRoomCode)}
              </span>
            )}
          </div>

          {/* Conversation Switcher */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-3">
            <button
              type="button"
              onClick={() => setChatTarget('lobby')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold shrink-0 whitespace-nowrap transition-colors ${
                chatTarget === 'lobby'
                  ? 'bg-[#E5A93B] text-[#11151B]'
                  : 'bg-[#11151B] border border-[#262F3B] text-[#CBD5E1] hover:text-[#F1F5F9]'
              }`}
            >
              {t.globalLounge}
            </button>
            {friends.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setChatTarget(f.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold shrink-0 whitespace-nowrap transition-colors ${
                  chatTarget === f.id
                    ? 'bg-[#2DC4B6] text-[#081214]'
                    : 'bg-[#11151B] border border-[#262F3B] text-[#CBD5E1] hover:text-[#F1F5F9]'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>

          {/* Message Feed */}
          <div
            role="log"
            aria-live="polite"
            className="flex-1 max-h-[360px] overflow-y-auto space-y-2.5 pe-1 py-2"
          >
            {chatTarget === 'lobby' ? (
              lobbyMessages.length === 0 ? (
                <p className="text-xs text-[#64748B] py-16 text-center">
                  {t.emptyLoungePrompt}
                </p>
              ) : (
                lobbyMessages.map((m) => {
                  const isMine = m.senderId === playerId;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[11px] text-[#94A3B8] mb-0.5 px-1">
                        {isMine ? t.you : m.senderName}
                      </span>
                      <div
                        className={`max-w-[85%] rounded-xl px-3.5 py-2 text-sm break-words ${
                          isMine
                            ? 'bg-[#262F3B] text-[#F8FAFC]'
                            : 'bg-[#11151B] border border-[#222B36] text-[#E2E8F0]'
                        }`}
                      >
                        {m.translations?.[locale] || m.text}
                      </div>
                    </div>
                  );
                })
              )
            ) : activeThreadMessages.length === 0 ? (
              <p className="text-xs text-[#64748B] py-16 text-center">
                {t.emptyDmPrompt(activeFriend?.name || '')}
              </p>
            ) : (
              activeThreadMessages.map((m) => {
                const isMine = m.fromId === playerId;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[11px] text-[#94A3B8] mb-0.5 px-1">
                      {isMine ? t.you : m.fromName}
                    </span>
                    <div
                      className={`max-w-[85%] rounded-xl px-3.5 py-2 text-sm break-words ${
                        isMine
                          ? 'bg-[#1E3B3E] text-[#F8FAFC] border border-[#2DC4B6]/30'
                          : 'bg-[#11151B] border border-[#222B36] text-[#E2E8F0]'
                      }`}
                    >
                      {m.translations?.[locale] || m.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={msgEndRef} />
          </div>

          <form onSubmit={handleSubmitChat} className="mt-3 pt-3 border-t border-[#222B36] flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={240}
              placeholder={
                chatTarget === 'lobby'
                  ? t.msgLoungePlaceholder
                  : t.msgFriendPlaceholder(activeFriend?.name || '')
              }
              aria-label={t.writeMessage}
              className="flex-1 min-w-0 min-h-[46px] rounded-xl bg-[#11151B] border border-[#262F3B] px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label={t.send}
              className="min-w-[46px] min-h-[46px] rounded-xl bg-[#E5A93B] text-[#11151B] flex items-center justify-center hover:bg-[#EEB651] disabled:opacity-40 shrink-0"
            >
              <Send className="w-4 h-4 rtl:rotate-180" />
            </button>
          </form>
        </section>
      </div>
    </StandalonePage>
  );
};
