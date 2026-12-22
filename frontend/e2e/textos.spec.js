import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Los dos diccionarios de cada zona tienen las mismas claves y cada frase los
// mismos {huecos}: una traduccion a medias no llega a la web

const CARPETA = fileURLToPath(new URL('../src/i18n/textos/', import.meta.url));

function hojas(nodo, ruta = '', fuera = {}) {
  for (const [clave, valor] of Object.entries(nodo)) {
    const aqui = ruta ? ruta + '.' + clave : clave;
    if (valor && typeof valor === 'object') hojas(valor, aqui, fuera);
    else fuera[aqui] = String(valor);
  }
  return fuera;
}

const huecos = (texto) => (texto.match(/\{\w+\}/g) || []).sort().join(' ');

test('cada zona dice lo mismo en ingles y en espanol', async ({}, info) => {
  test.skip(info.project.name !== 'escritorio', 'basta con mirarlo una vez');
  // rawg.js solo traduce datos de RAWG: en ingles queda vacio a proposito
  const archivos = readdirSync(CARPETA).filter((f) => f.endsWith('.js') && f !== 'rawg.js');
  expect(archivos.length).toBeGreaterThan(0);
  for (const archivo of archivos) {
    const { default: zona } = await import(pathToFileURL(CARPETA + archivo).href);
    const en = hojas(zona.en);
    const es = hojas(zona.es);
    expect(Object.keys(es).sort(), archivo + ': mismas claves').toEqual(Object.keys(en).sort());
    for (const clave of Object.keys(en)) {
      expect(huecos(es[clave]), archivo + ' ' + clave + ': mismos huecos').toBe(huecos(en[clave]));
      expect(es[clave].trim(), archivo + ' ' + clave + ': no vacia').not.toBe('');
    }
  }
});
