import React, { useState, useMemo, useEffect } from 'react';
import { formatCurrency, formatCurrencyCompact, formatNumber } from '../../utils/formatters';
import BreakdownBar, { ComparisonBars } from '../charts/BreakdownBar';
import EvolutionChart from './EvolutionChart';

const SOLAR_REGIONS = [
  { id: 'sur', label: 'Andalucía / Murcia / Extremadura / Canarias', hsp: 1850 },
  { id: 'levante', label: 'C. Valenciana / Cataluña / Baleares', hsp: 1650 },
  { id: 'centro', label: 'Madrid / Castilla-La Mancha / Aragón / CyL', hsp: 1580 },
  { id: 'norte', label: 'Galicia / Asturias / Cantabria / País Vasco', hsp: 1220 },
];

export default function SolarPanelsEsCalculator() {
  const [monthlyBill, setMonthlyBill] = useState(110);
  const [annualKwh, setAnnualKwh] = useState(4500);
  const [regionId, setRegionId] = useState('centro');
  const [withBattery, setWithBattery] = useState(false);
  const [ibiBonusAnnual, setIbiBonusAnnual] = useState(250);
  const [irpfPct, setIrpfPct] = useState(40);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('monto')) {
      const m = Number(params.get('monto'));
      if (m > 0) setMonthlyBill(m);
    }
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('monto', String(monthlyBill));
    window.history.replaceState({}, '', url.toString());
  }, [monthlyBill]);

  const result = useMemo(() => {
    const region = SOLAR_REGIONS.find((r) => r.id === regionId) || SOLAR_REGIONS[2];
    const kwNeeded = Math.max(2.2, Math.min(10, annualKwh / region.hsp));
    const panels = Math.max(4, Math.ceil((kwNeeded * 1000) / 455));
    const installedKwp = (panels * 455) / 1000;

    const baseCost = 2400 + installedKwp * 950;
    const batteryCost = withBattery ? 3400 : 0;
    const grossInvestment = baseCost + batteryCost;

    // Deducción IRPF (20% / 40% / 60%) sobre inversión subvencionable (topes legales referenciales)
    const irpfDeduction = Math.min(grossInvestment * (irpfPct / 100), irpfPct === 60 ? 5000 : 3000);
    const ibi5Years = ibiBonusAnnual * 5;
    const netInvestment = Math.max(1200, grossInvestment - irpfDeduction - ibi5Years);

    // Ahorro anual en factura: 55% sin batería, 78% con batería física
    const savingsRate = withBattery ? 0.78 : 0.56;
    const annualBillSavings = monthlyBill * 12 * savingsRate;
    const paybackYears = annualBillSavings > 0 ? netInvestment / annualBillSavings : 0;
    const savings25Years = annualBillSavings * 25 - netInvestment;

    return {
      panels,
      installedKwp,
      grossInvestment,
      irpfDeduction,
      ibi5Years,
      netInvestment,
      annualBillSavings,
      paybackYears,
      savings25Years,
      annualBillBefore: monthlyBill * 12,
      annualBillAfter: monthlyBill * 12 - annualBillSavings,
    };
  }, [monthlyBill, annualKwh, regionId, withBattery, ibiBonusAnnual, irpfPct]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-6 space-y-5 editorial-card p-6">
        <div>
          <div className="flex justify-between text-sm font-semibold text-[#14181F] mb-2">
            <label htmlFor="solar-bill">Factura mensual de luz actual</label>
            <span className="font-mono text-[#1B4D3E] font-semibold">{formatCurrency(monthlyBill)}</span>
          </div>
          <input
            id="solar-bill"
            type="range"
            min={35}
            max={400}
            step={5}
            value={monthlyBill}
            onChange={(e) => setMonthlyBill(Number(e.target.value))}
            className="w-full accent-[#1B4D3E]"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm font-semibold text-[#14181F] mb-2">
            <label htmlFor="solar-kwh">Consumo eléctrico anual (kWh)</label>
            <span className="font-mono text-[#14181F] font-semibold">{formatNumber(annualKwh)} kWh</span>
          </div>
          <input
            id="solar-kwh"
            type="range"
            min={1500}
            max={15000}
            step={250}
            value={annualKwh}
            onChange={(e) => setAnnualKwh(Number(e.target.value))}
            className="w-full accent-[#1B4D3E]"
          />
        </div>

        <div>
          <label htmlFor="solar-region" className="block text-xs font-semibold text-[#14181F] mb-1.5">
            Comunidad Autónoma (horas de sol pico)
          </label>
          <select
            id="solar-region"
            value={regionId}
            onChange={(e) => setRegionId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
          >
            {SOLAR_REGIONS.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="solar-irpf" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Deducción IRPF eficiencia (%)
            </label>
            <select
              id="solar-irpf"
              value={irpfPct}
              onChange={(e) => setIrpfPct(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            >
              <option value={0}>0% (Sin deducción)</option>
              <option value={20}>20% (Reducción 7% demanda)</option>
              <option value={40}>40% (Reducción 30% energía primaria)</option>
              <option value={60}>60% (Rehabilitación edificio)</option>
            </select>
          </div>
          <div>
            <label htmlFor="solar-ibi" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Bonificación IBI anual (€/año)
            </label>
            <input
              id="solar-ibi"
              type="number"
              min={0}
              max={1500}
              step={25}
              value={ibiBonusAnnual}
              onChange={(e) => setIbiBonusAnnual(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F1EFEA] border border-[#E5E2DA] cursor-pointer text-xs font-semibold text-[#4B5563]">
          <input
            type="checkbox"
            checked={withBattery}
            onChange={(e) => setWithBattery(e.target.checked)}
            className="w-4 h-4 accent-[#1B4D3E]"
          />
          Incluir batería física de litio (+3.400 € aprox., eleva el autoconsumo al ~78%)
        </label>
      </div>

      <div
        data-result-panel="true"
        className="lg:col-span-6 editorial-card border-t-4 border-t-[#1B4D3E] p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DA] pb-5">
          <div>
            <p data-primary-label="true" className="text-xs font-semibold uppercase tracking-wider text-[#1B4D3E]">
              Ahorro neto estimado a 25 años
            </p>
            <p data-primary-value="true" className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#1B4D3E] mt-1">
              {formatCurrencyCompact(result.savings25Years)}
            </p>
            <p className="text-xs text-[#4B5563] mt-1">
              Instalación recomendada: <strong className="font-mono text-[#14181F]">{result.panels} paneles</strong> (<span className="font-mono">{result.installedKwp.toFixed(2)} kWp</span>)
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-[#FDF6EC] border border-[#F3DFC4] text-[#C87A19] font-mono text-xs font-semibold shrink-0">
            Amortización: {result.paybackYears.toFixed(1)} años
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="bg-[#F1EFEA] rounded-xl p-3 border border-[#E5E2DA]">
            <span className="text-[#4B5563] block">Ahorro anual luz</span>
            <strong className="font-mono text-sm font-semibold text-[#1B4D3E]">{formatCurrency(result.annualBillSavings)}</strong>
          </div>
          <div className="bg-[#F1EFEA] rounded-xl p-3 border border-[#E5E2DA]">
            <span className="text-[#4B5563] block">Inversión neta</span>
            <strong className="font-mono text-sm font-semibold text-[#14181F]">{formatCurrencyCompact(result.netInvestment)}</strong>
          </div>
          <div className="bg-[#F1EFEA] rounded-xl p-3 border border-[#E5E2DA]">
            <span className="text-[#4B5563] block">Ahorro IRPF + IBI</span>
            <strong className="font-mono text-sm font-semibold text-[#C87A19]">{formatCurrencyCompact(result.irpfDeduction + result.ibi5Years)}</strong>
          </div>
        </div>

        <BreakdownBar
          title="Financiación efectiva de la instalación"
          segments={[
            { label: 'Coste neto asumido', value: result.netInvestment, color: 'bg-[#1B4D3E]' },
            { label: 'Deducción IRPF', value: result.irpfDeduction, color: 'bg-[#C87A19]' },
            { label: 'Bonificación IBI (5 años)', value: result.ibi5Years, color: 'bg-[#64748B]' },
          ]}
          formatValue={formatCurrencyCompact}
        />

        <ComparisonBars
          title="Gasto eléctrico anual (antes vs. con placas)"
          items={[
            { label: 'Sin placas solares', value: result.annualBillBefore, color: 'bg-rose-600' },
            { label: 'Con autoconsumo solar', value: result.annualBillAfter, color: 'bg-[#1B4D3E]' },
          ]}
          formatValue={formatCurrency}
        />
      </div>

      <div className="lg:col-span-12">
        <EvolutionChart
          title="Curva de amortización y ahorro acumulado a 25 años"
          principalLabel="Inversión neta"
          interestLabel="Beneficio neto acumulado"
          principalColor="#64748B"
          interestColor="#1B4D3E"
          formatValue={formatCurrencyCompact}
          data={[1, 3, 5, 8, 12, 16, 20, 25].map((y) => {
            const cumSavings = result.annualBillSavings * y;
            return {
              label: `Año ${y}`,
              principal: Math.min(cumSavings, result.netInvestment),
              interest: Math.max(0, cumSavings - result.netInvestment),
            };
          })}
        />
      </div>
    </div>
  );
}
