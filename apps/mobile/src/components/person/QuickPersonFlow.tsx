import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';

import {
  getModalityLabel,
  getModalityPositionOptions,
  type ModalityPositionCode,
} from '../../config/modalityPositions';
import { isBinaryPersonGender, PERSON_GENDER_OPTIONS, type PersonGender } from '../../config/personGender';
import { createTemporaryImageUpload } from '../../features/media/services/temporaryUploadService';
import type { ModalityFrameCounts, SportModality, TeamSquad } from '../../features/teams/services/teamService';
import type { TeamRosterRole } from '../../features/teams/services/teamRosterService';
import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';
import { OptionSelectField, type OptionSelectItem } from '../inputs/OptionSelectField';
import { ThemeToggle } from '../inputs/ThemeToggle';
import { ImagePreviewCard } from '../media/ImagePreviewCard';
import { StepNavigationContainer } from '../navigation/StepNavigationContainer';

export type QuickPersonMode = 'match' | 'roster';

export type QuickPersonDominantFoot = 'RIGHT' | 'LEFT' | 'BOTH' | null;
export type QuickPersonDefaultFrameType = 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME';

export type QuickPersonSportContext = {
  frameType: QuickPersonDefaultFrameType;
  positionCodes: ModalityPositionCode[];
  squadIds: string[];
};

export type QuickPersonDraft = {
  addAsCommittee: boolean;
  addAsDirector: boolean;
  addAsPlayer: boolean;
  addAsPresident: boolean;
  avatarUploadToken: string | null;
  avatarUrl: string | null;
  dominantFoot: QuickPersonDominantFoot;
  fullName: string;
  gender: PersonGender | null;
  isGuestForCurrentMatch: boolean;
  modality: SportModality | null;
  nickname: string;
  positionCodes: ModalityPositionCode[];
  shirtNumber: string;
  sportContexts: Partial<Record<SportModality, QuickPersonSportContext>>;
};

export const INITIAL_QUICK_PERSON_DRAFT: QuickPersonDraft = {
  addAsCommittee: false,
  addAsDirector: false,
  addAsPlayer: false,
  addAsPresident: false,
  avatarUploadToken: null,
  avatarUrl: null,
  dominantFoot: null,
  fullName: '',
  gender: null,
  isGuestForCurrentMatch: false,
  modality: null,
  nickname: '',
  positionCodes: [],
  shirtNumber: '',
  sportContexts: {},
};

type QuickPersonFlowProps = {
  availableModalityFrameCounts?: ModalityFrameCounts;
  availableModalities?: SportModality[];
  availablePlayerSquads?: TeamSquad[];
  canAssignLeadershipRoles?: boolean;
  initialDraft?: QuickPersonDraft;
  mode: QuickPersonMode;
  onCancel: () => void;
  onSubmit: (draft: QuickPersonDraft) => void;
  theme: TeamExperienceTheme;
};

const DOMINANT_FOOT_OPTIONS: Array<{ label: string; value: QuickPersonDominantFoot }> = [
  { label: 'Destro', value: 'RIGHT' },
  { label: 'Canhoto', value: 'LEFT' },
  { label: 'Ambidestro', value: 'BOTH' },
];

export function buildRosterRolesFromQuickPersonDraft(draft: QuickPersonDraft): TeamRosterRole[] {
  const nextRoles: TeamRosterRole[] = [];

  if (draft.addAsPlayer) {
    nextRoles.push('PLAYER');
  }

  if (draft.addAsCommittee) {
    nextRoles.push('COMMITTEE');
  }

  if (draft.addAsDirector) {
    nextRoles.push('DIRECTOR');
  }

  if (draft.addAsPresident) {
    nextRoles.push('PRESIDENT');
  }

  return nextRoles;
}

export function QuickPersonFlow({
  availableModalityFrameCounts = {},
  availableModalities = ['FUTSAL'] as SportModality[],
  availablePlayerSquads = [],
  canAssignLeadershipRoles = false,
  initialDraft = INITIAL_QUICK_PERSON_DRAFT,
  mode,
  onCancel,
  onSubmit,
  theme,
}: QuickPersonFlowProps) {
  const sanitizedModalities = useMemo(() => {
    const uniqueValues = Array.from(new Set(availableModalities));
    return uniqueValues.length ? uniqueValues : (['FUTSAL'] as SportModality[]);
  }, [availableModalities]);
  const initialSportContextFields = useMemo(
    () => syncLegacySportFields(buildInitialSportContexts(initialDraft, sanitizedModalities, availableModalityFrameCounts)),
    [availableModalityFrameCounts, initialDraft, sanitizedModalities],
  );
  const [currentStep, setCurrentStep] = useState(0);
  const [draft, setDraft] = useState<QuickPersonDraft>({
    ...INITIAL_QUICK_PERSON_DRAFT,
    ...initialDraft,
    ...initialSportContextFields,
  });
  const [activeSportModality, setActiveSportModality] = useState<SportModality>(
    initialSportContextFields.modality ?? sanitizedModalities[0] ?? 'FUTSAL',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAvatarUploading, setIsAvatarUploading] = useState(false);
  const [isPlayerGenderRequiredModalOpen, setIsPlayerGenderRequiredModalOpen] = useState(false);

  const availableModalitiesForGender = useMemo(() => {
    if (!isBinaryPersonGender(draft.gender)) {
      return draft.addAsPlayer ? [] : sanitizedModalities;
    }

    if (!availablePlayerSquads.length) {
      return sanitizedModalities;
    }

    return sanitizedModalities.filter((modality) =>
      availablePlayerSquads.some(
        (squad) => squad.status === 'ACTIVE' && squad.modality === modality && squad.gender_category === draft.gender,
      ),
    );
  }, [availablePlayerSquads, draft.addAsPlayer, draft.gender, sanitizedModalities]);

  useEffect(() => {
    if (!draft.addAsPlayer) {
      return;
    }

    if (!availableModalitiesForGender.length) {
      setDraft((current) => ({ ...current, ...syncLegacySportFields({}) }));
      return;
    }

    setActiveSportModality((current) =>
      availableModalitiesForGender.includes(current) ? current : availableModalitiesForGender[0],
    );

    setDraft((current) => {
      let didChangeSportContexts = false;
      const nextSportContexts: Partial<Record<SportModality, QuickPersonSportContext>> = {};

      for (const [modalityKey, sportContext] of Object.entries(current.sportContexts)) {
        const modality = modalityKey as SportModality;

        if (!availableModalitiesForGender.includes(modality)) {
          didChangeSportContexts = true;
          continue;
        }

        const squadIds = getDefaultSquadIdsForModality(modality, current.gender, availablePlayerSquads);

        if (!areStringArraysEqual(sportContext.squadIds, squadIds)) {
          didChangeSportContexts = true;
        }

        nextSportContexts[modality] = {
          ...sportContext,
          squadIds,
        };
      }

      if (!didChangeSportContexts) {
        return current;
      }

      return {
        ...current,
        ...syncLegacySportFields(nextSportContexts),
      };
    });
  }, [availableModalitiesForGender, availablePlayerSquads, draft.addAsPlayer]);

  const totalSteps = 3;
  const titleByStep = useMemo(
    () => ['Identidade da pessoa', 'Vínculo com o time', 'Contexto esportivo'][currentStep] ?? 'Cadastro rápido',
    [currentStep],
  );
  function hookProps(id: string) {
    return {
      nativeID: id,
      testID: id,
    };
  }

  function updateDraft<K extends keyof QuickPersonDraft>(key: K, value: QuickPersonDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function validateStep(stepIndex: number) {
    if (stepIndex === 0 && !draft.fullName.trim() && !draft.nickname.trim()) {
      return 'Preencha ao menos nome ou apelido para continuar.';
    }

    if (stepIndex === 2 && mode === 'match' && draft.addAsPlayer && !draft.shirtNumber.trim()) {
      return 'Informe o número da camisa para usar esse cadastro na beira da quadra.';
    }

    if (stepIndex === 2 && draft.addAsPlayer && !isBinaryPersonGender(draft.gender)) {
      return 'Para cadastrar como jogador, informe Masculino ou Feminino no gênero da pessoa.';
    }

    return null;
  }

  function handleNextStep() {
    const stepError = validateStep(currentStep);

    if (stepError) {
      setErrorMessage(stepError);
      return;
    }

    setErrorMessage(null);
    setCurrentStep((value) => Math.min(value + 1, totalSteps - 1));
  }

  function handlePreviousStep() {
    setErrorMessage(null);

    if (currentStep === 0) {
      onCancel();
      return;
    }

    setCurrentStep((value) => Math.max(value - 1, 0));
  }

  function handleSubmit() {
    const stepError = validateStep(currentStep);

    if (stepError) {
      setErrorMessage(stepError);
      return;
    }

    setErrorMessage(null);
    onSubmit(draft);
  }

  function handleTogglePlayer(value: boolean) {
    if (value && !isBinaryPersonGender(draft.gender)) {
      setIsPlayerGenderRequiredModalOpen(true);
      return;
    }

    setDraft((current) => {
      if (!value) {
        return {
          ...current,
          addAsPlayer: false,
          dominantFoot: null,
          isGuestForCurrentMatch: false,
          modality: null,
          positionCodes: [],
          shirtNumber: '',
          sportContexts: {},
        };
      }

      setActiveSportModality((currentActive) =>
        availableModalitiesForGender.includes(currentActive)
          ? currentActive
          : availableModalitiesForGender[0] ?? sanitizedModalities[0],
      );

      return {
        ...current,
        addAsPlayer: true,
      };
    });
  }

  function handleToggleCommittee(value: boolean) {
    setDraft((current) => ({
      ...current,
      addAsCommittee: value,
    }));
  }

  function handleToggleDirector(value: boolean) {
    setDraft((current) => ({
      ...current,
      addAsDirector: value,
      addAsPresident: value ? false : current.addAsPresident,
    }));
  }

  function handleTogglePresident(value: boolean) {
    setDraft((current) => ({
      ...current,
      addAsDirector: value ? false : current.addAsDirector,
      addAsPresident: value,
    }));
  }

  function handleToggleGuest(value: boolean) {
    setDraft((current) => ({
      ...current,
      addAsCommittee: value ? false : current.addAsCommittee,
      addAsDirector: value ? false : current.addAsDirector,
      addAsPresident: value ? false : current.addAsPresident,
      isGuestForCurrentMatch: value,
    }));
  }

  function handleSelectSportModality(modality: SportModality) {
    setActiveSportModality(modality);
  }

  function handleSelectSportContextFrameType(modality: SportModality, frameType: QuickPersonDefaultFrameType) {
    setDraft((current) => {
      const currentContext = current.sportContexts[modality] ?? {
        frameType: 'UNASSIGNED' as QuickPersonDefaultFrameType,
        positionCodes: [],
        squadIds: getDefaultSquadIdsForModality(modality, current.gender, availablePlayerSquads),
      };

      return {
        ...current,
        ...syncLegacySportFields({
          ...current.sportContexts,
          [modality]: {
            ...currentContext,
            frameType,
          },
        }),
      };
    });
  }

  function handleChangeSportContextPositions(modality: SportModality, positionCodes: ModalityPositionCode[]) {
    setDraft((current) => {
      const currentContext = current.sportContexts[modality] ?? (
        positionCodes.length
          ? {
              frameType: getDefaultFrameTypeForModality(modality, availableModalityFrameCounts),
              positionCodes: [],
              squadIds: getDefaultSquadIdsForModality(modality, current.gender, availablePlayerSquads),
            }
          : null
      );

      if (!currentContext) {
        return current;
      }

      return {
        ...current,
        ...syncLegacySportFields({
          ...current.sportContexts,
          [modality]: {
            ...currentContext,
            positionCodes,
          },
        }),
      };
    });
  }

  function handleClearSportContext(modality: SportModality) {
    setDraft((current) => {
      const nextSportContexts = { ...current.sportContexts };
      delete nextSportContexts[modality];

      return {
        ...current,
        ...syncLegacySportFields(nextSportContexts),
      };
    });
  }

  async function handlePickImageFromLibrary() {
    setErrorMessage(null);

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      setErrorMessage('Permissão para galeria não foi concedida.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [1, 1],
      base64: true,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    await handleTemporaryAvatarUpload(result.assets[0], 'gallery');
  }

  async function handlePickImageFromCamera() {
    setErrorMessage(null);

    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (!permissionResult.granted) {
      setErrorMessage('Permissão para câmera não foi concedida.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      base64: true,
      cameraType: ImagePicker.CameraType.front,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    await handleTemporaryAvatarUpload(result.assets[0], 'camera');
  }

  async function handleTemporaryAvatarUpload(
    asset: ImagePicker.ImagePickerAsset,
    source: 'camera' | 'gallery',
  ) {
    if (!asset.base64 || !asset.mimeType) {
      setErrorMessage('Não foi possível preparar a imagem agora.');
      return;
    }

    setIsAvatarUploading(true);

    try {
      const dataUrl = `data:${asset.mimeType};base64,${asset.base64}`;
      const byteSize =
        typeof asset.fileSize === 'number'
          ? asset.fileSize
          : Math.ceil((asset.base64.length * 3) / 4);

      const uploadResult = await createTemporaryImageUpload({
        byteSize,
        dataUrl,
        domain: 'IDENTITY',
        metadata: {
          assetHeight: asset.height,
          assetName: asset.fileName ?? null,
          assetWidth: asset.width,
          source,
        },
        mimeType: asset.mimeType,
        purpose: 'USER_AVATAR',
      });

      setDraft((current) => ({
        ...current,
        avatarUploadToken: uploadResult.uploadToken,
        avatarUrl: uploadResult.publicUrl,
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível enviar a foto agora.';
      setErrorMessage(message);
    } finally {
      setIsAvatarUploading(false);
    }
  }

  return (
    <>
      <View className="w-full gap-4" {...hookProps('quick-person-flow-container-main')}>
        <StepNavigationContainer currentStep={currentStep} totalSteps={totalSteps} style={{ width: '100%' }}>
          <View className="flex-row items-start justify-between" {...hookProps('quick-person-flow-container-header')}>
            <View className="min-w-0 flex-1 pr-3">
              <Text
                className="font-slab text-4xl uppercase"
                style={{ color: theme.accentPrimary }}
                {...hookProps('quick-person-flow-text-title')}
              >
                Cadastro rápido
              </Text>
              <Text
                className="pt-1 text-xl leading-5"
                style={{ color: theme.textMuted }}
                {...hookProps('quick-person-flow-text-subtitle')}
              >
                {titleByStep}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              className="h-[42px] w-[42px] items-center justify-center rounded-full"
              onPress={onCancel}
              {...hookProps('quick-person-flow-button-close')}
            >
              <Ionicons color={theme.textMuted} name="close" size={18} />
            </Pressable>
          </View>

          <View className="gap-4 py-4" {...hookProps(`quick-person-flow-step-${currentStep}`)}>
            {currentStep === 0 ? (
              <View className="gap-4" {...hookProps('quick-person-flow-container-step-identity')}>
                <ImagePreviewCard
                  entityType="person"
                  hookId="quick-person-flow-avatar-preview"
                  imageUri={draft.avatarUrl}
                  isUploading={isAvatarUploading}
                  onPickFromCamera={() => void handlePickImageFromCamera()}
                  onPickFromLibrary={() => void handlePickImageFromLibrary()}
                  theme={theme}
                  title=""
                />

                <WizardField
                  hookId="quick-person-flow-field-full-name"
                  label="Nome completo"
                  onChangeText={(value) => updateDraft('fullName', value)}
                  placeholder="Ex.: Eduardo Lima"
                  theme={theme}
                  value={draft.fullName}
                />

                <WizardField
                  hookId="quick-person-flow-field-nickname"
                  label="Apelido"
                  onChangeText={(value) => updateDraft('nickname', value)}
                  placeholder="Ex.: Dudu"
                  theme={theme}
                  value={draft.nickname}
                />

                <OptionSelectField
                  label="Gênero"
                  modalTitle="Gênero da pessoa"
                  onChange={(value) => updateDraft('gender', value[0] ?? null)}
                  options={PERSON_GENDER_OPTIONS}
                  placeholder="Selecionar gênero"
                  searchPlaceholder="Buscar gênero"
                  searchEnabled={false}
                  selectionMode="single"
                  theme={theme}
                  value={draft.gender ? [draft.gender] : []}
                  {...hookProps('quick-person-flow-select-person-gender')}
                />
              </View>
            ) : null}

            {currentStep === 1 ? (
              <View className="gap-3" {...hookProps('quick-person-flow-container-step-membership')}>
                <WizardToggleRow
                  hookId="quick-person-flow-toggle-player"
                  label="Jogador"
                  onValueChange={handleTogglePlayer}
                  theme={theme}
                  value={draft.addAsPlayer}
                />
                <WizardToggleRow
                  hookId="quick-person-flow-toggle-committee"
                  label="Comissão"
                  onValueChange={handleToggleCommittee}
                  theme={theme}
                  value={draft.addAsCommittee}
                />

                {canAssignLeadershipRoles ? (
                  <>
                    <WizardToggleRow
                      hookId="quick-person-flow-toggle-director"
                      label="Diretoria"
                      onValueChange={handleToggleDirector}
                      theme={theme}
                      value={draft.addAsDirector}
                    />
                    <WizardToggleRow
                      hookId="quick-person-flow-toggle-president"
                      label="Presidência"
                      onValueChange={handleTogglePresident}
                      theme={theme}
                      value={draft.addAsPresident}
                    />
                  </>
                ) : null}
              </View>
            ) : null}

            {currentStep === 2 ? (
              <View className="gap-3" {...hookProps('quick-person-flow-container-step-sports')}>
                {mode === 'match' ? (
                  <WizardToggleRow
                    description="Use quando esse cadastro já precisa entrar na partida atual."
                    hookId="quick-person-flow-toggle-guest-match"
                    label="Usar na partida atual"
                    onValueChange={handleToggleGuest}
                    theme={theme}
                    value={draft.isGuestForCurrentMatch}
                  />
                ) : null}

                {draft.addAsPlayer ? (
                  <>
                    <View className="flex-row gap-3" {...hookProps('quick-person-flow-container-sports-row')}>
                      <View className="w-[96px]">
                        <WizardField
                          hookId="quick-person-flow-field-shirt-number"
                          keyboardType="number-pad"
                          label="Camisa"
                          onChangeText={(value) => updateDraft('shirtNumber', value.replace(/[^0-9]/g, ''))}
                          placeholder="10"
                          theme={theme}
                          value={draft.shirtNumber}
                        />
                      </View>
                    </View>

                    <View className="gap-2" {...hookProps('quick-person-flow-container-modality')}>
                      <Text className="text-lg font-bold leading-5" style={{ color: theme.accentPrimary }}>
                        Modalidade
                      </Text>

                      {availableModalitiesForGender.length ? (
                        <View className="flex-row flex-wrap items-start gap-2 w-full max-w-xl" {...hookProps('quick-person-flow-container-modality-options')}>
                          {availableModalitiesForGender.map((modality) => {
                            const isSelected = Boolean(draft.sportContexts[modality]);
                            const isActive = activeSportModality === modality;
                            const sportContext = draft.sportContexts[modality];
                            const frameCount = availableModalityFrameCounts[modality] ?? 1;

                            return (
                              <View
                                key={modality}
                                className="min-w-[100px] flex-1 gap-1"
                                {...hookProps(`quick-person-flow-container-modality-${modality.toLowerCase()}`)}
                              >
                                <Pressable
                                  accessibilityRole="button"
                                  className="min-h-[42px] w-full flex-row items-center justify-center gap-2 rounded-lg border px-4 py-2"
                                  onPress={() => handleSelectSportModality(modality)}
                                  style={{
                                    backgroundColor: isSelected ? `${theme.accentPrimary}22` : theme.surfaceBase,
                                    borderColor: isActive || isSelected ? theme.accentPrimary : theme.borderDefault,
                                  }}
                                  {...hookProps(`quick-person-flow-button-modality-${modality.toLowerCase()}`)}
                                >
                                  <Text className="text-lg text-center" style={{ color: isSelected ? theme.accentPrimary : theme.textPrimary }}>
                                    {getModalityLabel(modality)}
                                  </Text>
                                  {isSelected ? (
                                    <Ionicons
                                      color={theme.accentPrimary}
                                      name="checkmark-circle"
                                      size={16}
                                      {...hookProps(`quick-person-flow-icon-modality-${modality.toLowerCase()}-configured`)}
                                    />
                                  ) : null}
                                </Pressable>

                                {isActive && frameCount > 1 ? (
                                  <View className="gap-1" {...hookProps(`quick-person-flow-container-modality-${modality.toLowerCase()}-frame-count`)}>
                                    <View className="flex-row" {...hookProps(`quick-person-flow-container-modality-${modality.toLowerCase()}-frame-options`)}>
                                      {([
                                        { frameType: 'FIRST_FRAME' as const, label: '1' },
                                        { frameType: 'SECOND_FRAME' as const, label: '2' },
                                      ]).map((option) => {
                                        const isFrameSelected = sportContext?.frameType === option.frameType;
                                        const frameCountShapeClass =
                                          option.frameType === 'FIRST_FRAME'
                                            ? 'rounded-tl-lg rounded-bl-lg'
                                            : 'rounded-tr-lg rounded-br-lg';

                                        return (
                                          <Pressable
                                            key={option.frameType}
                                            accessibilityRole="button"
                                            className={`${frameCountShapeClass} min-h-[28px] flex-1 items-center justify-center border px-3 py-1`}
                                            onPress={() => handleSelectSportContextFrameType(modality, option.frameType)}
                                            style={{
                                              backgroundColor: isFrameSelected ? `${theme.accentPrimary}22` : theme.surfaceBase,
                                              borderColor: isFrameSelected ? theme.accentPrimary : theme.borderDefault,
                                            }}
                                            {...hookProps(`quick-person-flow-button-modality-${modality.toLowerCase()}-${option.frameType.toLowerCase()}`)}
                                          >
                                            <Text
                                              className="text-lg font-bold leading-5"
                                              style={{ color: isFrameSelected ? theme.accentPrimary : theme.textPrimary }}
                                            >
                                              {option.label}
                                            </Text>
                                          </Pressable>
                                        );
                                      })}
                                    </View>

                                    <Text
                                      className="text-center text-sm font-bold leading-4"
                                      style={{ color: theme.textMuted }}
                                      {...hookProps(`quick-person-flow-text-modality-${modality.toLowerCase()}-frame-label`)}
                                    >
                                      Quadro
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            );
                          })}
                        </View>
                      ) : (
                        <Text className="text-lg leading-6" style={{ color: theme.textMuted }} {...hookProps('quick-person-flow-text-no-compatible-modalities')}>
                          Não há modalidades compatíveis com o gênero informado.
                        </Text>
                      )}

                      {availableModalitiesForGender.includes(activeSportModality) ? (
                        <SportContextPanel
                          activeModality={activeSportModality}
                          isConfigured={Boolean(draft.sportContexts[activeSportModality])}
                          onClearSportContext={handleClearSportContext}
                          onChangePositions={handleChangeSportContextPositions}
                          sportContext={draft.sportContexts[activeSportModality]}
                          theme={theme}
                        />
                      ) : null}
                    </View>

                    <View className="gap-2" {...hookProps('quick-person-flow-container-dominant-foot')}>
                      <Text className="text-lg font-bold" style={{ color: theme.accentPrimary }}>
                        Perna favorita
                      </Text>

                      <View className="flex-row flex-wrap gap-2">
                        {DOMINANT_FOOT_OPTIONS.map((option) => {
                          const isActive = draft.dominantFoot === option.value;

                          return (
                            <Pressable
                              key={option.label}
                              accessibilityRole="button"
                              className="min-h-[42px] rounded-lg border px-4 py-2 flex justify-center"
                              onPress={() => updateDraft('dominantFoot', isActive ? null : option.value)}
                              style={{
                                backgroundColor: isActive ? `${theme.accentPrimary}22` : theme.surfaceBase,
                                borderColor: isActive ? theme.accentPrimary : theme.borderDefault,
                              }}
                              {...hookProps(`quick-person-flow-button-dominant-foot-${option.value?.toLowerCase() ?? 'none'}`)}
                            >
                              <Text className="text-lg " style={{ color: isActive ? theme.accentPrimary : theme.textPrimary }}>
                                {option.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  </>
                ) : (
                  <Text className="text-lg leading-6" style={{ color: theme.textMuted }}>
                    Sem vínculo como jogador, não é necessário preencher camisa, modalidade, posição ou perna favorita.
                  </Text>
                )}
              </View>
            ) : null}
          </View>

          <View className="flex-row gap-3" {...hookProps('quick-person-flow-container-actions')}>
            <Pressable
              accessibilityRole="button"
              className="min-h-[52px] flex-1 items-center justify-center rounded-lg border px-4"
              onPress={handlePreviousStep}
              style={{ borderColor: theme.borderDefault }}
              {...hookProps('quick-person-flow-button-back')}
            >
              <Text className="text-xl font-bold leading-6" style={{ color: theme.textPrimary }}>
                {currentStep === 0 ? 'Cancelar' : 'Voltar'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              className="min-h-[52px] flex-1 items-center justify-center rounded-lg px-4"
              onPress={currentStep === totalSteps - 1 ? handleSubmit : handleNextStep}
              style={{ backgroundColor: theme.accentPrimary }}
              {...hookProps('quick-person-flow-button-next')}
            >
              <Text className="text-xl font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
                {currentStep === totalSteps - 1 ? 'Salvar' : 'Continuar'}
              </Text>
            </Pressable>
          </View>
        </StepNavigationContainer>

        {errorMessage ? (
          <View
            className="rounded-[18px] border px-4 py-3"
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
            {...hookProps('quick-person-flow-container-feedback')}
          >
            <Text className="text-lg leading-5" style={{ color: theme.textMuted }}>
              {errorMessage}
            </Text>
          </View>
        ) : null}
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={isPlayerGenderRequiredModalOpen}
        onRequestClose={() => setIsPlayerGenderRequiredModalOpen(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-4" {...hookProps('quick-person-flow-modal-player-gender-required-overlay')}>
          <View
            className="w-full max-w-[360px] gap-4 rounded-xl border p-4"
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
            {...hookProps('quick-person-flow-modal-player-gender-required-card')}
          >
            <View className="flex-row items-start justify-between gap-3" {...hookProps('quick-person-flow-modal-player-gender-required-header')}>
              <Text
                className="min-w-0 flex-1 font-slab text-3xl uppercase"
                style={{ color: theme.accentPrimary }}
                {...hookProps('quick-person-flow-modal-player-gender-required-title')}
              >
                Gênero necessário
              </Text>
              <Pressable
                accessibilityRole="button"
                className="h-9 w-9 items-center justify-center rounded-full"
                onPress={() => setIsPlayerGenderRequiredModalOpen(false)}
                {...hookProps('quick-person-flow-modal-player-gender-required-close')}
              >
                <Ionicons color={theme.textMuted} name="close" size={18} />
              </Pressable>
            </View>

            <Text
              className="text-lg leading-6"
              style={{ color: theme.textMuted }}
              {...hookProps('quick-person-flow-modal-player-gender-required-description')}
            >
              Para configurar esta pessoa como jogador, primeiro informe Masculino ou Feminino na etapa de identidade.
            </Text>

            <Pressable
              accessibilityRole="button"
              className="min-h-[52px] items-center justify-center rounded-lg px-4"
              onPress={() => {
                setIsPlayerGenderRequiredModalOpen(false);
                setErrorMessage(null);
                setCurrentStep(0);
              }}
              style={{ backgroundColor: theme.accentPrimary }}
              {...hookProps('quick-person-flow-modal-player-gender-required-button-go-identity')}
            >
              <Text className="text-xl font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
                Voltar para identidade
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              className="min-h-[52px] items-center justify-center rounded-lg border px-4"
              onPress={() => setIsPlayerGenderRequiredModalOpen(false)}
              style={{ borderColor: theme.borderDefault }}
              {...hookProps('quick-person-flow-modal-player-gender-required-button-cancel')}
            >
              <Text className="text-xl font-bold leading-6" style={{ color: theme.textPrimary }}>
                Cancelar
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}
function buildInitialSportContexts(
  initialDraft: QuickPersonDraft,
  modalities: SportModality[],
  frameCounts: ModalityFrameCounts,
): Partial<Record<SportModality, QuickPersonSportContext>> {
  if (initialDraft.sportContexts && Object.keys(initialDraft.sportContexts).length) {
    return initialDraft.sportContexts;
  }

  if (!initialDraft.modality && !initialDraft.positionCodes.length) {
    return {};
  }

  const modality = initialDraft.modality ?? modalities[0] ?? 'FUTSAL';

  return {
    [modality]: {
      frameType: getDefaultFrameTypeForModality(modality, frameCounts),
      positionCodes: initialDraft.positionCodes,
      squadIds: [],
    },
  };
}

function syncLegacySportFields(sportContexts: Partial<Record<SportModality, QuickPersonSportContext>>) {
  const firstModality = (Object.keys(sportContexts) as SportModality[])[0] ?? null;

  return {
    modality: firstModality,
    positionCodes: firstModality ? sportContexts[firstModality]?.positionCodes ?? [] : [],
    sportContexts,
  };
}

function getDefaultFrameTypeForModality(
  modality: SportModality,
  frameCounts: ModalityFrameCounts,
): QuickPersonDefaultFrameType {
  return (frameCounts[modality] ?? 1) > 1 ? 'FIRST_FRAME' : 'UNASSIGNED';
}

function getDefaultSquadIdsForModality(
  modality: SportModality,
  gender: PersonGender | null,
  squads: TeamSquad[],
) {
  if (!isBinaryPersonGender(gender)) {
    return [];
  }

  return squads
    .filter((squad) => squad.status === 'ACTIVE' && squad.modality === modality && squad.gender_category === gender)
    .map((squad) => squad.id);
}

function areStringArraysEqual(first: string[] = [], second: string[] = []) {
  if (first.length !== second.length) {
    return false;
  }

  return first.every((value, index) => value === second[index]);
}

function getPositionSelectOptions(modality: SportModality): Array<OptionSelectItem<ModalityPositionCode>> {
  return getModalityPositionOptions(modality).map((option) => ({
    group: option.group,
    label: option.label,
    shortLabel: option.shortLabel,
    value: option.code,
  }));
}

function quickHookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

function SportContextPanel({
  activeModality,
  isConfigured,
  onClearSportContext,
  onChangePositions,
  sportContext,
  theme,
}: {
  activeModality: SportModality;
  isConfigured: boolean;
  onClearSportContext: (modality: SportModality) => void;
  onChangePositions: (modality: SportModality, positionCodes: ModalityPositionCode[]) => void;
  sportContext?: QuickPersonSportContext;
  theme: TeamExperienceTheme;
}) {
  return (
    <View
      className="gap-5"
      // style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
      {...quickHookProps(`quick-person-flow-container-modality-${activeModality.toLowerCase()}-sport-context`)}
    >
      <View className="flex-row items-end gap-2" {...quickHookProps(`quick-person-flow-container-modality-${activeModality.toLowerCase()}-position-row`)}>
        <View className="min-w-0 flex-1">
          <OptionSelectField
            label={`Posição - ${getModalityLabel(activeModality)}`}
            modalTitle={`Posições - ${getModalityLabel(activeModality)}`}
            onChange={(value) => onChangePositions(activeModality, value)}
            options={getPositionSelectOptions(activeModality)}
            placeholder="Selecionar posições"
            searchPlaceholder="Buscar posição"
            selectionMode="multi"
            theme={theme}
            value={sportContext?.positionCodes ?? []}
            {...quickHookProps(`quick-person-flow-select-position-${activeModality.toLowerCase()}`)}
          />
        </View>

        {isConfigured ? (
          <Pressable
            accessibilityRole="button"
            className="h-[54px] w-[54px] items-center justify-center rounded-lg"
            onPress={() => onClearSportContext(activeModality)}
            // style={{ backgroundColor: theme.surfaceBase, borderColor: '#FF7B7B' }}
            {...quickHookProps(`quick-person-flow-button-clear-modality-${activeModality.toLowerCase()}`)}
          >
            <Ionicons color="#FF7B7B" name="trash-outline" size={20} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
function WizardField({
  hookId,
  keyboardType,
  label,
  onChangeText,
  placeholder,
  theme,
  value,
}: {
  hookId: string;
  keyboardType?: 'default' | 'number-pad';
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  theme: TeamExperienceTheme;
  value: string;
}) {
  return (
    <View className="gap-2" nativeID={hookId} testID={hookId}>
      <Text className="text-lg font-bold leading-5" style={{ color: theme.accentPrimary }}>
        {label}
      </Text>
      <TextInput
        className="min-h-[54px] rounded-lg border px-4 text-lg"
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        style={{
          backgroundColor: theme.surfaceBase,
          borderColor: theme.borderDefault,
          borderWidth: 1,
          color: theme.textPrimary,
        }}
        value={value}
        nativeID={`${hookId}-input`}
        testID={`${hookId}-input`}
      />
    </View>
  );
}

function WizardToggleRow({
  description,
  hookId,
  label,
  onValueChange,
  theme,
  value,
}: {
  description?: string;
  hookId: string;
  label: string;
  onValueChange: (value: boolean) => void;
  theme: TeamExperienceTheme;
  value: boolean;
}) {
  return (
    <View
      className="flex-row items-center gap-3 rounded-[18px] border px-4 py-3"
      style={{ backgroundColor: theme.surfaceBase, borderColor: value ? theme.accentPrimary : theme.borderDefault }}
      nativeID={hookId}
      testID={hookId}
    >
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-lg leading-6" style={{ color: theme.textPrimary }}>
          {label}
        </Text>
        {description ? (
          <Text className="text-lg leading-5" style={{ color: theme.textMuted }}>
            {description}
          </Text>
        ) : null}
      </View>
      <ThemeToggle activeColor={theme.accentPrimary} inactiveColor={theme.borderDefault} onValueChange={onValueChange} value={value} />
    </View>
  );
}
