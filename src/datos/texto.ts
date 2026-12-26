const ENTIDADES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  euro: '€',
  ordm: 'º',
  ordf: 'ª',
  middot: '·',
  ndash: '–',
  mdash: '—',
  laquo: '«',
  raquo: '»',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  hellip: '…',
};

// «&oacute;» es una «o» más su acento.
const ACENTOS: Record<string, string> = {
  acute: '\u0301',
  grave: '\u0300',
  uml: '\u0308',
  tilde: '\u0303',
  cedil: '\u0327',
};

function conNombre(nombre: string): string | undefined {
  const [, letra = '', acento = ''] = /^([a-z])(acute|grave|uml|tilde|cedil)$/i.exec(nombre) ?? [];
  if (letra) return `${letra}${ACENTOS[acento.toLowerCase()] ?? ''}`.normalize('NFC');
  return ENTIDADES[nombre.toLowerCase()];
}

function caracter(codigo: number, original: string): string {
  return codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : original;
}

/** Convierte el HTML de las fuentes en texto plano. El resultado se muestra siempre como texto. */
export function aTexto(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(
      /&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi,
      (todo, dec?: string, hex?: string, nombre?: string) => {
        if (dec) return caracter(Number.parseInt(dec, 10), todo);
        if (hex) return caracter(Number.parseInt(hex, 16), todo);
        return conNombre(nombre ?? '') ?? todo;
      },
    )
    .replace(/[\s\u00a0\u200b\ufeff]+/g, ' ')
    .replace(/ ([.,;:)])/g, '$1')
    .trim();
}

/** Minúsculas y sin tildes, para comparar. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
