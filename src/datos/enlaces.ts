const DOMINIOS_OFICIALES = ['euskadi.eus', 'araba.eus', 'bizkaia.eus', 'gipuzkoa.eus', 'boe.es'];

/** Devuelve la dirección completa si es https y de un dominio oficial; si no, null. */
export function enlaceOficial(direccion: string, base = 'https://www.euskadi.eus'): string | null {
  const completa = direccion.replaceAll('&amp;', '&');
  if (!URL.canParse(completa, base)) return null;
  const url = new URL(completa, base);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const oficial = DOMINIOS_OFICIALES.some(
    (d) => url.hostname === d || url.hostname.endsWith(`.${d}`),
  );
  return oficial ? url.href : null;
}

export function enlacesDeHtml(html: string): string[] {
  const enlaces = [...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) =>
    enlaceOficial(m[1] ?? ''),
  );
  return [...new Set(enlaces.filter((e) => e !== null))];
}
