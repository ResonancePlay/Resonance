import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  MessageCircle,
  Send,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  AppLocale,
  DirectMessage,
  FriendRequestItem,
  FriendSummary,
  OnlineUser,
} from '../shared/protocol';

interface MessagesViewProps {
  playerId: string;
  friends: FriendSummary[];
  onlineUsers: OnlineUser[];
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  directMessages: DirectMessage[];
  lastReadByPeer: Record<string, number>;
  selectedPeerId: string | null;
  selectedPeerName: string | null;
  socialNotice: string | null;
  onSelectPeer: (peerId: string | null, peerName?: string | null) => void;
  onMarkThreadRead: (peerId: string) => void;
  onSendDirectMessage: (toId: string, text: string) => void;
  onRespondRequest: (fromId: string, accept: boolean) => void;
  onClearNotice: () => void;
  onOpenCommunity: () => void;
}

type InboxSection = 'dms' | 'requests';

const COPY: Record<
  AppLocale,
  {
    title: string;
    subtitle: string;
    dmsTab: (unread: number) => string;
    requestsTab: (count: number) => string;
    noConversations: string;
    browseCommunity: string;
    startConversation: (name: string) => string;
    noMessagesYet: (name: string) => string;
    online: string;
    offline: string;
    you: string;
    unreadLabel: (n: number) => string;
    messagePlaceholder: (name: string) => string;
    send: string;
    backToInbox: string;
    incomingTitle: (n: number) => string;
    outgoingTitle: (n: number) => string;
    noIncoming: string;
    wantsFriend: string;
    accept: string;
    decline: string;
    pendingSent: string;
    dismiss: string;
  }
> = {
  en: {
    title: 'Messages',
    subtitle: 'Private conversations and pending friend requests.',
    dmsTab: (u) => (u > 0 ? `Direct Messages (${u})` : 'Direct Messages'),
    requestsTab: (c) => (c > 0 ? `Friend Requests (${c})` : 'Friend Requests'),
    noConversations: 'No direct conversations yet. Message a player from Community to start chatting.',
    browseCommunity: 'Browse Community',
    startConversation: (n) => `Direct message with ${n}`,
    noMessagesYet: (n) => `Say hello to ${n}!`,
    online: 'Online',
    offline: 'Offline',
    you: 'You',
    unreadLabel: (n) => `${n} unread`,
    messagePlaceholder: (n) => `Message ${n}...`,
    send: 'Send',
    backToInbox: 'Back to conversations',
    incomingTitle: (n) => `Incoming Requests (${n})`,
    outgoingTitle: (n) => `Sent Requests (${n})`,
    noIncoming: 'No pending friend requests right now.',
    wantsFriend: 'Sent you a friend request',
    accept: 'Accept',
    decline: 'Decline',
    pendingSent: 'Pending',
    dismiss: 'Dismiss',
  },
  es: {
    title: 'Mensajes',
    subtitle: 'Conversaciones privadas y solicitudes de amistad pendientes.',
    dmsTab: (u) => (u > 0 ? `Mensajes directos (${u})` : 'Mensajes directos'),
    requestsTab: (c) => (c > 0 ? `Solicitudes (${c})` : 'Solicitudes'),
    noConversations: 'Aún no tienes conversaciones. Envía un mensaje desde Comunidad.',
    browseCommunity: 'Ir a Comunidad',
    startConversation: (n) => `Mensaje directo con ${n}`,
    noMessagesYet: (n) => `¡Saluda a ${n}!`,
    online: 'En línea',
    offline: 'Desconectado',
    you: 'Tú',
    unreadLabel: (n) => `${n} sin leer`,
    messagePlaceholder: (n) => `Escribe a ${n}...`,
    send: 'Enviar',
    backToInbox: 'Volver a conversaciones',
    incomingTitle: (n) => `Solicitudes recibidas (${n})`,
    outgoingTitle: (n) => `Solicitudes enviadas (${n})`,
    noIncoming: 'No tienes solicitudes de amistad pendientes.',
    wantsFriend: 'Te envió una solicitud de amistad',
    accept: 'Aceptar',
    decline: 'Rechazar',
    pendingSent: 'Pendiente',
    dismiss: 'Cerrar',
  },
  ar: {
    title: 'الرسائل',
    subtitle: 'المحادثات الخاصة وطلبات الصداقة المعلّقة.',
    dmsTab: (u) => (u > 0 ? `الرسائل المباشرة (${u})` : 'الرسائل المباشرة'),
    requestsTab: (c) => (c > 0 ? `طلبات الصداقة (${c})` : 'طلبات الصداقة'),
    noConversations: 'لا توجد محادثات بعد. راسل أي لاعب من المجتمع لبدء الدردشة.',
    browseCommunity: 'تصفح المجتمع',
    startConversation: (n) => `محادثة خاصة مع ${n}`,
    noMessagesYet: (n) => `ابدأ المحادثة مع ${n}!`,
    online: 'متصل',
    offline: 'غير متصل',
    you: 'أنت',
    unreadLabel: (n) => `${n} غير مقروء`,
    messagePlaceholder: (n) => `اكتب رسالة إلى ${n}...`,
    send: 'إرسال',
    backToInbox: 'العودة إلى المحادثات',
    incomingTitle: (n) => `الطلبات الواردة (${n})`,
    outgoingTitle: (n) => `الطلبات المرسلة (${n})`,
    noIncoming: 'لا توجد طلبات صداقة معلّقة حالياً.',
    wantsFriend: 'أرسل لك طلب صداقة',
    accept: 'قبول',
    decline: 'رفض',
    pendingSent: 'قيد الانتظار',
    dismiss: 'إغلاق',
  },
  pl: {
    title: 'Wiadomości',
    subtitle: 'Prywatne rozmowy i oczekujące zaproszenia do znajomych.',
    dmsTab: (u) => (u > 0 ? `Wiadomości (${u})` : 'Wiadomości'),
    requestsTab: (c) => (c > 0 ? `Zaproszenia (${c})` : 'Zaproszenia'),
    noConversations: 'Brak rozmów. Napisz do gracza w zakładce Społeczność.',
    browseCommunity: 'Otwórz Społeczność',
    startConversation: (n) => `Rozmowa z ${n}`,
    noMessagesYet: (n) => `Przywitaj się z ${n}!`,
    online: 'Online',
    offline: 'Offline',
    you: 'Ty',
    unreadLabel: (n) => `${n} nieprzeczyt.`,
    messagePlaceholder: (n) => `Napisz do ${n}...`,
    send: 'Wyślij',
    backToInbox: 'Wróć do rozmów',
    incomingTitle: (n) => `Oczekujące zaproszenia (${n})`,
    outgoingTitle: (n) => `Wysłane zaproszenia (${n})`,
    noIncoming: 'Brak oczekujących zaproszeń do znajomych.',
    wantsFriend: 'Wysłał Ci zaproszenie do znajomych',
    accept: 'Akceptuj',
    decline: 'Odrzuć',
    pendingSent: 'Oczekuje',
    dismiss: 'Zamknij',
  },
};

export const MessagesView: React.FC<MessagesViewProps> = ({
  playerId,
  friends,
  onlineUsers,
  incomingRequests,
  outgoingRequests,
  directMessages,
  lastReadByPeer,
  selectedPeerId,
  selectedPeerName,
  socialNotice,
  onSelectPeer,
  onMarkThreadRead,
  onSendDirectMessage,
  onRespondRequest,
  onClearNotice,
  onOpenCommunity,
}) => {
  const { locale } = useLanguage();
  const c = COPY[locale];
  const [section, setSection] = useState<InboxSection>('dms');
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    headingRef.current?.focus();
  }, []);

  // Build unified conversation list from friends, DM history, and currently selected peer
  const conversations = useMemo(() => {
    const map = new Map<
      string,
      {
        peerId: string;
        name: string;
        online: boolean;
        lastMessage: DirectMessage | null;
        unreadCount: number;
      }
    >();

    const onlineMap = new Map(onlineUsers.map((u) => [u.id, u]));
    const isConnected = (u?: OnlineUser | null) =>
      Boolean(u && u.online !== false && u.status !== 'recent');

    for (const f of friends) {
      map.set(f.id, {
        peerId: f.id,
        name: f.name,
        online: Boolean(f.online || isConnected(onlineMap.get(f.id))),
        lastMessage: null,
        unreadCount: 0,
      });
    }

    for (const m of directMessages) {
      const peerId = m.fromId === playerId ? m.toId : m.fromId;
      if (!peerId || peerId === playerId) continue;
      const peerOnline = onlineMap.get(peerId);
      const fallbackName =
        m.fromId === peerId ? m.fromName : peerOnline?.name || 'Player';
      const existing = map.get(peerId) || {
        peerId,
        name: fallbackName,
        online: isConnected(peerOnline),
        lastMessage: null,
        unreadCount: 0,
      };
      if (m.fromId === peerId && m.fromName) existing.name = m.fromName;
      if (!existing.lastMessage || m.timestamp >= existing.lastMessage.timestamp) {
        existing.lastMessage = m;
      }
      if (m.fromId !== playerId && m.timestamp > (lastReadByPeer[peerId] || 0)) {
        existing.unreadCount += 1;
      }
      map.set(peerId, existing);
    }

    if (selectedPeerId && selectedPeerId !== playerId && !map.has(selectedPeerId)) {
      const online = onlineMap.get(selectedPeerId);
      map.set(selectedPeerId, {
        peerId: selectedPeerId,
        name: selectedPeerName || online?.name || 'Player',
        online: isConnected(online),
        lastMessage: null,
        unreadCount: 0,
      });
    }

    return Array.from(map.values()).sort((a, b) => {
      const ta = a.lastMessage?.timestamp || 0;
      const tb = b.lastMessage?.timestamp || 0;
      if (tb !== ta) return tb - ta;
      return Number(b.online) - Number(a.online) || a.name.localeCompare(b.name);
    });
  }, [friends, onlineUsers, directMessages, playerId, lastReadByPeer, selectedPeerId, selectedPeerName]);

  const totalUnread = useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.unreadCount, 0),
    [conversations]
  );

  // If user jumped here to message a specific peer, ensure we're on the DMs section
  useEffect(() => {
    if (selectedPeerId) {
      setSection('dms');
      onMarkThreadRead(selectedPeerId);
    }
  }, [selectedPeerId, onMarkThreadRead]);

  const activeConversation = selectedPeerId
    ? conversations.find((conv) => conv.peerId === selectedPeerId) || null
    : null;

  const threadMessages = useMemo(() => {
    if (!selectedPeerId) return [];
    return directMessages
      .filter(
        (m) =>
          (m.fromId === playerId && m.toId === selectedPeerId) ||
          (m.fromId === selectedPeerId && m.toId === playerId)
      )
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [directMessages, playerId, selectedPeerId]);

  useEffect(() => {
    if (selectedPeerId && threadMessages.length > 0) {
      onMarkThreadRead(selectedPeerId);
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [selectedPeerId, threadMessages.length, onMarkThreadRead]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || !selectedPeerId) return;
    onSendDirectMessage(selectedPeerId, cleaned);
    setDraft('');
  };

  return (
    <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24 space-y-5">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] rounded-md"
          >
            <MessageCircle className="w-6 h-6 text-[#2DC4B6]" aria-hidden="true" />
            <span>{c.title}</span>
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">{c.subtitle}</p>
        </div>

        {/* Sub-section Switcher */}
        <div
          role="tablist"
          aria-label={c.title}
          className="grid grid-cols-2 p-1 rounded-xl bg-[#161B22] border border-[#262F3B] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'dms'}
            onClick={() => setSection('dms')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              section === 'dms'
                ? 'bg-[#2DC4B6] text-[#081214]'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            {c.dmsTab(totalUnread)}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'requests'}
            onClick={() => setSection('requests')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              section === 'requests'
                ? 'bg-[#E5A93B] text-[#11151B]'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            {c.requestsTab(incomingRequests.length)}
          </button>
        </div>
      </header>

      {socialNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl bg-[#16272B] border border-[#2DC4B6]/40 px-4 py-3 text-sm text-[#E2E8F0]"
        >
          <span>{socialNotice}</span>
          <button
            type="button"
            onClick={onClearNotice}
            className="text-xs text-[#2DC4B6] hover:underline shrink-0"
          >
            {c.dismiss}
          </button>
        </div>
      )}

      {section === 'dms' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Conversation List */}
          <section
            aria-label={c.dmsTab(totalUnread)}
            className={`lg:col-span-5 rounded-2xl bg-[#161B22] border border-[#262F3B] p-3.5 space-y-2 ${
              selectedPeerId ? 'hidden lg:block' : 'block'
            }`}
          >
            {conversations.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-3">
                <p className="text-sm text-[#94A3B8] leading-relaxed">{c.noConversations}</p>
                <button
                  type="button"
                  onClick={onOpenCommunity}
                  className="min-h-[42px] px-4 rounded-xl bg-[#2DC4B6] text-[#081214] text-xs font-bold hover:bg-[#36D1C2]"
                >
                  {c.browseCommunity}
                </button>
              </div>
            ) : (
              conversations.map((conv) => {
                const selected = conv.peerId === selectedPeerId;
                const previewText = conv.lastMessage
                  ? conv.lastMessage.translations?.[locale] || conv.lastMessage.text
                  : c.noMessagesYet(conv.name);
                return (
                  <button
                    key={conv.peerId}
                    type="button"
                    onClick={() => onSelectPeer(conv.peerId, conv.name)}
                    aria-current={selected ? 'true' : undefined}
                    className={`w-full text-start rounded-xl p-3 border flex items-center gap-3 transition-colors ${
                      selected
                        ? 'bg-[#1B252E] border-[#2DC4B6]'
                        : 'bg-[#11151B] border-[#222B36] hover:border-[#334155]'
                    }`}
                  >
                    <div className="relative shrink-0 w-10 h-10 rounded-full bg-[#222B36] border border-[#2C3746] flex items-center justify-center text-sm font-bold text-[#F8FAFC]">
                      {conv.name.slice(0, 1).toUpperCase()}
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-0 end-0 w-3 h-3 rounded-full border-2 border-[#11151B] ${
                          conv.online ? 'bg-[#2DC4B6]' : 'bg-[#64748B]'
                        }`}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#F8FAFC] truncate">
                          {conv.name}
                        </span>
                        {conv.unreadCount > 0 && (
                          <span
                            aria-label={c.unreadLabel(conv.unreadCount)}
                            className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#E05252] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums shrink-0"
                          >
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#94A3B8] truncate mt-0.5">{previewText}</p>
                    </div>
                  </button>
                );
              })
            )}
          </section>

          {/* Active Conversation Thread */}
          <section
            aria-label={
              activeConversation
                ? c.startConversation(activeConversation.name)
                : c.dmsTab(totalUnread)
            }
            className={`lg:col-span-7 rounded-2xl bg-[#161B22] border border-[#262F3B] p-4 flex flex-col min-h-[420px] ${
              !selectedPeerId ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {activeConversation ? (
              <>
                <div className="flex items-center gap-3 pb-3 border-b border-[#222B36]">
                  <button
                    type="button"
                    onClick={() => onSelectPeer(null)}
                    aria-label={c.backToInbox}
                    className="lg:hidden min-w-[38px] min-h-[38px] rounded-lg bg-[#11151B] border border-[#262F3B] flex items-center justify-center text-[#CBD5E1]"
                  >
                    <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#F8FAFC] truncate">
                      {activeConversation.name}
                    </h2>
                    <p className="text-xs text-[#94A3B8] flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-full ${
                          activeConversation.online ? 'bg-[#2DC4B6]' : 'bg-[#64748B]'
                        }`}
                      />
                      <span>{activeConversation.online ? c.online : c.offline}</span>
                    </p>
                  </div>
                </div>

                <div
                  role="log"
                  aria-live="polite"
                  className="flex-1 max-h-[360px] overflow-y-auto py-3 space-y-2.5 pe-1"
                >
                  {threadMessages.length === 0 ? (
                    <p className="text-sm text-[#64748B] py-16 text-center">
                      {c.noMessagesYet(activeConversation.name)}
                    </p>
                  ) : (
                    threadMessages.map((m) => {
                      const mine = m.fromId === playerId;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                        >
                          <span className="text-[11px] text-[#94A3B8] mb-0.5 px-1">
                            {mine ? c.you : m.fromName}
                          </span>
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm break-words ${
                              mine
                                ? 'bg-[#1E3B3E] text-[#F8FAFC] border border-[#2DC4B6]/35'
                                : 'bg-[#11151B] border border-[#262F3B] text-[#E2E8F0]'
                            }`}
                          >
                            {m.translations?.[locale] || m.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={endRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="pt-3 border-t border-[#222B36] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={240}
                    placeholder={c.messagePlaceholder(activeConversation.name)}
                    aria-label={c.messagePlaceholder(activeConversation.name)}
                    className="flex-1 min-w-0 min-h-[46px] rounded-xl bg-[#11151B] border border-[#262F3B] px-3.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#2DC4B6]/60"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    aria-label={c.send}
                    className="min-w-[46px] min-h-[46px] rounded-xl bg-[#E5A93B] text-[#11151B] flex items-center justify-center hover:bg-[#EEB651] disabled:opacity-40 shrink-0"
                  >
                    <Send className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2">
                <MessageCircle className="w-10 h-10 text-[#334155]" aria-hidden="true" />
                <p className="text-sm text-[#94A3B8] max-w-xs">{c.noConversations}</p>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Friend Requests Tab */
        <div className="space-y-4">
          <section
            aria-labelledby="inbox-incoming-heading"
            className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-4 sm:p-5 space-y-3"
          >
            <h2
              id="inbox-incoming-heading"
              className="text-base font-bold text-[#E5A93B] font-display flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>{c.incomingTitle(incomingRequests.length)}</span>
            </h2>

            {incomingRequests.length === 0 ? (
              <p className="text-sm text-[#94A3B8] py-6 text-center">{c.noIncoming}</p>
            ) : (
              <div className="space-y-2.5">
                {incomingRequests.map((req) => (
                  <div
                    key={req.fromId}
                    className="rounded-xl bg-[#11151B] border border-[#262F3B] p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F8FAFC] truncate">
                        {req.fromName}
                      </div>
                      <div className="text-xs text-[#94A3B8]">{c.wantsFriend}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRespondRequest(req.fromId, true)}
                        aria-label={`${c.accept}: ${req.fromName}`}
                        className="min-h-[42px] px-4 rounded-xl bg-[#2DC4B6] text-[#081214] text-xs font-bold flex items-center gap-1.5 hover:bg-[#36D1C2]"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>{c.accept}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondRequest(req.fromId, false)}
                        aria-label={`${c.decline}: ${req.fromName}`}
                        className="min-h-[42px] px-4 rounded-xl bg-[#262F3B] text-[#FCA5A5] text-xs font-bold flex items-center gap-1.5 hover:bg-[#3A2226]"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                        <span>{c.decline}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {outgoingRequests.length > 0 && (
            <section
              aria-labelledby="inbox-outgoing-heading"
              className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-4 sm:p-5 space-y-2.5"
            >
              <h2
                id="inbox-outgoing-heading"
                className="text-sm font-bold text-[#CBD5E1] flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4 text-[#2DC4B6]" aria-hidden="true" />
                <span>{c.outgoingTitle(outgoingRequests.length)}</span>
              </h2>
              <div className="space-y-2">
                {outgoingRequests.map((req) => (
                  <div
                    key={req.toId}
                    className="rounded-xl bg-[#11151B] border border-[#222B36] px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-sm font-semibold text-[#F1F5F9] truncate">
                      {req.toName}
                    </span>
                    <span className="text-xs text-[#94A3B8] shrink-0">{c.pendingSent}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
};
