import React, { useState, useMemo, useEffect } from 'react';
import { formatCurrency } from '../../utils/formatters';
import BreakdownBar from '../charts/BreakdownBar';

export default function VirtualBatteryEsCalculator() {
  const [monthlySurplusKwh, setMonthlySurplusKwh] = useState(240);
  const [compensationPrice, setCompensationPrice] = useState(0.085);
  const [energyTermEuro, setEnergyTermEuro] = useState(14);
  const [fixedPowerAndTaxesEuro, setFixedPowerAndTaxesEuro] = useState(18);
  const [virtualBatteryFee, setVirtualBatteryFee] = useState(2.5);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('monto')) {
      const m = Number(params.get('monto'));
      if (m > 0) setMonthlySurplusKwh(m);
    }
  }, []);

  const result = useMemo(() => {
    const totalSurplusValue = monthlySurplusKwh * compensationPrice;
    // Compensación tradicional limitada al término de energía
    const compensatedStandard = Math.min(totalSurplusValue, energyTermEuro);
    const lostWithoutVb = Math.max(0, totalSurplusValue - energyTermEuro);

    // Con Batería Virtual, el excedente sobrante descuenta término fijo / próximas facturas
    const appliedToFixed = Math.min(lostWithoutVb, fixedPowerAndTaxesEuro);
    const savedInWalletMonthly = Math.max(0, lostWithoutVb - appliedToFixed);
    const finalBillWithVb = Math.max(0, energyTermEuro + fixedPowerAndTaxesEuro - totalSurplusValue) + virtualBatteryFee;
    const annualExtraSaved = (appliedToFixed + savedInWalletMonthly - virtualBatteryFee) * 12;

    return {
      totalSurplusValue,
      compensatedStandard,
      appliedToFixed,
      savedInWalletMonthly,
      finalBillWithVb,
      annualExtraSaved: Math.max(0, annualExtraSaved),
    };
  }, [monthlySurplusKwh, compensationPrice, energyTermEuro, fixedPowerAndTaxesEuro, virtualBatteryFee]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-6 space-y-5 editorial-card p-6">
        <div>
          <div className="flex justify-between text-sm font-semibold text-[#14181F] mb-2">
            <label htmlFor="vb-kwh">Excedentes vertidos a la red al mes (kWh)</label>
            <span className="font-mono text-[#1B4D3E] font-semibold">{monthlySurplusKwh} kWh</span>
          </div>
          <input
            id="vb-kwh"
            type="range"
            min={50}
            max={800}
            step={10}
            value={monthlySurplusKwh}
            onChange={(e) => setMonthlySurplusKwh(Number(e.target.value))}
            className="w-full accent-[#1B4D3E]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="vb-price" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Precio excedentes (€/kWh)
            </label>
            <input
              id="vb-price"
              type="number"
              step={0.005}
              value={compensationPrice}
              onChange={(e) => setCompensationPrice(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="vb-fee" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Cuota Batería Virtual (€/mes)
            </label>
            <input
              id="vb-fee"
              type="number"
              step={0.5}
              value={virtualBatteryFee}
              onChange={(e) => setVirtualBatteryFee(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="vb-en" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Término de energía nocturno (€/mes)
            </label>
            <input
              id="vb-en"
              type="number"
              step={1}
              value={energyTermEuro}
              onChange={(e) => setEnergyTermEuro(Number(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="vb-fix" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Potencia + peajes fijos (€/mes)
            </label>
            <input
              id="vb-fix"
              type="number"
              step={1}
              value={fixedPowerAndTaxesEuro}
              onChange={(e) => setFixedPowerAndTaxesEuro(Number(e.target.value) || 0)}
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
              Factura mensual estimada con Batería Virtual
            </p>
            <p data-primary-value="true" className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#1B4D3E] mt-1">
              {formatCurrency(result.finalBillWithVb)} / mes
            </p>
            <p className="text-xs text-[#4B5563] mt-1">
              Valor total de tus excedentes: <span className="font-mono font-semibold text-[#14181F]">{formatCurrency(result.totalSurplusValue)} / mes</span>
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-[#FDF6EC] border border-[#F3DFC4] text-[#C87A19] font-mono text-xs font-semibold shrink-0">
            +{formatCurrency(result.annualExtraSaved)} / año vs. sin BV
          </span>
        </div>

        <BreakdownBar
          title="Destino de tus excedentes mensuales"
          segments={[
            { label: 'Compensa término energía', value: result.compensatedStandard, color: 'bg-[#1B4D3E]' },
            { label: 'Descuenta potencia (BV)', value: result.appliedToFixed, color: 'bg-[#C87A19]' },
            { label: 'Hucha acumulada mes', value: result.savedInWalletMonthly, color: 'bg-[#64748B]' },
          ]}
          formatValue={formatCurrency}
        />
      </div>
    </div>
  );
}
