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
    documentName: '2 plazas de Técnico/a medio (Igualdad) , en el Ayuntamiento de San Sebastián',
    ...cambios,
  });

const latin1 = (texto: string) => Uint8Array.from(texto, (c) => c.charCodeAt(0));
const FICHA = latin1(
  `<?xml version="1.0" encoding="ISO-8859-1"?><rrhh><title><![CDATA[Técnico/a]]></title><group><![CDATA[A2]]></group>` +
    `<linguistic_profile><![CDATA[<p>C1C1 de car&#225;cter preceptivo.</p>]]></linguistic_profile>` +
    `<qualification><![CDATA[<p>Diplomatura en Educaci&#243;n Social</p>]]></qualification>` +
    `<town><code>1</code><name><![CDATA[Donostia / San Sebastián]]></name></town></rrhh>`,
);

function ejecutar(registros: unknown[], archivos: Record<string, Uint8Array> = {}) {
  const leidas: string[] = [];
  const resultado = generar(
    async (url) => {
      leidas.push(url);
      if (url === URL_CATALOGO) return new TextEncoder().encode(JSON.stringify(registros));
      const archivo = archivos[url] ?? (url.endsWith('/ficha') ? FICHA : undefined);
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

  it('en Gazteaukera solo pide la ficha si falta el título', async () => {
    const { resultado, leidas } = ejecutar(
      [
        enGazteaukera('con'),
        enGazteaukera('sin', { documentName: 'empleo_publico_1797663330790' }),
      ],
      {
        [`${GAZ}/sin/ficha`]: latin1(
          '<gazteaukeraIndexableRRHHPosition><title><![CDATA[1 plaza de Administrativo/a]]></title><town><![CDATA[Zalla]]></town></gazteaukeraIndexableRRHHPosition>',
        ),
      },
    );
    const { plazas } = await resultado;
    expect(plazas.find((p) => p.id === 'gazteaukera-sin')).toMatchObject({
      titulo: '1 plaza de Administrativo/a',
      municipio: 'Zalla',
    });
    expect(leidas).toEqual([URL_CATALOGO, `${GAZ}/sin/ficha`]);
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
    ['otro puesto', { documentName: '2 plazas de Técnico/a medio (Euskera)' }],
    ['otro organismo', { rrhhSponsor: 'Ayuntamiento de Errenteria' }],
    ['sin organismo', { rrhhSponsor: '' }],
    ['un plazo muy distinto', { rrhhEndDate: '30/01/2027' }],
  ])('no une si hay %s', async (_, cambios) => {
    const { plazas } = await ejecutar([registro(IVAP, 'a'), enGazteaukera('b', cambios)]).resultado;
    expect(plazas).toHaveLength(2);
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
