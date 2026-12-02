import React, { useEffect, useState } from 'react';
import { Check, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export interface WiringTableRow {
  id: string;
  col1: string;
  col2: string;
  col3: string;
}

export interface WiringTableData {
  headers: [string, string, string];
  rows: WiringTableRow[];
}

interface HardwareWiringSectionProps {
  id?: string;
  projectId: string;
  title: string;
  subtitle: React.ReactNode;
  imageSrc: string;
  imageAlt: string;
  imageCaption: React.ReactNode;
  defaultTable: WiringTableData;
}

function storageKeyFor(projectId: string): string {
  return `microblocks_wiring_table_v1_${projectId}`;
}

function loadSavedTable(projectId: string): WiringTableData | null {
  try {
    const raw = window.localStorage.getItem(storageKeyFor(projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.headers) &&
      parsed.headers.length === 3 &&
      Array.isArray(parsed.rows) &&
      parsed.rows.length > 0
    ) {
      return {
        headers: [
          String(parsed.headers[0] ?? ''),
          String(parsed.headers[1] ?? ''),
          String(parsed.headers[2] ?? ''),
        ],
        rows: parsed.rows
          .filter((r: unknown) => r && typeof r === 'object')
          .map((r: Record<string, unknown>, idx: number) => ({
            id: typeof r.id === 'string' && r.id ? r.id : `row-${idx + 1}`,
            col1: String(r.col1 ?? ''),
            col2: String(r.col2 ?? ''),
            col3: String(r.col3 ?? ''),
          })),
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export const HardwareWiringSection: React.FC<HardwareWiringSectionProps> = ({
  id,
  projectId,
  title,
  subtitle,
  imageSrc,
  imageAlt,
  imageCaption,
  defaultTable,
}) => {
  const { t } = useLanguage();
  const [customTable, setCustomTable] = useState<WiringTableData | null>(() =>
    loadSavedTable(projectId)
  );
  const [isEditing, setIsEditing] = useState<boolean>(false);

  useEffect(() => {
    setCustomTable(loadSavedTable(projectId));
    setIsEditing(false);
  }, [projectId]);

  const tableData = customTable ?? defaultTable;

  const persistTable = (next: WiringTableData) => {
    setCustomTable(next);
    try {
      window.localStorage.setItem(storageKeyFor(projectId), JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  };

  const handleHeaderChange = (colIndex: 0 | 1 | 2, value: string) => {
    const nextHeaders: [string, string, string] = [...tableData.headers] as [
      string,
      string,
      string
    ];
    nextHeaders[colIndex] = value;
    persistTable({ ...tableData, headers: nextHeaders });
  };

  const handleCellChange = (
    rowId: string,
    field: 'col1' | 'col2' | 'col3',
    value: string
  ) => {
    const nextRows = tableData.rows.map((row) =>
      row.id === rowId ? { ...row, [field]: value } : row
    );
    persistTable({ ...tableData, rows: nextRows });
  };

  const handleAddRow = () => {
    const newRow: WiringTableRow = {
      id: `row-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      col1: t('Nouveau composant', 'New component'),
      col2: 'GPIO —',
      col3: t('Description du branchement', 'Wiring description'),
    };
    persistTable({
      ...tableData,
      rows: [...tableData.rows, newRow],
    });
  };

  const handleRemoveRow = (rowId: string) => {
    if (tableData.rows.length <= 1) return;
    persistTable({
      ...tableData,
      rows: tableData.rows.filter((row) => row.id !== rowId),
    });
  };

  const handleReset = () => {
    setCustomTable(null);
    setIsEditing(false);
    try {
      window.localStorage.removeItem(storageKeyFor(projectId));
    } catch {
      // Ignore storage removal errors
    }
  };

  return (
    <section
      id={id}
      className="scroll-mt-20 bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
    >
      {/* Project / Wiring Image */}
      <figure className="lg:col-span-5 space-y-2.5">
        <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video">
          <img
            src={imageSrc}
            alt={imageAlt}
            className="w-full h-full object-cover"
          />
        </div>
        <figcaption className="text-xs text-slate-500 leading-relaxed">
          {imageCaption}
        </figcaption>
      </figure>

      {/* Editable 3-Column Assembly & Wiring Table */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {customTable && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('Réinitialiser', 'Reset')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                isEditing
                  ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isEditing ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{t('Terminer', 'Done')}</span>
                </>
              ) : (
                <>
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{t('Modifier le tableau', 'Edit table')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                {isEditing ? (
                  <>
                    <th className="py-2 pr-2 font-semibold">
                      <input
                        type="text"
                        value={tableData.headers[0]}
                        onChange={(e) => handleHeaderChange(0, e.target.value)}
                        aria-label={t('En-tête colonne 1', 'Column 1 header')}
                        className="w-full px-2 py-1 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </th>
                    <th className="py-2 pr-2 font-semibold">
                      <input
                        type="text"
                        value={tableData.headers[1]}
                        onChange={(e) => handleHeaderChange(1, e.target.value)}
                        aria-label={t('En-tête colonne 2', 'Column 2 header')}
                        className="w-full px-2 py-1 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </th>
                    <th className="py-2 pr-2 font-semibold">
                      <input
                        type="text"
                        value={tableData.headers[2]}
                        onChange={(e) => handleHeaderChange(2, e.target.value)}
                        aria-label={t('En-tête colonne 3', 'Column 3 header')}
                        className="w-full px-2 py-1 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </th>
                    <th className="py-2 w-8" />
                  </>
                ) : (
                  <>
                    <th className="py-2 pr-3 font-semibold">{tableData.headers[0]}</th>
                    <th className="py-2 pr-3 font-semibold">{tableData.headers[1]}</th>
                    <th className="py-2 font-semibold">{tableData.headers[2]}</th>
                  </>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {tableData.rows.map((row) => (
                <tr key={row.id}>
                  {isEditing ? (
                    <>
                      <td className="py-2 pr-2 font-sans">
                        <input
                          type="text"
                          value={row.col1}
                          onChange={(e) => handleCellChange(row.id, 'col1', e.target.value)}
                          aria-label={tableData.headers[0]}
                          className="w-full px-2 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </td>
                      <td className="py-2 pr-2 font-mono">
                        <input
                          type="text"
                          value={row.col2}
                          onChange={(e) => handleCellChange(row.id, 'col2', e.target.value)}
                          aria-label={tableData.headers[1]}
                          className="w-full px-2 py-1.5 text-xs font-semibold text-blue-700 bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </td>
                      <td className="py-2 pr-2 font-sans">
                        <input
                          type="text"
                          value={row.col3}
                          onChange={(e) => handleCellChange(row.id, 'col3', e.target.value)}
                          aria-label={tableData.headers[2]}
                          className="w-full px-2 py-1.5 text-xs text-slate-700 bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </td>
                      <td className="py-2 text-right">
                        {tableData.rows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(row.id)}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            aria-label={t('Supprimer la ligne', 'Delete row')}
                            title={t('Supprimer la ligne', 'Delete row')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-2.5 pr-3 font-sans font-semibold text-slate-900">
                        {row.col1}
                      </td>
                      <td className="py-2.5 pr-3 text-blue-700 font-semibold whitespace-nowrap">
                        {row.col2}
                      </td>
                      <td className="py-2.5 font-sans text-slate-600">{row.col3}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isEditing && (
          <div className="pt-1">
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('Ajouter une ligne', 'Add row')}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
