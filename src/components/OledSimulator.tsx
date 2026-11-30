import React, { useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { BlockId, OledPhosphor, ProgramConfig } from '../types/microblocks';
import { useLanguage } from '../contexts/LanguageContext';

interface OledSimulatorProps {
  config: ProgramConfig;
  temperatureC: number;
  humidityPct: number;
  displayedTempC: number | null;
  displayedHumPct: number | null;
  tempHistory: number[];
  isGraphDisplayed: boolean;
  isButtonPressed: boolean;
  isButtonLatched: boolean;
  readingsCount: number;
  isRunning: boolean;
  speedMultiplier: number;
  remainingMs: number;
  activeBlockId: BlockId | null;
  onTemperatureChange: (val: number) => void;
  onHumidityChange: (val: number) => void;
  onButtonHoldChange: (held: boolean) => void;
  onToggleButtonLatch: () => void;
  onClearHistory: () => void;
  onToggleRun: () => void;
  onStep: () => void;
  onForceMeasure: () => void;
  onReset: () => void;
  onSpeedChange: (mult: number) => void;
  onPhosphorChange: (phosphor: OledPhosphor) => void;
}

const FONT_5X7: Record<string, number[]> = {
  ' ': [0x00, 0x00, 0x00, 0x00, 0x00],
  '!': [0x00, 0x00, 0x5f, 0x00, 0x00],
  '#': [0x14, 0x7f, 0x14, 0x7f, 0x14],
  '%': [0x23, 0x13, 0x08, 0x64, 0x62],
  '(': [0x00, 0x1c, 0x22, 0x41, 0x00],
  ')': [0x00, 0x41, 0x22, 0x1c, 0x00],
  '+': [0x08, 0x08, 0x3e, 0x08, 0x08],
  '-': [0x08, 0x08, 0x08, 0x08, 0x08],
  '.': [0x00, 0x60, 0x60, 0x00, 0x00],
  '/': [0x20, 0x10, 0x08, 0x04, 0x02],
  ':': [0x00, 0x36, 0x36, 0x00, 0x00],
  '°': [0x06, 0x09, 0x09, 0x06, 0x00],
  'Δ': [0x60, 0x58, 0x46, 0x58, 0x60],
  '0': [0x3e, 0x51, 0x49, 0x45, 0x3e],
  '1': [0x00, 0x42, 0x7f, 0x40, 0x00],
  '2': [0x42, 0x61, 0x51, 0x49, 0x46],
  '3': [0x21, 0x41, 0x45, 0x4b, 0x31],
  '4': [0x18, 0x14, 0x12, 0x7f, 0x10],
  '5': [0x27, 0x45, 0x45, 0x45, 0x39],
  '6': [0x3c, 0x4a, 0x49, 0x49, 0x30],
  '7': [0x01, 0x71, 0x09, 0x05, 0x03],
  '8': [0x36, 0x49, 0x49, 0x49, 0x36],
  '9': [0x06, 0x49, 0x49, 0x29, 0x1e],
  A: [0x7e, 0x11, 0x11, 0x11, 0x7e],
  B: [0x7f, 0x49, 0x49, 0x49, 0x36],
  C: [0x3e, 0x41, 0x41, 0x41, 0x22],
  D: [0x7f, 0x41, 0x41, 0x22, 0x1c],
  E: [0x7f, 0x49, 0x49, 0x49, 0x41],
  F: [0x7f, 0x09, 0x09, 0x09, 0x01],
  G: [0x3e, 0x41, 0x49, 0x49, 0x7a],
  H: [0x7f, 0x08, 0x08, 0x08, 0x7f],
  I: [0x00, 0x41, 0x7f, 0x41, 0x00],
  J: [0x20, 0x40, 0x41, 0x3f, 0x01],
  K: [0x7f, 0x08, 0x14, 0x22, 0x41],
  L: [0x7f, 0x40, 0x40, 0x40, 0x40],
  M: [0x7f, 0x02, 0x0c, 0x02, 0x7f],
  N: [0x7f, 0x04, 0x08, 0x10, 0x7f],
  O: [0x3e, 0x41, 0x41, 0x41, 0x3e],
  P: [0x7f, 0x09, 0x09, 0x09, 0x06],
  Q: [0x3e, 0x41, 0x51, 0x21, 0x5e],
  R: [0x7f, 0x09, 0x19, 0x29, 0x46],
  S: [0x46, 0x49, 0x49, 0x49, 0x31],
  T: [0x01, 0x01, 0x7f, 0x01, 0x01],
  U: [0x3f, 0x40, 0x40, 0x40, 0x3f],
  V: [0x1f, 0x20, 0x40, 0x20, 0x1f],
  W: [0x3f, 0x40, 0x38, 0x40, 0x3f],
  X: [0x63, 0x14, 0x08, 0x14, 0x63],
  Y: [0x07, 0x08, 0x70, 0x08, 0x07],
  Z: [0x61, 0x51, 0x49, 0x45, 0x43],
  a: [0x20, 0x54, 0x54, 0x54, 0x78],
  b: [0x7f, 0x48, 0x44, 0x44, 0x38],
  c: [0x38, 0x44, 0x44, 0x44, 0x20],
  d: [0x38, 0x44, 0x44, 0x48, 0x7f],
  e: [0x38, 0x54, 0x54, 0x54, 0x18],
  f: [0x08, 0x7e, 0x09, 0x01, 0x02],
  g: [0x0c, 0x52, 0x52, 0x52, 0x3e],
  h: [0x7f, 0x08, 0x04, 0x04, 0x78],
  i: [0x00, 0x44, 0x7d, 0x40, 0x00],
  j: [0x20, 0x40, 0x44, 0x3d, 0x00],
  k: [0x7f, 0x10, 0x28, 0x44, 0x00],
  l: [0x00, 0x41, 0x7f, 0x40, 0x00],
  m: [0x7c, 0x04, 0x18, 0x04, 0x78],
  n: [0x7c, 0x08, 0x04, 0x04, 0x78],
  o: [0x38, 0x44, 0x44, 0x44, 0x38],
  p: [0x7c, 0x14, 0x14, 0x14, 0x08],
  q: [0x08, 0x14, 0x14, 0x18, 0x7c],
  r: [0x7c, 0x08, 0x04, 0x04, 0x08],
  s: [0x48, 0x54, 0x54, 0x54, 0x20],
  t: [0x04, 0x3f, 0x44, 0x40, 0x20],
  u: [0x3c, 0x40, 0x40, 0x20, 0x7c],
  v: [0x1c, 0x20, 0x40, 0x20, 0x1c],
  w: [0x3c, 0x40, 0x30, 0x40, 0x3c],
  x: [0x44, 0x28, 0x10, 0x28, 0x44],
  y: [0x0c, 0x50, 0x50, 0x50, 0x3c],
  z: [0x44, 0x64, 0x54, 0x4c, 0x44],
};

function normalizeGlyphChar(ch: string): string {
  const map: Record<string, string> = {
    é: 'e',
    è: 'e',
    ê: 'e',
    à: 'a',
    â: 'a',
    î: 'i',
    ô: 'o',
    ù: 'u',
    ç: 'c',
    É: 'E',
    È: 'E',
    À: 'A',
  };
  return map[ch] ?? ch;
}

function setPixel(fb: Uint8Array, width: number, height: number, x: number, y: number) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix >= 0 && ix < width && iy >= 0 && iy < height) {
    fb[iy * width + ix] = 1;
  }
}

function drawBresenhamLine(
  fb: Uint8Array,
  width: number,
  height: number,
  x0Input: number,
  y0Input: number,
  x1Input: number,
  y1Input: number
) {
  let x0 = Math.round(x0Input);
  let y0 = Math.round(y0Input);
  const x1 = Math.round(x1Input);
  const y1 = Math.round(y1Input);
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  for (let guard = 0; guard < 300; guard++) {
    setPixel(fb, width, height, x0, y0);
    if (x0 === x1 && y0 === y1) break;
    const e2 = err * 2;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }
}

function drawBitmapText(
  buffer: Uint8Array,
  width: number,
  height: number,
  text: string,
  startX: number,
  startY: number
) {
  let cursorX = startX;
  for (let i = 0; i < text.length; i++) {
    const glyph = FONT_5X7[normalizeGlyphChar(text[i])] ?? FONT_5X7[' '];
    for (let col = 0; col < 5; col++) {
      const colBits = glyph[col];
      for (let row = 0; row < 7; row++) {
        if ((colBits >> row) & 1) {
          setPixel(buffer, width, height, cursorX + col, startY + row);
        }
      }
    }
    cursorX += 6;
  }
}

export const OledSimulator: React.FC<OledSimulatorProps> = ({
  config,
  temperatureC,
  humidityPct,
  displayedTempC,
  displayedHumPct,
  tempHistory,
  isGraphDisplayed,
  isButtonPressed,
  isButtonLatched,
  readingsCount,
  isRunning,
  speedMultiplier,
  remainingMs,
  activeBlockId,
  onTemperatureChange,
  onHumidityChange,
  onButtonHoldChange,
  onToggleButtonLatch,
  onClearHistory,
  onToggleRun,
  onStep,
  onForceMeasure,
  onReset,
  onSpeedChange,
  onPhosphorChange,
}) => {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const width = 128;
  const height = config.oledResolution === '128x32' ? 32 : 64;
  const pixelPitch = 3;
  const pin = Math.max(0, Math.round(config.buttonPin));

  const convertUnit = (valC: number) => (config.unit === 'F' ? (valC * 9) / 5 + 32 : valC);
  const unitChar = config.unit === 'F' ? 'F' : 'C';

  // Compute history variation stats
  const historyConverted = tempHistory.map(convertUnit);
  const minVal = historyConverted.length > 0 ? Math.min(...historyConverted) : null;
  const maxVal = historyConverted.length > 0 ? Math.max(...historyConverted) : null;
  const deltaVal =
    historyConverted.length >= 2
      ? historyConverted[historyConverted.length - 1] - historyConverted[0]
      : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fb = new Uint8Array(width * height);

    if (isGraphDisplayed) {
      const latestVal =
        historyConverted.length > 0
          ? historyConverted[historyConverted.length - 1]
          : displayedTempC !== null
          ? convertUnit(displayedTempC)
          : convertUnit(temperatureC);

      const deltaSign = deltaVal >= 0 ? '+' : '';
      const topLabel =
        height === 64
          ? `GRAPH ${latestVal.toFixed(1)}°${unitChar} ${deltaSign}${deltaVal.toFixed(1)}`
          : `G:${latestVal.toFixed(1)}°${unitChar} ${deltaSign}${deltaVal.toFixed(1)}`;
      drawBitmapText(fb, width, height, topLabel.slice(0, 21), 0, 1);

      const topY = height === 64 ? 16 : 10;
      const bottomY = height - 2;
      const axisX = height === 64 ? 22 : 2;
      const plotW = width - axisX - 3;
      const plotH = bottomY - topY;

      // Auto-scale min/max matching OLEDDrawGraph (minimum 2.0° span)
      let vMin =
        historyConverted.length > 0 ? Math.min(...historyConverted) : latestVal - 1;
      let vMax =
        historyConverted.length > 0 ? Math.max(...historyConverted) : latestVal + 1;
      if (vMax - vMin < 2.0) {
        const mid = (vMax + vMin) / 2;
        vMin = mid - 1.0;
        vMax = mid + 1.0;
      }
      const span = vMax - vMin || 1;

      // Left Y-axis labels on 128x64
      if (height === 64) {
        drawBitmapText(fb, width, height, `${Math.round(vMax)}°`, 0, topY);
        drawBitmapText(fb, width, height, `${Math.round(vMin)}°`, 0, bottomY - 6);
      }

      // Axes & dotted midpoint reference line
      drawBresenhamLine(fb, width, height, axisX, topY, axisX, bottomY);
      drawBresenhamLine(fb, width, height, axisX, bottomY, width - 2, bottomY);
      const midY = Math.round(topY + plotH / 2);
      for (let x = axisX + 2; x < width - 2; x += 4) {
        setPixel(fb, width, height, x, midY);
      }

      // Draw temperature variation polyline
      const samples = historyConverted.length > 0 ? historyConverted : [latestVal];
      const mapY = (v: number) =>
        bottomY - 1 - Math.round(((v - vMin) / span) * Math.max(1, plotH - 2));

      if (samples.length === 1) {
        const cx = axisX + 3;
        const cy = mapY(samples[0]);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            setPixel(fb, width, height, cx + dx, cy + dy);
          }
        }
      } else {
        let prevX = axisX + 2;
        let prevY = mapY(samples[0]);
        for (let i = 1; i < samples.length; i++) {
          const cx = axisX + 2 + Math.round((i * (plotW - 2)) / (samples.length - 1));
          const cy = mapY(samples[i]);
          drawBresenhamLine(fb, width, height, prevX, prevY, cx, cy);
          prevX = cx;
          prevY = cy;
        }
        // Highlight latest point with a crisp 3x3 pixel marker
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            setPixel(fb, width, height, prevX + dx, prevY + dy);
          }
        }
      }
    } else if (displayedTempC !== null) {
      const header = (config.headerTitle || 'TEMP DHT20').slice(0, 21);
      const tempStr = convertUnit(displayedTempC).toFixed(1);

      if (height === 64) {
        drawBitmapText(fb, width, height, header, 0, 2);
        for (let x = 0; x < width; x += 2) {
          fb[13 * width + x] = 1;
        }
        drawBitmapText(fb, width, height, `Temp: ${tempStr} °${unitChar}`, 0, 24);
        if (config.showHumidity && displayedHumPct !== null) {
          drawBitmapText(fb, width, height, `Hum:  ${Math.round(displayedHumPct)} %`, 0, 44);
        }
      } else {
        drawBitmapText(fb, width, height, header.slice(0, 20), 0, 1);
        drawBitmapText(fb, width, height, `T:${tempStr}°${unitChar}`, 0, 12);
        if (config.showHumidity && displayedHumPct !== null) {
          drawBitmapText(fb, width, height, `H:${Math.round(displayedHumPct)}%`, 0, 23);
        }
      }
    }

    ctx.fillStyle = '#070B12';
    ctx.fillRect(0, 0, width * pixelPitch, height * pixelPitch);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const isLit = fb[y * width + x] === 1;
        if (isLit) {
          if (config.oledPhosphor === 'dual') {
            ctx.fillStyle = y < 16 ? '#FACC15' : '#38BDF8';
          } else if (config.oledPhosphor === 'white') {
            ctx.fillStyle = '#F8FAFC';
          } else {
            ctx.fillStyle = '#38BDF8';
          }
          ctx.fillRect(
            x * pixelPitch + 0.35,
            y * pixelPitch + 0.35,
            pixelPitch - 0.7,
            pixelPitch - 0.7
          );
        } else {
          ctx.fillStyle = '#0E1524';
          ctx.fillRect(
            x * pixelPitch + 0.6,
            y * pixelPitch + 0.6,
            pixelPitch - 1.2,
            pixelPitch - 1.2
          );
        }
      }
    }
  }, [
    config.headerTitle,
    config.oledPhosphor,
    config.oledResolution,
    config.showHumidity,
    config.unit,
    deltaVal,
    displayedHumPct,
    displayedTempC,
    height,
    historyConverted,
    isGraphDisplayed,
    temperatureC,
    unitChar,
  ]);

  const currentPeriodMs = isButtonPressed
    ? config.graphIntervalSeconds * 1000
    : config.intervalSeconds * 1000;
  const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const progressPct =
    currentPeriodMs > 0
      ? Math.max(0, Math.min(100, (1 - remainingMs / currentPeriodMs) * 100))
      : 0;

  return (
    <section
      id="simulateur-oled"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t(`Simulateur OLED, DHT20 & Pin ${pin}`, `OLED, DHT20 & Pin ${pin} Simulator`)}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            SSD1306 {config.oledResolution} ({config.oledAddress}) · DHT20 (0x38) ·{' '}
            {t(`Bouton Pin ${pin}`, `Button Pin ${pin}`)}
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'dual', label: t('Jaune/Bleu', 'Yellow/Blue') },
              { id: 'ice', label: t('Bleu', 'Blue') },
              { id: 'white', label: t('Blanc', 'White') },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onPhosphorChange(item.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                config.oledPhosphor === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* OLED PCB Module Frame */}
      <div className="p-5 bg-slate-950 flex flex-col items-center">
        <div className="w-full max-w-[408px] bg-[#13223B] border border-slate-700/80 rounded-lg p-3.5">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-300 mb-2.5 px-2">
            <span className="flex items-center gap-3">
              <span>GND</span>
              <span>VCC</span>
              <span>SCL</span>
              <span>SDA</span>
            </span>
            <span className="text-slate-400">
              {isGraphDisplayed
                ? t('MODE GRAPHIQUE (1 s)', 'GRAPH MODE (1 s)')
                : t(
                    `MODE TEXTE (${config.intervalSeconds} s)`,
                    `TEXT MODE (${config.intervalSeconds} s)`
                  )}
            </span>
          </div>

          <div className="bg-[#05080F] p-2.5 rounded border border-slate-800 flex justify-center">
            <canvas
              ref={canvasRef}
              width={width * pixelPitch}
              height={height * pixelPitch}
              className="w-full h-auto max-w-[384px] block rounded-xs"
              aria-label={t(
                `Simulation écran OLED ${config.oledResolution}`,
                `OLED ${config.oledResolution} display simulation`
              )}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums px-1">
            <span>
              {activeBlockId === 'wait_interval' || activeBlockId === 'graph_wait'
                ? isButtonPressed
                  ? t(
                      `Échantillon suivant : ${remainingSeconds} s`,
                      `Next sample: ${remainingSeconds} s`
                    )
                  : t(
                      `Prochaine lecture : ${remainingSeconds} s`,
                      `Next reading: ${remainingSeconds} s`
                    )
                : activeBlockId
                ? t('Cycle I2C / OLED en cours…', 'I2C / OLED cycle running…')
                : t('Prêt au démarrage', 'Ready to start')}
            </span>
            <span>
              {t('Points :', 'Points:')} {tempHistory.length}/40
            </span>
          </div>

          <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-[width] duration-100 ${
                isButtonPressed ? 'bg-amber-400' : 'bg-sky-400'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Physical Push Button on Pin 123 */}
      <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs">
            <span className="font-bold text-slate-900">
              {t(`Bouton poussoir — Broche ${pin}`, `Push button — Pin ${pin}`)}
            </span>
            <span className="mx-2 text-slate-400" aria-hidden="true">
              ·
            </span>
            <span
              className={`font-mono font-semibold ${
                isButtonPressed ? 'text-amber-700' : 'text-slate-600'
              }`}
            >
              {isButtonPressed
                ? t('HAUT (1) — Graphique toutes les secondes', 'HIGH (1) — Graph every second')
                : t(
                    `BAS (0) — Texte toutes les ${config.intervalSeconds} s`,
                    `LOW (0) — Text every ${config.intervalSeconds} s`
                  )}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Momentary press-and-hold push button */}
          <button
            type="button"
            onPointerDown={() => onButtonHoldChange(true)}
            onPointerUp={() => onButtonHoldChange(false)}
            onPointerLeave={() => onButtonHoldChange(false)}
            onPointerCancel={() => onButtonHoldChange(false)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 select-none ${
              isButtonPressed
                ? 'bg-amber-600 border-amber-700 text-white'
                : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-100'
            }`}
          >
            {t(`Maintenir Pin ${pin} pressé`, `Hold Pin ${pin}`)}
          </button>

          {/* Latch toggle so user can freely drag slider while Pin 123 is pressed */}
          <button
            type="button"
            onClick={onToggleButtonLatch}
            aria-pressed={isButtonLatched}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              isButtonLatched
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isButtonLatched
              ? t(`Relâcher Pin ${pin}`, `Release Pin ${pin}`)
              : t(`Verrouiller Pin ${pin} enfoncé`, `Latch Pin ${pin} pressed`)}
          </button>

          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('Vider courbe', 'Clear graph')}</span>
          </button>
        </div>

        {/* Recorded variation summary */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 font-mono tabular-nums pt-0.5">
          <span>
            {t('Relevés totaux :', 'Total readings:')} {readingsCount}
          </span>
          {minVal !== null && maxVal !== null && (
            <>
              <span>
                {t('Min :', 'Min:')} {minVal.toFixed(1)} °{unitChar}
              </span>
              <span>
                {t('Max :', 'Max:')} {maxVal.toFixed(1)} °{unitChar}
              </span>
              <span>
                {t('Variation :', 'Delta:')} {deltaVal >= 0 ? '+' : ''}
                {deltaVal.toFixed(1)} °{unitChar}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Playback Controls */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleRun}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isRunning ? t('Pause', 'Pause') : t('Exécuter', 'Run')}</span>
          </button>

          <button
            type="button"
            onClick={onStep}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>{t('Pas à pas', 'Step')}</span>
          </button>

          <button
            type="button"
            onClick={onForceMeasure}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('Mesurer', 'Measure')}</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-label={t('Réinitialiser la simulation', 'Reset simulation')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('Reset', 'Reset')}</span>
          </button>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
          {[1, 5, 10].map((mult) => (
            <button
              key={mult}
              type="button"
              onClick={() => onSpeedChange(mult)}
              className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                speedMultiplier === mult
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title={
                mult === 1
                  ? t(
                      'Temps réel (1 s en graphique / 60 s en texte)',
                      'Real time (1 s graph / 60 s text)'
                    )
                  : t(`Vitesse ×${mult}`, `Speed ×${mult}`)
              }
            >
              ×{mult}
            </button>
          ))}
        </div>
      </div>

      {/* DHT20 Ambient Sensor Sliders */}
      <div className="p-5 space-y-4 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            {t('Capteur DHT20 simulé (I2C 0x38)', 'Simulated DHT20 Sensor (I2C 0x38)')}
          </h3>
          <span className="text-xs text-slate-500">
            {t(
              `Variez le curseur pendant l’appui Pin ${pin}`,
              `Drag slider while holding Pin ${pin}`
            )}
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="dht20-temp-slider" className="font-medium text-slate-700">
              {t('Température ambiante DHT20', 'DHT20 ambient temperature')}
            </label>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {temperatureC.toFixed(1)} °C
              {config.unit === 'F' && (
                <span className="text-slate-500 ml-1.5">
                  ({((temperatureC * 9) / 5 + 32).toFixed(1)} °F)
                </span>
              )}
            </span>
          </div>
          <input
            id="dht20-temp-slider"
            type="range"
            min={-40}
            max={80}
            step={0.1}
            value={temperatureC}
            onChange={(e) => onTemperatureChange(parseFloat(e.target.value))}
            className="w-full accent-blue-700 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
            <span>-40.0 °C</span>
            <span>20.0 °C</span>
            <span>+80.0 °C</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="dht20-hum-slider" className="font-medium text-slate-700">
              {t('Humidité relative DHT20', 'DHT20 relative humidity')}
            </label>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {Math.round(humidityPct)} % RH
            </span>
          </div>
          <input
            id="dht20-hum-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={humidityPct}
            onChange={(e) => onHumidityChange(parseFloat(e.target.value))}
            className="w-full accent-blue-700 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
            <span>0 %</span>
            <span>50 %</span>
            <span>100 %</span>
          </div>
        </div>
      </div>
    </section>
  );
};
