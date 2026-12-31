import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  LANE_STEREO_PAN,
  type GoalballLane,
  type GoalballThrowTarget,
  type GoalballViewState,
} from '../../shared/games/goalball';
import { goalballAudio } from '../../utils/goalballAudio';
import { GoalballCourtCanvas } from './GoalballCourtCanvas';

type GoalballSpeakerRole = 'announcer' | 'atlas' | 'narrator';

interface GoalballTableProps {
  view: GoalballViewState;
  yourSeat: number;
  names: [string, string];
  soundEnabled: boolean;
  onDefend: (lane: GoalballLane | null) => void;
  onThrow: (target: GoalballThrowTarget) => void;
  onStart: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onSpeak: (text: string, urgent?: boolean, role?: GoalballSpeakerRole) => void;
}

/**
 * Swipe disambiguation thresholds to eliminate accidental throws during defense:
 * Requires BOTH deliberate displacement (>= 36 px) AND flick velocity (>= 0.28 px/ms).
 */
const THROW_SWIPE_MIN_PX = 36;
const THROW_SWIPE_MIN_VELOCITY = 0.28;

function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported devices
    }
  }
}

function hapticForLaneEntry(lane: GoalballLane): void {
  if (lane === -1) triggerHaptic(12); // Left: soft single tick
  else if (lane === 0) triggerHaptic([8, 22, 8]); // Center: balanced double tick
  else triggerHaptic(18); // Right: crisp higher tick
}

function xFractionToLane(fraction: number): GoalballLane {
  if (fraction < 1 / 3) return -1;
  if (fraction > 2 / 3) return 1;
  return 0;
}

const COPY = {
  en: {
    title: 'Goalball Stadium',
    start: 'Start Match',
    pause: 'Pause',
    resume: 'Resume',
    restart: 'New Match',
    scoreBtn: 'Score',
    testAudio: 'Stereo Check',
    audioGuide: 'Controls & Mapping',
    voiceCuesOn: 'Announcements On',
    voiceCuesOff: 'Announcements Off',
    volumeLabel: 'Arena Volume',
    you: 'You',
    left: 'Left',
    center: 'Center',
    right: 'Right',
    throwRight: 'Opp Right',
    throwLeft: 'Opp Left',
    throwCenter: 'Center',
    possessionReady: 'Hold · Swipe to throw',
    possessionBuffer: 'Caught!',
    touchHint:
      'Hold/drag Left, Center, or Right lane to defend. After blocking, hold the ball and optionally swipe Up for opponent right, Down for opponent left, or Left for center.',
    keysHint:
      'A/Left, S/Down, D/Right defend lanes. When holding ball: W/Up throws opponent right, S/Down throws opponent left, A/Left throws center. Space announces score.',
    welcomeCrowd: (oppName: string) =>
      `Welcome to Goalball! You versus ${oppName}. First to five goals wins.`,
    goalCrowdYou: (you: number, opp: number, oppName: string) =>
      `Goal! You ${you}, ${oppName} ${opp}.`,
    goalCrowdOpp: (oppName: string, you: number, opp: number) =>
      `Goal for ${oppName}. You ${you}, ${oppName} ${opp}.`,
    winCrowd: (you: number, opp: number, oppName: string) =>
      `Full time! You defeat ${oppName}, ${you} to ${opp}.`,
    lossCrowd: (you: number, opp: number, oppName: string) =>
      `Full time! ${oppName} wins, ${opp} to ${you}.`,
    scoreCall: (you: number, opp: number, oppName: string) =>
      `Score: you ${you}, ${oppName} ${opp}.`,
    pausedRef: 'Match paused.',
    resumedRef: 'Match resumed.',
    stereoTestMsg: 'Left low muted, Center double click, Right high bright.',
    guideMsg:
      'Defend by holding or dragging in the Left, Center, or Right lane. After a block, the ball pauses in your hands with no auto-throw. When ready, swipe Up to throw to opponent right, Down to throw to opponent left, or Left to throw to center. Opponent right is mirrored to the left side of your screen.',
    leftDesc: 'Defend Left lane',
    centerDesc: 'Defend Center lane',
    rightDesc: 'Defend Right lane',
    throwRightDesc: 'Throw to opponent right (Swipe Up)',
    throwCenterDesc: 'Throw to center (Swipe Left)',
    throwLeftDesc: 'Throw to opponent left (Swipe Down)',
    opponentHolding: (oppName: string) => `${oppName} holding ball`,
  },
  ar: {
    title: 'ملعب كرة الهدف',
    start: 'ابدأ المباراة',
    pause: 'إيقاف مؤقت',
    resume: 'استئناف',
    restart: 'مباراة جديدة',
    scoreBtn: 'النتيجة',
    testAudio: 'فحص الصوت المجسم',
    audioGuide: 'التحكم والمسارات',
    voiceCuesOn: 'الإعلانات مفعلة',
    voiceCuesOff: 'الإعلانات متوقفة',
    volumeLabel: 'صوت الملعب',
    you: 'أنت',
    left: 'يسار',
    center: 'وسط',
    right: 'يمين',
    throwRight: 'يمين الخصم',
    throwLeft: 'يسار الخصم',
    throwCenter: 'وسط',
    possessionReady: 'الكرة معك · اسحب للرمي',
    possessionBuffer: 'تم الصد!',
    touchHint:
      'اضغط مع الاستمرار أو اسحب في مسار اليسار أو الوسط أو اليمين للدفاع. بعد الصد احتفظ بالكرة واسحب للأعلى ليمين الخصم، للأسفل ليسار الخصم، أو لليسار للوسط.',
    keysHint:
      'A/S/D للدفاع. عند الإمساك بالكرة: W/أعلى رمي ليمين الخصم، S/أسفل ليسار الخصم، A/يسار للوسط.',
    welcomeCrowd: (oppName: string) =>
      `مرحباً في كرة الهدف! أنت ضد ${oppName}. أول من يسجل خمسة أهداف يفوز.`,
    goalCrowdYou: (you: number, opp: number, oppName: string) =>
      `هدف! أنت ${you}، ${oppName} ${opp}.`,
    goalCrowdOpp: (oppName: string, you: number, opp: number) =>
      `هدف لـ ${oppName}. أنت ${you}، ${oppName} ${opp}.`,
    winCrowd: (you: number, opp: number, oppName: string) =>
      `انتهت المباراة! فزت على ${oppName} بنتيجة ${you} مقابل ${opp}.`,
    lossCrowd: (you: number, opp: number, oppName: string) =>
      `انتهت المباراة! فاز ${oppName} بنتيجة ${opp} مقابل ${you}.`,
    scoreCall: (you: number, opp: number, oppName: string) =>
      `النتيجة: أنت ${you}، ${oppName} ${opp}.`,
    pausedRef: 'توقفت المباراة.',
    resumedRef: 'استؤنفت المباراة.',
    stereoTestMsg: 'يسار نغمة منخفضة مكتومة، وسط نقرتان، يمين نغمة عالية.',
    guideMsg:
      'دافع بالضغط أو السحب في مسار اليسار أو الوسط أو اليمين. بعد الصد تبقى الكرة معك دون رمي تلقائي. اسحب للأعلى للرمي إلى يمين الخصم، للأسفل ليسار الخصم، أو لليسار للوسط.',
    leftDesc: 'الدفاع عن مسار اليسار',
    centerDesc: 'الدفاع عن مسار الوسط',
    rightDesc: 'الدفاع عن مسار اليمين',
    throwRightDesc: 'رمي إلى يمين الخصم (سحب للأعلى)',
    throwCenterDesc: 'رمي إلى الوسط (سحب لليسار)',
    throwLeftDesc: 'رمي إلى يسار الخصم (سحب للأسفل)',
    opponentHolding: (oppName: string) => `${oppName} يمسك الكرة`,
  },
  pl: {
    title: 'Stadion Goalball',
    start: 'Rozpocznij mecz',
    pause: 'Pauza',
    resume: 'Wznów',
    restart: 'Nowy mecz',
    scoreBtn: 'Wynik',
    testAudio: 'Test stereo',
    audioGuide: 'Sterowanie i tory',
    voiceCuesOn: 'Komunikaty wł.',
    voiceCuesOff: 'Komunikaty wył.',
    volumeLabel: 'Głośność stadionu',
    you: 'Ty',
    left: 'Lewo',
    center: 'Środek',
    right: 'Prawo',
    throwRight: 'Prawo rywala',
    throwLeft: 'Lewo rywala',
    throwCenter: 'Środek',
    possessionReady: 'Masz piłkę · Przesuń, aby rzucić',
    possessionBuffer: 'Zablokowana!',
    touchHint:
      'Przytrzymaj lub przeciągnij tor lewy, środkowy albo prawy do obrony. Po bloku przesuń w górę (prawo rywala), w dół (lewo rywala) lub w lewo (środek).',
    keysHint:
      'A/S/D obrona torów. Z piłką: W/Góra prawo rywala, S/Dół lewo rywala, A/Lewo środek.',
    welcomeCrowd: (oppName: string) =>
      `Witamy w Goalball! Ty kontra ${oppName}. Pierwszy do pięciu goli wygrywa.`,
    goalCrowdYou: (you: number, opp: number, oppName: string) =>
      `Gol! Ty ${you}, ${oppName} ${opp}.`,
    goalCrowdOpp: (oppName: string, you: number, opp: number) =>
      `Gol dla ${oppName}. Ty ${you}, ${oppName} ${opp}.`,
    winCrowd: (you: number, opp: number, oppName: string) =>
      `Koniec! Pokonujesz ${oppName} ${you} do ${opp}.`,
    lossCrowd: (you: number, opp: number, oppName: string) =>
      `Koniec! ${oppName} wygrywa ${opp} do ${you}.`,
    scoreCall: (you: number, opp: number, oppName: string) =>
      `Wynik: Ty ${you}, ${oppName} ${opp}.`,
    pausedRef: 'Pauza.',
    resumedRef: 'Wznowienie.',
    stereoTestMsg: 'Lewo niski ton, Środek podwójne kliknięcie, Prawo wysoki jasny ton.',
    guideMsg:
      'Broń, przytrzymując lub przeciągając palec w lewym, środkowym lub prawym torze. Po obronie piłka zostaje w rękach bez automatycznego rzutu. Przesuń w górę na prawo rywala, w dół na lewo rywala lub w lewo w środek.',
    leftDesc: 'Broń lewego toru',
    centerDesc: 'Broń środkowego toru',
    rightDesc: 'Broń prawego toru',
    throwRightDesc: 'Rzuć w prawo rywala (przesuń w górę)',
    throwCenterDesc: 'Rzuć w środek (przesuń w lewo)',
    throwLeftDesc: 'Rzuć w lewo rywala (przesuń w dół)',
    opponentHolding: (oppName: string) => `${oppName} trzyma piłkę`,
  },
  es: {
    title: 'Estadio Goalball',
    start: 'Iniciar partido',
    pause: 'Pausa',
    resume: 'Reanudar',
    restart: 'Nuevo partido',
    scoreBtn: 'Marcador',
    testAudio: 'Prueba estéreo',
    audioGuide: 'Controles y carriles',
    voiceCuesOn: 'Anuncios act.',
    voiceCuesOff: 'Anuncios des.',
    volumeLabel: 'Volumen del estadio',
    you: 'Tú',
    left: 'Izquierda',
    center: 'Centro',
    right: 'Derecha',
    throwRight: 'Der. rival',
    throwLeft: 'Izq. rival',
    throwCenter: 'Centro',
    possessionReady: 'Posesión · Desliza para lanzar',
    possessionBuffer: '¡Bloqueo!',
    touchHint:
      'Mantén o arrastra en el carril Izquierdo, Centro o Derecho para defender. Tras bloquear, desliza arriba (derecha rival), abajo (izquierda rival) o izquierda (centro).',
    keysHint:
      'A/S/D defienden carriles. Con balón: W/Arriba derecha rival, S/Abajo izquierda rival, A/Izquierda centro.',
    welcomeCrowd: (oppName: string) =>
      `¡Bienvenido a Goalball! Tú contra ${oppName}. Primero a cinco goles gana.`,
    goalCrowdYou: (you: number, opp: number, oppName: string) =>
      `¡Gol! Tú ${you}, ${oppName} ${opp}.`,
    goalCrowdOpp: (oppName: string, you: number, opp: number) =>
      `Gol de ${oppName}. Tú ${you}, ${oppName} ${opp}.`,
    winCrowd: (you: number, opp: number, oppName: string) =>
      `¡Final! Vences a ${oppName}, ${you} a ${opp}.`,
    lossCrowd: (you: number, opp: number, oppName: string) =>
      `¡Final! ${oppName} gana, ${opp} a ${you}.`,
    scoreCall: (you: number, opp: number, oppName: string) =>
      `Marcador: tú ${you}, ${oppName} ${opp}.`,
    pausedRef: 'Partido en pausa.',
    resumedRef: 'Partido reanudado.',
    stereoTestMsg: 'Izquierda grave suave, Centro doble clic, Derecha agudo brillante.',
    guideMsg:
      'Defiende manteniendo o arrastrando en el carril Izquierdo, Centro o Derecho. Tras un bloqueo el balón se mantiene en tus manos sin lanzarse solo. Desliza arriba para lanzar a la derecha del rival, abajo a su izquierda o izquierda al centro.',
    leftDesc: 'Defender carril izquierdo',
    centerDesc: 'Defender carril central',
    rightDesc: 'Defender carril derecho',
    throwRightDesc: 'Lanzar a la derecha del rival (deslizar arriba)',
    throwCenterDesc: 'Lanzar al centro (deslizar izquierda)',
    throwLeftDesc: 'Lanzar a la izquierda del rival (deslizar abajo)',
    opponentHolding: (oppName: string) => `${oppName} sostiene el balón`,
  },
} as const;

export const GoalballTable: React.FC<GoalballTableProps> = ({
  view,
  yourSeat,
  names,
  soundEnabled,
  onDefend,
  onThrow,
  onStart,
  onTogglePause,
  onRestart,
  onSpeak,
}) => {
  const { locale } = useLanguage();
  const c = COPY[locale];
  const [voiceCues, setVoiceCues] = useState(true);
  const [volume, setVolume] = useState(() => goalballAudio.getVolume());
  const [liveMsg, setLiveMsg] = useState('');
  const [urgentMsg, setUrgentMsg] = useState('');
  const [showAudioTools, setShowAudioTools] = useState(false);

  const oppSeat = yourSeat === 0 ? 1 : 0;
  const yourScore = view.scores[yourSeat];
  const oppScore = view.scores[oppSeat];
  const oppName = names[oppSeat] || 'Opponent';

  const courtRef = useRef<HTMLDivElement | null>(null);
  const lastEventIdRef = useRef<number>(view.lastEvent?.id ?? 0);
  const viewRef = useRef(view);
  viewRef.current = view;

  // Pointer gesture tracking (sustained defend drag vs deliberate post-block throw swipe)
  const activePointerRef = useRef<{
    id: number;
    mode: 'defend' | 'throw';
    startX: number;
    startY: number;
    startTime: number;
    lastDefendLane: GoalballLane | null;
    throwFired: boolean;
  } | null>(null);

  const lastPulseSignalRef = useRef<{
    eventId: number;
    kind: string;
    pan: number;
    forYou: boolean;
  } | null>(null);

  // Clean up arena crowd audio on unmount
  useEffect(() => {
    goalballAudio.setEnabled(soundEnabled);
    if (!soundEnabled) {
      goalballAudio.stopArenaAmbience();
    }
    return () => {
      goalballAudio.stopArenaAmbience();
    };
  }, [soundEnabled]);

  useEffect(() => {
    if (view.phase === 'playing' || view.phase === 'serving') {
      goalballAudio.setCrowdMood('quiet');
    } else if (view.phase === 'goal-pause' || view.phase === 'finished') {
      goalballAudio.setCrowdMood('excited');
    } else {
      goalballAudio.setCrowdMood('murmur');
    }
  }, [view.phase]);

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0.1, Math.min(1, nextVol));
    setVolume(clamped);
    goalballAudio.unlock();
    goalballAudio.setVolume(clamped);
  };

  const announce = useCallback(
    (text: string, urgent = false, role: GoalballSpeakerRole = 'announcer') => {
      if (urgent) setUrgentMsg(text);
      else setLiveMsg(text);
      onSpeak(text, urgent, role);
    },
    [onSpeak]
  );

  const announceScore = useCallback(() => {
    goalballAudio.unlock();
    goalballAudio.startArenaAmbience();
    announce(
      c.scoreCall(viewRef.current.scores[yourSeat], viewRef.current.scores[oppSeat], oppName),
      true,
      'announcer'
    );
  }, [announce, c, oppName, oppSeat, yourSeat]);

  const startWithStadiumIntro = useCallback(() => {
    goalballAudio.unlock();
    goalballAudio.startArenaAmbience();
    goalballAudio.playStadiumPaChime();
    if (voiceCues) {
      announce(c.welcomeCrowd(oppName), true, 'announcer');
    }
    onStart();
  }, [announce, c, onStart, oppName, voiceCues]);

  const sendDefendLane = useCallback(
    (lane: GoalballLane | null) => {
      goalballAudio.unlock();
      goalballAudio.startArenaAmbience();
      if (lane !== null) {
        goalballAudio.playLaneSignature(lane, 0.92, LANE_STEREO_PAN[lane]);
        hapticForLaneEntry(lane);
      }
      onDefend(lane);
    },
    [onDefend]
  );

  const sendThrow = useCallback(
    (target: GoalballThrowTarget) => {
      if (!viewRef.current.youHavePossession) return;
      goalballAudio.unlock();
      goalballAudio.startArenaAmbience();
      triggerHaptic([30, 18, 45]);
      onThrow(target);
    },
    [onThrow]
  );

  // Authoritative audio & haptic feedback (ZERO verbose TTS during active play!)
  useEffect(() => {
    const ev = view.lastEvent;
    if (!ev || ev.id <= lastEventIdRef.current) return;
    lastEventIdRef.current = ev.id;

    switch (ev.kind) {
      case 'serve': {
        goalballAudio.resetRallyTracking();
        goalballAudio.setCrowdMood('quiet');
        const speed = ev.speedMultiplier ?? view.speedMultiplier;
        const incomingLane = view.ballTargetLane;
        goalballAudio.playServeWhistle(LANE_STEREO_PAN[incomingLane]);
        if (ev.seat !== yourSeat) {
          goalballAudio.playIncomingThrowCue(incomingLane, speed);
        }
        break;
      }
      case 'defend-lane': {
        // Local lane entry already triggered instant zero-latency sound/haptic in sendDefendLane
        break;
      }
      case 'move': {
        if (ev.seat === yourSeat && ev.direction) {
          goalballAudio.playMoveCue(ev.direction, ev.pan ?? 0);
        }
        break;
      }
      case 'block-success': {
        const forYou = ev.seat === yourSeat;
        const speed = ev.speedMultiplier ?? view.speedMultiplier;
        goalballAudio.playBlockSuccess(ev.pan ?? 0, speed);
        if (forYou) {
          triggerHaptic([45, 30, 65]);
          setLiveMsg(c.possessionBuffer);
        }
        lastPulseSignalRef.current = {
          eventId: ev.id,
          kind: 'block-success',
          pan: ev.pan ?? 0,
          forYou,
        };
        break;
      }
      case 'throw-ready': {
        if (ev.seat === yourSeat) {
          const lane = ev.lane ?? view.yourLane;
          goalballAudio.playThrowReadyCue(lane);
          triggerHaptic([18, 35, 22]);
          setLiveMsg(c.possessionReady);
        }
        break;
      }
      case 'throw': {
        const forYou = ev.seat === yourSeat;
        const speed = ev.speedMultiplier ?? view.speedMultiplier;
        if (forYou) {
          const targetViewerLane = ev.lane ?? 0;
          goalballAudio.playThrowReleaseCue(targetViewerLane, speed);
        } else {
          // Incoming opponent throw: use receiver-perspective ballTargetLane so Left/Right stereo is never mirrored!
          goalballAudio.playIncomingThrowCue(view.ballTargetLane, speed);
        }
        break;
      }
      case 'block-miss': {
        if (ev.seat === yourSeat) {
          goalballAudio.playBlockMiss(ev.pan ?? 0);
          lastPulseSignalRef.current = {
            eventId: ev.id,
            kind: 'block-miss',
            pan: ev.pan ?? 0,
            forYou: true,
          };
        }
        break;
      }
      case 'goal': {
        const forYou = ev.scorerSeat === yourSeat;
        goalballAudio.resetRallyTracking();
        goalballAudio.setCrowdMood('excited');
        goalballAudio.playGoal(forYou);
        lastPulseSignalRef.current = {
          eventId: ev.id,
          kind: 'goal',
          pan: 0,
          forYou,
        };
        const s0 = ev.score?.[yourSeat] ?? yourScore;
        const s1 = ev.score?.[oppSeat] ?? oppScore;
        if (voiceCues) {
          announce(
            forYou ? c.goalCrowdYou(s0, s1, oppName) : c.goalCrowdOpp(oppName, s0, s1),
            true,
            'announcer'
          );
        }
        break;
      }
      case 'win': {
        const youWon = ev.scorerSeat === yourSeat;
        goalballAudio.resetRallyTracking();
        goalballAudio.setCrowdMood('excited');
        goalballAudio.playStadiumPaChime();
        goalballAudio.playMatchEnd(youWon);
        lastPulseSignalRef.current = {
          eventId: ev.id,
          kind: 'win',
          pan: 0,
          forYou: youWon,
        };
        const s0 = ev.score?.[yourSeat] ?? yourScore;
        const s1 = ev.score?.[oppSeat] ?? oppScore;
        if (voiceCues) {
          announce(
            youWon ? c.winCrowd(s0, s1, oppName) : c.lossCrowd(s0, s1, oppName),
            true,
            'announcer'
          );
        }
        break;
      }
      case 'pause': {
        goalballAudio.setCrowdMood('murmur');
        goalballAudio.playPauseCue(true);
        if (voiceCues) announce(c.pausedRef, true, 'atlas');
        break;
      }
      case 'resume': {
        goalballAudio.setCrowdMood('quiet');
        goalballAudio.playPauseCue(false);
        if (voiceCues) announce(c.resumedRef, true, 'atlas');
        break;
      }
      case 'restart': {
        goalballAudio.resetRallyTracking();
        goalballAudio.setCrowdMood('murmur');
        if (voiceCues) announce(c.scoreCall(0, 0, oppName), true, 'announcer');
        break;
      }
    }
  }, [
    announce,
    c,
    oppName,
    oppScore,
    oppSeat,
    view.ballTargetLane,
    view.lastEvent,
    view.speedMultiplier,
    view.yourLane,
    voiceCues,
    yourScore,
    yourSeat,
  ]);

  // Keyboard support (no verbose TTS, low-latency direct lane/throw mapping)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      const v = viewRef.current;

      if (v.youHavePossession) {
        // Explicit throw mapping when holding ball after block:
        // Up/W -> Opponent's Right, Down/S -> Opponent's Left, Left/A -> Center
        if (key === 'w' || key === 'arrowup') {
          e.preventDefault();
          sendThrow('opp-right');
          return;
        }
        if (key === 's' || key === 'arrowdown') {
          e.preventDefault();
          sendThrow('opp-left');
          return;
        }
        if (key === 'a' || key === 'arrowleft') {
          e.preventDefault();
          sendThrow('center');
          return;
        }
      } else {
        // Defending lane stance keys
        if (key === 'a' || key === 'arrowleft' || key === '1') {
          e.preventDefault();
          sendDefendLane(-1);
          return;
        }
        if (key === 's' || key === 'arrowdown' || key === 'w' || key === 'arrowup' || key === '2') {
          e.preventDefault();
          sendDefendLane(0);
          return;
        }
        if (key === 'd' || key === 'arrowright' || key === '3') {
          e.preventDefault();
          sendDefendLane(1);
          return;
        }
      }

      if (e.code === 'Space') {
        e.preventDefault();
        announceScore();
      } else if (key === 'p') {
        e.preventDefault();
        goalballAudio.unlock();
        onTogglePause();
      } else if (key === 'r') {
        e.preventDefault();
        goalballAudio.unlock();
        onRestart();
      } else if (key === 'h') {
        e.preventDefault();
        goalballAudio.unlock();
        announce(c.guideMsg, true, 'atlas');
      } else if (key === 'enter') {
        if (v.phase === 'ready') {
          e.preventDefault();
          startWithStadiumIntro();
        } else if (v.phase === 'finished') {
          e.preventDefault();
          goalballAudio.unlock();
          onRestart();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        ['a', 's', 'd', 'w', 'arrowleft', 'arrowright', 'arrowdown', 'arrowup', '1', '2', '3'].includes(
          key
        ) &&
        !viewRef.current.youHavePossession
      ) {
        onDefend(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    announce,
    announceScore,
    c.guideMsg,
    onDefend,
    onRestart,
    onTogglePause,
    sendDefendLane,
    sendThrow,
    startWithStadiumIntro,
  ]);

  // Unified Pointer Gesture State Machine on the Court
  // - If player does NOT hold possession -> DEFENDING (sustained drag/hold across Left/Center/Right lanes).
  // - If player holds possession -> THROW gesture ONLY (swipe Up = Opp Right, Down = Opp Left, Left = Center).
  //   Never auto-throws; releasing without a valid directional swipe keeps possession held!
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement | null)?.closest('button')) return;
    const court = courtRef.current;
    if (!court) return;
    goalballAudio.unlock();
    goalballAudio.startArenaAmbience();

    const v = viewRef.current;
    if (v.phase === 'ready' || v.phase === 'paused' || v.phase === 'finished') return;

    try {
      court.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }

    if (v.youHavePossession) {
      activePointerRef.current = {
        id: e.pointerId,
        mode: 'throw',
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
        lastDefendLane: null,
        throwFired: false,
      };
      return;
    }

    const rect = court.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const lane = xFractionToLane(frac);
    activePointerRef.current = {
      id: e.pointerId,
      mode: 'defend',
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lastDefendLane: lane,
      throwFired: false,
    };
    sendDefendLane(lane);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = activePointerRef.current;
    if (!p || p.id !== e.pointerId) return;
    const court = courtRef.current;
    if (!court) return;

    const v = viewRef.current;

    // If a block happened mid-hold, keep finger ready without accidentally firing a throw!
    if (p.mode === 'defend' && v.youHavePossession) {
      return;
    }

    if (p.mode === 'defend') {
      const rect = court.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const lane = xFractionToLane(frac);
      if (lane !== p.lastDefendLane) {
        p.lastDefendLane = lane;
        sendDefendLane(lane);
      }
      return;
    }

    // THROW mode: require deliberate distance AND velocity before releasing
    if (p.mode === 'throw' && !p.throwFired && v.youHavePossession) {
      const dx = e.clientX - p.startX;
      const dy = e.clientY - p.startY;
      const dist = Math.hypot(dx, dy);
      const elapsedMs = Math.max(1, performance.now() - p.startTime);
      const velocity = dist / elapsedMs;

      if (dist < THROW_SWIPE_MIN_PX || velocity < THROW_SWIPE_MIN_VELOCITY) {
        return;
      }

      if (Math.abs(dy) >= Math.abs(dx)) {
        if (dy < 0) {
          p.throwFired = true;
          sendThrow('opp-right'); // Swipe Up -> Opponent's Right
        } else {
          p.throwFired = true;
          sendThrow('opp-left'); // Swipe Down -> Opponent's Left
        }
      } else if (dx < 0) {
        p.throwFired = true;
        sendThrow('center'); // Swipe Left -> Center
      }
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = activePointerRef.current;
    if (!p || p.id !== e.pointerId) return;
    if (p.mode === 'defend' && !viewRef.current.youHavePossession) {
      onDefend(null);
    }
    activePointerRef.current = null;
  };

  return (
    <section
      aria-label={c.title}
      className="relative h-full min-h-0 flex flex-col rounded-2xl bg-[#040914] border border-[#1E293B] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.55)]"
    >
      {/* Screen-reader live regions (silent during fast play except concise state shifts) */}
      <div role="status" aria-live="polite" className="sr-only">
        {liveMsg}
      </div>
      <div role="alert" aria-live="assertive" className="sr-only">
        {urgentMsg}
      </div>

      {/* FULL-SCREEN ELONGATED STADIUM GESTURE SURFACE */}
      <div
        ref={courtRef}
        role="application"
        aria-label={`${c.title}. ${c.touchHint}. ${c.keysHint}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        className="relative flex-1 min-h-0 w-full bg-[#040914] select-none touch-none overflow-hidden"
      >
        <GoalballCourtCanvas
          view={view}
          yourSeat={yourSeat}
          lastPulseSignalRef={lastPulseSignalRef}
        />

        {/* Minimal tactile 3-lane stance indicator strip aligned with court corridors */}
        {view.phase === 'playing' && !view.youHavePossession && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-11 grid grid-cols-3"
          >
            {([-1, 0, 1] as GoalballLane[]).map((lane) => {
              const active = view.yourDefending && view.yourLane === lane;
              const isLast = view.yourLane === lane;
              const activeClass =
                lane === -1
                  ? 'bg-[#38BDF8]/22 border-[#7DD3FC]'
                  : lane === 1
                    ? 'bg-[#FBBF24]/22 border-[#FDE68A]'
                    : 'bg-[#E2E8F0]/18 border-[#F8FAFC]';
              return (
                <div
                  key={lane}
                  className={`flex items-end justify-center pb-1.5 border-t transition-colors ${
                    active
                      ? activeClass
                      : isLast
                        ? 'bg-[#0C121D]/18 border-white/25'
                        : 'border-white/10'
                  } ${lane === 0 ? 'border-x border-x-white/15' : ''}`}
                >
                  <span
                    className={`text-[10px] font-bold tracking-wider uppercase ${
                      active ? 'text-[#F8FAFC]' : 'text-white/55'
                    }`}
                  >
                    {lane === -1 ? c.left : lane === 0 ? c.center : c.right}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Concise possession state cue when player holds the ball (NO auto-throw!) */}
        {view.phase === 'playing' && view.youHavePossession && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <span className="px-3.5 py-1.5 rounded-full bg-[#11151B]/90 border border-[#FBBF24]/70 text-[#FDE68A] text-xs font-extrabold shadow-lg backdrop-blur">
              {view.inBlockBuffer ? c.possessionBuffer : c.possessionReady}
            </span>
          </div>
        )}

        {view.phase === 'playing' && view.opponentHasPossession && (
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
            <span className="px-3 py-1 rounded-full bg-[#11151B]/80 border border-white/15 text-[#E2E8F0] text-[11px] font-semibold">
              {c.opponentHolding(oppName)}
            </span>
          </div>
        )}

        {(view.phase === 'ready' || view.phase === 'paused' || view.phase === 'finished') && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-4">
            <button
              type="button"
              onClick={() => {
                if (view.phase === 'ready') startWithStadiumIntro();
                else if (view.phase === 'paused') {
                  goalballAudio.unlock();
                  onTogglePause();
                } else {
                  goalballAudio.unlock();
                  onRestart();
                }
              }}
              className="pointer-events-auto min-h-[44px] px-6 rounded-full bg-[#FBBF24] text-[#11151B] font-extrabold text-sm hover:bg-[#FCD34D] flex items-center gap-2 shadow-[0_10px_30px_rgba(0,0,0,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-transform active:scale-[0.97]"
            >
              {view.phase === 'finished' ? (
                <>
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  {c.restart}
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  {view.phase === 'paused' ? c.resume : c.start}
                </>
              )}
            </button>
          </div>
        )}

        {/* Collapsed Audio Controls Popover */}
        {showAudioTools && (
          <div className="absolute inset-x-2 bottom-2 z-20 rounded-2xl bg-[#0C121D]/96 backdrop-blur border border-[#26354A] p-3 space-y-2.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F8FAFC]">{c.volumeLabel}</span>
              <button
                type="button"
                onClick={() => setShowAudioTools(false)}
                aria-label="Close"
                className="min-w-[30px] min-h-[30px] rounded-lg bg-[#162030] text-[#CBD5E1] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <label className="min-h-[36px] px-3 rounded-xl bg-[#162030] border border-[#26354A] flex items-center gap-2 text-xs text-[#CBD5E1]">
              {volume < 0.45 ? (
                <Volume1 className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" aria-hidden="true" />
              )}
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                aria-label={c.volumeLabel}
                className="flex-1 accent-[#FBBF24] cursor-pointer"
              />
              <span className="tabular-nums text-[11px] font-semibold w-9 text-end">
                {Math.round(volume * 100)}%
              </span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  goalballAudio.unlock();
                  goalballAudio.startArenaAmbience();
                  goalballAudio.playStereoTest();
                  setLiveMsg(c.stereoTestMsg);
                }}
                className="min-h-[36px] px-3 rounded-xl bg-[#162030] border border-[#26354A] text-xs font-semibold text-[#F1F5F9] flex items-center gap-1.5"
              >
                <Headphones className="w-3.5 h-3.5 text-[#2DC4B6]" aria-hidden="true" />
                {c.testAudio}
              </button>
              <button
                type="button"
                aria-pressed={voiceCues}
                onClick={() => setVoiceCues((prev) => !prev)}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                  voiceCues
                    ? 'bg-[#122D38] border-[#2DC4B6]/50 text-[#6CE8DB]'
                    : 'bg-[#162030] border-[#26354A] text-[#94A3B8]'
                }`}
              >
                {voiceCues ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {voiceCues ? c.voiceCuesOn : c.voiceCuesOff}
              </button>
              <button
                type="button"
                onClick={() => {
                  goalballAudio.unlock();
                  goalballAudio.startArenaAmbience();
                  announce(c.guideMsg, true, 'atlas');
                  setShowAudioTools(false);
                }}
                className="min-h-[36px] px-3 rounded-xl bg-[#162030] border border-[#26354A] text-xs font-semibold text-[#FBBF24]"
              >
                {c.audioGuide}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compact Off-Court Controls: Score + Match Controls + Defend/Throw Buttons */}
      <div className="shrink-0 px-2.5 py-2 space-y-1.5 border-t border-[#1C2636] bg-[#0C121D]">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 tabular-nums font-bold text-[#F8FAFC] shrink-0">
            <span className="text-[#7DD3FC]">
              {c.you} {yourScore}
            </span>
            <span className="text-[#475569]">—</span>
            <span className="text-[#FCD34D]">
              {oppScore} {oppName}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (view.phase === 'ready') startWithStadiumIntro();
                else if (view.phase === 'finished') {
                  goalballAudio.unlock();
                  onRestart();
                } else {
                  goalballAudio.unlock();
                  onTogglePause();
                }
              }}
              aria-label={
                view.phase === 'playing' || view.phase === 'serving' || view.phase === 'goal-pause'
                  ? c.pause
                  : view.phase === 'finished'
                    ? c.restart
                    : view.phase === 'paused'
                      ? c.resume
                      : c.start
              }
              className="min-h-[34px] px-2.5 rounded-lg bg-[#162030] border border-[#26354A] text-[11px] font-semibold text-[#F1F5F9] hover:bg-[#1E2C42] flex items-center gap-1"
            >
              {view.phase === 'playing' || view.phase === 'serving' || view.phase === 'goal-pause' ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : view.phase === 'finished' ? (
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {view.phase === 'playing' || view.phase === 'serving' || view.phase === 'goal-pause'
                  ? c.pause
                  : view.phase === 'finished'
                    ? c.restart
                    : view.phase === 'paused'
                      ? c.resume
                      : c.start}
              </span>
            </button>
            <button
              type="button"
              onClick={announceScore}
              className="min-h-[34px] px-2 rounded-lg bg-[#162030] border border-[#26354A] text-[11px] font-semibold text-[#F1F5F9] flex items-center gap-1"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
              {c.scoreBtn}
            </button>
            <button
              type="button"
              onClick={() => setShowAudioTools((p) => !p)}
              aria-expanded={showAudioTools}
              aria-label={c.volumeLabel}
              className="min-w-[34px] min-h-[34px] rounded-lg bg-[#162030] border border-[#26354A] text-[#CBD5E1] flex items-center justify-center"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                goalballAudio.unlock();
                onRestart();
              }}
              aria-label={c.restart}
              className="min-w-[34px] min-h-[34px] rounded-lg bg-[#162030] border border-[#26354A] text-[#CBD5E1] flex items-center justify-center"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Context-switched Accessible Controls: Defend Lanes vs Post-Block Throw Targets */}
        {view.youHavePossession ? (
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={c.possessionReady}>
            <button
              type="button"
              onClick={() => sendThrow('opp-right')}
              aria-label={c.throwRightDesc}
              className="min-h-[44px] rounded-xl bg-[#2A2210] border border-[#FBBF24]/70 text-[#FDE68A] text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.96]"
            >
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{c.throwRight}</span>
            </button>
            <button
              type="button"
              onClick={() => sendThrow('center')}
              aria-label={c.throwCenterDesc}
              className="min-h-[44px] rounded-xl bg-[#2A2210] border border-[#FBBF24]/70 text-[#FDE68A] text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.96]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{c.throwCenter}</span>
            </button>
            <button
              type="button"
              onClick={() => sendThrow('opp-left')}
              aria-label={c.throwLeftDesc}
              className="min-h-[44px] rounded-xl bg-[#2A2210] border border-[#FBBF24]/70 text-[#FDE68A] text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.96]"
            >
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{c.throwLeft}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={c.title}>
            {([-1, 0, 1] as GoalballLane[]).map((lane) => {
              const active = view.yourDefending && view.yourLane === lane;
              const label = lane === -1 ? c.left : lane === 0 ? c.center : c.right;
              const desc =
                lane === -1 ? c.leftDesc : lane === 0 ? c.centerDesc : c.rightDesc;
              return (
                <button
                  key={lane}
                  type="button"
                  aria-pressed={active}
                  aria-label={desc}
                  onPointerDown={() => sendDefendLane(lane)}
                  onPointerUp={() => onDefend(null)}
                  onPointerCancel={() => onDefend(null)}
                  onPointerLeave={() => {
                    if (active) onDefend(null);
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) sendDefendLane(lane);
                  }}
                  className={`min-h-[44px] rounded-xl border text-xs font-extrabold transition-colors active:scale-[0.97] ${
                    active
                      ? 'bg-[#123347] border-[#38BDF8] text-[#E0F2FE]'
                      : 'bg-[#162030] border-[#26354A] text-[#CBD5E1] hover:border-[#38BDF8]/50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
