import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { BlockId, BlockLineMapping, ProgramConfig } from '../types/microblocks';

interface MicroBlocksCanvasProps {
  config: ProgramConfig;
  activeBlockId?: BlockId | null;
  activeBleBlockId?: BlockId | null;
  selectedBlockId: BlockId;
  blockMappings: Record<BlockId, BlockLineMapping>;
  onSelectBlock: (blockId: BlockId) => void;
}

type BlockTheme =
  | 'control'
  | 'dht20'
  | 'oled'
  | 'data'
  | 'variable'
  | 'operator'
  | 'pins'
  | 'ble'
  | 'custom';

const THEME_STYLES: Record<BlockTheme, { bg: string; border: string; notch: string }> = {
  control: { bg: '#E6A822', border: '#B67F0E', notch: '#E6A822' },
  dht20: { bg: '#8A55D7', border: '#6B3CB5', notch: '#8A55D7' },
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
  variant?: 'number' | 'string' | 'boolean' | 'dropdown';
}) {
  if (variant === 'boolean') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-mono font-semibold text-white bg-black/25 rounded-sm border border-white/20">
        {children}
      </span>
    );
  }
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
  blockId?: BlockId;
  activeBlockId?: BlockId | null;
  selectedBlockId?: BlockId;
  onSelect?: (id: BlockId) => void;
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

export const MicroBlocksCanvas: React.FC<MicroBlocksCanvasProps> = ({
  config,
  activeBlockId = null,
  activeBleBlockId = null,
  selectedBlockId,
  blockMappings,
  onSelectBlock,
}) => {
  const [canvasTab, setCanvasTab] = useState<'main' | 'logger_ble' | 'libraries'>('main');

  const graphIntervalMs = config.graphIntervalSeconds * 1000;
  const logIntervalMs = config.logIntervalMinutes * 60 * 1000;
  const oledAddrDec = config.oledAddress === '0x3D' ? 61 : 60;
  const oledHeight = config.oledResolution === '128x32' ? 32 : 64;
  const graphTopY = config.oledResolution === '128x32' ? 10 : 16;
  const graphHeight = config.oledResolution === '128x32' ? 20 : 46;
  const unitLabel = config.unit === 'F' ? ' F' : ' C';
  const csvHeader = config.unit === 'F' ? 'timestamp_s,temp_f,hum_pct' : 'timestamp_s,temp_c,hum_pct';
  const pin = Math.max(0, Math.round(config.buttonPin));
  const selectedMapping = blockMappings[selectedBlockId];
  const effectiveActive = activeBleBlockId ?? activeBlockId;

  return (
    <section
      id="blocs-visuels"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full"
    >
      {/* Panel Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            Blocs visuels MicroBlocks
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            3 scripts parallèles : OLED/Pin {pin}, journal {config.logIntervalMinutes} min et Bluetooth « download »
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Vue des blocs MicroBlocks"
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={canvasTab === 'main'}
            onClick={() => setCanvasTab('main')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              canvasTab === 'main'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            OLED & Pin {pin}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={canvasTab === 'logger_ble'}
            onClick={() => setCanvasTab('logger_ble')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              canvasTab === 'logger_ble'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Journal {config.logIntervalMinutes}m & BLE
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={canvasTab === 'libraries'}
            onClick={() => setCanvasTab('libraries')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              canvasTab === 'libraries'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bibliothèques
          </button>
        </div>
      </div>

      {/* Category color legend (authentic MicroBlocks palette) */}
      <div className="px-5 py-2.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#E6A822]" aria-hidden="true" />
          Contrôle
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#8A55D7]" aria-hidden="true" />
          DHT20 (Entrées)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#4A6CD4]" aria-hidden="true" />
          OLED (Sorties)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#D4448C]" aria-hidden="true" />
          Chaînes &amp; Listes (Données)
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
          Broches (Pin {pin})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#2B7A9E]" aria-hidden="true" />
          BLE (Comm)
        </span>
      </div>

      {/* MicroBlocks Workspace */}
      <div className="mb-workspace-grid p-6 overflow-x-auto flex-1">
        {canvasTab === 'main' ? (
          <div className="inline-flex flex-col items-start space-y-[3px] min-w-[520px]">
            <CommandBlock
              theme="control"
              blockId="when_started"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
              isHat
            >
              <span>au démarrage</span>
            </CommandBlock>

            <CommandBlock
              theme="dht20"
              blockId="dht20_init"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>initialiser DHT20</span>
            </CommandBlock>

            <CommandBlock
              theme="oled"
              blockId="oled_init"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>initialiser OLED I2C adr</span>
              <Socket variant="number">{oledAddrDec}</Socket>
              <span>largeur</span>
              <Socket variant="number">128</Socket>
              <span>hauteur</span>
              <Socket variant="number">{oledHeight}</Socket>
            </CommandBlock>

            <CommandBlock
              theme="variable"
              blockId="oled_init"
              activeBlockId={activeBlockId}
              selectedBlockId={selectedBlockId}
              onSelect={onSelectBlock}
            >
              <span>mettre</span>
              <Socket variant="dropdown">historique</Socket>
              <span>à</span>
              <Reporter theme="data">nouvelle liste</Reporter>
            </CommandBlock>

            {/* Outer C-Shape Forever Loop */}
            <div className="relative flex flex-col items-start pt-[1px]">
              <button
                type="button"
                onClick={() => onSelectBlock('forever_loop')}
                style={{
                  backgroundColor: THEME_STYLES.control.bg,
                  borderColor: THEME_STYLES.control.border,
                }}
                className={`mb-block relative z-10 inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                  activeBlockId === 'forever_loop'
                    ? 'ring-[3px] ring-amber-300'
                    : selectedBlockId === 'forever_loop'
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

                {/* Nested IF / ELSE E-block on Pin 123 */}
                <div className="pl-1 py-1.5 flex flex-col items-start">
                  {/* IF header */}
                  <button
                    type="button"
                    onClick={() => onSelectBlock('check_button')}
                    style={{
                      backgroundColor: THEME_STYLES.control.bg,
                      borderColor: THEME_STYLES.control.border,
                    }}
                    className={`mb-block relative z-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                      activeBlockId === 'check_button'
                        ? 'ring-[3px] ring-amber-300'
                        : selectedBlockId === 'check_button'
                        ? 'ring-2 ring-slate-900 ring-offset-1'
                        : 'hover:brightness-[1.04]'
                    }`}
                  >
                    <span>si</span>
                    <Reporter theme="pins" shape="hex">
                      <span>broche numérique</span>
                      <Socket variant="number">{pin}</Socket>
                    </Reporter>
                    <span>alors</span>
                  </button>

                  {/* IF branch body: 1-second graph */}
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
                        theme="variable"
                        blockId="graph_read"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>mettre</span>
                        <Socket variant="dropdown">temp_x10</Socket>
                        <span>à</span>
                        <Reporter theme="dht20">
                          {config.unit === 'F'
                            ? 'DHT20 température (°F ×10)'
                            : 'DHT20 température (°C ×10)'}
                        </Reporter>
                      </CommandBlock>

                      <CommandBlock
                        theme="data"
                        blockId="graph_push"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>ajouter</span>
                        <Reporter theme="variable">temp_x10</Reporter>
                        <span>à</span>
                        <Socket variant="dropdown">historique</Socket>
                        <span className="text-white/80 text-[11px]">(max 40)</span>
                      </CommandBlock>

                      <CommandBlock
                        theme="oled"
                        blockId="graph_draw"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>effacer écran OLED</span>
                      </CommandBlock>

                      <CommandBlock
                        theme="oled"
                        blockId="graph_draw"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>OLED écrire</span>
                        <Reporter theme="data">
                          <span>joindre</span>
                          <Socket variant="string">GRAPH </Socket>
                          <Reporter theme="variable">temp_txt</Reporter>
                          <Socket variant="string">{unitLabel}</Socket>
                        </Reporter>
                        <span>x</span>
                        <Socket variant="number">0</Socket>
                        <span>y</span>
                        <Socket variant="number">0</Socket>
                      </CommandBlock>

                      <CommandBlock
                        theme="oled"
                        blockId="graph_draw"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>OLED tracer graphique</span>
                        <Reporter theme="variable">historique</Reporter>
                        <span>y</span>
                        <Socket variant="number">{graphTopY}</Socket>
                        <span>hauteur</span>
                        <Socket variant="number">{graphHeight}</Socket>
                      </CommandBlock>

                      <CommandBlock
                        theme="oled"
                        blockId="graph_draw"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>afficher tampon OLED</span>
                      </CommandBlock>

                      <CommandBlock
                        theme="control"
                        blockId="graph_wait"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                        isLast
                      >
                        <span>attendre</span>
                        <Socket variant="number">{graphIntervalMs}</Socket>
                        <span>millisecondes</span>
                      </CommandBlock>
                    </div>
                  </div>

                  {/* ELSE middle bar */}
                  <button
                    type="button"
                    onClick={() => onSelectBlock('check_button')}
                    style={{
                      backgroundColor: THEME_STYLES.control.bg,
                      borderColor: THEME_STYLES.control.border,
                    }}
                    className="mb-block relative z-10 inline-flex items-center px-3.5 py-1.5 text-[13px] font-semibold text-white border rounded-r-md"
                  >
                    <span>sinon</span>
                  </button>

                  {/* ELSE branch body: normal 60-second text readout */}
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
                        theme="variable"
                        blockId="read_temp"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>mettre</span>
                        <Socket variant="dropdown">temp_txt</Socket>
                        <span>à</span>
                        <Reporter theme="data">
                          <span>formater dixièmes</span>
                          <Reporter theme="dht20">DHT20 temp</Reporter>
                        </Reporter>
                      </CommandBlock>

                      {config.showHumidity && (
                        <CommandBlock
                          theme="variable"
                          blockId="read_hum"
                          activeBlockId={activeBlockId}
                          selectedBlockId={selectedBlockId}
                          onSelect={onSelectBlock}
                        >
                          <span>mettre</span>
                          <Socket variant="dropdown">hum_pct</Socket>
                          <span>à</span>
                          <Reporter theme="dht20">DHT20 humidité (%)</Reporter>
                        </CommandBlock>
                      )}

                      <CommandBlock
                        theme="oled"
                        blockId="oled_clear"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>effacer écran OLED</span>
                      </CommandBlock>

                      <CommandBlock
                        theme="oled"
                        blockId="oled_header"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>OLED écrire</span>
                        <Socket variant="string">{config.headerTitle || 'TEMP DHT20'}</Socket>
                        <span>x</span>
                        <Socket variant="number">0</Socket>
                        <span>y</span>
                        <Socket variant="number">0</Socket>
                      </CommandBlock>

                      <CommandBlock
                        theme="oled"
                        blockId="oled_temp"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>OLED écrire</span>
                        <Reporter theme="data">
                          <span>joindre</span>
                          <Socket variant="string">
                            {config.oledResolution === '128x64' ? 'Temp: ' : 'T:'}
                          </Socket>
                          <Reporter theme="variable">temp_txt</Reporter>
                          <Socket variant="string">{unitLabel}</Socket>
                        </Reporter>
                        <span>y</span>
                        <Socket variant="number">
                          {config.oledResolution === '128x64' ? 24 : 12}
                        </Socket>
                      </CommandBlock>

                      {config.showHumidity && (
                        <CommandBlock
                          theme="oled"
                          blockId="oled_hum"
                          activeBlockId={activeBlockId}
                          selectedBlockId={selectedBlockId}
                          onSelect={onSelectBlock}
                        >
                          <span>OLED écrire</span>
                          <Reporter theme="data">
                            <span>joindre</span>
                            <Socket variant="string">
                              {config.oledResolution === '128x64' ? 'Hum:  ' : 'H:'}
                            </Socket>
                            <Reporter theme="variable">hum_pct</Reporter>
                            <Socket variant="string">
                              {config.oledResolution === '128x64' ? ' %' : '%'}
                            </Socket>
                          </Reporter>
                          <span>y</span>
                          <Socket variant="number">
                            {config.oledResolution === '128x64' ? 44 : 23}
                          </Socket>
                        </CommandBlock>
                      )}

                      <CommandBlock
                        theme="oled"
                        blockId="oled_show"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                      >
                        <span>afficher tampon OLED</span>
                      </CommandBlock>

                      <CommandBlock
                        theme="control"
                        blockId="wait_interval"
                        activeBlockId={activeBlockId}
                        selectedBlockId={selectedBlockId}
                        onSelect={onSelectBlock}
                        isLast
                      >
                        <span>répéter jusqu’à</span>
                        <Reporter theme="operator" shape="hex">
                          <span>att ≥ {config.intervalSeconds} ou</span>
                          <Reporter theme="pins" shape="hex">
                            <span>broche {pin}</span>
                          </Reporter>
                        </Reporter>
                        <span className="text-white/85 text-[11px]">(pas 1000 ms)</span>
                      </CommandBlock>
                    </div>
                  </div>

                  {/* Closing bar of IF/ELSE */}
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

              {/* Bottom bar of forever loop */}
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
        ) : canvasTab === 'logger_ble' ? (
          <div className="space-y-8 min-w-[500px]">
            {/* Script 2: 5-Minute Timestamped Logger */}
            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock
                theme="control"
                blockId="log_started"
                activeBlockId={effectiveActive}
                selectedBlockId={selectedBlockId}
                onSelect={onSelectBlock}
                isHat
              >
                <span>au démarrage</span>
                <span className="text-white/80 text-[11px]">(journal {config.logIntervalMinutes} min)</span>
              </CommandBlock>

              <CommandBlock
                theme="control"
                blockId="log_started"
                activeBlockId={effectiveActive}
                selectedBlockId={selectedBlockId}
                onSelect={onSelectBlock}
              >
                <span>attendre</span>
                <Socket variant="number">1500</Socket>
                <span>millisecondes</span>
              </CommandBlock>

              <div className="relative flex flex-col items-start pt-[1px]">
                <button
                  type="button"
                  onClick={() => onSelectBlock('log_loop')}
                  style={{
                    backgroundColor: THEME_STYLES.control.bg,
                    borderColor: THEME_STYLES.control.border,
                  }}
                  className={`mb-block relative z-10 inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
                    selectedBlockId === 'log_loop' ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                  }`}
                >
                  <span>répéter indéfiniment</span>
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
                      blockId="log_capture"
                      activeBlockId={effectiveActive}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                    >
                      <span>mettre</span>
                      <Socket variant="dropdown">ts_sec</Socket>
                      <span>à</span>
                      <Reporter theme="operator">
                        <Reporter theme="control">millisecondes</Reporter>
                        <span>÷</span>
                        <Socket variant="number">1000</Socket>
                      </Reporter>
                    </CommandBlock>

                    <CommandBlock
                      theme="variable"
                      blockId="log_capture"
                      activeBlockId={effectiveActive}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                    >
                      <span>mettre</span>
                      <Socket variant="dropdown">log_t</Socket>
                      <span>à</span>
                      <Reporter theme="data">
                        <span>formater dixièmes</span>
                        <Reporter theme="dht20">DHT20 temp</Reporter>
                      </Reporter>
                    </CommandBlock>

                    <CommandBlock
                      theme="variable"
                      blockId="log_capture"
                      activeBlockId={effectiveActive}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                    >
                      <span>mettre</span>
                      <Socket variant="dropdown">log_h</Socket>
                      <span>à</span>
                      <Reporter theme="dht20">DHT20 humidité (%)</Reporter>
                    </CommandBlock>

                    <CommandBlock
                      theme="variable"
                      blockId="log_append"
                      activeBlockId={effectiveActive}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                    >
                      <span>mettre</span>
                      <Socket variant="dropdown">ligne</Socket>
                      <span>à</span>
                      <Reporter theme="data">
                        <span>BLE formater ligne ts</span>
                        <Reporter theme="variable">ts_sec</Reporter>
                        <span>temp</span>
                        <Reporter theme="variable">log_t</Reporter>
                        <span>hum</span>
                        <Reporter theme="variable">log_h</Reporter>
                      </Reporter>
                    </CommandBlock>

                    <CommandBlock
                      theme="data"
                      blockId="log_append"
                      activeBlockId={effectiveActive}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                    >
                      <span>ajouter</span>
                      <Reporter theme="variable">ligne</Reporter>
                      <span>à</span>
                      <Socket variant="dropdown">journal</Socket>
                      <span className="text-white/80 text-[11px]">(max 288)</span>
                    </CommandBlock>

                    <CommandBlock
                      theme="control"
                      blockId="log_wait"
                      activeBlockId={effectiveActive}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                      isLast
                    >
                      <span>attendre</span>
                      <Socket variant="number">{logIntervalMs}</Socket>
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

            {/* Script 3: Bluetooth BLE Download Handler */}
            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock
                theme="control"
                blockId="ble_when_download"
                activeBlockId={effectiveActive}
                selectedBlockId={selectedBlockId}
                onSelect={onSelectBlock}
                isHat
              >
                <span>quand je reçois</span>
                <Socket variant="string">download</Socket>
              </CommandBlock>

              <CommandBlock
                theme="ble"
                blockId="ble_send_header"
                activeBlockId={effectiveActive}
                selectedBlockId={selectedBlockId}
                onSelect={onSelectBlock}
              >
                <span>BLE envoyer ligne</span>
                <Socket variant="string">{csvHeader}</Socket>
              </CommandBlock>

              <div className="relative flex flex-col items-start pt-[1px]">
                <button
                  type="button"
                  onClick={() => onSelectBlock('ble_for_each')}
                  style={{
                    backgroundColor: THEME_STYLES.control.bg,
                    borderColor: THEME_STYLES.control.border,
                  }}
                  className={`mb-block relative z-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white border rounded-t-md rounded-br-md ${
                    effectiveActive === 'ble_for_each'
                      ? 'ring-[3px] ring-amber-300'
                      : selectedBlockId === 'ble_for_each'
                      ? 'ring-2 ring-slate-900 ring-offset-1'
                      : ''
                  }`}
                >
                  <span>pour chaque</span>
                  <Socket variant="dropdown">entree</Socket>
                  <span>dans</span>
                  <Reporter theme="variable">journal</Reporter>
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
                      theme="ble"
                      blockId="ble_send_line"
                      activeBlockId={effectiveActive}
                      selectedBlockId={selectedBlockId}
                      onSelect={onSelectBlock}
                      isLast
                    >
                      <span>BLE envoyer ligne</span>
                      <Reporter theme="variable">entree</Reporter>
                      <span className="text-white/80 text-[11px]">(pause 50 ms)</span>
                    </CommandBlock>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: THEME_STYLES.control.bg,
                    borderColor: THEME_STYLES.control.border,
                  }}
                  className="mb-block h-5 w-44 border rounded-b-md rounded-tr-md"
                  aria-hidden="true"
                />
              </div>

              <CommandBlock
                theme="ble"
                blockId="ble_send_end"
                activeBlockId={effectiveActive}
                selectedBlockId={selectedBlockId}
                onSelect={onSelectBlock}
                isLast
              >
                <span>BLE envoyer ligne</span>
                <Socket variant="string">END</Socket>
              </CommandBlock>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 min-w-[460px]">
            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock theme="custom" isHat>
                <span>définir</span>
                <Reporter theme="ble">
                  <span>BLE envoyer ligne</span>
                  <Socket variant="string">texte</Socket>
                </Reporter>
              </CommandBlock>
              <CommandBlock theme="control">
                <span>envoyer message Bluetooth</span>
                <Reporter theme="variable">texte</Reporter>
              </CommandBlock>
              <CommandBlock theme="control" isLast>
                <span>attendre</span>
                <Socket variant="number">50</Socket>
                <span>millisecondes</span>
              </CommandBlock>
            </div>

            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock theme="custom" isHat>
                <span>définir</span>
                <Reporter theme="oled">
                  <span>OLED tracer graphique</span>
                  <Socket variant="string">liste</Socket>
                  <span>y</span>
                  <Socket variant="number">topY</Socket>
                  <span>hauteur</span>
                  <Socket variant="number">h</Socket>
                </Reporter>
              </CommandBlock>
              <CommandBlock theme="oled">
                <span>OLED ligne x1</span>
                <Socket variant="number">0</Socket>
                <span>y1</span>
                <Reporter theme="variable">topY</Reporter>
                <span>à x2</span>
                <Socket variant="number">0</Socket>
                <span>y2</span>
                <Reporter theme="variable">baseY</Reporter>
              </CommandBlock>
              <CommandBlock theme="oled" isLast>
                <span>pour chaque point → OLED ligne (prevX, prevY) à (cx, cy)</span>
              </CommandBlock>
            </div>

            <div className="inline-flex flex-col items-start space-y-[3px]">
              <CommandBlock theme="custom" isHat>
                <span>définir</span>
                <Reporter theme="dht20">DHT20 température (°C ×10)</Reporter>
              </CommandBlock>
              <CommandBlock theme="dht20">
                <span>_dht20 lire trame I2C</span>
              </CommandBlock>
              <CommandBlock theme="variable">
                <span>variable locale</span>
                <Socket variant="string">t16</Socket>
                <span>à</span>
                <Reporter theme="operator">
                  <Reporter theme="variable">_dht20_temp_raw</Reporter>
                  <span>&gt;&gt;</span>
                  <Socket variant="number">4</Socket>
                </Reporter>
              </CommandBlock>
              <CommandBlock theme="control" isLast>
                <span>retourner</span>
                <Reporter theme="operator">
                  <Reporter theme="operator">
                    <Reporter theme="operator">
                      <Reporter theme="variable">t16</Reporter>
                      <span>×</span>
                      <Socket variant="number">2000</Socket>
                    </Reporter>
                    <span>÷</span>
                    <Socket variant="number">65536</Socket>
                  </Reporter>
                  <span>−</span>
                  <Socket variant="number">500</Socket>
                </Reporter>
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
              ? `Ligne ${selectedMapping.startLine}`
              : `Lignes ${selectedMapping.startLine}–${selectedMapping.endLine}`}
          </span>
        </div>
        <p className="text-xs text-slate-600 mt-1">{selectedMapping.summary}</p>
      </div>
    </section>
  );
};
