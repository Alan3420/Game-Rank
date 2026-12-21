import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { montarApi, sinApertura } from './apiFalsa.js';
import { SALE, VIAJE, RECORRE } from '../src/utils/movimiento.js';

// Toda la galeria se mueve con las mismas curvas y tiempos: los de CSS y los
// de JS no pueden separarse, y ninguna regla puede pedir un token que no existe

const SRC = fileURLToPath(new URL('../src/', import.meta.url));

function estilos(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name);
    if (e.isDirectory()) return estilos(ruta);
    return /\.(css|vue)$/.test(e.name) ? [ruta] : [];
  });
}

test('las curvas de JS son las mismas que las de CSS', async ({ page }) => {
  await sinApertura(page);
  await montarApi(page, null);
  await page.goto('/privacidad');
  const css = await page.evaluate(() => {
    const raiz = getComputedStyle(document.documentElement);
    return ['--gd-ease', '--gd-ease-viaje', '--gd-ease-recorre'].map((n) => raiz.getPropertyValue(n).replace(/\s/g, ''));
  });
  expect(css).toEqual([SALE, VIAJE, RECORRE].map((c) => c.replace(/\s/g, '')));
});

test('ninguna regla usa un token de movimiento sin definir', async () => {
  const definidos = new Set(readFileSync(join(SRC, 'styles/card-world.css'), 'utf8')
    .match(/--gd-(ease|t)[\w-]*(?=\s*:)/g));
  const usados = new Set(estilos(SRC).flatMap((f) => readFileSync(f, 'utf8').match(/var\(--gd-(ease|t)[\w-]*/g) || [])
    .map((u) => u.slice(4)));
  expect([...usados].filter((u) => !definidos.has(u))).toEqual([]);
});
