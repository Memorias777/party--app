import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ConfirmModal from '../../components/ConfirmModal';
import ImageViewer from '../../components/ImageViewer';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  FiestaGlow,
  IconButton,
  SectionLabel,
} from '../../components/ui/kit';
import { C, R, S, T } from '../../constants/design';
import { useSalaFiesta } from '../../hooks/useSalaFiesta';
import { alpha } from '../../utils/colors';
import { volver } from '../../utils/navegacion';

export default function FiestaDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollView>(null);

  const {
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
  } = useSalaFiesta(id, () =>
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100)
  );

  if (cargando) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={C.brand} />
      </View>
    );
  }

  if (errorCarga && !evento) {
    const noExiste = errorCarga === 'no-existe';
    return (
      <View style={styles.loadingContainer}>
        <EmptyState
          icon={noExiste ? 'sad-outline' : 'cloud-offline-outline'}
          title={noExiste ? 'Esta fiesta ya no existe' : 'No pudimos cargar la fiesta'}
          message={
            noExiste ? 'Puede que la hayan cancelado o que el enlace esté mal.' : 'Revisa tu internet e inténtalo otra vez.'
          }
          action={
            <Button
              title={noExiste ? 'Ver el mapa' : 'Reintentar'}
              onPress={noExiste ? () => router.replace('/') : reintentar}
            />
          }
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header con logo, botón de compartir y botón de edición solo para propietario */}
      <View style={[styles.header, { paddingTop: insets.top + S.sm }]}>
        <FiestaGlow colores={coloresFiesta} intensity={0.65} />

        <IconButton name="chevron-down" onPress={volver} bg={alpha(C.bg, 0.55)} />

        <View style={styles.headerTitleContainer}>
          {evento?.link_logo ? (
            <Image
              source={{ uri: evento.link_logo }}
              style={[styles.headerLogoAvatar, { borderColor: colorAcento }]}
            />
          ) : (
            <Text style={{ fontSize: 20, marginRight: 4 }}>{evento?.emoji || '🥳'}</Text>
          )}
          <View style={{ flex: 1 }}>
            <Text style={T.subtitle} numberOfLines={1}>
              {evento?.titulo}
            </Text>
            <Text style={T.caption} numberOfLines={1}>
              {evento?.lugar}
            </Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <IconButton
            name="share-social-outline"
            onPress={compartirFiesta}
            bg={alpha(C.bg, 0.55)}
            color={colorAcento}
          />
          {esAdmin && (
            <IconButton
              name="settings-outline"
              onPress={() => router.push({ pathname: '/(tabs)/crear', params: { id: String(id) } })}
              bg={alpha(C.bg, 0.55)}
            />
          )}
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.body}
        contentContainerStyle={{ paddingBottom: S.xxl }}
      >
        {/* 1. FICHA PRINCIPAL DEL EVENTO */}
        <Card style={[styles.fichaCard, { borderColor: alpha(colorAcento, 0.4) }]}>
          <FiestaGlow colores={coloresFiesta} intensity={0.4} />

          <View style={styles.heroRow}>
            <View style={[styles.heroLogoWrap, { borderColor: colorAcento }]}>
              {evento?.link_logo ? (
                <Image source={{ uri: evento.link_logo }} style={styles.heroLogoImage} />
              ) : (
                <Text style={{ fontSize: 36 }}>{evento?.emoji || '🥳'}</Text>
              )}
            </View>

            <View style={{ flex: 1, gap: 6 }}>
              <View style={styles.chipsRow}>
                {evento?.tipo_fiesta ? (
                  <Chip label={evento.tipo_fiesta} color={colorAcento} icon="flame" />
                ) : null}
                {evento?.solo_mayores ? (
                  <Chip label="+18 con INE" color={C.warning} icon="id-card-outline" />
                ) : (
                  <Chip label="Todas las edades" color={C.success} />
                )}
                {evento?.es_byob ? (
                  <Chip label="BYOB / Descorche" color={C.brand2} icon="beer-outline" />
                ) : null}
              </View>
              <Text style={T.title}>{evento?.titulo}</Text>
            </View>
          </View>

          {evento?.descripcion ? (
            <Text style={[T.body, { color: C.textMuted, marginTop: S.sm }]}>
              {evento.descripcion}
            </Text>
          ) : null}

          {/* Horario, Géneros y Vestimenta */}
          <View style={styles.infoGrid}>
            <View style={styles.infoGridItem}>
              <Ionicons name="time-outline" size={18} color={colorAcento} />
              <View style={{ flex: 1 }}>
                <Text style={T.micro}>HORARIO</Text>
                <Text style={T.bodyStrong}>
                  {formatearFechaEvento(evento?.fecha_hora)}
                  {evento?.hora_fin ? ` – ${evento.hora_fin}` : ''}
                </Text>
              </View>
            </View>

            {evento?.vestimenta ? (
              <View style={styles.infoGridItem}>
                <Ionicons name="shirt-outline" size={18} color={colorAcento} />
                <View style={{ flex: 1 }}>
                  <Text style={T.micro}>VESTIMENTA / REQUISITOS</Text>
                  <Text style={T.bodyStrong}>{evento.vestimenta}</Text>
                </View>
              </View>
            ) : null}

            {generosLista.length > 0 && (
              <View style={styles.infoGridItem}>
                <Ionicons name="musical-notes-outline" size={18} color={colorAcento} />
                <View style={{ flex: 1 }}>
                  <Text style={T.micro}>MÚSICA Y AMBIENTE</Text>
                  <View style={[styles.chipsRow, { marginTop: 4 }]}>
                    {generosLista.map((gen) => (
                      <Chip key={gen} label={gen} color={colorAcento} />
                    ))}
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* Precios y Covers claros */}
          <View style={styles.sectionBlock}>
            <SectionLabel>Precios y Cover</SectionLabel>
            {!evento?.tiene_cover || evento?.info_cover === 'Sin Cover' ? (
              <View style={[styles.priceBanner, { borderColor: alpha(C.success, 0.4), backgroundColor: alpha(C.success, 0.1) }]}>
                <Ionicons name="sparkles" size={20} color={C.success} />
                <View style={{ flex: 1 }}>
                  <Text style={[T.subtitle, { color: C.success }]}>No Cover (Entrada Libre)</Text>
                  <Text style={T.caption}>Acceso gratuito sujeto a aforo del lugar</Text>
                </View>
              </View>
            ) : etapasCover ? (
              <View style={styles.pricesColumn}>
                {etapasCover.map((et, i) => (
                  <View key={i} style={styles.priceRowCard}>
                    <Text style={T.bodyStrong}>{et.fechas || `Fase ${i + 1}`}</Text>
                    <Text style={[T.subtitle, { color: colorAcento }]}>${et.precio}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.pricesRow}>
                {evento?.precio_preventa ? (
                  <View style={[styles.priceBox, { borderColor: alpha(colorAcento, 0.45) }]}>
                    <Text style={T.micro}>PREVENTA</Text>
                    <Text style={[T.title, { color: colorAcento, marginTop: 2 }]}>
                      ${evento.precio_preventa}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.priceBox}>
                  <Text style={T.micro}>COVER GENERAL</Text>
                  <Text style={[T.title, { marginTop: 2 }]}>${evento?.info_cover}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Dinámicas y Promociones de la noche */}
          {(dinamicasLista.length > 0 || evento?.es_byob) && (
            <View style={styles.sectionBlock}>
              <SectionLabel>Dinámicas y Promociones</SectionLabel>
              <View style={styles.promosList}>
                {dinamicasLista.map((promo, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.promoItem,
                      { borderColor: alpha(colorAcento, 0.3), backgroundColor: alpha(colorAcento, 0.09) },
                    ]}
                  >
                    <Ionicons name="gift" size={18} color={colorAcento} />
                    <Text style={[T.bodyStrong, { flex: 1 }]}>{promo}</Text>
                  </View>
                ))}
                {evento?.es_byob && !dinamicasLista.some((d) => d.toLowerCase().includes('byob') || d.toLowerCase().includes('descorche')) && (
                  <View
                    style={[
                      styles.promoItem,
                      { borderColor: alpha(C.brand2, 0.35), backgroundColor: alpha(C.brand2, 0.1) },
                    ]}
                  >
                    <Ionicons name="beer" size={18} color={C.brand2} />
                    <Text style={[T.bodyStrong, { flex: 1 }]}>
                      Se permite llevar tu propia bebida (BYOB / Descorche)
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Ubicación + Cómo llegar + Compartir */}
          <View style={styles.sectionBlock}>
            <SectionLabel>Ubicación y Cómo Llegar</SectionLabel>
            <View style={styles.locationBox}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={T.subtitle}>{evento?.lugar}</Text>
                {evento?.direccion ? (
                  <Text style={T.caption}>{evento.direccion}</Text>
                ) : (
                  <Text style={T.caption}>Zacatecas</Text>
                )}
              </View>
              <Button
                title="Google Maps"
                icon="navigate"
                color={colorAcento}
                small
                onPress={abrirEnGoogleMaps}
              />
            </View>

            <View style={styles.actionButtonsRow}>
              <Button
                title="Compartir enlace"
                icon="share-social-outline"
                variant="secondary"
                small
                onPress={compartirFiesta}
                style={{ flex: 1 }}
              />
              {!esParticipante && (
                <Button
                  title="Guardar en Mis Fiestas"
                  icon="bookmark-outline"
                  color={colorAcento}
                  small
                  loading={uniendo}
                  onPress={() => {
                    if (!userId) {
                      router.push('/login');
                    } else {
                      setModalUnirse(true);
                    }
                  }}
                  style={{ flex: 1 }}
                />
              )}
            </View>
          </View>
        </Card>

        {/* 2. SECCIÓN DE AVISOS (PRIMERO) Y CHAT GENERAL (SECUNDARIO) */}
        <View style={styles.tabWrapper}>
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tab,
                tabActual === 'avisos' && { backgroundColor: colorAcento },
              ]}
              onPress={() => cambiarTab('avisos')}
            >
              <Ionicons
                name="megaphone"
                size={15}
                color={tabActual === 'avisos' ? fgSobreAcento : C.textMuted}
              />
              <Text
                style={[
                  styles.tabText,
                  tabActual === 'avisos' && { color: fgSobreAcento, fontWeight: '700' },
                ]}
              >
                Avisos Oficiales
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                tabActual === 'general' && { backgroundColor: colorAcento },
              ]}
              onPress={() => cambiarTab('general')}
            >
              <Ionicons
                name="chatbubbles"
                size={15}
                color={tabActual === 'general' ? fgSobreAcento : C.textMuted}
              />
              <Text
                style={[
                  styles.tabText,
                  tabActual === 'general' && { color: fgSobreAcento, fontWeight: '700' },
                ]}
              >
                Chat General
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.chatArea}>
          {tabActual === 'general' && !esParticipante && (
            <Card style={styles.joinBannerCard}>
              <View style={{ flex: 1 }}>
                <Text style={T.bodyStrong}>¿Quieres escribir en el chat?</Text>
                <Text style={T.caption}>
                  {userId
                    ? 'Guarda esta fiesta en tu lista para participar en la conversación.'
                    : 'Inicia sesión para guardar la fiesta y participar en el chat.'}
                </Text>
              </View>
              <Button
                title={userId ? 'Unirme' : 'Entrar'}
                color={colorAcento}
                small
                onPress={() => {
                  if (!userId) router.push('/login');
                  else unirseAFiesta();
                }}
              />
            </Card>
          )}

          {mensajes.length === 0 ? (
            <EmptyState
              icon={tabActual === 'general' ? 'chatbubbles-outline' : 'megaphone-outline'}
              title={
                tabActual === 'general'
                  ? 'El chat está vacío'
                  : 'Aún no hay avisos publicados'
              }
              message={
                tabActual === 'general'
                  ? '¡Rompe el hielo con el primer mensaje!'
                  : 'Aquí aparecerán los anuncios en vivo, flyers y fotos oficiales de la fiesta.'
              }
            />
          ) : (
            mensajes.map((msg, index) => {
              const esMio = msg.perfil_id === userId;

              if (tabActual === 'avisos') {
                return (
                  <Card
                    key={msg.id || index}
                    onLongPress={() => handleLongPressMensaje(msg)}
                    style={[
                      styles.avisoCard,
                      { borderLeftColor: colorAcento, borderColor: alpha(colorAcento, 0.25) },
                    ]}
                  >
                    <View style={styles.avisoHeader}>
                      <View style={[styles.avisoBadge, { backgroundColor: alpha(colorAcento, 0.16) }]}>
                        <Ionicons name="megaphone" size={13} color={colorAcento} />
                        <Text style={[styles.avisoBadgeText, { color: colorAcento }]}>
                          AVISO OFICIAL
                        </Text>
                      </View>
                      <Text style={T.micro}>{formatearHora(msg.creado_en)}</Text>
                    </View>

                    {msg.link_foto ? (
                      <TouchableOpacity onPress={() => abrirFoto(msg.link_foto)} activeOpacity={0.9}>
                        <Image source={{ uri: msg.link_foto }} style={styles.avisoImagen} />
                      </TouchableOpacity>
                    ) : null}

                    {msg.contenido ? <Text style={T.body}>{msg.contenido}</Text> : null}
                  </Card>
                );
              }

              return (
                <View
                  key={msg.id || index}
                  style={[
                    styles.burbujaContenedor,
                    esMio ? styles.burbujaContenedorMia : styles.burbujaContenedorAjena,
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onLongPress={() => handleLongPressMensaje(msg)}
                    style={[
                      styles.burbuja,
                      esMio
                        ? { backgroundColor: colorAcento, borderBottomRightRadius: 4 }
                        : styles.burbujaAjena,
                    ]}
                  >
                    {msg.link_foto ? (
                      <TouchableOpacity onPress={() => abrirFoto(msg.link_foto)} activeOpacity={0.9}>
                        <Image source={{ uri: msg.link_foto }} style={styles.mensajeImagen} />
                      </TouchableOpacity>
                    ) : null}
                    {msg.contenido ? (
                      <Text
                        style={[
                          styles.mensajeTexto,
                          { color: esMio ? fgSobreAcento : C.text },
                        ]}
                      >
                        {msg.contenido}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                  <Text style={styles.horaTexto}>{formatearHora(msg.creado_en)}</Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {puedeEscribirEnTabActual && (
        <View style={[styles.inputWrapper, { paddingBottom: Math.max(insets.bottom, S.md) }]}>
          {fotoAdjuntaUrl && (
            <View style={styles.fotoAdjuntaContainer}>
              <View style={styles.fotoAdjuntaChip}>
                <Image source={{ uri: fotoAdjuntaUrl }} style={styles.fotoAdjuntaMinia} />
                <Text style={T.bodyStrong}>Foto adjunta</Text>
                <TouchableOpacity
                  onPress={() => setFotoAdjuntaUrl(null)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close-circle" size={20} color={C.danger} />
                </TouchableOpacity>
              </View>
            </View>
          )}
          <View style={styles.inputContainer}>
            {tabActual === 'avisos' && esAdmin && (
              <TouchableOpacity
                style={[styles.fotoButton, { backgroundColor: alpha(colorAcento, 0.14) }]}
                onPress={handleSubirFotoAviso}
                disabled={subiendoFoto}
                activeOpacity={0.7}
              >
                {subiendoFoto ? (
                  <ActivityIndicator size="small" color={colorAcento} />
                ) : (
                  <Ionicons name="camera" size={22} color={colorAcento} />
                )}
              </TouchableOpacity>
            )}
            <TextInput
              style={styles.inputBox}
              placeholder={
                tabActual === 'avisos' ? 'Escribe un aviso oficial...' : 'Escribe un mensaje...'
              }
              placeholderTextColor={C.textFaint}
              value={nuevoMensaje}
              onChangeText={setNuevoMensaje}
              multiline
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                { backgroundColor: colorAcento },
                (!nuevoMensaje.trim() && !fotoAdjuntaUrl) || enviando ? { opacity: 0.45 } : null,
              ]}
              onPress={enviarMensaje}
              disabled={(!nuevoMensaje.trim() && !fotoAdjuntaUrl) || enviando}
            >
              {enviando ? (
                <ActivityIndicator size="small" color={fgSobreAcento} />
              ) : (
                <Ionicons name="send" size={18} color={fgSobreAcento} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Modal Menú Contextual (onLongPress) */}
      <Modal
        visible={modalMenuMsg}
        transparent
        animationType="fade"
        onRequestClose={() => setModalMenuMsg(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalMenuMsg(false)}
        >
          <View style={styles.menuContainer}>
            <Text style={[T.micro, { textAlign: 'center', marginBottom: S.md }]}>
              OPCIONES DE MENSAJE
            </Text>

            <TouchableOpacity style={styles.menuOption} onPress={abrirModalEditar}>
              <Ionicons name="pencil" size={20} color={C.text} style={{ marginRight: 12 }} />
              <Text style={T.bodyStrong}>Editar</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuOption} onPress={confirmarBorrarMensaje}>
              <Ionicons name="trash-outline" size={20} color={C.danger} style={{ marginRight: 12 }} />
              <Text style={[T.bodyStrong, { color: C.danger }]}>Borrar</Text>
            </TouchableOpacity>

            <Button
              title="Cancelar"
              variant="secondary"
              small
              onPress={() => setModalMenuMsg(false)}
              style={{ marginTop: S.md }}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal Editar Mensaje */}
      <Modal
        visible={modalEditarMsg}
        transparent
        animationType="slide"
        onRequestClose={() => setModalEditarMsg(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalEditContainer}>
            <Text style={[T.subtitle, { marginBottom: S.md }]}>Editar mensaje</Text>

            <TextInput
              style={styles.modalEditInput}
              value={textoEditar}
              onChangeText={setTextoEditar}
              multiline
              placeholder="Escribe el nuevo texto..."
              placeholderTextColor={C.textFaint}
              autoFocus
            />

            <View style={styles.modalEditButtons}>
              <Button
                title="Cancelar"
                variant="secondary"
                small
                onPress={() => setModalEditarMsg(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Guardar"
                color={colorAcento}
                small
                loading={guardandoEdicion}
                onPress={guardarEdicionMensaje}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={modalUnirse}
        title="Guardar en Mis Fiestas 🥳"
        message="Esta fiesta aparecerá en tu pestaña 'Fiestas' y podrás escribir en el chat general."
        confirmText="Guardar"
        onCancel={() => setModalUnirse(false)}
        onConfirm={() => {
          setModalUnirse(false);
          unirseAFiesta();
        }}
      />

      <ConfirmModal
        visible={modalConfirmBorrarMsg}
        title="Borrar mensaje 🗑️"
        message="¿Estás seguro de que deseas eliminar este mensaje? Esta acción no se puede deshacer."
        confirmText="Eliminar"
        destructive
        onCancel={() => setModalConfirmBorrarMsg(false)}
        onConfirm={borrarMensajeConfirmado}
      />

      <ImageViewer url={fotoVisor} onClose={() => setFotoVisor(null)} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  loadingContainer: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.lg,
    paddingBottom: S.md,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    overflow: 'hidden',
    gap: S.sm,
  },
  headerTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerLogoAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  body: { flex: 1 },
  fichaCard: {
    marginHorizontal: S.lg,
    marginTop: S.md,
    marginBottom: S.md,
    padding: S.lg,
    gap: S.md,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
  },
  heroLogoWrap: {
    width: 68,
    height: 68,
    borderRadius: R.lg,
    borderWidth: 2,
    backgroundColor: C.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroLogoImage: {
    width: '100%',
    height: '100%',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },

  infoGrid: {
    backgroundColor: alpha(C.bg, 0.5),
    borderRadius: R.md,
    padding: S.md,
    borderWidth: 1,
    borderColor: C.border,
    gap: S.md,
  },
  infoGridItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  sectionBlock: {
    paddingTop: S.sm,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  priceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    padding: S.md,
    borderRadius: R.md,
    borderWidth: 1,
  },
  pricesRow: {
    flexDirection: 'row',
    gap: S.sm,
  },
  priceBox: {
    flex: 1,
    backgroundColor: C.surfaceAlt,
    borderRadius: R.md,
    padding: S.md,
    borderWidth: 1,
    borderColor: C.border,
  },
  pricesColumn: {
    gap: S.xs,
  },
  priceRowCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.surfaceAlt,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: C.border,
  },

  promosList: {
    gap: S.xs,
  },
  promoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: S.md,
    paddingVertical: 11,
    borderRadius: R.md,
    borderWidth: 1,
  },

  locationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    backgroundColor: C.surfaceAlt,
    padding: S.md,
    borderRadius: R.md,
    borderWidth: 1,
    borderColor: C.border,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: S.sm,
    marginTop: S.sm,
  },

  tabWrapper: {
    paddingHorizontal: S.lg,
    marginBottom: S.sm,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: C.surface,
    borderRadius: R.lg,
    padding: 4,
    borderWidth: 1,
    borderColor: C.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: R.md,
  },
  tabText: {
    color: C.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },

  chatArea: {
    paddingHorizontal: S.lg,
    paddingTop: S.xs,
  },
  joinBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    padding: S.md,
    marginBottom: S.md,
  },
  avisoCard: {
    padding: S.lg,
    marginBottom: S.md,
    borderLeftWidth: 4,
    gap: S.sm,
  },
  avisoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avisoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: R.pill,
  },
  avisoBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  avisoImagen: {
    width: '100%',
    height: 190,
    borderRadius: R.md,
    resizeMode: 'cover',
  },

  burbujaContenedor: { maxWidth: '80%', marginBottom: 12 },
  burbujaContenedorMia: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  burbujaContenedorAjena: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  burbuja: { padding: 12, borderRadius: R.lg },
  burbujaAjena: {
    backgroundColor: C.surfaceAlt,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: C.border,
  },
  mensajeTexto: { fontSize: 15, lineHeight: 20 },
  horaTexto: { color: C.textFaint, fontSize: 11, marginTop: 4, marginHorizontal: 4 },
  mensajeImagen: { width: 220, height: 150, borderRadius: R.md, marginBottom: 6, resizeMode: 'cover' },

  inputWrapper: {
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: S.sm,
    paddingHorizontal: S.lg,
  },
  fotoAdjuntaContainer: { paddingBottom: S.sm },
  fotoAdjuntaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surfaceAlt,
    padding: 6,
    paddingRight: 10,
    borderRadius: R.md,
    alignSelf: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderColor: C.border,
  },
  fotoAdjuntaMinia: { width: 34, height: 34, borderRadius: R.sm },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: S.sm,
  },
  fotoButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBox: {
    flex: 1,
    backgroundColor: C.surfaceAlt,
    color: C.text,
    borderRadius: R.xl,
    paddingHorizontal: S.lg,
    paddingVertical: 11,
    maxHeight: 100,
    fontSize: 15,
    borderWidth: 1,
    borderColor: C.border,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: C.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: S.xl,
  },
  menuContainer: {
    backgroundColor: C.surface,
    borderRadius: R.xl,
    width: '100%',
    maxWidth: 320,
    padding: S.xl,
    borderWidth: 1,
    borderColor: C.borderStrong,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  modalEditContainer: {
    backgroundColor: C.surface,
    borderRadius: R.xl,
    width: '100%',
    maxWidth: 340,
    padding: S.xl,
    borderWidth: 1,
    borderColor: C.borderStrong,
  },
  modalEditInput: {
    backgroundColor: C.surfaceAlt,
    color: C.text,
    borderRadius: R.md,
    padding: 14,
    fontSize: 15,
    minHeight: 84,
    textAlignVertical: 'top',
    marginBottom: S.lg,
    borderWidth: 1,
    borderColor: C.border,
  },
  modalEditButtons: { flexDirection: 'row', gap: S.sm },
});
