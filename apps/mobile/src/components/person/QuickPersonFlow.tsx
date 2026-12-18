import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { RemoteImage } from '../media/RemoteImage';

import {
  getModalityLabel,
  getModalityPositionOptions,
  type ModalityPositionCode,
} from '../../config/modalityPositions';
import { DOMINANT_FOOT_OPTIONS, type PlayerDominantFoot } from '../../config/dominantFoot';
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
export type QuickPersonFlowContext = 'preMatch' | 'roster';
export type QuickPersonCandidateSource = 'APP_PERSON' | 'APP_PLAYER' | 'TEAM_GUEST_HISTORY' | 'TEAM_ROSTER';

export type QuickPersonDominantFoot = PlayerDominantFoot | null;
export type QuickPersonDefaultFrameType = 'UNASSIGNED' | 'FIRST_FRAME' | 'SECOND_FRAME';

export type QuickPersonSportContext = {
  frameType: QuickPersonDefaultFrameType;
  positionCodes: ModalityPositionCode[];
  squadIds: string[];
};

export type QuickPersonSearchCandidate = {
  avatarUrl: string | null;
  defaultShirtNumber?: number | null;
  displayName: string;
  fullName: string | null;
  gender?: PersonGender | null;
  id: string;
  nickname: string | null;
  personId?: string | null;
  playerId?: string | null;
  source: QuickPersonCandidateSource;
  teamMemberId?: string | null;
  teamPlayerId?: string | null;
  username?: string | null;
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
  isGuestPlayer: boolean;
  isNewPerson: boolean;
  modality: SportModality | null;
  nickname: string;
  positionCodes: ModalityPositionCode[];
  selectedCandidateSource: QuickPersonCandidateSource | null;
  selectedPersonId: string | null;
  selectedPlayerId: string | null;
  selectedTeamMemberId: string | null;
  selectedTeamPlayerId: string | null;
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
  isGuestPlayer: false,
  isNewPerson: true,
  modality: null,
  nickname: '',
  positionCodes: [],
  selectedCandidateSource: null,
  selectedPersonId: null,
  selectedPlayerId: null,
  selectedTeamMemberId: null,
  selectedTeamPlayerId: null,
  shirtNumber: '',
  sportContexts: {},
};

type QuickPersonFlowProps = {
  availableModalityFrameCounts?: ModalityFrameCounts;
  availableModalities?: SportModality[];
  availablePlayerSquads?: TeamSquad[];
  canAssignLeadershipRoles?: boolean;
  initialDraft?: QuickPersonDraft;
  isSubmitting?: boolean;
  flowContext?: QuickPersonFlowContext;
  mode: QuickPersonMode;
  onCancel: () => void;
  onSearchCandidates?: (query: string) => Promise<QuickPersonSearchCandidate[]>;
  onSubmit: (draft: QuickPersonDraft) => void | Promise<void>;
  searchCandidates?: QuickPersonSearchCandidate[];
  theme: TeamExperienceTheme;
  unavailableShirtNumbers?: Array<number | string>;
};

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
  flowContext = 'roster',
  initialDraft = INITIAL_QUICK_PERSON_DRAFT,
  isSubmitting = false,
  mode,
  onCancel,
  onSearchCandidates,
  onSubmit,
  searchCandidates = [],
  theme,
  unavailableShirtNumbers = [],
}: QuickPersonFlowProps) {
  const isPreMatchFlow = flowContext === 'preMatch';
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
  const [remoteSearchCandidates, setRemoteSearchCandidates] = useState<QuickPersonSearchCandidate[]>([]);
  const [isRemoteSearchLoading, setIsRemoteSearchLoading] = useState(false);
  const unavailableShirtNumberSet = useMemo(
    () => new Set(unavailableShirtNumbers.map(normalizeShirtNumber).filter(Boolean)),
    [unavailableShirtNumbers],
  );
  const searchQuery = useMemo(
    () => `${draft.fullName} ${draft.nickname}`.trim(),
    [draft.fullName, draft.nickname],
  );
  const effectiveSearchCandidates = onSearchCandidates ? remoteSearchCandidates : searchCandidates;
  const filteredSearchCandidates = useMemo(
    () => onSearchCandidates ? effectiveSearchCandidates : filterQuickPersonCandidates(effectiveSearchCandidates, searchQuery),
    [effectiveSearchCandidates, onSearchCandidates, searchQuery],
  );

  useEffect(() => {
    if (!onSearchCandidates) {
      setRemoteSearchCandidates([]);
      setIsRemoteSearchLoading(false);
      return;
    }

    if (searchQuery.length < 2) {
      setRemoteSearchCandidates([]);
      setIsRemoteSearchLoading(false);
      return;
    }

    let isActive = true;
    setIsRemoteSearchLoading(true);

    const timeoutId = setTimeout(() => {
      onSearchCandidates(searchQuery)
        .then((candidates) => {
          if (isActive) {
            setRemoteSearchCandidates(candidates);
          }
        })
        .catch((error) => {
          console.warn('Could not search quick person candidates.', error);
          if (isActive) {
            setRemoteSearchCandidates([]);
          }
        })
        .finally(() => {
          if (isActive) {
            setIsRemoteSearchLoading(false);
          }
        });
    }, 250);

    return () => {
      isActive = false;
      clearTimeout(timeoutId);
    };
  }, [onSearchCandidates, searchQuery]);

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
    setDraft((current) => ({
      ...clearSelectedCandidate(current),
      [key]: value,
    }));
  }

  function applySearchCandidate(candidate: QuickPersonSearchCandidate) {
    setDraft((current) => ({
      ...current,
      avatarUrl: candidate.avatarUrl,
      fullName: candidate.fullName ?? candidate.displayName,
      gender: candidate.gender ?? current.gender,
      isNewPerson: false,
      nickname: candidate.nickname ?? candidate.displayName,
      selectedCandidateSource: candidate.source,
      selectedPersonId: candidate.personId ?? null,
      selectedPlayerId: candidate.playerId ?? null,
      selectedTeamMemberId: candidate.teamMemberId ?? null,
      selectedTeamPlayerId: candidate.teamPlayerId ?? null,
      shirtNumber: candidate.defaultShirtNumber ? String(candidate.defaultShirtNumber) : current.shirtNumber,
    }));
    setErrorMessage(null);
  }

  function validateStep(stepIndex: number) {
    if (stepIndex === 0 && !draft.fullName.trim() && !draft.nickname.trim()) {
      return 'Preencha ao menos nome ou apelido para continuar.';
    }

    if (stepIndex === 2 && mode === 'match' && draft.addAsPlayer && !draft.shirtNumber.trim()) {
      return 'Informe o número da camisa para usar esse cadastro na beira da quadra.';
    }

    if (stepIndex === 2 && draft.addAsPlayer) {
      const shirtNumber = normalizeShirtNumber(draft.shirtNumber);

      if (shirtNumber && unavailableShirtNumberSet.has(shirtNumber)) {
        return `A camisa ${shirtNumber} já está em uso nesta partida.`;
      }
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

  async function handleSubmit() {
    if (isSubmitting) {
      return;
    }

    const stepError = validateStep(currentStep);

    if (stepError) {
      setErrorMessage(stepError);
      return;
    }

    setErrorMessage(null);
    await onSubmit(draft);
  }

  function handleTogglePlayer(value: boolean) {
    if (value && !isPreMatchFlow && !isBinaryPersonGender(draft.gender)) {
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
          isGuestPlayer: false,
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

  function handleToggleGuestPlayer(value: boolean) {
    setDraft((current) => ({
      ...current,
      addAsCommittee: value ? false : current.addAsCommittee,
      addAsDirector: value ? false : current.addAsDirector,
      addAsPresident: value ? false : current.addAsPresident,
      isGuestForCurrentMatch: isPreMatchFlow ? true : current.isGuestForCurrentMatch,
      isGuestPlayer: value,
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
                  placeholder={isPreMatchFlow ? 'Nome, apelido ou @username' : 'Ex.: Dudu'}
                  theme={theme}
                  value={draft.nickname}
                />

                {isPreMatchFlow && searchQuery.length >= 2 ? (
                  <QuickPersonCandidateResults
                    candidates={filteredSearchCandidates}
                    isLoading={isRemoteSearchLoading}
                    onSelectCandidate={applySearchCandidate}
                    selectedCandidateId={resolveSelectedCandidateId(draft)}
                    theme={theme}
                  />
                ) : null}

                {isPreMatchFlow ? (
                  <WizardToggleRow
                    description="Use quando a pessoa sera usada apenas neste jogo."
                    hookId="quick-person-flow-toggle-guest-player"
                    label="Avulso"
                    onValueChange={handleToggleGuestPlayer}
                    theme={theme}
                    value={draft.isGuestPlayer}
                  />
                ) : null}

                {!isPreMatchFlow ? (
                  <OptionSelectField
                    label="Gênero"
                    mode="edit"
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
                ) : null}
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

                    {!isPreMatchFlow ? (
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
                      </View>
                    ) : null}

                    {availableModalitiesForGender.includes(activeSportModality) ? (
                      <SportContextPanel
                        activeModality={activeSportModality}
                        isConfigured={Boolean(draft.sportContexts[activeSportModality])}
                        onClearSportContext={handleClearSportContext}
                        onChangePositions={handleChangeSportContextPositions}
                        showClearAction={!isPreMatchFlow}
                        sportContext={draft.sportContexts[activeSportModality]}
                        theme={theme}
                      />
                    ) : null}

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
              disabled={isSubmitting}
              onPress={currentStep === totalSteps - 1 ? handleSubmit : handleNextStep}
              style={{ backgroundColor: theme.accentPrimary, opacity: isSubmitting ? 0.7 : 1 }}
              {...hookProps('quick-person-flow-button-next')}
            >
              <Text className="text-xl font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
                {currentStep === totalSteps - 1 ? (isSubmitting ? 'Salvando...' : 'Salvar') : 'Continuar'}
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

function normalizeShirtNumber(value: number | string | null | undefined) {
  const normalizedValue = String(value ?? '').replace(/\D/g, '');

  if (!normalizedValue) {
    return '';
  }

  return String(Number(normalizedValue));
}

function clearSelectedCandidate(draft: QuickPersonDraft): QuickPersonDraft {
  if (draft.isNewPerson) {
    return draft;
  }

  return {
    ...draft,
    avatarUrl: null,
    isNewPerson: true,
    selectedCandidateSource: null,
    selectedPersonId: null,
    selectedPlayerId: null,
    selectedTeamMemberId: null,
    selectedTeamPlayerId: null,
  };
}

function filterQuickPersonCandidates(candidates: QuickPersonSearchCandidate[], query: string) {
  const normalizedQuery = normalizeSearchText(query);

  if (normalizedQuery.length < 2) {
    return [];
  }

  return candidates
    .filter((candidate) => {
      const searchableText = normalizeSearchText([
        candidate.displayName,
        candidate.fullName,
        candidate.nickname,
        candidate.username,
      ].filter(Boolean).join(' '));

      return searchableText.includes(normalizedQuery);
    })
    .slice(0, 6);
}

function normalizeSearchText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^@/, '')
    .trim()
    .toLowerCase();
}

function resolveSelectedCandidateId(draft: QuickPersonDraft) {
  return draft.selectedTeamMemberId ?? draft.selectedTeamPlayerId ?? draft.selectedPlayerId ?? draft.selectedPersonId;
}

function getCandidateSourceLabel(source: QuickPersonCandidateSource) {
  if (source === 'TEAM_ROSTER') {
    return 'Elenco do time';
  }

  if (source === 'TEAM_GUEST_HISTORY') {
    return 'Avulso usado antes';
  }

  if (source === 'APP_PLAYER') {
    return 'Atleta do app';
  }

  return 'Usuário do app';
}

function quickHookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

function QuickPersonCandidateResults({
  candidates,
  isLoading = false,
  onSelectCandidate,
  selectedCandidateId,
  theme,
}: {
  candidates: QuickPersonSearchCandidate[];
  isLoading?: boolean;
  onSelectCandidate: (candidate: QuickPersonSearchCandidate) => void;
  selectedCandidateId: string | null;
  theme: TeamExperienceTheme;
}) {
  return (
    <View className="gap-2" {...quickHookProps('quick-person-flow-container-search-results')}>
      <Text className="text-lg font-bold leading-5" style={{ color: theme.accentPrimary }}>
        Resultados
      </Text>

      {isLoading ? (
        <View className="rounded-lg border px-3 py-3" style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}>
          <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
            Buscando cadastros...
          </Text>
        </View>
      ) : candidates.length ? (
        <View className="gap-2">
          {candidates.map((candidate) => {
            const candidateId = candidate.teamMemberId ?? candidate.teamPlayerId ?? candidate.playerId ?? candidate.personId ?? candidate.id;
            const isSelected = selectedCandidateId === candidateId;

            return (
              <Pressable
                accessibilityRole="button"
                className="min-h-[62px] flex-row items-center gap-3 rounded-lg border px-3 py-2"
                key={`${candidate.source}-${candidate.id}`}
                onPress={() => onSelectCandidate(candidate)}
                style={{
                  backgroundColor: isSelected ? `${theme.accentPrimary}20` : theme.surfaceBase,
                  borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                }}
                {...quickHookProps(`quick-person-flow-search-result-${candidate.source.toLowerCase()}-${candidate.id}`)}
              >
                <View
                  className="h-10 w-10 items-center justify-center overflow-hidden rounded-full border"
                  style={{ backgroundColor: theme.surfaceCard, borderColor: theme.accentPrimary }}
                >
                  {candidate.avatarUrl ? (
                    <RemoteImage
                      displayHeight={40}
                      displayWidth={40}
                      resizeMode="cover"
                      style={{ height: '100%', width: '100%' }}
                      uri={candidate.avatarUrl}
                      {...quickHookProps(`quick-person-flow-search-result-${candidate.id}-avatar`)}
                    />
                  ) : (
                    <Ionicons color={theme.accentPrimary} name="person-outline" size={22} />
                  )}
                </View>

                <View className="min-w-0 flex-1">
                  <Text className="text-lg font-bold leading-5" numberOfLines={1} style={{ color: theme.textPrimary }}>
                    {candidate.nickname ?? candidate.displayName}
                  </Text>
                  <Text className="text-base leading-5" numberOfLines={1} style={{ color: theme.textMuted }}>
                    {getCandidateSourceLabel(candidate.source)}
                    {candidate.defaultShirtNumber ? ` · Camisa ${candidate.defaultShirtNumber}` : ''}
                  </Text>
                </View>

                {isSelected ? <Ionicons color={theme.accentPrimary} name="checkmark-circle" size={22} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View className="rounded-lg border px-3 py-3" style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}>
          <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
            Nenhum resultado encontrado. Continuar criara um novo cadastro.
          </Text>
        </View>
      )}
    </View>
  );
}

function SportContextPanel({
  activeModality,
  isConfigured,
  onClearSportContext,
  onChangePositions,
  showClearAction = true,
  sportContext,
  theme,
}: {
  activeModality: SportModality;
  isConfigured: boolean;
  onClearSportContext: (modality: SportModality) => void;
  onChangePositions: (modality: SportModality, positionCodes: ModalityPositionCode[]) => void;
  showClearAction?: boolean;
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
            mode="edit"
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

        {isConfigured && showClearAction ? (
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
