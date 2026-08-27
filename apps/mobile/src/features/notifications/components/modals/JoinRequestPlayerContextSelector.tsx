import { Pressable, Text, TextInput, View } from 'react-native';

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
import type {
  ApprovalPlayerFrameChoice,
  ApprovalPlayerSportContext,
} from './teamJoinRequestApproval';

type JoinRequestPlayerContextSelectorProps = {
  activeModality: SportModality | null;
  availableSquads: TeamSquad[];
  frameCounts: ModalityFrameCounts;
  hookId?: string;
  onChangeJerseyNumber: (squad: TeamSquad, value: string) => void;
  onSelectFrameType: (squad: TeamSquad, frameType: ApprovalPlayerFrameChoice) => void;
  onSelectModality: (modality: SportModality) => void;
  sportContexts: Partial<Record<string, ApprovalPlayerSportContext>>;
  theme: TeamExperienceTheme;
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function JoinRequestPlayerContextSelector({
  activeModality,
  availableSquads,
  frameCounts,
  hookId = 'notifications-modal-player-context-selector',
  onChangeJerseyNumber,
  onSelectFrameType,
  onSelectModality,
  sportContexts,
  theme,
}: JoinRequestPlayerContextSelectorProps) {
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
      <View className="gap-2 max-w-3xl" {...hookProps('notifications-modal-container-player-modalities')}>
        <Text className="text-lg font-bold leading-5" style={{ color: theme.accentPrimary }} {...hookProps('notifications-modal-text-player-modalities-label')}>
          Modalidade
        </Text>

        <View className="flex-row flex-wrap items-start gap-2" {...hookProps('notifications-modal-container-player-modality-options')}>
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
                {...hookProps(`notifications-modal-button-player-modality-${modality.toLowerCase()}`)}
              >
                <Text className="text-lg font-bold leading-4" style={{ color: isSelected ? theme.accentPrimary : theme.textPrimary }}>
                  {getModalityLabel(modality)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {selectedModality ? (
          <View className="gap-2" {...hookProps(`notifications-modal-container-player-${selectedModality.toLowerCase()}-squads`)}>
            <Text className="text-sm uppercase mt-2 leading-3" style={{ color: theme.textMuted }}>
              Categoria e quadro
            </Text>

            <View className="gap-2">
              {selectedModalitySquads.map((squad) => {
                const sportContext = sportContexts[squad.id];
                const frameCount = frameCounts[squad.modality] ?? 1;
                const frameOptions = getApprovalFrameOptions(frameCount);

                return (
                  <View
                    className="gap-2 rounded-xl border px-3 py-2"
                    key={squad.id}
                    style={{
                      backgroundColor: sportContext ? `${theme.accentPrimary}10` : theme.surfaceBase,
                      borderColor: sportContext ? theme.accentPrimary : theme.borderDefault,
                    }}
                    {...hookProps(`notifications-modal-container-player-squad-${squad.id}`)}
                  >
                    <Text className="text-lg font-bold leading-4" style={{ color: sportContext ? theme.accentPrimary : theme.textPrimary }}>
                      {getAgeCategoryLabel(squad.age_category)}
                    </Text>

                    <View className="flex-row" {...hookProps(`notifications-modal-container-player-squad-${squad.id}-frame-options`)}>
                      {frameOptions.map((option, index) => {
                        const isFrameSelected =
                          option.frameType === 'NONE'
                            ? !sportContext
                            : sportContext?.frameType === option.frameType;
                        const frameShapeClass = getApprovalFrameOptionShapeClass(index, frameOptions.length);

                        return (
                          <Pressable
                            accessibilityRole="button"
                            className={`${frameShapeClass} min-h-[28px] flex-1 items-center justify-center border px-2 py-1`}
                            key={option.frameType}
                            onPress={() => onSelectFrameType(squad, option.frameType)}
                            style={{
                              backgroundColor: isFrameSelected ? `${theme.accentPrimary}22` : theme.surfaceBase,
                              borderColor: isFrameSelected ? theme.accentPrimary : theme.borderDefault,
                            }}
                            {...hookProps(`notifications-modal-button-player-squad-${squad.id}-${option.frameType.toLowerCase()}`)}
                          >
                            <Text className="text-lg leading-4" style={{ color: isFrameSelected ? theme.accentPrimary : theme.textPrimary }}>
                              {option.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <Text className="text-center text-sm leading-3" style={{ color: theme.textMuted }} {...hookProps(`notifications-modal-text-player-squad-${squad.id}-frame-label`)}>
                      Quadro
                    </Text>

                    {sportContext ? (
                      <View className="gap-2" {...hookProps(`notifications-modal-container-player-squad-${squad.id}-jersey-number`)}>
                        <Text className="text-sm font-bold uppercase leading-3" style={{ color: theme.accentPrimary }}>
                          Camisa
                        </Text>
                        <TextInput
                          className="min-h-[42px] w-[88px] rounded-lg border px-3 text-lg"
                          keyboardType="number-pad"
                          onChangeText={(value) => onChangeJerseyNumber(squad, value.replace(/[^0-9]/g, ''))}
                          placeholder="10"
                          placeholderTextColor={theme.textMuted}
                          style={{
                            backgroundColor: theme.surfaceBase,
                            borderColor: theme.borderDefault,
                            borderWidth: 1,
                            color: theme.textPrimary,
                          }}
                          value={sportContext.jerseyNumber ?? ''}
                          {...hookProps(`notifications-modal-input-player-squad-${squad.id}-jersey-number`)}
                        />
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

function getApprovalFrameOptions(frameCount: number): Array<{ frameType: ApprovalPlayerFrameChoice; label: string }> {
  if (frameCount > 1) {
    return [
      { frameType: 'NONE', label: 'Nenhum' },
      { frameType: 'FIRST_FRAME', label: '1' },
      { frameType: 'SECOND_FRAME', label: '2' },
    ];
  }

  return [
    { frameType: 'NONE', label: 'Nenhum' },
    { frameType: 'UNASSIGNED', label: '1' },
  ];
}

function getApprovalFrameOptionShapeClass(index: number, total: number) {
  if (total <= 1) {
    return 'rounded-md';
  }

  if (index === 0) {
    return 'rounded-tl-md rounded-bl-md';
  }

  if (index === total - 1) {
    return 'rounded-tr-md rounded-br-md';
  }

  return '';
}
