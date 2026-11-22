import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import CustomButton from './CustomButton';
import { useTheme } from '../contexts/ThemeContext';
import { COLORS, RADIUS } from '../utils/theme';

export default function EquipmentMovementModal({
  visible,
  onClose,
  selectedPE,
  movementType,
  condition,
  setCondition,
  notes,
  setNotes,
  currentDamageId,
  submitting,
  onConfirm,
  onGoToDamageForm,
  availableUsers = [],
  loadingUsers = false,
  selectedResponsibleIds = [],
  onToggleResponsible,
}) {
  if (!visible) return null;
  const { colors, isDark } = useTheme();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: isDark ? 1 : 0 }]}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {movementType === 'checkout'
                ? 'Inspeção de Saída (Checkout)'
                : 'Conferência de Retorno (Checkin)'}
            </Text>

            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              {selectedPE?.equipment?.name} (S/N: {selectedPE?.equipment?.serialNumber || 'N/A'})
            </Text>

            {/* Seleção de Funcionários Responsáveis no Checkout */}
            {movementType === 'checkout' && condition === 'OK' && (
              <View style={styles.responsiblesBlock}>
                <View style={styles.responsiblesHeaderRow}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary, marginBottom: 0 }]}>
                    Funcionários Responsáveis (1 ou mais) *
                  </Text>
                  <View
                    style={[
                      styles.countPill,
                      isDark && { backgroundColor: '#1E3A8A44', borderColor: '#3B82F6' },
                    ]}
                  >
                    <Text style={[styles.countPillText, isDark && { color: '#93C5FD' }]}>
                      {selectedResponsibleIds.length} selecionado(s)
                    </Text>
                  </View>
                </View>

                {loadingUsers ? (
                  <View style={styles.usersLoadingRow}>
                    <ActivityIndicator size="small" color={COLORS.brand.primary} />
                    <Text style={[styles.usersLoadingText, { color: colors.textSecondary }]}>
                      Carregando funcionários...
                    </Text>
                  </View>
                ) : availableUsers.length === 0 ? (
                  <Text style={[styles.noUsersText, { color: colors.textMuted }]}>
                    Nenhum funcionário encontrado para seleção.
                  </Text>
                ) : (
                  <View style={styles.usersListContainer}>
                    {availableUsers.map((u) => {
                      const isSelected = selectedResponsibleIds.includes(u.id);
                      return (
                        <TouchableOpacity
                          key={u.id}
                          style={[
                            styles.userItemRow,
                            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                            isSelected && [
                              styles.userItemRowSelected,
                              isDark && { backgroundColor: '#1E3A8A44', borderColor: '#3B82F6' },
                            ],
                          ]}
                          onPress={() => onToggleResponsible && onToggleResponsible(u.id)}
                          activeOpacity={0.75}
                        >
                          <View
                            style={[
                              styles.userCheckbox,
                              isSelected && styles.userCheckboxSelected,
                            ]}
                          >
                            {isSelected && <Text style={styles.userCheckmark}>✓</Text>}
                          </View>
                          <View style={styles.userTextCol}>
                            <Text style={[styles.userNameText, { color: colors.textPrimary }]}>
                              👤 {u.name}
                            </Text>
                            <Text style={[styles.userEmailText, { color: colors.textSecondary }]}>
                              {u.email}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            {/* Condição do Equipamento */}
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Condição Física:</Text>
          <View style={styles.conditionSelector}>
            <TouchableOpacity
              style={[
                styles.conditionBtn,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                condition === 'OK' && [styles.conditionBtnActiveOk, isDark && { backgroundColor: '#065F4644', borderColor: '#059669' }],
              ]}
              onPress={() => setCondition('OK')}
              accessibilityRole="radio"
              accessibilityState={{ selected: condition === 'OK' }}
              accessibilityLabel="Perfeito estado OK"
            >
              <Text
                style={[
                  styles.conditionBtnText,
                  { color: colors.textSecondary },
                  condition === 'OK' && [styles.conditionBtnTextActive, { color: isDark ? '#6EE7B7' : '#065F46' }],
                ]}
              >
                ✓ Perfeito Estado (OK)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.conditionBtn,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                condition === 'DAMAGED' && [styles.conditionBtnActiveDamaged, isDark && { backgroundColor: '#7F1D1D44', borderColor: '#DC2626' }],
              ]}
              onPress={() => setCondition('DAMAGED')}
              accessibilityRole="radio"
              accessibilityState={{ selected: condition === 'DAMAGED' }}
              accessibilityLabel="Com avaria ou dano"
            >
              <Text
                style={[
                  styles.conditionBtnText,
                  { color: colors.textSecondary },
                  condition === 'DAMAGED' && [styles.conditionBtnTextActive, { color: isDark ? '#FCA5A5' : '#991B1B' }],
                ]}
              >
                ⚠️ Com Avaria / Dano
              </Text>
            </TouchableOpacity>
          </View>

          {/* Se marcado como danificado */}
          {condition === 'DAMAGED' && (
            <View style={[styles.damagedBlock, isDark && { backgroundColor: '#7F1D1D33', borderColor: '#DC2626' }]}>
              {currentDamageId ? (
                <View style={styles.damageConfirmed}>
                  <Text style={[styles.damageConfirmedText, isDark && { color: '#34D399' }]}>
                    📸 Laudo de avaria vinculado: #{currentDamageId}
                  </Text>
                </View>
              ) : (
                <View>
                  <Text style={[styles.damageNotice, isDark && { color: '#FCA5A5' }]}>
                    Para registrar o item danificado, é obrigatório fotografar e registrar a avaria.
                  </Text>
                  <CustomButton
                    title="Capturar Foto & Registrar Avaria"
                    onPress={onGoToDamageForm}
                    style={styles.photoDamageBtn}
                  />
                </View>
              )}
            </View>
          )}

          {/* Observações */}
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Observações da Inspeção:</Text>
          <TextInput
            style={[styles.modalTextInput, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.textPrimary }]}
            placeholder="Anotações sobre marcas de uso, limpeza ou itens adicionais..."
            placeholderTextColor={colors.textMuted}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />

          {/* Botões do Modal */}
          <View style={styles.modalActionRow}>
            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={onClose}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel="Cancelar movimentação"
            >
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>

            <CustomButton
              title="Confirmar"
              onPress={onConfirm}
              loading={submitting}
              style={styles.modalConfirmBtn}
            />
          </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.lg,
    padding: 20,
    width: '100%',
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 6,
  },
  conditionSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  conditionBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  conditionBtnActiveOk: {
    backgroundColor: '#ECFDF5',
    borderColor: '#059669',
  },
  conditionBtnActiveDamaged: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
  },
  conditionBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  conditionBtnTextActive: {
    color: '#0F172A',
    fontWeight: 'bold',
  },
  damagedBlock: {
    backgroundColor: '#FEF2F2',
    padding: 10,
    borderRadius: RADIUS.md,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  damageNotice: {
    fontSize: 12,
    color: '#991B1B',
    marginBottom: 8,
  },
  photoDamageBtn: {
    backgroundColor: '#DC2626',
  },
  damageConfirmed: {
    padding: 6,
  },
  damageConfirmedText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#059669',
  },
  modalTextInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 10,
    fontSize: 13,
    color: '#0F172A',
    marginBottom: 16,
    textAlignVertical: 'top',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  modalConfirmBtn: {
    minWidth: 120,
  },
  responsiblesBlock: {
    marginBottom: 14,
  },
  responsiblesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  countPill: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countPillText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1E40AF',
  },
  usersLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  usersLoadingText: {
    fontSize: 12,
  },
  noUsersText: {
    fontSize: 12,
    fontStyle: 'italic',
    paddingVertical: 6,
  },
  usersListContainer: {
    gap: 6,
  },
  userItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  userItemRowSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  userCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#94A3B8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  userCheckboxSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  userCheckmark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  userTextCol: {
    flex: 1,
  },
  userNameText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  userEmailText: {
    fontSize: 11,
    marginTop: 1,
  },
});
