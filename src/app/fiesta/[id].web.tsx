import { Link, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useEffect, useState } from 'react';
import ConfirmModal from '../../components/ConfirmModal';
import { useSalaFiesta } from '../../hooks/useSalaFiesta';
import { coordenadasDe, esEntradaLibre, precioCorto } from '../../utils/fiestas';
import Barra from '../../web/Barra';
import Icono from '../../web/Icono';
import Mapa from '../../web/Mapa';
import { cuandoEs, horaDe, neonDe } from '../../web/Tarjeta';

export default function FiestaWeb() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const sala = useSalaFiesta(id);
  const { evento } = sala;
  const [fotoAbierta, setFotoAbierta] = useState(false);

  const { fotoVisor, setFotoVisor } = sala;
  useEffect(() => {
    if (!fotoVisor) return;
    const cerrar = (e: KeyboardEvent) => e.key === 'Escape' && setFotoVisor(null);
    window.addEventListener('keydown', cerrar);
    return () => window.removeEventListener('keydown', cerrar);
  }, [fotoVisor, setFotoVisor]);

  if (!evento) {
    const noExiste = sala.errorCarga === 'no-existe';
    return (
      <div className="pagina">
        <Barra />
        <main className="vacio vacio-pagina">
          {sala.cargando ? (
            <p className="nota">Abriendo la fiesta…</p>
          ) : (
            <>
              <h1>{noExiste ? 'Esta fiesta ya no existe' : 'No pudimos cargar la fiesta'}</h1>
              <p>
                {noExiste
                  ? 'Puede que la hayan cancelado o que el enlace esté mal.'
                  : 'Puede ser tu internet o nuestro servidor.'}
              </p>
              {noExiste ? (
                <Link href="/" className="boton">
                  Ver fiestas
                </Link>
              ) : (
                <button type="button" className="boton" onClick={sala.reintentar}>
                  Reintentar
                </button>
              )}
            </>
          )}
        </main>
      </div>
    );
  }

  const coords = coordenadasDe(evento);
  const sinCover = esEntradaLibre(evento);
  const neon = neonDe(evento.fecha_hora);
  const estilo = { ['--neon' as any]: neon };

  return (
    <div className="pagina" style={estilo}>
      <Head>
        <title>{`${evento.titulo} en ${evento.lugar} | party!`}</title>
      </Head>
      <Barra />

      <main>
        <section className="portada">
          {evento.link_logo ? (
            <button
              type="button"
              className="portada-foto"
              onClick={() => setFotoAbierta(true)}
              aria-label="Ver la imagen en grande"
            >
              <img src={evento.link_logo} alt={`Imagen de ${evento.titulo}`} />
            </button>
          ) : (
            <span className="portada-foto portada-emoji" aria-hidden>
              {evento.emoji || '🎉'}
            </span>
          )}
          <div className="portada-texto">
            <b className="dia">{cuandoEs(evento.fecha_hora)}</b>
            <h1>{evento.titulo}</h1>
            <ul className="datos">
              <li>
                <Icono name="time" size={20} /> {horaDe(evento.fecha_hora)}
                {evento.hora_fin ? ` a ${evento.hora_fin}` : ''}
              </li>
              <li>
                <Icono name="location" size={20} /> {evento.lugar}
              </li>
              <li>
                <Icono name="pricetag" size={20} /> {precioCorto(evento)}
              </li>
            </ul>
            <div className="acciones">
              {sala.esParticipante ? (
                <p className="guardada">
                  <Icono name="checkmark-circle" size={18} /> En tus fiestas
                </p>
              ) : (
                <button type="button" className="boton" disabled={sala.uniendo} onClick={sala.unirseAFiesta}>
                  Guardar en mis fiestas
                </button>
              )}
              <button type="button" className="boton boton-2" onClick={sala.compartirFiesta}>
                Copiar enlace
              </button>
              {sala.esAdmin && (
                <Link href={{ pathname: '/crear', params: { id } }} className="boton boton-2">
                  Editar fiesta
                </Link>
              )}
            </div>
          </div>
        </section>

        <div className="columnas">
          <div className="principal">
            {evento.descripcion && <p className="descripcion">{evento.descripcion}</p>}

            {(sala.dinamicasLista.length > 0 || evento.es_byob) && (
              <section>
                <h2>Promos</h2>
                <ul className="promos">
                  {sala.dinamicasLista.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                  {evento.es_byob && !sala.dinamicasLista.some((d) => /byob|descorche/i.test(d)) && (
                    <li>Puedes llevar tu propia bebida</li>
                  )}
                </ul>
              </section>
            )}

            <section>
              <div className="pestanas" role="tablist">
                {(['avisos', 'general'] as const).map((t) => (
                  <button
                    type="button"
                    key={t}
                    role="tab"
                    aria-selected={sala.tabActual === t}
                    onClick={() => sala.cambiarTab(t)}
                  >
                    {t === 'avisos' ? 'Avisos oficiales' : 'Chat'}
                  </button>
                ))}
              </div>

              <div className="mensajes" aria-live="polite">
                {!sala.mensajes.length && (
                  <p className="nota">
                    {sala.tabActual === 'avisos'
                      ? 'Todavía no hay avisos. Aquí se publican cambios, flyers y fotos.'
                      : 'Nadie ha escrito todavía.'}
                  </p>
                )}
                {sala.mensajes.map((m) => {
                  const mio = Boolean(sala.userId) && m.perfil_id === sala.userId;
                  const clase =
                    sala.tabActual === 'avisos' ? 'mensaje aviso' : mio ? 'mensaje mensaje-mio' : 'mensaje';
                  return (
                    <article key={m.id} className={clase}>
                      {m.link_foto && (
                        <button type="button" onClick={() => sala.abrirFoto(m.link_foto)} aria-label="Ver foto">
                          <img src={m.link_foto} alt="" />
                        </button>
                      )}
                      {m.contenido && <p>{m.contenido}</p>}
                      <footer>
                        <time>{horaDe(m.creado_en)}</time>
                        {(mio || sala.esAdmin) && (
                          <button type="button" onClick={() => sala.handleLongPressMensaje(m)}>
                            Editar o borrar
                          </button>
                        )}
                      </footer>
                    </article>
                  );
                })}
              </div>

              {sala.puedeEscribirEnTabActual ? (
                <form
                  className="escribir"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!sala.enviando) sala.enviarMensaje();
                  }}
                >
                  {sala.fotoAdjuntaUrl && (
                    <div className="adjunta">
                      <img src={sala.fotoAdjuntaUrl} alt="Foto adjunta" />
                      <button type="button" onClick={() => sala.setFotoAdjuntaUrl(null)}>
                        Quitar foto
                      </button>
                    </div>
                  )}
                  {sala.tabActual === 'avisos' && (
                    <button
                      type="button"
                      className="icono"
                      onClick={sala.handleSubirFotoAviso}
                      disabled={sala.subiendoFoto}
                      aria-label="Adjuntar foto"
                    >
                      <Icono name={sala.subiendoFoto ? 'hourglass' : 'camera'} size={20} />
                    </button>
                  )}
                  <input
                    aria-label="Mensaje"
                    placeholder={sala.tabActual === 'avisos' ? 'Escribe un aviso' : 'Escribe un mensaje'}
                    value={sala.nuevoMensaje}
                    onChange={(e) => sala.setNuevoMensaje(e.target.value)}
                  />
                  <button
                    className="boton"
                    disabled={sala.enviando || (!sala.nuevoMensaje.trim() && !sala.fotoAdjuntaUrl)}
                  >
                    Enviar
                  </button>
                </form>
              ) : (
                sala.tabActual === 'general' && (
                  <p className="nota">
                    {sala.userId ? 'Guarda la fiesta para escribir en el chat.' : 'Inicia sesión para escribir en el chat.'}
                  </p>
                )
              )}
            </section>
          </div>

          <aside className="lateral">
            <h2>Detalles</h2>
            <dl>
              {sinCover ? (
                <div>
                  <dt>Cover</dt>
                  <dd>Entrada libre</dd>
                </div>
              ) : sala.etapasCover ? (
                sala.etapasCover.map((et, i) => (
                  <div key={i}>
                    <dt>{et.fechas || `Fase ${i + 1}`}</dt>
                    <dd>${et.precio}</dd>
                  </div>
                ))
              ) : (
                <>
                  {evento.precio_preventa && (
                    <div>
                      <dt>Preventa</dt>
                      <dd>${evento.precio_preventa}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Cover general</dt>
                    <dd>${evento.info_cover}</dd>
                  </div>
                </>
              )}
              {evento.tipo_fiesta && (
                <div>
                  <dt>Tipo</dt>
                  <dd>{evento.tipo_fiesta}</dd>
                </div>
              )}
              <div>
                <dt>Edad</dt>
                <dd>{evento.solo_mayores ? '+18 con INE' : 'Todas las edades'}</dd>
              </div>
              {evento.vestimenta && (
                <div>
                  <dt>Vestimenta</dt>
                  <dd>{evento.vestimenta}</dd>
                </div>
              )}
              {sala.generosLista.length > 0 && (
                <div>
                  <dt>Música</dt>
                  <dd>{sala.generosLista.join(', ')}</dd>
                </div>
              )}
            </dl>

            {coords && (
              <div className="lateral-mapa">
                <Mapa
                  centro={[coords.longitud, coords.latitud]}
                  zoom={15}
                  pines={[
                    {
                      key: 'aqui',
                      lat: coords.latitud,
                      lng: coords.longitud,
                      color: neon,
                      etiqueta: evento.lugar,
                      emoji: evento.emoji || '🎉',
                      logo: evento.link_logo,
                    },
                  ]}
                />
              </div>
            )}
            <div className="lateral-lugar">
              <div>
                <strong>{evento.lugar}</strong>
                <p>{evento.direccion || 'Zacatecas'}</p>
              </div>
              <button type="button" className="boton boton-2" onClick={sala.abrirEnGoogleMaps}>
                Cómo llegar
              </button>
            </div>
          </aside>
        </div>
      </main>

      {(sala.fotoVisor || fotoAbierta) && (
        <button
          type="button"
          autoFocus
          className="visor"
          aria-label="Cerrar foto"
          onClick={() => {
            sala.setFotoVisor(null);
            setFotoAbierta(false);
          }}
        >
          <img src={sala.fotoVisor ?? evento.link_logo} alt="" />
        </button>
      )}

      {sala.modalMenuMsg && (
        <Dialogo titulo="Tu mensaje" onCerrar={() => sala.setModalMenuMsg(false)}>
          <button type="button" className="boton boton-2" onClick={sala.abrirModalEditar}>
            Editar
          </button>
          <button type="button" className="boton boton-peligro" onClick={sala.confirmarBorrarMensaje}>
            Borrar
          </button>
        </Dialogo>
      )}

      {sala.modalEditarMsg && (
        <Dialogo titulo="Editar mensaje" onCerrar={() => sala.setModalEditarMsg(false)}>
          <textarea
            aria-label="Texto del mensaje"
            rows={4}
            value={sala.textoEditar}
            onChange={(e) => sala.setTextoEditar(e.target.value)}
          />
          <button
            type="button"
            className="boton"
            disabled={sala.guardandoEdicion}
            onClick={sala.guardarEdicionMensaje}
          >
            Guardar
          </button>
        </Dialogo>
      )}

      <ConfirmModal
        visible={sala.modalConfirmBorrarMsg}
        title="Borrar mensaje"
        message="No se puede deshacer."
        confirmText="Borrar"
        destructive
        onCancel={() => sala.setModalConfirmBorrarMsg(false)}
        onConfirm={sala.borrarMensajeConfirmado}
      />
    </div>
  );
}

function Dialogo({
  titulo,
  onCerrar,
  children,
}: {
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
}) {
  return (
    <dialog className="dialogo" ref={(el) => { if (el && !el.open) el.showModal(); }} onClose={onCerrar}>
      <h2>{titulo}</h2>
      {children}
      <button type="button" className="boton boton-2" onClick={onCerrar}>
        Cancelar
      </button>
    </dialog>
  );
}
