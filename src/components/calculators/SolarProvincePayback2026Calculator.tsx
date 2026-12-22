import React, { useEffect, useMemo, useState } from 'react';
import energyData from '../../data/es-energy-2026.json';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatNumber,
  formatPercent,
} from '../../utils/formatters';
import BreakdownBar, { ComparisonBars } from '../charts/BreakdownBar';
import ReportExportButtons from './ReportExportButtons';
import type { ClientReportPayload } from '../../utils/clientReportExport';

type HousingType = 'unifamiliar' | 'comunidad';

const PROVINCES = energyData.provinces;
const SOLAR_CFG = energyData.solarAndSubsidies;
const IRPF_OPTIONS = SOLAR_CFG.irpfDeductions;
const FORAL_CODES = ['01', '20', '31', '48']; // Álava, Gipuzkoa, Navarra, Bizkaia

function computeSuggestedCost(kwp: number, housing: HousingType): number {
  const f = SOLAR_CFG.systemDefaults.costFormula;
  const raw =
    housing === 'unifamiliar'
      ? f.unifamiliarBaseEur + kwp * f.unifamiliarEurPerKwp
      : f.comunidadBaseEur + kwp * f.comunidadEurPerKwp;
  return Math.round(raw / 50) * 50;
}

export default function SolarProvincePayback2026Calculator() {
  const [provinceCode, setProvinceCode] = useState<string>('28'); // Madrid por defecto
  const [housingType, setHousingType] = useState<HousingType>('unifamiliar');
  const [monthlyBillEur, setMonthlyBillEur] = useState<number>(115);
  const [gridPriceEurKwh, setGridPriceEurKwh] = useState<number>(
    SOLAR_CFG.systemDefaults.defaultGridRetailEurPerKwh
  );

  const [systemKwp, setSystemKwp] = useState<number>(4.1);
  const [customCostOverride, setCustomCostOverride] = useState<number | null>(null);

  const [selfConsumptionPct, setSelfConsumptionPct] = useState<number>(54);
  const [surplusPriceEurKwh, setSurplusPriceEurKwh] = useState<number>(
    SOLAR_CFG.systemDefaults.defaultSurplusCompensationEurPerKwh
  );
  const [hasVirtualBattery, setHasVirtualBattery] = useState<boolean>(true);

  // Ayudas y deducciones opcionales
  const [enableIrpf, setEnableIrpf] = useState<boolean>(true);
  const [irpfOptionId, setIrpfOptionId] = useState<string>('irpf40');

  const [enableIbi, setEnableIbi] = useState<boolean>(true);
  const [annualIbiReceiptEur, setAnnualIbiReceiptEur] = useState<number>(
    SOLAR_CFG.ibiDefaults.typicalAnnualIbiReceiptEur
  );
  const [ibiBonusPct, setIbiBonusPct] = useState<number>(SOLAR_CFG.ibiDefaults.defaultBonusPct);
  const [ibiBonusYears, setIbiBonusYears] = useState<number>(
    SOLAR_CFG.ibiDefaults.defaultBonusYears
  );

  const [enableCae, setEnableCae] = useState<boolean>(false);
  const [caeAmountEur, setCaeAmountEur] = useState<number>(
    SOLAR_CFG.caeReference.defaultEstimateEur
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const prov = params.get('provincia');
    if (prov && PROVINCES.some((p) => p.code === prov)) {
      setProvinceCode(prov);
    }
    const gasto = Number(params.get('gasto') || params.get('monto'));
    if (Number.isFinite(gasto) && gasto >= 25 && gasto <= 1500) {
      setMonthlyBillEur(gasto);
      // Sugerir kWp acorde al gasto inicial
      const estAnnualKwh = (gasto * 12 * 0.68) / 0.175;
      const suggestedKwp = Math.min(12, Math.max(1.8, Number((estAnnualKwh / 1600).toFixed(1))));
      setSystemKwp(suggestedKwp);
    }
  }, []);

  const suggestedCost = useMemo(
    () => computeSuggestedCost(systemKwp, housingType),
    [systemKwp, housingType]
  );

  const effectiveInstallCost =
    customCostOverride !== null && Number.isFinite(customCostOverride) && customCostOverride >= 800
      ? customCostOverride
      : suggestedCost;

  const sim = useMemo(() => {
    const province = PROVINCES.find((p) => p.code === provinceCode) || PROVINCES[30];
    const isForal = FORAL_CODES.includes(province.code);

    const kwp = Math.min(25, Math.max(0.9, Number.isFinite(systemKwp) ? systemKwp : 4.1));
    const panelsCount = Math.max(2, Math.round((kwp * 1000) / SOLAR_CFG.systemDefaults.panelWatts));
    const annualBillBefore = Math.max(240, (Number.isFinite(monthlyBillEur) ? monthlyBillEur : 115) * 12);

    // Producción anual año 1 en la provincia (kWp * HSP efectivas anuales)
    const annualProductionYear1Kwh = kwp * province.hspAnnual;

    const selfShare = Math.min(95, Math.max(10, selfConsumptionPct)) / 100;
    const directSelfKwh = annualProductionYear1Kwh * selfShare;
    const surplusKwh = Math.max(0, annualProductionYear1Kwh - directSelfKwh);

    const retailWithTaxes = Math.max(0.05, gridPriceEurKwh) * 1.272; // incluye IEE 5,1127% + IVA 21% evitados por cada kWh autoconsumido
    const directSavingsYear1 = directSelfKwh * retailWithTaxes;

    // Excedentes: sin batería virtual topan aprox. en el término de energía restante (~62% de la factura); con batería virtual pueden compensar hasta ~95% de la factura anual
    const rawSurplusValue = surplusKwh * Math.max(0, surplusPriceEurKwh) * 1.21;
    const maxAnnualBillOffset = annualBillBefore * (hasVirtualBattery ? 0.96 : 0.72);
    const maxRemainingForSurplus = Math.max(0, maxAnnualBillOffset - directSavingsYear1);
    const effectiveSurplusSavingsYear1 = Math.min(rawSurplusValue, maxRemainingForSurplus);

    const totalAnnualSavingsYear1 = Math.min(
      annualBillBefore,
      directSavingsYear1 + effectiveSurplusSavingsYear1
    );
    const annualBillAfterYear1 = Math.max(0, annualBillBefore - totalAnnualSavingsYear1);

    // Ayudas y deducciones
    const grossCost = Math.max(800, effectiveInstallCost);
    const caeBonus = enableCae ? Math.min(grossCost * 0.25, Math.max(0, caeAmountEur)) : 0;

    const irpfOpt = IRPF_OPTIONS.find((o) => o.id === irpfOptionId) || IRPF_OPTIONS[2];
    // Base deducible neta de subvenciones directas / CAE
    const deductibleBase = Math.min(
      Math.max(0, grossCost - caeBonus),
      irpfOpt.maxAnnualBaseEur
    );
    const irpfDeduction =
      enableIrpf && irpfOpt.ratePct > 0
        ? Math.min(deductibleBase * (irpfOpt.ratePct / 100), irpfOpt.maxDeductionEur)
        : 0;

    const annualIbiSaving = enableIbi
      ? Math.max(0, annualIbiReceiptEur) * (Math.min(95, Math.max(0, ibiBonusPct)) / 100)
      : 0;
    const ibiYears = enableIbi ? Math.min(10, Math.max(1, Math.round(ibiBonusYears))) : 0;
    const totalIbiBonus = annualIbiSaving * ibiYears;

    const totalSubsidies = irpfDeduction + totalIbiBonus + caeBonus;
    const netCostAfterSubsidies = Math.max(400, grossCost - totalSubsidies);

    // Flujo de caja a 25 años (degradación 0,4%/año, inflación energía 2,0%/año)
    const deg = SOLAR_CFG.systemDefaults.annualDegradationRate;
    const inf = SOLAR_CFG.systemDefaults.electricityInflationRate;

    interface CashflowRow {
      year: number;
      productionKwh: number;
      energySavingsEur: number;
      ibiAndFiscalEur: number;
      cumulativeNetEur: number;
    }

    const fullCashflow: CashflowRow[] = [];
    // Partimos de -grossCost; en Año 1 entra IRPF + CAE + IBI año 1; en años 2..ibiYears entra IBI anual
    let cumulative = -grossCost;
    let exactPaybackYears = netCostAfterSubsidies / Math.max(1, totalAnnualSavingsYear1);
    let crossedZero = false;

    for (let yr = 1; yr <= 25; yr++) {
      const prodFactor = Math.pow(1 - deg, yr - 1);
      const priceFactor = Math.pow(1 + inf, yr - 1);
      const yrProd = annualProductionYear1Kwh * prodFactor;
      const yrEnergySavings = totalAnnualSavingsYear1 * prodFactor * priceFactor;
      const yrFiscal =
        (yr === 1 ? irpfDeduction + caeBonus : 0) + (yr <= ibiYears ? annualIbiSaving : 0);
      const yrInflow = yrEnergySavings + yrFiscal;
      const prevCum = cumulative;
      cumulative += yrInflow;

      if (!crossedZero && cumulative >= 0) {
        const fraction = yrInflow > 0 ? Math.abs(prevCum) / yrInflow : 0;
        exactPaybackYears = yr - 1 + fraction;
        crossedZero = true;
      }

      fullCashflow.push({
        year: yr,
        productionKwh: yrProd,
        energySavingsEur: yrEnergySavings,
        ibiAndFiscalEur: yrFiscal,
        cumulativeNetEur: cumulative,
      });
    }

    const milestoneYears = [1, 2, 3, 4, 5, 8, 10, 15, 20, 25];
    const summaryCashflow = fullCashflow.filter((r) => milestoneYears.includes(r.year));
    const netAccumulated25Y = fullCashflow[fullCashflow.length - 1]?.cumulativeNetEur ?? 0;

    return {
      province,
      isForal,
      kwp,
      panelsCount,
      grossCost,
      irpfOpt,
      irpfDeduction,
      annualIbiSaving,
      ibiYears,
      totalIbiBonus,
      caeBonus,
      totalSubsidies,
      netCostAfterSubsidies,
      annualProductionYear1Kwh,
      directSelfKwh,
      surplusKwh,
      directSavingsYear1,
      effectiveSurplusSavingsYear1,
      totalAnnualSavingsYear1,
      annualBillBefore,
      annualBillAfterYear1,
      exactPaybackYears,
      netAccumulated25Y,
      summaryCashflow,
    };
  }, [
    provinceCode,
    systemKwp,
    monthlyBillEur,
    gridPriceEurKwh,
    selfConsumptionPct,
    surplusPriceEurKwh,
    hasVirtualBattery,
    effectiveInstallCost,
    enableIrpf,
    irpfOptionId,
    enableIbi,
    annualIbiReceiptEur,
    ibiBonusPct,
    ibiBonusYears,
    enableCae,
    caeAmountEur,
  ]);

  const buildReportPayload = (): ClientReportPayload => ({
    filenameBase: `amortizacion-placas-solares-${sim.province.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}`,
    reportTitle: `Estudio de Amortización Solar y Ayudas 2026 — ${sim.province.name}`,
    reportSubtitle: `${sim.province.community} (${sim.province.hspAnnual} HSP/año) | ${sim.kwp.toFixed(2)} kWp (${sim.panelsCount} paneles)`,
    parameters: [
      { label: 'Provincia / Territorio', value: `${sim.province.name} (${sim.province.hspAnnual} HSP)` },
      {
        label: 'Tipo de Vivienda',
        value: housingType === 'unifamiliar' ? 'Unifamiliar / Chalet' : 'Piso / Comunidad',
      },
      { label: 'Gasto Eléctrico Actual', value: `${formatCurrency(monthlyBillEur)}/mes` },
      {
        label: 'Potencia Solar / Coste Bruto',
        value: `${sim.kwp.toFixed(2)} kWp (${formatCurrencyCompact(sim.grossCost)})`,
      },
      {
        label: 'Autoconsumo Directo / Excedente',
        value: `${selfConsumptionPct}% / ${surplusPriceEurKwh.toFixed(3)} €/kWh`,
      },
      {
        label: 'Deducción IRPF Aplicada',
        value: enableIrpf ? `${sim.irpfOpt.ratePct}% (${formatCurrencyCompact(sim.irpfDeduction)})` : 'No aplicada',
      },
      {
        label: 'Bonificación IBI + CAE',
        value: formatCurrencyCompact(sim.totalIbiBonus + sim.caeBonus),
      },
    ],
    highlights: [
      {
        label: 'Producción Anual Estimada',
        value: `${formatNumber(Math.round(sim.annualProductionYear1Kwh))} kWh/año`,
      },
      { label: 'Ahorro Eléctrico Año 1', value: `${formatCurrency(sim.totalAnnualSavingsYear1)}/año` },
      { label: 'Coste Neto tras Ayudas', value: formatCurrencyCompact(sim.netCostAfterSubsidies) },
      {
        label: 'Plazo de Amortización (Payback)',
        value: `${sim.exactPaybackYears.toFixed(1)} años`,
      },
      {
        label: 'Beneficio Neto Acumulado (25 años)',
        value: formatCurrencyCompact(sim.netAccumulated25Y),
      },
    ],
    tables: [
      {
        heading: 'Flujo de Caja Simplificado y Amortización a 25 Años (EUR)',
        headers: [
          'Año',
          'Producción (kWh)',
          'Ahorro Luz (€)',
          'IRPF / IBI / CAE (€)',
          'Balance Neto Acum.',
        ],
        rows: sim.summaryCashflow.map((row) => [
          `Año ${row.year}`,
          `${formatNumber(Math.round(row.productionKwh))} kWh`,
          formatCurrency(row.energySavingsEur),
          formatCurrency(row.ibiAndFiscalEur),
          formatCurrency(row.cumulativeNetEur),
        ]),
      },
    ],
    verdictNote: `En ${sim.province.name}, una instalación de ${sim.kwp.toFixed(2)} kWp reduce el coste neto a ${formatCurrencyCompact(sim.netCostAfterSubsidies)}, se amortiza en ${sim.exactPaybackYears.toFixed(1)} años y genera ${formatCurrencyCompact(sim.netAccumulated25Y)} limpios en 25 años.`,
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* PANEL DE INPUTS */}
        <div className="lg:col-span-5 space-y-5 editorial-card p-6">
          <div className="border-b border-[#E5E2DA] pb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
              1. Ubicación Provincial y Vivienda
            </span>
          </div>

          <div>
            <label htmlFor="sol-prov" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Provincia / Ciudad Autónoma (52 territorios)
            </label>
            <select
              id="sol-prov"
              value={provinceCode}
              onChange={(e) => setProvinceCode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] text-xs sm:text-sm font-semibold bg-[#F1EFEA] text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            >
              {PROVINCES.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} ({p.community}) — {p.hspAnnual} HSP/año
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-semibold text-[#14181F] mb-1.5">
                Tipo de vivienda
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setHousingType('unifamiliar')}
                  className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold transition ${
                    housingType === 'unifamiliar'
                      ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                      : 'border-[#E5E2DA] bg-[#F1EFEA] text-[#4B5563] hover:text-[#14181F]'
                  }`}
                >
                  Unifamiliar
                </button>
                <button
                  type="button"
                  onClick={() => setHousingType('comunidad')}
                  className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold transition ${
                    housingType === 'comunidad'
                      ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                      : 'border-[#E5E2DA] bg-[#F1EFEA] text-[#4B5563] hover:text-[#14181F]'
                  }`}
                >
                  Comunidad
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="sol-bill" className="block text-xs font-semibold text-[#14181F] mb-1.5">
                Gasto mensual actual (€/mes)
              </label>
              <input
                id="sol-bill"
                type="number"
                min={25}
                max={1500}
                step={5}
                value={monthlyBillEur}
                onChange={(e) => setMonthlyBillEur(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] tabular-nums focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#E5E2DA] pt-4 space-y-4">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
              2. Dimensionado Fotovoltaico y Excedentes
            </span>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#14181F] mb-1">
                <label htmlFor="sol-kwp">Potencia instalada ({sim.panelsCount} paneles de 455 W)</label>
                <span className="font-mono font-semibold text-[#1B4D3E] tabular-nums">
                  {sim.kwp.toFixed(2)} kWp
                </span>
              </div>
              <input
                id="sol-kwp"
                type="range"
                min={1.4}
                max={12}
                step={0.45}
                value={sim.kwp}
                onChange={(e) => setSystemKwp(Number(e.target.value))}
                className="w-full accent-[#1B4D3E]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="sol-cost" className="text-xs font-semibold text-[#14181F]">
                  Coste estimado de instalación (IVA incl.)
                </label>
                {customCostOverride !== null && (
                  <button
                    type="button"
                    onClick={() => setCustomCostOverride(null)}
                    className="cursor-pointer text-[11px] font-semibold text-[#1B4D3E] hover:underline"
                  >
                    Usar sugerido ({formatCurrencyCompact(suggestedCost)})
                  </button>
                )}
              </div>
              <input
                id="sol-cost"
                type="number"
                min={1000}
                max={40000}
                step={100}
                value={effectiveInstallCost}
                onChange={(e) => setCustomCostOverride(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] tabular-nums focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#14181F] mb-1">
                <label htmlFor="sol-self">% de autoconsumo directo instantáneo</label>
                <span className="font-mono font-semibold text-[#14181F] tabular-nums">
                  {selfConsumptionPct}%
                </span>
              </div>
              <input
                id="sol-self"
                type="range"
                min={20}
                max={90}
                step={2}
                value={selfConsumptionPct}
                onChange={(e) => setSelfConsumptionPct(Number(e.target.value))}
                className="w-full accent-[#1B4D3E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sol-grid" className="block text-[11px] font-semibold text-[#14181F] mb-1">
                  Precio luz red (€/kWh s/imp.)
                </label>
                <input
                  id="sol-grid"
                  type="number"
                  step={0.005}
                  min={0.05}
                  max={0.6}
                  value={gridPriceEurKwh}
                  onChange={(e) => setGridPriceEurKwh(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="sol-surp" className="block text-[11px] font-semibold text-[#14181F] mb-1">
                  Compensación excedentes (€/kWh)
                </label>
                <input
                  id="sol-surp"
                  type="number"
                  step={0.005}
                  min={0}
                  max={0.3}
                  value={surplusPriceEurKwh}
                  onChange={(e) => setSurplusPriceEurKwh(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F1EFEA] border border-[#E5E2DA] cursor-pointer text-xs font-semibold text-[#4B5563]">
              <input
                type="checkbox"
                checked={hasVirtualBattery}
                onChange={(e) => setHasVirtualBattery(e.target.checked)}
                className="w-4 h-4 accent-[#1B4D3E]"
              />
              Incluir tarifa con Batería Virtual (aprovecha excedentes en meses siguientes)
            </label>
          </div>

          {/* AYUDAS Y DEDUCCIONES */}
          <div className="border-t border-[#E5E2DA] pt-4 space-y-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
              3. Ayudas Fiscales (IRPF, IBI Municipal y CAE)
            </span>

            <div className="rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] p-3 space-y-2">
              <label className="flex items-center justify-between cursor-pointer text-xs font-semibold text-[#14181F]">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={enableIrpf}
                    onChange={(e) => setEnableIrpf(e.target.checked)}
                    className="w-4 h-4 accent-[#1B4D3E]"
                  />
                  Aplicar deducción IRPF por eficiencia energética
                </span>
                <span className="font-mono text-[#1B4D3E] tabular-nums">
                  -{formatCurrencyCompact(sim.irpfDeduction)}
                </span>
              </label>

              {enableIrpf && (
                <>
                  <select
                    value={irpfOptionId}
                    onChange={(e) => setIrpfOptionId(e.target.value)}
                    aria-label="Porcentaje de deducción IRPF"
                    className="w-full rounded-lg border border-[#E5E2DA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14181F]"
                  >
                    {IRPF_OPTIONS.filter((o) => o.ratePct > 0).map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  {sim.isForal && (
                    <p className="text-[11px] font-medium text-[#C87A19] bg-[#FDF6EC] border border-[#F3DFC4] rounded-lg px-2.5 py-1.5">
                      Nota Hacienda Foral ({sim.province.name}): País Vasco y Navarra aplican su propia deducción autonómica foral por autoconsumo; ajusta el tramo según tu Diputación.
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] p-3 space-y-2.5">
              <label className="flex items-center justify-between cursor-pointer text-xs font-semibold text-[#14181F]">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={enableIbi}
                    onChange={(e) => setEnableIbi(e.target.checked)}
                    className="w-4 h-4 accent-[#1B4D3E]"
                  />
                  Aplicar bonificación municipal de IBI
                </span>
                <span className="font-mono text-[#1B4D3E] tabular-nums">
                  -{formatCurrencyCompact(sim.totalIbiBonus)}
                </span>
              </label>

              {enableIbi && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="sol-ibi-rec" className="block text-[10px] font-semibold text-[#4B5563]">
                      Recibo IBI (€/año)
                    </label>
                    <input
                      id="sol-ibi-rec"
                      type="number"
                      min={100}
                      max={4000}
                      step={25}
                      value={annualIbiReceiptEur}
                      onChange={(e) => setAnnualIbiReceiptEur(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-white px-2 py-1 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="sol-ibi-pct" className="block text-[10px] font-semibold text-[#4B5563]">
                      Bonificación (%)
                    </label>
                    <input
                      id="sol-ibi-pct"
                      type="number"
                      min={5}
                      max={95}
                      step={5}
                      value={ibiBonusPct}
                      onChange={(e) => setIbiBonusPct(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-white px-2 py-1 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="sol-ibi-yrs" className="block text-[10px] font-semibold text-[#4B5563]">
                      Duración (años)
                    </label>
                    <input
                      id="sol-ibi-yrs"
                      type="number"
                      min={1}
                      max={10}
                      step={1}
                      value={ibiBonusYears}
                      onChange={(e) => setIbiBonusYears(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E5E2DA] bg-white px-2 py-1 font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] p-3 space-y-2">
              <label className="flex items-center justify-between cursor-pointer text-xs font-semibold text-[#14181F]">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={enableCae}
                    onChange={(e) => setEnableCae(e.target.checked)}
                    className="w-4 h-4 accent-[#1B4D3E]"
                  />
                  Monetización CAE (Certificado Ahorro Energético)
                </span>
                <span className="font-mono text-[#1B4D3E] tabular-nums">
                  -{formatCurrencyCompact(sim.caeBonus)}
                </span>
              </label>
              {enableCae && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#4B5563]">Incentivo CAE estimado (€):</span>
                  <input
                    type="number"
                    min={50}
                    max={2500}
                    step={25}
                    value={caeAmountEur}
                    onChange={(e) => setCaeAmountEur(Number(e.target.value))}
                    aria-label="Importe incentivo CAE"
                    className="w-24 rounded-lg border border-[#E5E2DA] bg-white px-2 py-1 text-right font-mono text-xs font-semibold text-[#14181F] tabular-nums"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* PANEL DE RESULTADOS */}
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
                  Ahorro neto acumulado a 25 años · {sim.province.name}
                </p>
                <p
                  data-primary-value="true"
                  className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#1B4D3E] mt-1"
                >
                  {formatCurrencyCompact(sim.netAccumulated25Y)}
                </p>
                <p className="text-xs text-[#4B5563] mt-1">
                  Producción estimada:{' '}
                  <strong className="font-mono text-[#14181F] tabular-nums">
                    {formatNumber(Math.round(sim.annualProductionYear1Kwh))} kWh/año
                  </strong>{' '}
                  ({sim.province.hspAnnual} HSP en {sim.province.name})
                </p>
              </div>
              <span className="px-3.5 py-1.5 rounded-xl bg-[#FDF6EC] border border-[#F3DFC4] text-[#C87A19] font-mono text-xs font-semibold tabular-nums">
                Payback: {sim.exactPaybackYears.toFixed(1)} años
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-[#F1EFEA] rounded-xl p-3 border border-[#E5E2DA]">
                <span className="text-[#4B5563] block">Ahorro Año 1</span>
                <strong className="font-mono text-sm font-semibold text-[#1B4D3E] tabular-nums">
                  {formatCurrency(sim.totalAnnualSavingsYear1)}
                </strong>
              </div>
              <div className="bg-[#F1EFEA] rounded-xl p-3 border border-[#E5E2DA]">
                <span className="text-[#4B5563] block">Coste Neto Real</span>
                <strong className="font-mono text-sm font-semibold text-[#14181F] tabular-nums">
                  {formatCurrencyCompact(sim.netCostAfterSubsidies)}
                </strong>
              </div>
              <div className="bg-[#F1EFEA] rounded-xl p-3 border border-[#E5E2DA]">
                <span className="text-[#4B5563] block">Total Ayudas</span>
                <strong className="font-mono text-sm font-semibold text-[#C87A19] tabular-nums">
                  -{formatCurrencyCompact(sim.totalSubsidies)}
                </strong>
              </div>
              <div className="bg-[#F1EFEA] rounded-xl p-3 border border-[#E5E2DA]">
                <span className="text-[#4B5563] block">Producción Anual</span>
                <strong className="font-mono text-sm font-semibold text-[#14181F] tabular-nums">
                  {formatNumber(Math.round(sim.annualProductionYear1Kwh))} kWh
                </strong>
              </div>
            </div>

            <BreakdownBar
              title="Desglose del coste de instalación y ayudas aplicadas"
              formatValue={formatCurrencyCompact}
              segments={[
                { label: 'Inversión neta final', value: sim.netCostAfterSubsidies, color: 'bg-[#1B4D3E]' },
                { label: 'Deducción IRPF', value: sim.irpfDeduction, color: 'bg-[#C87A19]' },
                {
                  label: `Bonificación IBI (${sim.ibiYears}a) + CAE`,
                  value: sim.totalIbiBonus + sim.caeBonus,
                  color: 'bg-[#64748B]',
                },
              ]}
            />

            <ComparisonBars
              title="Gasto eléctrico anual antes vs. después de instalar placas"
              formatValue={formatCurrency}
              items={[
                {
                  label: 'Factura anual actual sin placas',
                  value: sim.annualBillBefore,
                  color: 'bg-rose-600',
                },
                {
                  label: `Factura anual con autoconsumo (${sim.kwp.toFixed(1)} kWp)`,
                  value: sim.annualBillAfterYear1,
                  color: 'bg-[#1B4D3E]',
                  caption: `Ahorro directo: ${formatCurrency(sim.directSavingsYear1)} + Excedentes: ${formatCurrency(sim.effectiveSurplusSavingsYear1)}`,
                },
              ]}
            />
          </div>

          {/* TABLA DE FLUJO DE CAJA SIMPLIFICADO A 25 AÑOS */}
          <div className="editorial-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
                  Retorno Financiero Fotovoltaico · 25 Años
                </span>
                <h3 className="text-base font-bold text-[#14181F]">
                  Tabla de flujo de caja y amortización en {sim.province.name}
                </h3>
              </div>
              <span className="font-mono text-[11px] text-[#4B5563]">
                Degradación 0,4%/a · Inflación luz 2,0%/a
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E5E2DA]">
              <table className="w-full text-left font-mono text-xs sm:text-sm tabular-nums">
                <thead className="bg-[#F1EFEA] border-b border-[#E5E2DA] font-sans text-[11px] font-semibold uppercase text-[#4B5563]">
                  <tr>
                    <th className="px-3 py-2.5">Año</th>
                    <th className="px-3 py-2.5">Producción</th>
                    <th className="px-3 py-2.5">Ahorro Luz</th>
                    <th className="px-3 py-2.5">Ayudas (IRPF/IBI)</th>
                    <th className="px-3 py-2.5">Balance Acumulado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E2DA] bg-white">
                  {sim.summaryCashflow.map((row) => (
                    <tr
                      key={row.year}
                      className={row.cumulativeNetEur >= 0 ? 'bg-[#FDF6EC]/50' : ''}
                    >
                      <td className="px-3 py-2.5 font-sans font-semibold text-[#14181F]">Año {row.year}</td>
                      <td className="px-3 py-2.5 text-[#4B5563]">
                        {formatNumber(Math.round(row.productionKwh))} kWh
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-[#14181F]">
                        +{formatCurrency(row.energySavingsEur)}
                      </td>
                      <td className="px-3 py-2.5 text-[#C87A19] font-semibold">
                        {row.ibiAndFiscalEur > 0 ? `+${formatCurrency(row.ibiAndFiscalEur)}` : '—'}
                      </td>
                      <td
                        className={`px-3 py-2.5 font-semibold ${
                          row.cumulativeNetEur >= 0 ? 'text-[#1B4D3E]' : 'text-rose-700'
                        }`}
                      >
                        {row.cumulativeNetEur >= 0 ? '+' : ''}
                        {formatCurrencyCompact(row.cumulativeNetEur)}
                      </td>
                    </tr>
                  ))}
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
