import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { NoelBlockId, NoelBlockLineMapping, NoelConfig } from '../types/noel';
import { NOEL_SONGS } from '../lib/rtttl';
import { useLanguage } from '../contexts/LanguageContext';

interface NoelBlocksCanvasProps {
  config: NoelConfig;
  activeLedBlockId?: NoelBlockId | null;
  activeMelodyBlockId?: NoelBlockId | null;
  selectedBlockId: NoelBlockId;
  blockMappings: Record<NoelBlockId, NoelBlockLineMapping>;
  onSelectBlock: (blockId: NoelBlockId) => void;
}

type BlockTheme =
  | 'control'
  | 'neopixel'
  | 'sound'
  | 'data'
  | 'variable'
  | 'operator'
  | 'pins'
  | 'custom';

const THEME_STYLES: Record<BlockTheme, { bg: string; border: string; notch: string }> = {
  control: { bg: '#E6A822', border: '#B67F0E', notch: '#E6A822' },
  neopixel: { bg: '#4A6CD4', border: '#3552B0', notch: '#4A6CD4' },
  sound: { bg: '#8A55D7', border: '#6B3CB5', notch: '#8A55D7' },
  data: { bg: '#D4448C', border: '#A62C6A', notch: '#D4448C' },
  variable: { bg: '#E67E22', border: '#BD6010', notch: '#E67E22' },
  operator: { bg: '#59C059', border: '#3D9A3D', notch: '#59C059' },
  pins: { bg: '#1B9AAA', border: '#137582', notch: '#1B9AAA' },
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
  blockId?: NoelBlockId;
  activeBlockId?: NoelBlockId | null;
  selectedBlockId?: NoelBlockId;
  onSelect?: (id: NoelBlockId) => void;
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

export const NoelBlocksCanvas: React.FC<NoelBlocksCanvasProps> = ({
  config,
  activeLedBlockId = null,
  activeMelodyBlockId = null,
  selectedBlockId,
  blockMappings,
  onSelectBlock,
}) => {
  const { isEn, t } = useLanguage();
  const [canvasTab, setCanvasTab] = useState<'both' | 'task1' | 'task2' | 'libraries'>('both');
  const selectedMapping = blockMappings[selectedBlockId];
  const oledAddrDec = config.oledAddress === '0x3D' ? 61 : 60;

  const renderTask1 = () => (
    <div className="inline-flex flex-col items-start space-y-[3px]">
      <div className="text-[11px] font-mono font-semibold text-slate-500 mb-1.5">
        {t(
          `Tâche 1 · Anneau RGB ${config.ledCount} LED (Pin ${config.ledPin})`,
          `Task 1 · ${config.ledCount}-LED RGB Ring (Pin ${config.ledPin})`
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
        theme="neopixel"
        blockId="led_attach"
        activeBlockId={activeLedBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('attacher', 'attach')}</span>
        <Socket variant="number">{config.ledCount}</Socket>
        <span>{t('NeoPixels sur broche', 'NeoPixels to pin')}</span>
        <Socket variant="number">{config.ledPin}</Socket>
      </CommandBlock>

      {config.ledMode === 'trail' && (
        <CommandBlock
          theme="neopixel"
          blockId="led_clear"
          activeBlockId={activeLedBlockId}
          selectedBlockId={selectedBlockId}
          onSelect={onSelectBlock}
        >
          <span>{t('effacer NeoPixels', 'clear NeoPixels')}</span>
        </CommandBlock>
      )}

      {/* Forever Loop */}
      <div className="relative flex flex-col items-start pt-[1px]">
        <button
          type="button"
          onClick={() => onSelectBlock('led_forever')}
          style={{
            backgroundColor: THEME_STYLES.control.bg,
            borderColor: THEME_STYLES.control.border,
          }}
          className={`mb-block relative z-10 inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            activeLedBlockId === 'led_forever'
              ? 'ring-[3px] ring-amber-300'
              : selectedBlockId === 'led_forever'
              ? 'ring-2 ring-slate-900 ring-offset-1'
              : 'hover:brightness-[1.04]'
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
            {config.ledMode === 'single' ? (
              <div className="relative flex flex-col items-start">
                <button
                  type="button"
                  onClick={() => onSelectBlock('led_rotate')}
                  style={{
                    backgroundColor: THEME_STYLES.control.bg,
                    borderColor: THEME_STYLES.control.border,
                  }}
                  className={`mb-block relative z-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                    activeLedBlockId === 'led_rotate'
                      ? 'ring-[3px] ring-amber-300'
                      : selectedBlockId === 'led_rotate'
                      ? 'ring-2 ring-slate-900 ring-offset-1'
                      : 'hover:brightness-[1.04]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="absolute -top-[1px] left-5 w-6 h-[4px] bg-black/20 rounded-b-sm"
                  />
                  <span>{t('pour', 'for')}</span>
                  <Reporter theme="variable">i</Reporter>
                  <span>{t('dans', 'in')}</span>
                  <Socket variant="number">{config.ledCount}</Socket>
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
                      theme="neopixel"
                      blockId="led_clear"
                      activeBlockId={activeLedBlockId}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                    >
                      <span>{t('effacer NeoPixels', 'clear NeoPixels')}</span>
                    </CommandBlock>

                    <CommandBlock
                      theme="neopixel"
                      blockId="led_set_random"
                      activeBlockId={activeLedBlockId}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                    >
                      <span>{t('mettre NeoPixel', 'set NeoPixel')}</span>
                      <Reporter theme="variable">i</Reporter>
                      <span>{t('couleur', 'color')}</span>
                      <Reporter theme="neopixel">
                        {t('couleur aléatoire', 'random color')}
                      </Reporter>
                    </CommandBlock>

                    <CommandBlock
                      theme="control"
                      blockId="led_wait"
                      activeBlockId={activeLedBlockId}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                      isLast
                    >
                      <span>{t('attendre', 'wait')}</span>
                      <Socket variant="number">{config.shiftIntervalMs}</Socket>
                      <span>{t('millisecondes', 'millisecs')}</span>
                    </CommandBlock>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: THEME_STYLES.control.bg,
                    borderColor: THEME_STYLES.control.border,
                  }}
                  className="mb-block h-5 w-40 border rounded-b-md rounded-tr-md flex items-center justify-end pr-2 text-white/90"
                  aria-hidden="true"
                >
                  <RotateCw className="w-3 h-3" />
                </div>
              </div>
            ) : (
              <>
                <CommandBlock
                  theme="neopixel"
                  blockId="led_rotate"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                >
                  <span>{t('décaler les NeoPixels de', 'rotate NeoPixels by')}</span>
                  <Socket variant="number">1</Socket>
                </CommandBlock>

                <CommandBlock
                  theme="neopixel"
                  blockId="led_set_random"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                >
                  <span>{t('mettre NeoPixel', 'set NeoPixel')}</span>
                  <Socket variant="number">1</Socket>
                  <span>{t('couleur', 'color')}</span>
                  <Reporter theme="neopixel">{t('couleur aléatoire', 'random color')}</Reporter>
                </CommandBlock>

                <CommandBlock
                  theme="control"
                  blockId="led_wait"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                  isLast
                >
                  <span>{t('attendre', 'wait')}</span>
                  <Socket variant="number">{config.shiftIntervalMs}</Socket>
                  <span>{t('millisecondes', 'millisecs')}</span>
                </CommandBlock>
              </>
            )}
          </div>
        </div>

        <div
          style={{
            backgroundColor: THEME_STYLES.control.bg,
            borderColor: THEME_STYLES.control.border,
          }}
          className="mb-block h-6 w-44 border rounded-b-md rounded-tr-md flex items-center justify-end pr-2.5 text-white/90"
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
          `Tâche 2 · Potentiomètre (Pin ${config.potPin}), OLED I2C (${config.oledAddress}), Bouton (Pin ${config.buttonPin}) & Buzzer RTTTL (Pin ${config.buzzerPin})`,
          `Task 2 · Potentiometer (Pin ${config.potPin}), I2C OLED (${config.oledAddress}), Button (Pin ${config.buttonPin}) & RTTTL Buzzer (Pin ${config.buzzerPin})`
        )}
      </div>

      <CommandBlock
        theme="control"
        blockId="melody_when_started"
        activeBlockId={activeMelodyBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
        isHat
      >
        <span>{t('au démarrage', 'when started')}</span>
      </CommandBlock>

      <CommandBlock
        theme="sound"
        blockId="buzzer_attach"
        activeBlockId={activeMelodyBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('attacher le buzzer sur la broche', 'attach buzzer to pin')}</span>
        <Socket variant="number">{config.buzzerPin}</Socket>
      </CommandBlock>

      <CommandBlock
        theme="neopixel"
        blockId="oled_init"
        activeBlockId={activeMelodyBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('initialiser OLED I2C adr', 'init OLED I2C addr')}</span>
        <Socket variant="number">{oledAddrDec}</Socket>
        <span>{t('largeur', 'width')}</span>
        <Socket variant="number">128</Socket>
        <span>{t('hauteur', 'height')}</span>
        <Socket variant="number">64</Socket>
      </CommandBlock>

      {/* Forever Loop */}
      <div className="relative flex flex-col items-start pt-[1px]">
        <button
          type="button"
          onClick={() => onSelectBlock('melody_forever')}
          style={{
            backgroundColor: THEME_STYLES.control.bg,
            borderColor: THEME_STYLES.control.border,
          }}
          className={`mb-block relative z-10 inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            activeMelodyBlockId === 'melody_forever'
              ? 'ring-[3px] ring-amber-300'
              : selectedBlockId === 'melody_forever'
              ? 'ring-2 ring-slate-900 ring-offset-1'
              : 'hover:brightness-[1.04]'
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
              blockId="pot_read"
              activeBlockId={activeMelodyBlockId}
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

            {/* IF / ELSE IF / ELSE for 3 songs */}
            <div className="flex flex-col items-start pt-[1px]">
              <button
                type="button"
                onClick={() => onSelectBlock('select_song_1')}
                style={{
                  backgroundColor: THEME_STYLES.control.bg,
                  borderColor: THEME_STYLES.control.border,
                }}
                className={`mb-block relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
                  activeMelodyBlockId === 'select_song_1'
                    ? 'ring-[3px] ring-amber-300'
                    : selectedBlockId === 'select_song_1'
                    ? 'ring-2 ring-slate-900 ring-offset-1'
                    : ''
                }`}
              >
                <span>{t('si', 'if')}</span>
                <Reporter theme="operator" shape="hex">
                  <Reporter theme="variable">pot</Reporter>
                  <span>&lt;</span>
                  <Socket variant="number">341</Socket>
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
                <div className="pl-1 py-1 flex flex-col items-start space-y-[3px]">
                  <CommandBlock
                    theme="variable"
                    blockId="select_song_1"
                    activeBlockId={activeMelodyBlockId}
                    selectedBlockId={selectedBlockId}
                    onSelect={onSelectBlock}
                    isLast
                  >
                    <span>{t('mettre', 'set')}</span>
                    <Socket variant="dropdown">melodie</Socket>
                    <span>{t('à', 'to')}</span>
                    <Reporter theme="data">
                      <Socket variant="string">ViveLeVent:d=4,o=5,b=150:…</Socket>
                    </Reporter>
                  </CommandBlock>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectBlock('select_song_2')}
                style={{
                  backgroundColor: THEME_STYLES.control.bg,
                  borderColor: THEME_STYLES.control.border,
                }}
                className={`mb-block relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold text-white border rounded-r-md ${
                  activeMelodyBlockId === 'select_song_2'
                    ? 'ring-[3px] ring-amber-300'
                    : selectedBlockId === 'select_song_2'
                    ? 'ring-2 ring-slate-900 ring-offset-1'
                    : ''
                }`}
              >
                <span>{t('sinon si', 'else if')}</span>
                <Reporter theme="operator" shape="hex">
                  <Reporter theme="variable">pot</Reporter>
                  <span>&lt;</span>
                  <Socket variant="number">682</Socket>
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
                <div className="pl-1 py-1 flex flex-col items-start space-y-[3px]">
                  <CommandBlock
                    theme="variable"
                    blockId="select_song_2"
                    activeBlockId={activeMelodyBlockId}
                    selectedBlockId={selectedBlockId}
                    onSelect={onSelectBlock}
                    isLast
                  >
                    <span>{t('mettre', 'set')}</span>
                    <Socket variant="dropdown">melodie</Socket>
                    <span>{t('à', 'to')}</span>
                    <Reporter theme="data">
                      <Socket variant="string">DouceNuit:d=4,o=5,b=110:…</Socket>
                    </Reporter>
                  </CommandBlock>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectBlock('select_song_3')}
                style={{
                  backgroundColor: THEME_STYLES.control.bg,
                  borderColor: THEME_STYLES.control.border,
                }}
                className={`mb-block relative z-10 inline-flex items-center px-3.5 py-1.5 text-[13px] font-semibold text-white border rounded-r-md ${
                  activeMelodyBlockId === 'select_song_3'
                    ? 'ring-[3px] ring-amber-300'
                    : selectedBlockId === 'select_song_3'
                    ? 'ring-2 ring-slate-900 ring-offset-1'
                    : ''
                }`}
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
                <div className="pl-1 py-1 flex flex-col items-start space-y-[3px]">
                  <CommandBlock
                    theme="variable"
                    blockId="select_song_3"
                    activeBlockId={activeMelodyBlockId}
                    selectedBlockId={selectedBlockId}
                    onSelect={onSelectBlock}
                    isLast
                  >
                    <span>{t('mettre', 'set')}</span>
                    <Socket variant="dropdown">melodie</Socket>
                    <span>{t('à', 'to')}</span>
                    <Reporter theme="data">
                      <Socket variant="string">MerryXmas:d=4,o=5,b=140:…</Socket>
                    </Reporter>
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

            {/* Read button state into btn (0 or 1) */}
            <CommandBlock
              theme="variable"
              blockId="btn_read"
              activeBlockId={activeMelodyBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('mettre', 'set')}</span>
              <Socket variant="dropdown">btn</Socket>
              <span>{t('à', 'to')}</span>
              <Reporter theme="operator">
                <span>{t('si', 'if')}</span>
                <Reporter theme="pins" shape="hex">
                  <span>{t(`broche ${config.buttonPin}`, `pin ${config.buttonPin}`)}</span>
                </Reporter>
                <span>{t('→ 1 sinon 0', '→ 1 else 0')}</span>
              </Reporter>
            </CommandBlock>

            {/* OLED display update: line 1 = b: 0/1, line 2 = p: 1/2/3 */}
            <CommandBlock
              theme="neopixel"
              blockId="oled_update"
              activeBlockId={activeMelodyBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('effacer écran OLED', 'clear OLED display')}</span>
            </CommandBlock>

            <CommandBlock
              theme="neopixel"
              blockId="oled_update"
              activeBlockId={activeMelodyBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('OLED écrire', 'OLED write')}</span>
              <Reporter theme="data">
                <span>{t('joindre', 'join')}</span>
                <Socket variant="string">b: </Socket>
                <Reporter theme="variable">btn</Reporter>
              </Reporter>
              <span>x</span>
              <Socket variant="number">0</Socket>
              <span>y</span>
              <Socket variant="number">8</Socket>
            </CommandBlock>

            <CommandBlock
              theme="neopixel"
              blockId="oled_update"
              activeBlockId={activeMelodyBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('OLED écrire', 'OLED write')}</span>
              <Reporter theme="data">
                <span>{t('joindre', 'join')}</span>
                <Socket variant="string">p: </Socket>
                <Reporter theme="variable">choix</Reporter>
              </Reporter>
              <span>x</span>
              <Socket variant="number">0</Socket>
              <span>y</span>
              <Socket variant="number">32</Socket>
            </CommandBlock>

            <CommandBlock
              theme="neopixel"
              blockId="oled_update"
              activeBlockId={activeMelodyBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('afficher tampon OLED', 'show OLED buffer')}</span>
            </CommandBlock>

            {/* IF btn == 1 play RTTTL */}
            <div className="flex flex-col items-start pt-[2px]">
              <button
                type="button"
                onClick={() => onSelectBlock('button_check')}
                style={{
                  backgroundColor: THEME_STYLES.control.bg,
                  borderColor: THEME_STYLES.control.border,
                }}
                className={`mb-block relative z-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
                  activeMelodyBlockId === 'button_check'
                    ? 'ring-[3px] ring-amber-300'
                    : selectedBlockId === 'button_check'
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
                    theme="sound"
                    blockId="play_rtttl"
                    activeBlockId={activeMelodyBlockId}
                    selectedBlockId={selectedBlockId}
                    onSelect={onSelectBlock}
                  >
                    <span>{t('jouer mélodie RTTTL', 'play RTTTL ringtone')}</span>
                    <Reporter theme="variable">melodie</Reporter>
                  </CommandBlock>

                  <CommandBlock
                    theme="control"
                    blockId="button_release_wait"
                    activeBlockId={activeMelodyBlockId}
                    selectedBlockId={selectedBlockId}
                    onSelect={onSelectBlock}
                    isLast
                  >
                    <span>{t('répéter jusqu’à', 'repeat until')}</span>
                    <Reporter theme="operator" shape="hex">
                      <span>{t('non', 'not')}</span>
                      <Reporter theme="pins" shape="hex">
                        <span>{t(`broche ${config.buttonPin}`, `pin ${config.buttonPin}`)}</span>
                      </Reporter>
                    </Reporter>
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

            <CommandBlock
              theme="control"
              blockId="melody_poll_wait"
              activeBlockId={activeMelodyBlockId}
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
              `2 tâches parallèles : RGB ${config.ledCount} LED (Pin ${config.ledPin}), OLED I2C (b: 0/1 · p: 1/2/3) & 3 chants RTTTL`,
              `2 parallel tasks: ${config.ledCount}-LED RGB (Pin ${config.ledPin}), I2C OLED (b: 0/1 · p: 1/2/3) & 3 RTTTL carols`
            )}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={t('Vue des blocs noel', 'noel blocks view')}
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
        >
          {(
            [
              { id: 'both', label: t('2 Tâches', '2 Tasks') },
              { id: 'task1', label: t('Tâche 1 · RGB', 'Task 1 · RGB') },
              { id: 'task2', label: t('Tâche 2 · RTTTL', 'Task 2 · RTTTL') },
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
          {t('NeoPixel & OLED (Sorties)', 'NeoPixel & OLED (Output)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#8A55D7]" aria-hidden="true" />
          {t('Son / RTTTL', 'Sound / RTTTL')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#D4448C]" aria-hidden="true" />
          {t('Chaînes RTTTL (Données)', 'RTTTL Strings (Data)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#E67E22]" aria-hidden="true" />
          {t('Variables', 'Variables')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#59C059]" aria-hidden="true" />
          {t('Opérateurs', 'Operators')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#1B9AAA]" aria-hidden="true" />
          {t('Broches (34 / 13)', 'Pins (34 / 13)')}
        </span>
      </div>

      {/* MicroBlocks Workspace */}
      <div className="mb-workspace-grid p-6 overflow-x-auto flex-1">
        {canvasTab === 'both' ? (
          <div className="space-y-8 min-w-[500px]">
            {renderTask1()}
            <div className="border-t border-slate-300/70 pt-7">{renderTask2()}</div>
          </div>
        ) : canvasTab === 'task1' ? (
          <div className="min-w-[440px]">{renderTask1()}</div>
        ) : canvasTab === 'task2' ? (
          <div className="min-w-[500px]">{renderTask2()}</div>
        ) : (
          <div className="space-y-7 min-w-[460px]">
            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock theme="custom" isHat>
                <span>{t('définir', 'to')}</span>
                <Reporter theme="neopixel">
                  <span>{t('décaler les NeoPixels de', 'rotate NeoPixels by')}</span>
                  <Socket variant="number">n</Socket>
                </Reporter>
              </CommandBlock>
              <CommandBlock theme="variable">
                <span>
                  {t(
                    'copier chaque LED i vers ((i − 1 + n) mod taille) + 1',
                    'copy each LED i to ((i − 1 + n) mod size) + 1'
                  )}
                </span>
              </CommandBlock>
              <CommandBlock theme="neopixel" isLast>
                <span>
                  {t(
                    `envoyer tampon NeoPixel sur broche ${config.ledPin}`,
                    `send NeoPixel buffer to pin ${config.ledPin}`
                  )}
                </span>
              </CommandBlock>
            </div>

            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock theme="custom" isHat>
                <span>{t('définir', 'to')}</span>
                <Reporter theme="sound">
                  <span>{t('jouer mélodie RTTTL', 'play RTTTL ringtone')}</span>
                  <Socket variant="string">rtttl</Socket>
                </Reporter>
              </CommandBlock>
              <CommandBlock theme="data">
                <span>{t('découper', 'split')}</span>
                <Reporter theme="variable">rtttl</Reporter>
                <span>{t('selon', 'by')}</span>
                <Socket variant="string">:</Socket>
                <span className="text-white/80 text-[11px]">
                  {t('(nom · d/o/b · notes)', '(name · d/o/b · notes)')}
                </span>
              </CommandBlock>
              <CommandBlock theme="sound" isLast>
                <span>
                  {t(
                    `pour chaque note → jouer fréquence Hz sur broche ${config.buzzerPin}`,
                    `for each note → play Hz frequency on pin ${config.buzzerPin}`
                  )}
                </span>
              </CommandBlock>
            </div>

            <div className="bg-white/90 border border-slate-200 rounded-lg p-4 space-y-2 max-w-xl">
              <div className="text-xs font-bold text-slate-900">
                {t(
                  'Chaînes RTTTL embarquées (3 chants de Noël)',
                  'Embedded RTTTL strings (3 Christmas carols)'
                )}
              </div>
              {NOEL_SONGS.map((song) => {
                const title = isEn
                  ? song.id === 1
                    ? 'Jingle Bells'
                    : song.id === 2
                    ? 'Silent Night'
                    : 'We Wish You a Merry Christmas'
                  : song.title;
                return (
                  <div key={song.id} className="text-[11px] font-mono text-slate-700 break-all">
                    <span className="font-semibold text-slate-900">
                      {song.id}. {title} ({song.potMin}–{song.potMax}):
                    </span>{' '}
                    {song.rtttl}
                  </div>
                );
              })}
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
