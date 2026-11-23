import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  TextInput,
  Switch,
  ActivityIndicator,
} from 'react-native';
import Card from '../components/Card';
import CustomInput from '../components/CustomInput';
import CustomButton from '../components/CustomButton';
import ReservationConflictModal from '../components/ReservationConflictModal';
import productionService from '../services/productionService';
import equipmentService from '../services/equipmentService';
import userService from '../services/userService';
import showAlert from '../utils/alert';
import { useTheme } from '../contexts/ThemeContext';
import { COLORS, RADIUS, SPACING } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';

export default function ProductionFormScreen({ navigation }) {
  const { colors, isDark } = useTheme();
  const { isAdmin } = useAuth();

  useEffect(() => {
    if (!isAdmin) {
      showAlert(
        'Acesso Negado',
        'Apenas administradores possuem permissão para criar novas produções.',
      );
      navigation.reset({
        index: 0,
        routes: [{ name: 'Home' }],
      });
    }
  }, [isAdmin, navigation]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isAllDay, setIsAllDay] = useState(false);

  // Datas: guardamos data base e hora de início/término
  const now = new Date();
  const defaultStartDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0);
  const defaultEndDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 18, 0);

  const [dateString, setDateString] = useState(
    defaultStartDate.toISOString().split('T')[0], // YYYY-MM-DD
  );
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');

  // Seleção de equipamentos
  const [equipments, setEquipments] = useState([]);
  const [loadingEquipments, setLoadingEquipments] = useState(true);
  const [selectedEquipmentIds, setSelectedEquipmentIds] = useState([]);
  const [equipmentSearch, setEquipmentSearch] = useState('');

  // Seleção de funcionários responsáveis (1 ou mais)
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [selectedResponsibleIds, setSelectedResponsibleIds] = useState([]);
  const [userSearch, setUserSearch] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  // Estado do Popup Visual de Conflito de Reserva (Vermelho Ferrari)
  const [conflictModalVisible, setConflictModalVisible] = useState(false);
  const [conflictDetails, setConflictDetails] = useState({
    conflicts: [],
    conflictingEquipmentIds: [],
    message: '',
  });

  // Busca lista de funcionários / usuários
  useEffect(() => {
    async function fetchUsers() {
      setLoadingUsers(true);
      try {
        const data = await userService.list();
        const list = Array.isArray(data) ? data : [];
        setUsers(list);
      } catch (err) {
        showAlert('Aviso', 'Não foi possível carregar a lista de funcionários.');
      } finally {
        setLoadingUsers(false);
      }
    }

    fetchUsers();
  }, []);

  // Busca lista de equipamentos disponíveis no acervo
  useEffect(() => {
    async function fetchAvailableEquipments() {
      setLoadingEquipments(true);
      try {
        const data = await equipmentService.list();
        const available = (Array.isArray(data) ? data : []).filter(
          (eq) => eq.status === 'DISPONIVEL',
        );
        setEquipments(available);
      } catch (err) {
        showAlert('Aviso', 'Não foi possível carregar a lista de equipamentos disponíveis.');
      } finally {
        setLoadingEquipments(false);
      }
    }

    fetchAvailableEquipments();
  }, []);

  // Alterna seleção de um equipamento
  const toggleEquipmentSelection = (id) => {
    setSelectedEquipmentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    // Remove o destaque de conflito do item caso o usuário interaja com ele
    if (conflictDetails.conflictingEquipmentIds.includes(id)) {
      setConflictDetails((prev) => ({
        ...prev,
        conflictingEquipmentIds: prev.conflictingEquipmentIds.filter(
          (cId) => cId !== id,
        ),
        conflicts: prev.conflicts.filter((c) => c.equipmentId !== id),
      }));
    }
  };

  // Remove de uma só vez todos os equipamentos que deram conflito de horário
  const handleRemoveConflictingEquipments = () => {
    const idsToRemove = new Set(conflictDetails.conflictingEquipmentIds);
    conflictDetails.conflicts.forEach((c) => {
      if (c.equipmentId) idsToRemove.add(c.equipmentId);
    });

    setSelectedEquipmentIds((prev) =>
      prev.filter((id) => !idsToRemove.has(id)),
    );
    setConflictModalVisible(false);
    setConflictDetails({
      conflicts: [],
      conflictingEquipmentIds: [],
      message: '',
    });
  };

  // Alterna seleção de um funcionário responsável
  const toggleResponsibleSelection = (id) => {
    setSelectedResponsibleIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      if (next.length > 0 && errors.responsibles) {
        setErrors((e) => ({ ...e, responsibles: null }));
      }
      return next;
    });
  };

  // Filtra funcionários por termo de busca
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)),
    );
  }, [users, userSearch]);

  // Filtra equipamentos por termo de busca
  const filteredEquipments = useMemo(() => {
    const q = equipmentSearch.trim().toLowerCase();
    if (!q) return equipments;
    return equipments.filter(
      (eq) =>
        (eq.name && eq.name.toLowerCase().includes(q)) ||
        (eq.serialNumber && eq.serialNumber.toLowerCase().includes(q)),
    );
  }, [equipments, equipmentSearch]);

  const setQuickDate = (offsetDays) => {
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);
    const yyyy = target.getFullYear();
    const mm = String(target.getMonth() + 1).padStart(2, '0');
    const dd = String(target.getDate()).padStart(2, '0');
    setDateString(`${yyyy}-${mm}-${dd}`);
    if (errors.date) setErrors((prev) => ({ ...prev, date: null }));
  };

  const setQuickTime = (start, end) => {
    setStartTime(start);
    setEndTime(end);
  };

  const validate = () => {
    const newErrors = {};

    if (!title.trim()) {
      newErrors.title = 'O título da produção é obrigatório.';
    } else if (title.trim().length < 3) {
      newErrors.title = 'O título deve ter pelo menos 3 caracteres.';
    }

    if (!dateString.trim().match(/^\d{4}-\d{2}-\d{2}$/)) {
      newErrors.date = 'Data inválida. Use o formato AAAA-MM-DD (ex: 2026-09-15).';
    }

    if (selectedResponsibleIds.length === 0) {
      newErrors.responsibles =
        'Selecione ao menos 1 funcionário responsável pelos equipamentos da produção.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      showAlert('Atenção', 'Corrija os campos com erro antes de prosseguir.');
      return;
    }

    setSubmitting(true);
    try {
      // Monta ISO strings
      const scheduledAt = new Date(`${dateString}T${startTime}:00.000Z`).toISOString();
      const scheduledEndAt = new Date(`${dateString}T${endTime}:00.000Z`).toISOString();

      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        scheduledAt,
        scheduledEndAt,
        isAllDay,
        equipmentIds: selectedEquipmentIds.length > 0 ? selectedEquipmentIds : undefined,
        responsibleUserIds: selectedResponsibleIds,
        assignees: {
          captureResponsibleUserId: selectedResponsibleIds[0],
        },
      };

      const created = await productionService.create(payload);

      showAlert(
        'Produção Criada com Sucesso! 🎬',
        `A produção "${title}" foi criada com as 4 etapas automáticas, ${selectedResponsibleIds.length} funcionário(s) responsável(is) e ${selectedEquipmentIds.length} equipamento(s) vinculado(s).`,
        [
          {
            text: 'Ver Detalhes',
            onPress: () => {
              navigation.replace('ProductionDetail', {
                id: created.id,
                title: created.title,
              });
            },
          },
        ],
      );
    } catch (err) {
      const isReservationConflict =
        err.status === 409 ||
        err.data?.code === 'EQUIPMENT_RESERVATION_CONFLICT' ||
        /conflito de (reserva|horário)/i.test(err.message || '');

      if (isReservationConflict) {
        const apiConflicts = Array.isArray(err.data?.conflicts)
          ? err.data.conflicts
          : [];
        const apiConflictIds = Array.isArray(err.data?.conflictingEquipmentIds)
          ? err.data.conflictingEquipmentIds
          : apiConflicts.map((c) => c.equipmentId).filter(Boolean);

        setConflictDetails({
          conflicts: apiConflicts,
          conflictingEquipmentIds: apiConflictIds,
          message: err.message || 'Conflito de horário detectado.',
        });
        setConflictModalVisible(true);
      } else {
        showAlert(
          'Erro ao criar produção',
          err.message || 'Falha ao salvar a produção no servidor.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.background }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Dados Principais */}
        <Card style={styles.card}>
          <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>Identificação da Produção</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            Informações gerais do projeto ou gravação audiovisual
          </Text>

          <CustomInput
            label="Título da Produção *"
            placeholder="Ex: Comercial Nova Coleção de Inverno"
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (errors.title) setErrors((prev) => ({ ...prev, title: null }));
            }}
            error={errors.title}
          />

          <CustomInput
            label="Descrição / Cliente"
            placeholder="Ex: Diária externa no Parque Ibirapuera, cliente ABC"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />

          <View style={styles.dateBlock}>
            {/* Atalhos rápidos de data */}
            <View style={styles.quickDateRow}>
              <Text style={[styles.quickDateLabel, { color: colors.textSecondary }]}>Atalhos rápidos:</Text>
              <TouchableOpacity
                style={[styles.quickDateChip, isDark && { backgroundColor: '#1E3A8A33', borderColor: '#3B82F6' }]}
                onPress={() => setQuickDate(0)}
                accessibilityRole="button"
                accessibilityLabel="Data hoje"
              >
                <Text style={[styles.quickDateChipText, isDark && { color: '#93C5FD' }]}>Hoje</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickDateChip, isDark && { backgroundColor: '#1E3A8A33', borderColor: '#3B82F6' }]}
                onPress={() => setQuickDate(1)}
                accessibilityRole="button"
                accessibilityLabel="Data amanhã"
              >
                <Text style={[styles.quickDateChipText, isDark && { color: '#93C5FD' }]}>Amanhã</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickDateChip, isDark && { backgroundColor: '#1E3A8A33', borderColor: '#3B82F6' }]}
                onPress={() => setQuickDate(7)}
                accessibilityRole="button"
                accessibilityLabel="Data em 7 dias"
              >
                <Text style={[styles.quickDateChipText, isDark && { color: '#93C5FD' }]}>+7 dias</Text>
              </TouchableOpacity>
            </View>

            <CustomInput
              label="Data do Agendamento (AAAA-MM-DD) *"
              placeholder="Ex: 2026-09-15"
              value={dateString}
              onChangeText={(text) => {
                setDateString(text);
                if (errors.date) setErrors((prev) => ({ ...prev, date: null }));
              }}
              error={errors.date}
            />

            <View style={styles.timeRow}>
              <View style={styles.timeCol}>
                <CustomInput
                  label="Início (HH:MM)"
                  placeholder="09:00"
                  value={startTime}
                  onChangeText={setStartTime}
                />
              </View>
              <View style={styles.timeCol}>
                <CustomInput
                  label="Término (HH:MM)"
                  placeholder="18:00"
                  value={endTime}
                  onChangeText={setEndTime}
                />
              </View>
            </View>

            {/* Presets rápidos de horário */}
            <View style={styles.quickTimeRow}>
              <TouchableOpacity
                style={[styles.quickTimeChip, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
                onPress={() => setQuickTime('08:00', '17:00')}
                accessibilityRole="button"
              >
                <Text style={[styles.quickTimeChipText, { color: colors.textSecondary }]}>08h - 17h</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickTimeChip, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
                onPress={() => setQuickTime('09:00', '18:00')}
                accessibilityRole="button"
              >
                <Text style={[styles.quickTimeChipText, { color: colors.textSecondary }]}>09h - 18h (Padrão)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickTimeChip, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
                onPress={() => setQuickTime('14:00', '22:00')}
                accessibilityRole="button"
              >
                <Text style={[styles.quickTimeChipText, { color: colors.textSecondary }]}>14h - 22h (Noturno)</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>Produção de dia inteiro (All-Day)</Text>
              <Switch
                value={isAllDay}
                onValueChange={setIsAllDay}
                trackColor={{ false: '#CBD5E1', true: COLORS.brand.primary }}
              />
            </View>
          </View>
        </Card>

        {/* Seletor de Funcionários Responsáveis (1 ou mais) */}
        <Card style={styles.card}>
          <View style={styles.eqHeaderRow}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>
                Funcionários Responsáveis *
              </Text>
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                Selecione 1 ou mais funcionários responsáveis pela retirada e equipamentos
              </Text>
            </View>
            <View
              style={[
                styles.selectedCountBadge,
                isDark && { backgroundColor: '#1E3A8A33', borderColor: '#3B82F6' },
              ]}
            >
              <Text style={[styles.selectedCountText, isDark && { color: '#93C5FD' }]}>
                {selectedResponsibleIds.length} selecionado(s)
              </Text>
            </View>
          </View>

          {errors.responsibles ? (
            <Text style={styles.errorBannerText}>⚠️ {errors.responsibles}</Text>
          ) : null}

          <View
            style={[
              styles.searchBar,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            ]}
          >
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary }]}
              placeholder="Filtrar funcionário por nome ou e-mail..."
              placeholderTextColor={colors.textMuted}
              value={userSearch}
              onChangeText={setUserSearch}
            />
            {userSearch !== '' && (
              <TouchableOpacity onPress={() => setUserSearch('')}>
                <Text style={[styles.clearBtnText, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingUsers ? (
            <View style={styles.loadingEquipments}>
              <ActivityIndicator size="small" color={COLORS.brand.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Carregando funcionários...
              </Text>
            </View>
          ) : filteredUsers.length === 0 ? (
            <Text style={[styles.noEquipmentsText, { color: colors.textSecondary }]}>
              {userSearch
                ? 'Nenhum funcionário corresponde à busca.'
                : 'Não há funcionários cadastrados.'}
            </Text>
          ) : (
            <View style={styles.equipmentsList}>
              {filteredUsers.map((u) => {
                const isSelected = selectedResponsibleIds.includes(u.id);
                return (
                  <TouchableOpacity
                    key={u.id}
                    style={[
                      styles.equipmentRow,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                      isSelected && [
                        styles.equipmentRowSelected,
                        isDark && { backgroundColor: '#1E3A8A33', borderColor: '#3B82F6' },
                      ],
                    ]}
                    onPress={() => toggleResponsibleSelection(u.id)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                      {isSelected && <Text style={styles.checkMark}>✓</Text>}
                    </View>

                    <View style={styles.eqInfo}>
                      <Text style={[styles.eqName, { color: colors.textPrimary }]}>
                        👤 {u.name}
                      </Text>
                      <Text style={[styles.eqSerial, { color: colors.textSecondary }]}>
                        {u.email} • {u.role === 'ADMIN' ? 'Administrador' : 'Funcionário / Operador'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </Card>

        {/* Seletor de Equipamentos com Busca e Checkboxes */}
        <Card style={styles.card}>
          <View style={styles.eqHeaderRow}>
            <View>
              <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>Equipamentos Necessários</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                Selecione os itens do acervo para o checklist de saída
              </Text>
            </View>
            <View style={[styles.selectedCountBadge, isDark && { backgroundColor: '#1E3A8A33', borderColor: '#3B82F6' }]}>
              <Text style={[styles.selectedCountText, isDark && { color: '#93C5FD' }]}>
                {selectedEquipmentIds.length} selecionado(s)
              </Text>
            </View>
          </View>

          {/* Campo de busca rápida no acervo */}
          <View style={[styles.searchBar, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary }]}
              placeholder="Filtrar por nome ou número de série..."
              placeholderTextColor={colors.textMuted}
              value={equipmentSearch}
              onChangeText={setEquipmentSearch}
            />
            {equipmentSearch !== '' && (
              <TouchableOpacity onPress={() => setEquipmentSearch('')}>
                <Text style={[styles.clearBtnText, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingEquipments ? (
            <View style={styles.loadingEquipments}>
              <ActivityIndicator size="small" color={COLORS.brand.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Carregando acervo disponível...</Text>
            </View>
          ) : filteredEquipments.length === 0 ? (
            <Text style={[styles.noEquipmentsText, { color: colors.textSecondary }]}>
              {equipmentSearch
                ? 'Nenhum equipamento disponível corresponde à busca.'
                : 'Não há equipamentos disponíveis no momento.'}
            </Text>
          ) : (
            <View style={styles.equipmentsList}>
              {filteredEquipments.map((eq) => {
                const isSelected = selectedEquipmentIds.includes(eq.id);
                const hasConflict =
                  conflictDetails.conflictingEquipmentIds.includes(eq.id);
                const conflictInfo = conflictDetails.conflicts.find(
                  (c) => c.equipmentId === eq.id,
                );
                return (
                  <TouchableOpacity
                    key={eq.id}
                    style={[
                      styles.equipmentRow,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                      isSelected && [styles.equipmentRowSelected, isDark && { backgroundColor: '#1E3A8A33', borderColor: '#3B82F6' }],
                      hasConflict && [
                        styles.equipmentRowConflict,
                        isDark && { backgroundColor: '#2A0804', borderColor: '#FF2800' },
                      ],
                    ]}
                    onPress={() => toggleEquipmentSelection(eq.id)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        isSelected && styles.checkboxSelected,
                        hasConflict && styles.checkboxConflict,
                      ]}
                    >
                      {isSelected && <Text style={styles.checkMark}>{hasConflict ? '!' : '✓'}</Text>}
                    </View>

                    <View style={styles.eqInfo}>
                      <Text style={[styles.eqName, { color: colors.textPrimary }]}>{eq.name}</Text>
                      <Text style={[styles.eqSerial, { color: colors.textSecondary }]}>S/N: {eq.serialNumber || 'N/A'}</Text>
                      {hasConflict && (
                        <Text style={styles.conflictInlineBadge}>
                          ⚠️ Já reservado{conflictInfo?.productionTitle ? ` em "${conflictInfo.productionTitle}"` : ' neste horário'}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </Card>

        {/* Botão de Criação */}
        <CustomButton
          title="Criar Produção Audiovisual"
          onPress={handleSubmit}
          loading={submitting}
          style={styles.submitBtn}
        />
      </ScrollView>

      {/* Popup Visual de Conflito de Reserva (Vermelho Ferrari) */}
      <ReservationConflictModal
        visible={conflictModalVisible}
        onClose={() => setConflictModalVisible(false)}
        conflicts={conflictDetails.conflicts}
        conflictingEquipmentIds={conflictDetails.conflictingEquipmentIds}
        equipmentsCatalog={equipments}
        fallbackMessage={conflictDetails.message}
        onRemoveConflicting={handleRemoveConflictingEquipments}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 40,
  },
  card: {
    marginBottom: 16,
    padding: SPACING.md,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 14,
  },
  dateBlock: {
    marginTop: 4,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeCol: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    marginTop: 4,
  },
  switchLabel: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  quickDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  quickDateLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginRight: 4,
  },
  quickDateChip: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  quickDateChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E40AF',
  },
  quickTimeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    marginBottom: 10,
    flexWrap: 'wrap',
  },
  quickTimeChip: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  quickTimeChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  eqHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  selectedCountBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  selectedCountText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1E40AF',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    height: 40,
    marginBottom: 12,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  clearBtnText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: 'bold',
    padding: 4,
  },
  loadingEquipments: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
  },
  noEquipmentsText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    paddingVertical: 16,
  },
  equipmentsList: {
    gap: 6,
    maxHeight: 280,
  },
  equipmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: RADIUS.md,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  equipmentRowSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  equipmentRowConflict: {
    backgroundColor: '#FFF0ED',
    borderColor: '#FF2800',
    borderWidth: 1.5,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#94A3B8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkboxSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  checkboxConflict: {
    backgroundColor: '#FF2800',
    borderColor: '#FF2800',
  },
  conflictInlineBadge: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FF2800',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  eqInfo: {
    flex: 1,
  },
  eqName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  eqSerial: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  submitBtn: {
    marginTop: 8,
  },
  errorBannerText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
});
