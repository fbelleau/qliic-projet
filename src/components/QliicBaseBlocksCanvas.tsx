import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { QliicBaseConfig, QliicBlockId, QliicBlockLineMapping } from '../types/qliicBase';
import { useLanguage } from '../contexts/LanguageContext';

interface QliicBaseBlocksCanvasProps {
  config: QliicBaseConfig;
  activeBlockId?: QliicBlockId | null;
  activeLedBlockId?: QliicBlockId | null;
  selectedBlockId: QliicBlockId;
  blockMappings: Record<QliicBlockId, QliicBlockLineMapping>;
  onSelectBlock: (blockId: QliicBlockId) => void;
}

type BlockTheme =
  | 'control'
  | 'oled'
  | 'data'
  | 'variable'
  | 'operator'
  | 'pins'
  | 'ble'
  | 'custom';

const THEME_STYLES: Record<BlockTheme, { bg: string; border: string; notch: string }> = {
  control: { bg: '#E6A822', border: '#B67F0E', notch: '#E6A822' },
  oled: { bg: '#4A6CD4', border: '#3552B0', notch: '#4A6CD4' },
  data: { bg: '#D4448C', border: '#A62C6A', notch: '#D4448C' },
  variable: { bg: '#E67E22', border: '#BD6010', notch: '#E67E22' },
  operator: { bg: '#59C059', border: '#3D9A3D', notch: '#59C059' },
  pins: { bg: '#1B9AAA', border: '#137582', notch: '#1B9AAA' },
  ble: { bg: '#2B7A9E', border: '#1F5B78', notch: '#2B7A9E' },
  custom: { bg: '#3A66B7', border: '#284A8C', notch: '#3A66B7' },
};

function Socket({
  children,
  variant = 'number',
}: {
  children: React.ReactNode;
  variant?: 'number' | 'string' | 'dropdown';
}) {
  if (variant === 'dropdown') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-white bg-black/20 rounded border border-white/25">
        <span>{children}</span>
        <span aria-hidden="true" className="text-[9px] opacity-80">
          ▾
        </span>
      </span>
    );
  }
  return (
    <span
      className={`mb-socket inline-flex items-center px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-900 bg-white/95 ${
        variant === 'number' ? 'rounded-full' : 'rounded'
      }`}
    >
      {children}
    </span>
  );
}

function Reporter({
  theme,
  shape = 'pill',
  children,
}: {
  theme: BlockTheme;
  shape?: 'pill' | 'hex';
  children: React.ReactNode;
}) {
  const palette = THEME_STYLES[theme];
  return (
    <span
      style={{ backgroundColor: palette.bg, borderColor: palette.border }}
      className={`mb-reporter inline-flex items-center gap-1.5 px-2.5 py-0.5 border text-[12px] font-semibold text-white whitespace-nowrap ${
        shape === 'hex' ? 'rounded-sm' : 'rounded-full'
      }`}
    >
      {children}
    </span>
  );
}

interface CommandBlockProps {
  theme: BlockTheme;
  blockId?: QliicBlockId;
  activeBlockId?: QliicBlockId | null;
  selectedBlockId?: QliicBlockId;
  onSelect?: (id: QliicBlockId) => void;
  isHat?: boolean;
  isLast?: boolean;
  children: React.ReactNode;
}

function CommandBlock({
  theme,
  blockId,
  activeBlockId,
  selectedBlockId,
  onSelect,
  isHat = false,
  isLast = false,
  children,
}: CommandBlockProps) {
  const palette = THEME_STYLES[theme];
  const isActive = Boolean(blockId && activeBlockId === blockId);
  const isSelected = Boolean(blockId && selectedBlockId === blockId);

  return (
    <div className="relative flex flex-col items-start">
      {isHat && (
        <div
          style={{ backgroundColor: palette.bg, borderColor: palette.border }}
          className="h-3.5 w-36 rounded-t-[18px] border-t border-x -mb-[1px] relative z-10"
        />
      )}
      <button
        type="button"
        onClick={() => blockId && onSelect?.(blockId)}
        style={{
          backgroundColor: palette.bg,
          borderColor: palette.border,
        }}
        className={`mb-block relative z-10 inline-flex flex-wrap items-center gap-1.5 px-3.5 py-2 text-left text-[13px] font-semibold text-white border transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
          isHat ? 'rounded-tr-md rounded-b-md' : 'rounded-md'
        } ${
          isActive
            ? 'ring-[3px] ring-amber-300 brightness-105 translate-x-0.5'
            : isSelected
            ? 'ring-2 ring-slate-900 ring-offset-1 translate-x-0.5'
            : 'hover:brightness-[1.04]'
        }`}
      >
        {!isHat && (
          <span
            aria-hidden="true"
            className="absolute -top-[1px] left-5 w-6 h-[4px] bg-black/20 rounded-b-sm"
          />
        )}
        {children}
        {!isLast && (
          <span
            aria-hidden="true"
            style={{ backgroundColor: palette.notch, borderColor: palette.border }}
            className="absolute -bottom-[5px] left-5 w-6 h-[5px] rounded-b-sm border-x border-b z-20"
          />
        )}
      </button>
    </div>
  );
}

export const QliicBaseBlocksCanvas: React.FC<QliicBaseBlocksCanvasProps> = ({
  config,
  activeBlockId = null,
  activeLedBlockId = null,
  selectedBlockId,
  blockMappings,
  onSelectBlock,
}) => {
  const { t } = useLanguage();
  const [canvasTab, setCanvasTab] = useState<'both' | 'task1' | 'task2' | 'libraries'>('both');
  const oledAddrDec = config.oledAddress === '0x3D' ? 61 : 60;
  const bootMs = config.startupWaitSeconds * 1000;
  const selectedMapping = blockMappings[selectedBlockId];

  const renderTask1 = () => (
    <div className="inline-flex flex-col items-start space-y-[3px]">
      <div className="text-[11px] font-mono font-semibold text-slate-500 mb-1.5">
        {t(
          `Tâche 1 · Écran QliiC + ID BLE (${config.startupWaitSeconds} s), puis B${config.buttonPin} (pull-up) & P${config.potPin}`,
          `Task 1 · QliiC + BLE ID splash (${config.startupWaitSeconds} s), then B${config.buttonPin} (pull-up) & P${config.potPin}`
        )}
      </div>

      <CommandBlock
        theme="control"
        blockId="when_started"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
        isHat
      >
        <span>{t('au démarrage', 'when started')}</span>
      </CommandBlock>

      <CommandBlock
        theme="oled"
        blockId="oled_init"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('initialiser OLED I2C adr', 'init OLED I2C addr')}</span>
        <Socket variant="number">{oledAddrDec}</Socket>
        <span>128 × 64</span>
      </CommandBlock>

      <CommandBlock
        theme="variable"
        blockId="boot_ble_id"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('mettre', 'set')}</span>
        <Socket variant="dropdown">ble_id</Socket>
        <span>{t('à', 'to')}</span>
        <Reporter theme="ble">
          {t('identifiant Bluetooth (3 lettres)', 'Bluetooth ID (3 letters)')}
        </Reporter>
      </CommandBlock>

      <CommandBlock
        theme="oled"
        blockId="boot_oled_show"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('OLED écrire', 'OLED write')}</span>
        <Socket variant="string">QliiC</Socket>
        <span>y</span>
        <Socket variant="number">8</Socket>
        <span>+</span>
        <Reporter theme="data">
          <span>{t('joindre', 'join')}</span>
          <Socket variant="string">BLE: </Socket>
          <Reporter theme="variable">ble_id</Reporter>
        </Reporter>
        <span>y</span>
        <Socket variant="number">32</Socket>
      </CommandBlock>

      <CommandBlock
        theme="control"
        blockId="boot_wait_30s"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('attendre', 'wait')}</span>
        <Socket variant="number">{bootMs}</Socket>
        <span>{t('millisecondes', 'millisecs')}</span>
        <span className="text-white/80 text-[11px]">
          {t(
            `(${config.startupWaitSeconds} s → pret = vrai)`,
            `(${config.startupWaitSeconds} s → pret = true)`
          )}
        </span>
      </CommandBlock>

      {/* Forever Loop */}
      <div className="relative flex flex-col items-start pt-[1px]">
        <button
          type="button"
          onClick={() => onSelectBlock('forever_loop')}
          style={{
            backgroundColor: THEME_STYLES.control.bg,
            borderColor: THEME_STYLES.control.border,
          }}
          className={`mb-block relative z-10 inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
            activeBlockId === 'forever_loop'
              ? 'ring-[3px] ring-amber-300'
              : selectedBlockId === 'forever_loop'
              ? 'ring-2 ring-slate-900 ring-offset-1'
              : ''
          }`}
        >
          <span
            aria-hidden="true"
            className="absolute -top-[1px] left-5 w-6 h-[4px] bg-black/20 rounded-b-sm"
          />
          <span>{t('répéter indéfiniment', 'forever')}</span>
          <span
            aria-hidden="true"
            style={{
              backgroundColor: THEME_STYLES.control.notch,
              borderColor: THEME_STYLES.control.border,
            }}
            className="absolute -bottom-[5px] left-9 w-6 h-[5px] rounded-b-sm border-x border-b z-20"
          />
        </button>

        <div className="flex items-stretch">
          <div
            style={{
              backgroundColor: THEME_STYLES.control.bg,
              borderColor: THEME_STYLES.control.border,
            }}
            className="w-4 border-x -my-[2px] shrink-0"
            aria-hidden="true"
          />

          <div className="pl-1 py-1.5 flex flex-col items-start space-y-[3px]">
            <CommandBlock
              theme="variable"
              blockId="btn_read_pullup"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('mettre', 'set')}</span>
              <Socket variant="dropdown">btn</Socket>
              <span>{t('à', 'to')}</span>
              <Reporter theme="operator">
                <span>{t('si non', 'if not')}</span>
                <Reporter theme="pins" shape="hex">
                  <span>{t(`broche ${config.buttonPin}`, `pin ${config.buttonPin}`)}</span>
                  <Socket variant="dropdown">pull-up</Socket>
                </Reporter>
                <span>{t('→ 1 sinon 0', '→ 1 else 0')}</span>
              </Reporter>
            </CommandBlock>

            <CommandBlock
              theme="variable"
              blockId="pot_read"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('mettre', 'set')}</span>
              <Socket variant="dropdown">pot</Socket>
              <span>{t('à', 'to')}</span>
              <Reporter theme="pins">
                <span>{t('lire analogique broche', 'analog pin')}</span>
                <Socket variant="number">{config.potPin}</Socket>
              </Reporter>
            </CommandBlock>

            <CommandBlock
              theme="oled"
              blockId="oled_clear"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('effacer écran OLED', 'clear OLED display')}</span>
            </CommandBlock>

            <CommandBlock
              theme="oled"
              blockId="oled_line1"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('OLED écrire', 'OLED write')}</span>
              <Reporter theme="data">
                <span>{t('joindre', 'join')}</span>
                <Socket variant="string">B{config.buttonPin}: </Socket>
                <Reporter theme="variable">btn</Reporter>
              </Reporter>
              <span>y</span>
              <Socket variant="number">8</Socket>
            </CommandBlock>

            <CommandBlock
              theme="oled"
              blockId="oled_line2"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('OLED écrire', 'OLED write')}</span>
              <Reporter theme="data">
                <span>{t('joindre', 'join')}</span>
                <Socket variant="string">P{config.potPin}: </Socket>
                <Reporter theme="variable">pot</Reporter>
              </Reporter>
              <span>y</span>
              <Socket variant="number">32</Socket>
            </CommandBlock>

            <CommandBlock
              theme="oled"
              blockId="oled_show"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('afficher tampon OLED', 'show OLED buffer')}</span>
            </CommandBlock>

            <CommandBlock
              theme="control"
              blockId="poll_wait"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
              isLast
            >
              <span>{t('attendre', 'wait')}</span>
              <Socket variant="number">50</Socket>
              <span>{t('millisecondes', 'millisecs')}</span>
            </CommandBlock>
          </div>
        </div>

        <div
          style={{
            backgroundColor: THEME_STYLES.control.bg,
            borderColor: THEME_STYLES.control.border,
          }}
          className="mb-block h-6 w-48 border rounded-b-md rounded-tr-md flex items-center justify-end pr-2.5 text-white/90"
          aria-hidden="true"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );

  const renderTask2 = () => (
    <div className="inline-flex flex-col items-start space-y-[3px]">
      <div className="text-[11px] font-mono font-semibold text-slate-500 mb-1.5">
        {t(
          `Tâche 2 · LED Pin ${config.ledPin} allumée / clignotante (ms = P${config.potPin}) quand B${config.buttonPin} = 1`,
          `Task 2 · LED Pin ${config.ledPin} ON / blinking (ms = P${config.potPin}) when B${config.buttonPin} = 1`
        )}
      </div>

      <CommandBlock
        theme="control"
        blockId="led_when_started"
        activeBlockId={activeLedBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
        isHat
      >
        <span>{t('au démarrage', 'when started')}</span>
      </CommandBlock>

      <CommandBlock
        theme="control"
        blockId="led_wait_ready"
        activeBlockId={activeLedBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('répéter jusqu’à', 'repeat until')}</span>
        <Reporter theme="variable" shape="hex">
          pret
        </Reporter>
        <span className="text-white/80 text-[11px]">
          {t(`(fin des ${config.startupWaitSeconds} s)`, `(after ${config.startupWaitSeconds} s)`)}
        </span>
      </CommandBlock>

      <div className="relative flex flex-col items-start pt-[1px]">
        <button
          type="button"
          onClick={() => onSelectBlock('led_forever')}
          style={{
            backgroundColor: THEME_STYLES.control.bg,
            borderColor: THEME_STYLES.control.border,
          }}
          className={`mb-block relative z-10 inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
            activeLedBlockId === 'led_forever'
              ? 'ring-[3px] ring-amber-300'
              : selectedBlockId === 'led_forever'
              ? 'ring-2 ring-slate-900 ring-offset-1'
              : ''
          }`}
        >
          <span>{t('répéter indéfiniment', 'forever')}</span>
        </button>

        <div className="flex items-stretch">
          <div
            style={{
              backgroundColor: THEME_STYLES.control.bg,
              borderColor: THEME_STYLES.control.border,
            }}
            className="w-4 border-x -my-[2px] shrink-0"
            aria-hidden="true"
          />

          <div className="pl-1 py-1.5 flex flex-col items-start">
            <button
              type="button"
              onClick={() => onSelectBlock('led_if_btn')}
              style={{
                backgroundColor: THEME_STYLES.control.bg,
                borderColor: THEME_STYLES.control.border,
              }}
              className={`mb-block relative z-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
                activeLedBlockId === 'led_if_btn'
                  ? 'ring-[3px] ring-amber-300'
                  : selectedBlockId === 'led_if_btn'
                  ? 'ring-2 ring-slate-900 ring-offset-1'
                  : ''
              }`}
            >
              <span>{t('si', 'if')}</span>
              <Reporter theme="operator" shape="hex">
                <Reporter theme="variable">btn</Reporter>
                <span>=</span>
                <Socket variant="number">1</Socket>
              </Reporter>
              <span>{t('alors', 'then')}</span>
            </button>

            <div className="flex items-stretch">
              <div
                style={{
                  backgroundColor: THEME_STYLES.control.bg,
                  borderColor: THEME_STYLES.control.border,
                }}
                className="w-3.5 border-x -my-[2px] shrink-0"
                aria-hidden="true"
              />
              <div className="pl-1 py-1.5 flex flex-col items-start space-y-[3px]">
                <CommandBlock
                  theme="pins"
                  blockId="led_blink_on"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                >
                  <span>{t('mettre broche numérique', 'set digital pin')}</span>
                  <Socket variant="number">{config.ledPin}</Socket>
                  <span>{t('à', 'to')}</span>
                  <Socket variant="dropdown">{t('haut (vrai)', 'high (true)')}</Socket>
                </CommandBlock>

                <CommandBlock
                  theme="control"
                  blockId="led_blink_wait_on"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                >
                  <span>{t('si pot > 0 : attendre', 'if pot > 0: wait')}</span>
                  <Reporter theme="variable">pot</Reporter>
                  <span>{t('millisecondes', 'millisecs')}</span>
                </CommandBlock>

                <CommandBlock
                  theme="pins"
                  blockId="led_blink_off"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                >
                  <span>{t('mettre broche numérique', 'set digital pin')}</span>
                  <Socket variant="number">{config.ledPin}</Socket>
                  <span>{t('à', 'to')}</span>
                  <Socket variant="dropdown">{t('bas (faux)', 'low (false)')}</Socket>
                </CommandBlock>

                <CommandBlock
                  theme="control"
                  blockId="led_blink_wait_off"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                  isLast
                >
                  <span>{t('attendre', 'wait')}</span>
                  <Reporter theme="variable">pot</Reporter>
                  <span>{t('millisecondes', 'millisecs')}</span>
                </CommandBlock>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectBlock('led_if_btn')}
              style={{
                backgroundColor: THEME_STYLES.control.bg,
                borderColor: THEME_STYLES.control.border,
              }}
              className="mb-block relative z-10 inline-flex items-center px-3.5 py-1.5 text-[13px] font-semibold text-white border rounded-r-md"
            >
              <span>{t('sinon', 'else')}</span>
            </button>

            <div className="flex items-stretch">
              <div
                style={{
                  backgroundColor: THEME_STYLES.control.bg,
                  borderColor: THEME_STYLES.control.border,
                }}
                className="w-3.5 border-x -my-[2px] shrink-0"
                aria-hidden="true"
              />
              <div className="pl-1 py-1.5 flex flex-col items-start space-y-[3px]">
                <CommandBlock
                  theme="pins"
                  blockId="led_if_btn"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                  isLast
                >
                  <span>{t('mettre broche numérique', 'set digital pin')}</span>
                  <Socket variant="number">{config.ledPin}</Socket>
                  <span>{t('à', 'to')}</span>
                  <Socket variant="dropdown">{t('bas (faux)', 'low (false)')}</Socket>
                </CommandBlock>
              </div>
            </div>

            <div
              style={{
                backgroundColor: THEME_STYLES.control.bg,
                borderColor: THEME_STYLES.control.border,
              }}
              className="mb-block h-4 w-40 border rounded-b-md rounded-tr-md"
              aria-hidden="true"
            />
          </div>
        </div>

        <div
          style={{
            backgroundColor: THEME_STYLES.control.bg,
            borderColor: THEME_STYLES.control.border,
          }}
          className="mb-block h-6 w-48 border rounded-b-md rounded-tr-md flex items-center justify-end pr-2.5 text-white/90"
          aria-hidden="true"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );

  return (
    <section
      id="blocs-visuels"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('Blocs visuels MicroBlocks', 'MicroBlocks Visual Blocks')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t(
              `2 tâches parallèles : QliiC + ID BLE (${config.startupWaitSeconds} s) · B${config.buttonPin} (pull-up) · P${config.potPin} · LED Pin ${config.ledPin}`,
              `2 parallel tasks: QliiC + BLE ID (${config.startupWaitSeconds} s) · B${config.buttonPin} (pull-up) · P${config.potPin} · LED Pin ${config.ledPin}`
            )}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t('Vue des blocs qliic-base', 'qliic-base blocks view')}
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
        >
          {(
            [
              { id: 'both', label: t('2 Tâches', '2 Tasks') },
              { id: 'task1', label: t('Tâche 1 · OLED', 'Task 1 · OLED') },
              { id: 'task2', label: t('Tâche 2 · LED', 'Task 2 · LED') },
              { id: 'libraries', label: t('Bibliothèques', 'Libraries') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={canvasTab === tab.id}
              onClick={() => setCanvasTab(tab.id)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                canvasTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category color legend */}
      <div className="px-5 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#E6A822]" aria-hidden="true" />
          {t('Contrôle', 'Control')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#4A6CD4]" aria-hidden="true" />
          {t('OLED (Sorties)', 'OLED (Output)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#2B7A9E]" aria-hidden="true" />
          {t('BLE (Identifiant)', 'BLE (Identity)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#1B9AAA]" aria-hidden="true" />
          {t('Broches (13 pull-up / 34 / 2)', 'Pins (13 pull-up / 34 / 2)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#D4448C]" aria-hidden="true" />
          {t('Chaînes (Données)', 'Strings (Data)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#E67E22]" aria-hidden="true" />
          {t('Variables', 'Variables')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#59C059]" aria-hidden="true" />
          {t('Opérateurs', 'Operators')}
        </span>
      </div>

      {/* Workspace */}
      <div className="mb-workspace-grid p-6 overflow-x-auto flex-1">
        {canvasTab === 'both' ? (
          <div className="space-y-8 min-w-[500px]">
            {renderTask1()}
            <div className="border-t border-slate-300/70 pt-7">{renderTask2()}</div>
          </div>
        ) : canvasTab === 'task1' ? (
          <div className="min-w-[500px]">{renderTask1()}</div>
        ) : canvasTab === 'task2' ? (
          <div className="min-w-[460px]">{renderTask2()}</div>
        ) : (
          <div className="space-y-6 min-w-[460px]">
            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock theme="custom" isHat>
                <span>{t('définir', 'to')}</span>
                <Reporter theme="ble">
                  {t('identifiant Bluetooth (3 lettres)', 'Bluetooth ID (3 letters)')}
                </Reporter>
              </CommandBlock>
              <CommandBlock theme="ble">
                <span>{t('lire primitive VM', 'read VM primitive')}</span>
                <Socket variant="string">[ble:id]</Socket>
              </CommandBlock>
              <CommandBlock theme="data" isLast>
                <span>
                  {t(
                    'retourner les 3 dernières lettres de l’identifiant BLE',
                    'return the last 3 letters of the BLE ID'
                  )}
                </span>
              </CommandBlock>
            </div>

            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock theme="custom" isHat>
                <span>{t('définir', 'to')}</span>
                <Reporter theme="oled">
                  <span>{t('initialiser OLED I2C adr', 'init OLED I2C addr')}</span>
                  <Socket variant="number">{oledAddrDec}</Socket>
                  <span>128 × 64</span>
                </Reporter>
              </CommandBlock>
              <CommandBlock theme="oled">
                <span>
                  {t(
                    'configurer SSD1306 (charge pump, adressage horizontal, contraste)',
                    'configure SSD1306 (charge pump, horizontal addressing, contrast)'
                  )}
                </span>
              </CommandBlock>
              <CommandBlock theme="oled" isLast>
                <span>
                  {t(
                    'effacer tampon mémoire & afficher sur bus I2C',
                    'clear display buffer & flush over I2C bus'
                  )}
                </span>
              </CommandBlock>
            </div>
          </div>
        )}
      </div>

      {/* Selected Block Context Bar */}
      <div className="px-5 py-3.5 border-t border-slate-200 bg-white">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-900">{selectedMapping.label}</span>
          <span aria-hidden="true">·</span>
          <span>{selectedMapping.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-blue-700">
            {selectedMapping.startLine === selectedMapping.endLine
              ? t(`Ligne ${selectedMapping.startLine}`, `Line ${selectedMapping.startLine}`)
              : t(
                  `Lignes ${selectedMapping.startLine}–${selectedMapping.endLine}`,
                  `Lines ${selectedMapping.startLine}–${selectedMapping.endLine}`
                )}
          </span>
        </div>
        <p className="text-xs text-slate-600 mt-1">{selectedMapping.summary}</p>
      </div>
    </section>
  );
};
