// Endereço público do site (usado no mapa do site para o Google).
// Em produção, defina NEXT_PUBLIC_SITE_URL na Vercel com o domínio final
// (ex.: https://freitasimports.com.br). Sem isso, usa o endereço da Vercel.
export function siteUrl() {
  const definido = process.env.NEXT_PUBLIC_SITE_URL;
  if (definido) return definido.replace(/\/$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}
