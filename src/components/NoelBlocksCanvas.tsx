import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { NoelBlockId, NoelBlockLineMapping, NoelConfig } from '../types/noel';
import { NOEL_SONGS } from '../lib/rtttl';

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
  const [canvasTab, setCanvasTab] = useState<'both' | 'task1' | 'task2' | 'libraries'>('both');
  const selectedMapping = blockMappings[selectedBlockId];
  const oledAddrDec = config.oledAddress === '0x3D' ? 61 : 60;

  const renderTask1 = () => (
    <div className="inline-flex flex-col items-start space-y-[3px]">
      <div className="text-[11px] font-mono font-semibold text-slate-500 mb-1.5">
        Tâche 1 · Anneau RGB {config.ledCount} LED (Pin {config.ledPin})
      </div>

      <CommandBlock
        theme="control"
        blockId="led_when_started"
        activeBlockId={activeLedBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
        isHat
      >
        <span>au démarrage</span>
      </CommandBlock>

      <CommandBlock
        theme="neopixel"
        blockId="led_attach"
        activeBlockId={activeLedBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>attacher</span>
        <Socket variant="number">{config.ledCount}</Socket>
        <span>NeoPixels sur broche</span>
        <Socket variant="number">{config.ledPin}</Socket>
      </CommandBlock>

      <CommandBlock
        theme="neopixel"
        blockId="led_clear"
        activeBlockId={activeLedBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>effacer NeoPixels</span>
      </CommandBlock>

      {config.ledMode === 'single' && (
        <CommandBlock
          theme="neopixel"
          blockId="led_set_random"
          activeBlockId={activeLedBlockId}
          selectedBlockId={selectedBlockId}
          onSelect={onSelectBlock}
        >
          <span>mettre NeoPixel</span>
          <Socket variant="number">1</Socket>
          <span>couleur</span>
          <Reporter theme="neopixel">couleur aléatoire</Reporter>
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
          <span>répéter indéfiniment</span>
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
              <>
                <CommandBlock
                  theme="control"
                  blockId="led_wait"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                >
                  <span>attendre</span>
                  <Socket variant="number">{config.shiftIntervalMs}</Socket>
                  <span>millisecondes</span>
                </CommandBlock>

                <CommandBlock
                  theme="neopixel"
                  blockId="led_rotate"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                  isLast
                >
                  <span>décaler les NeoPixels de</span>
                  <Socket variant="number">1</Socket>
                </CommandBlock>
              </>
            ) : (
              <>
                <CommandBlock
                  theme="neopixel"
                  blockId="led_rotate"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                >
                  <span>décaler les NeoPixels de</span>
                  <Socket variant="number">1</Socket>
                </CommandBlock>

                <CommandBlock
                  theme="neopixel"
                  blockId="led_set_random"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                >
                  <span>mettre NeoPixel</span>
                  <Socket variant="number">1</Socket>
                  <span>couleur</span>
                  <Reporter theme="neopixel">couleur aléatoire</Reporter>
                </CommandBlock>

                <CommandBlock
                  theme="control"
                  blockId="led_wait"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                  isLast
                >
                  <span>attendre</span>
                  <Socket variant="number">{config.shiftIntervalMs}</Socket>
                  <span>millisecondes</span>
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
        Tâche 2 · Potentiomètre (Pin {config.potPin}), OLED I2C ({config.oledAddress}), Bouton (Pin{' '}
        {config.buttonPin}) &amp; Buzzer RTTTL (Pin {config.buzzerPin})
      </div>

      <CommandBlock
        theme="control"
        blockId="melody_when_started"
        activeBlockId={activeMelodyBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
        isHat
      >
        <span>au démarrage</span>
      </CommandBlock>

      <CommandBlock
        theme="sound"
        blockId="buzzer_attach"
        activeBlockId={activeMelodyBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>attacher le buzzer sur la broche</span>
        <Socket variant="number">{config.buzzerPin}</Socket>
      </CommandBlock>

      <CommandBlock
        theme="neopixel"
        blockId="oled_init"
        activeBlockId={activeMelodyBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>initialiser OLED I2C adr</span>
        <Socket variant="number">{oledAddrDec}</Socket>
        <span>largeur</span>
        <Socket variant="number">128</Socket>
        <span>hauteur</span>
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
          <span>répéter indéfiniment</span>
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
              <span>mettre</span>
              <Socket variant="dropdown">pot</Socket>
              <span>à</span>
              <Reporter theme="pins">
                <span>lire analogique broche</span>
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
                <span>si</span>
                <Reporter theme="operator" shape="hex">
                  <Reporter theme="variable">pot</Reporter>
                  <span>&lt;</span>
                  <Socket variant="number">341</Socket>
                </Reporter>
                <span>alors</span>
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
                    <span>mettre</span>
                    <Socket variant="dropdown">melodie</Socket>
                    <span>à</span>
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
                <span>sinon si</span>
                <Reporter theme="operator" shape="hex">
                  <Reporter theme="variable">pot</Reporter>
                  <span>&lt;</span>
                  <Socket variant="number">682</Socket>
                </Reporter>
                <span>alors</span>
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
                    <span>mettre</span>
                    <Socket variant="dropdown">melodie</Socket>
                    <span>à</span>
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
                <span>sinon</span>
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
                    <span>mettre</span>
                    <Socket variant="dropdown">melodie</Socket>
                    <span>à</span>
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
              <span>mettre</span>
              <Socket variant="dropdown">btn</Socket>
              <span>à</span>
              <Reporter theme="operator">
                <span>si</span>
                <Reporter theme="pins" shape="hex">
                  <span>broche {config.buttonPin}</span>
                </Reporter>
                <span>→ 1 sinon 0</span>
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
              <span>effacer écran OLED</span>
            </CommandBlock>

            <CommandBlock
              theme="neopixel"
              blockId="oled_update"
              activeBlockId={activeMelodyBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>OLED écrire</span>
              <Reporter theme="data">
                <span>joindre</span>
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
              <span>OLED écrire</span>
              <Reporter theme="data">
                <span>joindre</span>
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
              <span>afficher tampon OLED</span>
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
                <span>si</span>
                <Reporter theme="operator" shape="hex">
                  <Reporter theme="variable">btn</Reporter>
                  <span>=</span>
                  <Socket variant="number">1</Socket>
                </Reporter>
                <span>alors</span>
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
                    <span>jouer mélodie RTTTL</span>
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
                    <span>répéter jusqu’à</span>
                    <Reporter theme="operator" shape="hex">
                      <span>non</span>
                      <Reporter theme="pins" shape="hex">
                        <span>broche {config.buttonPin}</span>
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
              <span>attendre</span>
              <Socket variant="number">50</Socket>
              <span>millisecondes</span>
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
            Blocs visuels MicroBlocks
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            2 tâches parallèles : RGB {config.ledCount} LED (Pin {config.ledPin}), OLED I2C (b: 0/1
            · p: 1/2/3) &amp; 3 chants RTTTL
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Vue des blocs noel"
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
        >
          {(
            [
              { id: 'both', label: '2 Tâches' },
              { id: 'task1', label: 'Tâche 1 · RGB' },
              { id: 'task2', label: 'Tâche 2 · RTTTL' },
              { id: 'libraries', label: 'Bibliothèques' },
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
          Contrôle
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#4A6CD4]" aria-hidden="true" />
          NeoPixel &amp; OLED (Sorties)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#8A55D7]" aria-hidden="true" />
          Son / RTTTL
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#D4448C]" aria-hidden="true" />
          Chaînes RTTTL (Données)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#E67E22]" aria-hidden="true" />
          Variables
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#59C059]" aria-hidden="true" />
          Opérateurs
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#1B9AAA]" aria-hidden="true" />
          Broches (34 / 13)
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
                <span>définir</span>
                <Reporter theme="neopixel">
                  <span>décaler les NeoPixels de</span>
                  <Socket variant="number">n</Socket>
                </Reporter>
              </CommandBlock>
              <CommandBlock theme="variable">
                <span>copier chaque LED i vers ((i − 1 + n) mod taille) + 1</span>
              </CommandBlock>
              <CommandBlock theme="neopixel" isLast>
                <span>envoyer tampon NeoPixel sur broche {config.ledPin}</span>
              </CommandBlock>
            </div>

            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock theme="custom" isHat>
                <span>définir</span>
                <Reporter theme="sound">
                  <span>jouer mélodie RTTTL</span>
                  <Socket variant="string">rtttl</Socket>
                </Reporter>
              </CommandBlock>
              <CommandBlock theme="data">
                <span>découper</span>
                <Reporter theme="variable">rtttl</Reporter>
                <span>selon</span>
                <Socket variant="string">:</Socket>
                <span className="text-white/80 text-[11px]">(nom · d/o/b · notes)</span>
              </CommandBlock>
              <CommandBlock theme="sound" isLast>
                <span>pour chaque note → jouer fréquence Hz sur broche {config.buzzerPin}</span>
              </CommandBlock>
            </div>

            <div className="bg-white/90 border border-slate-200 rounded-lg p-4 space-y-2 max-w-xl">
              <div className="text-xs font-bold text-slate-900">
                Chaînes RTTTL embarquées (3 chants de Noël)
              </div>
              {NOEL_SONGS.map((song) => (
                <div key={song.id} className="text-[11px] font-mono text-slate-700 break-all">
                  <span className="font-semibold text-slate-900">
                    {song.id}. {song.title} ({song.potMin}–{song.potMax}) :
                  </span>{' '}
                  {song.rtttl}
                </div>
              ))}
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
              ? `Ligne ${selectedMapping.startLine}`
              : `Lignes ${selectedMapping.startLine}–${selectedMapping.endLine}`}
          </span>
        </div>
        <p className="text-xs text-slate-600 mt-1">{selectedMapping.summary}</p>
      </div>
    </section>
  );
};
