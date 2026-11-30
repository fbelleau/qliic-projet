import React, { useEffect, useRef } from 'react';
import { FastForward, Lightbulb, Lock, RotateCcw, Unlock } from 'lucide-react';
import { QliicBaseConfig } from '../types/qliicBase';
import { useLanguage } from '../contexts/LanguageContext';

interface QliicBaseSimulatorProps {
  config: QliicBaseConfig;
  isBooting: boolean;
  bootRemainingMs: number;
  potValue: number;
  isButtonPressed: boolean;
  isButtonLatched: boolean;
  isLedOn: boolean;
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
  i: ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
};

function drawBitmapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  scale: number,
  color: string
) {
  ctx.fillStyle = color;
  let cx = x;
  for (const ch of text) {
    const glyph = FONT_5X7[ch] ?? FONT_5X7[ch.toUpperCase()] ?? FONT_5X7[' '];
    for (let row = 0; row < glyph.length; row++) {
      const bits = glyph[row];
      for (let col = 0; col < bits.length; col++) {
        if (bits[col] === '1') {
          ctx.fillRect(cx + col * scale, y + row * scale, scale - 0.35, scale - 0.35);
        }
      }
    }
    cx += 6 * scale;
  }
}

export const QliicBaseSimulator: React.FC<QliicBaseSimulatorProps> = ({
  config,
  isBooting,
  bootRemainingMs,
  potValue,
  isButtonPressed,
  isButtonLatched,
  isLedOn,
  onPotChange,
  onButtonHoldChange,
  onToggleButtonLatch,
  onSkipBoot,
  onRestartBoot,
}) => {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const btnDigit = isButtonPressed ? 1 : 0;
  const voltage = ((potValue / 1024) * 3.3).toFixed(2);
  const knobAngleDeg = -135 + (potValue / 1024) * 270;
  const cleanBleId = (config.bleId.trim() || 'QLC').toUpperCase().slice(0, 3);
  const bootTotalMs = Math.max(1, config.startupWaitSeconds) * 1000;
  const bootPct = Math.max(0, Math.min(100, ((bootTotalMs - bootRemainingMs) / bootTotalMs) * 100));

  const line1Text = isBooting ? 'QliiC' : `B${config.buttonPin}: ${btnDigit}`;
  const line2Text = isBooting ? `BLE: ${cleanBleId}` : `P${config.potPin}: ${potValue}`;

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

    if (isBooting) {
      ctx.shadowColor = 'rgba(253, 224, 71, 0.55)';
      ctx.shadowBlur = 4;
      drawBitmapText(ctx, line1Text, 12, 16, 4, '#FDE047');

      ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
      ctx.shadowBlur = 4;
      drawBitmapText(ctx, line2Text, 12, 70, 3.5, '#38BDF8');
    } else {
      ctx.shadowColor = btnDigit === 1 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(56, 189, 248, 0.55)';
      ctx.shadowBlur = 4;
      drawBitmapText(ctx, line1Text, 12, 16, 3.5, btnDigit === 1 ? '#FDE047' : '#38BDF8');

      ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
      ctx.shadowBlur = 4;
      drawBitmapText(ctx, line2Text, 12, 70, 3.5, '#38BDF8');
    }

    ctx.shadowBlur = 0;
  }, [btnDigit, isBooting, line1Text, line2Text]);

  const blinkFreqHz = potValue > 0 ? (1000 / (potValue * 2)).toFixed(2) : t('Fixe', 'Steady');

  return (
    <section
      id="simulateur-qliic"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('Simulateur qliic-base', 'qliic-base Simulator')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            OLED ({config.oledAddress}) · B{config.buttonPin} (pull-up) · P{config.potPin} (0–1024)
            · LED Pin {config.ledPin}
          </p>
        </div>

        <button
          type="button"
          onClick={onRestartBoot}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          title={t(
            `Revoir l'écran de démarrage ${config.startupWaitSeconds} s`,
            `Replay the ${config.startupWaitSeconds} s startup splash`
          )}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>
            {t(
              `Redémarrer (${config.startupWaitSeconds} s)`,
              `Restart (${config.startupWaitSeconds} s)`
            )}
          </span>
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
                ? t(
                    `Démarrage · ${(bootRemainingMs / 1000).toFixed(1)} s`,
                    `Startup · ${(bootRemainingMs / 1000).toFixed(1)} s`
                  )
                : t('Lecture continue', 'Continuous readout')}
            </span>
          </div>

          <div className="flex justify-center">
            <div className="rounded-xl bg-[#0A192F] p-3 border-2 border-[#1E3A5F] shadow-inner">
              <canvas
                ref={canvasRef}
                width={256}
                height={128}
                className="w-[256px] sm:w-[296px] h-auto rounded-xs block"
                aria-label={t(
                  `Écran OLED affichant ${line1Text} sur la ligne 1 et ${line2Text} sur la ligne 2`,
                  `OLED display showing ${line1Text} on line 1 and ${line2Text} on line 2`
                )}
              />
            </div>
          </div>

          {isBooting ? (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-300 tabular-nums">
                <span>
                  {t(
                    `Attente démarrage (${config.startupWaitSeconds} s)`,
                    `Startup wait (${config.startupWaitSeconds} s)`
                  )}
                </span>
                <button
                  type="button"
                  onClick={onSkipBoot}
                  className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-sans font-semibold"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>
                    {t(
                      `Passer les ${config.startupWaitSeconds} s`,
                      `Skip ${config.startupWaitSeconds} s`
                    )}
                  </span>
                </button>
              </div>
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-100"
                  style={{ width: `${bootPct}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
              <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 flex items-center justify-between">
                <span className="text-slate-400">{t('Ligne 1', 'Line 1')}</span>
                <span className={btnDigit === 1 ? 'text-amber-300 font-bold' : 'text-sky-300 font-bold'}>
                  {line1Text}
                </span>
              </div>
              <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 flex items-center justify-between">
                <span className="text-slate-400">{t('Ligne 2', 'Line 2')}</span>
                <span className="text-sky-300 font-bold">{line2Text}</span>
              </div>
            </div>
          )}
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
                {isBooting
                  ? t('Éteinte pendant l’écran de démarrage', 'Off during startup splash')
                  : !isButtonPressed
                  ? t(
                      `Éteinte (pressez B${config.buttonPin} pour activer)`,
                      `Off (press B${config.buttonPin} to enable)`
                    )
                  : potValue === 0
                  ? t('Allumée en continu (0 ms)', 'Solid ON (0 ms)')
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
              {!isBooting && isButtonPressed
                ? potValue > 0
                  ? `${blinkFreqHz} Hz`
                  : t('Fixe', 'Steady')
                : t('Inactif', 'Idle')}
            </div>
          </div>
        </div>

        {/* Potentiometer Pin 34 (0..1024 ms) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900">
              {t(
                `Potentiomètre (Pin ${config.potPin}) → P${config.potPin}: ${potValue}`,
                `Potentiometer (Pin ${config.potPin}) → P${config.potPin}: ${potValue}`
              )}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {potValue} ms · {voltage} V
            </span>
          </div>

          <div className="flex items-center gap-4">
            <svg
              viewBox="0 0 72 72"
              className="w-14 h-14 shrink-0"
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

            <div className="flex-1 space-y-2">
              <label htmlFor="qliic-pot-slider" className="sr-only">
                {t(
                  `Valeur du potentiomètre broche ${config.potPin} (0 à 1024 ms)`,
                  `Potentiometer value on pin ${config.potPin} (0 to 1024 ms)`
                )}
              </label>
              <input
                id="qliic-pot-slider"
                type="range"
                min={0}
                max={1024}
                step={1}
                value={potValue}
                onChange={(e) => onPotChange(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
              <div className="flex flex-wrap items-center justify-between gap-1">
                {[0, 100, 250, 500, 1024].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onPotChange(preset)}
                    className={`px-2 py-0.5 text-[10px] font-mono rounded border transition-colors tabular-nums ${
                      potValue === preset
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {preset} ms
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Push Button Pin 13 with Internal Pull-up */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-slate-900">
              {t(
                `Bouton Pin ${config.buttonPin} (pull-up interne)`,
                `Button Pin ${config.buttonPin} (internal pull-up)`
              )}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {t('Broche :', 'Pin:')} {isButtonPressed ? 'LOW (GND)' : 'HIGH (3.3V)'} →{' '}
              <span className={isButtonPressed ? 'text-emerald-700 font-bold' : 'text-slate-700'}>
                B{config.buttonPin}: {btnDigit}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => onButtonHoldChange(true)}
              onPointerUp={() => onButtonHoldChange(false)}
              onPointerLeave={() => onButtonHoldChange(false)}
              onPointerCancel={() => onButtonHoldChange(false)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 select-none ${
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
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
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
      </div>
    </section>
  );
};
