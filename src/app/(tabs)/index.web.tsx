import { Link } from 'expo-router';
import Head from 'expo-router/head';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { useCartelera } from '../../hooks/useCartelera';
import { FILTROS_TIEMPO, TIPOS } from '../../utils/fiestas';
import Icono from '../../web/Icono';
import Mapa, { Pin } from '../../web/Mapa';
import Tarjeta, { neonDe } from '../../web/Tarjeta';
import { useUltimasFiestas } from '../../web/useUltimasFiestas';

const EMOJIS: Record<string, string> = { Antro: '🪩', Callejoneada: '🤠', Norteño: '🪗' };

// En celular el mapa se carga solo cuando lo piden
const ANCHA = '(min-width: 1000px)';
const escuchar = (avisar: () => void) => {
  const m = window.matchMedia(ANCHA);
  m.addEventListener('change', avisar);
  return () => m.removeEventListener('change', avisar);
};

export default function InicioWeb() {
  const { eventos, eventosFiltrados, grupos, estado, reintentar, filtros, cambiarFiltros, esPropietario } =
    useCartelera();
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [resaltado, setResaltado] = useState<string | null>(null);
  const [verMapa, setVerMapa] = useState(false);
  const ancha = useSyncExternalStore(escuchar, () => window.matchMedia(ANCHA).matches, () => false);
  const ultimas = useUltimasFiestas(estado === 'listo' && !eventos.length);

  const grupo = grupos.find((g) => g.key === seleccion) ?? null;
  const visibles = grupo ? grupo.eventos : eventosFiltrados;

  const pines = useMemo<Pin[]>(
    () =>
      grupos.map((g) => ({
        key: g.key,
        lat: g.latitud,
        lng: g.longitud,
        color: neonDe(g.eventos[0].fecha_hora),
        etiqueta: `${g.lugar}: ${g.eventos.length === 1 ? g.eventos[0].titulo : `${g.eventos.length} fiestas`}`,
        emoji: g.eventos[0].emoji || '🎉',
        logo: g.eventos[0].link_logo,
        cantidad: g.eventos.length,
      })),
    [grupos]
  );

  const limpiar = () =>
    cambiarFiltros({
      texto: '',
      tiempo: 'todos',
      tipo: 'todos',
      soloByob: false,
      soloConCover: false,
      soloEntradaLibre: false,
    });

  const clases = ['inicio', verMapa && 'inicio-en-mapa', grupo && 'inicio-con-lugar'].filter(Boolean).join(' ');

  return (
    <div className={clases}>
      <Head>
        <title>party! Fiestas en Zacatecas</title>
      </Head>

      <main className="lista">
        <div className="filtros">
          <h1>¿Dónde es la fiesta?</h1>

          <label className="buscador">
            <Icono name="search" size={20} />
            <input
              type="search"
              placeholder="Busca fiesta, lugar o música"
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
                className={`cuando-${f.key}`}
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
                <span aria-hidden>{EMOJIS[t]}</span> {t}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={!!filtros.soloEntradaLibre}
              onClick={() => cambiarFiltros({ soloEntradaLibre: !filtros.soloEntradaLibre })}
            >
              <span aria-hidden>🎟️</span> Entrada libre
            </button>
            <button
              type="button"
              aria-pressed={filtros.soloByob}
              onClick={() => cambiarFiltros({ soloByob: !filtros.soloByob })}
            >
              <span aria-hidden>🍻</span> BYOB
            </button>
          </div>
        </div>

        <div className="resultados" aria-live="polite">
          {grupo && (
            <div className="lugar">
              <h2>{grupo.lugar}</h2>
              <button type="button" onClick={() => setSeleccion(null)}>
                <Icono name="close" size={18} /> Quitar
              </button>
            </div>
          )}

          {estado === 'cargando' && (
            <ul className="tarjetas" aria-label="Buscando fiestas">
              {[1, 2, 3].map((n) => (
                <li key={n} className="tarjeta tarjeta-hueco" />
              ))}
            </ul>
          )}

          {estado === 'error' && (
            <div className="vacio">
              <h2>No pudimos cargar las fiestas</h2>
              <p>Puede ser tu internet o nuestro servidor.</p>
              <button type="button" className="boton" onClick={reintentar}>
                Reintentar
              </button>
            </div>
          )}

          {estado === 'listo' && visibles.length > 0 && (
            <ul className="tarjetas">
              {visibles.map((ev) => (
                <Tarjeta
                  key={ev.id}
                  ev={ev}
                  onResaltar={(activa) =>
                    setResaltado(
                      (activa && grupos.find((g) => g.eventos.some((e) => e.id === ev.id))?.key) || null
                    )
                  }
                />
              ))}
            </ul>
          )}

          {estado === 'listo' && !visibles.length && eventos.length > 0 && (
            <div className="vacio">
              <h2>Nada con esos filtros</h2>
              <p>
                Hay {eventos.length === 1 ? 'una fiesta' : `${eventos.length} fiestas`} en otras fechas o de otro tipo.
              </p>
              <button type="button" className="boton" onClick={limpiar}>
                Ver todas
              </button>
            </div>
          )}

          {estado === 'listo' && !eventos.length && (
            <>
              <div className="vacio">
                <h2>Aún no hay próximas fiestas</h2>
                <p>En cuanto se publique una, aparece aquí.</p>
              </div>
              {ultimas.length > 0 && (
                <section>
                  <h2 className="subtitulo">Lo último que hubo</h2>
                  <ul className="tarjetas">
                    {ultimas.map((ev) => (
                      <Tarjeta key={ev.id} ev={ev} pasada />
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>

        {esPropietario && (
          <Link href="/crear" className="boton publicar">
            <Icono name="add" size={20} /> Publicar fiesta
          </Link>
        )}
      </main>

      <div className="inicio-mapa">
        {(ancha || verMapa) && (
          <Mapa
            pines={pines}
            seleccion={seleccion}
            resaltado={resaltado}
            onPin={setSeleccion}
            onFondo={() => setSeleccion(null)}
          />
        )}
      </div>

      <button
        type="button"
        className="cambiar-vista"
        onClick={() => {
          setVerMapa(!verMapa);
          setSeleccion(null);
        }}
      >
        <Icono name={verMapa ? 'list' : 'map'} size={18} /> {verMapa ? 'Ver lista' : 'Ver mapa'}
      </button>
    </div>
  );
}
