import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { RADIUS } from '../utils/theme';

const FERRARI_RED = '#FF2800';
const FERRARI_RED_DARK = '#CC2000';
const FERRARI_RED_LIGHT_BG = '#FFF0ED';
const FERRARI_RED_BORDER = '#FF8A73';

/**
 * Formata intervalo de datas/horários de maneira simples e não-técnica.
 */
function formatConflictSchedule(scheduledAt, scheduledEndAt) {
  if (!scheduledAt) return null;
  try {
    const start = new Date(scheduledAt);
    if (isNaN(start.getTime())) return null;

    const dateStr = start.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const startTimeStr = start.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (!scheduledEndAt) {
      return `${dateStr} às ${startTimeStr}`;
    }

    const end = new Date(scheduledEndAt);
    if (isNaN(end.getTime())) {
      return `${dateStr} às ${startTimeStr}`;
    }

    const endTimeStr = end.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    return `${dateStr} • ${startTimeStr} às ${endTimeStr}`;
  } catch {
    return null;
  }
}

export default function ReservationConflictModal({
  visible,
  onClose,
  conflicts = [],
  conflictingEquipmentIds = [],
  equipmentsCatalog = [],
  fallbackMessage = '',
  onRemoveConflicting,
}) {
  if (!visible) return null;
  const { colors, isDark } = useTheme();

  // Consolida cada equipamento em conflito cruzando dados do backend com o catálogo carregado na tela
  const normalizedItems = React.useMemo(() => {
    const map = new Map();

    if (Array.isArray(conflicts) && conflicts.length > 0) {
      conflicts.forEach((c) => {
        const eqId = c.equipmentId;
        const catalogMatch = equipmentsCatalog.find((e) => e.id === eqId);
        const eqName =
          c.equipmentName || catalogMatch?.name || 'Equipamento selecionado';
        const eqSerial =
          c.equipmentSerialNumber || catalogMatch?.serialNumber || null;

        if (!map.has(eqId || eqName)) {
          map.set(eqId || eqName, {
            id: eqId,
            name: eqName,
            serialNumber: eqSerial,
            reservations: [],
          });
        }

        const entry = map.get(eqId || eqName);
        if (c.productionTitle) {
          entry.reservations.push({
            productionId: c.productionId,
            productionTitle: c.productionTitle,
            scheduleText: formatConflictSchedule(
              c.scheduledAt,
              c.scheduledEndAt,
            ),
          });
        }
      });
    } else if (
      Array.isArray(conflictingEquipmentIds) &&
      conflictingEquipmentIds.length > 0
    ) {
      conflictingEquipmentIds.forEach((eqId) => {
        const catalogMatch = equipmentsCatalog.find((e) => e.id === eqId);
        map.set(eqId, {
          id: eqId,
          name: catalogMatch?.name || 'Equipamento já reservado',
          serialNumber: catalogMatch?.serialNumber || null,
          reservations: [],
        });
      });
    }

    return Array.from(map.values());
  }, [conflicts, conflictingEquipmentIds, equipmentsCatalog]);

  const conflictCount =
    normalizedItems.length || conflictingEquipmentIds.length || 1;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalCard,
            {
              backgroundColor: colors.surface,
              borderColor: FERRARI_RED,
            },
          ]}
        >
          {/* Cabeçalho Vermelho Ferrari Vivo */}
          <View style={styles.headerBanner}>
            <View style={styles.iconCircle}>
              <Text style={styles.iconText}>⚠️</Text>
            </View>
            <View style={styles.headerTextCol}>
              <Text style={styles.headerBadge}>CONFLITO DE AGENDA</Text>
              <Text style={styles.headerTitle}>
                {conflictCount === 1
                  ? '1 Equipamento já está reservado!'
                  : `${conflictCount} Equipamentos já estão reservados!`}
              </Text>
            </View>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={[styles.explanationText, { color: colors.textPrimary }]}>
              Não foi possível concluir o agendamento porque{' '}
              {conflictCount === 1
                ? 'o item abaixo já está alocado'
                : 'os itens abaixo já estão alocados'}{' '}
              em outra gravação no mesmo horário:
            </Text>

            {normalizedItems.length > 0 ? (
              <View style={styles.conflictList}>
                {normalizedItems.map((item, idx) => (
                  <View
                    key={item.id || idx}
                    style={[
                      styles.conflictItemCard,
                      isDark
                        ? {
                            backgroundColor: '#2A0804',
                            borderColor: FERRARI_RED,
                          }
                        : {
                            backgroundColor: FERRARI_RED_LIGHT_BG,
                            borderColor: FERRARI_RED_BORDER,
                          },
                    ]}
                  >
                    <View style={styles.equipmentHeaderRow}>
                      <View style={styles.redDot} />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.equipmentName,
                            { color: isDark ? '#FFFFFF' : '#1E0502' },
                          ]}
                        >
                          🎥 {item.name}
                        </Text>
                        {item.serialNumber ? (
                          <Text
                            style={[
                              styles.equipmentSerial,
                              { color: isDark ? '#FFB4A6' : '#7A1605' },
                            ]}
                          >
                            S/N: {item.serialNumber}
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.busyTag}>
                        <Text style={styles.busyTagText}>OCUPADO</Text>
                      </View>
                    </View>

                    {item.reservations.length > 0 ? (
                      <View
                        style={[
                          styles.reservationsBox,
                          {
                            borderTopColor: isDark
                              ? '#FF280044'
                              : '#FF280026',
                          },
                        ]}
                      >
                        {item.reservations.map((res, rIdx) => (
                          <View key={rIdx} style={styles.reservationRow}>
                            <Text
                              style={[
                                styles.reservationLabel,
                                { color: isDark ? '#FFD5CC' : '#5C1003' },
                              ]}
                            >
                              🎬 Reservado para:{' '}
                              <Text style={styles.reservationTitleBold}>
                                &ldquo;{res.productionTitle}&rdquo;
                              </Text>
                            </Text>
                            {res.scheduleText ? (
                              <Text
                                style={[
                                  styles.reservationTime,
                                  { color: isDark ? '#FF9E8A' : '#8F1905' },
                                ]}
                              >
                                🕒 {res.scheduleText}
                              </Text>
                            ) : null}
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : (
              <View
                style={[
                  styles.conflictItemCard,
                  isDark
                    ? {
                        backgroundColor: '#2A0804',
                        borderColor: FERRARI_RED,
                      }
                    : {
                        backgroundColor: FERRARI_RED_LIGHT_BG,
                        borderColor: FERRARI_RED_BORDER,
                      },
                ]}
              >
                <Text
                  style={[
                    styles.equipmentName,
                    { color: isDark ? '#FFFFFF' : '#1E0502' },
                  ]}
                >
                  {fallbackMessage ||
                    'Um ou mais equipamentos selecionados já possuem reserva ativa neste período.'}
                </Text>
              </View>
            )}

            <View
              style={[
                styles.tipBox,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.tipTitle, { color: colors.textPrimary }]}>
                💡 Como resolver agora?
              </Text>
              <Text style={[styles.tipText, { color: colors.textSecondary }]}>
                Você pode remover automaticamente{' '}
                {conflictCount === 1 ? 'o item ocupado' : 'os itens ocupados'}{' '}
                da sua lista ou escolher outro dia/horário para esta produção.
              </Text>
            </View>
          </ScrollView>

          {/* Ações do Popup */}
          <View
            style={[
              styles.footerActions,
              { borderTopColor: colors.border, backgroundColor: colors.surface },
            ]}
          >
            {typeof onRemoveConflicting === 'function' &&
              (conflictingEquipmentIds.length > 0 ||
                normalizedItems.some((i) => i.id)) && (
                <TouchableOpacity
                  style={styles.primaryActionBtn}
                  onPress={onRemoveConflicting}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Desmarcar equipamentos em conflito"
                >
                  <Text style={styles.primaryActionBtnText}>
                    ✕ Desmarcar{' '}
                    {conflictCount === 1
                      ? 'Equipamento Ocupado'
                      : `os ${conflictCount} Equipamentos Ocupados`}
                  </Text>
                </TouchableOpacity>
              )}

            <TouchableOpacity
              style={[
                styles.secondaryActionBtn,
                {
                  borderColor: FERRARI_RED,
                  backgroundColor: isDark ? '#2A0804' : '#FFFFFF',
                },
              ]}
              onPress={onClose}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Escolher outro horário ou fechar aviso"
            >
              <Text style={styles.secondaryActionBtnText}>
                Escolher Outro Horário / Revisar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '88%',
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    overflow: 'hidden',
    elevation: 12,
    shadowColor: FERRARI_RED,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },
  headerBanner: {
    backgroundColor: FERRARI_RED,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  iconText: {
    fontSize: 24,
  },
  headerTextCol: {
    flex: 1,
  },
  headerBadge: {
    color: '#FFE4DF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    lineHeight: 22,
  },
  bodyScroll: {
    paddingHorizontal: 18,
  },
  bodyContent: {
    paddingVertical: 16,
  },
  explanationText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
    fontWeight: '500',
  },
  conflictList: {
    gap: 10,
    marginBottom: 14,
  },
  conflictItemCard: {
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  equipmentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  redDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: FERRARI_RED,
  },
  equipmentName: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  equipmentSerial: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  busyTag: {
    backgroundColor: FERRARI_RED,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  busyTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  reservationsBox: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 6,
  },
  reservationRow: {
    gap: 2,
  },
  reservationLabel: {
    fontSize: 13,
  },
  reservationTitleBold: {
    fontWeight: 'bold',
  },
  reservationTime: {
    fontSize: 12,
    fontWeight: '700',
  },
  tipBox: {
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  tipTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  tipText: {
    fontSize: 12,
    lineHeight: 17,
  },
  footerActions: {
    padding: 16,
    borderTopWidth: 1,
    gap: 10,
  },
  primaryActionBtn: {
    backgroundColor: FERRARI_RED,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: FERRARI_RED_DARK,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  primaryActionBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  secondaryActionBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionBtnText: {
    color: FERRARI_RED,
    fontSize: 13,
    fontWeight: 'bold',
  },
});
