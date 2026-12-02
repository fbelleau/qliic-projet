import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cpu, Download, ExternalLink, Pencil } from 'lucide-react';
import { DEFAULT_QLIIC_CONFIG, generateQliicBaseUbp } from '../lib/qliicBaseUbpGenerator';
import { buildMicroBlocksUrl } from '../lib/microblocksUrl';
import { saveAndDownloadUbpScript } from '../lib/projectBundle';
import { QliicBaseConfig, QliicBlockId, QliicBootPhase } from '../types/qliicBase';
import { QliicBaseBlocksCanvas } from './QliicBaseBlocksCanvas';
import { QliicBaseSimulator } from './QliicBaseSimulator';
import { QliicBaseSmalltalkViewer } from './QliicBaseSmalltalkViewer';
import { CollapsibleUbpSection } from './CollapsibleUbpSection';
import { HardwareWiringSection, WiringTableData } from './HardwareWiringSection';
import { MontageStepsSection } from './MontageStepsSection';
import { ProjectCustomMediaSection } from './ProjectCustomMediaSection';
import { ProjectEditModal } from './ProjectEditModal';
import { ProjectJsonControls } from './ProjectJsonControls';
import { SafeHtmlContent } from './SafeHtmlContent';
import { SimulatorPageLayout } from './SimulatorPageLayout';
import { LanguageToggle } from './LanguageToggle';
import { useLanguage } from '../contexts/LanguageContext';
import { useProjectCustomizations } from '../contexts/ProjectCustomizationsContext';
import qliicWiringImg from '../assets/images/esp32_qliic_base_9v_1796067023866.jpg';

interface QliicBaseWorkspaceProps {
  onBackToProjects: () => void;
}

export const QliicBaseWorkspace: React.FC<QliicBaseWorkspaceProps> = ({ onBackToProjects }) => {
  const { lang, isEn, t } = useLanguage();
  const { getCustomization } = useProjectCustomizations();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isUbpCodeOpen, setIsUbpCodeOpen] = useState(false);
  const [isSimulatorPageOpen, setIsSimulatorPageOpen] = useState(false);
  const [userName, setUserName] = useState<string>(DEFAULT_QLIIC_CONFIG.userName);

  const config = useMemo<QliicBaseConfig>(
    () => ({
      ...DEFAULT_QLIIC_CONFIG,
      userName,
    }),
    [userName]
  );

  const blinkPhaseDurationMs = config.blinkCount * config.blinkMs * 2;
  const splash1EndMs = blinkPhaseDurationMs + config.splashWaitMs;
  const bootTotalMs = splash1EndMs + config.splashWaitMs;

  const [selectedBlockId, setSelectedBlockId] = useState<QliicBlockId>('boot_write_bonjour');
  const custom = getCustomization('qliic-led');
  const defaultTitle = t(
    `qliic-led : LED ×${config.blinkCount}, Bonjour, B${config.buttonPin}, P${config.potPin} et clignotement`,
    `qliic-led: LED ×${config.blinkCount}, Bonjour, B${config.buttonPin}, P${config.potPin} & Blinking LED`
  );
  const defaultDescription = isEn
    ? `Startup blinks the LED on pin ${config.ledPin} ${config.blinkCount} times (${config.blinkMs} ms), shows "QliiC" (2 s) then "Bonjour ${config.userName || 'AJOUTE TON NOM'}" (2 s) on the I2C OLED. Continuously displays B${config.buttonPin}: 0/1 (internal pull-up) and P${config.potPin}: 0–1023, and blinks the LED on pin ${config.ledPin} at the potentiometer speed while the button is pressed.`
    : `Au démarrage, fait clignoter la LED broche ${config.ledPin} ${config.blinkCount} fois (${config.blinkMs} ms), affiche « QliiC » (2 s) puis « Bonjour ${config.userName || 'AJOUTE TON NOM'} » (2 s) sur l’écran OLED I2C. En continu, affiche B${config.buttonPin}: 0/1 (pull-up interne) et P${config.potPin}: 0–1023, et fait clignoter la LED broche ${config.ledPin} à la vitesse du potentiomètre lorsque le bouton est pressé.`;

  // Startup timeline (0..7000 ms)
  const [bootElapsedMs, setBootElapsedMs] = useState<number>(0);
  const bootPhase: QliicBootPhase =
    bootElapsedMs < blinkPhaseDurationMs
      ? 'led_blink'
      : bootElapsedMs < splash1EndMs
      ? 'splash_qliic'
      : bootElapsedMs < bootTotalMs
      ? 'splash_bonjour'
      : 'running';
  const bootRemainingMs = Math.max(0, bootTotalMs - bootElapsedMs);
  const isBooting = bootPhase !== 'running';

  // Inputs
  const [potValue, setPotValue] = useState<number>(250);
  const [isButtonHeld, setIsButtonHeld] = useState<boolean>(false);
  const [isButtonLatched, setIsButtonLatched] = useState<boolean>(false);
  const isButtonPressed = isButtonHeld || isButtonLatched;

  // LED Pin 2 real-time state
  const [isLedOn, setIsLedOn] = useState<boolean>(true);
  const [activeBlockId, setActiveBlockId] = useState<QliicBlockId | null>('boot_blink_on');
  const [activeLedBlockId, setActiveLedBlockId] = useState<QliicBlockId | null>('led_wait_3s');

  const potValueRef = useRef<number>(potValue);
  useEffect(() => {
    potValueRef.current = potValue;
  }, [potValue]);

  const ubp = useMemo(() => generateQliicBaseUbp(config, lang), [config, lang]);
  const microBlocksUrl = useMemo(() => buildMicroBlocksUrl(ubp.scriptsSource), [ubp.scriptsSource]);
  const defaultWiringTable = useMemo<WiringTableData>(
    () => ({
      headers: [t('Composant', 'Component'), t('Broche', 'Pin'), t('Rôle', 'Role')],
      rows: [
        {
          id: 'led',
          col1: t('LED (résistance 220 Ω)', 'LED (220 Ω resistor)'),
          col2: `GPIO ${config.ledPin}`,
          col3: t(
            `Clignote ${config.blinkCount}× au démarrage puis selon P${config.potPin} quand B${config.buttonPin} = 1`,
            `Blinks ${config.blinkCount}× on startup, then at P${config.potPin} ms when B${config.buttonPin} = 1`
          ),
        },
        {
          id: 'oled',
          col1: t('Écran OLED SSD1306', 'SSD1306 OLED Display'),
          col2: `I2C (${config.oledAddress})`,
          col3: 'SDA (GPIO 21) · SCL (GPIO 22) · 3.3V · GND',
        },
        {
          id: 'btn',
          col1: t('Bouton poussoir', 'Push button'),
          col2: `GPIO ${config.buttonPin}`,
          col3: t(
            `Pull-up interne vers GND (actif bas → bouton = 1)`,
            `Internal pull-up to GND (active-low → bouton = 1)`
          ),
        },
        {
          id: 'pot',
          col1: t('Potentiomètre', 'Potentiometer'),
          col2: `GPIO ${config.potPin}`,
          col3: t(
            `Entrée analogique potentiometre (0–1023 ms)`,
            `Analog input potentiometre (0–1023 ms)`
          ),
        },
      ],
    }),
    [config.blinkCount, config.buttonPin, config.ledPin, config.oledAddress, config.potPin, t]
  );

  // Startup timeline ticker (0..7000 ms)
  useEffect(() => {
    if (!isBooting) return;
    const tickMs = 100;
    const timer = window.setInterval(() => {
      setBootElapsedMs((prev) => {
        const next = Math.min(bootTotalMs, prev + tickMs);
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [isBooting, bootTotalMs]);

  // Synchronize Task 1 active block and startup LED blink during startup phases
  useEffect(() => {
    if (bootPhase === 'led_blink') {
      const cyclePos = bootElapsedMs % (config.blinkMs * 2);
      const blinkHigh = cyclePos < config.blinkMs;
      setIsLedOn(blinkHigh);
      setActiveBlockId(blinkHigh ? 'boot_blink_wait_on' : 'boot_blink_wait_off');
      setActiveLedBlockId('led_wait_3s');
    } else if (bootPhase === 'splash_qliic') {
      setIsLedOn(false);
      setActiveBlockId('boot_wait_qliic');
      setActiveLedBlockId('led_else_off');
    } else if (bootPhase === 'splash_bonjour') {
      setIsLedOn(false);
      setActiveBlockId('boot_wait_bonjour');
      setActiveLedBlockId('led_else_off');
    } else {
      setActiveBlockId('oled_line2');
    }
  }, [bootElapsedMs, bootPhase, config.blinkMs]);

  // Task 2: Real-time LED Pin 2 blinker in ms according to potValue when button pressed
  useEffect(() => {
    if (isBooting) return;

    if (!isButtonPressed) {
      setIsLedOn(false);
      setActiveLedBlockId('led_else_off');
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
    setBootElapsedMs(bootTotalMs);
    setIsLedOn(false);
    setActiveBlockId('oled_line2');
    setActiveLedBlockId('led_if_btn');
    setSelectedBlockId('btn_read_pullup');
  }, [bootTotalMs]);

  const handleRestartBoot = useCallback(() => {
    setBootElapsedMs(0);
    setIsLedOn(true);
    setActiveBlockId('boot_blink_on');
    setActiveLedBlockId('led_wait_3s');
    setSelectedBlockId('boot_blink_repeat');
  }, []);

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

  const handleDownloadUbp = () => {
    saveAndDownloadUbpScript('qliic-led', ubp.fileName, ubp.fullSource);
  };

  if (isSimulatorPageOpen) {
    return (
      <SimulatorPageLayout
        projectName="qliic-led"
        title={t('Simulateur matériel — qliic-led', 'Hardware Simulator — qliic-led')}
        subtitle={t(
          `Testez le démarrage (LED ×${config.blinkCount}, QliiC, Bonjour), le bouton B${config.buttonPin}, le potentiomètre P${config.potPin} et la LED broche ${config.ledPin} en temps réel.`,
          `Test startup (LED ×${config.blinkCount}, QliiC, Bonjour), button B${config.buttonPin}, potentiometer P${config.potPin}, and LED pin ${config.ledPin} in real time.`
        )}
        onBackToProject={() => setIsSimulatorPageOpen(false)}
      >
        <QliicBaseSimulator
          config={config}
          bootPhase={bootPhase}
          bootRemainingMs={bootRemainingMs}
          bootTotalMs={bootTotalMs}
          potValue={potValue}
          isButtonPressed={isButtonPressed}
          isButtonLatched={isButtonLatched}
          isLedOn={isLedOn}
          userName={userName}
          onUserNameChange={setUserName}
          onPotChange={handlePotChange}
          onButtonHoldChange={handleButtonHoldChange}
          onToggleButtonLatch={handleToggleButtonLatch}
          onSkipBoot={handleSkipBoot}
          onRestartBoot={handleRestartBoot}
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
            aria-label={t('Navigation projet qliic-led', 'qliic-led project navigation')}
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
              href="#cablage-qliic"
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
              {t('Blocs visuels', 'Visual blocks')}
            </a>
            <button
              type="button"
              onClick={() => setIsSimulatorPageOpen(true)}
              className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('Simulateur', 'Simulator')}
            </button>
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
              <span>{t('Télécharger qliic-led.ubp', 'Download qliic-led.ubp')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1380px] w-full mx-auto px-6 py-8 space-y-10 flex-1">
        {/* Project Heading */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-4xl flex-1 min-w-[280px]">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2 font-mono tabular-nums">
                <button
                  type="button"
                  onClick={onBackToProjects}
                  className="font-sans font-semibold text-blue-700 hover:underline underline-offset-4"
                >
                  {t('Projets', 'Projects')}
                </button>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-slate-900">qliic-led</span>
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
                  {isEn ? (
                    <>
                      <strong>Objectives:</strong> 1) Blinks the LED on pin {config.ledPin}{' '}
                      {config.blinkCount}× ({config.blinkMs} ms), then displays{' '}
                      <span className="font-mono text-slate-800">QliiC</span> (2 s) and{' '}
                      <span className="font-mono text-slate-800">Bonjour {config.userName || 'AJOUTE TON NOM'}</span>{' '}
                      (2 s) at scale 2. 2) Displays sensor values{' '}
                      <span className="font-mono text-slate-800">B{config.buttonPin}: 0/1</span>{' '}
                      (internal pull-up) and{' '}
                      <span className="font-mono text-slate-800">P{config.potPin}: 0–1023</span> on
                      the I2C OLED. 3) Blinks the LED on pin {config.ledPin} at the potentiometer
                      speed while the button is pressed.
                    </>
                  ) : (
                    <>
                      <strong>Objectifs :</strong> 1) Fait clignoter la LED broche {config.ledPin}{' '}
                      {config.blinkCount}× ({config.blinkMs} ms), puis affiche{' '}
                      <span className="font-mono text-slate-800">QliiC</span> (2 s) et{' '}
                      <span className="font-mono text-slate-800">Bonjour {config.userName || 'AJOUTE TON NOM'}</span>{' '}
                      (2 s) en taille 2. 2) Affiche les valeurs des capteurs{' '}
                      <span className="font-mono text-slate-800">B{config.buttonPin}: 0/1</span>{' '}
                      (pull-up interne) et{' '}
                      <span className="font-mono text-slate-800">P{config.potPin}: 0–1023</span> sur
                      l’écran OLED I2C. 3) Fait clignoter la LED broche {config.ledPin} selon la
                      vitesse du potentiomètre quand le bouton est pressé.
                    </>
                  )}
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
              <ProjectJsonControls projectId="qliic-led" />
            </div>
          </div>
        </section>

        {/* Project Image & Editable 3-Column Assembly / Wiring List */}
        <HardwareWiringSection
          id="cablage-qliic"
          projectId="qliic-led"
          title={t('Montage & câblage matériel (ESP32)', 'Hardware Assembly & Wiring (ESP32)')}
          subtitle={
            isEn ? (
              <>
                Configured Dupont pinout for <span className="font-mono">qliic-led</span>{' '}
                (with internal pull-up on B{config.buttonPin}).
              </>
            ) : (
              <>
                Brochage Dupont configuré pour le projet{' '}
                <span className="font-mono">qliic-led</span> (avec pull-up interne sur B
                {config.buttonPin}).
              </>
            )
          }
          imageSrc={custom?.projectImage || qliicWiringImg}
          imageAlt={t(
            `Montage ESP32 qliic-led sur breadboard alimenté par pile 9 V, relié par câbles Dupont à la LED Pin ${config.ledPin}, à l’écran OLED I2C ${config.oledAddress}, au bouton Pin ${config.buttonPin} (pull-up) et au potentiomètre Pin ${config.potPin}`,
            `ESP32 qliic-led mounted on a breadboard powered by a 9V battery, wired via Dupont cables to LED Pin ${config.ledPin}, I2C OLED display ${config.oledAddress}, button Pin ${config.buttonPin} (pull-up), and potentiometer Pin ${config.potPin}`
          )}
          imageCaption={
            isEn ? (
              <>
                ESP32 <span className="font-mono text-slate-700">qliic-led</span> mounted on a
                breadboard powered by a{' '}
                <span className="font-mono text-slate-700">9V battery</span> with Dupont wires:
                LED with 220 Ω resistor (GPIO {config.ledPin}), I2C OLED display (
                {config.oledAddress}, SDA 21 / SCL 22), push button to GND with internal pull-up
                (GPIO {config.buttonPin}), and potentiometer (GPIO {config.potPin}).
              </>
            ) : (
              <>
                Montage ESP32 <span className="font-mono text-slate-700">qliic-led</span> branché
                sur breadboard avec alimentation par{' '}
                <span className="font-mono text-slate-700">pile 9 V</span> et câbles Dupont : LED
                avec résistance 220 Ω (GPIO {config.ledPin}), écran OLED I2C ({config.oledAddress},
                SDA 21 / SCL 22), bouton poussoir vers GND avec pull-up interne (GPIO{' '}
                {config.buttonPin}) et potentiomètre (GPIO {config.potPin}).
              </>
            )
          }
          defaultTable={defaultWiringTable}
        />

        {/* Imported MicroBlocks Programming Image */}
        <ProjectCustomMediaSection
          projectName="qliic-led"
          microblocksImage={custom?.microblocksImage}
          onEdit={() => setIsEditOpen(true)}
        />

        {/* Project Steps (before visual blocks) */}
        <MontageStepsSection projectId="qliic-led" projectName="qliic-led" />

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
              bootPhase={bootPhase}
              bootRemainingMs={bootRemainingMs}
              bootTotalMs={bootTotalMs}
              potValue={potValue}
              isButtonPressed={isButtonPressed}
              isButtonLatched={isButtonLatched}
              isLedOn={isLedOn}
              userName={userName}
              onUserNameChange={setUserName}
              onPotChange={handlePotChange}
              onButtonHoldChange={handleButtonHoldChange}
              onToggleButtonLatch={handleToggleButtonLatch}
              onSkipBoot={handleSkipBoot}
              onRestartBoot={handleRestartBoot}
            />
          </div>
        </div>

        {/* Collapsible Full-Width Smalltalk Viewer (hidden by default) */}
        <CollapsibleUbpSection
          isOpen={isUbpCodeOpen}
          onToggle={() => setIsUbpCodeOpen((prev) => !prev)}
          fileName={ubp.fileName}
          totalLines={ubp.totalLines}
        >
          <QliicBaseSmalltalkViewer
            ubp={ubp}
            selectedBlockId={selectedBlockId}
            activeBlockId={bootPhase === 'running' ? activeLedBlockId ?? activeBlockId : activeBlockId}
            onDownload={handleDownloadUbp}
          />
        </CollapsibleUbpSection>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1380px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {t(
              `Projet qliic-led · LED ×${config.blinkCount} + QliiC + Bonjour · B${config.buttonPin} pull-up · P${config.potPin} · LED Pin ${config.ledPin}`,
              `Project qliic-led · LED ×${config.blinkCount} + QliiC + Bonjour · B${config.buttonPin} pull-up · P${config.potPin} · LED Pin ${config.ledPin}`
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

      <ProjectEditModal
        isOpen={isEditOpen}
        projectId="qliic-led"
        projectName="qliic-led"
        defaultTitle={defaultTitle}
        defaultDescription={defaultDescription}
        defaultProjectImage={qliicWiringImg}
        onClose={() => setIsEditOpen(false)}
      />
    </div>
  );
};
