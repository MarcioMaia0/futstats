import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import {
  getAgeCategoryLabel,
  getModalityLabel,
} from '../../../teams/config/teamOptions';
import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import type {
  ModalityFrameCounts,
  SportModality,
  TeamSquad,
} from '../../../teams/services/teamService';
import type { ApprovalStaffFrameType, ApprovalStaffSportContext } from './teamJoinRequestApproval';

type JoinRequestStaffContextSelectorProps = {
  activeModality: SportModality | null;
  availableSquads: TeamSquad[];
  frameCounts: ModalityFrameCounts;
  hookId?: string;
  onSelectModality: (modality: SportModality) => void;
  onToggleSquad: (squad: TeamSquad) => void;
  onToggleHeadCoachFrame: (squad: TeamSquad, frameType: ApprovalStaffFrameType) => void;
  sportContexts: Partial<Record<string, ApprovalStaffSportContext>>;
  theme: TeamExperienceTheme;
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function JoinRequestStaffContextSelector({
  activeModality,
  availableSquads,
  frameCounts,
  hookId = 'notifications-modal-staff-context-selector',
  onSelectModality,
  onToggleHeadCoachFrame,
  onToggleSquad,
  sportContexts,
  theme,
}: JoinRequestStaffContextSelectorProps) {
  const visibleModalities = normalizeApprovalModalities(availableSquads.map((squad) => squad.modality));
  const selectedModality = activeModality && visibleModalities.includes(activeModality) ? activeModality : visibleModalities[0] ?? null;
  const selectedModalitySquads = selectedModality
    ? availableSquads.filter((squad) => squad.modality === selectedModality)
    : [];

  if (!visibleModalities.length) {
    return null;
  }

  return (
    <View {...hookProps(hookId)}>
      <View className="gap-2 max-w-3xl" {...hookProps(`${hookId}-container`)}>
        <Text className="text-lg font-bold leading-5" style={{ color: theme.accentPrimary }} {...hookProps(`${hookId}-modalities-label`)}>
          Modalidade
        </Text>

        <View className="flex-row flex-wrap items-start gap-2" {...hookProps(`${hookId}-modality-options`)}>
          {visibleModalities.map((modality) => {
            const isSelected = selectedModality === modality;

            return (
              <Pressable
                accessibilityRole="button"
                className="min-h-[38px] min-w-[88px] flex-1 items-center justify-center rounded-lg border px-3 py-2"
                key={modality}
                onPress={() => onSelectModality(modality)}
                style={{
                  backgroundColor: isSelected ? `${theme.accentPrimary}22` : theme.surfaceBase,
                  borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                }}
                {...hookProps(`${hookId}-button-modality-${modality.toLowerCase()}`)}
              >
                <Text className="text-lg font-bold leading-4" style={{ color: isSelected ? theme.accentPrimary : theme.textPrimary }}>
                  {getModalityLabel(modality)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {selectedModality ? (
          <View className="gap-2" {...hookProps(`${hookId}-${selectedModality.toLowerCase()}-squads`)}>
            <Text className="text-sm mt-2 uppercase leading-3" style={{ color: theme.textMuted }}>
              Categoria
            </Text>

            <View className="gap-2">
              {selectedModalitySquads.map((squad) => {
                const isSelected = Boolean(sportContexts[squad.id]);

                return (
                  <View
                    className="gap-3 rounded-lg border px-3 py-2"
                    key={squad.id}
                    style={{
                      backgroundColor: isSelected ? `${theme.accentPrimary}10` : theme.surfaceBase,
                      borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                    }}
                    {...hookProps(`${hookId}-container-squad-${squad.id}`)}
                  >
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isSelected }}
                      className="min-h-[34px] flex-row items-center justify-between gap-3"
                      onPress={() => onToggleSquad(squad)}
                      {...hookProps(`${hookId}-button-squad-${squad.id}`)}
                    >
                      <Text className="min-w-0 flex-1 text-lg font-bold leading-4" style={{ color: isSelected ? theme.accentPrimary : theme.textPrimary }}>
                        {getAgeCategoryLabel(squad.age_category)}
                      </Text>
                      <View
                        className="h-[22px] w-[22px] items-center justify-center rounded-full border"
                        style={{
                          backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceBase,
                          borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                        }}
                      >
                        {isSelected ? (
                          <Ionicons color={theme.accentOnPrimary} name="checkmark" size={14} />
                        ) : null}
                      </View>
                    </Pressable>

                    {isSelected ? (
                      <View className="gap-2" {...hookProps(`${hookId}-container-squad-${squad.id}-frames`)}>
                        <Text className="text-sm uppercase leading-3" style={{ color: theme.textMuted }}>
                          Quadro
                        </Text>
                        {getStaffFrameOptions(frameCounts[squad.modality] ?? 1).map((frameOption) => {
                          const isHeadCoach = Boolean(sportContexts[squad.id]?.headCoachFrameTypes?.includes(frameOption.value));

                          return (
                            <View
                              className="min-h-[40px] flex-row items-center justify-between gap-3 rounded-lg border px-3 py-2"
                              key={frameOption.value}
                              style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
                              {...hookProps(`${hookId}-container-squad-${squad.id}-frame-${frameOption.value.toLowerCase()}`)}
                            >
                              <Text className="text-base font-bold leading-5" style={{ color: theme.textPrimary }}>
                                {frameOption.label}
                              </Text>
                              <View className="flex-row items-center gap-2">
                                <Text className="text-base font-bold leading-5" style={{ color: isHeadCoach ? theme.accentPrimary : theme.textMuted }}>
                                  Técnico
                                </Text>
                                <Pressable
                                  accessibilityRole="switch"
                                  accessibilityState={{ checked: isHeadCoach }}
                                  className="h-[28px] w-[48px] justify-center rounded-full px-[3px]"
                                  onPress={() => onToggleHeadCoachFrame(squad, frameOption.value)}
                                  style={{ backgroundColor: isHeadCoach ? `${theme.accentPrimary}55` : theme.borderDefault }}
                                  {...hookProps(`${hookId}-switch-squad-${squad.id}-head-coach-${frameOption.value.toLowerCase()}`)}
                                >
                                  <View
                                    className="h-[22px] w-[22px] rounded-full"
                                    style={{
                                      alignSelf: isHeadCoach ? 'flex-end' : 'flex-start',
                                      backgroundColor: isHeadCoach ? theme.accentPrimary : theme.textMuted,
                                    }}
                                  />
                                </Pressable>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function normalizeApprovalModalities(modalities: SportModality[]) {
  return Array.from(new Set(modalities));
}

function getStaffFrameOptions(frameCount: number): Array<{ label: string; value: ApprovalStaffFrameType }> {
  if (frameCount > 1) {
    return [
      { label: '1º quadro', value: 'FIRST_FRAME' },
      { label: '2º quadro', value: 'SECOND_FRAME' },
    ];
  }

  return [{ label: 'Quadro único', value: 'FIRST_FRAME' }];
}
