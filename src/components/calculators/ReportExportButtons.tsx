import React, { useState } from 'react';
import {
  exportReportCsv,
  exportReportXlsx,
  exportSummaryPdf,
  type ClientReportPayload,
} from '../../utils/clientReportExport';

interface ReportExportButtonsProps {
  getPayload: () => ClientReportPayload;
}

export default function ReportExportButtons({ getPayload }: ReportExportButtonsProps) {
  const [sheetFormat, setSheetFormat] = useState<'xlsx' | 'csv'>('xlsx');
  const [feedback, setFeedback] = useState<string | null>(null);

  const flash = (msg: string) => {
    setFeedback(msg);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => setFeedback(null), 2400);
    }
  };

  const handleSpreadsheetDownload = () => {
    const payload = getPayload();
    if (sheetFormat === 'xlsx') {
      exportReportXlsx(payload);
      flash('Reporte .xlsx descargado');
    } else {
      exportReportCsv(payload);
      flash('Reporte .csv descargado');
    }
  };

  const handlePdfDownload = () => {
    const payload = getPayload();
    exportSummaryPdf(payload);
    flash('Resumen PDF exportado');
  };

  return (
    <div
      aria-label="Exportar informe energético"
      className="no-print editorial-card mt-6 p-4 sm:px-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold text-[#14181F]">
            Descarga directa de informe · 100% en tu navegador
          </p>
          <p className="text-[11px] text-[#4B5563]">
            Incluye parámetros elegidos, desglose en euros y sello de energia.focofinancieroes.com
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setSheetFormat('xlsx')}
              className={`cursor-pointer rounded-lg px-2.5 py-1 transition ${
                sheetFormat === 'xlsx'
                  ? 'bg-[#1B4D3E] text-white'
                  : 'text-[#4B5563] hover:text-[#14181F]'
              }`}
              aria-pressed={sheetFormat === 'xlsx'}
            >
              .xlsx
            </button>
            <button
              type="button"
              onClick={() => setSheetFormat('csv')}
              className={`cursor-pointer rounded-lg px-2.5 py-1 transition ${
                sheetFormat === 'csv'
                  ? 'bg-[#1B4D3E] text-white'
                  : 'text-[#4B5563] hover:text-[#14181F]'
              }`}
              aria-pressed={sheetFormat === 'csv'}
            >
              .csv
            </button>
          </div>

          <button
            type="button"
            onClick={handleSpreadsheetDownload}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] px-3.5 py-2 text-xs font-semibold text-[#1B4D3E] transition hover:border-[#1B4D3E] hover:bg-white"
          >
            <span>⬇</span>
            <span>Descargar Reporte .csv/.xlsx</span>
          </button>

          <button
            type="button"
            onClick={handlePdfDownload}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1B4D3E] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#13382D]"
          >
            <span>📄</span>
            <span>Exportar Resumen PDF</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p className="mt-2 text-right text-[11px] font-semibold text-[#1B4D3E]" role="status">
          ✓ {feedback}
        </p>
      )}
    </div>
  );
}
