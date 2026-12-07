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
      <div className="lg:col-span-6 space-y-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex justify-between text-sm font-semibold text-slate-700 mb-2">
            <label htmlFor="solar-bill">Factura mensual de luz actual</label>
            <span className="text-[#16A34A] font-bold">{formatCurrency(monthlyBill)}</span>
          </div>
          <input
            id="solar-bill"
            type="range"
            min={35}
            max={400}
            step={5}
            value={monthlyBill}
            onChange={(e) => setMonthlyBill(Number(e.target.value))}
            className="w-full accent-[#16A34A]"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm font-semibold text-slate-700 mb-2">
            <label htmlFor="solar-kwh">Consumo eléctrico anual (kWh)</label>
            <span className="text-[#0B1528] font-bold">{formatNumber(annualKwh)} kWh</span>
          </div>
          <input
            id="solar-kwh"
            type="range"
            min={1500}
            max={15000}
            step={250}
            value={annualKwh}
            onChange={(e) => setAnnualKwh(Number(e.target.value))}
            className="w-full accent-[#16A34A]"
          />
        </div>

        <div>
          <label htmlFor="solar-region" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Comunidad Autónoma (horas de sol pico)
          </label>
          <select
            id="solar-region"
            value={regionId}
            onChange={(e) => setRegionId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
          >
            {SOLAR_REGIONS.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="solar-irpf" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Deducción IRPF eficiencia (%)
            </label>
            <select
              id="solar-irpf"
              value={irpfPct}
              onChange={(e) => setIrpfPct(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
            >
              <option value={0}>0% (Sin deducción)</option>
              <option value={20}>20% (Reducción 7% demanda)</option>
              <option value={40}>40% (Reducción 30% energía primaria)</option>
              <option value={60}>60% (Rehabilitación edificio)</option>
            </select>
          </div>
          <div>
            <label htmlFor="solar-ibi" className="block text-xs font-semibold text-slate-700 mb-1.5">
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={withBattery}
            onChange={(e) => setWithBattery(e.target.checked)}
            className="w-4 h-4 accent-[#16A34A]"
          />
          Incluir batería física de litio (+3.400 € aprox., eleva el autoconsumo al ~78%)
        </label>
      </div>

      <div
        data-result-panel="true"
        className="lg:col-span-6 bg-[#0B1528] text-white p-6 rounded-2xl border border-slate-800 shadow-xl space-y-5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p data-primary-label="true" className="text-xs font-bold uppercase tracking-wider text-green-400">
              Ahorro neto estimado a 25 años
            </p>
            <p data-primary-value="true" className="text-3xl sm:text-4xl font-extrabold tabular-nums text-white mt-1">
              {formatCurrencyCompact(result.savings25Years)}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Instalación recomendada: <strong className="text-white">{result.panels} paneles</strong> ({result.installedKwp.toFixed(2)} kWp)
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-extrabold">
            Amortización: {result.paybackYears.toFixed(1)} años
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <span className="text-slate-400 block">Ahorro anual luz</span>
            <strong className="text-sm font-bold text-green-400">{formatCurrency(result.annualBillSavings)}</strong>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <span className="text-slate-400 block">Inversión neta</span>
            <strong className="text-sm font-bold text-white">{formatCurrencyCompact(result.netInvestment)}</strong>
          </div>
          <div className="bg-white/5 rounded-xl p-3 border border-white/10">
            <span className="text-slate-400 block">Ahorro IRPF + IBI</span>
            <strong className="text-sm font-bold text-amber-300">{formatCurrencyCompact(result.irpfDeduction + result.ibi5Years)}</strong>
          </div>
        </div>

        <BreakdownBar
          title="Financiación efectiva de la instalación"
          segments={[
            { label: 'Coste neto asumido', value: result.netInvestment, color: 'bg-green-500' },
            { label: 'Deducción IRPF', value: result.irpfDeduction, color: 'bg-amber-400' },
            { label: 'Bonificación IBI (5 años)', value: result.ibi5Years, color: 'bg-sky-400' },
          ]}
          formatValue={formatCurrencyCompact}
        />

        <ComparisonBars
          title="Gasto eléctrico anual (antes vs. con placas)"
          items={[
            { label: 'Sin placas solares', value: result.annualBillBefore, color: 'bg-rose-500' },
            { label: 'Con autoconsumo solar', value: result.annualBillAfter, color: 'bg-green-500' },
          ]}
          formatValue={formatCurrency}
        />
      </div>

      <div className="lg:col-span-12">
        <EvolutionChart
          title="Curva de amortización y ahorro acumulado a 25 años"
          principalLabel="Inversión neta"
          interestLabel="Beneficio neto acumulado"
          principalColor="#334155"
          interestColor="#16A34A"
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
