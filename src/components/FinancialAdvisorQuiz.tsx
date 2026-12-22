import React, { useState } from 'react';

type EnergyGoal = 'solar' | 'coche' | 'tarifa' | 'aerotermia';

interface EnergyRecommendation {
  title: string;
  summary: string;
  calculatorHref: string;
  calculatorLabel: string;
  guideHref: string;
  guideLabel: string;
}

const RECOMMENDATIONS: Record<EnergyGoal, EnergyRecommendation> = {
  solar: {
    title: 'Plan ideal: Autoconsumo Solar + Deducción IRPF (20%-60%)',
    summary:
      'Tu vivienda tiene un alto potencial para recortar entre un 55% y un 80% la factura de la luz mediante paneles fotovoltaicos y compensación con Batería Virtual.',
    calculatorHref: '/calculadora-placas-solares-autoconsumo/',
    calculatorLabel: 'Calcular Placas Solares y Amortización',
    guideHref: '/guias/rentabilidad-placas-solares-espana-2026/',
    guideLabel: 'Leer guía: Rentabilidad placas solares 2026',
  },
  coche: {
    title: 'Plan ideal: Movilidad Eléctrica + Punto de Recarga (IRPF 15%)',
    summary:
      'Con tu kilometraje anual, cargar en casa en tarifa valle reduce el gasto por cada 100 km por debajo de 2 € frente a los casi 10 € de la gasolina.',
    calculatorHref: '/calculadora-coche-electrico-vs-gasolina/',
    calculatorLabel: 'Comparar Coche Eléctrico vs. Gasolina',
    guideHref: '/guias/cuanto-cuesta-cargar-coche-electrico-casa/',
    guideLabel: 'Leer guía: Cuánto cuesta cargar en casa',
  },
  tarifa: {
    title: 'Plan ideal: Optimización de Tarifa Eléctrica 2.0TD y Potencia',
    summary:
      'Antes de realizar obras, puedes ahorrar cientos de euros al año cambiando de PVPC a una tarifa fija 24h competitiva o ajustando tu potencia contratada.',
    calculatorHref: '/comparador-tarifa-luz-pvpc-fija/',
    calculatorLabel: 'Comparar Tarifa PVPC vs. Fija',
    guideHref: '/guias/tarifa-luz-pvpc-vs-fija-espana/',
    guideLabel: 'Leer guía: Tarifa PVPC vs. Fija',
  },
  aerotermia: {
    title: 'Plan ideal: Sustituir caldera de gas por Aerotermia eficiente',
    summary:
      'La bomba de calor aerotermia reduce drásticamente el gasto de calefacción y agua caliente en pisos y chalets, además de optar a deducciones de IRPF.',
    calculatorHref: '/calculadora-aerotermia-vs-gas/',
    calculatorLabel: 'Calcular Aerotermia vs. Gas Natural',
    guideHref: '/guias/aerotermia-pisos-chalets-espana/',
    guideLabel: 'Leer guía: Aerotermia en pisos y chalets',
  },
};

export default function FinancialAdvisorQuiz() {
  const [step, setStep] = useState(1);
  const [housing, setHousing] = useState('Chalet o vivienda unifamiliar');
  const [billRange, setBillRange] = useState('80 € - 140 € / mes');
  const [vehicle, setVehicle] = useState('Coche gasolina / diésel (buscando cambio)');
  const [goal, setGoal] = useState<EnergyGoal>('solar');

  const rec = RECOMMENDATIONS[goal];

  return (
    <div className="editorial-card overflow-hidden">
      <div className="border-b border-[#E5E2DA] bg-[#F1EFEA] px-6 py-4 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">
          Diagnóstico de Ahorro Energético · Paso {Math.min(step, 4)} de 4
        </span>
        <div className="w-32 h-2 bg-[#E5E2DA] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1B4D3E] transition-all duration-300"
            style={{ width: `${(Math.min(step, 4) / 4) * 100}%` }}
          />
        </div>
      </div>

      <div className="p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#14181F]">1. ¿En qué tipo de vivienda resides en España?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                'Chalet o vivienda unifamiliar',
                'Adosado o pareado con tejado propio',
                'Piso en comunidad de vecinos',
                'Segunda residencia / vivienda vacía',
              ].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setHousing(opt);
                    setStep(2);
                  }}
                  className="p-4 rounded-xl border border-[#E5E2DA] bg-[#F7F6F2] hover:border-[#1B4D3E] hover:bg-white text-left text-sm font-semibold text-[#14181F] transition-colors cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#14181F]">2. ¿Cuál es tu factura mensual media de luz?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {['Menos de 60 € / mes', '60 € - 100 € / mes', '100 € - 180 € / mes', 'Más de 180 € / mes'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setBillRange(opt);
                    setStep(3);
                  }}
                  className="p-4 rounded-xl border border-[#E5E2DA] bg-[#F7F6F2] hover:border-[#1B4D3E] hover:bg-white text-left text-sm font-semibold text-[#14181F] transition-colors cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setStep(1)} className="text-xs font-semibold text-[#4B5563] hover:text-[#14181F] cursor-pointer">
              ← Volver
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#14181F]">3. ¿Qué vehículo utilizas habitualmente?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                'Gasolina o diésel',
                'Híbrido o eléctrico',
                'Sin coche habitual',
              ].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setVehicle(opt);
                    setStep(4);
                  }}
                  className="p-4 rounded-xl border border-[#E5E2DA] bg-[#F7F6F2] hover:border-[#1B4D3E] hover:bg-white text-left text-sm font-semibold text-[#14181F] transition-colors cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setStep(2)} className="text-xs font-semibold text-[#4B5563] hover:text-[#14181F] cursor-pointer">
              ← Volver
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#14181F]">4. ¿Cuál es tu prioridad principal de ahorro?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'solar' as EnergyGoal, label: 'Instalar placas solares y reducir factura' },
                { id: 'tarifa' as EnergyGoal, label: 'Cambiar a mejor tarifa de luz sin obras' },
                { id: 'coche' as EnergyGoal, label: 'Evaluar coche eléctrico y cargador en casa' },
                { id: 'aerotermia' as EnergyGoal, label: 'Sustituir gas por aerotermia eficiente' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setGoal(opt.id);
                    setStep(5);
                  }}
                  className="p-4 rounded-xl border border-[#E5E2DA] bg-[#F7F6F2] hover:border-[#1B4D3E] hover:bg-white text-left text-sm font-semibold text-[#14181F] transition-colors cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setStep(3)} className="text-xs font-semibold text-[#4B5563] hover:text-[#14181F] cursor-pointer">
              ← Volver
            </button>
          </div>
        )}

        {step >= 5 && (
          <div className="space-y-5">
            <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full border border-[#F3DFC4] bg-[#FDF6EC] text-[#C87A19] text-xs font-semibold">
              {housing} · {billRange} · {vehicle}
            </div>
            <h2 className="text-2xl font-bold text-[#14181F]">{rec.title}</h2>
            <p className="text-sm text-[#4B5563] leading-relaxed">{rec.summary}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={rec.calculatorHref}
                className="px-5 py-3 rounded-xl bg-[#1B4D3E] hover:bg-[#13382D] text-white text-sm font-semibold transition-colors"
              >
                {rec.calculatorLabel} →
              </a>
              <a
                href={rec.guideHref}
                className="px-5 py-3 rounded-xl border border-[#E5E2DA] bg-[#F1EFEA] hover:bg-[#E5E2DA] text-[#14181F] text-sm font-semibold transition-colors"
              >
                {rec.guideLabel}
              </a>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl border border-[#E5E2DA] text-xs font-semibold text-[#4B5563] hover:text-[#14181F] cursor-pointer"
              >
                Reiniciar diagnóstico
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
