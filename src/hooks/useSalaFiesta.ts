import * as Linking from 'expo-linking';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Share } from 'react-native';
import { supabase } from '../../supabase';
import { useToast } from '../components/Toast';
import { tap } from '../components/ui/kit';
import { isOwnerUser } from '../utils/admin';
import { textoSobre, useColoresFiesta } from '../utils/colors';
import { parsearEtapasCover } from '../utils/fiestas';
import { seleccionarYSubirImagen } from '../utils/uploadImage';

// Dirección pública de la web (sin diagonal final). Con ella, los enlaces que se
// comparten desde la app se pueden abrir en WhatsApp aunque no tengan la app.
const URL_WEB = process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/$/, '');

/** Toda la lógica de una fiesta (datos, avisos, chat, permisos). Las pantallas solo pintan. */
export function useSalaFiesta(id: string | undefined, alEnviar?: () => void) {
  const router = useRouter();
  const { showToast } = useToast();

  const [evento, setEvento] = useState<any>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<'no-existe' | 'conexion' | null>(null);

  // Avisos primero: la info oficial de la fiesta es lo principal al entrar
  const [tabActual, setTabActual] = useState<'general' | 'avisos'>('avisos');

  const [userId, setUserId] = useState<string | null>(null);
  const [esPropietario, setEsPropietario] = useState(false);
  const [mensajes, setMensajes] = useState<any[]>([]);
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [fotoAdjuntaUrl, setFotoAdjuntaUrl] = useState<string | null>(null);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [esParticipante, setEsParticipante] = useState(false);
  const [uniendo, setUniendo] = useState(false);
  const [modalUnirse, setModalUnirse] = useState(false);

  // Estados para gestión de mensajes (menú contextual, editar, borrar)
  const [mensajeSeleccionado, setMensajeSeleccionado] = useState<any | null>(null);
  const [modalMenuMsg, setModalMenuMsg] = useState(false);
  const [modalEditarMsg, setModalEditarMsg] = useState(false);
  const [textoEditar, setTextoEditar] = useState('');
  const [modalConfirmBorrarMsg, setModalConfirmBorrarMsg] = useState(false);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  // Foto abierta en el visor a pantalla completa (null = cerrado)
  const [fotoVisor, setFotoVisor] = useState<string | null>(null);

  const coloresFiesta = useColoresFiesta(evento || { id: String(id) });
  const [colorAcento] = coloresFiesta;
  const fgSobreAcento = textoSobre(colorAcento);

  const iniciarSala = useCallback(async () => {
    if (!id) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      let ownerFlag = false;

      if (user) {
        const { data: perfilData } = await supabase
          .from('perfiles')
          .select('es_admin')
          .eq('id', user.id)
          .maybeSingle();
        ownerFlag = isOwnerUser(user, perfilData);
      }
      setUserId(user?.id ?? null);
      setEsPropietario(ownerFlag);

      const { data: eventoData, error: eventoError } = await supabase
        .from('eventos')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (eventoError || !eventoData) {
        // 22P02 = el id del enlace ni siquiera tiene formato válido
        const noExiste = !eventoError || eventoError.code === '22P02';
        setErrorCarga(noExiste ? 'no-existe' : 'conexion');
        return;
      }
      setErrorCarga(null);
      setEvento(eventoData);

      let participa = false;
      if (user) {
        const { data: participacion } = await supabase
          .from('participantes')
          .select('evento_id')
          .eq('evento_id', id)
          .eq('perfil_id', user.id)
          .limit(1);
        participa =
          Boolean(participacion?.length) || eventoData.creador_id === user.id || ownerFlag;
      }
      setEsParticipante(participa);
    } catch (err) {
      console.warn('No se pudo cargar la fiesta:', err);
      setErrorCarga('conexion');
    } finally {
      setCargando(false);
    }
  }, [id]);

  // Al volver del login o de editar, la sesión y los datos se refrescan solos
  useFocusEffect(
    useCallback(() => {
      iniciarSala();
    }, [iniciarSala])
  );

  const reintentar = () => {
    setCargando(true);
    iniciarSala();
  };

  // Pestaña vigente: evita que una respuesta lenta de "avisos" pinte encima de "general"
  const tabRef = useRef(tabActual);
  const cargarMensajes = useCallback(async () => {
    if (!id) return;
    const { data } = await supabase
      .from('mensajes')
      .select('*')
      .eq('evento_id', id)
      .eq('tipo_chat', tabActual)
      .order('creado_en', { ascending: true });
    if (data && tabRef.current === tabActual) setMensajes(data);
  }, [id, tabActual]);

  const cambiarTab = (tab: 'general' | 'avisos') => {
    if (tab === tabActual) return;
    tap();
    tabRef.current = tab;
    setMensajes([]);
    setFotoAdjuntaUrl(null); // la foto era para avisos, no debe irse al chat
    setTabActual(tab);
  };

  // Avisos y chat se pueden leer sin iniciar sesión
  useEffect(() => {
    if (!id) return;
    cargarMensajes();

    const canalChat = supabase
      .channel(`sala_fiesta_${id}_${tabActual}_${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mensajes', filter: `evento_id=eq.${id}` },
        (payload: any) => {
          if (payload.eventType === 'INSERT') {
            const nuevo = payload.new;
            if (nuevo.tipo_chat !== tabActual) return;
            setMensajes((prev) => (prev.some((m) => m.id === nuevo.id) ? prev : [...prev, nuevo]));
          } else if (payload.eventType === 'UPDATE') {
            setMensajes((prev) => prev.map((m) => (m.id === payload.new.id ? payload.new : m)));
          } else if (payload.eventType === 'DELETE') {
            setMensajes((prev) => prev.filter((m) => m.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canalChat);
    };
  }, [id, tabActual, cargarMensajes]);

  const unirseAFiesta = async () => {
    if (!userId) {
      router.push('/login');
      return;
    }
    setUniendo(true);

    const { error } = await supabase.from('participantes').insert([
      {
        evento_id: id,
        perfil_id: userId,
        es_admin: userId === evento?.creador_id || esPropietario,
      },
    ]);

    setUniendo(false);

    // 23505 = ya estaba guardada: para la persona es lo mismo que haberla guardado
    if (error && error.code !== '23505') {
      showToast('Hubo un problema al guardar la fiesta', 'error');
    } else {
      setEsParticipante(true);
      showToast('¡Fiesta guardada en Tus Fiestas! 🥳', 'success');
    }
  };

  const handleSubirFotoAviso = async () => {
    try {
      setSubiendoFoto(true);
      const url = await seleccionarYSubirImagen('fotos-fiestas');
      if (url) {
        setFotoAdjuntaUrl(url);
        showToast('Imagen adjuntada 📷', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'Error al seleccionar imagen', 'error');
    } finally {
      setSubiendoFoto(false);
    }
  };

  // Sin sesión nunca es admin (antes: creador_id null === userId null daba permisos de más)
  const esAdmin = Boolean(userId) && (evento?.creador_id === userId || esPropietario);

  const enviarMensaje = async () => {
    const contenido = nuevoMensaje.trim();
    const foto = fotoAdjuntaUrl;

    if (!contenido && !foto) return;
    if (!userId) {
      router.push('/login');
      return;
    }

    if (tabActual === 'avisos' && !esAdmin) {
      showToast('Solo el administrador puede publicar avisos', 'error');
      return;
    }

    setEnviando(true);
    const { error } = await supabase.from('mensajes').insert([
      {
        evento_id: id,
        perfil_id: userId,
        tipo_chat: tabActual,
        contenido: contenido,
        link_foto: foto || null,
      },
    ]);

    setEnviando(false);

    if (error) {
      showToast('Error al enviar mensaje', 'error', error.message);
    } else {
      setNuevoMensaje('');
      setFotoAdjuntaUrl(null);
      // No dependemos de Realtime para ver el mensaje propio
      await cargarMensajes();
      alEnviar?.();
    }
  };

  const handleLongPressMensaje = (msg: any) => {
    const esMio = msg.perfil_id === userId;
    if (esMio || esAdmin) {
      tap();
      setMensajeSeleccionado(msg);
      setModalMenuMsg(true);
    }
  };

  const abrirModalEditar = () => {
    if (!mensajeSeleccionado) return;
    setTextoEditar(mensajeSeleccionado.contenido || '');
    setModalMenuMsg(false);
    setModalEditarMsg(true);
  };

  const guardarEdicionMensaje = async () => {
    if (!mensajeSeleccionado) return;
    const contenido = textoEditar.trim();
    if (!contenido && !mensajeSeleccionado.link_foto) {
      showToast('El mensaje no puede quedar vacío', 'error');
      return;
    }
    setGuardandoEdicion(true);

    const { data, error } = await supabase
      .from('mensajes')
      .update({
        contenido,
      })
      .eq('id', mensajeSeleccionado.id)
      .select('id');

    setGuardandoEdicion(false);

    // Si la base no te da permiso no marca error: simplemente cambia 0 filas
    if (error || !data?.length) {
      showToast('No se pudo editar el mensaje', 'error');
    } else {
      setMensajes((prev) =>
        prev.map((m) => (m.id === mensajeSeleccionado.id ? { ...m, contenido } : m))
      );
      showToast('Mensaje actualizado ✏️', 'success');
      setModalEditarMsg(false);
      setMensajeSeleccionado(null);
    }
  };

  const confirmarBorrarMensaje = () => {
    setModalMenuMsg(false);
    setModalConfirmBorrarMsg(true);
  };

  const borrarMensajeConfirmado = async () => {
    if (!mensajeSeleccionado) return;
    setModalConfirmBorrarMsg(false);

    const { data, error } = await supabase
      .from('mensajes')
      .delete()
      .eq('id', mensajeSeleccionado.id)
      .select('id');

    if (error || !data?.length) {
      showToast('No se pudo eliminar el mensaje', 'error');
    } else {
      setMensajes((prev) => prev.filter((m) => m.id !== mensajeSeleccionado.id));
      showToast('Mensaje eliminado 🗑️', 'success');
      setMensajeSeleccionado(null);
    }
  };

  const abrirFoto = (url?: string) => {
    if (!url) return;
    tap();
    setFotoVisor(url);
  };

  const abrirEnGoogleMaps = async () => {
    if (!evento) return;
    tap();
    const lat = Number(evento.latitud);
    const lng = Number(evento.longitud);
    const label = encodeURIComponent(evento.lugar || evento.titulo || 'Fiesta');
    const url =
      !isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0)
        ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
        : `https://www.google.com/maps/search/?api=1&query=${label}`;
    try {
      await Linking.openURL(url);
    } catch {
      showToast('No se pudo abrir Google Maps', 'error');
    }
  };

  const compartirFiesta = async () => {
    if (!evento) return;
    tap();
    const shareUrl =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.location.href
        : URL_WEB
        ? `${URL_WEB}/fiesta/${id}`
        : Linking.createURL(`/fiesta/${id}`);

    const fechaStr = formatearFechaEvento(evento.fecha_hora);
    const mensaje = `🎉 *${evento.titulo}*\n📍 ${evento.lugar}${evento.direccion ? ` (${evento.direccion})` : ''}\n🗓️ ${fechaStr}\n\nMira toda la info, covers y promociones aquí:\n${shareUrl}`;

    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Enlace copiado al portapapeles 🔗', 'success');
        return;
      }
      await Share.share({
        title: evento.titulo,
        message: mensaje,
        url: shareUrl,
      });
    } catch {
      showToast('No se pudo compartir el enlace', 'error');
    }
  };

  const formatearHora = (timestamp: string) => {
    if (!timestamp) return '';
    const fecha = new Date(timestamp);
    return fecha.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  };

  const formatearFechaEvento = (fechaISO?: string) => {
    if (!fechaISO) return '';
    try {
      return new Date(fechaISO).toLocaleString('es-MX', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const puedeEscribirEnTabActual =
    Boolean(userId) && (tabActual === 'avisos' ? esAdmin : esParticipante);

  const etapasCover = parsearEtapasCover(evento?.info_cover);
  const dinamicasLista: string[] = Array.isArray(evento?.dinamicas)
    ? evento.dinamicas.filter(Boolean)
    : [];
  const generosLista: string[] = Array.isArray(evento?.generos)
    ? evento.generos.filter(Boolean)
    : [];

  return {
    evento,
    cargando,
    errorCarga,
    reintentar,
    tabActual,
    cambiarTab,
    userId,
    esAdmin,
    mensajes,
    nuevoMensaje,
    setNuevoMensaje,
    fotoAdjuntaUrl,
    setFotoAdjuntaUrl,
    subiendoFoto,
    enviando,
    esParticipante,
    uniendo,
    modalUnirse,
    setModalUnirse,
    modalMenuMsg,
    setModalMenuMsg,
    modalEditarMsg,
    setModalEditarMsg,
    textoEditar,
    setTextoEditar,
    modalConfirmBorrarMsg,
    setModalConfirmBorrarMsg,
    guardandoEdicion,
    fotoVisor,
    setFotoVisor,
    coloresFiesta,
    colorAcento,
    fgSobreAcento,
    unirseAFiesta,
    handleSubirFotoAviso,
    enviarMensaje,
    handleLongPressMensaje,
    abrirModalEditar,
    guardarEdicionMensaje,
    confirmarBorrarMensaje,
    borrarMensajeConfirmado,
    abrirFoto,
    abrirEnGoogleMaps,
    compartirFiesta,
    formatearHora,
    formatearFechaEvento,
    puedeEscribirEnTabActual,
    etapasCover,
    dinamicasLista,
    generosLista,
  };
}
