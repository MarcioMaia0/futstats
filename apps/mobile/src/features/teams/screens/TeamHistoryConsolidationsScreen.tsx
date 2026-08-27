import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';

import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { PersonAvatarSummary } from '../../../components/person/PersonAvatarSummary';
import {
  resolveExperienceTheme,
  type TeamExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import {
  fetchTeamHistoryConsolidations,
  revertTeamHistoryConsolidation,
  type TeamHistoryConsolidationItem,
  type TeamHistoryConsolidationStatus,
} from '../services/teamHistoryConsolidationService';
import type { TeamSummary } from '../services/teamService';

type TeamHistoryConsolidationsScreenProps = {
  onBack?: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  team: TeamSummary;
  themeOverrides?: TeamExperienceThemeOverrides | null;
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function TeamHistoryConsolidationsScreen({
  onBack,
  preferredThemeKey = null,
  team,
  themeOverrides = null,
}: TeamHistoryConsolidationsScreenProps) {
  const experienceAppearance = useMemo(
    () =>
      resolveExperienceTheme({
        context: themeOverrides ? 'team' : 'app',
        preferredThemeKey,
        teamOverrides: themeOverrides,
      }),
    [preferredThemeKey, themeOverrides],
  );
  const theme = experienceAppearance.theme;
  const [canManage, setCanManage] = useState(false);
  const [items, setItems] = useState<TeamHistoryConsolidationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [rollbackTarget, setRollbackTarget] = useState<TeamHistoryConsolidationItem | null>(null);
  const [rollbackReason, setRollbackReason] = useState('');
  const [rollbackError, setRollbackError] = useState<string | null>(null);
  const [rollbackSubmittingId, setRollbackSubmittingId] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    const result = await fetchTeamHistoryConsolidations(team.id);
    setCanManage(result.canManage);
    setItems(result.items);
  }, [team.id]);

  useEffect(() => {
    let isMounted = true;

    void (async () => {
      try {
        await loadItems();
      } catch (error) {
        console.warn('Could not load team history consolidations.', error);
        if (isMounted) {
          setFeedbackMessage('Não foi possível carregar as consolidações agora.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [loadItems]);

  async function handleRefresh() {
    try {
      setIsRefreshing(true);
      setFeedbackMessage(null);
      await loadItems();
    } catch (error) {
      console.warn('Could not refresh team history consolidations.', error);
      setFeedbackMessage('Não foi possível atualizar as consolidações agora.');
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleConfirmRollback() {
    if (!rollbackTarget?.mergeId) {
      return;
    }

    const reason = rollbackReason.trim();
    if (!reason) {
      setRollbackError('Informe o motivo do rollback.');
      return;
    }

    try {
      setRollbackSubmittingId(rollbackTarget.id);
      setFeedbackMessage(null);
      setRollbackError(null);
      await revertTeamHistoryConsolidation(rollbackTarget.mergeId, reason);
      setRollbackTarget(null);
      setRollbackReason('');
      setRollbackError(null);
      await loadItems();
      setFeedbackMessage('Rollback aplicado com sucesso.');
    } catch (error) {
      console.warn('Could not rollback team history consolidation.', error);
      setRollbackError('Não foi possível aplicar o rollback agora. Verifique se você tem permissão de presidência/admin.');
    } finally {
      setRollbackSubmittingId(null);
    }
  }

  function handleOpenRollback(item: TeamHistoryConsolidationItem) {
    setRollbackTarget(item);
    setRollbackReason('');
    setRollbackError(null);
  }

  return (
    <View className="flex-1" style={{ backgroundColor: theme.surfaceBase }}>
      <View className="flex-1 bg-transparent" {...hookProps('team-history-consolidations-container-main')}>
        <View className="flex-row items-center justify-between px-4 pb-4 pt-3" {...hookProps('team-history-consolidations-container-header')}>
          <BackCircleButton onPress={onBack} theme={theme} {...hookProps('team-history-consolidations-button-back')} />
          <Text className="font-slab text-4xl uppercase" style={{ color: theme.accentPrimary }} {...hookProps('team-history-consolidations-text-header')}>
            Consolidações
          </Text>
          <View className="h-[42px] w-[42px]" />
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ gap: 16, paddingBottom: 40, paddingHorizontal: 16 }}
          refreshControl={<RefreshControl refreshing={isRefreshing} tintColor={theme.accentPrimary} onRefresh={handleRefresh} />}
          showsVerticalScrollIndicator={false}
          {...hookProps('team-history-consolidations-container-scroll')}
        >
          <View
            className="gap-2 rounded-xl border p-4"
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
            {...hookProps('team-history-consolidations-card-intro')}
          >
            <Text className="font-slab text-3xl uppercase" style={{ color: theme.accentPrimary }}>
              Histórico do time
            </Text>
            <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
              Acompanhe solicitações de consolidação de histórico e reverta consolidações aprovadas quando necessário.
            </Text>
          </View>

          {/*{feedbackMessage ? (
            <Text className="rounded-lg px-3 py-2 text-base leading-5" style={{ backgroundColor: theme.surfaceCard, color: theme.textMuted }} {...hookProps('team-history-consolidations-text-feedback')}>
              {feedbackMessage}
            </Text>
          ) : null}*/}

          {isLoading ? (
            <MessageCard message="Carregando consolidações..." theme={theme} />
          ) : !canManage ? (
            <MessageCard message="Você não tem permissão para acessar as consolidações deste time." theme={theme} />
          ) : items.length ? (
            items.map((item) => (
              <HistoryConsolidationCard
                canManage={canManage}
                item={item}
                key={item.id}
                onOpenRollback={handleOpenRollback}
                rollbackSubmittingId={rollbackSubmittingId}
                theme={theme}
              />
            ))
          ) : (
            <MessageCard message="Nenhuma consolidação ou solicitação registrada neste time." theme={theme} />
          )}
        </ScrollView>

        <RollbackModal
          item={rollbackTarget}
          onCancel={() => {
            setRollbackTarget(null);
            setRollbackReason('');
            setRollbackError(null);
          }}
          errorMessage={rollbackError}
          onConfirm={handleConfirmRollback}
          reason={rollbackReason}
          setReason={setRollbackReason}
          submitting={Boolean(rollbackTarget && rollbackSubmittingId === rollbackTarget.id)}
          theme={theme}
        />
      </View>
    </View>
  );
}

function HistoryConsolidationCard({
  canManage,
  item,
  onOpenRollback,
  rollbackSubmittingId,
  theme,
}: {
  canManage: boolean;
  item: TeamHistoryConsolidationItem;
  onOpenRollback: (item: TeamHistoryConsolidationItem) => void;
  rollbackSubmittingId: string | null;
  theme: TeamExperienceTheme;
}) {
  const canRollback = canManage && item.status === 'APPROVED' && item.mergeStatus === 'APPLIED' && Boolean(item.mergeId);

  return (
    <View
      className="gap-4 rounded-xl border p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps(`team-history-consolidations-card-${item.id}`)}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1 gap-1">
          {/*<Text className="font-slab text-2xl uppercase leading-7" style={{ color: theme.accentPrimary }}>
            {item.source.displayName}
          </Text>*/}
          <Text className="text-base leading-5 mt-1" style={{ color: theme.textMuted }}>
            Solicitada em {formatDateTime(item.requestedAt)}
          </Text>
        </View>
        <StatusBadge mergeStatus={item.mergeStatus} status={item.status} theme={theme} />
      </View>

      <View className="gap-3 rounded-lg border p-3" style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}>
        <Text className="text-base font-bold uppercase leading-5" style={{ color: theme.textMuted }}>
          Solicitante
        </Text>
        <PersonAvatarSummary
          avatarBorderColor={theme.surfaceBase}
          avatarSize={75}
          avatarUrl={item.requester.avatarUrl}
          hookId={`team-history-consolidations-requester-${item.id}`}
          name={item.requester.displayName}
          nameClassName="font-slab text-2xl uppercase leading-6"
          nameColor={theme.accentPrimary}
          showNumber={false}
          showPositions={false}
          supportingText={item.requester.email ?? item.requester.phone ?? null}
          theme={theme}
        />
      </View>

      <View className="gap-3 rounded-lg border p-3" style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}>
        <Text className="text-base font-bold uppercase leading-5" style={{ color: theme.textMuted }}>
          Histórico solicitado
        </Text>
        <PersonAvatarSummary
          avatarBorderColor={theme.surfaceBase}
          avatarSize={75}
          avatarUrl={item.source.avatarUrl}
          hookId={`team-history-consolidations-source-${item.id}`}
          name={item.source.displayName}
          nameClassName="font-slab text-2xl uppercase leading-6"
          nameColor={theme.accentPrimary}
          showNumber={false}
          showPositions={false}
          supportingText={item.source.fullName ?? item.source.nickname ?? null}
          theme={theme}
        />
      </View>

      <View className="gap-1">
        {item.resolvedAt ? (
          <Text className="text-base leading-5 py-2" style={{ color: theme.textMuted, borderTopColor: theme.borderDefault, borderTopWidth: 1 }}>
            Consolidado em {formatDateTime(item.resolvedAt)}{item.resolvedByName ? ` por ${item.resolvedByName}` : ''}
          </Text>
        ) : null}
        {item.cancelledAt ? (
          <Text className="text-base leading-5 py-2" style={{ color: theme.textMuted, borderTopColor: theme.borderDefault, borderTopWidth: 1 }}>
            Cancelada em {formatDateTime(item.cancelledAt)}{item.cancelledByName ? ` por ${item.cancelledByName}` : ''}
          </Text>
        ) : null}
        {item.rejectionReason ? (
          <Text className="text-base leading-5 py-2" style={{ color: theme.textMuted, borderTopColor: theme.borderDefault, borderTopWidth: 1 }}>
            Motivo da rejeição: {item.rejectionReason}
          </Text>
        ) : null}
        {item.mergeStatus ? (
          <Text className="text-base leading-5 py-2" style={{ color: theme.textMuted, borderTopColor: theme.borderDefault, borderTopWidth: 1 }}>
            Consolidação: {formatMergeStatus(item.mergeStatus)} · {item.mergeItemCount} alterações auditadas
          </Text>
        ) : null}
        {item.revertedAt ? (
          <Text className="text-base leading-5 py-2" style={{ color: theme.textMuted, borderTopColor: theme.borderDefault, borderTopWidth: 1 }}>
            Consolidação revertida em {formatDateTime(item.revertedAt)}{item.revertedByName ? ` por ${item.revertedByName}` : ''}
          </Text>
        ) : null}
        {item.rollbackReason ? (
          <Text className="text-base leading-5 py-2" style={{ color: theme.textMuted, borderTopColor: theme.borderDefault, borderTopWidth: 1 }}>
            Motivo da reversão: {item.rollbackReason}
          </Text>
        ) : null}
      </View>

      {canRollback ? (
        <Pressable
          accessibilityRole="button"
          className="min-h-[46px] flex-row items-center justify-center gap-2 rounded-lg border px-4"
          disabled={rollbackSubmittingId === item.id}
          onPress={() => onOpenRollback(item)}
          style={{ borderColor: '#E65D5D', opacity: rollbackSubmittingId === item.id ? 0.6 : 1 }}
          {...hookProps(`team-history-consolidations-button-rollback-${item.id}`)}
        >
          <Ionicons color="#E65D5D" name="refresh-outline" size={18} />
          <Text className="text-lg font-bold leading-5" style={{ color: '#E65D5D' }}>
            {rollbackSubmittingId === item.id ? 'Revertendo...' : 'Reverter consolidação'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function RollbackModal({
  errorMessage,
  item,
  onCancel,
  onConfirm,
  reason,
  setReason,
  submitting,
  theme,
}: {
  errorMessage?: string | null;
  item: TeamHistoryConsolidationItem | null;
  onCancel: () => void;
  onConfirm: () => void;
  reason: string;
  setReason: (reason: string) => void;
  submitting: boolean;
  theme: TeamExperienceTheme;
}) {
  return (
    <Modal animationType="fade" transparent visible={Boolean(item)} onRequestClose={onCancel}>
      <View className="flex-1 justify-center bg-black/70 px-5" {...hookProps('team-history-consolidations-modal-rollback-overlay')}>
        <View
          className="gap-4 rounded-xl border p-4"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps('team-history-consolidations-modal-rollback-card')}
        >
          <Text className="font-slab text-3xl uppercase leading-8" style={{ color: theme.accentPrimary }}>
            Confirmar rollback
          </Text>
          <Text className="text-base leading-6" style={{ color: theme.textPrimary }}>
            Reverter a consolidação de "{item?.source.displayName ?? 'este histórico'}"?
          </Text>
          {errorMessage ? (
            <Text
              className="rounded-lg px-3 py-2 text-base leading-5"
              style={{ backgroundColor: '#E65D5D22', color: '#E65D5D' }}
              {...hookProps('team-history-consolidations-modal-rollback-text-error')}
            >
              {errorMessage}
            </Text>
          ) : null}
          <TextInput
            className="min-h-[86px] rounded-lg px-3 py-3 text-base leading-5"
            multiline
            onChangeText={setReason}
            placeholder="Motivo do rollback"
            placeholderTextColor={theme.textMuted}
            style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault, borderWidth: 1, color: theme.textPrimary }}
            value={reason}
            {...hookProps('team-history-consolidations-modal-rollback-input-reason')}
          />
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              className="min-h-[48px] flex-1 items-center justify-center rounded-lg border px-4"
              disabled={submitting}
              onPress={onCancel}
              style={{ borderColor: theme.borderDefault }}
              {...hookProps('team-history-consolidations-modal-rollback-button-cancel')}
            >
              <Text className="text-lg font-bold leading-5" style={{ color: theme.textPrimary }}>
                Cancelar
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              className="min-h-[48px] flex-1 items-center justify-center rounded-lg px-4"
              disabled={submitting}
              onPress={onConfirm}
              style={{ backgroundColor: '#E65D5D', opacity: submitting ? 0.6 : 1 }}
              {...hookProps('team-history-consolidations-modal-rollback-button-confirm')}
            >
              <Text className="text-lg font-bold leading-5" style={{ color: '#FFFFFF' }}>
                {submitting ? 'Revertendo...' : 'Confirmar'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function MessageCard({ message, theme }: { message: string; theme: TeamExperienceTheme }) {
  return (
    <View className="rounded-xl border p-4" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}>
      <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
        {message}
      </Text>
    </View>
  );
}

function StatusBadge({
  mergeStatus,
  status,
  theme,
}: {
  mergeStatus?: string | null;
  status: TeamHistoryConsolidationStatus;
  theme: TeamExperienceTheme;
}) {
  const isReverted = mergeStatus === 'REVERTED';
  const color = isReverted
    ? theme.accentPrimary
    : status === 'PENDING'
    ? theme.accentPrimary
    : status === 'APPROVED'
      ? '#35A853'
      : status === 'REJECTED'
        ? '#E65D5D'
      : theme.textMuted;

  return (
    <View className="rounded-full border px-3 py-1" style={{ backgroundColor: `${color}18`, borderColor: color }}>
      <Text className="text-sm font-bold uppercase leading-4" style={{ color }}>
        {isReverted ? 'Revertida' : formatStatus(status)}
      </Text>
    </View>
  );
}

function formatStatus(status: TeamHistoryConsolidationStatus) {
  if (status === 'APPROVED') {
    return 'Aprovada';
  }

  if (status === 'REJECTED') {
    return 'Negada';
  }

  if (status === 'CANCELLED') {
    return 'Cancelada';
  }

  return 'Pendente';
}

function formatMergeStatus(status: string) {
  if (status === 'APPLIED') {
    return 'Aplicada';
  }

  if (status === 'REVERTED') {
    return 'Revertida';
  }

  return status;
}

function formatDateTime(value: string | null) {
  if (!value) {
    return 'data não informada';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
