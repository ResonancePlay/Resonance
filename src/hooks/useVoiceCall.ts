import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientEvent, ServerEvent } from '../shared/protocol';
import { playCallTone } from '../utils/sound';

export type VoiceCallStatus = 'idle' | 'joining' | 'connected' | 'reconnecting' | 'error';
export type MicPermissionState = 'unknown' | 'granted' | 'denied' | 'unavailable';

export interface VoicePeerState {
  id: string;
  name: string;
  muted: boolean;
  micEnabled: boolean;
  speaking: boolean;
  reconnecting?: boolean;
}

const MUTE_ON_JOIN_KEY = 'ewilkarim_voice_mute_on_join_v1';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ],
  iceCandidatePoolSize: 4,
  bundlePolicy: 'max-bundle',
  rtcpMuxPolicy: 'require',
};

interface PeerMeta {
  pc: RTCPeerConnection;
  makingOffer: boolean;
  ignoreOffer: boolean;
  isSettingRemoteAnswerPending: boolean;
  restartAttempts: number;
  disconnectTimer: number | null;
  restartTimer: number | null;
}

interface MeterEntry {
  source: MediaStreamAudioSourceNode;
  analyser: AnalyserNode;
  data: Uint8Array<ArrayBuffer>;
  active: boolean;
  onSpeaking: (speaking: boolean) => void;
}

interface UseVoiceCallOptions {
  playerId: string;
  matchId: string | null;
  sendEvent: (event: ClientEvent) => boolean;
  soundEnabled: boolean;
}

function readStoredMuteOnJoin(): boolean {
  try {
    return localStorage.getItem(MUTE_ON_JOIN_KEY) === '1';
  } catch {
    return false;
  }
}

export function useVoiceCall({
  playerId,
  matchId,
  sendEvent,
  soundEnabled,
}: UseVoiceCallOptions) {
  const [status, setStatus] = useState<VoiceCallStatus>('idle');
  const [peers, setPeers] = useState<VoicePeerState[]>([]);
  const [micEnabled, setMicEnabledState] = useState(true);
  const [pttMode, setPttMode] = useState(false);
  const [pttActive, setPttActiveState] = useState(false);
  const [muteOnJoin, setMuteOnJoin] = useState<boolean>(readStoredMuteOnJoin);
  const [micPermission, setMicPermission] = useState<MicPermissionState>('unknown');
  const [listenOnly, setListenOnly] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const peersMapRef = useRef<Map<string, PeerMeta>>(new Map());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);

  // Single shared AudioContext avoids hitting Android Chrome's 6-context ceiling
  const sharedAudioCtxRef = useRef<AudioContext | null>(null);
  const metersRef = useRef<Map<string, MeterEntry>>(new Map());
  const meterRafRef = useRef<number | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const statusRef = useRef<VoiceCallStatus>(status);
  statusRef.current = status;
  const micEnabledRef = useRef(micEnabled);
  micEnabledRef.current = micEnabled;
  const pttModeRef = useRef(pttMode);
  pttModeRef.current = pttMode;
  const muteOnJoinRef = useRef(muteOnJoin);
  muteOnJoinRef.current = muteOnJoin;
  const listenOnlyRef = useRef(listenOnly);
  listenOnlyRef.current = listenOnly;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const speakerMutedRef = useRef(isSpeakerMuted);
  speakerMutedRef.current = isSpeakerMuted;
  const playerIdRef = useRef(playerId);
  playerIdRef.current = playerId;
  const matchIdRef = useRef<string | null>(matchId);
  matchIdRef.current = matchId;
  const sendEventRef = useRef(sendEvent);
  sendEventRef.current = sendEvent;
  const acqMicInFlightRef = useRef<Promise<MediaStream | null> | null>(null);
  const prevMatchIdRef = useRef<string | null>(matchId);

  const ensureAudioContext = useCallback((): AudioContext | null => {
    try {
      if (!sharedAudioCtxRef.current || sharedAudioCtxRef.current.state === 'closed') {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return null;
        sharedAudioCtxRef.current = new AudioCtor();
      }
      if (sharedAudioCtxRef.current.state === 'suspended') {
        sharedAudioCtxRef.current.resume().catch(() => {});
      }
      return sharedAudioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const stopMeterLoopIfIdle = useCallback(() => {
    if (metersRef.current.size === 0 && meterRafRef.current !== null) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
  }, []);

  const startMeterLoop = useCallback(() => {
    if (meterRafRef.current !== null) return;
    const tick = () => {
      if (metersRef.current.size === 0) {
        meterRafRef.current = null;
        return;
      }
      metersRef.current.forEach((entry) => {
        try {
          entry.analyser.getByteFrequencyData(entry.data);
          let sum = 0;
          for (let i = 0; i < entry.data.length; i++) sum += entry.data[i];
          const next = sum / entry.data.length > 15;
          if (next !== entry.active) {
            entry.active = next;
            entry.onSpeaking(next);
          }
        } catch {
          // ignore transient analyser error
        }
      });
      meterRafRef.current = requestAnimationFrame(tick);
    };
    meterRafRef.current = requestAnimationFrame(tick);
  }, []);

  const stopMeter = useCallback(
    (key: string) => {
      const entry = metersRef.current.get(key);
      if (entry) {
        try {
          entry.source.disconnect();
        } catch {
          // ignore
        }
        metersRef.current.delete(key);
      }
      stopMeterLoopIfIdle();
    },
    [stopMeterLoopIfIdle]
  );

  const attachMeter = useCallback(
    (key: string, stream: MediaStream, onSpeaking: (speaking: boolean) => void) => {
      stopMeter(key);
      const ctx = ensureAudioContext();
      if (!ctx) return;
      try {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyser);
        const data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        metersRef.current.set(key, { source, analyser, data, active: false, onSpeaking });
        startMeterLoop();
      } catch {
        // Optional audio metering
      }
    },
    [ensureAudioContext, startMeterLoop, stopMeter]
  );

  const acquireWakeLock = useCallback(async () => {
    try {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (!nav.wakeLock || wakeLockRef.current) return;
      wakeLockRef.current = await nav.wakeLock.request('screen');
    } catch {
      // Optional on unsupported browsers
    }
  }, []);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  }, []);

  const setPeerReconnecting = useCallback((peerId: string, reconnecting: boolean) => {
    setPeers((prev) =>
      prev.map((p) => (p.id === peerId ? { ...p, reconnecting } : p))
    );
  }, []);

  const clearPeerTimers = (meta: PeerMeta) => {
    if (meta.disconnectTimer !== null) {
      window.clearTimeout(meta.disconnectTimer);
      meta.disconnectTimer = null;
    }
    if (meta.restartTimer !== null) {
      window.clearTimeout(meta.restartTimer);
      meta.restartTimer = null;
    }
  };

  const removePeer = useCallback(
    (peerId: string) => {
      stopMeter(peerId);
      const meta = peersMapRef.current.get(peerId);
      if (meta) {
        clearPeerTimers(meta);
        const { pc } = meta;
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.onnegotiationneeded = null;
        pc.onconnectionstatechange = null;
        pc.oniceconnectionstatechange = null;
        try {
          pc.close();
        } catch {
          // ignore
        }
        peersMapRef.current.delete(peerId);
      }
      const el = audioElsRef.current.get(peerId);
      if (el) {
        el.onended = null;
        el.srcObject = null;
        el.remove();
        audioElsRef.current.delete(peerId);
      }
      pendingIceRef.current.delete(peerId);
      setPeers((prev) => prev.filter((p) => p.id !== peerId));
    },
    [stopMeter]
  );

  const cleanupAll = useCallback(() => {
    releaseWakeLock();
    for (const peerId of Array.from(peersMapRef.current.keys())) {
      removePeer(peerId);
    }
    stopMeter('local');
    if (meterRafRef.current !== null) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (sharedAudioCtxRef.current && sharedAudioCtxRef.current.state !== 'closed') {
      sharedAudioCtxRef.current.close().catch(() => {});
      sharedAudioCtxRef.current = null;
    }
    setLocalSpeaking(false);
    setPeers([]);
    setListenOnly(false);
    listenOnlyRef.current = false;
    setPttActiveState(false);
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      localStreamRef.current = null;
    }
  }, [releaseWakeLock, removePeer, stopMeter]);

  const emitMicState = useCallback((enabled: boolean) => {
    const activeMatchId = matchIdRef.current;
    if (!activeMatchId) return;
    sendEventRef.current({
      type: 'rtc:mute-state',
      matchId: activeMatchId,
      micEnabled: enabled,
      muted: !enabled,
    });
  }, []);

  const upgradePeersWithTrack = useCallback((track: MediaStreamTrack, stream: MediaStream) => {
    peersMapRef.current.forEach(({ pc }) => {
      if (pc.signalingState === 'closed') return;
      const audioTransceiver = pc
        .getTransceivers()
        .find((tr) => tr.receiver.track?.kind === 'audio' || tr.sender.track?.kind === 'audio');
      if (audioTransceiver) {
        if (audioTransceiver.direction === 'recvonly') {
          audioTransceiver.direction = 'sendrecv';
        }
        audioTransceiver.sender.replaceTrack(track).catch(() => {});
      } else {
        try {
          pc.addTrack(track, stream);
        } catch {
          // ignore duplicate add
        }
      }
    });
  }, []);

  const ensureLocalAudio = useCallback(
    async (forceRefresh = false): Promise<MediaStream | null> => {
      const existing = localStreamRef.current;
      if (!forceRefresh && existing && existing.getAudioTracks().some((t) => t.readyState === 'live')) {
        return existing;
      }
      if (acqMicInFlightRef.current) return acqMicInFlightRef.current;

      const task = (async (): Promise<MediaStream | null> => {
        try {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            setMicPermission('unavailable');
            return null;
          }
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1,
            },
            video: false,
          });

          if (localStreamRef.current && localStreamRef.current !== stream) {
            localStreamRef.current.getTracks().forEach((t) => {
              t.onended = null;
              t.stop();
            });
          }

          setMicPermission('granted');
          setListenOnly(false);
          listenOnlyRef.current = false;
          setErrorMessage(null);

          const audioTrack = stream.getAudioTracks()[0];
          if (audioTrack) {
            audioTrack.enabled = micEnabledRef.current;
            // Auto-recover if Android OS interrupts the mic track briefly
            audioTrack.onended = () => {
              if (statusRef.current === 'connected' || statusRef.current === 'reconnecting') {
                void ensureLocalAudio(true);
              }
            };
            upgradePeersWithTrack(audioTrack, stream);
          }

          localStreamRef.current = stream;
          attachMeter('local', stream, (speaking) => setLocalSpeaking(speaking));
          return stream;
        } catch (err) {
          const name = (err as { name?: string } | null)?.name;
          if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
            setMicPermission('unavailable');
          } else {
            setMicPermission('denied');
          }
          return null;
        } finally {
          acqMicInFlightRef.current = null;
        }
      })();

      acqMicInFlightRef.current = task;
      return task;
    },
    [attachMeter, upgradePeersWithTrack]
  );

  const flushPendingIce = useCallback(async (peerId: string) => {
    const meta = peersMapRef.current.get(peerId);
    const list = pendingIceRef.current.get(peerId);
    if (!meta || !meta.pc.remoteDescription || !list) return;
    while (list.length > 0) {
      const candidate = list.shift()!;
      try {
        await meta.pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale candidate errors during ICE restarts
      }
    }
  }, []);

  const triggerIceRestart = useCallback(
    (peerId: string) => {
      const meta = peersMapRef.current.get(peerId);
      const activeMatchId = matchIdRef.current;
      if (!meta || !activeMatchId) return;
      if (statusRef.current !== 'connected' && statusRef.current !== 'reconnecting') return;
      if (meta.pc.signalingState === 'closed') return;
      if (meta.restartAttempts >= 5) return;

      meta.restartAttempts += 1;
      setPeerReconnecting(peerId, true);

      if (meta.restartTimer !== null) window.clearTimeout(meta.restartTimer);
      const delay = Math.min(800 * Math.pow(1.6, meta.restartAttempts - 1), 6000);
      meta.restartTimer = window.setTimeout(async () => {
        meta.restartTimer = null;
        const latest = peersMapRef.current.get(peerId);
        const curMatchId = matchIdRef.current;
        if (!latest || !curMatchId || latest.pc.signalingState === 'closed') return;
        if (latest.pc.iceConnectionState === 'connected' || latest.pc.iceConnectionState === 'completed') {
          latest.restartAttempts = 0;
          setPeerReconnecting(peerId, false);
          return;
        }

        try {
          if (latest.pc.signalingState === 'stable') {
            latest.makingOffer = true;
            const offer = await latest.pc.createOffer({ iceRestart: true });
            if (latest.pc.signalingState !== 'stable') return;
            await latest.pc.setLocalDescription(offer);
            sendEventRef.current({
              type: 'rtc:offer',
              matchId: curMatchId,
              targetId: peerId,
              sdp: latest.pc.localDescription!.toJSON(),
            });
          }
        } catch {
          // Retry on next state callback
        } finally {
          latest.makingOffer = false;
        }
      }, delay);
    },
    [setPeerReconnecting]
  );

  const tryPlayRemoteAudio = useCallback((el: HTMLAudioElement) => {
    el.muted = speakerMutedRef.current;
    const promise = el.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        // Retry once user interacts with the page again (Android autoplay policy)
      });
    }
  }, []);

  const getOrCreatePeerMeta = useCallback(
    async (peerId: string): Promise<PeerMeta | null> => {
      const existing = peersMapRef.current.get(peerId);
      if (existing && existing.pc.signalingState !== 'closed' && existing.pc.connectionState !== 'closed') {
        return existing;
      }

      // If we are not in listen-only mode, try to capture mic; otherwise stay listen-only without blocking audio reception
      let stream = localStreamRef.current;
      if ((!stream || !stream.getAudioTracks().some((t) => t.readyState === 'live')) && !listenOnlyRef.current) {
        stream = await ensureLocalAudio();
      }

      // Double-check after awaiting mic permission
      const raceExisting = peersMapRef.current.get(peerId);
      if (raceExisting && raceExisting.pc.signalingState !== 'closed') {
        return raceExisting;
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);
      const meta: PeerMeta = {
        pc,
        makingOffer: false,
        ignoreOffer: false,
        isSettingRemoteAnswerPending: false,
        restartAttempts: 0,
        disconnectTimer: null,
        restartTimer: null,
      };
      peersMapRef.current.set(peerId, meta);

      if (stream && stream.getAudioTracks().some((t) => t.readyState === 'live')) {
        stream.getAudioTracks().forEach((track) => {
          try {
            pc.addTrack(track, stream!);
          } catch {
            // ignore duplicate add
          }
        });
      } else {
        // Listen-only fallback: still subscribe to receive opponent audio immediately
        try {
          pc.addTransceiver('audio', { direction: 'recvonly' });
        } catch {
          // ignore
        }
      }

      pc.onicecandidate = (event) => {
        const curMatchId = matchIdRef.current;
        if (event.candidate && curMatchId) {
          sendEventRef.current({
            type: 'rtc:ice-candidate',
            matchId: curMatchId,
            targetId: peerId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.onnegotiationneeded = async () => {
        const curMatchId = matchIdRef.current;
        if (!curMatchId) return;
        try {
          if (pc.signalingState !== 'stable') return;
          meta.makingOffer = true;
          const offer = await pc.createOffer();
          if (pc.signalingState !== 'stable') return;
          await pc.setLocalDescription(offer);
          sendEventRef.current({
            type: 'rtc:offer',
            matchId: curMatchId,
            targetId: peerId,
            sdp: pc.localDescription!.toJSON(),
          });
        } catch {
          // Handled by perfect negotiation rollback
        } finally {
          meta.makingOffer = false;
        }
      };

      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        const streamToUse = remoteStream || new MediaStream([event.track]);

        let el = audioElsRef.current.get(peerId);
        if (!el) {
          el = document.createElement('audio');
          el.autoplay = true;
          el.setAttribute('playsinline', 'true');
          el.muted = speakerMutedRef.current;
          audioElsRef.current.set(peerId, el);
          audioContainerRef.current?.appendChild(el);
        }
        el.srcObject = streamToUse;
        tryPlayRemoteAudio(el);

        event.track.onunmute = () => {
          const currentEl = audioElsRef.current.get(peerId);
          if (currentEl) tryPlayRemoteAudio(currentEl);
        };

        attachMeter(peerId, streamToUse, (speaking) => {
          setPeers((prev) =>
            prev.map((p) => (p.id === peerId ? { ...p, speaking } : p))
          );
        });
      };

      const handleState = () => {
        const iceState = pc.iceConnectionState;
        const connState = pc.connectionState;

        if (iceState === 'connected' || iceState === 'completed' || connState === 'connected') {
          if (meta.disconnectTimer !== null) {
            window.clearTimeout(meta.disconnectTimer);
            meta.disconnectTimer = null;
          }
          if (meta.restartTimer !== null) {
            window.clearTimeout(meta.restartTimer);
            meta.restartTimer = null;
          }
          meta.restartAttempts = 0;
          setPeerReconnecting(peerId, false);
          if (statusRef.current === 'reconnecting') {
            setStatus('connected');
          }
          return;
        }

        if (iceState === 'disconnected' || connState === 'disconnected') {
          setPeerReconnecting(peerId, true);
          if (meta.disconnectTimer === null) {
            meta.disconnectTimer = window.setTimeout(() => {
              meta.disconnectTimer = null;
              if (
                pc.iceConnectionState === 'disconnected' ||
                pc.iceConnectionState === 'failed' ||
                pc.connectionState === 'disconnected' ||
                pc.connectionState === 'failed'
              ) {
                triggerIceRestart(peerId);
              }
            }, 2200);
          }
          return;
        }

        if (iceState === 'failed' || connState === 'failed') {
          setPeerReconnecting(peerId, true);
          if (statusRef.current === 'connected') {
            setStatus('reconnecting');
          }
          triggerIceRestart(peerId);
        }
      };

      pc.oniceconnectionstatechange = handleState;
      pc.onconnectionstatechange = handleState;

      return meta;
    },
    [attachMeter, ensureLocalAudio, setPeerReconnecting, triggerIceRestart, tryPlayRemoteAudio]
  );

  // Immediately attach to the match's room-bound audio channel (no invite/handshake/approval)
  const joinVoice = useCallback(async () => {
    const activeMatchId = matchIdRef.current;
    if (!activeMatchId) return;

    const initialMicEnabled = pttModeRef.current ? false : !muteOnJoinRef.current;
    setErrorMessage(null);
    setMicEnabledState(initialMicEnabled);
    micEnabledRef.current = initialMicEnabled;
    setPttActiveState(false);
    setStatus('joining');
    ensureAudioContext();

    // Capture local mic immediately; if denied/unavailable, fall back cleanly to listen-only
    const stream = await ensureLocalAudio();
    if (!stream) {
      setListenOnly(true);
      listenOnlyRef.current = true;
      setMicEnabledState(false);
      micEnabledRef.current = false;
    }

    await acquireWakeLock();
    sendEventRef.current({
      type: 'rtc:join',
      matchId: activeMatchId,
      micEnabled: stream ? initialMicEnabled : false,
    });
    setStatus('connected');
    playCallTone('connect', soundEnabledRef.current);
  }, [acquireWakeLock, ensureAudioContext, ensureLocalAudio]);

  // Retry mic capture from listen-only mode without disconnecting the audio channel
  const retryMic = useCallback(async () => {
    const stream = await ensureLocalAudio(true);
    if (!stream) return;
    const nextEnabled = !pttModeRef.current;
    setMicEnabledState(nextEnabled);
    micEnabledRef.current = nextEnabled;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = nextEnabled;
    });
    emitMicState(nextEnabled);
  }, [emitMicState, ensureLocalAudio]);

  // Softly resync room-bound voice channel when the WebSocket reconnects without dropping live peer audio
  const resyncVoice = useCallback(() => {
    const activeMatchId = matchIdRef.current;
    if (!activeMatchId) return;
    if (statusRef.current !== 'connected' && statusRef.current !== 'reconnecting') return;
    ensureAudioContext();
    if (!listenOnlyRef.current) {
      void ensureLocalAudio();
    }
    sendEventRef.current({
      type: 'rtc:join',
      matchId: activeMatchId,
      micEnabled: listenOnlyRef.current ? false : micEnabledRef.current,
      rejoin: true,
    });
    peersMapRef.current.forEach((meta, peerId) => {
      if (
        meta.pc.iceConnectionState === 'disconnected' ||
        meta.pc.iceConnectionState === 'failed'
      ) {
        triggerIceRestart(peerId);
      }
    });
  }, [ensureAudioContext, ensureLocalAudio, triggerIceRestart]);

  const leaveVoice = useCallback(() => {
    const activeMatchId = matchIdRef.current;
    const wasIn =
      statusRef.current === 'connected' ||
      statusRef.current === 'joining' ||
      statusRef.current === 'reconnecting';
    cleanupAll();
    setStatus('idle');
    setDurationSeconds(0);
    setMicEnabledState(true);
    micEnabledRef.current = true;
    setErrorMessage(null);
    if (wasIn) {
      playCallTone('end', soundEnabledRef.current);
      if (activeMatchId) {
        sendEventRef.current({ type: 'rtc:leave', matchId: activeMatchId });
      }
    }
  }, [cleanupAll]);

  const setMicEnabled = useCallback(
    async (enabled: boolean) => {
      if (enabled && listenOnlyRef.current) {
        await retryMic();
        return;
      }
      micEnabledRef.current = enabled;
      setMicEnabledState(enabled);
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = enabled;
        });
      }
      if (!enabled) setLocalSpeaking(false);
      emitMicState(enabled);
    },
    [emitMicState, retryMic]
  );

  const toggleMute = useCallback(() => {
    void setMicEnabled(!micEnabledRef.current);
  }, [setMicEnabled]);

  const togglePttMode = useCallback(() => {
    const next = !pttModeRef.current;
    pttModeRef.current = next;
    setPttMode(next);
    setPttActiveState(false);
    if (statusRef.current === 'connected' || statusRef.current === 'reconnecting') {
      if (next) {
        // Switching to Push-to-Talk mutes until held
        void setMicEnabled(false);
      } else if (!listenOnlyRef.current) {
        // Switching back to Open Mic restores live mic
        void setMicEnabled(true);
      }
    }
  }, [setMicEnabled]);

  const setPttActive = useCallback(
    (active: boolean) => {
      if (!pttModeRef.current) return;
      if (statusRef.current !== 'connected' && statusRef.current !== 'reconnecting') return;
      setPttActiveState(active);
      void setMicEnabled(active);
    },
    [setMicEnabled]
  );

  const toggleMuteOnJoin = useCallback(() => {
    setMuteOnJoin((prev) => {
      const next = !prev;
      muteOnJoinRef.current = next;
      try {
        localStorage.setItem(MUTE_ON_JOIN_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const toggleSpeaker = useCallback(() => {
    const next = !speakerMutedRef.current;
    speakerMutedRef.current = next;
    setIsSpeakerMuted(next);
    audioElsRef.current.forEach((el) => {
      el.muted = next;
      if (!next) tryPlayRemoteAudio(el);
    });
  }, [tryPlayRemoteAudio]);

  const clearError = useCallback(() => {
    setErrorMessage(null);
    if (statusRef.current === 'error') setStatus('idle');
  }, []);

  const handleSignal = useCallback(
    async (event: ServerEvent) => {
      const activeMatchId = matchIdRef.current;
      if (!activeMatchId) return;

      // Ignore any signaling event not belonging to this exact room/match audio channel
      if ('matchId' in event && event.matchId && event.matchId !== activeMatchId) {
        return;
      }

      switch (event.type) {
        case 'rtc:peers': {
          const incomingIds = new Set(event.peers.map((p) => p.id));
          for (const existingId of Array.from(peersMapRef.current.keys())) {
            if (!incomingIds.has(existingId)) {
              removePeer(existingId);
            }
          }
          setPeers((prev) => {
            const prevMap = new Map(prev.map((p) => [p.id, p]));
            return event.peers.map((p) => ({
              id: p.id,
              name: p.name,
              muted: p.muted,
              micEnabled: p.micEnabled ?? !p.muted,
              speaking: prevMap.get(p.id)?.speaking ?? false,
              reconnecting: prevMap.get(p.id)?.reconnecting ?? false,
            }));
          });

          for (const peer of event.peers) {
            const existingMeta = peersMapRef.current.get(peer.id);
            if (
              existingMeta &&
              (existingMeta.pc.connectionState === 'connected' ||
                existingMeta.pc.iceConnectionState === 'connected' ||
                existingMeta.pc.iceConnectionState === 'completed')
            ) {
              continue;
            }
            const meta = await getOrCreatePeerMeta(peer.id);
            if (!meta) continue;
            const shouldInitiate = !existingMeta || playerIdRef.current > peer.id;
            if (shouldInitiate && meta.pc.signalingState === 'stable') {
              try {
                meta.makingOffer = true;
                const offer = await meta.pc.createOffer({
                  iceRestart: Boolean(existingMeta),
                });
                if (meta.pc.signalingState !== 'stable') continue;
                await meta.pc.setLocalDescription(offer);
                sendEventRef.current({
                  type: 'rtc:offer',
                  matchId: activeMatchId,
                  targetId: peer.id,
                  sdp: meta.pc.localDescription!.toJSON(),
                });
              } catch {
                // Retry automatically on ICE state change
              } finally {
                meta.makingOffer = false;
              }
            }
          }
          return;
        }
        case 'rtc:peer-joined': {
          setPeers((prev) => {
            const mic = event.peer.micEnabled ?? !event.peer.muted;
            if (prev.some((p) => p.id === event.peer.id)) {
              return prev.map((p) =>
                p.id === event.peer.id
                  ? { ...p, muted: event.peer.muted, micEnabled: mic, reconnecting: false }
                  : p
              );
            }
            return [
              ...prev,
              {
                id: event.peer.id,
                name: event.peer.name,
                muted: event.peer.muted,
                micEnabled: mic,
                speaking: false,
                reconnecting: false,
              },
            ];
          });
          playCallTone('connect', soundEnabledRef.current);
          return;
        }
        case 'rtc:peer-left': {
          removePeer(event.peerId);
          return;
        }
        case 'rtc:offer': {
          const meta = await getOrCreatePeerMeta(event.fromId);
          if (!meta) return;
          const { pc } = meta;
          const polite = playerIdRef.current < event.fromId;
          const readyForOffer =
            !meta.makingOffer &&
            (pc.signalingState === 'stable' || meta.isSettingRemoteAnswerPending);
          const offerCollision = !readyForOffer;
          meta.ignoreOffer = !polite && offerCollision;
          if (meta.ignoreOffer) return;

          try {
            if (offerCollision) {
              await Promise.all([
                pc.setLocalDescription({ type: 'rollback' }),
                pc.setRemoteDescription(new RTCSessionDescription(event.sdp)),
              ]);
            } else {
              await pc.setRemoteDescription(new RTCSessionDescription(event.sdp));
            }
            await flushPendingIce(event.fromId);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendEventRef.current({
              type: 'rtc:answer',
              matchId: activeMatchId,
              targetId: event.fromId,
              sdp: pc.localDescription!.toJSON(),
            });
          } catch {
            // Transient collision; ICE restart will recover cleanly
          }
          return;
        }
        case 'rtc:answer': {
          const meta = peersMapRef.current.get(event.fromId);
          if (!meta) return;
          const { pc } = meta;
          try {
            if (pc.signalingState !== 'have-local-offer') return;
            meta.isSettingRemoteAnswerPending = true;
            await pc.setRemoteDescription(new RTCSessionDescription(event.sdp));
            meta.isSettingRemoteAnswerPending = false;
            await flushPendingIce(event.fromId);
          } catch {
            meta.isSettingRemoteAnswerPending = false;
          }
          return;
        }
        case 'rtc:ice-candidate': {
          const meta = peersMapRef.current.get(event.fromId);
          if (meta && meta.pc.remoteDescription) {
            try {
              await meta.pc.addIceCandidate(new RTCIceCandidate(event.candidate));
            } catch {
              // Ignore candidates belonging to superseded ICE generations
            }
          } else {
            const list = pendingIceRef.current.get(event.fromId) || [];
            list.push(event.candidate);
            pendingIceRef.current.set(event.fromId, list);
          }
          return;
        }
        case 'rtc:mute-state': {
          const peerMic = event.micEnabled ?? !event.muted;
          setPeers((prev) =>
            prev.map((p) =>
              p.id === event.fromId
                ? {
                    ...p,
                    muted: event.muted,
                    micEnabled: peerMic,
                    speaking: event.muted ? false : p.speaking,
                  }
                : p
            )
          );
          return;
        }
      }
    },
    [flushPendingIce, getOrCreatePeerMeta, removePeer]
  );

  // Clean up room-bound audio when leaving or switching matches
  useEffect(() => {
    const prev = prevMatchIdRef.current;
    prevMatchIdRef.current = matchId;
    if (prev && prev !== matchId) {
      cleanupAll();
      setStatus('idle');
      setDurationSeconds(0);
      setErrorMessage(null);
    }
  }, [cleanupAll, matchId]);

  // Resume suspended AudioContext, audio playback, and wake lock when returning to foreground on Android
  useEffect(() => {
    const onResume = () => {
      if (document.visibilityState !== 'visible') return;
      if (statusRef.current !== 'connected' && statusRef.current !== 'reconnecting') return;
      ensureAudioContext();
      audioElsRef.current.forEach((el) => tryPlayRemoteAudio(el));
      void acquireWakeLock();
      if (!listenOnlyRef.current) {
        void ensureLocalAudio();
      }
      peersMapRef.current.forEach((meta, peerId) => {
        if (
          meta.pc.iceConnectionState === 'disconnected' ||
          meta.pc.iceConnectionState === 'failed'
        ) {
          triggerIceRestart(peerId);
        }
      });
    };

    const onOnline = () => {
      if (statusRef.current === 'connected' || statusRef.current === 'reconnecting') {
        resyncVoice();
      }
    };

    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('online', onOnline);
    };
  }, [acquireWakeLock, ensureAudioContext, ensureLocalAudio, resyncVoice, triggerIceRestart, tryPlayRemoteAudio]);

  // If the server assigns a new playerId on reset, clean up stale voice state
  useEffect(() => {
    return () => {
      cleanupAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerId]);

  useEffect(() => {
    if (status !== 'connected' && status !== 'reconnecting') {
      setDurationSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setDurationSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const isMuted = !micEnabled;

  return {
    status,
    peers,
    micEnabled,
    isMuted,
    pttMode,
    pttActive,
    muteOnJoin,
    micPermission,
    listenOnly,
    isSpeakerMuted,
    localSpeaking: localSpeaking && micEnabled && !listenOnly,
    durationSeconds,
    errorMessage,
    audioContainerRef,
    joinVoice,
    retryMic,
    resyncVoice,
    leaveVoice,
    setMicEnabled,
    toggleMute,
    togglePttMode,
    setPttActive,
    toggleMuteOnJoin,
    toggleSpeaker,
    clearError,
    handleSignal,
    resetVoice: cleanupAll,
  };
}
