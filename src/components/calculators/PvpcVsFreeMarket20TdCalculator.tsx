import React, { useEffect, useMemo, useState } from 'react';
import energyData from '../../data/es-energy-2026.json';
import { formatCurrency, formatNumber, formatPercent } from '../../utils/formatters';
import BreakdownBar, { ComparisonBars } from '../charts/BreakdownBar';
import ReportExportButtons from './ReportExportButtons';
import type { ClientReportPayload } from '../../utils/clientReportExport';

type InputMode = 'profile' | 'direct_kwh';

interface BillBreakdown {
  id: 'pvpc' | 'fixed24' | 'free3p';
  label: string;
  powerP1Monthly: number;
  powerP2Monthly: number;
  powerTotalMonthly: number;
  energyP1Monthly: number;
  energyP2Monthly: number;
  energyP3Monthly: number;
  energyTotalMonthly: number;
  bonoSocialMonthly: number;
  electricTaxMonthly: number;
  meterRentalMonthly: number;
  taxBaseIvaMonthly: number;
  ivaMonthly: number;
  totalMonthly: number;
  totalAnnual: number;
}

const PROFILES = energyData.tariff20TD.consumptionProfiles;
const DEFAULTS = energyData.tariff20TD;

export default function PvpcVsFreeMarket20TdCalculator() {
  const [powerP1Kw, setPowerP1Kw] = useState<number>(4.6);
  const [powerP2Kw, setPowerP2Kw] = useState<number>(4.6);
  const [inputMode, setInputMode] = useState<InputMode>('profile');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('teletrabajo');
  const [totalMonthlyKwh, setTotalMonthlyKwh] = useState<number>(310);

  // Porcentajes editables cuando está en modo perfil
  const [shareP1, setShareP1] = useState<number>(32);
  const [shareP2, setShareP2] = useState<number>(33);
  const [shareP3, setShareP3] = useState<number>(35);

  // kWh directos cuando el usuario introduce su factura exacta
  const [directKwhP1, setDirectKwhP1] = useState<number>(99);
  const [directKwhP2, setDirectKwhP2] = useState<number>(102);
  const [directKwhP3, setDirectKwhP3] = useState<number>(109);

  // Precios editables (€/kWh)
  const [pvpcP1, setPvpcP1] = useState<number>(DEFAULTS.referenceEnergyPricesEurPerKwh.pvpc.p1Punta);
  const [pvpcP2, setPvpcP2] = useState<number>(DEFAULTS.referenceEnergyPricesEurPerKwh.pvpc.p2Llano);
  const [pvpcP3, setPvpcP3] = useState<number>(DEFAULTS.referenceEnergyPricesEurPerKwh.pvpc.p3Valle);

  const [fixed24Rate, setFixed24Rate] = useState<number>(
    DEFAULTS.referenceEnergyPricesEurPerKwh.freeFixed24h.singleRate
  );

  const [free3P1, setFree3P1] = useState<number>(
    DEFAULTS.referenceEnergyPricesEurPerKwh.freeThreePeriods.p1Punta
  );
  const [free3P2, setFree3P2] = useState<number>(
    DEFAULTS.referenceEnergyPricesEurPerKwh.freeThreePeriods.p2Llano
  );
  const [free3P3, setFree3P3] = useState<number>(
    DEFAULTS.referenceEnergyPricesEurPerKwh.freeThreePeriods.p3Valle
  );

  // Parámetros fiscales configurables (IVA 21% península o 0%/10%/IGIC)
  const [ivaPct, setIvaPct] = useState<number>(DEFAULTS.taxesAndRegulatedFees.ivaRate * 100);
  const [meterRentalMonthly, setMeterRentalMonthly] = useState<number>(
    DEFAULTS.taxesAndRegulatedFees.meterRentalEurPerMonth
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const kwh = Number(params.get('kwh') || params.get('monto'));
    if (Number.isFinite(kwh) && kwh >= 30 && kwh <= 4000) {
      setTotalMonthlyKwh(kwh);
    }
    const p1 = Number(params.get('p1'));
    if (Number.isFinite(p1) && p1 >= 1.15 && p1 <= 15) {
      setPowerP1Kw(p1);
      setPowerP2Kw(p1);
    }
    const prof = params.get('perfil');
    if (prof) {
      const found = PROFILES.find((p) => p.id === prof);
      if (found) {
        setSelectedProfileId(found.id);
        setShareP1(found.shareP1Pct);
        setShareP2(found.shareP2Pct);
        setShareP3(found.shareP3Pct);
      }
    }
  }, []);

  const handleSelectProfile = (profileId: string) => {
    setSelectedProfileId(profileId);
    const found = PROFILES.find((p) => p.id === profileId);
    if (found) {
      setShareP1(found.shareP1Pct);
      setShareP2(found.shareP2Pct);
      setShareP3(found.shareP3Pct);
    }
  };

  const sim = useMemo(() => {
    const p1Kw = Math.min(15, Math.max(1.15, Number.isFinite(powerP1Kw) ? powerP1Kw : 4.6));
    const p2Kw = Math.min(15, Math.max(1.15, Number.isFinite(powerP2Kw) ? powerP2Kw : p1Kw));

    let kwhP1 = 0;
    let kwhP2 = 0;
    let kwhP3 = 0;

    if (inputMode === 'profile') {
      const tot = Math.max(10, Number.isFinite(totalMonthlyKwh) ? totalMonthlyKwh : 310);
      const sumShares = Math.max(1, shareP1 + shareP2 + shareP3);
      kwhP1 = tot * (Math.max(0, shareP1) / sumShares);
      kwhP2 = tot * (Math.max(0, shareP2) / sumShares);
      kwhP3 = tot * (Math.max(0, shareP3) / sumShares);
    } else {
      kwhP1 = Math.max(0, Number.isFinite(directKwhP1) ? directKwhP1 : 0);
      kwhP2 = Math.max(0, Number.isFinite(directKwhP2) ? directKwhP2 : 0);
      kwhP3 = Math.max(0, Number.isFinite(directKwhP3) ? directKwhP3 : 0);
    }

    const totalKwhMonth = kwhP1 + kwhP2 + kwhP3;
    const ieeRate = DEFAULTS.taxesAndRegulatedFees.electricitySpecialTaxRate; // 0.051127
    const bonoSocialMonth = DEFAULTS.taxesAndRegulatedFees.bonoSocialFinancingEurPerMonth;
    const meterMonth = Math.max(0, Number.isFinite(meterRentalMonthly) ? meterRentalMonthly : 0.81);
    const ivaRate = Math.max(0, Number.isFinite(ivaPct) ? ivaPct : 21) / 100;

    const buildBill = (
      id: BillBreakdown['id'],
      label: string,
      powP1YearRate: number,
      powP2YearRate: number,
      rateE1: number,
      rateE2: number,
      rateE3: number
    ): BillBreakdown => {
      const powerP1Monthly = (p1Kw * powP1YearRate) / 12;
      const powerP2Monthly = (p2Kw * powP2YearRate) / 12;
      const powerTotalMonthly = powerP1Monthly + powerP2Monthly;

      const energyP1Monthly = kwhP1 * Math.max(0, rateE1);
      const energyP2Monthly = kwhP2 * Math.max(0, rateE2);
      const energyP3Monthly = kwhP3 * Math.max(0, rateE3);
      const energyTotalMonthly = energyP1Monthly + energyP2Monthly + energyP3Monthly;

      const subtotalEnergyPower = powerTotalMonthly + energyTotalMonthly + bonoSocialMonth;
      // IEE 5,1127% con mínimo legal residencial de 0,5 €/MWh (0,0005 €/kWh)
      const electricTaxMonthly = Math.max(subtotalEnergyPower * ieeRate, totalKwhMonth * 0.0005);
      const taxBaseIvaMonthly = subtotalEnergyPower + electricTaxMonthly + meterMonth;
      const ivaMonthly = taxBaseIvaMonthly * ivaRate;
      const totalMonthly = taxBaseIvaMonthly + ivaMonthly;

      return {
        id,
        label,
        powerP1Monthly,
        powerP2Monthly,
        powerTotalMonthly,
        energyP1Monthly,
        energyP2Monthly,
        energyP3Monthly,
        energyTotalMonthly,
        bonoSocialMonthly: bonoSocialMonth,
        electricTaxMonthly,
        meterRentalMonthly: meterMonth,
        taxBaseIvaMonthly,
        ivaMonthly,
        totalMonthly,
        totalAnnual: totalMonthly * 12,
      };
    };

    const pvpcBill = buildBill(
      'pvpc',
      'PVPC Regulada (2.0TD)',
      DEFAULTS.powerPeriods.P1.pvpcEurPerKwYear,
      DEFAULTS.powerPeriods.P2.pvpcEurPerKwYear,
      pvpcP1,
      pvpcP2,
      pvpcP3
    );

    const fixed24Bill = buildBill(
      'fixed24',
      'Mercado Libre Fija 24h',
      DEFAULTS.powerPeriods.P1.freeMarketRefEurPerKwYear,
      DEFAULTS.powerPeriods.P2.freeMarketRefEurPerKwYear,
      fixed24Rate,
      fixed24Rate,
      fixed24Rate
    );

    const free3pBill = buildBill(
      'free3p',
      'Mercado Libre 3 Tramos',
      DEFAULTS.powerPeriods.P1.freeMarketRefEurPerKwYear,
      DEFAULTS.powerPeriods.P2.freeMarketRefEurPerKwYear,
      free3P1,
      free3P2,
      free3P3
    );

    const allBills = [pvpcBill, fixed24Bill, free3pBill].sort(
      (a, b) => a.totalAnnual - b.totalAnnual
    );
    const bestBill = allBills[0];
    const worstBill = allBills[allBills.length - 1];
    const bestFreeBill =
      fixed24Bill.totalAnnual <= free3pBill.totalAnnual ? fixed24Bill : free3pBill;

    const savingsVsWorstAnnual = Math.max(0, worstBill.totalAnnual - bestBill.totalAnnual);
    const diffPvpcVsBestFreeAnnual = pvpcBill.totalAnnual - bestFreeBill.totalAnnual;

    return {
      p1Kw,
      p2Kw,
      kwhP1,
      kwhP2,
      kwhP3,
      totalKwhMonth,
      ivaRate,
      pvpcBill,
      fixed24Bill,
      free3pBill,
      bestBill,
      worstBill,
      bestFreeBill,
      savingsVsWorstAnnual,
      diffPvpcVsBestFreeAnnual,
    };
  }, [
    powerP1Kw,
    powerP2Kw,
    inputMode,
    totalMonthlyKwh,
    shareP1,
    shareP2,
    shareP3,
    directKwhP1,
    directKwhP2,
    directKwhP3,
    pvpcP1,
    pvpcP2,
    pvpcP3,
    fixed24Rate,
    free3P1,
    free3P2,
    free3P3,
    ivaPct,
    meterRentalMonthly,
  ]);

  const buildReportPayload = (): ClientReportPayload => {
    const verdict =
      sim.diffPvpcVsBestFreeAnnual > 2
        ? `Pasarte a ${sim.bestFreeBill.label} te ahorra ${formatCurrency(sim.diffPvpcVsBestFreeAnnual)} al año frente a la tarifa regulada PVPC.`
        : sim.diffPvpcVsBestFreeAnnual < -2
          ? `Mantenerte en la tarifa regulada PVPC te ahorra ${formatCurrency(Math.abs(sim.diffPvpcVsBestFreeAnnual))} al año frente a la mejor oferta libre configurada.`
          : 'Empate técnico anual entre PVPC y Mercado Libre con los precios actuales.';

    return {
      filenameBase: 'comparativa-pvpc-vs-mercado-libre-20td',
      reportTitle: 'Comparativa Factura de Luz 2.0TD: PVPC vs. Mercado Libre (2026)',
      reportSubtitle: `Potencia P1: ${formatNumber(sim.p1Kw)} kW / P2: ${formatNumber(sim.p2Kw)} kW | Consumo: ${formatNumber(sim.totalKwhMonth)} kWh/mes`,
      parameters: [
        {
          label: 'Potencia Contratada (P1 / P2)',
          value: `${formatNumber(sim.p1Kw)} kW / ${formatNumber(sim.p2Kw)} kW`,
        },
        { label: 'Consumo Mensual Total', value: `${formatNumber(sim.totalKwhMonth)} kWh/mes` },
        {
          label: 'Reparto P1 / P2 / P3 (kWh)',
          value: `${Math.round(sim.kwhP1)} / ${Math.round(sim.kwhP2)} / ${Math.round(sim.kwhP3)} kWh`,
        },
        {
          label: 'Precios PVPC (P1 / P2 / P3)',
          value: `${pvpcP1.toFixed(3)} / ${pvpcP2.toFixed(3)} / ${pvpcP3.toFixed(3)} €/kWh`,
        },
        { label: 'Precio Libre Fija 24h', value: `${fixed24Rate.toFixed(3)} €/kWh` },
        {
          label: 'Precios Libre 3P (P1/P2/P3)',
          value: `${free3P1.toFixed(3)} / ${free3P2.toFixed(3)} / ${free3P3.toFixed(3)} €/kWh`,
        },
        { label: 'IVA + IEE Eléctrico', value: `${formatPercent(ivaPct)} + 5,1127%` },
      ],
      highlights: [
        { label: 'Tarifa Más Económica', value: sim.bestBill.label },
        { label: 'Factura Mensual Óptima', value: `${formatCurrency(sim.bestBill.totalMonthly)}/mes` },
        { label: 'Gasto Anual Óptimo', value: `${formatCurrency(sim.bestBill.totalAnnual)}/año` },
        {
          label: 'Ahorro Máximo Anual Detectado',
          value: `${formatCurrency(sim.savingsVsWorstAnnual)}/año`,
        },
        {
          label: 'Diferencia PVPC vs. Mejor Libre',
          value: `${formatCurrency(Math.abs(sim.diffPvpcVsBestFreeAnnual))}/año`,
        },
      ],
      tables: [
        {
          heading: 'Desglose Mensual y Anual por Conceptos de Factura 2.0TD (EUR)',
          headers: ['Concepto Factura', 'PVPC Regulada', 'Libre Fija 24h', 'Libre 3 Tramos'],
          rows: [
            [
              'Término de Potencia (P1 + P2)',
              formatCurrency(sim.pvpcBill.powerTotalMonthly),
              formatCurrency(sim.fixed24Bill.powerTotalMonthly),
              formatCurrency(sim.free3pBill.powerTotalMonthly),
            ],
            [
              `Energía Punta P1 (${Math.round(sim.kwhP1)} kWh)`,
              formatCurrency(sim.pvpcBill.energyP1Monthly),
              formatCurrency(sim.fixed24Bill.energyP1Monthly),
              formatCurrency(sim.free3pBill.energyP1Monthly),
            ],
            [
              `Energía Llano P2 (${Math.round(sim.kwhP2)} kWh)`,
              formatCurrency(sim.pvpcBill.energyP2Monthly),
              formatCurrency(sim.fixed24Bill.energyP2Monthly),
              formatCurrency(sim.free3pBill.energyP2Monthly),
            ],
            [
              `Energía Valle P3 (${Math.round(sim.kwhP3)} kWh)`,
              formatCurrency(sim.pvpcBill.energyP3Monthly),
              formatCurrency(sim.fixed24Bill.energyP3Monthly),
              formatCurrency(sim.free3pBill.energyP3Monthly),
            ],
            [
              'Impuesto Eléctrico (5,1127%)',
              formatCurrency(sim.pvpcBill.electricTaxMonthly),
              formatCurrency(sim.fixed24Bill.electricTaxMonthly),
              formatCurrency(sim.free3pBill.electricTaxMonthly),
            ],
            [
              'Contador + Financiación Bono Social',
              formatCurrency(sim.pvpcBill.meterRentalMonthly + sim.pvpcBill.bonoSocialMonthly),
              formatCurrency(sim.fixed24Bill.meterRentalMonthly + sim.fixed24Bill.bonoSocialMonthly),
              formatCurrency(sim.free3pBill.meterRentalMonthly + sim.free3pBill.bonoSocialMonthly),
            ],
            [
              `IVA (${formatPercent(ivaPct)})`,
              formatCurrency(sim.pvpcBill.ivaMonthly),
              formatCurrency(sim.fixed24Bill.ivaMonthly),
              formatCurrency(sim.free3pBill.ivaMonthly),
            ],
            [
              'TOTAL FACTURA MENSUAL',
              formatCurrency(sim.pvpcBill.totalMonthly),
              formatCurrency(sim.fixed24Bill.totalMonthly),
              formatCurrency(sim.free3pBill.totalMonthly),
            ],
            [
              'TOTAL ANUAL ESTIMADO (12 MESES)',
              formatCurrency(sim.pvpcBill.totalAnnual),
              formatCurrency(sim.fixed24Bill.totalAnnual),
              formatCurrency(sim.free3pBill.totalAnnual),
            ],
          ],
        },
      ],
      verdictNote: verdict,
    };
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* COLUMNA IZQUIERDA: INPUTS */}
        <div className="lg:col-span-5 space-y-5 editorial-card p-6">
          <div className="border-b border-[#E5E2DA] pb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
              1. Potencia Contratada 2.0TD (Hasta 15 kW)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="t20-p1" className="block text-xs font-semibold text-[#14181F] mb-1">
                Potencia Punta P1 (kW)
              </label>
              <input
                id="t20-p1"
                type="number"
                min={1.15}
                max={15}
                step={0.15}
                value={powerP1Kw}
                onChange={(e) => setPowerP1Kw(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] tabular-nums focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="t20-p2" className="block text-xs font-semibold text-[#14181F] mb-1">
                Potencia Valle P2 (kW)
              </label>
              <input
                id="t20-p2"
                type="number"
                min={1.15}
                max={15}
                step={0.15}
                value={powerP2Kw}
                onChange={(e) => setPowerP2Kw(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] tabular-nums focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#E5E2DA] pt-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
                2. Consumo Mensual por Tramos Horarios
              </span>
              <div className="inline-flex rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setInputMode('profile')}
                  className={`cursor-pointer rounded-md px-2 py-1 transition ${
                    inputMode === 'profile' ? 'bg-[#1B4D3E] text-white' : 'text-[#4B5563]'
                  }`}
                >
                  Perfiles
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('direct_kwh')}
                  className={`cursor-pointer rounded-md px-2 py-1 transition ${
                    inputMode === 'direct_kwh' ? 'bg-[#1B4D3E] text-white' : 'text-[#4B5563]'
                  }`}
                >
                  kWh directos
                </button>
              </div>
            </div>

            {inputMode === 'profile' ? (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#14181F] mb-1">
                    <label htmlFor="t20-total-kwh">Consumo mensual total (kWh/mes)</label>
                    <span className="font-mono font-semibold text-[#1B4D3E] tabular-nums">
                      {formatNumber(sim.totalKwhMonth)} kWh
                    </span>
                  </div>
                  <input
                    id="t20-total-kwh"
                    type="number"
                    min={30}
                    max={3000}
                    step={10}
                    value={totalMonthlyKwh}
                    onChange={(e) => setTotalMonthlyKwh(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] tabular-nums mb-1.5 focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
                  />
                  <input
                    type="range"
                    min={60}
                    max={1200}
                    step={10}
                    value={Math.min(1200, Math.max(60, totalMonthlyKwh || 60))}
                    onChange={(e) => setTotalMonthlyKwh(Number(e.target.value))}
                    className="w-full accent-[#1B4D3E]"
                    aria-label="Deslizador de consumo mensual total"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#14181F] mb-1.5">
                    Hábito de consumo rápido (editable):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {PROFILES.map((prof) => (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => handleSelectProfile(prof.id)}
                        className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left transition ${
                          selectedProfileId === prof.id
                            ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                            : 'border-[#E5E2DA] bg-[#F1EFEA] text-[#14181F] hover:border-[#1B4D3E]'
                        }`}
                      >
                        <span className="block text-[11px] font-bold">{prof.label}</span>
                        <span className={`block font-mono text-[10px] tabular-nums ${selectedProfileId === prof.id ? 'text-[#F3DFC4]' : 'text-[#4B5563]'}`}>
                          {prof.shareP1Pct}/{prof.shareP2Pct}/{prof.shareP3Pct}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="t20-sh1" className="block text-[11px] font-semibold text-rose-700">
                      % Punta P1
                    </label>
                    <input
                      id="t20-sh1"
                      type="number"
                      min={0}
                      max={100}
                      value={shareP1}
                      onChange={(e) => setShareP1(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="t20-sh2" className="block text-[11px] font-semibold text-[#C87A19]">
                      % Llano P2
                    </label>
                    <input
                      id="t20-sh2"
                      type="number"
                      min={0}
                      max={100}
                      value={shareP2}
                      onChange={(e) => setShareP2(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="t20-sh3" className="block text-[11px] font-semibold text-[#1B4D3E]">
                      % Valle P3
                    </label>
                    <input
                      id="t20-sh3"
                      type="number"
                      min={0}
                      max={100}
                      value={shareP3}
                      onChange={(e) => setShareP3(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-[#4B5563]">
                  Introduce los kWh exactos que figuran en tu última factura mensual:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="t20-kwh1" className="block text-[11px] font-semibold text-rose-700">
                      Punta P1 (kWh)
                    </label>
                    <input
                      id="t20-kwh1"
                      type="number"
                      min={0}
                      max={2000}
                      value={directKwhP1}
                      onChange={(e) => setDirectKwhP1(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] px-2.5 py-2 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="t20-kwh2" className="block text-[11px] font-semibold text-[#C87A19]">
                      Llano P2 (kWh)
                    </label>
                    <input
                      id="t20-kwh2"
                      type="number"
                      min={0}
                      max={2000}
                      value={directKwhP2}
                      onChange={(e) => setDirectKwhP2(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] px-2.5 py-2 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="t20-kwh3" className="block text-[11px] font-semibold text-[#1B4D3E]">
                      Valle P3 (kWh)
                    </label>
                    <input
                      id="t20-kwh3"
                      type="number"
                      min={0}
                      max={2000}
                      value={directKwhP3}
                      onChange={(e) => setDirectKwhP3(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] px-2.5 py-2 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-[#E5E2DA] pt-4 space-y-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
              3. Precios de Energía Comparados (€/kWh sin imp.)
            </span>

            <div className="rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] p-3">
              <p className="text-xs font-semibold text-[#14181F] mb-2">
                Tarifa Regulada PVPC (P1 / P2 / P3 €/kWh)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  step={0.005}
                  min={0.01}
                  max={1}
                  value={pvpcP1}
                  onChange={(e) => setPvpcP1(Number(e.target.value))}
                  aria-label="Precio PVPC Punta P1"
                  className="rounded-lg border border-[#E5E2DA] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
                <input
                  type="number"
                  step={0.005}
                  min={0.01}
                  max={1}
                  value={pvpcP2}
                  onChange={(e) => setPvpcP2(Number(e.target.value))}
                  aria-label="Precio PVPC Llano P2"
                  className="rounded-lg border border-[#E5E2DA] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
                <input
                  type="number"
                  step={0.005}
                  min={0.01}
                  max={1}
                  value={pvpcP3}
                  onChange={(e) => setPvpcP3(Number(e.target.value))}
                  aria-label="Precio PVPC Valle P3"
                  className="rounded-lg border border-[#E5E2DA] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#F3DFC4] bg-[#FDF6EC] p-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="t20-fixed24" className="text-xs font-semibold text-[#14181F]">
                  Mercado Libre · Tarifa Fija 24h (€/kWh)
                </label>
                <input
                  id="t20-fixed24"
                  type="number"
                  step={0.002}
                  min={0.01}
                  max={1}
                  value={fixed24Rate}
                  onChange={(e) => setFixed24Rate(Number(e.target.value))}
                  className="w-24 rounded-lg border border-[#E5E2DA] bg-white px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-[#1B4D3E] tabular-nums"
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] p-3">
              <p className="text-xs font-semibold text-[#14181F] mb-2">
                Mercado Libre · 3 Periodos (P1 / P2 / P3 €/kWh)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  step={0.005}
                  min={0.01}
                  max={1}
                  value={free3P1}
                  onChange={(e) => setFree3P1(Number(e.target.value))}
                  aria-label="Precio Libre Punta P1"
                  className="rounded-lg border border-[#E5E2DA] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
                <input
                  type="number"
                  step={0.005}
                  min={0.01}
                  max={1}
                  value={free3P2}
                  onChange={(e) => setFree3P2(Number(e.target.value))}
                  aria-label="Precio Libre Llano P2"
                  className="rounded-lg border border-[#E5E2DA] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
                <input
                  type="number"
                  step={0.005}
                  min={0.01}
                  max={1}
                  value={free3P3}
                  onChange={(e) => setFree3P3(Number(e.target.value))}
                  aria-label="Precio Libre Valle P3"
                  className="rounded-lg border border-[#E5E2DA] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="t20-iva" className="block text-[11px] font-semibold text-[#4B5563]">
                  IVA / IGIC (%)
                </label>
                <input
                  id="t20-iva"
                  type="number"
                  min={0}
                  max={25}
                  step={1}
                  value={ivaPct}
                  onChange={(e) => setIvaPct(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="t20-meter" className="block text-[11px] font-semibold text-[#4B5563]">
                  Alquiler contador (€/mes)
                </label>
                <input
                  id="t20-meter"
                  type="number"
                  min={0}
                  max={5}
                  step={0.05}
                  value={meterRentalMonthly}
                  onChange={(e) => setMeterRentalMonthly(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: PANEL DE RESULTADOS Y TABLA */}
        <div className="lg:col-span-7 space-y-6">
          <div
            data-result-panel="true"
            className="editorial-card border-t-4 border-t-[#1B4D3E] p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E2DA] pb-5">
              <div>
                <p
                  data-primary-label="true"
                  className="text-xs font-semibold uppercase tracking-wider text-[#1B4D3E]"
                >
                  Opción ganadora: {sim.bestBill.label}
                </p>
                <p
                  data-primary-value="true"
                  className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#1B4D3E] mt-1"
                >
                  {formatCurrency(sim.savingsVsWorstAnnual)} / año de ahorro
                </p>
                <p className="text-xs text-[#4B5563] mt-1">
                  Factura mensual óptima estimada:{' '}
                  <strong className="font-mono text-[#14181F] tabular-nums">
                    {formatCurrency(sim.bestBill.totalMonthly)}/mes
                  </strong>{' '}
                  (<span className="font-mono">{formatCurrency(sim.bestBill.totalAnnual)}/año</span> con IVA e IEE)
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-[#FDF6EC] border border-[#F3DFC4] text-[#C87A19] font-mono text-xs font-semibold tabular-nums">
                {Math.round(sim.totalKwhMonth)} kWh/mes
              </span>
            </div>

            {/* Veredicto dinámico PVPC vs Mercado Libre */}
            <div className="rounded-xl border border-[#F3DFC4] bg-[#FDF6EC] p-4">
              <p className="text-xs font-bold text-[#14181F]">
                {sim.diffPvpcVsBestFreeAnnual > 2
                  ? `Veredicto: Te conviene pasar a Mercado Libre (${sim.bestFreeBill.label})`
                  : sim.diffPvpcVsBestFreeAnnual < -2
                    ? 'Veredicto: Te conviene mantener la Tarifa Regulada PVPC'
                    : 'Veredicto: Coste anual prácticamente idéntico entre PVPC y Mercado Libre'}
              </p>
              <p className="mt-1 text-xs text-[#4B5563] leading-relaxed">
                {sim.diffPvpcVsBestFreeAnnual > 2 ? (
                  <>
                    Con tu reparto horario ({Math.round((sim.kwhP1 / Math.max(1, sim.totalKwhMonth)) * 100)}% Punta /{' '}
                    {Math.round((sim.kwhP3 / Math.max(1, sim.totalKwhMonth)) * 100)}% Valle), ahorras{' '}
                    <strong className="font-mono text-[#1B4D3E] tabular-nums">
                      {formatCurrency(sim.diffPvpcVsBestFreeAnnual)} netos al año
                    </strong>{' '}
                    frente al PVPC. Nota: recuerda que si tienes derecho al Bono Social debes permanecer en PVPC.
                  </>
                ) : (
                  <>
                    Aprovechas bien las horas baratas y el menor término fijo de potencia regulada del PVPC, ahorrando{' '}
                    <strong className="font-mono text-[#1B4D3E] tabular-nums">
                      {formatCurrency(Math.abs(sim.diffPvpcVsBestFreeAnnual))} al año
                    </strong>{' '}
                    frente a las ofertas libres comparadas.
                  </>
                )}
              </p>
            </div>

            <ComparisonBars
              title="Comparativa de gasto eléctrico anual (impuestos incluidos)"
              formatValue={formatCurrency}
              items={[
                {
                  label: `PVPC Regulada 2.0TD (${formatCurrency(sim.pvpcBill.totalMonthly)}/mes)`,
                  value: sim.pvpcBill.totalAnnual,
                  color: 'bg-[#C87A19]',
                },
                {
                  label: `Mercado Libre Fija 24h (${formatCurrency(sim.fixed24Bill.totalMonthly)}/mes)`,
                  value: sim.fixed24Bill.totalAnnual,
                  color: 'bg-[#1B4D3E]',
                },
                {
                  label: `Mercado Libre 3 Tramos (${formatCurrency(sim.free3pBill.totalMonthly)}/mes)`,
                  value: sim.free3pBill.totalAnnual,
                  color: 'bg-[#64748B]',
                },
              ]}
            />

            <BreakdownBar
              title={`Anatomía mensual de tu factura óptima (${sim.bestBill.label})`}
              formatValue={formatCurrency}
              segments={[
                {
                  label: 'Energía (P1+P2+P3)',
                  value: sim.bestBill.energyTotalMonthly,
                  color: 'bg-[#1B4D3E]',
                },
                {
                  label: 'Potencia (P1+P2)',
                  value: sim.bestBill.powerTotalMonthly,
                  color: 'bg-[#C87A19]',
                },
                {
                  label: 'IEE + Contador + IVA',
                  value:
                    sim.bestBill.electricTaxMonthly +
                    sim.bestBill.meterRentalMonthly +
                    sim.bestBill.bonoSocialMonthly +
                    sim.bestBill.ivaMonthly,
                  color: 'bg-rose-600',
                },
              ]}
            />
          </div>

          {/* TABLA DESGLOSE COMPLETO DE FACTURA */}
          <div className="editorial-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
                  Auditoría Línea por Línea · Peaje 2.0TD
                </span>
                <h3 className="text-base font-bold text-[#14181F]">
                  Desglose mensual y anual comparado (EUR)
                </h3>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#4B5563]">
                IEE 5,1127% + IVA {formatPercent(ivaPct)}
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E5E2DA]">
              <table className="w-full text-left font-mono text-xs sm:text-sm tabular-nums">
                <thead className="bg-[#F1EFEA] border-b border-[#E5E2DA] font-sans text-[11px] font-semibold uppercase text-[#4B5563]">
                  <tr>
                    <th className="px-3.5 py-3">Concepto</th>
                    <th className="px-3.5 py-3">PVPC 2.0TD</th>
                    <th className="px-3.5 py-3">Libre Fija 24h</th>
                    <th className="px-3.5 py-3">Libre 3 Tramos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E2DA] bg-white">
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans font-semibold text-[#14181F]">
                      Potencia ({formatNumber(sim.p1Kw)}/{formatNumber(sim.p2Kw)} kW)
                    </td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.pvpcBill.powerTotalMonthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.fixed24Bill.powerTotalMonthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.free3pBill.powerTotalMonthly)}</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans font-semibold text-[#14181F]">
                      Energía Punta P1 ({Math.round(sim.kwhP1)} kWh)
                    </td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.pvpcBill.energyP1Monthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.fixed24Bill.energyP1Monthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.free3pBill.energyP1Monthly)}</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans font-semibold text-[#14181F]">
                      Energía Llano P2 ({Math.round(sim.kwhP2)} kWh)
                    </td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.pvpcBill.energyP2Monthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.fixed24Bill.energyP2Monthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.free3pBill.energyP2Monthly)}</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans font-semibold text-[#14181F]">
                      Energía Valle P3 ({Math.round(sim.kwhP3)} kWh)
                    </td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.pvpcBill.energyP3Monthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.fixed24Bill.energyP3Monthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.free3pBill.energyP3Monthly)}</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans text-[#4B5563]">Impuesto Eléctrico (5,1127%)</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.pvpcBill.electricTaxMonthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.fixed24Bill.electricTaxMonthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.free3pBill.electricTaxMonthly)}</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans text-[#4B5563]">Alquiler contador + Bono Social</td>
                    <td className="px-3.5 py-2.5">
                      {formatCurrency(sim.pvpcBill.meterRentalMonthly + sim.pvpcBill.bonoSocialMonthly)}
                    </td>
                    <td className="px-3.5 py-2.5">
                      {formatCurrency(
                        sim.fixed24Bill.meterRentalMonthly + sim.fixed24Bill.bonoSocialMonthly
                      )}
                    </td>
                    <td className="px-3.5 py-2.5">
                      {formatCurrency(
                        sim.free3pBill.meterRentalMonthly + sim.free3pBill.bonoSocialMonthly
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans text-[#4B5563]">IVA ({formatPercent(ivaPct)})</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.pvpcBill.ivaMonthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.fixed24Bill.ivaMonthly)}</td>
                    <td className="px-3.5 py-2.5">{formatCurrency(sim.free3pBill.ivaMonthly)}</td>
                  </tr>
                  <tr className="bg-[#F1EFEA] font-semibold text-[#14181F]">
                    <td className="px-3.5 py-3 font-sans">Total Mensual</td>
                    <td className="px-3.5 py-3">{formatCurrency(sim.pvpcBill.totalMonthly)}</td>
                    <td className="px-3.5 py-3">{formatCurrency(sim.fixed24Bill.totalMonthly)}</td>
                    <td className="px-3.5 py-3">{formatCurrency(sim.free3pBill.totalMonthly)}</td>
                  </tr>
                  <tr className="bg-[#FDF6EC] font-bold text-[#14181F]">
                    <td className="px-3.5 py-3 font-sans">Total Anual (12 meses)</td>
                    <td className="px-3.5 py-3 text-[#C87A19]">
                      {formatCurrency(sim.pvpcBill.totalAnnual)}
                    </td>
                    <td className="px-3.5 py-3 text-[#1B4D3E]">
                      {formatCurrency(sim.fixed24Bill.totalAnnual)}
                    </td>
                    <td className="px-3.5 py-3 text-[#14181F]">
                      {formatCurrency(sim.free3pBill.totalAnnual)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <ReportExportButtons getPayload={buildReportPayload} />
    </div>
  );
}
