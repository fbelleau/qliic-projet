import React, { useEffect, useRef } from 'react';
import {
  Music,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { NoelConfig, NoelSong, ParsedRtttlNote } from '../types/noel';
import { NOEL_SONGS } from '../lib/rtttl';
import { useLanguage } from '../contexts/LanguageContext';

interface NoelSimulatorProps {
  config: NoelConfig;
  leds: Array<string | null>;
  shiftCount: number;
  shiftRemainingMs: number;
  isLedRunning: boolean;
  speedMultiplier: number;
  potValue: number;
  selectedSong: NoelSong;
  isButtonPressed: boolean;
  isPlayingMelody: boolean;
  currentNote: ParsedRtttlNote | null;
  noteIndex: number;
  totalNotes: number;
  isAudioEnabled: boolean;
  onToggleLedRun: () => void;
  onShiftNow: () => void;
  onRandomizeColor: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  onPotChange: (val: number) => void;
  onButtonDown: () => void;
  onButtonUp: () => void;
  onStopMelody: () => void;
  onToggleAudio: () => void;
}

// Crisp 5x7 monochrome OLED bitmap glyphs for b, p, :, space, 0, 1, 2, 3
const OLED_FONT_5X7: Record<string, string[]> = {
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  b: ['10000', '10000', '11110', '10001', '10001', '10001', '11110'],
  p: ['00000', '00000', '11110', '10001', '10001', '11110', '10000'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
};

function drawOledText(
  ctx: CanvasRenderingContext2D,
  text: string,
  startX: number,
  startY: number,
  scale: number,
  color: string
) {
  ctx.fillStyle = color;
  let cursorX = startX;
  for (const ch of text) {
    const glyph = OLED_FONT_5X7[ch] ?? OLED_FONT_5X7[' '];
    for (let row = 0; row < glyph.length; row++) {
      const line = glyph[row];
      for (let col = 0; col < line.length; col++) {
        if (line[col] === '1') {
          ctx.fillRect(
            cursorX + col * scale,
            startY + row * scale,
            scale - 0.35,
            scale - 0.35
          );
        }
      }
    }
    cursorX += 6 * scale;
  }
}

export const NoelSimulator: React.FC<NoelSimulatorProps> = ({
  config,
  leds,
  shiftCount,
  shiftRemainingMs,
  isLedRunning,
  speedMultiplier,
  potValue,
  selectedSong,
  isButtonPressed,
  isPlayingMelody,
  currentNote,
  noteIndex,
  totalNotes,
  isAudioEnabled,
  onToggleLedRun,
  onShiftNow,
  onRandomizeColor,
  onReset,
  onSpeedChange,
  onPotChange,
  onButtonDown,
  onButtonUp,
  onStopMelody,
  onToggleAudio,
}) => {
  const { isEn, t } = useLanguage();
  const oledCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const btnDigit = isButtonPressed ? 1 : 0;
  const potDigit = selectedSong.id;

  const getSongTitle = (song: NoelSong) =>
    isEn
      ? song.id === 1
        ? 'Jingle Bells'
        : song.id === 2
        ? 'Silent Night'
        : 'We Wish You a Merry Christmas'
      : song.title;

  const selectedSongTitle = getSongTitle(selectedSong);

  useEffect(() => {
    const canvas = oledCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Deep SSD1306 OLED glass background
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, w, h);

    // Subtle pixel matrix grid
    ctx.fillStyle = 'rgba(56, 189, 248, 0.04)';
    for (let x = 0; x < w; x += 2) {
      for (let y = 0; y < h; y += 2) {
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Blue monochrome SSD1306 glow
    ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
    ctx.shadowBlur = 4;

    // Line 1: b: 0 or b: 1
    drawOledText(ctx, `b: ${btnDigit}`, 14, 16, 4, '#38BDF8');

    // Line 2: p: 1, 2 or 3
    drawOledText(ctx, `p: ${potDigit}`, 14, 68, 4, '#38BDF8');

    ctx.shadowBlur = 0;
  }, [btnDigit, potDigit]);

  const voltage = ((potValue / 1023) * 3.3).toFixed(2);
  const knobAngleDeg = -135 + (potValue / 1023) * 270;
  const shiftProgressPct = Math.max(
    0,
    Math.min(100, ((config.shiftIntervalMs - shiftRemainingMs) / config.shiftIntervalMs) * 100)
  );
  const activeLedIndices = leds
    .map((color, idx) => (color ? idx + 1 : null))
    .filter((v): v is number => v !== null);

  const melodyPct =
    isPlayingMelody && totalNotes > 0
      ? Math.min(100, Math.round(((noteIndex + 1) / totalNotes) * 100))
      : 0;

  return (
    <section
      id="simulateur-noel"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('Simulateur matériel noel', 'noel Hardware Simulator')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            RGB {config.ledCount} LED (Pin {config.ledPin}) · OLED ({config.oledAddress}) · Pot.{' '}
            {config.potPin} · {t('Bouton', 'Button')} {config.buttonPin} · Buzzer {config.buzzerPin}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleAudio}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            isAudioEnabled
              ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
          title={t('Activer ou couper le son du buzzer', 'Enable or mute buzzer sound')}
        >
          {isAudioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{isAudioEnabled ? t('Audio actif', 'Audio on') : t('Muet', 'Muted')}</span>
        </button>
      </div>

      <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
        {/* LIVE I2C OLED SCREEN (b: 0/1 & p: 1/2/3) */}
        <div className="rounded-xl border border-slate-200 bg-slate-950 text-slate-100 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white">
              {t(
                `Écran OLED I2C 128×64 (${config.oledAddress})`,
                `I2C OLED Display 128×64 (${config.oledAddress})`
              )}
            </span>
            <span className="font-mono tabular-nums text-sky-300">
              L1: b: {btnDigit} · L2: p: {potDigit}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="rounded-lg bg-[#0A192F] p-2 border-2 border-[#1E3A5F] shadow-inner shrink-0">
              <canvas
                ref={oledCanvasRef}
                width={256}
                height={128}
                className="w-[212px] h-[106px] rounded-xs block"
                aria-label={t(
                  `Écran OLED affichant b: ${btnDigit} sur la première ligne et p: ${potDigit} sur la deuxième ligne`,
                  `OLED display showing b: ${btnDigit} on line 1 and p: ${potDigit} on line 2`
                )}
              />
            </div>

            <div className="flex-1 w-full space-y-2 text-xs">
              <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 flex items-center justify-between font-mono tabular-nums">
                <span className="text-slate-400">
                  {t(`Ligne 1 (Bouton ${config.buttonPin})`, `Line 1 (Button ${config.buttonPin})`)}
                </span>
                <span className="text-sky-300 font-bold">
                  b: {btnDigit}
                </span>
              </div>
              <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 flex items-center justify-between font-mono tabular-nums">
                <span className="text-slate-400">
                  {t(`Ligne 2 (Pot. ${config.potPin})`, `Line 2 (Pot. ${config.potPin})`)}
                </span>
                <span className="text-sky-300 font-bold">p: {potDigit}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                {isEn ? (
                  <>
                    Hold button Pin {config.buttonPin} to see{' '}
                    <span className="font-mono text-sky-300">b: 1</span>, turn the potentiometer
                    to switch <span className="font-mono text-sky-300">p: 1 / 2 / 3</span>.
                  </>
                ) : (
                  <>
                    Maintenez le bouton Pin {config.buttonPin} pour voir{' '}
                    <span className="font-mono text-sky-300">b: 1</span>, tournez le potentiomètre
                    pour basculer <span className="font-mono text-sky-300">p: 1 / 2 / 3</span>.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* TASK 1: 7-LED RGB Ring PCB */}
        <div className="rounded-xl border border-slate-200 bg-slate-950 text-slate-100 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white">
              {t(
                `Tâche 1 · Anneau RGB ${config.ledCount} LED (Pin ${config.ledPin})`,
                `Task 1 · ${config.ledCount}-LED RGB Ring (Pin ${config.ledPin})`
              )}
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              {t('Décalages :', 'Shifts:')} {shiftCount} · LED:{' '}
              {activeLedIndices.length > 0 ? `#${activeLedIndices.join(', #')}` : '—'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            {/* Circular PCB with 7 WS2812B LEDs */}
            <div className="shrink-0">
              <svg
                viewBox="0 0 200 200"
                className="w-40 h-40"
                role="img"
                aria-label={t(
                  `Anneau de ${config.ledCount} LED RGB`,
                  `${config.ledCount}-LED RGB ring`
                )}
              >
                <defs>
                  <filter id="led-glow" x="-60%" y="-60%" width="220%" height="220%">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <circle
                  cx="100"
                  cy="100"
                  r="88"
                  fill="#0B1220"
                  stroke="#334155"
                  strokeWidth="2"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="42"
                  fill="#020617"
                  stroke="#1E293B"
                  strokeWidth="1.5"
                />
                <text
                  x="100"
                  y="96"
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  WS2812B
                </text>
                <text
                  x="100"
                  y="110"
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  PIN {config.ledPin}
                </text>

                {leds.map((color, idx) => {
                  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / leds.length;
                  const radius = 65;
                  const cx = 100 + Math.cos(angle) * radius;
                  const cy = 100 + Math.sin(angle) * radius;
                  const isLit = Boolean(color);

                  return (
                    <g key={idx}>
                      <rect
                        x={cx - 13}
                        y={cy - 13}
                        width="26"
                        height="26"
                        rx="4"
                        fill="#1E293B"
                        stroke={isLit ? color ?? '#38BDF8' : '#475569'}
                        strokeWidth={isLit ? '1.8' : '1'}
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r="8.5"
                        fill={color ?? '#0F172A'}
                        filter={isLit ? 'url(#led-glow)' : undefined}
                      />
                      {isLit && (
                        <circle cx={cx - 2} cy={cy - 2} r="2.5" fill="#FFFFFF" opacity="0.65" />
                      )}
                      <text
                        x={cx}
                        y={cy + 3.2}
                        textAnchor="middle"
                        fill={isLit ? '#020617' : '#64748B'}
                        fontSize="8.5"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {idx + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* RGB Controls & Timing */}
            <div className="flex-1 w-full space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 tabular-nums">
                  <span>{t('Prochain décalage', 'Next shift')}</span>
                  <span>{(shiftRemainingMs / 1000).toFixed(1)} s</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-100"
                    style={{ width: `${shiftProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleLedRun}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                >
                  {isLedRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>{t('Pause', 'Pause')}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>{t('Démarrer', 'Start')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onShiftNow}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>{t('Décaler +1', 'Shift +1')}</span>
                </button>

                <button
                  type="button"
                  onClick={onRandomizeColor}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>{t('Couleur', 'Color')}</span>
                </button>

                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition-colors whitespace-nowrap shrink-0"
                  title={t('Réinitialiser', 'Reset')}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-400">
                  {t('Vitesse simulation', 'Simulation speed')}
                </span>
                <div className="inline-flex items-center p-0.5 bg-slate-900 border border-slate-800 rounded-lg">
                  {[1, 2, 4].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => onSpeedChange(spd)}
                      className={`px-2 py-0.5 text-[11px] font-mono font-semibold rounded-md transition-colors ${
                        speedMultiplier === spd
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {spd}×
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Button Pin 13 & Potentiometer Pin 34 on the same row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
          {/* Button Pin 13 & Buzzer Pin 4 */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900">
                  {t(
                    `Bouton (Pin ${config.buttonPin}) & Buzzer (${config.buzzerPin})`,
                    `Button (Pin ${config.buttonPin}) & Buzzer (${config.buzzerPin})`
                  )}
                </div>
                <span className="text-xs font-mono font-bold text-blue-700 tabular-nums">
                  b: {btnDigit}
                </span>
              </div>
              <div className="text-xs text-slate-500 truncate">
                {t('Chant :', 'Carol:')}{' '}
                <span className="font-semibold text-slate-800">{selectedSongTitle}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onPointerDown={onButtonDown}
                  onPointerUp={onButtonUp}
                  onPointerLeave={onButtonUp}
                  onPointerCancel={onButtonUp}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      onButtonDown();
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      onButtonUp();
                    }
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap select-none ${
                    isButtonPressed
                      ? 'bg-emerald-700 text-white scale-[0.98]'
                      : 'bg-blue-700 text-white hover:bg-blue-800'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>
                    {t(`Bouton Pin ${config.buttonPin}`, `Button Pin ${config.buttonPin}`)}
                  </span>
                </button>

                {isPlayingMelody && (
                  <button
                    type="button"
                    onClick={onStopMelody}
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop</span>
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-lg bg-slate-900 text-slate-100 px-3 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                <span className="text-slate-300 truncate">
                  {isPlayingMelody
                    ? selectedSongTitle
                    : t('Buzzer prêt', 'Buzzer ready')}
                </span>
                <span className={isPlayingMelody ? 'text-sky-300 font-semibold shrink-0' : 'text-slate-500 shrink-0'}>
                  {isPlayingMelody && currentNote
                    ? currentNote.freqHz > 0
                      ? `${currentNote.label} · ${currentNote.freqHz} Hz`
                      : t('Pause', 'Rest')
                    : '0 Hz'}
                </span>
              </div>

              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-100"
                  style={{ width: `${melodyPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* TASK 2: Potentiometer (Pin 34) + Song Selection */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                {t(`Potentiomètre (Pin ${config.potPin}) → p: ${potDigit}`, `Potentiometer (Pin ${config.potPin}) → p: ${potDigit}`)}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-600">
                {potValue} · {voltage} V
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <svg
                viewBox="0 0 72 72"
                className="w-11 h-11 shrink-0"
                role="img"
                aria-label={t(`Potentiomètre à ${potValue}`, `Potentiometer at ${potValue}`)}
              >
                <circle cx="36" cy="36" r="30" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
                <circle cx="36" cy="36" r="21" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
                <g transform={`rotate(${knobAngleDeg} 36 36)`}>
                  <line
                    x1="36"
                    y1="36"
                    x2="36"
                    y2="18"
                    stroke="#38BDF8"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
                <circle cx="36" cy="36" r="4" fill="#64748B" />
              </svg>

              <div className="flex-1 min-w-0 space-y-1">
                <label htmlFor="pot-slider" className="sr-only">
                  {t(
                    `Valeur du potentiomètre broche ${config.potPin}`,
                    `Potentiometer value on pin ${config.potPin}`
                  )}
                </label>
                <input
                  id="pot-slider"
                  type="range"
                  min={0}
                  max={1023}
                  step={1}
                  value={potValue}
                  onChange={(e) => onPotChange(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
                <div className="grid grid-cols-3 text-[10px] font-mono text-slate-500 tabular-nums">
                  <span>p: 1</span>
                  <span className="text-center">p: 2</span>
                  <span className="text-right">p: 3</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {NOEL_SONGS.map((song) => {
                const isSelected = selectedSong.id === song.id;
                const targetPot = Math.round((song.potMin + song.potMax) / 2);
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => onPotChange(targetPot)}
                    className={`text-left px-2 py-1.5 rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-white border-blue-600 ring-1 ring-blue-600/20'
                        : 'bg-white/70 border-slate-200 hover:border-slate-300'
                    }`}
                    title={getSongTitle(song)}
                  >
                    <div className="text-[10px] font-mono tabular-nums font-bold text-blue-700">
                      p: {song.id}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-900 truncate">
                      {getSongTitle(song)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
