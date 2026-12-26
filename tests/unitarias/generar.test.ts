import { describe, expect, it } from 'vitest';
import type { Registro } from '../../src/datos/catalogo.ts';
import { generar, URL_CATALOGO } from '../../src/datos/generar.ts';

const AHORA = new Date('2026-12-26T08:00:00Z');
const IVAP = 'https://www.ivap.euskadi.eus';
const GAZ = 'https://www.gazteaukera.euskadi.eus';

function registro(servidor: string, carpeta: string, cambios: Partial<Registro> = {}): Registro {
  return {
    documentName: 'Técnico/a medio/a (Igualdad)',
    rrhhStartDate: '01/12/2026',
    rrhhEndDate: '30/12/2026',
    rrhhSponsor: 'Ayuntamiento de San Sebastián',
    rrhhTerritory: 'Gipuzkoa',
    territory: '',
    municipality: '',
    rrhhVacancies: '',
    rrhhRules: '',
    rrhhType: '',
    physicalUrl: `${servidor}/es/contenidos/empleo_publico/${carpeta}/es_def/index.shtml`,
    dataXML: `${servidor}/${carpeta}/ficha`,
    metadataXML: `${servidor}/${carpeta}/metadatos`,
    ...cambios,
  };
}

const enGazteaukera = (carpeta: string, cambios: Partial<Registro> = {}) =>
  registro(GAZ, carpeta, {
    documentName: IGUALDAD,
    ...cambios,
  });

const latin1 = (texto: string) => Uint8Array.from(texto, (c) => c.charCodeAt(0));
const FICHA = latin1(
  `<?xml version="1.0" encoding="ISO-8859-1"?><rrhh><title><![CDATA[Técnico/a medio/a (Igualdad)]]></title><group><![CDATA[A2]]></group>` +
    `<linguistic_profile><![CDATA[<p>C1C1 de car&#225;cter preceptivo.</p>]]></linguistic_profile>` +
    `<qualification><![CDATA[<p>Diplomatura en Educaci&#243;n Social</p>]]></qualification>` +
    `<town><code>1</code><name><![CDATA[Donostia / San Sebastián]]></name></town></rrhh>`,
);

/** Ficha de Gazteaukera: solo trae título, fechas y lugar. */
const fichaGaz = (titulo: string, resto = '') =>
  latin1(
    `<gazteaukeraIndexableRRHHPosition><title><![CDATA[${titulo}]]></title>${resto}</gazteaukeraIndexableRRHHPosition>`,
  );
const IGUALDAD = '2 plazas de Técnico/a medio (Igualdad) , en el Ayuntamiento de San Sebastián';

function ejecutar(registros: unknown[], archivos: Record<string, Uint8Array> = {}) {
  const leidas: string[] = [];
  const resultado = generar(
    async (url) => {
      leidas.push(url);
      if (url === URL_CATALOGO) return new TextEncoder().encode(JSON.stringify(registros));
      const normal = url.startsWith(GAZ) ? fichaGaz(IGUALDAD) : FICHA;
      const archivo = archivos[url] ?? (url.endsWith('/ficha') ? normal : undefined);
      if (!archivo) throw new Error('respuesta 404');
      return archivo;
    },
    AHORA,
    1,
  );
  return { resultado, leidas };
}

describe('qué convocatorias se muestran', () => {
  it('muestra la que vence hoy y no la que venció ayer', async () => {
    const { plazas } = await ejecutar([
      registro(IVAP, 'hoy', { rrhhEndDate: '26/12/2026' }),
      registro(IVAP, 'ayer', { rrhhEndDate: '25/12/2026' }),
    ]).resultado;
    expect(plazas.map((p) => p.id)).toEqual(['ivap-hoy']);
  });

  it('quita las de otros territorios, pero conserva las que no dicen dónde son', async () => {
    const { plazas } = await ejecutar([
      enGazteaukera('navarra', { rrhhTerritory: 'Comunidad Foral de Navarra' }),
      enGazteaukera('nada', { rrhhTerritory: '', rrhhSponsor: 'UPV' }),
    ]).resultado;
    expect(plazas.map((p) => [p.id, p.zona])).toEqual([['gazteaukera-nada', 'sin-confirmar']]);
  });

  it('sin plazo, conserva la reciente y la de fecha desconocida, y quita la antigua', async () => {
    const sinPlazo = { rrhhStartDate: '', rrhhEndDate: '' };
    const { plazas } = await ejecutar(
      [
        enGazteaukera('empleo_publico_1792656884127', sinPlazo), // Octubre de 2026
        enGazteaukera('empleo_publico_1568390000000', sinPlazo), // Septiembre de 2019
        registro(IVAP, 'vieja', sinPlazo),
        registro(IVAP, 'desconocida', sinPlazo),
      ],
      {
        [`${IVAP}/vieja/metadatos`]: latin1('<createDate>13/09/2018 [15:27]</createDate>'),
        [`${IVAP}/desconocida/metadatos`]: latin1('<nada/>'),
      },
    ).resultado;
    expect(plazas.map((p) => [p.id, p.fin])).toEqual([
      ['gazteaukera-empleo_publico_1792656884127', null],
      ['ivap-desconocida', null],
    ]);
  });
});

describe('fichas detalladas', () => {
  it('añade los requisitos de la ficha del IVAP', async () => {
    const [plaza] = (await ejecutar([registro(IVAP, 'a')]).resultado).plazas;
    expect(plaza).toMatchObject({
      grupo: 'A2',
      municipio: 'Donostia / San Sebastián',
      titulacion: { niveles: ['universitarios'], texto: 'Diplomatura en Educación Social' },
      euskera: { estado: 'exigido', niveles: ['C1'], texto: 'C1C1 de carácter preceptivo.' },
    });
  });

  it('si una ficha falla, muestra la plaza con requisitos sin confirmar y avisa', async () => {
    const buenas = ['a', 'b', 'c', 'd'].map((c) => registro(IVAP, c));
    const { plazas, avisos } = await ejecutar([...buenas, registro(IVAP, 'rota')], {
      [`${IVAP}/rota/ficha`]: latin1('<html>Error</html>'),
    }).resultado;
    const rota = plazas.find((p) => p.id === 'ivap-rota');
    expect(rota?.euskera.estado).toBe('sin-confirmar');
    expect(rota?.titulacion.niveles).toEqual([]);
    expect(avisos).toHaveLength(1);
  });

  it('muestra el título y la cantidad de la ficha, no los del catálogo', async () => {
    const { plazas } = await ejecutar(
      [enGazteaukera('a', { documentName: '8 plazas de Arquitecto/a Técnico/a' })],
      { [`${GAZ}/a/ficha`]: fichaGaz('1 plaza de Médico/a de Empresa', '<town>Zalla</town>') },
    ).resultado;
    expect(plazas[0]).toMatchObject({
      titulo: '1 plaza de Médico/a de Empresa',
      numeroPlazas: 1,
      municipio: 'Zalla',
    });
  });

  it('no arrastra la cantidad del catálogo si la ficha no la dice', async () => {
    const { plazas } = await ejecutar([enGazteaukera('a')], {
      [`${GAZ}/a/ficha`]: fichaGaz('Bolsa de empleo: peón/peona'),
    }).resultado;
    expect(plazas[0]).toMatchObject({ titulo: 'Bolsa de empleo: peón/peona', numeroPlazas: null });
  });

  it('en el IVAP toma la cantidad de las vacantes de la ficha', async () => {
    const { plazas } = await ejecutar([registro(IVAP, 'a')], {
      [`${IVAP}/a/ficha`]: latin1(
        '<rrhh><title>Peón</title><vacancies><![CDATA[24]]></vacancies></rrhh>',
      ),
    }).resultado;
    expect(plazas[0]).toMatchObject({ titulo: 'Peón', numeroPlazas: 24 });
  });

  it.each([
    ['la ficha falla', latin1('<html>Error</html>')],
    ['la ficha viene sin título', fichaGaz('')],
  ])('en Gazteaukera, si %s, no da por bueno el título del catálogo', async (_, ficha) => {
    const buenas = ['a', 'b', 'c', 'd'].map((c) => enGazteaukera(c));
    const { plazas } = await ejecutar([...buenas, enGazteaukera('rota')], {
      [`${GAZ}/rota/ficha`]: ficha,
    }).resultado;
    expect(plazas.find((p) => p.id === 'gazteaukera-rota')).toMatchObject({
      titulo: null,
      numeroPlazas: null,
      fin: '2026-12-30',
    });
  });
});

describe('fichas de Gazteaukera que solo traen título', () => {
  const vacio = { rrhhStartDate: '', rrhhEndDate: '', rrhhSponsor: '' };
  const reciente = 'empleo_publico_1792655174975'; // Octubre de 2026

  it('las quita y avisa de cuántas son', async () => {
    const { plazas, avisos } = await ejecutar([
      enGazteaukera('normal'),
      enGazteaukera(reciente, vacio),
    ]).resultado;
    expect(plazas.map((p) => p.id)).toEqual(['gazteaukera-normal']);
    expect(avisos).toEqual(['Fichas de Gazteaukera quitadas por traer solo el título: 1']);
  });

  it.each([
    ['el catálogo da el organismo', { ...vacio, rrhhSponsor: 'BBK' }, ''],
    ['el catálogo da el plazo', { ...vacio, rrhhEndDate: '30/12/2026' }, ''],
    ['la ficha da el organismo', vacio, '<organizer>BBK</organizer>'],
    ['la ficha da el plazo', vacio, '<endDate>30/12/2026</endDate>'],
  ])('la conserva si %s', async (_, cambios, resto) => {
    const { plazas, avisos } = await ejecutar([enGazteaukera(reciente, cambios)], {
      [`${GAZ}/${reciente}/ficha`]: fichaGaz(IGUALDAD, resto),
    }).resultado;
    expect(plazas).toHaveLength(1);
    expect(avisos).toEqual([]);
  });

  it('conserva la que no se ha podido leer: no se sabe qué trae', async () => {
    const buenas = ['a', 'b', 'c', 'd'].map((x) => enGazteaukera(x));
    const { plazas } = await ejecutar([...buenas, enGazteaukera(reciente, vacio)], {
      [`${GAZ}/${reciente}/ficha`]: latin1('<html>Error</html>'),
    }).resultado;
    expect(plazas).toHaveLength(5);
  });

  it('no afecta al IVAP', async () => {
    const { plazas } = await ejecutar([registro(IVAP, 'a', vacio)], {
      [`${IVAP}/a/metadatos`]: latin1('<nada/>'),
    }).resultado;
    expect(plazas).toHaveLength(1);
  });
});

describe('plazo de la ficha', () => {
  const con = (fin: string) => ({
    [`${IVAP}/a/ficha`]: latin1(`<rrhh><title>Peón</title><endDate>${fin}</endDate></rrhh>`),
  });
  const sinPlazo = registro(IVAP, 'a', { rrhhEndDate: '' });
  const abierta = enGazteaukera('otra');

  it('completa el que falta en el catálogo, también en su enlace', async () => {
    const { plazas } = await ejecutar([sinPlazo], con('15/01/2027')).resultado;
    expect(plazas[0]?.fin).toBe('2027-01-15');
    expect(plazas[0]?.fuentes[0]?.fin).toBe('2027-01-15');
  });

  it('quita la que ya cerró según su ficha y deja la que cierra hoy', async () => {
    const cerrada = await ejecutar([sinPlazo, abierta], con('25/12/2026')).resultado;
    expect(cerrada.plazas.map((p) => p.id)).toEqual(['gazteaukera-otra']);
    const hoy = await ejecutar([sinPlazo], con('26/12/2026')).resultado;
    expect(hoy.plazas).toHaveLength(1);
  });

  it.each(['', '31/02/2027', 'Sin plazo'])('si dice «%s», vale el del catálogo', async (fin) => {
    const { plazas } = await ejecutar([registro(IVAP, 'a')], con(fin)).resultado;
    expect(plazas[0]?.fin).toBe('2026-12-30');
  });
});

describe('plazas repetidas', () => {
  it('une la pareja, usa el plazo más temprano, avisa y conserva los dos enlaces', async () => {
    const { plazas } = await ejecutar([
      registro(IVAP, 'a', { rrhhEndDate: '04/01/2027' }),
      enGazteaukera('b', { rrhhEndDate: '30/12/2026' }),
    ]).resultado;
    expect(plazas).toHaveLength(1);
    expect(plazas[0]).toMatchObject({
      id: 'ivap-a',
      fin: '2026-12-30',
      plazosDistintos: true,
      numeroPlazas: 2,
    });
    expect(plazas[0]?.fuentes.map((f) => [f.fuente, f.fin])).toEqual([
      ['ivap', '2027-01-04'],
      ['gazteaukera', '2026-12-30'],
    ]);
  });

  it('no avisa si los plazos coinciden', async () => {
    const { plazas } = await ejecutar([registro(IVAP, 'a'), enGazteaukera('b')]).resultado;
    expect(plazas.map((p) => p.plazosDistintos)).toEqual([false]);
  });

  it.each([
    ['otro organismo', { rrhhSponsor: 'Ayuntamiento de Errenteria' }],
    ['sin organismo', { rrhhSponsor: '' }],
    ['un plazo muy distinto', { rrhhEndDate: '30/01/2027' }],
  ])('no une si hay %s', async (_, cambios) => {
    const { plazas } = await ejecutar([registro(IVAP, 'a'), enGazteaukera('b', cambios)]).resultado;
    expect(plazas).toHaveLength(2);
  });

  it('forma las parejas con el título de la ficha, no con el del catálogo', async () => {
    const { plazas } = await ejecutar(
      [
        registro(IVAP, 'a'),
        enGazteaukera('b', { documentName: '1 plaza de Médico/a' }),
        enGazteaukera('c'),
      ],
      { [`${GAZ}/c/ficha`]: fichaGaz('1 plaza de Médico/a de Empresa') },
    ).resultado;
    expect(plazas.map((p) => p.fuentes.map((f) => f.url.split('/').at(-3)))).toEqual([
      ['c'],
      ['a', 'b'],
    ]);
  });

  it('si encajan varias, no une ninguna', async () => {
    const dos = await ejecutar([registro(IVAP, 'a'), enGazteaukera('b'), enGazteaukera('c')])
      .resultado;
    expect(dos.plazas).toHaveLength(3);
    const alReves = await ejecutar([registro(IVAP, 'a'), registro(IVAP, 'b'), enGazteaukera('c')])
      .resultado;
    expect(alReves.plazas).toHaveLength(3);
  });
});

describe('datos que no son de fiar: no se genera nada', () => {
  it.each([
    ['catálogo vacío', []],
    ['formato distinto', [{ nombre: 'x' }]],
    ['fecha imposible', [registro(IVAP, 'a', { rrhhEndDate: '31/02/2027' })]],
    ['enlace a un sitio no oficial', [registro('https://malo.com', 'a')]],
    ['ninguna abierta', [registro(IVAP, 'a', { rrhhEndDate: '01/01/2020' })]],
    ['identificadores repetidos', [registro(IVAP, 'a'), registro(IVAP, 'a')]],
  ])('%s', async (_, registros) => {
    await expect(ejecutar(registros).resultado).rejects.toThrow();
  });

  it('si fallan demasiadas fichas', async () => {
    const rota = { [`${IVAP}/a/ficha`]: latin1('') };
    await expect(ejecutar([registro(IVAP, 'a')], rota).resultado).rejects.toThrow('1 de 1 fichas');
  });

  it('descarta un registro malo entre muchos buenos y avisa', async () => {
    const buenos = Array.from({ length: 60 }, (_, i) => enGazteaukera(`g${i}`));
    const { plazas, avisos } = await ejecutar([...buenos, { nombre: 'x' }]).resultado;
    expect(plazas).toHaveLength(60);
    expect(avisos).toHaveLength(1);
  });
});
