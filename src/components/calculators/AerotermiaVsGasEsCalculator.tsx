import React, { useState, useMemo, useEffect } from 'react';
import { formatCurrency, formatCurrencyCompact } from '../../utils/formatters';
import BreakdownBar, { ComparisonBars } from '../charts/BreakdownBar';
import EvolutionChart from './EvolutionChart';

const CLIMATE_ZONES = [
  { id: 'c', label: 'Zona C / Costa mediterránea suave', cop: 4.3 },
  { id: 'd', label: 'Zona D / Centro peninsular (Madrid, Zaragoza)', cop: 3.8 },
  { id: 'e', label: 'Zona E / Norte y montaña (Burgos, León, Pirineos)', cop: 3.3 },
];

export default function AerotermiaVsGasEsCalculator() {
  const [areaM2, setAreaM2] = useState(110);
  const [annualGasSpend, setAnnualGasSpend] = useState(1350);
  const [zoneId, setZoneId] = useState('d');
  const [applyIrpf40, setApplyIrpf40] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('monto')) {
      const m = Number(params.get('monto'));
      if (m > 0) setAnnualGasSpend(m);
    }
  }, []);

  const result = useMemo(() => {
    const zone = CLIMATE_ZONES.find((z) => z.id === zoneId) || CLIMATE_ZONES[1];
    const grossCost = 6500 + areaM2 * 38;
    const irpfDeduction = applyIrpf40 ? Math.min(grossCost * 0.4, 3000) : 0;
    const netCost = Math.max(3000, grossCost - irpfDeduction);

    // Aerotermia reduce el coste térmico frente a gas natural por su SCOP (3.3 - 4.3)
    const efficiencyFactor = 2.0 / zone.cop;
    const aerotermiaAnnualSpend = annualGasSpend * efficiencyFactor;
    const annualSavings = Math.max(0, annualGasSpend - aerotermiaAnnualSpend);
    const paybackYears = annualSavings > 0 ? netCost / annualSavings : 0;

    return {
      grossCost,
      irpfDeduction,
      netCost,
      aerotermiaAnnualSpend,
      annualSavings,
      paybackYears,
    };
  }, [areaM2, annualGasSpend, zoneId, applyIrpf40]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-6 space-y-5 editorial-card p-6">
        <div>
          <div className="flex justify-between text-sm font-semibold text-[#14181F] mb-2">
            <label htmlFor="aero-m2">Superficie de la vivienda (m²)</label>
            <span className="font-mono text-[#1B4D3E] font-semibold">{areaM2} m²</span>
          </div>
          <input
            id="aero-m2"
            type="range"
            min={55}
            max={320}
            step={5}
            value={areaM2}
            onChange={(e) => setAreaM2(Number(e.target.value))}
            className="w-full accent-[#1B4D3E]"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm font-semibold text-[#14181F] mb-2">
            <label htmlFor="aero-gas">Gasto anual actual en gas (calefacción + agua caliente)</label>
            <span className="font-mono text-[#C87A19] font-semibold">{formatCurrency(annualGasSpend)}</span>
          </div>
          <input
            id="aero-gas"
            type="range"
            min={400}
            max={3500}
            step={50}
            value={annualGasSpend}
            onChange={(e) => setAnnualGasSpend(Number(e.target.value))}
            className="w-full accent-[#C87A19]"
          />
        </div>

        <div>
          <label htmlFor="aero-zone" className="block text-xs font-semibold text-[#14181F] mb-1.5">
            Zona climática en España
          </label>
          <select
            id="aero-zone"
            value={zoneId}
            onChange={(e) => setZoneId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
          >
            {CLIMATE_ZONES.map((z) => (
              <option key={z.id} value={z.id}>{z.label}</option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F1EFEA] border border-[#E5E2DA] cursor-pointer text-xs font-semibold text-[#4B5563]">
          <input
            type="checkbox"
            checked={applyIrpf40}
            onChange={(e) => setApplyIrpf40(e.target.checked)}
            className="w-4 h-4 accent-[#1B4D3E]"
          />
          Aplicar deducción IRPF del 40% por reducción de energía primaria no renovable
        </label>
      </div>

      <div
        data-result-panel="true"
        className="lg:col-span-6 editorial-card border-t-4 border-t-[#1B4D3E] p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DA] pb-5">
          <div>
            <p data-primary-label="true" className="text-xs font-semibold uppercase tracking-wider text-[#1B4D3E]">
              Ahorro anual estimado en climatización y ACS
            </p>
            <p data-primary-value="true" className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#1B4D3E] mt-1">
              {formatCurrency(result.annualSavings)} / año
            </p>
            <p className="text-xs text-[#4B5563] mt-1">
              Coste neto equipo tras IRPF: <span className="font-mono font-semibold text-[#14181F]">{formatCurrencyCompact(result.netCost)}</span>
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-[#FDF6EC] border border-[#F3DFC4] text-[#C87A19] font-mono text-xs font-semibold shrink-0">
            Retorno: {result.paybackYears.toFixed(1)} años
          </span>
        </div>

        <BreakdownBar
          title="Inversión neta vs. deducción fiscal IRPF"
          segments={[
            { label: 'Inversión neta vivienda', value: result.netCost, color: 'bg-[#1B4D3E]' },
            { label: 'Deducción IRPF (40%)', value: result.irpfDeduction, color: 'bg-[#C87A19]' },
          ]}
          formatValue={formatCurrencyCompact}
        />

        <ComparisonBars
          title="Gasto anual en calefacción y agua caliente"
          items={[
            { label: 'Caldera de Gas Natural', value: annualGasSpend, color: 'bg-rose-600' },
            { label: 'Bomba de calor Aerotermia', value: result.aerotermiaAnnualSpend, color: 'bg-[#1B4D3E]' },
          ]}
          formatValue={formatCurrency}
        />
      </div>

      <div className="lg:col-span-12">
        <EvolutionChart
          title={`Ahorro acumulado Aerotermia vs. Gas (retorno est. ${result.paybackYears.toFixed(1)} años)`}
          principalLabel="Inversión neta recuperada"
          interestLabel="Ahorro neto acumulado"
          principalColor="#64748B"
          interestColor="#1B4D3E"
          formatValue={formatCurrencyCompact}
          data={[1, 3, 5, 7, 10, 12, 15].map((y) => {
            const cumSavings = result.annualSavings * y;
            return {
              label: `Año ${y}`,
              principal: Math.min(cumSavings, result.netCost),
              interest: Math.max(0, cumSavings - result.netCost),
            };
          })}
        />
      </div>
    </div>
  );
}
