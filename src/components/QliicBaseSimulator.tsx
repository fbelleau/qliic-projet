import React, { useEffect, useRef } from 'react';
import { FastForward, Lightbulb, Lock, RotateCcw, Unlock } from 'lucide-react';
import { QliicBaseConfig, QliicBootPhase } from '../types/qliicBase';
import { useLanguage } from '../contexts/LanguageContext';

interface QliicBaseSimulatorProps {
  config: QliicBaseConfig;
  bootPhase: QliicBootPhase;
  bootRemainingMs: number;
  bootTotalMs: number;
  potValue: number;
  isButtonPressed: boolean;
  isButtonLatched: boolean;
  isLedOn: boolean;
  userName: string;
  onUserNameChange: (name: string) => void;
  onPotChange: (val: number) => void;
  onButtonHoldChange: (held: boolean) => void;
  onToggleButtonLatch: () => void;
  onSkipBoot: () => void;
  onRestartBoot: () => void;
}

const FONT_5X7: Record<string, string[]> = {
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00000', '00100'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  b: ['10000', '10000', '11110', '10001', '10001', '10001', '11110'],
  c: ['00000', '00000', '01110', '10000', '10000', '10001', '01110'],
  d: ['00001', '00001', '01111', '10001', '10001', '10001', '01111'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  f: ['00110', '01001', '01000', '11100', '01000', '01000', '01000'],
  g: ['00000', '01111', '10001', '10001', '01111', '00001', '01110'],
  h: ['10000', '10000', '11110', '10001', '10001', '10001', '10001'],
  i: ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  j: ['00010', '00000', '00110', '00010', '00010', '10010', '01100'],
  k: ['10000', '10000', '10010', '10100', '11000', '10100', '10010'],
  l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  m: ['00000', '00000', '11010', '10101', '10101', '10101', '10001'],
  n: ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
  o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  p: ['00000', '11110', '10001', '10001', '11110', '10000', '10000'],
  q: ['00000', '01111', '10001', '10001', '01111', '00001', '00001'],
  r: ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
  s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  t: ['01000', '01000', '11100', '01000', '01000', '01001', '00110'],
  u: ['00000', '00000', '10001', '10001', '10001', '10011', '01101'],
  v: ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
  w: ['00000', '00000', '10001', '10001', '10101', '10101', '01010'],
  x: ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
  y: ['00000', '10001', '10001', '01111', '00001', '10001', '01110'],
  z: ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
};

function stripAccents(ch: string): string {
  return ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function drawBitmapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  scale: number,
  color: string,
  maxWidth?: number
) {
  ctx.fillStyle = color;
  let cx = x;
  let cy = y;
  const stepX = 6 * scale;
  const lineH = 9 * scale;

  for (const rawCh of text) {
    const ch = FONT_5X7[rawCh] ? rawCh : stripAccents(rawCh);
    if (maxWidth && cx + 5 * scale > x + maxWidth && cx > x) {
      cx = x;
      cy += lineH;
    }
    const glyph = FONT_5X7[ch] ?? FONT_5X7[ch.toUpperCase()] ?? FONT_5X7[' '];
    for (let row = 0; row < glyph.length; row++) {
      const bits = glyph[row];
      for (let col = 0; col < bits.length; col++) {
        if (bits[col] === '1') {
          ctx.fillRect(cx + col * scale, cy + row * scale, scale - 0.35, scale - 0.35);
        }
      }
    }
    cx += stepX;
  }
}

export const QliicBaseSimulator: React.FC<QliicBaseSimulatorProps> = ({
  config,
  bootPhase,
  bootRemainingMs,
  bootTotalMs,
  potValue,
  isButtonPressed,
  isButtonLatched,
  isLedOn,
  userName,
  onUserNameChange,
  onPotChange,
  onButtonHoldChange,
  onToggleButtonLatch,
  onSkipBoot,
  onRestartBoot,
}) => {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const btnDigit = isButtonPressed ? 1 : 0;
  const voltage = ((potValue / 1023) * 3.3).toFixed(2);
  const knobAngleDeg = -135 + (potValue / 1023) * 270;
  const isBooting = bootPhase !== 'running';
  const totalSec = Math.round(bootTotalMs / 1000);
  const bootPct = Math.max(0, Math.min(100, ((bootTotalMs - bootRemainingMs) / Math.max(1, bootTotalMs)) * 100));
  const cleanName = userName.trim() || 'AJOUTE TON NOM';
  const greetingText = `Bonjour ${cleanName}`;

  const line1Text =
    bootPhase === 'led_blink'
      ? ''
      : bootPhase === 'splash_qliic'
      ? 'QliiC'
      : bootPhase === 'splash_bonjour'
      ? greetingText
      : `B${config.buttonPin}: ${btnDigit}`;
  const line2Text = bootPhase === 'running' ? `P${config.potPin}: ${potValue}` : '';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.04)';
    for (let x = 0; x < w; x += 2) {
      for (let y = 0; y < h; y += 2) {
        ctx.fillRect(x, y, 1, 1);
      }
    }

    if (bootPhase === 'led_blink') {
      // OLED not yet initialized during the 3x startup LED blink
      ctx.shadowBlur = 0;
      return;
    }

    ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
    ctx.shadowBlur = 4;

    if (bootPhase === 'splash_qliic') {
      drawBitmapText(ctx, 'QliiC', 10, 16, 4, '#38BDF8');
    } else if (bootPhase === 'splash_bonjour') {
      drawBitmapText(ctx, greetingText, 8, 16, 3.6, '#38BDF8', w - 16);
    } else {
      drawBitmapText(ctx, line1Text, 8, 16, 3.8, '#38BDF8');
      drawBitmapText(ctx, line2Text, 8, 66, 3.8, '#38BDF8');
    }

    ctx.shadowBlur = 0;
  }, [bootPhase, btnDigit, greetingText, line1Text, line2Text]);

  const blinkFreqHz = potValue > 0 ? (1000 / (potValue * 2)).toFixed(2) : t('Fixe', 'Steady');

  const phaseLabel =
    bootPhase === 'led_blink'
      ? t('1/3 · Clignotement LED ×3 (3 s)', '1/3 · LED Blink ×3 (3 s)')
      : bootPhase === 'splash_qliic'
      ? t('2/3 · Écran « QliiC » (2 s)', '2/3 · "QliiC" Splash (2 s)')
      : bootPhase === 'splash_bonjour'
      ? t('3/3 · Message « Bonjour » (2 s)', '3/3 · "Bonjour" Greeting (2 s)')
      : t('Lecture continue', 'Continuous readout');

  return (
    <section
      id="simulateur-qliic"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('Simulateur qliic-led', 'qliic-led Simulator')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            OLED ({config.oledAddress}) · B{config.buttonPin} (pull-up) · P{config.potPin} (0–1023)
            · LED Pin {config.ledPin}
          </p>
        </div>

        <button
          type="button"
          onClick={onRestartBoot}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          title={t(
            `Revoir la séquence de démarrage complète (${totalSec} s)`,
            `Replay the full ${totalSec} s startup sequence`
          )}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t(`Redémarrer (${totalSec} s)`, `Restart (${totalSec} s)`)}</span>
        </button>
      </div>

      <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
        {/* Live SSD1306 OLED Module */}
        <div className="rounded-xl border border-slate-200 bg-slate-950 text-slate-100 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white">
              {t(
                `Écran OLED I2C 128×64 (${config.oledAddress})`,
                `I2C OLED Display 128×64 (${config.oledAddress})`
              )}
            </span>
            <span className="font-mono tabular-nums text-sky-300">
              {isBooting
                ? `${phaseLabel} · ${(bootRemainingMs / 1000).toFixed(1)} s`
                : phaseLabel}
            </span>
          </div>

          <div className="flex justify-center">
            <div className="rounded-xl bg-[#0A192F] p-3 border-2 border-[#1E3A5F] shadow-inner">
              <canvas
                ref={canvasRef}
                width={256}
                height={128}
                className="w-[256px] sm:w-[296px] h-auto rounded-xs block"
                aria-label={
                  bootPhase === 'led_blink'
                    ? t(
                        'Écran OLED éteint pendant les 3 clignotements de démarrage de la LED',
                        'OLED display off during the 3 startup LED blinks'
                      )
                    : t(
                        `Écran OLED affichant ${line1Text}${line2Text ? ` et ${line2Text}` : ''}`,
                        `OLED display showing ${line1Text}${line2Text ? ` and ${line2Text}` : ''}`
                      )
                }
              />
            </div>
          </div>

          {isBooting ? (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-300 tabular-nums">
                <span>
                  {bootPhase === 'led_blink'
                    ? t('LED ×3 (OLED pas encore initialisé)', 'LED ×3 (OLED not initialized yet)')
                    : bootPhase === 'splash_qliic'
                    ? 'OLED: QliiC (2 s)'
                    : `OLED: ${greetingText} (2 s)`}
                </span>
                <button
                  type="button"
                  onClick={onSkipBoot}
                  className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-sans font-semibold shrink-0"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>{t('Passer le démarrage', 'Skip startup')}</span>
                </button>
              </div>
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-100"
                  style={{ width: `${bootPct}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
              <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 flex items-center justify-between">
                <span className="text-slate-400">{t('Ligne 1', 'Line 1')}</span>
                <span className="text-sky-300 font-bold">{line1Text}</span>
              </div>
              <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 flex items-center justify-between">
                <span className="text-slate-400">{t('Ligne 2', 'Line 2')}</span>
                <span className="text-sky-300 font-bold">{line2Text}</span>
              </div>
            </div>
          )}
        </div>

        {/* Objective 1: Custom startup name */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <label htmlFor="qliic-user-name" className="text-xs font-semibold text-slate-800">
            {t('Objectif 1 · Nom (« Bonjour … »)', 'Objective 1 · Name ("Bonjour …")')}
          </label>
          <input
            id="qliic-user-name"
            type="text"
            value={userName}
            maxLength={24}
            onChange={(e) => onUserNameChange(e.target.value)}
            placeholder="AJOUTE TON NOM"
            className="w-48 sm:w-56 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* LED Pin 2 Blinking Indicator */}
        <div className="rounded-xl border border-slate-200 bg-slate-950 text-slate-100 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center border transition-all duration-75 shrink-0"
              style={{
                backgroundColor: isLedOn ? '#38BDF8' : '#0F172A',
                borderColor: isLedOn ? '#BAE6FD' : '#334155',
                boxShadow: isLedOn ? '0 0 22px rgba(56, 189, 248, 0.85)' : 'none',
              }}
            >
              <Lightbulb className={`w-5 h-5 ${isLedOn ? 'text-slate-950' : 'text-slate-600'}`} />
            </div>
            <div>
              <div className="text-xs font-bold text-white">LED (GPIO {config.ledPin})</div>
              <div className="text-xs text-slate-400 mt-0.5">
                {bootPhase === 'led_blink'
                  ? t(
                      `Séquence démarrage : ${config.blinkCount}× (${config.blinkMs} ms ON / ${config.blinkMs} ms OFF)`,
                      `Startup sequence: ${config.blinkCount}× (${config.blinkMs} ms ON / ${config.blinkMs} ms OFF)`
                    )
                  : isBooting
                  ? t('Éteinte pendant les messages OLED', 'Off during OLED welcome messages')
                  : !isButtonPressed
                  ? t(
                      `Éteinte (pressez B${config.buttonPin} pour activer)`,
                      `Off (press B${config.buttonPin} to enable)`
                    )
                  : potValue === 0
                  ? t('Allumée / 0 ms', 'ON / 0 ms')
                  : t(
                      `Clignotement : ${potValue} ms ON / ${potValue} ms OFF`,
                      `Blinking: ${potValue} ms ON / ${potValue} ms OFF`
                    )}
              </div>
            </div>
          </div>

          <div className="text-right font-mono tabular-nums shrink-0">
            <div className={`text-sm font-bold ${isLedOn ? 'text-sky-300' : 'text-slate-500'}`}>
              {isLedOn ? 'ON' : 'OFF'}
            </div>
            <div className="text-[11px] text-slate-400">
              {bootPhase === 'led_blink'
                ? '1.00 Hz'
                : !isBooting && isButtonPressed
                ? potValue > 0
                  ? `${blinkFreqHz} Hz`
                  : t('Fixe', 'Steady')
                : t('Inactif', 'Idle')}
            </div>
          </div>
        </div>

        {/* Button Pin 13 & Potentiometer Pin 34 on the same row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
          {/* Push Button Pin 13 with Internal Pull-up */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">
                  {t(`Bouton (Pin ${config.buttonPin})`, `Button (Pin ${config.buttonPin})`)}
                </span>
                <span
                  className={`text-xs font-mono tabular-nums font-bold ${
                    isButtonPressed ? 'text-blue-700' : 'text-slate-600'
                  }`}
                >
                  B{config.buttonPin}: {btnDigit}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                {t('Pull-up :', 'Pull-up:')} {isButtonPressed ? 'LOW (GND)' : 'HIGH (3.3V)'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onPointerDown={() => onButtonHoldChange(true)}
                onPointerUp={() => onButtonHoldChange(false)}
                onPointerLeave={() => onButtonHoldChange(false)}
                onPointerCancel={() => onButtonHoldChange(false)}
                className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap select-none ${
                  isButtonPressed
                    ? 'bg-emerald-700 text-white scale-[0.98]'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
              >
                {t(`Maintenir B${config.buttonPin}`, `Hold B${config.buttonPin}`)}
              </button>

              <button
                type="button"
                onClick={onToggleButtonLatch}
                className={`inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  isButtonLatched
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {isButtonLatched ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                <span>{isButtonLatched ? t('Pressé', 'Latched') : t('Verrouiller', 'Latch')}</span>
              </button>
            </div>
          </div>

          {/* Potentiometer Pin 34 (0..1023 ms) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                {t(`Potentiomètre (Pin ${config.potPin})`, `Potentiometer (Pin ${config.potPin})`)}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-600">
                {potValue} ms · {voltage} V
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

              <div className="flex-1 min-w-0 space-y-1.5">
                <label htmlFor="qliic-pot-slider" className="sr-only">
                  {t(
                    `Valeur du potentiomètre broche ${config.potPin} (0 à 1023 ms)`,
                    `Potentiometer value on pin ${config.potPin} (0 to 1023 ms)`
                  )}
                </label>
                <input
                  id="qliic-pot-slider"
                  type="range"
                  min={0}
                  max={1023}
                  step={1}
                  value={potValue}
                  onChange={(e) => onPotChange(Number(e.target.value))}
                  className="w-full accent-blue-700 cursor-pointer"
                />
                <div className="flex flex-wrap items-center gap-1">
                  {[50, 250, 500, 1023].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onPotChange(preset)}
                      className={`px-1.5 py-0.5 text-[10px] font-mono rounded border transition-colors tabular-nums ${
                        potValue === preset
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
