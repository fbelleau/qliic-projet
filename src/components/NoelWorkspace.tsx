import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DEFAULT_NOEL_CONFIG, generateNoelUbpProgram } from '../lib/noelUbpGenerator';
import { getSongForPotValue, NOEL_SONGS, parseRtttl, playBuzzerNote } from '../lib/rtttl';
import { LedShiftMode, NoelBlockId, NoelConfig, ParsedRtttlNote } from '../types/noel';
import { NoelBlocksCanvas } from './NoelBlocksCanvas';
import { NoelSimulator } from './NoelSimulator';
import { NoelSmalltalkViewer } from './NoelSmalltalkViewer';
import { MontageStepsSection } from './MontageStepsSection';
import { LanguageToggle } from './LanguageToggle';
import { useLanguage } from '../contexts/LanguageContext';
import noelWiringImg from '../assets/images/esp32_noel_9v_fixed_1796067042435.jpg';

interface NoelWorkspaceProps {
  onBackToProjects: () => void;
}

let lastPickedHue = -1;

function pickRandomRgbHex(): string {
  let hue = Math.floor(Math.random() * 360);
  if (lastPickedHue >= 0) {
    // Ensure a visibly distinct random color on every iteration (at least 45° away)
    const diff = Math.min(Math.abs(hue - lastPickedHue), 360 - Math.abs(hue - lastPickedHue));
    if (diff < 45) {
      hue = (lastPickedHue + 60 + Math.floor(Math.random() * 240)) % 360;
    }
  }
  lastPickedHue = hue;
  const sat = 88;
  const light = 54;
  // Convert HSL to HEX for bright, authentic NeoPixel colors
  const s = sat / 100;
  const l = light / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function createInitialLeds(count: number): Array<string | null> {
  return Array.from({ length: count }, (_, idx) => (idx === 0 ? pickRandomRgbHex() : null));
}

export const NoelWorkspace: React.FC<NoelWorkspaceProps> = ({ onBackToProjects }) => {
  const { lang, isEn, t } = useLanguage();
  const [config, setConfig] = useState<NoelConfig>(DEFAULT_NOEL_CONFIG);
  const [selectedBlockId, setSelectedBlockId] = useState<NoelBlockId>('led_set_random');

  // Task 1 state: 7 RGB LEDs
  const [leds, setLeds] = useState<Array<string | null>>(() =>
    createInitialLeds(DEFAULT_NOEL_CONFIG.ledCount)
  );
  const [shiftCount, setShiftCount] = useState<number>(0);
  const [isLedRunning, setIsLedRunning] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [shiftRemainingMs, setShiftRemainingMs] = useState<number>(
    DEFAULT_NOEL_CONFIG.shiftIntervalMs
  );
  const [activeLedBlockId, setActiveLedBlockId] = useState<NoelBlockId | null>('led_wait');

  // Task 2 state: Potentiometer (Pin 34), Button (Pin 13), Buzzer RTTTL (Pin 4)
  const [potValue, setPotValue] = useState<number>(170);
  const [isButtonPressed, setIsButtonPressed] = useState<boolean>(false);
  const [isPlayingMelody, setIsPlayingMelody] = useState<boolean>(false);
  const [currentNote, setCurrentNote] = useState<ParsedRtttlNote | null>(null);
  const [noteIndex, setNoteIndex] = useState<number>(0);
  const [totalNotes, setTotalNotes] = useState<number>(0);
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(true);
  const [activeMelodyBlockId, setActiveMelodyBlockId] = useState<NoelBlockId | null>('pot_read');

  const audioEnabledRef = useRef<boolean>(isAudioEnabled);
  const ledModeRef = useRef<LedShiftMode>(config.ledMode);
  const melodyTimersRef = useRef<number[]>([]);
  const ledPulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    audioEnabledRef.current = isAudioEnabled;
  }, [isAudioEnabled]);

  useEffect(() => {
    ledModeRef.current = config.ledMode;
  }, [config.ledMode]);

  const clearMelodyTimers = useCallback(() => {
    melodyTimersRef.current.forEach((id) => window.clearTimeout(id));
    melodyTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearMelodyTimers();
      if (ledPulseTimerRef.current !== null) {
        window.clearTimeout(ledPulseTimerRef.current);
      }
    };
  }, [clearMelodyTimers]);

  // Resize LED array if ledCount changes
  useEffect(() => {
    setLeds((prev) => {
      if (prev.length === config.ledCount) return prev;
      return createInitialLeds(config.ledCount);
    });
  }, [config.ledCount]);

  useEffect(() => {
    setShiftRemainingMs(config.shiftIntervalMs);
  }, [config.shiftIntervalMs]);

  const ubp = useMemo(() => generateNoelUbpProgram(config, lang), [config, lang]);
  const selectedSong = useMemo(() => getSongForPotValue(potValue), [potValue]);

  const performShift = useCallback(() => {
    setLeds((prev) => {
      if (prev.length === 0) return prev;
      if (ledModeRef.current === 'single') {
        const currentIdx = prev.findIndex((c) => c !== null);
        const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % prev.length : 0;
        const next: Array<string | null> = prev.map(() => null);
        next[nextIdx] = pickRandomRgbHex();
        return next;
      }
      const rotated: Array<string | null> = [
        prev[prev.length - 1],
        ...prev.slice(0, prev.length - 1),
      ];
      rotated[0] = pickRandomRgbHex();
      return rotated;
    });
    setShiftCount((c) => c + 1);
    setActiveLedBlockId(ledModeRef.current === 'single' ? 'led_set_random' : 'led_rotate');
    if (ledPulseTimerRef.current !== null) {
      window.clearTimeout(ledPulseTimerRef.current);
    }
    ledPulseTimerRef.current = window.setTimeout(() => {
      setActiveLedBlockId('led_wait');
    }, 220);
  }, []);

  // Task 1 independent timer loop
  useEffect(() => {
    if (!isLedRunning) return;
    const tickMs = 100;
    const timer = window.setInterval(() => {
      setShiftRemainingMs((prev) => {
        const next = prev - tickMs * speedMultiplier;
        if (next <= 0) {
          performShift();
          return config.shiftIntervalMs;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [config.shiftIntervalMs, isLedRunning, performShift, speedMultiplier]);

  const handleRandomizeColor = useCallback(() => {
    const newColor = pickRandomRgbHex();
    setLeds((prev) => {
      const idx = prev.findIndex((c) => c !== null);
      const next = prev.map(() => null as string | null);
      next[idx >= 0 ? idx : 0] = newColor;
      return next;
    });
    setSelectedBlockId('led_set_random');
  }, []);

  const handlePotChange = useCallback(
    (val: number) => {
      setPotValue(val);
      const song = getSongForPotValue(val);
      const songBlock: NoelBlockId =
        song.id === 1 ? 'select_song_1' : song.id === 2 ? 'select_song_2' : 'select_song_3';
      setSelectedBlockId(songBlock);
      if (!isPlayingMelody) {
        setActiveMelodyBlockId(songBlock);
      }
    },
    [isPlayingMelody]
  );

  const buttonHeldRef = useRef<boolean>(false);
  const buttonPulseTimerRef = useRef<number | null>(null);

  const handleStopMelody = useCallback(() => {
    clearMelodyTimers();
    setIsPlayingMelody(false);
    setIsButtonPressed(false);
    buttonHeldRef.current = false;
    setCurrentNote(null);
    setNoteIndex(0);
    setActiveMelodyBlockId('melody_poll_wait');
  }, [clearMelodyTimers]);

  const handleButtonDown = useCallback(() => {
    if (buttonHeldRef.current) return;
    buttonHeldRef.current = true;
    if (buttonPulseTimerRef.current !== null) {
      window.clearTimeout(buttonPulseTimerRef.current);
      buttonPulseTimerRef.current = null;
    }

    clearMelodyTimers();
    const parsed = parseRtttl(selectedSong.rtttl);
    if (parsed.notes.length === 0) return;

    setIsButtonPressed(true);
    setIsPlayingMelody(true);
    setTotalNotes(parsed.notes.length);
    setNoteIndex(0);
    setSelectedBlockId('oled_update');
    setActiveMelodyBlockId('play_rtttl');

    let elapsed = 0;
    parsed.notes.forEach((note, idx) => {
      const t = window.setTimeout(() => {
        setCurrentNote(note);
        setNoteIndex(idx);
        if (audioEnabledRef.current && note.freqHz > 0) {
          playBuzzerNote(note.freqHz, note.durationMs);
        }
      }, elapsed);
      melodyTimersRef.current.push(t);
      elapsed += note.durationMs;
    });

    const endTimer = window.setTimeout(() => {
      setIsPlayingMelody(false);
      setCurrentNote(null);
      setActiveMelodyBlockId('melody_poll_wait');
    }, elapsed + 40);
    melodyTimersRef.current.push(endTimer);
  }, [clearMelodyTimers, selectedSong.rtttl]);

  const handleButtonUp = useCallback(() => {
    if (!buttonHeldRef.current) return;
    buttonHeldRef.current = false;
    // Keep b: 1 visible briefly on quick taps so OLED feedback is unmistakable
    buttonPulseTimerRef.current = window.setTimeout(() => {
      if (!buttonHeldRef.current) {
        setIsButtonPressed(false);
      }
    }, 280);
  }, []);

  const handleReset = useCallback(() => {
    handleStopMelody();
    setLeds(createInitialLeds(config.ledCount));
    setShiftCount(0);
    setShiftRemainingMs(config.shiftIntervalMs);
    setIsLedRunning(true);
    setActiveLedBlockId('led_wait');
  }, [config.ledCount, config.shiftIntervalMs, handleStopMelody]);

  const handleDownloadUbp = () => {
    const blob = new Blob([ubp.fullSource], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = ubp.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const activeBlockIds = useMemo(() => {
    const list: NoelBlockId[] = [];
    if (activeLedBlockId) list.push(activeLedBlockId);
    if (activeMelodyBlockId) list.push(activeMelodyBlockId);
    return list;
  }, [activeLedBlockId, activeMelodyBlockId]);

  const updatePin = (field: 'potPin' | 'ledPin' | 'buttonPin' | 'buzzerPin', raw: string) => {
    const parsed = parseInt(raw, 10);
    setConfig((prev) => ({
      ...prev,
      [field]: Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(255, parsed)),
    }));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBackToProjects}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t('Projets QliiC pour MicroBlocks', 'QliiC Projects for MicroBlocks')}
          </button>

          <nav
            aria-label={t('Navigation projet noel', 'noel project navigation')}
            className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={onBackToProjects}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Projets (12)', 'Projects (12)')}
            </button>
            <a
              href="#blocs-visuels"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Blocs visuels', 'Visual blocks')}
            </a>
            <a
              href="#simulateur-noel"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Simulateur', 'Simulator')}
            </a>
            <a
              href="#code-smalltalk"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Code .ubp', '.ubp Code')}
            </a>
            <a
              href="#cablage-noel"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Câblage', 'Wiring')}
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={handleDownloadUbp}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Télécharger noel.ubp', 'Download noel.ubp')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1380px] w-full mx-auto px-6 py-8 space-y-10 flex-1">
        {/* Heading & Hardware Options */}
        <section className="space-y-5">
          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2 font-mono tabular-nums">
              <button
                type="button"
                onClick={onBackToProjects}
                className="font-sans font-semibold text-blue-700 hover:underline underline-offset-4"
              >
                {t('Projets', 'Projects')}
              </button>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900">noel</span>
              <span aria-hidden="true">·</span>
              <span>Pot. Pin {config.potPin}</span>
              <span aria-hidden="true">·</span>
              <span>
                RGB {config.ledCount} LED Pin {config.ledPin}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t('Bouton', 'Button')} Pin {config.buttonPin}
              </span>
              <span aria-hidden="true">·</span>
              <span>Buzzer Pin {config.buzzerPin}</span>
              <span aria-hidden="true">·</span>
              <span>OLED I2C {config.oledAddress}</span>
            </div>

            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              {t(
                `noel : Anneau RGB ${config.ledCount} LED, écran OLED I2C et 3 chants de Noël RTTTL`,
                `noel: ${config.ledCount}-LED RGB Ring, I2C OLED Display & 3 RTTTL Christmas Carols`
              )}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              {isEn ? (
                <>
                  Dual-task MicroBlocks program: Task 1 shifts an RGB LED with a new random color
                  on every iteration on pin{' '}
                  <span className="font-mono text-slate-800">{config.ledPin}</span>; Task 2 reads
                  the potentiometer (
                  <span className="font-mono text-slate-800">Pin {config.potPin}</span>) and push
                  button (<span className="font-mono text-slate-800">Pin {config.buttonPin}</span>),
                  displays <span className="font-mono text-slate-800">b: 0/1</span> (line 1) and{' '}
                  <span className="font-mono text-slate-800">p: 1/2/3</span> (line 2) on the I2C
                  OLED display, and plays the RTTTL melody on the piezo buzzer (
                  <span className="font-mono text-slate-800">Pin {config.buzzerPin}</span>).
                </>
              ) : (
                <>
                  Programme MicroBlocks à 2 tâches parallèles : la tâche 1 décale une LED RGB qui
                  change de couleur aléatoirement à chaque itération sur la broche{' '}
                  <span className="font-mono text-slate-800">{config.ledPin}</span> ; la tâche 2 lit
                  le potentiomètre (
                  <span className="font-mono text-slate-800">Pin {config.potPin}</span>) et le
                  bouton (<span className="font-mono text-slate-800">Pin {config.buttonPin}</span>),
                  affiche <span className="font-mono text-slate-800">b: 0/1</span> (1re ligne) et{' '}
                  <span className="font-mono text-slate-800">p: 1/2/3</span> (2e ligne) sur l’écran
                  OLED I2C, et joue la mélodie RTTTL sur le buzzer (
                  <span className="font-mono text-slate-800">Pin {config.buzzerPin}</span>).
                </>
              )}
            </p>
          </div>

          {/* Hardware configuration bar */}
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                {t('Mode RGB', 'RGB mode')}
              </span>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'single', label: t('1 LED décalée', '1 shifting LED') },
                    { id: 'trail', label: t('Traînée aléatoire', 'Random trail') },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setConfig((prev) => ({ ...prev, ledMode: mode.id }));
                      if (mode.id === 'single') {
                        setLeds(createInitialLeds(config.ledCount));
                      }
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      config.ledMode === mode.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                {t('Décalage', 'Shift')}
              </span>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                {[
                  { ms: 1000, label: '1 s' },
                  { ms: 500, label: t('0,5 s', '0.5 s') },
                ].map((opt) => (
                  <button
                    key={opt.ms}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, shiftIntervalMs: opt.ms }))}
                    className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      config.shiftIntervalMs === opt.ms
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
              <span className="font-semibold text-slate-700">Pot.</span>
              <input
                type="number"
                min={0}
                max={255}
                value={config.potPin}
                onChange={(e) => updatePin('potPin', e.target.value)}
                className="w-14 px-2 py-1 text-xs font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
              <span className="font-semibold text-slate-700">RGB</span>
              <input
                type="number"
                min={0}
                max={255}
                value={config.ledPin}
                onChange={(e) => updatePin('ledPin', e.target.value)}
                className="w-14 px-2 py-1 text-xs font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
              <span className="font-semibold text-slate-700">{t('Bouton', 'Button')}</span>
              <input
                type="number"
                min={0}
                max={255}
                value={config.buttonPin}
                onChange={(e) => updatePin('buttonPin', e.target.value)}
                className="w-14 px-2 py-1 text-xs font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
              <span className="font-semibold text-slate-700">Buzzer</span>
              <input
                type="number"
                min={0}
                max={255}
                value={config.buzzerPin}
                onChange={(e) => updatePin('buzzerPin', e.target.value)}
                className="w-14 px-2 py-1 text-xs font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">OLED</span>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                {(['0x3C', '0x3D'] as const).map((addr) => (
                  <button
                    key={addr}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, oledAddress: addr }))}
                    className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      config.oledAddress === addr
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {addr}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Two-Zone Workspace: Visual MicroBlocks + Live Hardware Simulator */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-7">
            <NoelBlocksCanvas
              config={config}
              activeLedBlockId={activeLedBlockId}
              activeMelodyBlockId={activeMelodyBlockId}
              selectedBlockId={selectedBlockId}
              blockMappings={ubp.blockMappings}
              onSelectBlock={setSelectedBlockId}
            />
          </div>

          <div className="xl:col-span-5">
            <NoelSimulator
              config={config}
              leds={leds}
              shiftCount={shiftCount}
              shiftRemainingMs={shiftRemainingMs}
              isLedRunning={isLedRunning}
              speedMultiplier={speedMultiplier}
              potValue={potValue}
              selectedSong={selectedSong}
              isButtonPressed={isButtonPressed}
              isPlayingMelody={isPlayingMelody}
              currentNote={currentNote}
              noteIndex={noteIndex}
              totalNotes={totalNotes}
              isAudioEnabled={isAudioEnabled}
              onToggleLedRun={() => setIsLedRunning((prev) => !prev)}
              onShiftNow={() => {
                performShift();
                setShiftRemainingMs(config.shiftIntervalMs);
              }}
              onRandomizeColor={handleRandomizeColor}
              onReset={handleReset}
              onSpeedChange={setSpeedMultiplier}
              onPotChange={handlePotChange}
              onButtonDown={handleButtonDown}
              onButtonUp={handleButtonUp}
              onStopMelody={handleStopMelody}
              onToggleAudio={() => setIsAudioEnabled((prev) => !prev)}
            />
          </div>
        </div>

        {/* Full-Width Smalltalk .ubp Source Viewer */}
        <NoelSmalltalkViewer
          ubp={ubp}
          selectedBlockId={selectedBlockId}
          activeBlockIds={activeBlockIds}
          onDownload={handleDownloadUbp}
        />

        {/* Embedded Libraries & Wiring Reference */}
        <section id="cablage-noel" className="space-y-6">
          {/* ESP32 Dupont Assembly & Pinout */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <figure className="lg:col-span-6 space-y-2.5">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video">
                <img
                  src={noelWiringImg}
                  alt={t(
                    `Montage ESP32 sur breadboard alimenté par pile 9 V, relié par câbles Dupont à l’anneau RGB ${config.ledCount} LED (Pin ${config.ledPin}), à l’écran OLED I2C, au potentiomètre (Pin ${config.potPin}), au bouton (Pin ${config.buttonPin}) et au buzzer (Pin ${config.buzzerPin})`,
                    `ESP32 mounted on a breadboard powered by a 9V battery, wired via Dupont cables to the ${config.ledCount}-LED RGB ring (Pin ${config.ledPin}), I2C OLED screen, potentiometer (Pin ${config.potPin}), push button (Pin ${config.buttonPin}), and piezo buzzer (Pin ${config.buzzerPin})`
                  )}
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="text-xs text-slate-500 leading-relaxed">
                {isEn ? (
                  <>
                    ESP32 mounted on a breadboard powered by a{' '}
                    <span className="font-mono text-slate-700">9V battery</span> with Dupont wires:{' '}
                    <span className="font-mono text-slate-700">{config.ledCount}-LED RGB</span> ring
                    (GPIO {config.ledPin}),{' '}
                    <span className="font-mono text-slate-700">I2C OLED {config.oledAddress}</span>{' '}
                    (SDA 21 / SCL 22), potentiometer (GPIO {config.potPin}), push button (GPIO{' '}
                    {config.buttonPin}), and piezo buzzer (GPIO {config.buzzerPin}).
                  </>
                ) : (
                  <>
                    Montage ESP32 branché sur breadboard avec alimentation par{' '}
                    <span className="font-mono text-slate-700">pile 9 V</span> et câbles Dupont :
                    anneau{' '}
                    <span className="font-mono text-slate-700">RGB {config.ledCount} LED</span>{' '}
                    (GPIO {config.ledPin}), écran{' '}
                    <span className="font-mono text-slate-700">OLED I2C {config.oledAddress}</span>{' '}
                    (SDA 21 / SCL 22), potentiomètre (GPIO {config.potPin}), bouton poussoir (GPIO{' '}
                    {config.buttonPin}) et buzzer piézo (GPIO {config.buzzerPin}).
                  </>
                )}
              </figcaption>
            </figure>

            <div className="lg:col-span-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  {t('Montage & câblage matériel (ESP32)', 'Hardware Assembly & Wiring (ESP32)')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('Brochage Dupont configuré pour le projet', 'Configured Dupont pinout for')}{' '}
                  <span className="font-mono">noel</span>.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">{t('Composant', 'Component')}</th>
                      <th className="py-2 pr-3 font-semibold">{t('Broche', 'Pin')}</th>
                      <th className="py-2 font-semibold">{t('Rôle', 'Role')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-semibold text-slate-900">
                        {t('Potentiomètre', 'Potentiometer')}
                      </td>
                      <td className="py-2.5 pr-3 text-blue-700 font-semibold">
                        GPIO {config.potPin}
                      </td>
                      <td className="py-2.5 font-sans text-slate-600">
                        {t('Entrée analogique (p: 1 / 2 / 3)', 'Analog input (p: 1 / 2 / 3)')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-semibold text-slate-900">
                        {t(`Anneau RGB ${config.ledCount} LED`, `${config.ledCount}-LED RGB Ring`)}
                      </td>
                      <td className="py-2.5 pr-3 text-blue-700 font-semibold">
                        GPIO {config.ledPin}
                      </td>
                      <td className="py-2.5 font-sans text-slate-600">
                        {t('Signal DIN WS2812B', 'WS2812B DIN signal')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-semibold text-slate-900">
                        {t('Bouton poussoir', 'Push button')}
                      </td>
                      <td className="py-2.5 pr-3 text-blue-700 font-semibold">
                        GPIO {config.buttonPin}
                      </td>
                      <td className="py-2.5 font-sans text-slate-600">
                        {t('Entrée numérique (b: 0 / 1)', 'Digital input (b: 0 / 1)')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-semibold text-slate-900">
                        {t('Buzzer piézo', 'Piezo buzzer')}
                      </td>
                      <td className="py-2.5 pr-3 text-blue-700 font-semibold">
                        GPIO {config.buzzerPin}
                      </td>
                      <td className="py-2.5 font-sans text-slate-600">
                        {t('Sortie PWM / Tone', 'PWM / Tone output')}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-semibold text-slate-900">
                        {t('Écran OLED SSD1306', 'SSD1306 OLED Display')}
                      </td>
                      <td className="py-2.5 pr-3 text-blue-700 font-semibold">
                        I2C ({config.oledAddress})
                      </td>
                      <td className="py-2.5 font-sans text-slate-600">
                        SDA (21) / SCL (22) · b: 0/1 &amp; p: 1/2/3
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                {t('Bibliothèques MicroBlocks embarquées', 'Embedded MicroBlocks Libraries')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  'Les 4 bibliothèques sont incluses directement dans',
                  'All 4 libraries are bundled directly inside'
                )}{' '}
                <span className="font-mono text-slate-700">noel.ubp</span>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="text-xs font-mono font-bold text-blue-700">NeoPixel</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isEn ? (
                    <>
                      Drives the {config.ledCount}-LED WS2812B ring (pin {config.ledPin}) with{' '}
                      <span className="font-mono text-slate-800">randomColor</span> and{' '}
                      <span className="font-mono text-slate-800">rotateNeoPixelsBy</span>.
                    </>
                  ) : (
                    <>
                      Pilote l’anneau de {config.ledCount} LED WS2812B (broche {config.ledPin}) avec{' '}
                      <span className="font-mono text-slate-800">randomColor</span> et{' '}
                      <span className="font-mono text-slate-800">rotateNeoPixelsBy</span>.
                    </>
                  )}
                </p>
              </div>
              <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="text-xs font-mono font-bold text-blue-700">OLED Graphics</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isEn ? (
                    <>
                      Drives the SSD1306 I2C OLED display ({config.oledAddress}) to show{' '}
                      <span className="font-mono text-slate-800">b: 0/1</span> and{' '}
                      <span className="font-mono text-slate-800">p: 1/2/3</span>.
                    </>
                  ) : (
                    <>
                      Pilote l’écran I2C SSD1306 ({config.oledAddress}) pour afficher{' '}
                      <span className="font-mono text-slate-800">b: 0/1</span> et{' '}
                      <span className="font-mono text-slate-800">p: 1/2/3</span>.
                    </>
                  )}
                </p>
              </div>
              <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="text-xs font-mono font-bold text-violet-700">Tone</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isEn ? (
                    <>
                      Generates audio frequencies on the piezo buzzer (pin {config.buzzerPin}) via{' '}
                      <span className="font-mono text-slate-800">[io:playTone]</span>.
                    </>
                  ) : (
                    <>
                      Génère les fréquences audio sur le buzzer piézoélectrique (broche{' '}
                      {config.buzzerPin}) via{' '}
                      <span className="font-mono text-slate-800">[io:playTone]</span>.
                    </>
                  )}
                </p>
              </div>
              <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="text-xs font-mono font-bold text-pink-700">Ringtone (RTTTL)</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isEn ? (
                    <>
                      Decodes the 3 RTTTL Christmas carols and calls{' '}
                      <span className="font-mono text-slate-800">play tone</span> note by note.
                    </>
                  ) : (
                    <>
                      Décode les 3 chants de Noël au format RTTTL et commande{' '}
                      <span className="font-mono text-slate-800">play tone</span> note par note.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <div className="text-xs font-semibold text-slate-900">
                {t(
                  `Plages du potentiomètre (Pin ${config.potPin}, ADC 0–1023)`,
                  `Potentiometer ranges (Pin ${config.potPin}, ADC 0–1023)`
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono text-slate-600 tabular-nums">
                {NOEL_SONGS.map((song) => {
                  const displayTitle = isEn
                    ? song.id === 1
                      ? 'Jingle Bells'
                      : song.id === 2
                      ? 'Silent Night'
                      : 'We Wish You a Merry Christmas'
                    : song.title;
                  return (
                    <div
                      key={song.id}
                      className="bg-slate-50 border border-slate-200 rounded-md px-3 py-2"
                    >
                      <div className="text-slate-900 font-semibold font-sans">{displayTitle}</div>
                      <div>
                        {song.potMin} – {song.potMax}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 4-Step Montage Section */}
        <MontageStepsSection projectId="noel" projectName="noel" />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1380px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {t(
              `Projet noel · Pot. ${config.potPin} · RGB ${config.ledCount} LED Pin ${config.ledPin} · Bouton ${config.buttonPin} · Buzzer ${config.buzzerPin} (.ubp)`,
              `Project noel · Pot. ${config.potPin} · RGB ${config.ledCount} LED Pin ${config.ledPin} · Button ${config.buttonPin} · Buzzer ${config.buzzerPin} (.ubp)`
            )}
          </span>
          <button
            type="button"
            onClick={handleDownloadUbp}
            className="font-semibold text-slate-700 hover:text-slate-900 underline-offset-4 hover:underline"
          >
            {t(`Télécharger ${ubp.fileName}`, `Download ${ubp.fileName}`)}
          </button>
        </div>
      </footer>
    </div>
  );
};
