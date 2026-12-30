import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CircleDot,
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
  formatTennisPointScore,
  getShortPointLabel,
  type TennisActionInput,
  type TennisViewState,
} from '../../shared/games/tennis';
import { tennisAudio } from '../../utils/tennisAudio';
import { TennisCourtCanvas } from './TennisCourtCanvas';

type TennisSpeakerRole = 'announcer' | 'atlas' | 'narrator';

interface TennisTableProps {
  view: TennisViewState;
  yourSeat: number;
  names: [string, string];
  soundEnabled: boolean;
  onAction: (action: TennisActionInput) => void;
  onStart: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onSpeak: (text: string, urgent?: boolean, role?: TennisSpeakerRole) => void;
}

const COPY = {
  en: {
    title: 'Grand Slam Tennis',
    start: 'Start Match',
    pause: 'Pause',
    resume: 'Resume',
    restart: 'New Match',
    scoreBtn: 'Call Score',
    testAudio: 'Stereo Check',
    guideBtn: 'Umpire Briefing',
    voicesOn: 'Umpire Voices On',
    voicesOff: 'Umpire Voices Off',
    volumeLabel: 'Stadium Volume',
    moveLeft: 'Move Left (A)',
    moveRight: 'Move Right (D)',
    swing: 'Swing / Serve (Space)',
    you: 'You',
    gamesLabel: 'Games',
    touchHint: 'One-finger swipe left or right to move · Tap court or swipe up to swing and serve',
    keysHint: 'A / D move · W or Space swing/serve · S score · P pause · R restart · H briefing',
    welcome: (oppName: string) =>
      `Ladies and gentlemen, welcome to Center Court! Today's match: you versus ${oppName}. Best of five games, first to three takes the match. Quiet please... Play!`,
    serveCall: (server: string) => `${server} to serve!`,
    pointCall: (scorer: string, scoreLabel: string) => `Point ${scorer}! ${scoreLabel}.`,
    gameCall: (winner: string, g0: number, g1: number) =>
      `Game ${winner}! The score is ${g0} games to ${g1}.`,
    winCall: (g0: number, g1: number, oppName: string) =>
      `Game, set, and match! You defeat ${oppName}, ${g0} games to ${g1}! A huge round of applause from the crowd!`,
    lossCall: (g0: number, g1: number, oppName: string) =>
      `Game, set, and match! ${oppName} wins, ${g1} games to ${g0}. Thank you, everyone, for a wonderful match!`,
    scoreCall: (ptLabel: string, gYou: number, gOpp: number, oppName: string) =>
      `Score update from the umpire: ${ptLabel}. Games: you ${gYou}, ${oppName} ${gOpp}.`,
    pausedCall: 'Time out. Play paused.',
    resumedCall: 'Quiet please. Ready... Play!',
    stereoTest: 'Stadium sound check: left, center, right.',
    briefing:
      'Umpire briefing: Use A and D to slide left or right along the baseline, and press W or Space to swing or serve as the ball reaches you. On phones, swipe left or right with one finger to move, and tap or swipe up to swing. Press S anytime to hear the score. First to three games wins!',
  },
  ar: {
    title: 'تنس البطولة الكبرى',
    start: 'ابدأ المباراة',
    pause: 'إيقاف مؤقت',
    resume: 'استئناف',
    restart: 'مباراة جديدة',
    scoreBtn: 'إعلان النتيجة',
    testAudio: 'فحص الصوت',
    guideBtn: 'تعليمات الحكم',
    voicesOn: 'صوت الحكم مفعل',
    voicesOff: 'صوت الحكم متوقف',
    volumeLabel: 'صوت الملعب',
    moveLeft: 'يسار (A)',
    moveRight: 'يمين (D)',
    swing: 'ضربة / إرسال (Space)',
    you: 'أنت',
    gamesLabel: 'الأشواط',
    touchHint: 'اسحب بإصبع واحد يميناً أو يساراً للحركة · اضغط الملعب أو اسحب للأعلى للضربة',
    keysHint: 'A / D حركة · W أو Space ضربة/إرسال · S النتيجة · P إيقاف · R إعادة · H تعليمات',
    welcome: (oppName: string) =>
      `سيداتي وسادتي، مرحباً بكم في الملعب الرئيسي! مباراة اليوم: أنت ضد ${oppName}. أول من يفوز بثلاثة أشواط يحسم المباراة. هدوء من فضلكم... العب!`,
    serveCall: (server: string) => `الإرسال لـ ${server}!`,
    pointCall: (scorer: string, scoreLabel: string) => `نقطة لـ ${scorer}! ${scoreLabel}.`,
    gameCall: (winner: string, g0: number, g1: number) =>
      `الشوط لـ ${winner}! النتيجة ${g0} أشواط مقابل ${g1}.`,
    winCall: (g0: number, g1: number, oppName: string) =>
      `الشوط والمجموعة والمباراة! تفوز على ${oppName} بنتيجة ${g0} مقابل ${g1}! تصفيق حار من الجمهور!`,
    lossCall: (g0: number, g1: number, oppName: string) =>
      `الشوط والمجموعة والمباراة! يفوز ${oppName} بنتيجة ${g1} مقابل ${g0}. شكراً للجمهور!`,
    scoreCall: (ptLabel: string, gYou: number, gOpp: number, oppName: string) =>
      `النتيجة من الحكم: ${ptLabel}. الأشواط: أنت ${gYou}، و${oppName} ${gOpp}.`,
    pausedCall: 'وقت مستقطع. توقفت المباراة.',
    resumedCall: 'هدوء من فضلكم. العب!',
    stereoTest: 'فحص صوت الملعب: يسار، وسط، يمين.',
    briefing:
      'تعليمات الحكم: استخدم A و D للحركة يميناً ويساراً، و W أو Space للضرب والإرسال. على الهاتف اسحب بإصبع واحد للحركة واضغط أو اسحب للأعلى للضرب. اضغط S لسماع النتيجة. أول من يفوز بثلاثة أشواط ينتصر.',
  },
  pl: {
    title: 'Tenis Wielkiego Szlema',
    start: 'Rozpocznij mecz',
    pause: 'Pauza',
    resume: 'Wznów',
    restart: 'Nowy mecz',
    scoreBtn: 'Ogłoś wynik',
    testAudio: 'Test stereo',
    guideBtn: 'Odprawa sędziego',
    voicesOn: 'Głos sędziego wł.',
    voicesOff: 'Głos sędziego wył.',
    volumeLabel: 'Głośność stadionu',
    moveLeft: 'W lewo (A)',
    moveRight: 'W prawo (D)',
    swing: 'Uderzenie / Serwis (Spacja)',
    you: 'Ty',
    gamesLabel: 'Gemy',
    touchHint: 'Przesuń jednym palcem w lewo lub prawo · Dotknij kortu lub przesuń w górę, aby uderzyć',
    keysHint: 'A / D ruch · W lub Spacja uderzenie · S wynik · P pauza · R nowy mecz · H odprawa',
    welcome: (oppName: string) =>
      `Szanowni państwo, witamy na korcie centralnym! Dziś zagrasz przeciwko ${oppName}. Pierwszy do trzech gemów wygrywa mecz. Cisza proszę... Gramy!`,
    serveCall: (server: string) => `Serwuje ${server}!`,
    pointCall: (scorer: string, scoreLabel: string) => `Punkt dla ${scorer}! ${scoreLabel}.`,
    gameCall: (winner: string, g0: number, g1: number) =>
      `Gem dla ${winner}! Wynik w gemach: ${g0} do ${g1}.`,
    winCall: (g0: number, g1: number, oppName: string) =>
      `Gem, set i mecz! Pokonujesz ${oppName}, ${g0} do ${g1}! Wielkie brawa od publiczności!`,
    lossCall: (g0: number, g1: number, oppName: string) =>
      `Gem, set i mecz! ${oppName} wygrywa ${g1} do ${g0}. Dziękujemy kibicom!`,
    scoreCall: (ptLabel: string, gYou: number, gOpp: number, oppName: string) =>
      `Wynik od sędziego: ${ptLabel}. Gemy: Ty ${gYou}, ${oppName} ${gOpp}.`,
    pausedCall: 'Przerwa w grze.',
    resumedCall: 'Cisza proszę. Gramy!',
    stereoTest: 'Test nagłośnienia stadionu: lewo, środek, prawo.',
    briefing:
      'Odprawa sędziego: A i D poruszają Cię wzdłuż linii końcowej, W lub Spacja to uderzenie i serwis. Na telefonie przesuń jednym palcem w lewo/prawo i dotknij lub przesuń w górę, aby uderzyć. S ogłasza wynik. Pierwszy do trzech gemów wygrywa!',
  },
  es: {
    title: 'Tenis Grand Slam',
    start: 'Iniciar partido',
    pause: 'Pausa',
    resume: 'Reanudar',
    restart: 'Nuevo partido',
    scoreBtn: 'Decir marcador',
    testAudio: 'Prueba estéreo',
    guideBtn: 'Aviso del árbitro',
    voicesOn: 'Voces del árbitro act.',
    voicesOff: 'Voces del árbitro des.',
    volumeLabel: 'Volumen del estadio',
    moveLeft: 'Izquierda (A)',
    moveRight: 'Derecha (D)',
    swing: 'Golpe / Saque (Espacio)',
    you: 'Tú',
    gamesLabel: 'Juegos',
    touchHint: 'Desliza con un dedo a izquierda o derecha · Toca la pista o desliza arriba para golpear y sacar',
    keysHint: 'A / D moverse · W o Espacio golpear · S marcador · P pausa · R reiniciar · H aviso',
    welcome: (oppName: string) =>
      `¡Damas y caballeros, bienvenidos a la Pista Central! Partido de hoy: tú contra ${oppName}. El primero en ganar tres juegos se lleva el partido. Silencio, por favor... ¡Juego!`,
    serveCall: (server: string) => `¡Saca ${server}!`,
    pointCall: (scorer: string, scoreLabel: string) => `¡Punto para ${scorer}! ${scoreLabel}.`,
    gameCall: (winner: string, g0: number, g1: number) =>
      `¡Juego para ${winner}! El marcador es ${g0} juegos a ${g1}.`,
    winCall: (g0: number, g1: number, oppName: string) =>
      `¡Juego, set y partido! ¡Vences a ${oppName}, ${g0} juegos a ${g1}! ¡Gran ovación del público!`,
    lossCall: (g0: number, g1: number, oppName: string) =>
      `¡Juego, set y partido! ${oppName} gana ${g1} juegos a ${g0}. ¡Gracias a todos por un gran partido!`,
    scoreCall: (ptLabel: string, gYou: number, gOpp: number, oppName: string) =>
      `Marcador del juez: ${ptLabel}. Juegos: tú ${gYou}, ${oppName} ${gOpp}.`,
    pausedCall: 'Tiempo muerto. Partido en pausa.',
    resumedCall: 'Silencio, por favor. Listos... ¡Juego!',
    stereoTest: 'Prueba de sonido del estadio: izquierda, centro, derecha.',
    briefing:
      'Aviso del árbitro: usa A y D para deslizarte por la línea de fondo, y W o Espacio para golpear o sacar cuando llegue la pelota. En móvil, desliza con un dedo a izquierda o derecha para moverte y toca o desliza arriba para golpear. Pulsa S para escuchar el marcador. ¡Gana el primero en tres juegos!',
  },
} as const;

export const TennisTable: React.FC<TennisTableProps> = ({
  view,
  yourSeat,
  names,
  soundEnabled,
  onAction,
  onStart,
  onTogglePause,
  onRestart,
  onSpeak,
}) => {
  const { locale } = useLanguage();
  const c = COPY[locale];
  const [voiceCues, setVoiceCues] = useState(true);
  const [volume, setVolume] = useState(() => tennisAudio.getVolume());
  const [liveMsg, setLiveMsg] = useState('');
  const [urgentMsg, setUrgentMsg] = useState('');
  const [caption, setCaption] = useState('');
  const [showAudioTools, setShowAudioTools] = useState(false);

  const oppSeat = yourSeat === 0 ? 1 : 0;
  const oppName = names[oppSeat] || 'Opponent';
  const myName = names[yourSeat] || c.you;
  const yourGames = view.games[yourSeat];
  const oppGames = view.games[oppSeat];
  const yourPtsShort = getShortPointLabel(view.points[yourSeat], view.points[oppSeat]);
  const oppPtsShort = getShortPointLabel(view.points[oppSeat], view.points[yourSeat]);

  const lastEventIdRef = useRef(view.lastEvent?.id ?? 0);
  const lastPulseSignalRef = useRef<{ eventId: number; kind: string; forYou: boolean } | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const swipeRef = useRef<{ x: number; y: number; fired: boolean } | null>(null);

  useEffect(() => {
    tennisAudio.setEnabled(soundEnabled);
    if (!soundEnabled) tennisAudio.stopArenaAmbience();
    return () => tennisAudio.stopArenaAmbience();
  }, [soundEnabled]);

  useEffect(() => {
    if (view.phase === 'playing') tennisAudio.setCrowdMood('quiet');
    else if (view.phase === 'point-pause' || view.phase === 'finished') tennisAudio.setCrowdMood('excited');
    else tennisAudio.setCrowdMood('murmur');
  }, [view.phase]);

  const announce = useCallback(
    (text: string, urgent = false, role: TennisSpeakerRole = 'announcer') => {
      setCaption(text);
      if (urgent) setUrgentMsg(text);
      else setLiveMsg(text);
      onSpeak(text, urgent, role);
    },
    [onSpeak]
  );

  const callScore = useCallback(() => {
    tennisAudio.unlock();
    tennisAudio.startArenaAmbience();
    const v = viewRef.current;
    const ptText = formatTennisPointScore(v.points, v.servingSeat, [
      names[0] || c.you,
      names[1] || oppName,
    ]);
    announce(c.scoreCall(ptText, v.games[yourSeat], v.games[oppSeat], oppName), true, 'atlas');
  }, [announce, c, names, oppName, oppSeat, yourSeat]);

  const startWithIntro = useCallback(() => {
    tennisAudio.unlock();
    tennisAudio.startArenaAmbience();
    tennisAudio.playPaChime();
    announce(c.welcome(oppName), true, 'announcer');
    onStart();
  }, [announce, c, onStart, oppName]);

  const sendAction = useCallback(
    (action: TennisActionInput) => {
      tennisAudio.unlock();
      tennisAudio.startArenaAmbience();
      onAction(action);
    },
    [onAction]
  );

  // Authoritative realistic audio & umpire calls
  useEffect(() => {
    const ev = view.lastEvent;
    if (!ev || ev.id <= lastEventIdRef.current) return;
    lastEventIdRef.current = ev.id;

    switch (ev.kind) {
      case 'serve': {
        tennisAudio.setCrowdMood('quiet');
        tennisAudio.playRacketHit(ev.pan ?? 0, 'serve', ev.speedMultiplier ?? 1);
        lastPulseSignalRef.current = { eventId: ev.id, kind: 'serve', forYou: ev.seat === yourSeat };
        if (voiceCues) {
          const srvName = ev.seat === yourSeat ? c.you : oppName;
          announce(c.serveCall(srvName), false, 'atlas');
        }
        break;
      }
      case 'hit': {
        tennisAudio.playRacketHit(ev.pan ?? 0, ev.stroke ?? 'forehand', ev.speedMultiplier ?? 1);
        lastPulseSignalRef.current = { eventId: ev.id, kind: 'hit', forYou: ev.seat === yourSeat };
        break;
      }
      case 'bounce': {
        tennisAudio.playBounce(ev.pan ?? 0, 1 - Math.abs(view.ballY - 0.1));
        lastPulseSignalRef.current = { eventId: ev.id, kind: 'bounce', forYou: false };
        break;
      }
      case 'move': {
        if (ev.seat === yourSeat) tennisAudio.playMoveSqueak(ev.pan ?? 0);
        break;
      }
      case 'miss': {
        if (ev.seat === yourSeat) tennisAudio.playSwingWhoosh(ev.pan ?? 0);
        break;
      }
      case 'net': {
        tennisAudio.playNetCord(ev.pan ?? 0);
        break;
      }
      case 'point': {
        const scorer = ev.scorerSeat === yourSeat ? c.you : oppName;
        tennisAudio.setCrowdMood('excited');
        tennisAudio.playCrowdApplause(ev.scorerSeat === yourSeat ? 1.8 : 1.0, ev.scorerSeat === yourSeat ? 1.15 : 0.6);
        announce(c.pointCall(scorer, ev.pointLabel || ''), true, 'atlas');
        break;
      }
      case 'game': {
        const winner = ev.scorerSeat === yourSeat ? c.you : oppName;
        const gYou = ev.games?.[yourSeat] ?? yourGames;
        const gOpp = ev.games?.[oppSeat] ?? oppGames;
        tennisAudio.setCrowdMood('excited');
        tennisAudio.playPaChime();
        tennisAudio.playCrowdApplause(2.2, 1.25);
        announce(c.gameCall(winner, gYou, gOpp), true, 'announcer');
        break;
      }
      case 'win': {
        const won = ev.scorerSeat === yourSeat;
        const gYou = ev.games?.[yourSeat] ?? yourGames;
        const gOpp = ev.games?.[oppSeat] ?? oppGames;
        tennisAudio.setCrowdMood('excited');
        tennisAudio.playPaChime();
        tennisAudio.playCrowdApplause(won ? 3.2 : 2.0, won ? 1.35 : 0.8);
        announce(won ? c.winCall(gYou, gOpp, oppName) : c.lossCall(gYou, gOpp, oppName), true, 'announcer');
        break;
      }
      case 'pause': {
        tennisAudio.setCrowdMood('murmur');
        announce(c.pausedCall, true, 'atlas');
        break;
      }
      case 'resume': {
        tennisAudio.setCrowdMood('quiet');
        announce(c.resumedCall, true, 'atlas');
        break;
      }
      case 'restart': {
        tennisAudio.setCrowdMood('murmur');
        announce(c.scoreCall('Love-All', 0, 0, oppName), true, 'announcer');
        break;
      }
    }
  }, [announce, c, oppGames, oppName, oppSeat, view.ballY, view.lastEvent, voiceCues, yourGames, yourSeat, myName]);

  // Windows keyboard controls: A/D slide, W/Space swing & serve, S score, P pause, R restart, H briefing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      const key = e.key.toLowerCase();
      if (key === 'a' || key === 'arrowleft') {
        e.preventDefault();
        sendAction('left');
      } else if (key === 'd' || key === 'arrowright') {
        e.preventDefault();
        sendAction('right');
      } else if (key === 'w' || key === 'arrowup' || e.code === 'Space') {
        e.preventDefault();
        if (viewRef.current.phase === 'ready') startWithIntro();
        else sendAction('swing');
      } else if (key === 's' || key === 'arrowdown') {
        e.preventDefault();
        callScore();
      } else if (key === 'p') {
        e.preventDefault();
        tennisAudio.unlock();
        onTogglePause();
      } else if (key === 'r') {
        e.preventDefault();
        tennisAudio.unlock();
        onRestart();
      } else if (key === 'h') {
        e.preventDefault();
        tennisAudio.unlock();
        announce(c.briefing, true, 'atlas');
      } else if (key === 'enter') {
        if (viewRef.current.phase === 'ready') {
          e.preventDefault();
          startWithIntro();
        } else if (viewRef.current.phase === 'finished') {
          e.preventDefault();
          tennisAudio.unlock();
          onRestart();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [announce, c.briefing, callScore, onRestart, onTogglePause, sendAction, startWithIntro]);

  // Smartphone One-Finger Swipe & Tap Controls
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement | null)?.closest('button')) {
      swipeRef.current = null;
      return;
    }
    tennisAudio.unlock();
    tennisAudio.startArenaAmbience();
    if (e.touches.length === 1) {
      const pt = e.touches[0];
      swipeRef.current = { x: pt.clientX, y: pt.clientY, fired: false };
    } else {
      swipeRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1 || !swipeRef.current || swipeRef.current.fired) return;
    const pt = e.touches[0];
    const dx = pt.clientX - swipeRef.current.x;
    const dy = pt.clientY - swipeRef.current.y;
    if (Math.abs(dx) < 26 && Math.abs(dy) < 26) return;
    swipeRef.current.fired = true;
    if (Math.abs(dx) >= Math.abs(dy)) {
      sendAction(dx < 0 ? 'left' : 'right');
    } else if (dy < 0) {
      sendAction('swing');
    }
  };

  const handleTouchEnd = () => {
    if (swipeRef.current && !swipeRef.current.fired && viewRef.current.phase === 'playing') {
      sendAction('swing');
    }
    swipeRef.current = null;
  };

  return (
    <section
      aria-label={c.title}
      className="relative h-full min-h-0 flex flex-col rounded-3xl bg-[#0A111A] border border-[#1E2E3E] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
    >
      <div role="status" aria-live="polite" className="sr-only">
        {liveMsg}
      </div>
      <div role="alert" aria-live="assertive" className="sr-only">
        {urgentMsg}
      </div>

      {/* Grand Slam Stadium Broadcast View */}
      <div
        role="application"
        aria-label={`${c.title}. ${c.touchHint}. ${c.keysHint}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          swipeRef.current = null;
        }}
        onClick={(e) => {
          if ((e.target as HTMLElement | null)?.closest('button')) return;
          tennisAudio.unlock();
          tennisAudio.startArenaAmbience();
          if (view.phase === 'playing' || view.phase === 'serving') {
            sendAction('swing');
          }
        }}
        className="relative flex-1 min-h-0 w-full bg-[#0B1726] select-none touch-none overflow-hidden cursor-pointer"
        style={{
          backgroundImage: 'url(/src/assets/images/tennis_stadium_clean_1798456650654.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <TennisCourtCanvas view={view} lastPulseSignalRef={lastPulseSignalRef} />

        {(view.phase === 'ready' || view.phase === 'paused' || view.phase === 'finished') && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-4">
            <button
              type="button"
              onClick={() => {
                if (view.phase === 'ready') startWithIntro();
                else if (view.phase === 'paused') {
                  tennisAudio.unlock();
                  onTogglePause();
                } else {
                  tennisAudio.unlock();
                  onRestart();
                }
              }}
              className="pointer-events-auto min-h-[44px] px-6 rounded-full bg-[#A3E635] text-[#0D1512] font-extrabold text-sm hover:bg-[#BEF264] flex items-center gap-2 shadow-[0_10px_30px_rgba(0,0,0,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.97]"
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
          <div className="absolute inset-x-2 bottom-2 z-20 rounded-2xl bg-[#0C141E]/96 backdrop-blur border border-[#26384E] p-3 space-y-2.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F8FAFC]">{c.volumeLabel}</span>
              <button
                type="button"
                onClick={() => setShowAudioTools(false)}
                aria-label="Close"
                className="min-w-[30px] min-h-[30px] rounded-lg bg-[#162231] text-[#CBD5E1] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <label className="min-h-[36px] px-3 rounded-xl bg-[#162231] border border-[#26384E] flex items-center gap-2 text-xs text-[#CBD5E1]">
              {volume < 0.45 ? (
                <Volume1 className="w-3.5 h-3.5 text-[#A3E635] shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#A3E635] shrink-0" aria-hidden="true" />
              )}
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => {
                  const v = Math.max(0.1, Math.min(1, parseFloat(e.target.value)));
                  setVolume(v);
                  tennisAudio.unlock();
                  tennisAudio.setVolume(v);
                }}
                aria-label={c.volumeLabel}
                className="flex-1 accent-[#A3E635] cursor-pointer"
              />
              <span className="tabular-nums text-[11px] font-semibold w-9 text-end">
                {Math.round(volume * 100)}%
              </span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  tennisAudio.unlock();
                  tennisAudio.startArenaAmbience();
                  tennisAudio.playStereoTest();
                  announce(c.stereoTest, false, 'announcer');
                }}
                className="min-h-[36px] px-3 rounded-xl bg-[#162231] border border-[#26384E] text-xs font-semibold text-[#F1F5F9] flex items-center gap-1.5"
              >
                <Headphones className="w-3.5 h-3.5 text-[#2DC4B6]" aria-hidden="true" />
                {c.testAudio}
              </button>
              <button
                type="button"
                aria-pressed={voiceCues}
                onClick={() => setVoiceCues((p) => !p)}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                  voiceCues
                    ? 'bg-[#122D2A] border-[#A3E635]/50 text-[#D9F99D]'
                    : 'bg-[#162231] border-[#26384E] text-[#94A3B8]'
                }`}
              >
                {voiceCues ? <Volume2 className="w-3.5 h-3.5" aria-hidden="true" /> : <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />}
                {voiceCues ? c.voicesOn : c.voicesOff}
              </button>
              <button
                type="button"
                onClick={() => {
                  tennisAudio.unlock();
                  tennisAudio.startArenaAmbience();
                  announce(c.briefing, true, 'atlas');
                  setShowAudioTools(false);
                }}
                className="min-h-[36px] px-3 rounded-xl bg-[#162231] border border-[#26384E] text-xs font-semibold text-[#A3E635]"
              >
                {c.guideBtn}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compact Off-Court Umpire Scoreboard & Controls */}
      <div className="shrink-0 p-2.5 space-y-2 border-t border-[#1D2D3E] bg-[#0C141E]">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 tabular-nums font-bold shrink-0">
            <span className="text-[#7DD3FC]">
              {c.you} {yourGames} ({yourPtsShort})
            </span>
            <span className="text-[#475569]">—</span>
            <span className="text-[#FCA5A5]">
              {oppName} {oppGames} ({oppPtsShort})
            </span>
          </div>
          {caption && (
            <p className="text-[#94A3B8] italic truncate text-[11px]" aria-hidden="true">
              “{caption}”
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (view.phase === 'ready') startWithIntro();
                else if (view.phase === 'finished') {
                  tennisAudio.unlock();
                  onRestart();
                } else {
                  tennisAudio.unlock();
                  onTogglePause();
                }
              }}
              className="min-h-[38px] px-3 rounded-xl bg-[#162231] border border-[#26384E] text-xs font-semibold text-[#F1F5F9] hover:bg-[#1E2F44] flex items-center gap-1.5 whitespace-nowrap"
            >
              {view.phase === 'playing' || view.phase === 'serving' || view.phase === 'point-pause' ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  {c.pause}
                </>
              ) : view.phase === 'finished' ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  {c.restart}
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  {view.phase === 'paused' ? c.resume : c.start}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={callScore}
              className="min-h-[38px] px-2.5 rounded-xl bg-[#162231] border border-[#26384E] text-xs font-semibold text-[#F1F5F9] hover:bg-[#1E2F44] flex items-center gap-1 whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#A3E635]" aria-hidden="true" />
              {c.scoreBtn}
            </button>

            <button
              type="button"
              onClick={() => setShowAudioTools((p) => !p)}
              aria-expanded={showAudioTools}
              aria-label={c.volumeLabel}
              className="min-w-[38px] min-h-[38px] rounded-xl bg-[#162231] border border-[#26384E] text-[#CBD5E1] hover:text-white flex items-center justify-center"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label={c.title}>
            <button
              type="button"
              onClick={() => sendAction('left')}
              aria-label={c.moveLeft}
              className="min-h-[42px] min-w-[44px] rounded-xl bg-[#162231] border border-[#26384E] hover:bg-[#1E2F44] text-[#F1F5F9] flex items-center justify-center active:scale-[0.95]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (view.phase === 'ready') startWithIntro();
                else sendAction('swing');
              }}
              aria-label={c.swing}
              className="min-h-[42px] px-4 rounded-xl bg-[#A3E635] text-[#0D1512] font-extrabold text-xs flex items-center gap-1 hover:bg-[#BEF264] active:scale-[0.95]"
            >
              <CircleDot className="w-3.5 h-3.5" aria-hidden="true" />
              {c.swing}
            </button>
            <button
              type="button"
              onClick={() => sendAction('right')}
              aria-label={c.moveRight}
              className="min-h-[42px] min-w-[44px] rounded-xl bg-[#162231] border border-[#26384E] hover:bg-[#1E2F44] text-[#F1F5F9] flex items-center justify-center active:scale-[0.95]"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
