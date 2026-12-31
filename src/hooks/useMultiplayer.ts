import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppLocale,
  ChatMessage,
  ClientEvent,
  DirectMessage,
  FriendRequestItem,
  FriendSummary,
  GameAction,
  GameType,
  LobbyMessage,
  LocalizedText,
  OnlineUser,
  RoomInviteNotice,
  RoomMatchConfig,
  RoomSnapshot,
  ServerEvent,
  TableSummary,
} from '../shared/protocol';

const STORAGE_ID_KEY = 'ewilkarim_player_id';
const STORAGE_NAME_KEY = 'ewilkarim_player_name';
const STORAGE_FRIENDS_KEY = 'ewilkarim_friends_v1';
const SESSION_ROOM_KEY = 'ewilkarim_active_room_v1';

const PING_INTERVAL_MS = 12_000;
const PONG_TIMEOUT_MS = 28_000;
const MAX_PENDING_EVENTS = 25;

function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_ID_KEY);
    if (existing) return existing;
    const created = `p-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    localStorage.setItem(STORAGE_ID_KEY, created);
    return created;
  } catch {
    return `p-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function loadKnownFriends(): Array<{ id: string; name: string }> {
  try {
    const raw = localStorage.getItem(STORAGE_FRIENDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveKnownFriends(friends: FriendSummary[]): void {
  try {
    localStorage.setItem(
      STORAGE_FRIENDS_KEY,
      JSON.stringify(friends.map((f) => ({ id: f.id, name: f.name })))
    );
  } catch {
    // ignore storage errors
  }
}

function saveActiveRoomCode(code: string | null): void {
  try {
    if (code) sessionStorage.setItem(SESSION_ROOM_KEY, code);
    else sessionStorage.removeItem(SESSION_ROOM_KEY);
  } catch {
    // ignore
  }
}

function loadActiveRoomCode(): string | null {
  try {
    const code = sessionStorage.getItem(SESSION_ROOM_KEY);
    return code && code.length >= 4 ? code.toUpperCase() : null;
  } catch {
    return null;
  }
}

export function getStoredPlayerName(): string {
  try {
    return localStorage.getItem(STORAGE_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveStoredPlayerName(name: string): void {
  try {
    localStorage.setItem(STORAGE_NAME_KEY, name);
  } catch {
    // ignore storage errors
  }
}

export type ConnectionState = 'connecting' | 'online' | 'reconnecting' | 'offline';

interface UseMultiplayerOptions {
  playerName: string;
  locale: AppLocale;
  onRtcSignal: (event: ServerEvent) => void;
  onSocketReconnected?: () => void;
  onRoomEvent?: (room: RoomSnapshot) => void;
  onSocialAnnouncement?: (text: string) => void;
  onVoiceEmote?: (emote: {
    fromId: string;
    fromName: string;
    text: string;
    role: string;
    sourceLocale?: AppLocale;
    translations?: LocalizedText;
  }) => void;
}

const QUEUEABLE_TYPES = new Set<ClientEvent['type']>([
  'game:action',
  'game:rematch',
  'chat:send',
  'lobby:send',
  'dm:send',
  'voice:emote',
]);

export function useMultiplayer({
  playerName,
  locale,
  onRtcSignal,
  onSocketReconnected,
  onRoomEvent,
  onSocialAnnouncement,
  onVoiceEmote,
}: UseMultiplayerOptions) {
  const [playerId, setPlayerId] = useState<string>(() => getOrCreatePlayerId());
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [tables, setTables] = useState<TableSummary[]>([]);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestItem[]>([]);
  const [lobbyMessages, setLobbyMessages] = useState<LobbyMessage[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [roomInvite, setRoomInvite] = useState<RoomInviteNotice | null>(null);
  const [socialNotice, setSocialNotice] = useState<string | null>(null);

  const [isQueued, setIsQueued] = useState(false);
  const [queuedGame, setQueuedGame] = useState<GameType>('xo');
  const [waitingCount, setWaitingCount] = useState(0);
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [roomNotice, setRoomNotice] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pingTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef<number>(0);
  const lastInboundAtRef = useRef<number>(Date.now());
  const hadConnectedOnceRef = useRef<boolean>(false);
  const pendingQueueRef = useRef<ClientEvent[]>([]);
  const activeRoomCodeRef = useRef<string | null>(loadActiveRoomCode());
  const replacedByNewerRef = useRef<boolean>(false);
  const unmountedRef = useRef(false);

  const nameRef = useRef(playerName);
  nameRef.current = playerName;
  const localeRef = useRef<AppLocale>(locale);
  localeRef.current = locale;
  const onRtcSignalRef = useRef(onRtcSignal);
  onRtcSignalRef.current = onRtcSignal;
  const onSocketReconnectedRef = useRef(onSocketReconnected);
  onSocketReconnectedRef.current = onSocketReconnected;
  const onRoomEventRef = useRef(onRoomEvent);
  onRoomEventRef.current = onRoomEvent;
  const onAnnounceRef = useRef(onSocialAnnouncement);
  onAnnounceRef.current = onSocialAnnouncement;
  const onVoiceEmoteRef = useRef(onVoiceEmote);
  onVoiceEmoteRef.current = onVoiceEmote;

  const flushPendingQueue = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const queue = pendingQueueRef.current;
    if (queue.length === 0) return;
    pendingQueueRef.current = [];
    for (const evt of queue) {
      try {
        ws.send(JSON.stringify(evt));
      } catch {
        // drop only on hard socket error
      }
    }
  }, []);

  const sendEvent = useCallback((event: ClientEvent): boolean => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      if (QUEUEABLE_TYPES.has(event.type)) {
        pendingQueueRef.current = [
          ...pendingQueueRef.current.slice(-(MAX_PENDING_EVENTS - 1)),
          event,
        ];
      }
      return false;
    }
    try {
      ws.send(JSON.stringify(event));
      return true;
    } catch {
      if (QUEUEABLE_TYPES.has(event.type)) {
        pendingQueueRef.current = [
          ...pendingQueueRef.current.slice(-(MAX_PENDING_EVENTS - 1)),
          event,
        ];
      }
      return false;
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (pingTimerRef.current !== null) {
      window.clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (unmountedRef.current || replacedByNewerRef.current) return;
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      if (reconnectTimerRef.current !== null) window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = window.setTimeout(connect, 1500);
      return;
    }
    wsRef.current = ws;

    ws.onopen = () => {
      if (unmountedRef.current) {
        ws.close();
        return;
      }
      const isReconnect = hadConnectedOnceRef.current;
      hadConnectedOnceRef.current = true;
      reconnectAttemptRef.current = 0;
      lastInboundAtRef.current = Date.now();
      setConnectionState('online');

      ws.send(
        JSON.stringify({
          type: 'session:init',
          playerId,
          name: nameRef.current.trim() || 'Player',
          locale: localeRef.current,
        } satisfies ClientEvent)
      );
      ws.send(
        JSON.stringify({
          type: 'social:sync',
          knownFriends: loadKnownFriends(),
        } satisfies ClientEvent)
      );

      if (pingTimerRef.current !== null) window.clearInterval(pingTimerRef.current);
      pingTimerRef.current = window.setInterval(() => {
        if (ws.readyState !== WebSocket.OPEN) return;
        // Detect silently dead mobile / proxy half-open sockets and reconnect proactively
        if (Date.now() - lastInboundAtRef.current > PONG_TIMEOUT_MS) {
          ws.close();
          return;
        }
        try {
          ws.send(JSON.stringify({ type: 'ping' }));
        } catch {
          ws.close();
        }
      }, PING_INTERVAL_MS);

      if (isReconnect) {
        onSocketReconnectedRef.current?.();
      }
    };

    ws.onmessage = (msg) => {
      lastInboundAtRef.current = Date.now();
      try {
        const event = JSON.parse(msg.data) as ServerEvent;
        switch (event.type) {
          case 'session:ready': {
            setOnlineCount(event.onlineCount);
            // If we had an active room code saved across a refresh/reconnect, try to ensure membership
            if (activeRoomCodeRef.current) {
              // Server session:init already restores existing seat if still in room.
              // Flushing queued game actions right after session:ready ensures zero lost moves.
              flushPendingQueue();
            } else {
              flushPendingQueue();
            }
            break;
          }
          case 'presence:count': {
            setOnlineCount(event.onlineCount);
            break;
          }
          case 'tables:list': {
            setTables(event.tables);
            break;
          }
          case 'social:online-users': {
            setOnlineUsers(event.users);
            break;
          }
          case 'social:state': {
            setFriends(event.friends);
            saveKnownFriends(event.friends);
            setIncomingRequests(event.incomingRequests);
            setOutgoingRequests(event.outgoingRequests);
            setLobbyMessages(event.lobbyMessages);
            setDirectMessages(event.directMessages);
            break;
          }
          case 'social:notice': {
            setSocialNotice(event.message);
            onAnnounceRef.current?.(event.message);
            break;
          }
          case 'lobby:message': {
            setLobbyMessages((prev) => {
              if (prev.some((m) => m.id === event.message.id)) return prev;
              return [...prev, event.message].slice(-80);
            });
            break;
          }
          case 'lobby:update': {
            setLobbyMessages((prev) =>
              prev.map((m) => (m.id === event.message.id ? { ...m, ...event.message } : m))
            );
            break;
          }
          case 'dm:message': {
            setDirectMessages((prev) => {
              if (prev.some((m) => m.id === event.message.id)) return prev;
              return [...prev, event.message].slice(-120);
            });
            if (event.message.fromId !== playerId) {
              onAnnounceRef.current?.(`New message from ${event.message.fromName}: ${event.message.text}`);
            }
            break;
          }
          case 'dm:update': {
            setDirectMessages((prev) =>
              prev.map((m) => (m.id === event.message.id ? { ...m, ...event.message } : m))
            );
            break;
          }
          case 'room:invite-received': {
            setRoomInvite(event.invite);
            onAnnounceRef.current?.(`${event.invite.fromName} invited you to play ${event.invite.gameType}`);
            break;
          }
          case 'queue:status': {
            setIsQueued(event.queued);
            setQueuedGame(event.gameType);
            setWaitingCount(event.waitingCount);
            break;
          }
          case 'room:state': {
            activeRoomCodeRef.current = event.room.code;
            saveActiveRoomCode(event.room.code);
            setRoom(event.room);
            setIsQueued(false);
            setRoomError(null);
            setRoomNotice(null);
            onRoomEventRef.current?.(event.room);
            break;
          }
          case 'room:closed': {
            activeRoomCodeRef.current = null;
            saveActiveRoomCode(null);
            setRoom(null);
            setIsQueued(false);
            setRoomNotice(event.reason);
            onAnnounceRef.current?.(event.reason);
            break;
          }
          case 'room:error': {
            setRoomError(event.message);
            onAnnounceRef.current?.(event.message);
            break;
          }
          case 'chat:message': {
            setRoom((prev) => {
              if (!prev) return prev;
              if (prev.messages.some((m: ChatMessage) => m.id === event.message.id)) {
                return prev;
              }
              return {
                ...prev,
                messages: [...prev.messages, event.message].slice(-60),
              };
            });
            break;
          }
          case 'chat:update': {
            setRoom((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                messages: prev.messages.map((m: ChatMessage) =>
                  m.id === event.message.id ? { ...m, ...event.message } : m
                ),
              };
            });
            break;
          }
          case 'voice:emote': {
            onVoiceEmoteRef.current?.({
              fromId: event.fromId,
              fromName: event.fromName,
              text: event.text,
              role: event.role,
              sourceLocale: event.sourceLocale,
              translations: event.translations,
            });
            break;
          }
          case 'rtc:peers':
          case 'rtc:peer-joined':
          case 'rtc:peer-left':
          case 'rtc:offer':
          case 'rtc:answer':
          case 'rtc:ice-candidate':
          case 'rtc:mute-state': {
            onRtcSignalRef.current(event);
            break;
          }
          case 'pong':
            break;
        }
      } catch {
        // Ignore malformed payloads
      }
    };

    ws.onclose = (ev) => {
      if (pingTimerRef.current !== null) {
        window.clearInterval(pingTimerRef.current);
        pingTimerRef.current = null;
      }
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      if (unmountedRef.current) return;

      // Another tab opened with the same player ID — don't fight in an endless disconnect loop
      if (ev.code === 4001) {
        replacedByNewerRef.current = true;
        setConnectionState('offline');
        return;
      }

      setConnectionState(navigator.onLine ? 'reconnecting' : 'offline');
      if (reconnectTimerRef.current !== null) window.clearTimeout(reconnectTimerRef.current);
      const attempt = reconnectAttemptRef.current;
      reconnectAttemptRef.current = Math.min(attempt + 1, 6);
      const baseDelay = Math.min(400 * Math.pow(1.65, attempt), 4000);
      const jitter = Math.floor(Math.random() * 250);
      reconnectTimerRef.current = window.setTimeout(connect, baseDelay + jitter);
    };

    ws.onerror = () => {
      try {
        ws.close();
      } catch {
        // ignore
      }
    };
  }, [flushPendingQueue, playerId]);

  useEffect(() => {
    unmountedRef.current = false;
    replacedByNewerRef.current = false;
    connect();

    // Instant reconnect on network recovery or returning from Android background
    const handleOnlineOrVisible = () => {
      if (unmountedRef.current) return;
      if (document.visibilityState === 'hidden') return;
      replacedByNewerRef.current = false;
      reconnectAttemptRef.current = 0;
      if (
        !wsRef.current ||
        wsRef.current.readyState === WebSocket.CLOSED ||
        wsRef.current.readyState === WebSocket.CLOSING
      ) {
        connect();
      } else if (wsRef.current.readyState === WebSocket.OPEN) {
        // Verify socket liveness right away when waking up on mobile
        if (Date.now() - lastInboundAtRef.current > PING_INTERVAL_MS) {
          try {
            wsRef.current.send(JSON.stringify({ type: 'ping' }));
          } catch {
            wsRef.current.close();
          }
        }
      }
    };

    const handleOffline = () => {
      setConnectionState('offline');
    };

    window.addEventListener('online', handleOnlineOrVisible);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleOnlineOrVisible);

    return () => {
      unmountedRef.current = true;
      window.removeEventListener('online', handleOnlineOrVisible);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleOnlineOrVisible);
      clearTimers();
      wsRef.current?.close();
    };
  }, [clearTimers, connect]);

  // Sync updated player name to server
  useEffect(() => {
    if (connectionState === 'online') {
      sendEvent({
        type: 'session:init',
        playerId,
        name: playerName.trim() || 'Player',
        locale: localeRef.current,
      });
    }
  }, [connectionState, playerId, playerName, sendEvent]);

  // Immediately tell server when user changes language so server re-sends room & chat in their new language!
  useEffect(() => {
    if (connectionState === 'online') {
      sendEvent({
        type: 'session:locale',
        locale,
      });
    }
  }, [connectionState, locale, sendEvent]);

  const joinQueue = useCallback(
    (gameType: GameType) => {
      setRoomError(null);
      setRoomNotice(null);
      setQueuedGame(gameType);
      sendEvent({ type: 'queue:join', gameType });
    },
    [sendEvent]
  );

  const leaveQueue = useCallback(() => {
    sendEvent({ type: 'queue:leave' });
    setIsQueued(false);
  }, [sendEvent]);

  const createPrivateRoom = useCallback(
    (
      gameType: GameType,
      maxPlayers: number,
      options?: { isPrivate?: boolean; tableName?: string; matchConfig?: Partial<RoomMatchConfig> }
    ) => {
      setRoomError(null);
      setRoomNotice(null);
      sendEvent({
        type: 'room:create',
        gameType,
        maxPlayers,
        isPrivate: Boolean(options?.isPrivate),
        tableName: options?.tableName,
        matchConfig: options?.matchConfig,
      });
    },
    [sendEvent]
  );

  const refreshTables = useCallback(() => {
    sendEvent({ type: 'tables:refresh' });
  }, [sendEvent]);

  const joinPrivateRoom = useCallback(
    (code: string) => {
      setRoomError(null);
      setRoomNotice(null);
      setRoomInvite(null);
      sendEvent({ type: 'room:join', code: code.trim().toUpperCase() });
    },
    [sendEvent]
  );

  const spectateRoom = useCallback(
    (code: string) => {
      setRoomError(null);
      setRoomNotice(null);
      setRoomInvite(null);
      sendEvent({ type: 'room:spectate', code: code.trim().toUpperCase() });
    },
    [sendEvent]
  );

  const startRoom = useCallback(() => sendEvent({ type: 'room:start' }), [sendEvent]);
  const addBot = useCallback(() => sendEvent({ type: 'room:add-bot' }), [sendEvent]);
  const fillBots = useCallback(() => sendEvent({ type: 'room:fill-bots' }), [sendEvent]);
  const removeBot = useCallback(
    (seatIndex: number) => sendEvent({ type: 'room:remove-bot', seatIndex }),
    [sendEvent]
  );
  const inviteFriendToRoom = useCallback(
    (targetId: string) => sendEvent({ type: 'room:invite-friend', targetId }),
    [sendEvent]
  );

  const leaveRoom = useCallback(() => {
    activeRoomCodeRef.current = null;
    saveActiveRoomCode(null);
    pendingQueueRef.current = pendingQueueRef.current.filter(
      (e) => e.type !== 'game:action' && e.type !== 'chat:send' && e.type !== 'game:rematch'
    );
    sendEvent({ type: 'room:leave' });
    setRoom(null);
    setIsQueued(false);
  }, [sendEvent]);

  const sendAction = useCallback(
    (action: GameAction) =>
      sendEvent({
        type: 'game:action',
        action,
        actionId: `act-${playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      }),
    [playerId, sendEvent]
  );

  const voteRematch = useCallback(() => sendEvent({ type: 'game:rematch' }), [sendEvent]);

  const sendChat = useCallback(
    (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      sendEvent({
        type: 'chat:send',
        id: `${playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: cleaned,
        locale: localeRef.current,
      });
    },
    [playerId, sendEvent]
  );

  const sendVoiceEmote = useCallback(
    (text: string, role: string, reactionId?: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      sendEvent({
        type: 'voice:emote',
        text: cleaned,
        role,
        locale: localeRef.current,
        reactionId,
      });
    },
    [sendEvent]
  );

  const sendLobbyChat = useCallback(
    (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      sendEvent({
        type: 'lobby:send',
        id: `lb-${playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: cleaned,
        locale: localeRef.current,
      });
    },
    [playerId, sendEvent]
  );

  const sendFriendRequest = useCallback(
    (targetId: string) => sendEvent({ type: 'friend:request', targetId }),
    [sendEvent]
  );

  const respondFriendRequest = useCallback(
    (fromId: string, accept: boolean) =>
      sendEvent({ type: 'friend:respond', fromId, accept }),
    [sendEvent]
  );

  const removeFriend = useCallback(
    (targetId: string) => sendEvent({ type: 'friend:remove', targetId }),
    [sendEvent]
  );

  const sendDirectMessage = useCallback(
    (toId: string, text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      sendEvent({
        type: 'dm:send',
        id: `dm-${playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        toId,
        text: cleaned,
        locale: localeRef.current,
      });
    },
    [playerId, sendEvent]
  );

  const refreshSocial = useCallback(
    () => sendEvent({ type: 'social:sync', knownFriends: loadKnownFriends() }),
    [sendEvent]
  );

  const resetAccount = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_ID_KEY);
      localStorage.removeItem(STORAGE_NAME_KEY);
      localStorage.removeItem(STORAGE_FRIENDS_KEY);
      sessionStorage.removeItem(SESSION_ROOM_KEY);
    } catch {
      // ignore storage errors
    }
    activeRoomCodeRef.current = null;
    pendingQueueRef.current = [];
    replacedByNewerRef.current = false;
    reconnectAttemptRef.current = 0;
    const nextId = getOrCreatePlayerId();
    setPlayerId(nextId);
    setRoom(null);
    setFriends([]);
    setIncomingRequests([]);
    setOutgoingRequests([]);
    setDirectMessages([]);
    setRoomInvite(null);
    setSocialNotice(null);
    setRoomError(null);
    setRoomNotice(null);
    setIsQueued(false);
  }, []);

  return {
    playerId,
    connectionState,
    onlineCount,
    onlineUsers,
    tables,
    friends,
    incomingRequests,
    outgoingRequests,
    lobbyMessages,
    directMessages,
    roomInvite,
    socialNotice,
    isQueued,
    queuedGame,
    waitingCount,
    room,
    roomError,
    roomNotice,
    sendEvent,
    joinQueue,
    leaveQueue,
    createPrivateRoom,
    joinPrivateRoom,
    spectateRoom,
    startRoom,
    addBot,
    fillBots,
    removeBot,
    inviteFriendToRoom,
    leaveRoom,
    sendAction,
    voteRematch,
    sendChat,
    sendVoiceEmote,
    sendLobbyChat,
    sendFriendRequest,
    respondFriendRequest,
    removeFriend,
    sendDirectMessage,
    refreshSocial,
    refreshTables,
    resetAccount,
    dismissRoomInvite: () => setRoomInvite(null),
    clearSocialNotice: () => setSocialNotice(null),
    clearError: () => setRoomError(null),
    clearNotice: () => setRoomNotice(null),
  };
}
