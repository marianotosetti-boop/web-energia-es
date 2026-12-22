import React, { useState, useMemo, useEffect } from 'react';
import { formatCurrency } from '../../utils/formatters';
import BreakdownBar, { ComparisonBars } from '../charts/BreakdownBar';

export default function ElectricityTariffEsCalculator() {
  const [powerKw, setPowerKw] = useState(4.6);
  const [monthlyKwh, setMonthlyKwh] = useState(290);
  const [valleSharePct, setValleSharePct] = useState(45);
  const [pvpcAvgPrice, setPvpcAvgPrice] = useState(0.165);
  const [fixedPrice24h, setFixedPrice24h] = useState(0.125);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('monto')) {
      const m = Number(params.get('monto'));
      if (m > 0) setMonthlyKwh(m);
    }
  }, []);

  const result = useMemo(() => {
    const annualKwh = monthlyKwh * 12;
    const annualPowerCost = powerKw * 34 * 1.15; // Término potencia aprox €/kW·año con impuestos

    // Desglose 2.0TD estimado: Punta (25%), Llano (restante), Valle (valleSharePct)
    const valleyKwh = annualKwh * (valleSharePct / 100);
    const peakKwh = annualKwh * 0.25;
    const flatKwh = Math.max(0, annualKwh - valleyKwh - peakKwh);

    const pvpcEnergy =
      peakKwh * (pvpcAvgPrice * 1.38) +
      flatKwh * pvpcAvgPrice +
      valleyKwh * (pvpcAvgPrice * 0.65);

    const fixedEnergy = annualKwh * fixedPrice24h;

    // Impuesto eléctrico (~5.11%) + IVA (21%) simplificado como factor 1.27
    const pvpcAnnualTotal = (pvpcEnergy + annualPowerCost) * 1.27;
    const fixedAnnualTotal = (fixedEnergy + annualPowerCost) * 1.27;
    const annualSavings = Math.abs(pvpcAnnualTotal - fixedAnnualTotal);
    const winner = fixedAnnualTotal < pvpcAnnualTotal ? 'Tarifa Fija 24h' : 'Tarifa PVPC';

    return {
      pvpcAnnualTotal,
      fixedAnnualTotal,
      annualSavings,
      winner,
      bestAnnual: Math.min(pvpcAnnualTotal, fixedAnnualTotal),
      annualPowerWithTax: annualPowerCost * 1.27,
      bestEnergyWithTax: Math.min(pvpcEnergy, fixedEnergy) * 1.27,
    };
  }, [powerKw, monthlyKwh, valleSharePct, pvpcAvgPrice, fixedPrice24h]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-6 space-y-5 editorial-card p-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="luz-kw" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Potencia contratada (kW)
            </label>
            <input
              id="luz-kw"
              type="number"
              step={0.1}
              min={2.3}
              max={15}
              value={powerKw}
              onChange={(e) => setPowerKw(Number(e.target.value) || 4.6)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="luz-kwh" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Consumo mensual (kWh)
            </label>
            <input
              id="luz-kwh"
              type="number"
              step={10}
              min={50}
              max={2000}
              value={monthlyKwh}
              onChange={(e) => setMonthlyKwh(Number(e.target.value) || 290)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm font-semibold text-[#14181F] mb-2">
            <label htmlFor="luz-valle">% de consumo en horario Valle (noches/fines de semana)</label>
            <span className="font-mono text-[#1B4D3E] font-semibold">{valleSharePct}%</span>
          </div>
          <input
            id="luz-valle"
            type="range"
            min={15}
            max={75}
            step={5}
            value={valleSharePct}
            onChange={(e) => setValleSharePct(Number(e.target.value))}
            className="w-full accent-[#1B4D3E]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="luz-pvpc" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Precio medio PVPC (€/kWh)
            </label>
            <input
              id="luz-pvpc"
              type="number"
              step={0.005}
              value={pvpcAvgPrice}
              onChange={(e) => setPvpcAvgPrice(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="luz-fija" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Oferta Tarifa Fija 24h (€/kWh)
            </label>
            <input
              id="luz-fija"
              type="number"
              step={0.005}
              value={fixedPrice24h}
              onChange={(e) => setFixedPrice24h(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div
        data-result-panel="true"
        className="lg:col-span-6 editorial-card border-t-4 border-t-[#1B4D3E] p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DA] pb-5">
          <div>
            <p data-primary-label="true" className="text-xs font-semibold uppercase tracking-wider text-[#1B4D3E]">
              Ahorro anual cambiando a {result.winner}
            </p>
            <p data-primary-value="true" className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#1B4D3E] mt-1">
              {formatCurrency(result.annualSavings)} / año
            </p>
            <p className="text-xs text-[#4B5563] mt-1">
              Factura estimada óptima: <span className="font-mono font-semibold text-[#14181F]">{formatCurrency(result.bestAnnual / 12)} / mes</span> (impuestos incl.)
            </p>
          </div>
        </div>

        <BreakdownBar
          title="Peso de potencia vs. consumo en tu factura anual"
          segments={[
            { label: 'Término de consumo', value: result.bestEnergyWithTax, color: 'bg-[#1B4D3E]' },
            { label: 'Término de potencia fijo', value: result.annualPowerWithTax, color: 'bg-[#C87A19]' },
          ]}
          formatValue={formatCurrency}
        />

        <ComparisonBars
          title="Coste eléctrico anual total estimado"
          items={[
            { label: 'Tarifa PVPC (indexada 2.0TD)', value: result.pvpcAnnualTotal, color: 'bg-[#C87A19]' },
            { label: 'Tarifa Fija 24h mercado libre', value: result.fixedAnnualTotal, color: 'bg-[#1B4D3E]' },
          ]}
          formatValue={formatCurrency}
        />
      </div>
    </div>
  );
}
