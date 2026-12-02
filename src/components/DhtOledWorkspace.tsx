import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cpu, Download, ExternalLink, Pencil } from 'lucide-react';
import { DEFAULT_CONFIG, generateUbpProgram } from '../lib/ubpGenerator';
import { buildMicroBlocksUrl } from '../lib/microblocksUrl';
import { saveAndDownloadUbpScript } from '../lib/projectBundle';
import {
  BlockId,
  LogRecord,
  OledPhosphor,
  ProgramConfig,
} from '../types/microblocks';
import { MicroBlocksCanvas } from './MicroBlocksCanvas';
import { OledSimulator } from './OledSimulator';
import { BluetoothLoggerPanel } from './BluetoothLoggerPanel';
import { SmalltalkViewer } from './SmalltalkViewer';
import { CollapsibleUbpSection } from './CollapsibleUbpSection';
import { HardwareWiringSection, WiringTableData } from './HardwareWiringSection';
import { LibrariesSection } from './LibrariesSection';
import { MontageStepsSection } from './MontageStepsSection';
import { ProjectCustomMediaSection } from './ProjectCustomMediaSection';
import { ProjectEditModal } from './ProjectEditModal';
import { ProjectJsonControls } from './ProjectJsonControls';
import { SafeHtmlContent } from './SafeHtmlContent';
import { SimulatorPageLayout } from './SimulatorPageLayout';
import { LanguageToggle } from './LanguageToggle';
import { useLanguage } from '../contexts/LanguageContext';
import { useProjectCustomizations } from '../contexts/ProjectCustomizationsContext';
import dhtOledWiringImg from '../assets/images/esp32_dht_oled_9v_1796067020586.jpg';

interface DhtOledWorkspaceProps {
  onBackToProjects: () => void;
}

function getBranchSteps(config: ProgramConfig, buttonPressed: boolean): BlockId[] {
  if (buttonPressed) {
    return ['check_button', 'graph_read', 'graph_push', 'graph_draw', 'graph_wait'];
  }
  const steps: BlockId[] = ['check_button', 'read_temp'];
  if (config.showHumidity) steps.push('read_hum');
  steps.push('oled_clear', 'oled_header', 'oled_temp');
  if (config.showHumidity) steps.push('oled_hum');
  steps.push('oled_show', 'wait_interval');
  return steps;
}

const BOOT_STEPS: BlockId[] = ['when_started', 'dht20_init', 'oled_init', 'forever_loop'];

function formatClockTime(date: Date): string {
  return date.toTimeString().slice(0, 8);
}

function createInitialRecords(): LogRecord[] {
  const now = Date.now();
  return [
    {
      id: 1,
      timestampSec: 0,
      clockLabel: formatClockTime(new Date(now - 600_000)),
      tempC: 21.8,
      humidityPct: 46,
    },
    {
      id: 2,
      timestampSec: 300,
      clockLabel: formatClockTime(new Date(now - 300_000)),
      tempC: 22.1,
      humidityPct: 47,
    },
    {
      id: 3,
      timestampSec: 600,
      clockLabel: formatClockTime(new Date(now)),
      tempC: 22.4,
      humidityPct: 48,
    },
  ];
}

export const DhtOledWorkspace: React.FC<DhtOledWorkspaceProps> = ({
  onBackToProjects,
}) => {
  const { lang, isEn, t } = useLanguage();
  const { getCustomization } = useProjectCustomizations();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isUbpCodeOpen, setIsUbpCodeOpen] = useState(false);
  const [isSimulatorPageOpen, setIsSimulatorPageOpen] = useState(false);
  const [config, setConfig] = useState<ProgramConfig>(DEFAULT_CONFIG);
  const [selectedBlockId, setSelectedBlockId] = useState<BlockId>('check_button');
  const custom = getCustomization('dht-oled');
  const defaultTitle = t(
    `dht-oled : DHT20 sur OLED I2C, graphique Pin ${config.buttonPin}, journal ${config.logIntervalMinutes} min et export Bluetooth`,
    `dht-oled: DHT20 on I2C OLED, Pin ${config.buttonPin} Graph, ${config.logIntervalMinutes}-Min Logger & Bluetooth Export`
  );
  const defaultDescription = isEn
    ? `Displays temperature every ${config.intervalSeconds} s (or its live 1-second variation graph while holding Pin ${config.buttonPin}), logs timestamped temperature and humidity every ${config.logIntervalMinutes} minutes, and transfers the log over Bluetooth one line at a time upon receiving download.`
    : `Affiche la température toutes les ${config.intervalSeconds} s (ou sa courbe chaque seconde sur appui Pin ${config.buttonPin}), enregistre température et humidité avec timestamp toutes les ${config.logIntervalMinutes} minutes, et transfère le journal en Bluetooth une ligne à la fois sur réception de download.`;

  const [temperatureC, setTemperatureC] = useState<number>(22.4);
  const [humidityPct, setHumidityPct] = useState<number>(48);

  const [isButtonHeld, setIsButtonHeld] = useState<boolean>(false);
  const [isButtonLatched, setIsButtonLatched] = useState<boolean>(false);
  const isButtonPressed = isButtonHeld || isButtonLatched;

  const [displayedTempC, setDisplayedTempC] = useState<number | null>(22.4);
  const [displayedHumPct, setDisplayedHumPct] = useState<number | null>(48);
  const [tempHistory, setTempHistory] = useState<number[]>([22.0, 22.1, 22.3, 22.4]);
  const [isGraphDisplayed, setIsGraphDisplayed] = useState<boolean>(false);
  const [readingsCount, setReadingsCount] = useState<number>(1);

  const [logRecords, setLogRecords] = useState<LogRecord[]>(createInitialRecords);
  const [nextLogRemainingMs, setNextLogRemainingMs] = useState<number>(
    DEFAULT_CONFIG.logIntervalMinutes * 60 * 1000
  );
  const simElapsedSecRef = useRef<number>(600);
  const nextLogIdRef = useRef<number>(4);

  const [bleLines, setBleLines] = useState<
    Array<{ id: number; direction: 'tx' | 'rx' | 'info'; text: string }>
  >(() => [
    {
      id: 1,
      direction: 'info',
      text: isEn
        ? 'BLE UART service active. Send "download" to receive the log list line by line.'
        : 'Service BLE UART actif. Envoyez « download » pour recevoir la liste journal ligne par ligne.',
    },
  ]);
  const [isTransferring, setIsTransferring] = useState<boolean>(false);
  const [transferProgress, setTransferProgress] = useState<{ sent: number; total: number } | null>(
    null
  );
  const [activeBleBlockId, setActiveBleBlockId] = useState<BlockId | null>(null);
  const bleLineIdRef = useRef<number>(2);
  const bleTimersRef = useRef<number[]>([]);

  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [activeBlockId, setActiveBlockId] = useState<BlockId>('wait_interval');
  const [remainingMs, setRemainingMs] = useState<number>(DEFAULT_CONFIG.intervalSeconds * 1000);

  const pendingTempRef = useRef<number>(temperatureC);
  const pendingHumRef = useRef<number>(humidityPct);
  const tempRef = useRef<number>(temperatureC);
  const humRef = useRef<number>(humidityPct);
  const buttonPressedRef = useRef<boolean>(isButtonPressed);
  const prevButtonPressedRef = useRef<boolean>(isButtonPressed);
  const logRecordsRef = useRef<LogRecord[]>(logRecords);

  useEffect(() => {
    tempRef.current = temperatureC;
  }, [temperatureC]);

  useEffect(() => {
    humRef.current = humidityPct;
  }, [humidityPct]);

  useEffect(() => {
    buttonPressedRef.current = isButtonPressed;
  }, [isButtonPressed]);

  useEffect(() => {
    logRecordsRef.current = logRecords;
  }, [logRecords]);

  useEffect(() => {
    return () => {
      bleTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const ubp = useMemo(() => generateUbpProgram(config, lang), [config, lang]);
  const microBlocksUrl = useMemo(() => buildMicroBlocksUrl(ubp.fullSource), [ubp.fullSource]);
  const oledAddrDec = config.oledAddress === '0x3D' ? 61 : 60;
  const defaultWiringTable = useMemo<WiringTableData>(
    () => ({
      headers: [
        t('Signal', 'Signal'),
        'DHT20 (0x38 / 56)',
        `OLED ${config.oledResolution} (${config.oledAddress} / ${oledAddrDec})`,
      ],
      rows: [
        {
          id: 'vcc',
          col1: 'VCC',
          col2: t('Broche 1 (VDD 3.3V)', 'Pin 1 (VDD 3.3V)'),
          col3: 'VCC (3.3V)',
        },
        {
          id: 'sda',
          col1: 'SDA',
          col2: t('Broche 2 (SDA)', 'Pin 2 (SDA)'),
          col3: 'SDA (GPIO 21)',
        },
        {
          id: 'gnd',
          col1: 'GND',
          col2: t('Broche 3 (GND)', 'Pin 3 (GND)'),
          col3: 'GND',
        },
        {
          id: 'scl',
          col1: 'SCL',
          col2: t('Broche 4 (SCL)', 'Pin 4 (SCL)'),
          col3: 'SCL (GPIO 22)',
        },
        {
          id: 'btn',
          col1: `Pin ${config.buttonPin}`,
          col2: t('Bouton poussoir', 'Push button'),
          col3: t(
            'Vers 3.3V (résistance pull-down 10 kΩ vers GND)',
            'To 3.3V (10 kΩ pull-down resistor to GND)'
          ),
        },
      ],
    }),
    [config.buttonPin, config.oledAddress, config.oledResolution, oledAddrDec, t]
  );

  const appendBleLine = useCallback((direction: 'tx' | 'rx' | 'info', text: string) => {
    const id = bleLineIdRef.current++;
    setBleLines((prev) => [...prev.slice(-120), { id, direction, text }]);
  }, []);

  const appendLogRecord = useCallback((advanceSeconds?: number) => {
    if (advanceSeconds && advanceSeconds > 0) {
      simElapsedSecRef.current += advanceSeconds;
    }
    const newRec: LogRecord = {
      id: nextLogIdRef.current++,
      timestampSec: Math.round(simElapsedSecRef.current),
      clockLabel: formatClockTime(new Date()),
      tempC: tempRef.current,
      humidityPct: Math.round(humRef.current),
    };
    setLogRecords((prev) => {
      const next = [...prev, newRec];
      return next.length > 288 ? next.slice(next.length - 288) : next;
    });
  }, []);

  const executeBlockEffect = useCallback((blockId: BlockId) => {
    switch (blockId) {
      case 'oled_init':
        setDisplayedTempC(null);
        setDisplayedHumPct(null);
        setTempHistory([]);
        setIsGraphDisplayed(false);
        setReadingsCount(0);
        break;
      case 'graph_read':
      case 'read_temp':
        pendingTempRef.current = tempRef.current;
        break;
      case 'read_hum':
        pendingHumRef.current = humRef.current;
        break;
      case 'graph_push':
        setTempHistory((prev) => {
          const next = [...prev, pendingTempRef.current];
          return next.length > 40 ? next.slice(next.length - 40) : next;
        });
        break;
      case 'graph_draw':
        setDisplayedTempC(pendingTempRef.current);
        setIsGraphDisplayed(true);
        setReadingsCount((prev) => prev + 1);
        break;
      case 'oled_show':
        setDisplayedTempC(pendingTempRef.current);
        setDisplayedHumPct(pendingHumRef.current);
        setIsGraphDisplayed(false);
        setReadingsCount((prev) => prev + 1);
        break;
      default:
        break;
    }
  }, []);

  const getNextBlock = useCallback(
    (current: BlockId): BlockId => {
      const bootIdx = BOOT_STEPS.indexOf(current);
      if (bootIdx >= 0) {
        if (bootIdx + 1 < BOOT_STEPS.length) {
          return BOOT_STEPS[bootIdx + 1];
        }
        return 'check_button';
      }

      if (current === 'wait_interval' || current === 'graph_wait') {
        return 'check_button';
      }

      const branch = getBranchSteps(config, buttonPressedRef.current);
      const idx = branch.indexOf(current);
      if (idx >= 0 && idx + 1 < branch.length) {
        return branch[idx + 1];
      }
      return 'check_button';
    },
    [config]
  );

  useEffect(() => {
    const wasPressed = prevButtonPressedRef.current;
    prevButtonPressedRef.current = isButtonPressed;

    if (isButtonPressed && !wasPressed) {
      setActiveBlockId('check_button');
      setSelectedBlockId('check_button');
      setRemainingMs(config.graphIntervalSeconds * 1000);
    } else if (!isButtonPressed && wasPressed) {
      setActiveBlockId('check_button');
      setRemainingMs(config.intervalSeconds * 1000);
    }
  }, [config.graphIntervalSeconds, config.intervalSeconds, isButtonPressed]);

  useEffect(() => {
    if (activeBlockId === 'wait_interval') {
      setRemainingMs(config.intervalSeconds * 1000);
    }
  }, [activeBlockId, config.intervalSeconds]);

  useEffect(() => {
    setNextLogRemainingMs(config.logIntervalMinutes * 60 * 1000);
  }, [config.logIntervalMinutes]);

  useEffect(() => {
    if (!isRunning) return;
    const tickMs = 200;
    const periodMs = config.logIntervalMinutes * 60 * 1000;
    const timer = window.setInterval(() => {
      const deltaMs = tickMs * speedMultiplier;
      simElapsedSecRef.current += deltaMs / 1000;
      setNextLogRemainingMs((prev) => {
        const next = prev - deltaMs;
        if (next <= 0) {
          appendLogRecord();
          return periodMs;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [appendLogRecord, config.logIntervalMinutes, isRunning, speedMultiplier]);

  useEffect(() => {
    if (!isRunning) return;

    if (activeBlockId === 'wait_interval' || activeBlockId === 'graph_wait') {
      const tickMs = 100;
      const timer = window.setInterval(() => {
        setRemainingMs((prev) => {
          const next = prev - tickMs * speedMultiplier;
          if (next <= 0) {
            const nextBlock = getNextBlock(activeBlockId);
            setActiveBlockId(nextBlock);
            executeBlockEffect(nextBlock);
            return buttonPressedRef.current
              ? config.graphIntervalSeconds * 1000
              : config.intervalSeconds * 1000;
          }
          return next;
        });
      }, tickMs);
      return () => window.clearInterval(timer);
    }

    const stepDelay = isButtonPressed ? 85 : 180;
    const timeout = window.setTimeout(() => {
      const nextBlock = getNextBlock(activeBlockId);
      setActiveBlockId(nextBlock);
      if (nextBlock === 'graph_wait') {
        setRemainingMs(config.graphIntervalSeconds * 1000);
      } else if (nextBlock === 'wait_interval') {
        setRemainingMs(config.intervalSeconds * 1000);
      } else {
        executeBlockEffect(nextBlock);
      }
    }, stepDelay);

    return () => window.clearTimeout(timeout);
  }, [
    activeBlockId,
    config.graphIntervalSeconds,
    config.intervalSeconds,
    executeBlockEffect,
    getNextBlock,
    isButtonPressed,
    isRunning,
    speedMultiplier,
  ]);

  const handleSendBleMessage = (rawMessage: string) => {
    const message = rawMessage.trim();
    if (!message) return;

    appendBleLine('tx', message);

    if (message.toLowerCase() !== 'download') {
      appendBleLine(
        'info',
        isEn
          ? `Message ignored ("${message}"). Send "download" to fetch the log.`
          : `Message ignoré (« ${message} »). Envoyez « download » pour télécharger le journal.`
      );
      return;
    }

    bleTimersRef.current.forEach((id) => window.clearTimeout(id));
    bleTimersRef.current = [];

    const snapshot = [...logRecordsRef.current];
    const header =
      config.unit === 'F' ? 'timestamp_s,temp_f,hum_pct' : 'timestamp_s,temp_c,hum_pct';
    const formatTemp = (valC: number) =>
      (config.unit === 'F' ? (valC * 9) / 5 + 32 : valC).toFixed(1);

    const payloadLines = snapshot.map(
      (rec) => `${rec.timestampSec},${formatTemp(rec.tempC)},${Math.round(rec.humidityPct)}`
    );

    setIsTransferring(true);
    setSelectedBlockId('ble_when_download');
    setActiveBleBlockId('ble_when_download');
    setTransferProgress({ sent: 0, total: payloadLines.length });

    const tHeader = window.setTimeout(() => {
      setActiveBleBlockId('ble_send_header');
      appendBleLine('rx', header);
    }, 180);
    bleTimersRef.current.push(tHeader);

    const lineIntervalMs = 260;
    payloadLines.forEach((line, index) => {
      const tLine = window.setTimeout(() => {
        setActiveBleBlockId('ble_send_line');
        setSelectedBlockId('ble_send_line');
        appendBleLine('rx', line);
        setTransferProgress({ sent: index + 1, total: payloadLines.length });
      }, 420 + index * lineIntervalMs);
      bleTimersRef.current.push(tLine);
    });

    const tEnd = window.setTimeout(() => {
      setActiveBleBlockId('ble_send_end');
      setSelectedBlockId('ble_send_end');
      appendBleLine('rx', 'END');
      appendBleLine(
        'info',
        isEn
          ? `Bluetooth transfer complete (${payloadLines.length} line${payloadLines.length > 1 ? 's' : ''} sent).`
          : `Transfert Bluetooth terminé (${payloadLines.length} ligne${payloadLines.length > 1 ? 's' : ''} envoyée${payloadLines.length > 1 ? 's' : ''}).`
      );
      setIsTransferring(false);
      setTransferProgress(null);

      const tClearHighlight = window.setTimeout(() => {
        setActiveBleBlockId(null);
      }, 600);
      bleTimersRef.current.push(tClearHighlight);
    }, 460 + payloadLines.length * lineIntervalMs);
    bleTimersRef.current.push(tEnd);
  };

  const handleStep = () => {
    setIsRunning(false);
    const nextBlock = getNextBlock(activeBlockId);
    setActiveBlockId(nextBlock);
    setSelectedBlockId(nextBlock);
    if (nextBlock === 'graph_wait') {
      setRemainingMs(config.graphIntervalSeconds * 1000);
    } else if (nextBlock === 'wait_interval') {
      setRemainingMs(config.intervalSeconds * 1000);
    } else {
      executeBlockEffect(nextBlock);
    }
  };

  const handleForceMeasure = () => {
    pendingTempRef.current = temperatureC;
    pendingHumRef.current = humidityPct;
    if (isButtonPressed) {
      setTempHistory((prev) => {
        const next = [...prev, temperatureC];
        return next.length > 40 ? next.slice(next.length - 40) : next;
      });
      setDisplayedTempC(temperatureC);
      setIsGraphDisplayed(true);
      setReadingsCount((prev) => prev + 1);
      setActiveBlockId('graph_wait');
      setRemainingMs(config.graphIntervalSeconds * 1000);
    } else {
      setDisplayedTempC(temperatureC);
      setDisplayedHumPct(humidityPct);
      setIsGraphDisplayed(false);
      setReadingsCount((prev) => prev + 1);
      setActiveBlockId('wait_interval');
      setRemainingMs(config.intervalSeconds * 1000);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsButtonHeld(false);
    setIsButtonLatched(false);
    setActiveBlockId('when_started');
    setSelectedBlockId('when_started');
    setDisplayedTempC(null);
    setDisplayedHumPct(null);
    setTempHistory([]);
    setIsGraphDisplayed(false);
    setReadingsCount(0);
    setRemainingMs(config.intervalSeconds * 1000);
    setNextLogRemainingMs(config.logIntervalMinutes * 60 * 1000);
  };

  const handleDownloadUbp = () => {
    saveAndDownloadUbpScript('dht-oled', ubp.fileName, ubp.fullSource);
  };

  const updatePhosphor = (oledPhosphor: OledPhosphor) =>
    setConfig((prev) => ({ ...prev, oledPhosphor }));

  if (isSimulatorPageOpen) {
    return (
      <SimulatorPageLayout
        projectName="dht-oled"
        title={t('Simulateur matériel — dht-oled', 'Hardware Simulator — dht-oled')}
        subtitle={t(
          `Testez le capteur DHT20, l’écran OLED I2C, le graphique sur appui Pin ${config.buttonPin}, le journal horodaté et le transfert Bluetooth.`,
          `Test the DHT20 sensor, I2C OLED display, Pin ${config.buttonPin} live graph, timestamped logger, and Bluetooth transfer.`
        )}
        onBackToProject={() => setIsSimulatorPageOpen(false)}
      >
        <OledSimulator
          config={config}
          temperatureC={temperatureC}
          humidityPct={humidityPct}
          displayedTempC={displayedTempC}
          displayedHumPct={displayedHumPct}
          tempHistory={tempHistory}
          isGraphDisplayed={isGraphDisplayed}
          isButtonPressed={isButtonPressed}
          isButtonLatched={isButtonLatched}
          readingsCount={readingsCount}
          isRunning={isRunning}
          speedMultiplier={speedMultiplier}
          remainingMs={remainingMs}
          activeBlockId={activeBlockId}
          onTemperatureChange={setTemperatureC}
          onHumidityChange={setHumidityPct}
          onButtonHoldChange={setIsButtonHeld}
          onToggleButtonLatch={() => setIsButtonLatched((prev) => !prev)}
          onClearHistory={() => setTempHistory([temperatureC])}
          onToggleRun={() => setIsRunning((prev) => !prev)}
          onStep={handleStep}
          onForceMeasure={handleForceMeasure}
          onReset={handleReset}
          onSpeedChange={setSpeedMultiplier}
          onPhosphorChange={updatePhosphor}
        />

        <BluetoothLoggerPanel
          config={config}
          records={logRecords}
          nextLogRemainingMs={nextLogRemainingMs}
          bleLines={bleLines}
          isTransferring={isTransferring}
          transferProgress={transferProgress}
          onLogNow={() => {
            appendLogRecord(config.logIntervalMinutes * 60);
            setNextLogRemainingMs(config.logIntervalMinutes * 60 * 1000);
          }}
          onClearRecords={() => setLogRecords([])}
          onSendBleMessage={handleSendBleMessage}
          onClearBleLog={() => setBleLines([])}
        />
      </SimulatorPageLayout>
    );
  }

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
            aria-label={t('Navigation principale', 'Primary navigation')}
            className="hidden xl:flex items-center gap-5 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={onBackToProjects}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Projets (12)', 'Projects (12)')}
            </button>
            <a
              href="#cablage-i2c"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Câblage', 'Wiring')}
            </a>
            <a
              href="#montage-etapes"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Étapes', 'Steps')}
            </a>
            <a
              href="#blocs-visuels"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Blocs visuels', 'Visual Blocks')}
            </a>
            <button
              type="button"
              onClick={() => setIsSimulatorPageOpen(true)}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Simulateur', 'Simulator')}
            </button>
            <a
              href="#journal-bluetooth"
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Journal & BLE', 'Logger & BLE')}
            </a>
            <a
              href="#code-smalltalk"
              onClick={() => setIsUbpCodeOpen(true)}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Code .ubp', '.ubp Code')}
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageToggle />
            <a
              href={microBlocksUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t('Ouvrir dans MicroBlocks', 'Open in MicroBlocks')}</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadUbp}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Télécharger .ubp', 'Download .ubp')}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1380px] w-full mx-auto px-6 py-8 space-y-10 flex-1">
        {/* Project Heading */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-4xl flex-1 min-w-[280px]">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                <button
                  type="button"
                  onClick={onBackToProjects}
                  className="font-semibold text-blue-700 hover:underline underline-offset-4"
                >
                  {t('Projets', 'Projects')}
                </button>
                <span aria-hidden="true">/</span>
                <span className="font-mono font-semibold text-slate-900">dht-oled</span>
              </div>
              <h1
                className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                {custom?.title || defaultTitle}
              </h1>
              {custom?.description ? (
                <SafeHtmlContent
                  html={custom.description}
                  className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed"
                />
              ) : (
                <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
                  {t(
                    `Affiche la température toutes les ${config.intervalSeconds} s (ou sa courbe chaque seconde sur appui Pin `,
                    `Displays temperature every ${config.intervalSeconds} s (or its live 1-second variation graph while holding Pin `
                  )}
                  <span className="font-mono text-slate-800">{config.buttonPin}</span>
                  {t(
                    `), enregistre température et humidité avec timestamp toutes les ${config.logIntervalMinutes} minutes, et transfère le journal en Bluetooth une ligne à la fois sur réception de `,
                    `), logs timestamped temperature and humidity every ${config.logIntervalMinutes} minutes, and transfers the log over Bluetooth one line at a time upon receiving `
                  )}
                  <span className="font-mono text-slate-800">download</span>.
                </p>
              )}
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsSimulatorPageOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>{t('Ouvrir le simulateur', 'Open simulator')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{t('Modifier le projet', 'Edit project')}</span>
                </button>
              </div>
              <ProjectJsonControls projectId="dht-oled" />
            </div>
          </div>
        </section>

        {/* Project Image & Editable 3-Column Assembly / Wiring List */}
        <HardwareWiringSection
          id="cablage-i2c"
          projectId="dht-oled"
          title={t(
            `Câblage matériel (Bus I2C + Bouton Pin ${config.buttonPin})`,
            `Hardware Wiring (I2C Bus + Pin ${config.buttonPin} Button)`
          )}
          subtitle={
            <>
              {t('Le DHT20 et l’OLED partagent le bus I2C (', 'The DHT20 and OLED share the I2C bus (')}
              <span className="font-mono text-slate-700">SDA</span> /{' '}
              <span className="font-mono text-slate-700">SCL</span>
              {t(
                ') et le bouton poussoir déclenche le graphique sur la broche numérique ',
                ') and the push button triggers the graph on digital Pin '
              )}
              <span className="font-mono text-slate-700">{config.buttonPin}</span>.
            </>
          }
          imageSrc={custom?.projectImage || dhtOledWiringImg}
          imageAlt={t(
            `Montage ESP32 sur breadboard alimenté par pile 9 V, relié par câbles Dupont au capteur DHT20, à l’écran OLED I2C ${config.oledResolution} et au bouton poussoir Pin ${config.buttonPin}`,
            `ESP32 on breadboard powered by a 9V battery, wired with Dupont jumpers to a DHT20 sensor, ${config.oledResolution} I2C OLED display, and Pin ${config.buttonPin} push button`
          )}
          imageCaption={
            <>
              {t(
                'Montage ESP32 branché sur breadboard avec alimentation par ',
                'ESP32 mounted on a breadboard powered by a '
              )}
              <span className="font-mono text-slate-700">{t('pile 9 V', '9V battery')}</span>
              {t(' et câbles Dupont : capteur ', ' with Dupont wires: ')}
              <span className="font-mono text-slate-700">DHT20</span> (I2C 0x38),{' '}
              {t('écran ', 'display ')}
              <span className="font-mono text-slate-700">OLED {config.oledResolution}</span> (
              {config.oledAddress})
              {t(' et bouton poussoir (broche ', ' and push button (Pin ')}
              <span className="font-mono text-slate-700">{config.buttonPin}</span>).
            </>
          }
          defaultTable={defaultWiringTable}
        />

        {/* Imported MicroBlocks Programming Image */}
        <ProjectCustomMediaSection
          projectName="dht-oled"
          microblocksImage={custom?.microblocksImage}
          onEdit={() => setIsEditOpen(true)}
        />

        {/* Project Steps (before visual blocks) */}
        <MontageStepsSection projectId="dht-oled" projectName="dht-oled" />

        {/* Two-Zone Workspace: Visual MicroBlocks + Live OLED Simulator */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-7">
            <MicroBlocksCanvas
              config={config}
              activeBlockId={activeBlockId}
              activeBleBlockId={activeBleBlockId}
              selectedBlockId={selectedBlockId}
              blockMappings={ubp.blockMappings}
              onSelectBlock={(id) => setSelectedBlockId(id)}
            />
          </div>

          <div className="xl:col-span-5">
            <OledSimulator
              config={config}
              temperatureC={temperatureC}
              humidityPct={humidityPct}
              displayedTempC={displayedTempC}
              displayedHumPct={displayedHumPct}
              tempHistory={tempHistory}
              isGraphDisplayed={isGraphDisplayed}
              isButtonPressed={isButtonPressed}
              isButtonLatched={isButtonLatched}
              readingsCount={readingsCount}
              isRunning={isRunning}
              speedMultiplier={speedMultiplier}
              remainingMs={remainingMs}
              activeBlockId={activeBlockId}
              onTemperatureChange={setTemperatureC}
              onHumidityChange={setHumidityPct}
              onButtonHoldChange={setIsButtonHeld}
              onToggleButtonLatch={() => setIsButtonLatched((prev) => !prev)}
              onClearHistory={() => setTempHistory([temperatureC])}
              onToggleRun={() => setIsRunning((prev) => !prev)}
              onStep={handleStep}
              onForceMeasure={handleForceMeasure}
              onReset={handleReset}
              onSpeedChange={setSpeedMultiplier}
              onPhosphorChange={updatePhosphor}
            />
          </div>
        </div>

        {/* 5-Minute Timestamped Logger & Bluetooth BLE Transfer Simulator */}
        <BluetoothLoggerPanel
          config={config}
          records={logRecords}
          nextLogRemainingMs={nextLogRemainingMs}
          bleLines={bleLines}
          isTransferring={isTransferring}
          transferProgress={transferProgress}
          onLogNow={() => {
            appendLogRecord(config.logIntervalMinutes * 60);
            setNextLogRemainingMs(config.logIntervalMinutes * 60 * 1000);
          }}
          onClearRecords={() => setLogRecords([])}
          onSendBleMessage={handleSendBleMessage}
          onClearBleLog={() => setBleLines([])}
        />

        {/* Collapsible Full-Width Smalltalk .ubp Source Viewer (hidden by default) */}
        <CollapsibleUbpSection
          isOpen={isUbpCodeOpen}
          onToggle={() => setIsUbpCodeOpen((prev) => !prev)}
          fileName={ubp.fileName}
          totalLines={ubp.totalLines}
        >
          <SmalltalkViewer
            ubp={ubp}
            selectedBlockId={selectedBlockId}
            activeBlockId={activeBleBlockId ?? activeBlockId}
            onDownload={handleDownloadUbp}
          />
        </CollapsibleUbpSection>

        {/* Libraries & Hardware Pinout */}
        <LibrariesSection
          oledAddress={config.oledAddress}
          oledResolution={config.oledResolution}
          buttonPin={config.buttonPin}
          customProjectImage={custom?.projectImage}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1380px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {t(
              `Projet dht-oled · DHT20 + OLED I2C + Pin ${config.buttonPin} + Journal ${config.logIntervalMinutes} min BLE (.ubp)`,
              `Project dht-oled · DHT20 + I2C OLED + Pin ${config.buttonPin} + ${config.logIntervalMinutes}-min BLE Log (.ubp)`
            )}
          </span>
          <button
            type="button"
            onClick={handleDownloadUbp}
            className="font-semibold text-slate-700 hover:text-slate-900 underline-offset-4 hover:underline"
          >
            {t('Télécharger', 'Download')} {ubp.fileName}
          </button>
        </div>
      </footer>

      <ProjectEditModal
        isOpen={isEditOpen}
        projectId="dht-oled"
        projectName="dht-oled"
        defaultTitle={defaultTitle}
        defaultDescription={defaultDescription}
        defaultProjectImage={dhtOledWiringImg}
        onClose={() => setIsEditOpen(false)}
      />
    </div>
  );
};
