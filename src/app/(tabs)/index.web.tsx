import { Link } from 'expo-router';
import Head from 'expo-router/head';
import { useMemo, useRef, useState } from 'react';
import { useCartelera } from '../../hooks/useCartelera';
import { paletaParaFiesta } from '../../utils/colors';
import { FILTROS_TIEMPO, TIPOS } from '../../utils/fiestas';
import Boleto from '../../web/Boleto';
import Icono from '../../web/Icono';
import MapaNoche, { Pin } from '../../web/MapaNoche';

const TITULARES = {
  hoy: 'Hoy en Zacatecas',
  semana: 'Esta semana en Zacatecas',
  mes: 'Este mes en Zacatecas',
  todos: 'La noche en Zacatecas',
};

export default function InicioWeb() {
  const { eventos, eventosFiltrados, grupos, estado, reintentar, filtros, cambiarFiltros, esPropietario } =
    useCartelera();
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);

  const grupo = grupos.find((g) => g.key === seleccion) ?? null;
  const visibles = grupo ? grupo.eventos : eventosFiltrados;

  const pines = useMemo<Pin[]>(
    () =>
      grupos.map((g) => ({
        key: g.key,
        lat: g.latitud,
        lng: g.longitud,
        color: paletaParaFiesta(g.eventos[0])[0],
        etiqueta: `${g.lugar}: ${g.eventos.length === 1 ? g.eventos[0].titulo : `${g.eventos.length} fiestas`}`,
        emoji: g.eventos[0].emoji || '🎉',
        logo: g.eventos[0].link_logo,
        cantidad: g.eventos.length,
      })),
    [grupos]
  );

  const elegir = (key: string | null) => {
    setSeleccion(key);
    panel.current?.scrollTo({ top: 0 });
  };

  const limpiar = () =>
    cambiarFiltros({ texto: '', tiempo: 'todos', tipo: 'todos', soloByob: false, soloConCover: false });

  return (
    <div className="inicio">
      <Head>
        <title>party! La noche en Zacatecas</title>
      </Head>

      <div className="inicio-mapa">
        <MapaNoche relieve pines={pines} seleccion={seleccion} onPin={elegir} onFondo={() => elegir(null)} />
      </div>

      <main className="panel" ref={panel}>
        {grupo ? (
          <div className="panel-cabeza">
            <button type="button" className="regresar" onClick={() => elegir(null)}>
              <Icono name="arrow-back" size={18} /> Todas las fiestas
            </button>
            <h1>{grupo.lugar}</h1>
          </div>
        ) : (
          <div className="panel-cabeza">
            <h1>{TITULARES[filtros.tiempo]}</h1>

            <label className="buscador">
              <Icono name="search" size={18} />
              <input
                type="search"
                placeholder="Fiesta, lugar o música"
                aria-label="Buscar fiestas"
                value={filtros.texto}
                onChange={(e) => cambiarFiltros({ texto: e.target.value })}
              />
            </label>

            <div className="cuando" role="group" aria-label="Cuándo">
              {FILTROS_TIEMPO.map((f) => (
                <button
                  type="button"
                  key={f.key}
                  aria-pressed={filtros.tiempo === f.key}
                  onClick={() => cambiarFiltros({ tiempo: f.key })}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="fichas" role="group" aria-label="Qué tipo">
              {TIPOS.filter((t) => t !== 'todos').map((t) => (
                <button
                  type="button"
                  key={t}
                  aria-pressed={filtros.tipo === t}
                  onClick={() => cambiarFiltros({ tipo: filtros.tipo === t ? 'todos' : t })}
                >
                  {t}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={filtros.soloByob}
                onClick={() => cambiarFiltros({ soloByob: !filtros.soloByob })}
              >
                BYOB
              </button>
              <button
                type="button"
                aria-pressed={filtros.soloConCover}
                onClick={() => cambiarFiltros({ soloConCover: !filtros.soloConCover })}
              >
                Con cover
              </button>
            </div>
          </div>
        )}

        <div aria-live="polite">
          {estado === 'cargando' && <p className="nota">Buscando fiestas…</p>}

          {estado === 'error' && (
            <div className="vacio">
              <h2>No pudimos cargar las fiestas</h2>
              <p>Puede ser tu internet o nuestro servidor.</p>
              <button type="button" className="boton" onClick={reintentar}>
                Reintentar
              </button>
            </div>
          )}

          {estado === 'listo' && !visibles.length && (
            <div className="vacio">
              {eventos.length ? (
                <>
                  <h2>Nada con esos filtros</h2>
                  <p>Hay {eventos.length === 1 ? 'una fiesta' : `${eventos.length} fiestas`} en otras fechas o de otro tipo.</p>
                  <button type="button" className="boton" onClick={limpiar}>
                    Ver todas
                  </button>
                </>
              ) : (
                <>
                  <h2>Todos los faroles están apagados</h2>
                  <p>
                    No hay fiestas publicadas por ahora. Cuando se arme una, su farol se enciende en el mapa.
                  </p>
                </>
              )}
            </div>
          )}

          {estado === 'listo' && visibles.length > 0 && (
            <ul className="boletos">
              {visibles.map((ev) => (
                <Boleto
                  key={ev.id}
                  ev={ev}
                  onVer={() => {
                    const g = grupos.find((x) => x.eventos.some((e) => e.id === ev.id));
                    if (g) elegir(g.key);
                  }}
                />
              ))}
            </ul>
          )}
        </div>

        {esPropietario && (
          <Link href="/crear" className="boton publicar">
            Publicar fiesta
          </Link>
        )}
      </main>
    </div>
  );
}
