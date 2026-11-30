import React, { useState } from 'react';
import { Bluetooth, Download, Plus, Send, Trash2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { LogRecord, ProgramConfig } from '../types/microblocks';

interface BluetoothLoggerPanelProps {
  config: ProgramConfig;
  records: LogRecord[];
  nextLogRemainingMs: number;
  bleLines: Array<{ id: number; direction: 'tx' | 'rx' | 'info'; text: string }>;
  isTransferring: boolean;
  transferProgress: { sent: number; total: number } | null;
  onLogNow: () => void;
  onClearRecords: () => void;
  onSendBleMessage: (message: string) => void;
  onClearBleLog: () => void;
}

export const BluetoothLoggerPanel: React.FC<BluetoothLoggerPanelProps> = ({
  config,
  records,
  nextLogRemainingMs,
  bleLines,
  isTransferring,
  transferProgress,
  onLogNow,
  onClearRecords,
  onSendBleMessage,
  onClearBleLog,
}) => {
  const { t } = useLanguage();
  const [bleInput, setBleInput] = useState<string>('download');

  const unitChar = config.unit === 'F' ? 'F' : 'C';
  const formatTemp = (tempC: number) => {
    const val = config.unit === 'F' ? (tempC * 9) / 5 + 32 : tempC;
    return val.toFixed(1);
  };

  const nextLogSec = Math.max(0, Math.ceil(nextLogRemainingMs / 1000));
  const nextMin = Math.floor(nextLogSec / 60);
  const nextRemSec = nextLogSec % 60;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = bleInput.trim();
    if (!trimmed) return;
    onSendBleMessage(trimmed);
  };

  const handleExportCsv = () => {
    const rxLines = bleLines
      .filter((line) => line.direction === 'rx' && line.text !== 'END')
      .map((line) => line.text);
    const content =
      rxLines.length > 0
        ? rxLines.join('\n')
        : [
            config.unit === 'F' ? 'timestamp_s,temp_f,hum_pct' : 'timestamp_s,temp_c,hum_pct',
            ...records.map(
              (r) => `${r.timestampSec},${formatTemp(r.tempC)},${Math.round(r.humidityPct)}`
            ),
          ].join('\n');

    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dht20_journal_ble.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="journal-bluetooth"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t(
              `Journal horodaté (${config.logIntervalMinutes} min) & transfert Bluetooth BLE`,
              `Timestamped Logger (${config.logIntervalMinutes} min) & Bluetooth BLE Transfer`
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            {t('Liste journal', 'Log list')}: {records.length}/288 {t('entrées', 'entries')} ·{' '}
            {t('Prochain enregistrement dans', 'Next log in')} {nextMin}m{' '}
            {String(nextRemSec).padStart(2, '0')}s ·{' '}
            {t('Commande BLE : « download »', 'BLE command: "download"')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogNow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('Enregistrer maintenant', 'Log now')}</span>
          </button>

          <button
            type="button"
            onClick={() => onSendBleMessage('download')}
            disabled={isTransferring}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Bluetooth className="w-3.5 h-3.5" />
            <span>
              {isTransferring && transferProgress
                ? `${t('Transfert BLE', 'BLE Transfer')} (${transferProgress.sent}/${transferProgress.total})…`
                : t('Envoyer « download » (BLE)', 'Send "download" (BLE)')}
            </span>
          </button>
        </div>
      </div>

      {/* Two-Column Split: Recorded List + BLE Reception Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Left: Recorded 5-Minute Timestamped List */}
        <div className="lg:col-span-6 p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {t('Mémoire MicroBlocks : liste ', 'MicroBlocks Memory: list ')}
              <span className="font-mono">journal</span>
            </h3>
            <button
              type="button"
              onClick={onClearRecords}
              disabled={records.length === 0 || isTransferring}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('Vider la liste', 'Clear list')}</span>
            </button>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden flex-1">
            <div className="max-h-[260px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
                  <tr>
                    <th className="py-2 px-3 font-semibold">#</th>
                    <th className="py-2 px-3 font-semibold">Timestamp (s)</th>
                    <th className="py-2 px-3 font-semibold">Temp (°{unitChar})</th>
                    <th className="py-2 px-3 font-semibold">Hum (%)</th>
                    <th className="py-2 px-3 font-semibold">{t('Ligne CSV', 'CSV Line')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-800">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 px-4 text-center font-sans text-slate-500">
                        {t(
                          'Aucune mesure enregistrée. Cliquez sur « Enregistrer maintenant » pour ajouter un point horodaté.',
                          'No readings recorded yet. Click "Log now" to add a timestamped entry.'
                        )}
                      </td>
                    </tr>
                  ) : (
                    records.map((rec, idx) => {
                      const tStr = formatTemp(rec.tempC);
                      const hInt = Math.round(rec.humidityPct);
                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/70">
                          <td className="py-2 px-3 text-slate-400">{idx + 1}</td>
                          <td className="py-2 px-3">
                            {rec.timestampSec}s{' '}
                            <span className="text-slate-400">({rec.clockLabel})</span>
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-900">
                            {tStr} °{unitChar}
                          </td>
                          <td className="py-2 px-3">{hInt} %</td>
                          <td className="py-2 px-3 text-blue-700">
                            {rec.timestampSec},{tStr},{hInt}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Bluetooth BLE Line-by-Line Transfer Terminal */}
        <div className="lg:col-span-6 p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {t(
                'Réception Bluetooth BLE (une ligne à la fois)',
                'Bluetooth BLE Reception (one line at a time)'
              )}
            </h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t('Exporter CSV', 'Export CSV')}</span>
              </button>
              <button
                type="button"
                onClick={onClearBleLog}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                {t('Effacer console', 'Clear console')}
              </button>
            </div>
          </div>

          {/* BLE Send Form */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 mb-3">
            <label htmlFor="ble-command-input" className="sr-only">
              {t('Message Bluetooth à envoyer à la carte', 'Bluetooth message to send to the board')}
            </label>
            <input
              id="ble-command-input"
              type="text"
              value={bleInput}
              onChange={(e) => setBleInput(e.target.value)}
              placeholder="download"
              className="flex-1 px-3 py-1.5 text-xs font-mono text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={isTransferring}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t('Envoyer', 'Send')}</span>
            </button>
          </form>

          {/* Dark BLE UART Console */}
          <div className="bg-[#0F172A] text-slate-100 rounded-lg p-3.5 font-mono text-xs leading-6 flex-1 min-h-[212px] max-h-[260px] overflow-y-auto">
            {bleLines.length === 0 ? (
              <p className="text-slate-400">
                {t(
                  'En attente du message Bluetooth « download » pour démarrer le transfert ligne par ligne…',
                  'Waiting for the Bluetooth "download" command to start line-by-line transfer…'
                )}
              </p>
            ) : (
              bleLines.map((line) => (
                <div key={line.id} className="flex gap-2.5">
                  <span
                    className={`select-none shrink-0 font-semibold ${
                      line.direction === 'tx'
                        ? 'text-amber-300'
                        : line.direction === 'rx'
                        ? 'text-emerald-300'
                        : 'text-sky-300'
                    }`}
                  >
                    {line.direction === 'tx'
                      ? 'TX >'
                      : line.direction === 'rx'
                      ? 'RX <'
                      : 'BLE '}
                  </span>
                  <span className="break-all text-slate-100">{line.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
