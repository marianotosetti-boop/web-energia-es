export const countryCode = 'ES' as const;
export const locale = 'es-ES' as const;
export const currency = 'EUR' as const;
export const currencySymbol = '€' as const;
export const brandName = 'FocoEnergía' as const;
export const brandSubtitle = 'by FocoFinanciero' as const;
export const domain = 'energia.focofinancieroes.com' as const;
export const contactEmail = 'contacto@focofinancieroes.com' as const;
export const legalEntity = 'FocoFinanciero Digital' as const;

export const adsEnabled = true;

/** ID de publicador de Google AdSense (ej. 'ca-pub-XXXXXXXXXXXXXXXX'). Vacío = sin anuncios. */
export const adsenseClientId: string = '';

/** URL de Web App de Google Apps Script para capturar leads de alertas de luz y subvenciones */
export const rateAlertWebhookUrl: string = 'https://script.google.com/macros/s/AKfycbzVPPsghxsoTQ1kbz2pmGL2tpfuPvTUgbCwnXcE3yJ-qRqTXrOYSWpjkWzaC9m-tqlaxQ/exec';

/** URL pública de Google Sheets publicado como CSV para sobrescribir affiliates.json en vivo */
export const affiliatesSheetCsvUrl: string = '';

export const regulatoryDisclaimer =
  'Los resultados mostrados por esta herramienta tienen carácter meramente informativo, educativo y orientativo. No constituyen oferta técnica vinculante, certificado energético oficial ni asesoramiento fiscal personalizado. Antes de contratar una instalación solar, aerotermia o cambio de tarifa eléctrica, solicita presupuesto cerrado y verifica deducciones IRPF e IBI vigentes ante la Agencia Tributaria, tu Ayuntamiento y el IDAE.';

export const affiliateDisclosure =
  'Aviso de transparencia comercial: Algunos enlaces incluidos en las tablas comparativas son enlaces de afiliación o captación de presupuesto con instaladores solares, comercializadoras o proveedores autorizados en España. Si solicitas estudio o contratas a través de ellos, podemos recibir una compensación sin ningún coste adicional para ti.';

export const siteConfig = {
  countryCode,
  locale,
  currency,
  currencySymbol,
  brandName,
  brandSubtitle,
  domain,
  siteUrl: `https://${domain}`,
  contactEmail,
  legalEntity,
  adsenseClientId,
  rateAlertWebhookUrl,
  adsEnabled,
  affiliatesSheetCsvUrl,
  regulatoryDisclaimer,
  affiliateDisclosure,
} as const;

export type SiteConfig = typeof siteConfig;
