import React from 'react';
import type { AffiliateOffer } from '../types/affiliates';

interface Props {
  offers: AffiliateOffer[];
}

export default function AffiliateTable({ offers }: Props) {
  const activeOffers = offers.filter((o) => o.activo && o.estado === 'activo');
  if (activeOffers.length === 0) {
    return (
      <div className="p-4 rounded-xl bg-[#F1EFEA] border border-[#E5E2DA] text-xs text-[#4B5563]">
        Comparativa informativa · Verifica condiciones, precios cerrados y convocatorias vigentes directamente con cada instalador autorizado o proveedor en España.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto border border-[#E5E2DA] rounded-xl">
      <table className="w-full text-left text-sm">
        <thead className="bg-[#F1EFEA] border-b border-[#E5E2DA] text-xs uppercase text-[#4B5563]">
          <tr>
            <th className="px-4 py-3">Proveedor</th>
            <th className="px-4 py-3">Beneficio / Estudio</th>
            <th className="px-4 py-3">Requisitos</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E2DA] bg-white">
          {activeOffers.map((o) => (
            <tr key={o.id} className="hover:bg-[#F7F6F2]">
              <td className="px-4 py-3 font-bold text-[#14181F]">{o.nombre}</td>
              <td className="px-4 py-3 font-mono text-[#1B4D3E] font-semibold">{o.tasaOBeneficio}</td>
              <td className="px-4 py-3 text-[#4B5563] text-xs">{o.requisitoClave}</td>
              <td className="px-4 py-3 text-right">
                <a
                  href={o.urlDestino}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="px-3 py-1.5 rounded-lg bg-[#1B4D3E] hover:bg-[#13382D] text-white text-xs font-semibold transition-colors"
                >
                  Solicitar →
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
