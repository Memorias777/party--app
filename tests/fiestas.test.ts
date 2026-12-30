import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  agruparEventosPorLugar,
  filtrarEventos,
  parsearEtapasCover,
  precioCorto,
  textoCover,
  type Evento,
  type Filtros,
} from '../src/utils/fiestas.ts';

const base: Evento = {
  id: 1,
  titulo: 'Noche Retro',
  lugar: 'La Reina',
  latitud: 22.77,
  longitud: -102.58,
  fecha_hora: '',
  tiene_cover: false,
  es_byob: false,
  solo_mayores: true,
};
const fiesta = (cambios: Partial<Evento>, fecha = new Date(2026, 10, 6, 22)): Evento => ({
  ...base,
  fecha_hora: fecha.toISOString(),
  ...cambios,
});
const f = (cambios: Partial<Filtros> = {}): Filtros => ({
  texto: '',
  tiempo: 'todos',
  tipo: 'todos',
  soloByob: false,
  soloConCover: false,
  ...cambios,
});

test('a la 1 AM, la fiesta que empezó anoche sigue contando como "hoy"', () => {
  const ev = fiesta({}); // viernes 6 nov, 10 PM
  assert.equal(filtrarEventos([ev], f({ tiempo: 'hoy' }), new Date(2026, 10, 7, 1)).length, 1);
  assert.equal(filtrarEventos([ev], f({ tiempo: 'hoy' }), new Date(2026, 10, 7, 12)).length, 0);
});

test('"esta semana" incluye el domingo en la noche y excluye el lunes', () => {
  const domingo = fiesta({ id: 1 }, new Date(2026, 10, 8, 23));
  const lunes = fiesta({ id: 2 }, new Date(2026, 10, 9, 21));
  const miercoles = new Date(2026, 10, 4, 10);
  assert.deepEqual(filtrarEventos([domingo, lunes], f({ tiempo: 'semana' }), miercoles).map((e) => e.id), [1]);
  const mismoDomingo = new Date(2026, 10, 8, 12);
  assert.deepEqual(filtrarEventos([domingo, lunes], f({ tiempo: 'semana' }), mismoDomingo).map((e) => e.id), [1]);
});

test('la búsqueda ignora acentos y revisa géneros', () => {
  const ev = fiesta({ generos: ['Reggaetón'] });
  assert.equal(filtrarEventos([ev], f({ texto: 'reggaeton' })).length, 1);
  assert.equal(filtrarEventos([ev], f({ texto: 'techno' })).length, 0);
});

test('mismo lugar = un solo pin; coordenadas inválidas no llegan al mapa', () => {
  const grupos = agruparEventosPorLugar([
    fiesta({ id: 1 }),
    fiesta({ id: 2, lugar: ' la reina ' }),
    fiesta({ id: 3, lugar: 'Roto', latitud: null as unknown as number }),
    fiesta({ id: 4, lugar: 'Roto 2', longitud: NaN }),
  ]);
  assert.equal(grupos.length, 1);
  assert.deepEqual(grupos[0].eventos.map((e) => e.id), [1, 2]);
});

test('textos de cover', () => {
  assert.equal(textoCover(fiesta({})), 'No Cover');
  assert.equal(textoCover(fiesta({ tiene_cover: true, info_cover: '150' })), 'Cover $150');
  assert.equal(
    textoCover(fiesta({ tiene_cover: true, info_cover: '150', precio_preventa: '100' })),
    'Preventa $100 · Gral $150'
  );
  assert.equal(parsearEtapasCover('[{"precio":"","fechas":""}]'), null);
  assert.equal(parsearEtapasCover('[mal'), null);
  assert.equal(parsearEtapasCover('[{"precio":"80","fechas":"Antes de 11"}]')?.length, 1);
});

test('precio de las tarjetas y filtro de entrada libre', () => {
  const libre = fiesta({ tiene_cover: true, info_cover: 'Sin Cover' });
  const etapas = fiesta({ tiene_cover: true, info_cover: '[{"precio":"200"},{"precio":"150"}]' });
  assert.equal(precioCorto(libre), 'Entrada libre');
  assert.equal(precioCorto(etapas), 'Desde $150');
  assert.equal(precioCorto(fiesta({ tiene_cover: true, info_cover: '150' })), '$150');
  assert.equal(precioCorto(fiesta({ tiene_cover: true, info_cover: '200', precio_preventa: '100' })), 'Desde $100');
  assert.equal(precioCorto(fiesta({ tiene_cover: true, info_cover: '[]' })), 'Con cover');
  assert.deepEqual(filtrarEventos([libre, etapas], f({ soloEntradaLibre: true })), [libre]);
});
