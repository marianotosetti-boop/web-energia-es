import React, { useMemo, useState } from 'react';
import energyData from '../../data/es-energy-2026.json';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatNumber,
} from '../../utils/formatters';
import BreakdownBar, { ComparisonBars } from '../charts/BreakdownBar';
import EvolutionChart from './EvolutionChart';
import ReportExportButtons from './ReportExportButtons';
import type { ClientReportPayload } from '../../utils/clientReportExport';

type HousingType = 'piso' | 'chalet';
type OldSystemId = 'gas_natural' | 'gasoleo' | 'electrico' | 'glp';

interface ClimateInfo {
  zone: 'C' | 'D' | 'E';
  label: string;
  scop: number;
}

interface OldSystemSpec {
  id: OldSystemId;
  label: string;
  shortLabel: string;
  energyPriceEurKwh: number;
  thermalEfficiency: number;
  defaultAnnualSpendPiso: number;
  defaultAnnualSpendChalet: number;
  caeEligibleFossil: boolean;
  note: string;
}

const PROVINCES = energyData.provinces;
const SOLAR_CFG = energyData.solarAndSubsidies;
const IRPF_OPTIONS = SOLAR_CFG.irpfDeductions;
const TAXES = energyData.tariff20TD.taxesAndRegulatedFees;
const FORAL_CODES = ['01', '20', '31', '48']; // Álava, Gipuzkoa, Navarra, Bizkaia

const ZONE_E_CODES = ['01', '05', '09', '20', '22', '24', '26', '27', '31', '33', '34', '39', '40', '42', '44', '48', '15', '32'];
const ZONE_C_CODES = ['03', '04', '07', '08', '11', '12', '17', '21', '29', '30', '35', '36', '38', '41', '43', '46', '51', '52'];

function getClimateZoneForProvince(code: string): ClimateInfo {
  if (ZONE_E_CODES.includes(code)) {
    return { zone: 'E', label: 'Zona E (invierno severo / norte y montaña)', scop: 3.3 };
  }
  if (ZONE_C_CODES.includes(code)) {
    return { zone: 'C', label: 'Zona C (costa mediterránea / clima templado)', scop: 4.3 };
  }
  return { zone: 'D', label: 'Zona D (interior peninsular / clima continental)', scop: 3.8 };
}

const OLD_SYSTEMS: OldSystemSpec[] = [
  {
    id: 'gas_natural',
    label: 'Caldera de gas natural',
    shortLabel: 'Gas natural',
    energyPriceEurKwh: 0.088,
    thermalEfficiency: 0.88,
    defaultAnnualSpendPiso: 1150,
    defaultAnnualSpendChalet: 1650,
    caeEligibleFossil: true,
    note: 'Precio orientativo ~0,088 €/kWh térmico útil (TUR/libre con impuestos) y rendimiento medio 88%.',
  },
  {
    id: 'gasoleo',
    label: 'Caldera de gasóleo calefacción',
    shortLabel: 'Gasóleo C',
    energyPriceEurKwh: 0.118,
    thermalEfficiency: 0.82,
    defaultAnnualSpendPiso: 1450,
    defaultAnnualSpendChalet: 2200,
    caeEligibleFossil: true,
    note: 'Gasóleo C (~1,15 €/L ≈ 0,118 €/kWh PCI) con rendimiento medio de caldera antigua del 82%.',
  },
  {
    id: 'electrico',
    label: 'Radiadores o caldera eléctrica',
    shortLabel: 'Calefacción eléctrica',
    energyPriceEurKwh: 0.205,
    thermalEfficiency: 0.99,
    defaultAnnualSpendPiso: 1600,
    defaultAnnualSpendChalet: 2400,
    caeEligibleFossil: false,
    note: 'Efecto Joule (rendimiento ~100%) frente a bomba de calor con SCOP 3,3–4,3.',
  },
  {
    id: 'glp',
    label: 'Caldera de GLP / propano / butano',
    shortLabel: 'GLP / propano',
    energyPriceEurKwh: 0.125,
    thermalEfficiency: 0.86,
    defaultAnnualSpendPiso: 1400,
    defaultAnnualSpendChalet: 2100,
    caeEligibleFossil: true,
    note: 'Propano canalizado o depósito (~0,125 €/kWh) con rendimiento medio del 86%.',
  },
];

function computeSuggestedInstallCost(areaM2: number, housing: HousingType): number {
  const base = housing === 'chalet' ? 7800 : 6200;
  const perM2 = housing === 'chalet' ? 42 : 34;
  return Math.round((base + areaM2 * perM2) / 100) * 100;
}

export default function AerotermiaAyudasEsCalculator() {
  const [provinceCode, setProvinceCode] = useState<string>('28'); // Madrid
  const [housingType, setHousingType] = useState<HousingType>('chalet');
  const [areaM2, setAreaM2] = useState<number>(140);
  const [oldSystemId, setOldSystemId] = useState<OldSystemId>('gasoleo');
  const [annualOldSpendEur, setAnnualOldSpendEur] = useState<number>(2200);
  const [customGrossCost, setCustomGrossCost] = useState<number | null>(null);

  const [irpfOptionId, setIrpfOptionId] = useState<string>('irpf40');
  const [caeAmountEur, setCaeAmountEur] = useState<number>(650);
  const [regionalGrantOrIbiEur, setRegionalGrantOrIbiEur] = useState<number>(0);

  const suggestedGrossCost = useMemo(
    () => computeSuggestedInstallCost(areaM2, housingType),
    [areaM2, housingType]
  );

  const effectiveGrossCost =
    customGrossCost !== null && Number.isFinite(customGrossCost) && customGrossCost >= 3000
      ? customGrossCost
      : suggestedGrossCost;

  const handleHousingChange = (nextHousing: HousingType) => {
    setHousingType(nextHousing);
    const sys = OLD_SYSTEMS.find((s) => s.id === oldSystemId) || OLD_SYSTEMS[0];
    setAnnualOldSpendEur(
      nextHousing === 'chalet' ? sys.defaultAnnualSpendChalet : sys.defaultAnnualSpendPiso
    );
  };

  const handleOldSystemChange = (nextSysId: OldSystemId) => {
    setOldSystemId(nextSysId);
    const sys = OLD_SYSTEMS.find((s) => s.id === nextSysId) || OLD_SYSTEMS[0];
    setAnnualOldSpendEur(
      housingType === 'chalet' ? sys.defaultAnnualSpendChalet : sys.defaultAnnualSpendPiso
    );
    if (!sys.caeEligibleFossil) {
      setCaeAmountEur(0);
    } else if (caeAmountEur === 0) {
      setCaeAmountEur(nextSysId === 'gasoleo' ? 650 : 450);
    }
  };

  const sim = useMemo(() => {
    const province = PROVINCES.find((p) => p.code === provinceCode) || PROVINCES[30];
    const isForal = FORAL_CODES.includes(province.code);
    const climate = getClimateZoneForProvince(province.code);
    const oldSys = OLD_SYSTEMS.find((s) => s.id === oldSystemId) || OLD_SYSTEMS[0];

    const grossCost = Math.max(3000, effectiveGrossCost);
    const safeOldSpend = Math.max(300, Number.isFinite(annualOldSpendEur) ? annualOldSpendEur : 1500);

    // Precio eléctrico efectivo orientativo (referencia 2026 con IEE 5,1127% + IVA 21%)
    const baseElecKwh = SOLAR_CFG.systemDefaults.defaultGridRetailEurPerKwh;
    const effectiveElecKwh =
      baseElecKwh * (1 + TAXES.electricitySpecialTaxRate) * (1 + TAXES.ivaRate);

    // Demanda térmica útil estimada (kWh térmicos/año) a partir del gasto actual
    const oldPrimaryKwh = safeOldSpend / oldSys.energyPriceEurKwh;
    const usefulThermalKwh = oldPrimaryKwh * oldSys.thermalEfficiency;

    // Consumo eléctrico estimado con aerotermia (kWh eléctricos/año)
    const aerotermiaElecKwh = usefulThermalKwh / climate.scop;
    const aerotermiaAnnualCostEur = aerotermiaElecKwh * effectiveElecKwh;

    const annualSavingsEur = Math.max(0, safeOldSpend - aerotermiaAnnualCostEur);
    const savedFinalKwh = Math.max(0, oldPrimaryKwh - aerotermiaElecKwh);
    const suggestedCaeEur = oldSys.caeEligibleFossil
      ? Math.round(Math.min(1800, Math.max(SOLAR_CFG.caeReference.defaultEstimateEur, savedFinalKwh * 0.085)) / 50) * 50
      : 0;

    // Desglose de ayudas (base IRPF neta de subvenciones directas y CAE)
    const caeEur = Math.min(grossCost * 0.3, Math.max(0, Number.isFinite(caeAmountEur) ? caeAmountEur : 0));
    const grantOrIbiEur = Math.min(
      grossCost * 0.5,
      Math.max(0, Number.isFinite(regionalGrantOrIbiEur) ? regionalGrantOrIbiEur : 0)
    );

    const irpfOpt = IRPF_OPTIONS.find((o) => o.id === irpfOptionId) || IRPF_OPTIONS[2];
    const netBaseForIrpf = Math.max(0, grossCost - caeEur - grantOrIbiEur);
    const cappedIrpfBase = Math.min(netBaseForIrpf, irpfOpt.maxAnnualBaseEur);
    const irpfDeductionEur =
      irpfOpt.ratePct > 0
        ? Math.min(cappedIrpfBase * (irpfOpt.ratePct / 100), irpfOpt.maxDeductionEur)
        : 0;

    const totalAidEur = irpfDeductionEur + caeEur + grantOrIbiEur;
    const netInvestmentEur = Math.max(1000, grossCost - totalAidEur);

    const paybackWithAidYears = annualSavingsEur > 0 ? netInvestmentEur / annualSavingsEur : 0;
    const paybackWithoutAidYears = annualSavingsEur > 0 ? grossCost / annualSavingsEur : 0;
    const yearsSavedByAid = Math.max(0, paybackWithoutAidYears - paybackWithAidYears);

    // Proyección acumulada a 15 años (inflación energía 2%/año de es-energy-2026.json)
    const inf = SOLAR_CFG.systemDefaults.electricityInflationRate;
    const horizonYears = 15;
    interface YearlyRow {
      year: number;
      annualSaving: number;
      cumulativeSaving: number;
      netBalanceWithAid: number;
      netBalanceWithoutAid: number;
    }

    const yearly: YearlyRow[] = [];
    let cumSaving = 0;
    for (let yr = 1; yr <= horizonYears; yr++) {
      const yrSaving = annualSavingsEur * Math.pow(1 + inf, yr - 1);
      cumSaving += yrSaving;
      yearly.push({
        year: yr,
        annualSaving: yrSaving,
        cumulativeSaving: cumSaving,
        netBalanceWithAid: cumSaving - netInvestmentEur,
        netBalanceWithoutAid: cumSaving - grossCost,
      });
    }

    const milestoneYears = [1, 3, 5, 8, 10, 12, 15];
    const summaryRows = yearly.filter((r) => milestoneYears.includes(r.year));
    const net15YWithAid = yearly[yearly.length - 1]?.netBalanceWithAid ?? 0;

    const chartPoints = [1, 3, 5, 8, 10, 12, 15].map((yr) => {
      const row = yearly[yr - 1];
      return {
        label: `Año ${yr}`,
        principal: Math.round(totalAidEur),
        interest: Math.round(row ? row.cumulativeSaving : 0),
      };
    });

    return {
      province,
      isForal,
      climate,
      oldSys,
      grossCost,
      safeOldSpend,
      baseElecKwh,
      effectiveElecKwh,
      usefulThermalKwh,
      aerotermiaElecKwh,
      aerotermiaAnnualCostEur,
      annualSavingsEur,
      savedFinalKwh,
      suggestedCaeEur,
      irpfOpt,
      irpfDeductionEur,
      caeEur,
      grantOrIbiEur,
      totalAidEur,
      netInvestmentEur,
      paybackWithAidYears,
      paybackWithoutAidYears,
      yearsSavedByAid,
      net15YWithAid,
      summaryRows,
      chartPoints,
    };
  }, [
    provinceCode,
    oldSystemId,
    effectiveGrossCost,
    annualOldSpendEur,
    irpfOptionId,
    caeAmountEur,
    regionalGrantOrIbiEur,
  ]);

  const buildReportPayload = (): ClientReportPayload => ({
    filenameBase: `ayudas-aerotermia-${sim.province.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}`,
    reportTitle: `Estudio de Ayudas Aerotermia y Cambio de Caldera — ${sim.province.name}`,
    reportSubtitle: `${sim.province.community} (${sim.climate.label} · SCOP ${sim.climate.scop.toFixed(1)}) | Sustitución de ${sim.oldSys.label}`,
    parameters: [
      { label: 'Provincia / Zona Climática', value: `${sim.province.name} (Zona ${sim.climate.zone} · SCOP ${sim.climate.scop.toFixed(1)})` },
      { label: 'Vivienda y Superficie', value: `${housingType === 'chalet' ? 'Chalet / Unifamiliar' : 'Piso'} · ${areaM2} m²` },
      { label: 'Sistema Sustituido', value: `${sim.oldSys.label} (${formatCurrencyCompact(sim.safeOldSpend)}/año)` },
      { label: 'Inversión Bruta Estimada', value: formatCurrencyCompact(sim.grossCost) },
      { label: 'Deducción IRPF Seleccionada', value: `${sim.irpfOpt.ratePct}% (${formatCurrencyCompact(sim.irpfDeductionEur)})` },
      { label: 'CAE + Subvención/IBI', value: `${formatCurrencyCompact(sim.caeEur)} + ${formatCurrencyCompact(sim.grantOrIbiEur)}` },
    ],
    highlights: [
      { label: 'Inversión Neta Estimada', value: formatCurrencyCompact(sim.netInvestmentEur) },
      { label: 'Total Ayudas y Deducciones', value: formatCurrencyCompact(sim.totalAidEur) },
      { label: 'Ahorro Anual Orientativo', value: `${formatCurrencyCompact(sim.annualSavingsEur)}/año` },
      { label: 'Amortización Con Ayudas', value: `${sim.paybackWithAidYears.toFixed(1)} años` },
      { label: 'Balance Neto a 15 Años', value: formatCurrencyCompact(sim.net15YWithAid) },
    ],
    tables: [
      {
        heading: 'Desglose de Inversión Neta y Ayudas (EUR)',
        headers: ['Concepto', 'Importe (€)'],
        rows: [
          ['Presupuesto bruto instalación aerotermia', formatCurrency(sim.grossCost)],
          [`(−) Deducción IRPF (${sim.irpfOpt.ratePct}%)`, `-${formatCurrency(sim.irpfDeductionEur)}`],
          ['(−) Monetización CAE estimada', `-${formatCurrency(sim.caeEur)}`],
          ['(−) Subvención autonómica / bonificación IBI', `-${formatCurrency(sim.grantOrIbiEur)}`],
          ['Inversión neta estimada tras ayudas', formatCurrency(sim.netInvestmentEur)],
        ],
      },
      {
        heading: 'Proyección Acumulada de Ahorro a 15 Años (EUR)',
        headers: ['Año', 'Ahorro Anual', 'Ahorro Acumulado', 'Balance Neto (Con Ayudas)', 'Balance Neto (Sin Ayudas)'],
        rows: sim.summaryRows.map((row) => [
          `Año ${row.year}`,
          formatCurrency(row.annualSaving),
          formatCurrency(row.cumulativeSaving),
          formatCurrency(row.netBalanceWithAid),
          formatCurrency(row.netBalanceWithoutAid),
        ]),
      },
    ],
    verdictNote: `Al sustituir ${sim.oldSys.shortLabel.toLowerCase()} por aerotermia en ${sim.province.name}, las ayudas reducen el desembolso neto de ${formatCurrencyCompact(sim.grossCost)} a ${formatCurrencyCompact(sim.netInvestmentEur)} y acortan el retorno de ${sim.paybackWithoutAidYears.toFixed(1)} a ${sim.paybackWithAidYears.toFixed(1)} años.`,
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* PANEL DE ENTRADAS */}
        <div className="lg:col-span-5 space-y-5 editorial-card p-6">
          <div className="border-b border-[#E5E2DA] pb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
              1. Ubicación, Vivienda y Caldera Actual
            </span>
          </div>

          <div>
            <label htmlFor="aero-prov" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Provincia / Comunidad Autónoma (52 territorios)
            </label>
            <select
              id="aero-prov"
              value={provinceCode}
              onChange={(e) => setProvinceCode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            >
              {PROVINCES.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} — {p.community}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-[#4B5563]">
              {sim.climate.label} · Rendimiento estacional orientativo{' '}
              <strong className="font-mono text-[#1B4D3E]">SCOP {sim.climate.scop.toFixed(1)}</strong>
            </p>
            {sim.isForal && (
              <p className="mt-1.5 rounded-lg border border-[#F3DFC4] bg-[#FDF6EC] px-2.5 py-1.5 text-[11px] text-[#C87A19]">
                Territorio foral (País Vasco / Navarra): verifica las deducciones autonómicas específicas de tu Hacienda Foral en lugar del IRPF estatal.
              </p>
            )}
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#14181F] mb-1.5">Tipo de vivienda</span>
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'piso', label: 'Piso / Vivienda en bloque' },
                { id: 'chalet', label: 'Chalet / Unifamiliar' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleHousingChange(opt.id)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    housingType === opt.id
                      ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                      : 'border-[#E5E2DA] bg-[#F1EFEA] text-[#14181F] hover:border-[#1B4D3E]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-[#14181F] mb-1.5">
              <label htmlFor="aero-ayuda-m2">Superficie aproximada a climatizar</label>
              <span className="font-mono text-[#1B4D3E]">{areaM2} m²</span>
            </div>
            <input
              id="aero-ayuda-m2"
              type="range"
              min={50}
              max={350}
              step={5}
              value={areaM2}
              onChange={(e) => setAreaM2(Number(e.target.value))}
              className="w-full accent-[#1B4D3E]"
            />
          </div>

          <div>
            <label htmlFor="aero-old-sys" className="block text-xs font-semibold text-[#14181F] mb-1.5">
              Sistema actual que vas a sustituir
            </label>
            <select
              id="aero-old-sys"
              value={oldSystemId}
              onChange={(e) => handleOldSystemChange(e.target.value as OldSystemId)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
            >
              {OLD_SYSTEMS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[#4B5563]">{sim.oldSys.note}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="aero-old-spend" className="block text-xs font-semibold text-[#14181F] mb-1">
                Gasto actual calef. + ACS (€/año)
              </label>
              <input
                id="aero-old-spend"
                type="number"
                min={300}
                max={8000}
                step={50}
                value={annualOldSpendEur}
                onChange={(e) => setAnnualOldSpendEur(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="aero-gross-cost" className="block text-xs font-semibold text-[#14181F]">
                  Presupuesto bruto (€)
                </label>
                {customGrossCost !== null && (
                  <button
                    type="button"
                    onClick={() => setCustomGrossCost(null)}
                    className="cursor-pointer text-[10px] font-semibold text-[#1B4D3E] underline"
                  >
                    Sugerido
                  </button>
                )}
              </div>
              <input
                id="aero-gross-cost"
                type="number"
                min={3000}
                max={45000}
                step={100}
                value={effectiveGrossCost}
                onChange={(e) => setCustomGrossCost(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#E5E2DA] pt-4 space-y-4">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
              2. Deducciones IRPF, CAE y Subvenciones
            </span>

            <div>
              <label htmlFor="aero-irpf" className="block text-xs font-semibold text-[#14181F] mb-1.5">
                Tramo orientativo de deducción IRPF
              </label>
              <select
                id="aero-irpf"
                value={irpfOptionId}
                onChange={(e) => setIrpfOptionId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] text-xs font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
              >
                {IRPF_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-[#4B5563]">
                {sim.irpfOpt.requirement} La aplicación efectiva y prórroga vigente dependen de la normativa estatal y de registrar el CEE previo y posterior.
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E2DA] bg-[#F7F6F2] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="aero-cae" className="text-xs font-semibold text-[#14181F]">
                  Monetización CAE estimada (€)
                </label>
                {sim.suggestedCaeEur > 0 && (
                  <button
                    type="button"
                    onClick={() => setCaeAmountEur(sim.suggestedCaeEur)}
                    className="cursor-pointer text-[11px] font-semibold text-[#1B4D3E] underline"
                  >
                    Estimar (~{formatCurrencyCompact(sim.suggestedCaeEur)})
                  </button>
                )}
              </div>
              <input
                id="aero-cae"
                type="number"
                min={0}
                max={5000}
                step={50}
                value={caeAmountEur}
                onChange={(e) => setCaeAmountEur(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] bg-white font-mono text-sm font-semibold text-[#14181F] focus:border-[#1B4D3E] focus:outline-none"
              />
              <p className="text-[11px] text-[#4B5563] leading-relaxed">
                Importe orientativo según ahorro certificado al retirar caldera fósil ({formatNumber(Math.round(sim.savedFinalKwh))} kWh/año). Depende del acuerdo con el instalador o sujeto delegado.
              </p>
            </div>

            <div>
              <label htmlFor="aero-grant" className="block text-xs font-semibold text-[#14181F] mb-1">
                Subvención autonómica o bonificación IBI estimada (€)
              </label>
              <input
                id="aero-grant"
                type="number"
                min={0}
                max={12000}
                step={100}
                value={regionalGrantOrIbiEur}
                onChange={(e) => setRegionalGrantOrIbiEur(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] font-mono text-sm font-semibold text-[#14181F] focus:bg-white focus:border-[#1B4D3E] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[#4B5563]">
                Por defecto 0 € (criterio conservador). Añade un importe solo si existe convocatoria abierta en tu CCAA u ordenanza municipal de IBI.
              </p>
            </div>
          </div>
        </div>

        {/* PANEL DE RESULTADOS */}
        <div className="lg:col-span-7 space-y-5">
          <div
            data-result-panel="true"
            className="editorial-card p-6 border-t-4 border-t-[#1B4D3E]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
                  Inversión neta estimada tras ayudas · {sim.province.name}
                </span>
                <p
                  data-primary-value="true"
                  className="mt-1 font-mono text-3xl sm:text-4xl font-bold text-[#14181F] tabular-nums"
                >
                  {formatCurrencyCompact(sim.netInvestmentEur)}
                </p>
                <p className="mt-1 text-xs text-[#4B5563]">
                  Frente a {formatCurrencyCompact(sim.grossCost)} de presupuesto bruto (reducción estimada de{' '}
                  <strong className="font-mono text-[#1B4D3E]">{formatCurrencyCompact(sim.totalAidEur)}</strong>)
                </p>
              </div>

              <div className="rounded-xl border border-[#F3DFC4] bg-[#FDF6EC] px-3.5 py-2 text-right">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#C87A19]">
                  Amortización con ayudas
                </span>
                <span className="font-mono text-xl font-bold text-[#C87A19] tabular-nums">
                  {sim.paybackWithAidYears > 0 ? `${sim.paybackWithAidYears.toFixed(1)} años` : '—'}
                </span>
              </div>
            </div>

            {/* Desglose en cascada */}
            <div className="mt-5 overflow-hidden rounded-xl border border-[#E5E2DA]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F1EFEA] text-[11px] font-bold uppercase text-[#4B5563]">
                  <tr>
                    <th className="px-3.5 py-2.5">Concepto del cambio de caldera</th>
                    <th className="px-3.5 py-2.5 text-right">Importe estimado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E2DA] bg-white font-mono tabular-nums">
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans font-medium text-[#14181F]">Inversión bruta instalación aerotermia</td>
                    <td className="px-3.5 py-2.5 text-right font-semibold text-[#14181F]">{formatCurrencyCompact(sim.grossCost)}</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans text-[#4B5563]">(−) Deducción IRPF ({sim.irpfOpt.ratePct}% sobre base neta)</td>
                    <td className="px-3.5 py-2.5 text-right font-semibold text-[#1B4D3E]">−{formatCurrencyCompact(sim.irpfDeductionEur)}</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans text-[#4B5563]">(−) Monetización CAE (Certificado Ahorro Energético)</td>
                    <td className="px-3.5 py-2.5 text-right font-semibold text-[#1B4D3E]">−{formatCurrencyCompact(sim.caeEur)}</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5 font-sans text-[#4B5563]">(−) Subvención autonómica / bonificación IBI</td>
                    <td className="px-3.5 py-2.5 text-right font-semibold text-[#1B4D3E]">−{formatCurrencyCompact(sim.grantOrIbiEur)}</td>
                  </tr>
                  <tr className="bg-[#F7F6F2]">
                    <td className="px-3.5 py-2.5 font-sans font-bold text-[#14181F]">Inversión neta estimada a financiar o pagar</td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-[#14181F]">{formatCurrencyCompact(sim.netInvestmentEur)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* KPIs operativos */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#E5E2DA] bg-[#F7F6F2] p-3.5">
                <span className="text-[11px] font-semibold text-[#4B5563]">Ahorro anual estimado</span>
                <p className="mt-1 font-mono text-lg font-bold text-[#1B4D3E] tabular-nums">
                  {formatCurrencyCompact(sim.annualSavingsEur)}/año
                </p>
                <span className="text-[11px] text-[#4B5563]">
                  Aerotermia: {formatCurrencyCompact(sim.aerotermiaAnnualCostEur)}/año
                </span>
              </div>

              <div className="rounded-xl border border-[#E5E2DA] bg-[#F7F6F2] p-3.5">
                <span className="text-[11px] font-semibold text-[#4B5563]">Payback sin ayudas vs. con ayudas</span>
                <p className="mt-1 font-mono text-lg font-bold text-[#14181F] tabular-nums">
                  {sim.paybackWithoutAidYears.toFixed(1)} → {sim.paybackWithAidYears.toFixed(1)} a
                </p>
                <span className="text-[11px] text-[#1B4D3E] font-medium">
                  Acorta {sim.yearsSavedByAid.toFixed(1)} años el retorno
                </span>
              </div>

              <div className="rounded-xl border border-[#E5E2DA] bg-[#F7F6F2] p-3.5">
                <span className="text-[11px] font-semibold text-[#4B5563]">Balance neto a 15 años</span>
                <p className="mt-1 font-mono text-lg font-bold text-[#1B4D3E] tabular-nums">
                  {formatCurrencyCompact(sim.net15YWithAid)}
                </p>
                <span className="text-[11px] text-[#4B5563]">Inflación energía 2%/año</span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] px-3.5 py-2.5 text-[11px] text-[#4B5563] leading-relaxed">
              <strong>Supuestos técnicos:</strong> demanda térmica estimada de{' '}
              <span className="font-mono text-[#14181F]">{formatNumber(Math.round(sim.usefulThermalKwh))} kWh/año</span>,
              precio efectivo eléctrico de{' '}
              <span className="font-mono text-[#14181F]">{sim.effectiveElecKwh.toFixed(3)} €/kWh</span> (incluye IEE 5,1127% + IVA 21%) y{' '}
              <span className="font-mono text-[#14181F]">SCOP {sim.climate.scop.toFixed(1)}</span> (Zona {sim.climate.zone}).
            </div>
          </div>

          <BreakdownBar
            title="Estructura de financiación de la inversión bruta"
            segments={[
              { label: 'Inversión neta', value: sim.netInvestmentEur, color: '#14181F' },
              { label: 'Deducción IRPF', value: sim.irpfDeductionEur, color: '#1B4D3E' },
              { label: 'CAE', value: sim.caeEur, color: '#C87A19' },
              { label: 'Subvención / IBI', value: sim.grantOrIbiEur, color: '#0EA5E9' },
            ]}
            formatValue={formatCurrencyCompact}
          />

          <ComparisonBars
            title={`Gasto anual estimado: ${sim.oldSys.shortLabel} vs. Aerotermia`}
            items={[
              {
                label: `Sistema actual (${sim.oldSys.shortLabel})`,
                value: sim.safeOldSpend,
                color: '#C87A19',
              },
              {
                label: `Aerotermia (Zona ${sim.climate.zone} · SCOP ${sim.climate.scop.toFixed(1)})`,
                value: sim.aerotermiaAnnualCostEur,
                color: '#1B4D3E',
              },
            ]}
            formatValue={(v) => `${formatCurrencyCompact(v)}/año`}
          />

          <EvolutionChart
            title="Retorno acumulado: Ayudas + Ahorro energético (15 años)"
            principalLabel="Ayudas (IRPF + CAE + Subv.)"
            interestLabel="Ahorro energético acumulado"
            principalColor="#C87A19"
            interestColor="#1B4D3E"
            data={sim.chartPoints}
            formatValue={formatCurrencyCompact}
          />

          <div className="rounded-xl border border-[#F3DFC4] bg-[#FDF6EC] p-4 text-xs leading-relaxed text-[#4B5563]">
            <strong className="text-[#14181F]">Aviso importante sobre ayudas e incentivos:</strong> Los importes de deducción IRPF, monetización CAE y subvenciones autonómicas o bonificaciones de IBI son orientativos y no constituyen garantía de concesión. La deducción estatal en IRPF exige Certificado de Eficiencia Energética (CEE) previo y posterior registrado, pago por medios trazables (no efectivo) y verificar la prórroga vigente ante la AEAT, el IDAE y tu consejería autonómica.
          </div>
        </div>
      </div>

      <ReportExportButtons getPayload={buildReportPayload} />
    </div>
  );
}
