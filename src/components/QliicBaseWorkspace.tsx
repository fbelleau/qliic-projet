import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DEFAULT_QLIIC_CONFIG, generateQliicBaseUbp } from '../lib/qliicBaseUbpGenerator';
import { QliicBaseConfig, QliicBlockId } from '../types/qliicBase';
import { QliicBaseBlocksCanvas } from './QliicBaseBlocksCanvas';
import { QliicBaseSimulator } from './QliicBaseSimulator';
import { QliicBaseSmalltalkViewer } from './QliicBaseSmalltalkViewer';
import { MontageStepsSection } from './MontageStepsSection';
import { LanguageToggle } from './LanguageToggle';
import { useLanguage } from '../contexts/LanguageContext';
import qliicWiringImg from '../assets/images/esp32_qliic_base_9v_1796067023866.jpg';

interface QliicBaseWorkspaceProps {
  onBackToProjects: () => void;
}

export const QliicBaseWorkspace: React.FC<QliicBaseWorkspaceProps> = ({ onBackToProjects }) => {
  const { lang, isEn, t } = useLanguage();
  const [config, setConfig] = useState<QliicBaseConfig>(DEFAULT_QLIIC_CONFIG);
  const [selectedBlockId, setSelectedBlockId] = useState<QliicBlockId>('boot_oled_show');

  // 30-second startup splash state
  const [isBooting, setIsBooting] = useState<boolean>(true);
  const [bootRemainingMs, setBootRemainingMs] = useState<number>(
    DEFAULT_QLIIC_CONFIG.startupWaitSeconds * 1000
  );

  // Inputs
  const [potValue, setPotValue] = useState<number>(250);
  const [isButtonHeld, setIsButtonHeld] = useState<boolean>(false);
  const [isButtonLatched, setIsButtonLatched] = useState<boolean>(false);
  const isButtonPressed = isButtonHeld || isButtonLatched;

  // LED Pin 2 real-time blinking state
  const [isLedOn, setIsLedOn] = useState<boolean>(false);
  const [activeBlockId, setActiveBlockId] = useState<QliicBlockId | null>('boot_wait_30s');
  const [activeLedBlockId, setActiveLedBlockId] = useState<QliicBlockId | null>('led_wait_ready');

  const potValueRef = useRef<number>(potValue);
  useEffect(() => {
    potValueRef.current = potValue;
  }, [potValue]);

  const ubp = useMemo(() => generateQliicBaseUbp(config, lang), [config, lang]);

  // Boot countdown timer (30s)
  useEffect(() => {
    if (!isBooting) return;
    setActiveBlockId('boot_wait_30s');
    setActiveLedBlockId('led_wait_ready');
    const tickMs = 100;
    const timer = window.setInterval(() => {
      setBootRemainingMs((prev) => {
        const next = prev - tickMs;
        if (next <= 0) {
          setIsBooting(false);
          setActiveBlockId('oled_show');
          setActiveLedBlockId('led_if_btn');
          return 0;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [isBooting]);

  // Task 2: Real-time LED Pin 2 blinker in ms according to potValue when button pressed
  useEffect(() => {
    if (isBooting || !isButtonPressed) {
      setIsLedOn(false);
      setActiveLedBlockId(isBooting ? 'led_wait_ready' : 'led_if_btn');
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;

    const runPhase = (nextOn: boolean) => {
      if (cancelled) return;
      const delay = Math.max(0, Math.round(potValueRef.current));
      if (delay === 0) {
        setIsLedOn(true);
        setActiveLedBlockId('led_blink_on');
        timerId = window.setTimeout(() => runPhase(true), 50);
        return;
      }

      setIsLedOn(nextOn);
      setActiveLedBlockId(nextOn ? 'led_blink_wait_on' : 'led_blink_wait_off');
      timerId = window.setTimeout(() => runPhase(!nextOn), Math.max(20, delay));
    };

    runPhase(true);

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [isBooting, isButtonPressed]);

  const handleSkipBoot = useCallback(() => {
    setBootRemainingMs(0);
    setIsBooting(false);
    setActiveBlockId('oled_show');
    setActiveLedBlockId('led_if_btn');
    setSelectedBlockId('btn_read_pullup');
  }, []);

  const handleRestartBoot = useCallback(() => {
    setBootRemainingMs(config.startupWaitSeconds * 1000);
    setIsBooting(true);
    setIsLedOn(false);
    setSelectedBlockId('boot_oled_show');
  }, [config.startupWaitSeconds]);

  const handlePotChange = (val: number) => {
    setPotValue(val);
    if (!isBooting) {
      setActiveBlockId('pot_read');
      setSelectedBlockId('oled_line2');
    }
  };

  const handleButtonHoldChange = (held: boolean) => {
    setIsButtonHeld(held);
    if (!isBooting) {
      setActiveBlockId('btn_read_pullup');
      setSelectedBlockId(held ? 'led_blink_on' : 'btn_read_pullup');
    }
  };

  const handleToggleButtonLatch = () => {
    setIsButtonLatched((prev) => {
      const next = !prev;
      if (!isBooting) {
        setActiveBlockId('btn_read_pullup');
        setSelectedBlockId(next ? 'led_blink_on' : 'btn_read_pullup');
      }
      return next;
    });
  };

  const updatePin = (field: 'buttonPin' | 'potPin' | 'ledPin', raw: string) => {
    const parsed = parseInt(raw, 10);
    setConfig((prev) => ({
      ...prev,
      [field]: Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(255, parsed)),
    }));
  };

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
            aria-label={t('Navigation projet qliic-base', 'qliic-base project navigation')}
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
              href="#simulateur-qliic"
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
              href="#cablage-qliic"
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
              <span>{t('Télécharger qliic-base.ubp', 'Download qliic-base.ubp')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1380px] w-full mx-auto px-6 py-8 space-y-10 flex-1">
        {/* Heading & Hardware Config Bar */}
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
              <span className="font-semibold text-slate-900">qliic-base</span>
              <span aria-hidden="true">·</span>
              <span>QliiC + BLE ({config.startupWaitSeconds} s)</span>
              <span aria-hidden="true">·</span>
              <span>B{config.buttonPin} (pull-up)</span>
              <span aria-hidden="true">·</span>
              <span>P{config.potPin} (0–1024 ms)</span>
              <span aria-hidden="true">·</span>
              <span>LED Pin {config.ledPin}</span>
            </div>

            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              {t(
                `qliic-base : QliiC + ID Bluetooth (${config.startupWaitSeconds} s), B${config.buttonPin} pull-up, P${config.potPin} et clignotement LED`,
                `qliic-base: QliiC + Bluetooth ID (${config.startupWaitSeconds} s), B${config.buttonPin} pull-up, P${config.potPin} & LED Blink`
              )}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              {isEn ? (
                <>
                  On startup, displays <span className="font-mono text-slate-800">QliiC</span> and
                  the 3-letter Bluetooth identifier for {config.startupWaitSeconds} seconds.
                  Continuously displays{' '}
                  <span className="font-mono text-slate-800">B{config.buttonPin}: 0</span> or{' '}
                  <span className="font-mono text-slate-800">1</span> (pin {config.buttonPin} with{' '}
                  <strong>internal pull-up</strong>, 1 = pressed) on line 1,{' '}
                  <span className="font-mono text-slate-800">P{config.potPin}: 0–1024</span> on line
                  2, and blinks the LED on pin {config.ledPin} in milliseconds according to the
                  potentiometer while the button is pressed.
                </>
              ) : (
                <>
                  Au démarrage, affiche <span className="font-mono text-slate-800">QliiC</span> et
                  l’identifiant Bluetooth à 3 lettres pendant {config.startupWaitSeconds} secondes.
                  En continu, affiche{' '}
                  <span className="font-mono text-slate-800">B{config.buttonPin}: 0</span> ou{' '}
                  <span className="font-mono text-slate-800">1</span> (broche {config.buttonPin}{' '}
                  avec <strong>pull-up interne</strong>, 1 = pressé) sur la ligne 1,{' '}
                  <span className="font-mono text-slate-800">P{config.potPin}: 0–1024</span> sur la
                  ligne 2, et fait clignoter la LED broche {config.ledPin} en millisecondes selon le
                  potentiomètre lorsque le bouton est pressé.
                </>
              )}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <label className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
              <span className="font-semibold text-slate-700">
                {t('ID BLE (simu)', 'BLE ID (sim)')}
              </span>
              <input
                type="text"
                maxLength={3}
                value={config.bleId}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    bleId: e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3),
                  }))
                }
                className="w-16 px-2 py-1 text-xs font-mono uppercase tracking-wider text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                {t('Démarrage', 'Startup')}
              </span>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                {[30, 5].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setConfig((prev) => ({ ...prev, startupWaitSeconds: sec }));
                      if (isBooting) setBootRemainingMs(sec * 1000);
                    }}
                    className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      config.startupWaitSeconds === sec
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sec} s
                  </button>
                ))}
              </div>
            </div>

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
              <span className="font-semibold text-slate-700">LED</span>
              <input
                type="number"
                min={0}
                max={255}
                value={config.ledPin}
                onChange={(e) => updatePin('ledPin', e.target.value)}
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

        {/* Two-Zone Workspace: MicroBlocks Blocks + Live Simulator */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-7">
            <QliicBaseBlocksCanvas
              config={config}
              activeBlockId={activeBlockId}
              activeLedBlockId={activeLedBlockId}
              selectedBlockId={selectedBlockId}
              blockMappings={ubp.blockMappings}
              onSelectBlock={setSelectedBlockId}
            />
          </div>

          <div className="xl:col-span-5">
            <QliicBaseSimulator
              config={config}
              isBooting={isBooting}
              bootRemainingMs={bootRemainingMs}
              potValue={potValue}
              isButtonPressed={isButtonPressed}
              isButtonLatched={isButtonLatched}
              isLedOn={isLedOn}
              onPotChange={handlePotChange}
              onButtonHoldChange={handleButtonHoldChange}
              onToggleButtonLatch={handleToggleButtonLatch}
              onSkipBoot={handleSkipBoot}
              onRestartBoot={handleRestartBoot}
            />
          </div>
        </div>

        {/* Full-Width Smalltalk Viewer */}
        <QliicBaseSmalltalkViewer
          ubp={ubp}
          selectedBlockId={selectedBlockId}
          activeBlockId={activeLedBlockId ?? activeBlockId}
          onDownload={handleDownloadUbp}
        />

        {/* ESP32 Dupont Wiring & Pinout */}
        <section
          id="cablage-qliic"
          className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <figure className="lg:col-span-6 space-y-2.5">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video">
              <img
                src={qliicWiringImg}
                alt={t(
                  `Montage ESP32 qliic-base sur breadboard alimenté par pile 9 V, relié par câbles Dupont au bouton Pin ${config.buttonPin} (pull-up), au potentiomètre Pin ${config.potPin}, à la LED Pin ${config.ledPin} et à l’écran OLED I2C ${config.oledAddress}`,
                  `ESP32 qliic-base mounted on a breadboard powered by a 9V battery, wired via Dupont cables to button Pin ${config.buttonPin} (pull-up), potentiometer Pin ${config.potPin}, LED Pin ${config.ledPin}, and I2C OLED display ${config.oledAddress}`
                )}
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-slate-500 leading-relaxed">
              {isEn ? (
                <>
                  ESP32 <span className="font-mono text-slate-700">qliic-base</span> mounted on a
                  breadboard powered by a{' '}
                  <span className="font-mono text-slate-700">9V battery</span> with Dupont wires:
                  push button to GND with internal pull-up (GPIO {config.buttonPin}), potentiometer
                  (GPIO {config.potPin}), LED with 220 Ω resistor (GPIO {config.ledPin}), and I2C
                  OLED display ({config.oledAddress}, SDA 21 / SCL 22).
                </>
              ) : (
                <>
                  Montage ESP32 <span className="font-mono text-slate-700">qliic-base</span> branché
                  sur breadboard avec alimentation par{' '}
                  <span className="font-mono text-slate-700">pile 9 V</span> et câbles Dupont :
                  bouton poussoir vers GND avec pull-up interne (GPIO {config.buttonPin}),
                  potentiomètre (GPIO {config.potPin}), LED avec résistance 220 Ω (GPIO{' '}
                  {config.ledPin}) et écran OLED I2C ({config.oledAddress}, SDA 21 / SCL 22).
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
                {isEn ? (
                  <>
                    Configured Dupont pinout for <span className="font-mono">qliic-base</span>{' '}
                    (with internal pull-up on B{config.buttonPin}).
                  </>
                ) : (
                  <>
                    Brochage Dupont configuré pour le projet{' '}
                    <span className="font-mono">qliic-base</span> (avec pull-up interne sur B
                    {config.buttonPin}).
                  </>
                )}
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
                      {t('Bouton poussoir', 'Push button')}
                    </td>
                    <td className="py-2.5 pr-3 text-blue-700 font-semibold">
                      GPIO {config.buttonPin}
                    </td>
                    <td className="py-2.5 font-sans text-slate-600">
                      {t(
                        `Pull-up interne vers GND (actif bas → B${config.buttonPin}: 1)`,
                        `Internal pull-up to GND (active-low → B${config.buttonPin}: 1)`
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-slate-900">
                      {t('Potentiomètre', 'Potentiometer')}
                    </td>
                    <td className="py-2.5 pr-3 text-blue-700 font-semibold">
                      GPIO {config.potPin}
                    </td>
                    <td className="py-2.5 font-sans text-slate-600">
                      {t(
                        `Entrée analogique P${config.potPin} (0–1024 ms)`,
                        `Analog input P${config.potPin} (0–1024 ms)`
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-slate-900">
                      {t('LED (résistance 220 Ω)', 'LED (220 Ω resistor)')}
                    </td>
                    <td className="py-2.5 pr-3 text-blue-700 font-semibold">
                      GPIO {config.ledPin}
                    </td>
                    <td className="py-2.5 font-sans text-slate-600">
                      {t(
                        `Allumée / clignote (ms = P${config.potPin}) si B${config.buttonPin} = 1`,
                        `Lit / blinks (ms = P${config.potPin}) when B${config.buttonPin} = 1`
                      )}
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
                      SDA (GPIO 21) · SCL (GPIO 22) · 3.3V · GND
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 4-Step Montage Section */}
        <MontageStepsSection projectId="qliic-base" projectName="qliic-base" />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1380px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {t(
              `Projet qliic-base · QliiC + ID BLE (${config.startupWaitSeconds} s) · B${config.buttonPin} pull-up · P${config.potPin} · LED Pin ${config.ledPin}`,
              `Project qliic-base · QliiC + BLE ID (${config.startupWaitSeconds} s) · B${config.buttonPin} pull-up · P${config.potPin} · LED Pin ${config.ledPin}`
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
