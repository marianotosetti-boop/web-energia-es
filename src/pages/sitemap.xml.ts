import type { APIRoute } from 'astro';
import { siteConfig } from '../config/site.config';

export const prerender = true;

const INDEXED_PATHS: { path: string; priority: string; changefreq: string }[] = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/comparador-pvpc-vs-mercado-libre-tramos-20td/', priority: '0.95', changefreq: 'weekly' },
  { path: '/calculadora-amortizacion-placas-solares-ayudas-provincia/', priority: '0.95', changefreq: 'weekly' },
  { path: '/calculadora-placas-solares-autoconsumo/', priority: '0.9', changefreq: 'weekly' },
  { path: '/comparador-tarifa-luz-pvpc-fija/', priority: '0.9', changefreq: 'weekly' },
  { path: '/calculadora-bateria-virtual-excedentes/', priority: '0.9', changefreq: 'weekly' },
  { path: '/calculadora-coche-electrico-vs-gasolina/', priority: '0.9', changefreq: 'weekly' },
  { path: '/calculadora-aerotermia-vs-gas/', priority: '0.9', changefreq: 'weekly' },
  { path: '/calculadora-ayudas-aerotermia-cambio-caldera/', priority: '0.95', changefreq: 'weekly' },
  { path: '/recomendador/', priority: '0.85', changefreq: 'monthly' },
  { path: '/guias/', priority: '0.8', changefreq: 'weekly' },
  { path: '/guias/rentabilidad-placas-solares-espana-2026/', priority: '0.8', changefreq: 'monthly' },
  { path: '/guias/deducciones-irpf-ibi-autoconsumo-espana/', priority: '0.8', changefreq: 'monthly' },
  { path: '/guias/tarifa-luz-pvpc-vs-fija-espana/', priority: '0.8', changefreq: 'monthly' },
  { path: '/guias/cuanto-cuesta-cargar-coche-electrico-casa/', priority: '0.75', changefreq: 'monthly' },
  { path: '/guias/aerotermia-pisos-chalets-espana/', priority: '0.75', changefreq: 'monthly' },
  { path: '/sobre-nosotros/', priority: '0.5', changefreq: 'yearly' },
  { path: '/contacto/', priority: '0.5', changefreq: 'yearly' },
  { path: '/aviso-legal/', priority: '0.3', changefreq: 'yearly' },
  { path: '/divulgacion-afiliados/', priority: '0.3', changefreq: 'yearly' },
  { path: '/politica-privacidad/', priority: '0.3', changefreq: 'yearly' },
  { path: '/politica-cookies/', priority: '0.3', changefreq: 'yearly' },
];

export const GET: APIRoute = ({ site }) => {
  const baseUrl = (site ?? new URL(siteConfig.siteUrl)).toString().replace(/\/$/, '');
  const lastmod = new Date().toISOString().slice(0, 10);

  const urlsXml = INDEXED_PATHS.map(
    (entry) => `  <url>
    <loc>${baseUrl}${entry.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  ).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
