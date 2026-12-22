import React, { useState, useMemo, useEffect } from 'react';
import { formatCurrency, formatCurrencyCompact, formatNumber } from '../../utils/formatters';
import BreakdownBar, { ComparisonBars } from '../charts/BreakdownBar';
import EvolutionChart from './EvolutionChart';

export default function EvVsGasolineEsCalculator() {
  const [annualKm, setAnnualKm] = useState(15000);
  const [kwhPrice, setKwhPrice] = useState(0.11);
  const [fuelPrice, setFuelPrice] = useState(1.58);
  const [evPrice, setEvPrice] = useState(34000);
  const [gasPrice, setGasPrice] = useState(26500);
  const [wallboxCost, setWallboxCost] = useState(1200);
  const [applyIrpf15, setApplyIrpf15] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('monto')) {
      const m = Number(params.get('monto'));
      if (m > 0) setEvPrice(m);
    }
  }, []);

  const result = useMemo(() => {
    // Consumos medios: EV 16.5 kWh/100km, Gasolina/Híbrido 6.2 L/100km
    const evCost100 = 16.5 * kwhPrice;
    const gasCost100 = 6.2 * fuelPrice;

    const evAnnualEnergy = (annualKm / 100) * evCost100;
    const gasAnnualEnergy = (annualKm / 100) * gasCost100;
    // Mantenimiento anual estimado: EV ~180 € vs Gasolina ~420 €
    const annualSavings = (gasAnnualEnergy + 420) - (evAnnualEnergy + 180);

    const irpfEv = applyIrpf15 ? Math.min(evPrice * 0.15, 3000) : 0;
    const irpfWallbox = applyIrpf15 ? Math.min(wallboxCost * 0.15, 600) : 0;
    const netEvTotal = evPrice + wallboxCost - irpfEv - irpfWallbox;

    const upfrontDiff = Math.max(0, netEvTotal - gasPrice);
    const breakEvenYears = annualSavings > 0 ? upfrontDiff / annualSavings : 0;

    return {
      evCost100,
      gasCost100,
      evAnnualEnergy,
      gasAnnualEnergy,
      annualSavings,
      irpfEv,
      irpfWallbox,
      netEvTotal,
      upfrontDiff,
      breakEvenYears,
    };
  }, [annualKm, kwhPrice, fuelPrice, evPrice, gasPrice, wallboxCost, applyIrpf15]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-6 space-y-5 editorial-card p-6">
        <div>
          <div className="flex justify-between text-sm font-semibold text-[#14181F] mb-2">
            <label htmlFor="ev-km">Kilómetros recorridos al año</label>
            <span className="font-mono text-[#1B4D3E] font-semibold">{formatNumber(annualKm)} km</span>
          </div>
          <input
            id="ev-km"
            type="range"
            min={5000}
            max={45000}
            step={1000}
            value={annualKm}
            onChange={(e) => setAnnualKm(Number(e.target.value))}
            className="w-full accent-[#1B4D3E]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="ev-kwh" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Precio carga doméstica (€/kWh)
            </label>
            <input
              id="ev-kwh"
              type="number"
              step={0.01}
              value={kwhPrice}
              onChange={(e) => setKwhPrice(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="ev-fuel" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Precio gasolina 95 (€/L)
            </label>
            <input
              id="ev-fuel"
              type="number"
              step={0.02}
              value={fuelPrice}
              onChange={(e) => setFuelPrice(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="ev-price" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Precio coche eléctrico (€)
            </label>
            <input
              id="ev-price"
              type="number"
              step={500}
              value={evPrice}
              onChange={(e) => setEvPrice(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="gas-price" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Precio coche gasolina / híbrido (€)
            </label>
            <input
              id="gas-price"
              type="number"
              step={500}
              value={gasPrice}
              onChange={(e) => setGasPrice(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <div>
            <label htmlFor="wb-cost" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Coste cargador Wallbox (€)
            </label>
            <input
              id="wb-cost"
              type="number"
              step={100}
              value={wallboxCost}
              onChange={(e) => setWallboxCost(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F1EFEA] border border-[#E5E2DA] cursor-pointer text-xs font-semibold text-[#4B5563] mt-4 sm:mt-0">
            <input
              type="checkbox"
              checked={applyIrpf15}
              onChange={(e) => setApplyIrpf15(e.target.checked)}
              className="w-4 h-4 accent-[#1B4D3E]"
            />
            Aplicar deducción IRPF 15% (coche + punto recarga)
          </label>
        </div>
      </div>

      <div
        data-result-panel="true"
        className="lg:col-span-6 editorial-card border-t-4 border-t-[#1B4D3E] p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DA] pb-5">
          <div>
            <p data-primary-label="true" className="text-xs font-semibold uppercase tracking-wider text-[#1B4D3E]">
              Ahorro anual en energía y mantenimiento
            </p>
            <p data-primary-value="true" className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#1B4D3E] mt-1">
              {formatCurrency(result.annualSavings)} / año
            </p>
            <p className="text-xs text-[#4B5563] mt-1">
              Deducción IRPF aplicada: <span className="font-mono font-semibold text-[#14181F]">{formatCurrencyCompact(result.irpfEv + result.irpfWallbox)}</span>
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-[#FDF6EC] border border-[#F3DFC4] text-[#C87A19] font-mono text-xs font-semibold shrink-0">
            Equilibrio: {result.breakEvenYears.toFixed(1)} años
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="bg-[#F1EFEA] rounded-xl p-3.5 border border-[#E5E2DA]">
            <span className="text-xs text-[#4B5563] block">Coste cada 100 km (Eléctrico)</span>
            <strong className="font-mono text-lg font-semibold text-[#1B4D3E] tabular-nums">{formatCurrency(result.evCost100)}</strong>
          </div>
          <div className="bg-[#F1EFEA] rounded-xl p-3.5 border border-[#E5E2DA]">
            <span className="text-xs text-[#4B5563] block">Coste cada 100 km (Gasolina)</span>
            <strong className="font-mono text-lg font-semibold text-[#C87A19] tabular-nums">{formatCurrency(result.gasCost100)}</strong>
          </div>
        </div>

        <BreakdownBar
          title="Desglose de adquisición neta del vehículo eléctrico"
          segments={[
            { label: 'Vehículo neto', value: evPrice - result.irpfEv, color: 'bg-[#1B4D3E]' },
            { label: 'Wallbox neto', value: wallboxCost - result.irpfWallbox, color: 'bg-[#C87A19]' },
            { label: 'Ahorro IRPF 15%', value: result.irpfEv + result.irpfWallbox, color: 'bg-[#64748B]' },
          ]}
          formatValue={formatCurrencyCompact}
        />

        <ComparisonBars
          title="Gasto anual en combustible / electricidad"
          items={[
            { label: 'Coche Eléctrico en casa', value: result.evAnnualEnergy, color: 'bg-[#1B4D3E]' },
            { label: 'Coche Gasolina / Híbrido', value: result.gasAnnualEnergy, color: 'bg-[#C87A19]' },
          ]}
          formatValue={formatCurrency}
        />
      </div>

      <div className="lg:col-span-12">
        <EvolutionChart
          title={`Punto de equilibrio (Break-Even: ${result.breakEvenYears > 0 ? result.breakEvenYears.toFixed(1) + ' años' : 'inmediato'})`}
          principalLabel="Sobrecoste inicial recuperado"
          interestLabel="Ahorro neto acumulado"
          principalColor="#C87A19"
          interestColor="#1B4D3E"
          formatValue={formatCurrencyCompact}
          data={[1, 2, 3, 4, 5, 6, 8, 10].map((y) => {
            const cumSavings = Math.max(0, result.annualSavings * y);
            return {
              label: `Año ${y}`,
              principal: Math.min(cumSavings, result.upfrontDiff),
              interest: Math.max(0, cumSavings - result.upfrontDiff),
            };
          })}
        />
      </div>
    </div>
  );
}
