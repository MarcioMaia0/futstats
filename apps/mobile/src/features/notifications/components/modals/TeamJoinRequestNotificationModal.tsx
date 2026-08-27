import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { PersonAvatarSummary } from '../../../../components/person/PersonAvatarSummary';
import { getPersonGenderLabel, isBinaryPersonGender, type PersonGender } from '../../../../config/personGender';
import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import type {
  ModalityFrameCounts,
  SportModality,
  TeamSquad,
} from '../../../teams/services/teamService';
import type { TeamJoinRequestCreatedNotification } from '../NotificationCard';
import { JoinRequestPlayerContextSelector } from './JoinRequestPlayerContextSelector';
import { JoinRequestStaffContextSelector } from './JoinRequestStaffContextSelector';
import type {
  ApprovalPlayerFrameChoice,
  ApprovalPlayerSportContext,
  ApprovalStaffFrameType,
  ApprovalStaffSportContext,
  ApprovalToggles,
} from './teamJoinRequestApproval';

type TeamJoinRequestNotificationModalProps = {
  activeModality: SportModality | null;
  applicantGender: PersonGender | null;
  approvalToggles: ApprovalToggles;
  availableSquads: TeamSquad[];
  committeeActiveModality: SportModality | null;
  committeeAvailableSquads: TeamSquad[];
  committeeSportContexts: Partial<Record<string, ApprovalStaffSportContext>>;
  frameCounts: ModalityFrameCounts;
  isApproveDisabled: boolean;
  isSubmitting: boolean;
  item: TeamJoinRequestCreatedNotification;
  maxHeight: number;
  onApprove: () => void;
  onClose: () => void;
  onChangePlayerJerseyNumber: (squad: TeamSquad, value: string) => void;
  onReject: () => void;
  onSelectCommitteeModality: (modality: SportModality) => void;
  onSelectFrameType: (squad: TeamSquad, frameType: ApprovalPlayerFrameChoice) => void;
  onSelectModality: (modality: SportModality) => void;
  onToggleCommitteeHeadCoachFrame: (squad: TeamSquad, frameType: ApprovalStaffFrameType) => void;
  onToggleCommitteeSquad: (squad: TeamSquad) => void;
  onToggleRole: (role: keyof ApprovalToggles, value: boolean) => void;
  sportContexts: Partial<Record<string, ApprovalPlayerSportContext>>;
  theme: TeamExperienceTheme;
  timestampLabel: string;
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function TeamJoinRequestNotificationModal({
  activeModality,
  applicantGender,
  approvalToggles,
  availableSquads,
  committeeActiveModality,
  committeeAvailableSquads,
  committeeSportContexts,
  frameCounts,
  isApproveDisabled,
  isSubmitting,
  item,
  maxHeight,
  onApprove,
  onClose,
  onChangePlayerJerseyNumber,
  onReject,
  onSelectCommitteeModality,
  onSelectFrameType,
  onSelectModality,
  onToggleCommitteeHeadCoachFrame,
  onToggleCommitteeSquad,
  onToggleRole,
  sportContexts,
  theme,
  timestampLabel,
}: TeamJoinRequestNotificationModalProps) {
  const isResolved = item.requestStatus === 'APPROVED' || item.requestStatus === 'REJECTED';

  return (
    <View
      className="w-full max-w-[360px] md:max-w-[500px] overflow-hidden rounded-[10px] border"
      // style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault, maxHeight }}
      style={{ backgroundColor: theme.surfaceCard, maxHeight }}
      {...hookProps('notifications-modal-card')}
    >
      <ScrollView
        // contentContainerClassName="gap-4 p-4"
        contentContainerClassName="gap-4"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        {...hookProps('notifications-modal-scroll')}
      >
        <View className="gap-3" {...hookProps('notifications-modal-body')}>
          <View className="flex-row items-start gap-3 bg-black/30 p-4" {...hookProps('notifications-modal-origin')}>
            <View className="min-w-0 flex-1" {...hookProps('notifications-modal-origin-copy')}>
              <PersonAvatarSummary
                avatarUrl={item.applicantAvatarUrl ?? null}
                hookId="notifications-modal-origin-person-summary"
                name={item.applicantName}
                nameColor={theme.accentPrimary}
                avatarSize={75}
                showName
                showNumber={false}
                showPositions={false}
                supportingText={timestampLabel}
                supportingTextClassName="text-base leading-5"
                theme={theme}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              className="h-[42px] w-[42px] items-center justify-center rounded-full"
              onPress={onClose}
              {...hookProps('notifications-modal-button-close')}
            >
              <Ionicons color={theme.textMuted} name="close" size={18} />
            </Pressable>
          </View>

          <View className="gap-3 px-4">
          <Text
            className="text-lg leading-5"
            style={{ color: theme.textPrimary }}
              {...hookProps('notifications-modal-description')}
            >
              Solicitação para fazer parte do time {item.teamName}.
            </Text>

            {item.applicantSubtitle ? (
              <View className="gap-2" {...hookProps('notifications-modal-join-request-summary')}>
                <Text className="text-lg leading-5" style={{ color: theme.textMuted }}>
                  {item.applicantSubtitle}
                </Text>
              </View>
            ) : null}

            {isResolved ? (
              <View
                className="rounded-lg border px-4 py-3"
                style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
                {...hookProps('notifications-modal-join-request-resolved')}
              >
                <Text className="text-lg leading-5" style={{ color: theme.textPrimary }}>
                  {buildJoinRequestResolutionText(item)}
                </Text>
              </View>
            ) : (
            <View className="gap-3" {...hookProps('notifications-modal-approval-mode-list')}>
              <Text className="text-lg leading-5" style={{ color: theme.textMuted }}>
                Defina como essa pessoa vai entrar no time.
              </Text>

              <View className="gap-2">
                <ApprovalToggleRow
                  hookId="notifications-modal-toggle-player"
                  label="Atleta"
                  onValueChange={(value) => onToggleRole('player', value)}
                  theme={theme}
                  value={approvalToggles.player}
                >
                  {approvalToggles.player ? (
                    <View className="gap-3" {...hookProps('notifications-modal-container-player-setup')}>
                      {isBinaryPersonGender(applicantGender) ? (
                        <JoinRequestPlayerContextSelector
                          activeModality={activeModality}
                          availableSquads={availableSquads}
                          frameCounts={frameCounts}
                          hookId="notifications-modal-toggle-player-context-selector"
                          onChangeJerseyNumber={onChangePlayerJerseyNumber}
                          onSelectFrameType={onSelectFrameType}
                          onSelectModality={onSelectModality}
                          sportContexts={sportContexts}
                          theme={theme}
                        />
                      ) : (
                        <Text
                          className="text-lg leading-5"
                          style={{ color: theme.textMuted }}
                          {...hookProps('notifications-modal-text-player-gender-required')}
                        >
                          A pessoa ainda não informou Masculino ou Feminino no perfil. Para entrar como atleta, ela precisa completar essa informação.
                        </Text>
                      )}

                      {isBinaryPersonGender(applicantGender) && !availableSquads.length ? (
                        <Text
                          className="text-lg leading-5"
                          style={{ color: theme.textMuted }}
                          {...hookProps('notifications-modal-text-player-no-compatible-squad')}
                        >
                          Nenhuma categoria de {getPersonGenderLabel(applicantGender).toLowerCase()} está configurada para este time.
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </ApprovalToggleRow>
                <ApprovalToggleRow
                  hookId="notifications-modal-toggle-committee"
                  label="Comissão"
                  onValueChange={(value) => onToggleRole('committee', value)}
                  theme={theme}
                  value={approvalToggles.committee}
                >
                  {approvalToggles.committee ? (
                    <View className="gap-3" {...hookProps('notifications-modal-container-committee-setup')}>
                      {committeeAvailableSquads.length ? (
                        <JoinRequestStaffContextSelector
                          activeModality={committeeActiveModality}
                          availableSquads={committeeAvailableSquads}
                          frameCounts={frameCounts}
                          hookId="notifications-modal-toggle-committee-context-selector"
                          onSelectModality={onSelectCommitteeModality}
                          onToggleHeadCoachFrame={onToggleCommitteeHeadCoachFrame}
                          onToggleSquad={onToggleCommitteeSquad}
                          sportContexts={committeeSportContexts}
                          theme={theme}
                        />
                      ) : (
                        <Text
                          className="text-lg leading-5"
                          style={{ color: theme.textMuted }}
                          {...hookProps('notifications-modal-text-committee-no-squad')}
                        >
                          Nenhuma modalidade/categoria ativa está configurada para este time.
                        </Text>
                      )}
                    </View>
                  ) : null}
                </ApprovalToggleRow>
                <ApprovalToggleRow
                  hookId="notifications-modal-toggle-director"
                  label="Diretoria"
                  onValueChange={(value) => onToggleRole('director', value)}
                  theme={theme}
                  value={approvalToggles.director}
                />
                <ApprovalToggleRow
                  hookId="notifications-modal-toggle-president"
                  label="Presidência"
                  onValueChange={(value) => onToggleRole('president', value)}
                  theme={theme}
                  value={approvalToggles.president}
                />
              </View>
            </View>
            )}
          </View>
        </View>

        <View className="gap-3 px-4 pb-4" {...hookProps('notifications-modal-actions')}>
          {isResolved ? (
            <Pressable
              accessibilityRole="button"
              className="min-h-[52px] items-center justify-center rounded-lg px-4"
              onPress={onClose}
              style={{ backgroundColor: theme.accentPrimary }}
              {...hookProps('notifications-modal-button-close-primary')}
            >
              <Text className="text-xl font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
                Fechar
              </Text>
            </Pressable>
          ) : (
          <View className="flex-row gap-3">
            
            <Pressable
              accessibilityRole="button"
              className="min-h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-lg border px-4"
              disabled={isSubmitting}
              onPress={onReject}
              style={{ borderColor: theme.borderDefault, opacity: isSubmitting ? 0.4 : 1 }}
              {...hookProps('notifications-modal-button-dismiss')}
            >
              <Ionicons name="close" size={20} color={theme.textMuted} />
              <Text className="text-xl font-bold leading-6" style={{ color: theme.textMuted }}>
                Dispensar
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              className="min-h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-lg px-4"
              disabled={isApproveDisabled}
              onPress={onApprove}
              style={{
                backgroundColor: theme.accentPrimary,
                opacity: isApproveDisabled ? 0.4 : 1,
              }}
              {...hookProps('notifications-modal-button-approve')}
            >
              <Ionicons name="checkmark" size={20} color={theme.accentOnPrimary} />
              <Text className="text-xl font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
                Aprovar
              </Text>
            </Pressable>
          </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function buildJoinRequestResolutionText(item: TeamJoinRequestCreatedNotification) {
  const decision = item.requestStatus === 'APPROVED' ? 'aprovada' : 'rejeitada';
  const responderName = item.responderName ?? 'um gestor';
  const respondedAt = item.respondedAt ? ` em ${formatJoinRequestResolutionTimestamp(item.respondedAt)}` : '';

  return `A solicitação de ${item.applicantName} foi ${decision} por ${responderName}${respondedAt}.`;
}

function formatJoinRequestResolutionTimestamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()} às ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function ApprovalToggleRow({
  children,
  description,
  hookId,
  label,
  onValueChange,
  theme,
  value,
}: {
  children?: React.ReactNode;
  description?: string;
  hookId: string;
  label: string;
  onValueChange: (value: boolean) => void;
  theme: TeamExperienceTheme;
  value: boolean;
}) {
  return (
    <View
      className="gap-3 rounded-lg border px-4 py-3"
      style={{ backgroundColor: theme.surfaceBase, borderColor: value ? theme.accentPrimary : theme.borderDefault }}
      {...hookProps(hookId)}
    >
      <View className="flex-row items-center gap-3">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-xl font-bold leading-6" style={{ color: theme.textPrimary }}>
            {label}
          </Text>
          {description ? (
            <Text className="text-lg leading-5" style={{ color: theme.textMuted }}>
              {description}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: value }}
          className="h-[32px] w-[54px] justify-center rounded-full px-[3px]"
          onPress={() => onValueChange(!value)}
          style={{ backgroundColor: theme.borderDefault }}
        >
          <View
            className="h-[26px] w-[26px] rounded-full"
            style={{
              alignSelf: value ? 'flex-end' : 'flex-start',
              backgroundColor: value ? theme.accentPrimary : theme.textMuted,
            }}
          />
        </Pressable>
      </View>

      {children ? <View {...hookProps(`${hookId}-content`)}>{children}</View> : null}
    </View>
  );
}
