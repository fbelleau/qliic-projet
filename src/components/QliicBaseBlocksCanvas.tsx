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
  | 'input';

const THEME_STYLES: Record<BlockTheme, { bg: string; border: string; notch: string }> = {
  control: { bg: '#E6A822', border: '#B67F0E', notch: '#E6A822' },
  oled: { bg: '#4A6CD4', border: '#3552B0', notch: '#4A6CD4' },
  data: { bg: '#D4448C', border: '#A62C6A', notch: '#D4448C' },
  variable: { bg: '#E67E22', border: '#BD6010', notch: '#E67E22' },
  operator: { bg: '#59C059', border: '#3D9A3D', notch: '#59C059' },
  pins: { bg: '#1B9AAA', border: '#137582', notch: '#1B9AAA' },
  input: { bg: '#8E44AD', border: '#6C3483', notch: '#8E44AD' },
};

function Socket({
  children,
  variant = 'number',
}: {
  children: React.ReactNode;
  variant?: 'number' | 'string' | 'dropdown' | 'bool';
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
  if (variant === 'bool') {
    const isTrue = children === true || children === 'true' || children === 'vrai';
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full border ${
          isTrue
            ? 'bg-emerald-500 border-emerald-700 text-white'
            : 'bg-rose-500 border-rose-700 text-white'
        }`}
      >
        <span>{isTrue ? '✓' : '✕'}</span>
        <span>{String(children)}</span>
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

function CommentBlock({
  blockId,
  activeBlockId,
  selectedBlockId,
  onSelect,
  text,
}: {
  blockId: QliicBlockId;
  activeBlockId?: QliicBlockId | null;
  selectedBlockId?: QliicBlockId;
  onSelect?: (id: QliicBlockId) => void;
  text: string;
}) {
  const isActive = activeBlockId === blockId;
  const isSelected = selectedBlockId === blockId;
  return (
    <div className="relative flex flex-col items-start">
      <button
        type="button"
        onClick={() => onSelect?.(blockId)}
        className={`mb-block relative z-10 inline-flex items-start gap-2 px-3.5 py-2 text-left text-[12px] leading-snug bg-[#FEF08A] border border-[#CA8A04] text-[#422006] rounded-md transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
          isActive
            ? 'ring-[3px] ring-amber-400 translate-x-0.5'
            : isSelected
            ? 'ring-2 ring-slate-900 ring-offset-1 translate-x-0.5'
            : 'hover:brightness-[0.98]'
        }`}
      >
        <span
          aria-hidden="true"
          className="absolute -top-[1px] left-5 w-6 h-[4px] bg-black/15 rounded-b-sm"
        />
        <span className="font-mono font-bold text-[#A16207] shrink-0 pt-0.5">//</span>
        <span className="whitespace-pre-line font-medium">{text}</span>
        <span
          aria-hidden="true"
          className="absolute -bottom-[5px] left-5 w-6 h-[5px] rounded-b-sm bg-[#FEF08A] border-x border-b border-[#CA8A04] z-20"
        />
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
  const oledAddrHex = config.oledAddress === '0x3D' ? '3D' : '3C';
  const bootMs = config.startupWaitSeconds * 1000;
  const selectedMapping = blockMappings[selectedBlockId];

  const commentText =
    'Projet QliiC : qliic-base V1\n\nAllumer un LED quand le bouton est pressé et contrôler\nsa vitesse de clignotement avec le potentiomètre.\nAfficher les valeurs des cateurs sur l’écran OLED.';

  const renderTask1 = () => (
    <div className="inline-flex flex-col items-start space-y-[3px]">
      <div className="text-[11px] font-mono font-semibold text-slate-500 mb-1.5">
        {t(
          `Tâche 1 · OLED Graphics : QliiC + BLE id (${config.startupWaitSeconds} s), puis B${config.buttonPin} & P${config.potPin}`,
          `Task 1 · OLED Graphics: QliiC + BLE id (${config.startupWaitSeconds} s), then B${config.buttonPin} & P${config.potPin}`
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

      <CommentBlock
        blockId="program_comment"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
        text={commentText}
      />

      <CommandBlock
        theme="variable"
        blockId="boot_pret_false"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('mettre', 'set')}</span>
        <Socket variant="dropdown">pret</Socket>
        <span>{t('à', 'to')}</span>
        <Socket variant="bool">{t('faux', 'false')}</Socket>
      </CommandBlock>

      <CommandBlock
        theme="oled"
        blockId="oled_init"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('initialiser i2c', 'initialize i2c')}</span>
        <Socket variant="dropdown">OLED_0.96in</Socket>
        <span>{t('adresse(hex)', 'address(hex)')}</span>
        <Socket variant="string">{oledAddrHex}</Socket>
        <span>reset pin#</span>
        <Socket variant="string">-</Socket>
        <span>{t('retourner', 'flip')}</span>
        <Socket variant="bool">{t('faux', 'false')}</Socket>
      </CommandBlock>

      <CommandBlock
        theme="oled"
        blockId="boot_write_qliic"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('écrire', 'write')}</span>
        <Socket variant="string">QliiC</Socket>
        <span>{t('à x', 'at x')}</span>
        <Socket variant="number">0</Socket>
        <span>y</span>
        <Socket variant="number">8</Socket>
        <span>{t('inversé', 'inverse')}</span>
        <Socket variant="bool">{t('faux', 'false')}</Socket>
      </CommandBlock>

      <CommandBlock
        theme="oled"
        blockId="boot_write_ble"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('écrire', 'write')}</span>
        <Reporter theme="data">
          <span>{t('joindre', 'join')}</span>
          <Socket variant="string">BLE: </Socket>
          <Reporter theme="input">BLE id</Reporter>
        </Reporter>
        <span>{t('à x', 'at x')}</span>
        <Socket variant="number">0</Socket>
        <span>y</span>
        <Socket variant="number">32</Socket>
        <span>{t('inversé', 'inverse')}</span>
        <Socket variant="bool">{t('faux', 'false')}</Socket>
      </CommandBlock>

      <CommandBlock
        theme="control"
        blockId="boot_wait_3s"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('attendre', 'wait')}</span>
        <Socket variant="number">{bootMs}</Socket>
        <span>{t('millisecondes', 'millisecs')}</span>
      </CommandBlock>

      <CommandBlock
        theme="oled"
        blockId="boot_oled_clear"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('effacer', 'clear')}</span>
      </CommandBlock>

      <CommandBlock
        theme="variable"
        blockId="boot_pret_true"
        activeBlockId={activeBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('mettre', 'set')}</span>
        <Socket variant="dropdown">pret</Socket>
        <span>{t('à', 'to')}</span>
        <Socket variant="bool">{t('vrai', 'true')}</Socket>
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
            {/* if (not (digitalReadOp 13 'up')) { btn = 1 } else { btn = 0 } */}
            <div className="relative flex flex-col items-start">
              <button
                type="button"
                onClick={() => onSelectBlock('btn_read_pullup')}
                style={{
                  backgroundColor: THEME_STYLES.control.bg,
                  borderColor: THEME_STYLES.control.border,
                }}
                className={`mb-block relative z-10 inline-flex flex-wrap items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
                  activeBlockId === 'btn_read_pullup'
                    ? 'ring-[3px] ring-amber-300'
                    : selectedBlockId === 'btn_read_pullup'
                    ? 'ring-2 ring-slate-900 ring-offset-1'
                    : ''
                }`}
              >
                <span>{t('si', 'if')}</span>
                <Reporter theme="operator" shape="hex">
                  <span>{t('non', 'not')}</span>
                  <Reporter theme="pins" shape="hex">
                    <span>{t('lire broche numérique', 'read digital pin')}</span>
                    <Socket variant="number">{config.buttonPin}</Socket>
                    <Socket variant="dropdown">up</Socket>
                  </Reporter>
                </Reporter>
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
                <div className="pl-1 py-1.5 flex flex-col items-start">
                  <CommandBlock
                    theme="variable"
                    blockId="btn_read_pullup"
                    activeBlockId={activeBlockId}
                    selectedBlockId={selectedBlockId}
                    onSelect={onSelectBlock}
                    isLast
                  >
                    <span>{t('mettre', 'set')}</span>
                    <Socket variant="dropdown">btn</Socket>
                    <span>{t('à', 'to')}</span>
                    <Socket variant="number">1</Socket>
                  </CommandBlock>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectBlock('btn_read_pullup')}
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
                <div className="pl-1 py-1.5 flex flex-col items-start">
                  <CommandBlock
                    theme="variable"
                    blockId="btn_read_pullup"
                    activeBlockId={activeBlockId}
                    selectedBlockId={selectedBlockId}
                    onSelect={onSelectBlock}
                    isLast
                  >
                    <span>{t('mettre', 'set')}</span>
                    <Socket variant="dropdown">btn</Socket>
                    <span>{t('à', 'to')}</span>
                    <Socket variant="number">0</Socket>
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
                <span>{t('lire broche analogique', 'read analog pin')}</span>
                <Socket variant="number">{config.potPin}</Socket>
              </Reporter>
            </CommandBlock>

            <CommandBlock
              theme="oled"
              blockId="oled_line1"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('écrire', 'write')}</span>
              <Reporter theme="data">
                <span>{t('joindre', 'join')}</span>
                <Socket variant="string">B{config.buttonPin}: </Socket>
                <Reporter theme="variable">btn</Reporter>
              </Reporter>
              <span>{t('à x', 'at x')}</span>
              <Socket variant="number">0</Socket>
              <span>y</span>
              <Socket variant="number">8</Socket>
              <span>{t('inversé', 'inverse')}</span>
              <Socket variant="bool">{t('faux', 'false')}</Socket>
            </CommandBlock>

            <CommandBlock
              theme="oled"
              blockId="oled_line2"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>{t('écrire', 'write')}</span>
              <Reporter theme="data">
                <span>{t('joindre', 'join')}</span>
                <Socket variant="string">P{config.potPin}: </Socket>
                <Reporter theme="variable">pot</Reporter>
              </Reporter>
              <span>{t('à x', 'at x')}</span>
              <Socket variant="number">0</Socket>
              <span>y</span>
              <Socket variant="number">32</Socket>
              <span>{t('inversé', 'inverse')}</span>
              <Socket variant="bool">{t('faux', 'false')}</Socket>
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
        theme="pins"
        blockId="led_init_off"
        activeBlockId={activeLedBlockId}
        selectedBlockId={selectedBlockId}
        onSelect={onSelectBlock}
      >
        <span>{t('mettre broche numérique', 'set digital pin')}</span>
        <Socket variant="number">{config.ledPin}</Socket>
        <span>{t('à', 'to')}</span>
        <Socket variant="bool">{t('faux', 'false')}</Socket>
      </CommandBlock>

      {/* repeatUntil pret { waitMillis 100 } */}
      <div className="relative flex flex-col items-start pt-[1px]">
        <button
          type="button"
          onClick={() => onSelectBlock('led_wait_ready')}
          style={{
            backgroundColor: THEME_STYLES.control.bg,
            borderColor: THEME_STYLES.control.border,
          }}
          className={`mb-block relative z-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
            activeLedBlockId === 'led_wait_ready'
              ? 'ring-[3px] ring-amber-300'
              : selectedBlockId === 'led_wait_ready'
              ? 'ring-2 ring-slate-900 ring-offset-1'
              : ''
          }`}
        >
          <span>{t('répéter jusqu’à', 'repeat until')}</span>
          <Reporter theme="variable" shape="hex">
            pret
          </Reporter>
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
            <CommandBlock
              theme="control"
              blockId="led_wait_ready"
              activeBlockId={activeLedBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
              isLast
            >
              <span>{t('attendre', 'wait')}</span>
              <Socket variant="number">100</Socket>
              <span>{t('millisecondes', 'millisecs')}</span>
            </CommandBlock>
          </div>
        </div>

        <div
          style={{
            backgroundColor: THEME_STYLES.control.bg,
            borderColor: THEME_STYLES.control.border,
          }}
          className="mb-block h-5 w-44 border rounded-b-md rounded-tr-md flex items-center justify-end pr-2 text-white/90"
          aria-hidden="true"
        >
          <RotateCw className="w-3 h-3" />
        </div>
      </div>

      {/* forever */}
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
            {/* if (btn == 1) */}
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
                  <Socket variant="bool">{t('vrai', 'true')}</Socket>
                </CommandBlock>

                {/* Nested if (pot > 0) ... else ... */}
                <div className="relative flex flex-col items-start pt-[1px]">
                  <button
                    type="button"
                    onClick={() => onSelectBlock('led_if_pot')}
                    style={{
                      backgroundColor: THEME_STYLES.control.bg,
                      borderColor: THEME_STYLES.control.border,
                    }}
                    className={`mb-block relative z-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
                      activeLedBlockId === 'led_if_pot'
                        ? 'ring-[3px] ring-amber-300'
                        : selectedBlockId === 'led_if_pot'
                        ? 'ring-2 ring-slate-900 ring-offset-1'
                        : ''
                    }`}
                  >
                    <span>{t('si', 'if')}</span>
                    <Reporter theme="operator" shape="hex">
                      <Reporter theme="variable">pot</Reporter>
                      <span>&gt;</span>
                      <Socket variant="number">0</Socket>
                    </Reporter>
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
                        theme="control"
                        blockId="led_blink_wait_on"
                        activeBlockId={activeLedBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>{t('attendre', 'wait')}</span>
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
                        <Socket variant="bool">{t('faux', 'false')}</Socket>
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
                    onClick={() => onSelectBlock('led_if_pot')}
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
                    <div className="pl-1 py-1.5 flex flex-col items-start">
                      <CommandBlock
                        theme="control"
                        blockId="led_else_wait_pot"
                        activeBlockId={activeLedBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                        isLast
                      >
                        <span>{t('attendre', 'wait')}</span>
                        <Socket variant="number">20</Socket>
                        <span>{t('millisecondes', 'millisecs')}</span>
                      </CommandBlock>
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: THEME_STYLES.control.bg,
                      borderColor: THEME_STYLES.control.border,
                    }}
                    className="mb-block h-4 w-36 border rounded-b-md rounded-tr-md"
                    aria-hidden="true"
                  />
                </div>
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
                  blockId="led_else_off"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                >
                  <span>{t('mettre broche numérique', 'set digital pin')}</span>
                  <Socket variant="number">{config.ledPin}</Socket>
                  <span>{t('à', 'to')}</span>
                  <Socket variant="bool">{t('faux', 'false')}</Socket>
                </CommandBlock>

                <CommandBlock
                  theme="control"
                  blockId="led_else_wait_btn"
                  activeBlockId={activeLedBlockId}
                  selectedBlockId={selectedBlockId}
                  onSelect={onSelectBlock}
                  isLast
                >
                  <span>{t('attendre', 'wait')}</span>
                  <Socket variant="number">20</Socket>
                  <span>{t('millisecondes', 'millisecs')}</span>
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
              `qliic-base V1 · 2 tâches parallèles : OLED Graphics (${config.startupWaitSeconds} s) · B${config.buttonPin} · P${config.potPin} · LED Pin ${config.ledPin}`,
              `qliic-base V1 · 2 parallel tasks: OLED Graphics (${config.startupWaitSeconds} s) · B${config.buttonPin} · P${config.potPin} · LED Pin ${config.ledPin}`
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
          {t('OLED Graphics (Sorties)', 'OLED Graphics (Output)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#8E44AD]" aria-hidden="true" />
          {t('Entrées · Input (BLE id)', 'Input (BLE id)')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#1B9AAA]" aria-hidden="true" />
          {t('Broches (13 up / 34 / 2)', 'Pins (13 up / 34 / 2)')}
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
          <div className="space-y-8 min-w-[540px]">
            {renderTask1()}
            <div className="border-t border-slate-300/70 pt-7">{renderTask2()}</div>
          </div>
        ) : canvasTab === 'task1' ? (
          <div className="min-w-[540px]">{renderTask1()}</div>
        ) : canvasTab === 'task2' ? (
          <div className="min-w-[460px]">{renderTask2()}</div>
        ) : (
          <div className="space-y-6 min-w-[460px]">
            <div className="inline-flex flex-col items-start space-y-[3px]">
              <div className="text-[11px] font-mono font-semibold text-slate-500 mb-1">
                {t(
                  'Librairie officielle MicroBlocks · Graphics and Displays → OLED Graphics (v1.24)',
                  'Official MicroBlocks Library · Graphics and Displays → OLED Graphics (v1.24)'
                )}
              </div>
              <CommandBlock theme="oled">
                <span>{t('initialiser i2c', 'initialize i2c')}</span>
                <Socket variant="dropdown">OLED_0.96in</Socket>
                <span>{t('adresse(hex)', 'address(hex)')}</span>
                <Socket variant="string">{oledAddrHex}</Socket>
                <span>reset pin#</span>
                <Socket variant="string">-</Socket>
                <span>{t('retourner', 'flip')}</span>
                <Socket variant="bool">{t('faux', 'false')}</Socket>
              </CommandBlock>
              <CommandBlock theme="oled">
                <span>{t('écrire', 'write')}</span>
                <Socket variant="string">QliiC</Socket>
                <span>{t('à x', 'at x')}</span>
                <Socket variant="number">0</Socket>
                <span>y</span>
                <Socket variant="number">8</Socket>
                <span>{t('inversé', 'inverse')}</span>
                <Socket variant="bool">{t('faux', 'false')}</Socket>
              </CommandBlock>
              <CommandBlock theme="oled" isLast>
                <span>{t('effacer', 'clear')}</span>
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
