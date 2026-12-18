import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { OptionSelectField } from '../../../components/inputs/OptionSelectField';
import { AppView } from '../../../components/layout/AppPrimitives';
import { useDashboardShell } from '../../../components/layout/useDashboardShell';
import { ImagePreviewCard } from '../../../components/media/ImagePreviewCard';
import { PersonAvatarSummary } from '../../../components/person/PersonAvatarSummary';
import { QuickPersonFlow, INITIAL_QUICK_PERSON_DRAFT, type QuickPersonDraft } from '../../../components/person/QuickPersonFlow';
import { ThemedTextureBackground } from '../../../components/layout/ThemedTextureBackground';
import { AppBottomBar } from '../../../components/navigation/AppBottomBar';
import {
  getModalityPositionGroupByShortLabel,
  getModalityPositionGroupColor,
  getModalityPositionOptions,
  getModalityPositionSortOrderByShortLabel,
  type ModalityPositionCode,
} from '../../../config/modalityPositions';
import { isBinaryPersonGender, PERSON_GENDER_OPTIONS, type PersonGender } from '../../../config/personGender';
import { TEAM_STAFF_FUNCTION_COLORS } from '../../../config/teamRoleColors';
import {
  getAgeCategoryLabel,
  getGenderCategoryLabel,
  getModalityLabel,
  SPORT_MODALITIES,
} from '../config/teamOptions';
import {
  TeamContextDropdownLayer,
  TeamContextHeader,
  TeamContextHeaderIconButton,
} from '../components/context/TeamContextHeader';
import {
  buildTeamContextFilterCapacity,
  buildTeamContextFilters,
  buildTeamContextOpenDropdown,
  fetchTeamContextPreference,
  getTeamContextDropdownOptions,
  resolveTeamContextSelection,
  saveTeamContextPreference,
  TEAM_CONTEXT_HEADER_HEIGHT,
  type TeamContextFilterKey,
  type TeamContextFilterLayout,
  type TeamContextSelection,
} from '../components/context/teamContextFilters';
import {
  resolveExperienceTheme,
  type TeamExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import { fetchTeamSquads, type SportModality, type TeamSquad, type TeamSummary } from '../services/teamService';
import { createTemporaryImageUpload } from '../../media/services/temporaryUploadService';
import {
  createQuickTeamRosterPerson,
  fetchTeamRoster,
  saveTeamRosterMemberConfig,
  startTeamPresidencyElection,
  type TeamRosterMember,
  type TeamRosterPlayerFrameType,
  type TeamRosterStaffFrameType,
} from '../services/teamRosterService';
import {
  getRosterFrameGroups,
  type TeamRosterFrameGroup,
  type TeamRosterFrameType,
  type TeamRosterStaffRole,
} from '../utils/teamRosterPresentation';
import * as teamRosterPresentation from '../utils/teamRosterPresentation';

type TeamRosterScreenProps = {
  currentUserPersonId?: string | null;
  hasUnreadNotifications?: boolean;
  isCurrentUserAppAdmin?: boolean;
  onBack?: () => void;
  isProfileMenuOpen?: boolean;
  onCloseProfileMenu?: () => void;
  onLogoutPress?: () => void;
  onOpenNotifications?: () => void;
  onOpenProfilePress?: () => void;
  onOpenSearch?: () => void;
  onProfilePress?: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  profileAvatarUrl?: string | null;
  team: TeamSummary;
  themeOverrides?: TeamExperienceThemeOverrides | null;
};

const MODALITY_OPTIONS: SportModality[] = SPORT_MODALITIES;
const PLAYER_PERSON_GENDER_OPTIONS = PERSON_GENDER_OPTIONS.filter((option) => option.value === 'MALE' || option.value === 'FEMALE');
type MemberConfigPlayerFrameContexts = Partial<Record<string, Partial<Record<TeamRosterPlayerFrameType, ModalityPositionCode[]>>>>;
type MemberConfigJerseyNumbersBySquadFrame = Partial<Record<string, Partial<Record<TeamRosterPlayerFrameType, number | null>>>>;
type MemberConfigMode = 'view' | 'edit';
const STAFF_ROLE_LABELS: Record<TeamRosterStaffRole, string> = {
  COMMITTEE: 'Comissão',
  DIRECTOR: 'Diretoria',
  PRESIDENT: 'Presidência',
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function TeamRosterScreen({
  currentUserPersonId = null,
  hasUnreadNotifications = false,
  isCurrentUserAppAdmin = false,
  isProfileMenuOpen = false,
  onBack,
  onCloseProfileMenu,
  onLogoutPress,
  onOpenNotifications,
  onOpenProfilePress,
  onOpenSearch,
  onProfilePress,
  preferredThemeKey = null,
  profileAvatarUrl = null,
  team,
  themeOverrides = null,
}: TeamRosterScreenProps) {
  const { width, isCompact, pageHorizontalPadding, shellWidth } = useDashboardShell();
  const { height } = useWindowDimensions();
  const memberConfigModalMaxHeight = Math.max(180, height - 48);
  const experienceAppearance = useMemo(
    () =>
      resolveExperienceTheme({
        context: 'team',
        preferredThemeKey,
        teamOverrides: themeOverrides,
      }),
    [preferredThemeKey, themeOverrides],
  );
  const experienceTheme = experienceAppearance.theme;

  const [members, setMembers] = useState<TeamRosterMember[]>([]);
  const [squads, setSquads] = useState<TeamSquad[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isQuickAddSaving, setIsQuickAddSaving] = useState(false);
  const [quickAddFeedbackMessage, setQuickAddFeedbackMessage] = useState<string | null>(null);
  const [isMemberConfigOpen, setIsMemberConfigOpen] = useState(false);
  const [isMemberConfigSaving, setIsMemberConfigSaving] = useState(false);
  const [isPresidencyElectionSaving, setIsPresidencyElectionSaving] = useState(false);
  const [isPresidencyElectionConfirmOpen, setIsPresidencyElectionConfirmOpen] = useState(false);
  const [presidencyElectionFeedbackMessage, setPresidencyElectionFeedbackMessage] = useState<string | null>(null);
  const [memberConfigMode, setMemberConfigMode] = useState<MemberConfigMode>('view');
  const [isMemberConfigAvatarUploading, setIsMemberConfigAvatarUploading] = useState(false);
  const [memberConfigDraftAvatarUploadToken, setMemberConfigDraftAvatarUploadToken] = useState<string | null>(null);
  const [memberConfigDraftAvatarUrl, setMemberConfigDraftAvatarUrl] = useState<string | null>(null);
  const [memberConfigDraftEnabledStaffRoles, setMemberConfigDraftEnabledStaffRoles] = useState<TeamRosterStaffRole[]>([]);
  const [memberConfigDraftFullName, setMemberConfigDraftFullName] = useState('');
  const [memberConfigDraftGender, setMemberConfigDraftGender] = useState<PersonGender | null>(null);
  const [memberConfigDraftNickname, setMemberConfigDraftNickname] = useState('');
  const [memberConfigDraftIsPlayer, setMemberConfigDraftIsPlayer] = useState(false);
  const [memberConfigDraftStaffSquadIdsByRole, setMemberConfigDraftStaffSquadIdsByRole] = useState<
    Partial<Record<TeamRosterStaffRole, string[]>>
  >({});
  const [memberConfigDraftHeadCoachFramesBySquadId, setMemberConfigDraftHeadCoachFramesBySquadId] = useState<
    Partial<Record<string, TeamRosterStaffFrameType[]>>
  >({});
  const [memberConfigDraftSquadIds, setMemberConfigDraftSquadIds] = useState<string[]>([]);
  const [memberConfigDraftJerseyNumbersBySquadFrame, setMemberConfigDraftJerseyNumbersBySquadFrame] = useState<MemberConfigJerseyNumbersBySquadFrame>({});
  const [memberConfigDraftPlayerFrameContextsBySquadId, setMemberConfigDraftPlayerFrameContextsBySquadId] = useState<MemberConfigPlayerFrameContexts>({});
  const [memberConfigDraftPositionCodesByModality, setMemberConfigDraftPositionCodesByModality] = useState<
    Partial<Record<SportModality, ModalityPositionCode[]>>
  >({});
  const [selectedMember, setSelectedMember] = useState<TeamRosterMember | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const configuredRosterModalities = useMemo(
    () => MODALITY_OPTIONS.filter((modality) => team.modalities.includes(modality)),
    [team.modalities],
  );
  const rosterModalities: SportModality[] = configuredRosterModalities.length ? configuredRosterModalities : ['FUTSAL'];
  const [selectedRosterModality, setSelectedRosterModality] = useState<SportModality>(rosterModalities[0]);
  const activeSquads = useMemo(
    () => squads.filter((squad) => squad.modality === selectedRosterModality),
    [selectedRosterModality, squads],
  );
  const [selectedSquadId, setSelectedSquadId] = useState<string | null>(null);
  const activeTeamSquads = useMemo(() => squads.filter((squad) => squad.status === 'ACTIVE'), [squads]);
  const singleActiveTeamSquad = activeTeamSquads.length === 1 ? activeTeamSquads[0] : null;
  const shouldShowMemberConfigSportContextSelection = activeTeamSquads.length > 1;
  const contextSelection = useMemo<TeamContextSelection>(
    () => resolveTeamContextSelection(activeTeamSquads, {
      modality: selectedRosterModality,
      squadId: selectedSquadId,
    }),
    [activeTeamSquads, selectedRosterModality, selectedSquadId],
  );
  const visibleContextFilters = useMemo(
    () => buildTeamContextFilters(activeTeamSquads, contextSelection),
    [activeTeamSquads, contextSelection],
  );
  const contextFilterCapacity = useMemo(
    () => buildTeamContextFilterCapacity(activeTeamSquads),
    [activeTeamSquads],
  );
  const [openContextFilter, setOpenContextFilter] = useState<TeamContextFilterKey | null>(null);
  const [openContextFilterLayout, setOpenContextFilterLayout] = useState<TeamContextFilterLayout | null>(null);
  const filterTriggerRefs = useRef<Partial<Record<TeamContextFilterKey, View | null>>>({});
  const openContextDropdown = useMemo(
    () => buildTeamContextOpenDropdown(openContextFilter, visibleContextFilters, contextSelection),
    [contextSelection, openContextFilter, visibleContextFilters],
  );

  async function reloadRoster() {
    const [nextMembers, nextSquads] = await Promise.all([
      fetchTeamRoster(team.id),
      fetchTeamSquads(team.id),
    ]);
    setMembers(nextMembers);
    setSquads(nextSquads);
  }

  useEffect(() => {
    let isMounted = true;

    async function loadRoster() {
      try {
        setIsLoading(true);
        const [nextMembers, nextSquads, viewPreference] = await Promise.all([
          fetchTeamRoster(team.id),
          fetchTeamSquads(team.id),
          fetchTeamContextPreference(team.id),
        ]);

        if (!isMounted) {
          return;
        }

        setMembers(nextMembers);
        setSquads(nextSquads);
        const nextSelection = resolveTeamContextSelection(
          nextSquads.filter((squad) => squad.status === 'ACTIVE'),
          viewPreference,
        );
        setSelectedRosterModality(nextSelection.modality ?? rosterModalities[0]);
        setSelectedSquadId(nextSelection.squadId);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        console.warn('Could not load team roster.', error);
        setFeedbackMessage('Não foi possível carregar o elenco agora.');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadRoster();

    return () => {
      isMounted = false;
    };
  }, [team.id]);

  useEffect(() => {
    if (!rosterModalities.includes(selectedRosterModality)) {
      setSelectedRosterModality(rosterModalities[0]);
    }
  }, [rosterModalities, selectedRosterModality]);

  useEffect(() => {
    if (!activeSquads.length) {
      setSelectedSquadId(null);
      return;
    }

    if (selectedSquadId && !activeSquads.some((squad) => squad.id === selectedSquadId)) {
      setSelectedSquadId(null);
    }
  }, [activeSquads, selectedSquadId]);

  const contextRosterMembers = useMemo(
    () => members.filter((member) => teamRosterPresentation.isMemberRelatedToRosterContext(member, selectedRosterModality, selectedSquadId, squads)),
    [members, selectedRosterModality, selectedSquadId, squads],
  );
  const contextPlayerMembers = useMemo(
    () => members.filter((member) => teamRosterPresentation.isPlayerMemberRelatedToRosterContext(member, selectedRosterModality, selectedSquadId, squads)),
    [members, selectedRosterModality, selectedSquadId, squads],
  );
  const contextCommitteeMembers = useMemo(
    () => members.filter((member) => teamRosterPresentation.isStaffMemberRelatedToRosterContext(member, 'COMMITTEE', selectedRosterModality, selectedSquadId, squads)),
    [members, selectedRosterModality, selectedSquadId, squads],
  );
  const contextDirectorMembers = useMemo(
    () => members.filter((member) => teamRosterPresentation.isStaffMemberRelatedToRosterContext(member, 'DIRECTOR', selectedRosterModality, selectedSquadId, squads)),
    [members, selectedRosterModality, selectedSquadId, squads],
  );
  const contextPresidentMembers = useMemo(
    () => members.filter((member) => teamRosterPresentation.isStaffMemberRelatedToRosterContext(member, 'PRESIDENT', selectedRosterModality, selectedSquadId, squads)),
    [members, selectedRosterModality, selectedSquadId, squads],
  );
  const contextLinkedUserCount = useMemo(
    () => contextRosterMembers.filter((member) => member.hasLinkedUser).length,
    [contextRosterMembers],
  );
  const currentUserRosterMember = useMemo(
    () => members.find((member) => currentUserPersonId && member.personId === currentUserPersonId) ?? null,
    [currentUserPersonId, members],
  );
  const canEditSelectedMemberConfig = selectedMember
    ? canCurrentRosterMemberEditMemberConfig(currentUserRosterMember, selectedMember, isCurrentUserAppAdmin)
    : false;
  const canStartSelectedMemberPresidencyElection = selectedMember
    ? canCurrentRosterMemberStartPresidencyElection(currentUserRosterMember, selectedMember, isCurrentUserAppAdmin)
    : false;

  function closeQuickAddModal() {
    setIsQuickAddOpen(false);
    setQuickAddFeedbackMessage(null);
  }

  function openQuickAddModal() {
    setQuickAddFeedbackMessage(null);
    setIsQuickAddOpen(true);
  }

  function openMemberConfig(member: TeamRosterMember) {
    setSelectedMember(member);
    setMemberConfigMode('view');
    setMemberConfigDraftAvatarUploadToken(null);
    setMemberConfigDraftAvatarUrl(member.avatarUrl);
    setMemberConfigDraftEnabledStaffRoles(getEnabledStaffRolesFromDraft(member.staffSquadIdsByRole));
    setMemberConfigDraftFullName(member.fullName ?? member.displayName);
    setMemberConfigDraftGender(member.gender);
    setMemberConfigDraftNickname(member.nickname ?? '');
    setMemberConfigDraftIsPlayer(Boolean(member.teamPlayerId));
    setMemberConfigDraftStaffSquadIdsByRole(member.staffSquadIdsByRole);
    setMemberConfigDraftHeadCoachFramesBySquadId(member.staffFrameAssignmentsBySquadId);
    setMemberConfigDraftSquadIds(member.squadIds);
    setMemberConfigDraftJerseyNumbersBySquadFrame(buildInitialJerseyNumbersBySquadFrame(member, squads, team.modality_frame_counts));
    setMemberConfigDraftPlayerFrameContextsBySquadId(buildInitialPlayerFrameContexts(member, squads, team.modality_frame_counts));
    setMemberConfigDraftPositionCodesByModality(member.positionCodesByModality);
    setIsMemberConfigOpen(true);
  }

  function closeMemberConfigModal() {
    setIsMemberConfigOpen(false);
    setMemberConfigMode('view');
    setSelectedMember(null);
    setIsMemberConfigAvatarUploading(false);
    setMemberConfigDraftAvatarUploadToken(null);
    setMemberConfigDraftAvatarUrl(null);
    setMemberConfigDraftEnabledStaffRoles([]);
    setMemberConfigDraftFullName('');
    setMemberConfigDraftGender(null);
    setMemberConfigDraftNickname('');
    setMemberConfigDraftIsPlayer(false);
    setMemberConfigDraftStaffSquadIdsByRole({});
    setMemberConfigDraftHeadCoachFramesBySquadId({});
    setMemberConfigDraftSquadIds([]);
    setMemberConfigDraftJerseyNumbersBySquadFrame({});
    setMemberConfigDraftPlayerFrameContextsBySquadId({});
    setMemberConfigDraftPositionCodesByModality({});
  }

  function resetMemberConfigDraft(member: TeamRosterMember) {
    setMemberConfigDraftAvatarUploadToken(null);
    setMemberConfigDraftAvatarUrl(member.avatarUrl);
    setMemberConfigDraftEnabledStaffRoles(getEnabledStaffRolesFromDraft(member.staffSquadIdsByRole));
    setMemberConfigDraftFullName(member.fullName ?? member.displayName);
    setMemberConfigDraftGender(member.gender);
    setMemberConfigDraftNickname(member.nickname ?? '');
    setMemberConfigDraftIsPlayer(Boolean(member.teamPlayerId));
    setMemberConfigDraftStaffSquadIdsByRole(member.staffSquadIdsByRole);
    setMemberConfigDraftHeadCoachFramesBySquadId(member.staffFrameAssignmentsBySquadId);
    setMemberConfigDraftSquadIds(member.squadIds);
    setMemberConfigDraftJerseyNumbersBySquadFrame(buildInitialJerseyNumbersBySquadFrame(member, squads, team.modality_frame_counts));
    setMemberConfigDraftPlayerFrameContextsBySquadId(buildInitialPlayerFrameContexts(member, squads, team.modality_frame_counts));
    setMemberConfigDraftPositionCodesByModality(member.positionCodesByModality);
  }

  function handleCancelMemberConfigEdit() {
    if (selectedMember) {
      resetMemberConfigDraft(selectedMember);
    }

    setMemberConfigMode('view');
  }

  function handleChangeMemberConfigGender(value: PersonGender | null) {
    setMemberConfigDraftGender(value);

    if (!memberConfigDraftIsPlayer) {
      return;
    }

    if (singleActiveTeamSquad && teamRosterPresentation.isSquadCompatibleWithPersonGender(singleActiveTeamSquad, value)) {
      ensureSinglePlayerContextDraft(singleActiveTeamSquad, value);
      return;
    }

    setMemberConfigDraftSquadIds((current) =>
      current.filter((squadId) => {
        const squad = squads.find((item) => item.id === squadId);
        return squad ? teamRosterPresentation.isSquadCompatibleWithPersonGender(squad, value) : false;
      }),
    );
    setMemberConfigDraftPlayerFrameContextsBySquadId((current) =>
      prunePlayerFrameContextsByAvailableGender(current, squads, value),
    );
    setMemberConfigDraftPositionCodesByModality((current) =>
      prunePositionCodesByAvailableSquads(current, squads, value),
    );
  }

  function ensureSinglePlayerContextDraft(squad: TeamSquad, gender: PersonGender | null = memberConfigDraftGender) {
    const inferredGender = getPersonGenderFromSquadGender(squad.gender_category);
    const resolvedGender = teamRosterPresentation.isSquadCompatibleWithPersonGender(squad, gender)
      ? gender
      : inferredGender;

    if (!teamRosterPresentation.isSquadCompatibleWithPersonGender(squad, resolvedGender)) {
      return;
    }

    if (resolvedGender !== memberConfigDraftGender) {
      setMemberConfigDraftGender(resolvedGender);
    }

    setMemberConfigDraftSquadIds([squad.id]);
    setMemberConfigDraftPlayerFrameContextsBySquadId((current) => ({
      ...current,
      [squad.id]: current[squad.id] ?? buildDefaultPlayerFrameContextForSquad(
        squad,
        selectedMember,
        team.modality_frame_counts,
        memberConfigDraftPositionCodesByModality,
      ),
    }));
    setMemberConfigDraftJerseyNumbersBySquadFrame((current) => ({
      ...current,
      [squad.id]: current[squad.id] ?? {},
    }));
  }

  function toggleMemberConfigSquad(squadId: string) {
    const squad = squads.find((item) => item.id === squadId);

    setMemberConfigDraftSquadIds((current) => {
      const nextSquadIds = current.includes(squadId)
        ? current.filter((item) => item !== squadId)
        : [...current, squadId];

      if (squad && !hasSelectedSquadForModality(nextSquadIds, squads, squad.modality)) {
        setMemberConfigDraftPositionCodesByModality((currentPositions) => ({
          ...currentPositions,
          [squad.modality]: [],
        }));
      }

      if (squad) {
        setMemberConfigDraftPlayerFrameContextsBySquadId((currentContexts) => {
          const nextContexts = { ...currentContexts };

          if (current.includes(squadId)) {
            delete nextContexts[squadId];
          } else {
            nextContexts[squadId] = buildDefaultPlayerFrameContextForSquad(
              squad,
              selectedMember,
              team.modality_frame_counts,
              memberConfigDraftPositionCodesByModality,
            );
          }

          return nextContexts;
        });

        setMemberConfigDraftJerseyNumbersBySquadFrame((currentJerseyNumbers) => {
          if (!current.includes(squadId)) {
            return {
              ...currentJerseyNumbers,
              [squadId]: currentJerseyNumbers[squadId] ?? {},
            };
          }

          const nextJerseyNumbers = { ...currentJerseyNumbers };
          delete nextJerseyNumbers[squadId];
          return nextJerseyNumbers;
        });
      }

      return nextSquadIds;
    });
  }

  function handleChangeMemberConfigPositions(modality: SportModality, positionCodes: ModalityPositionCode[]) {
    setMemberConfigDraftPositionCodesByModality((current) => ({
      ...current,
      [modality]: uniqueValues(positionCodes),
    }));
  }

  function toggleMemberConfigStaffSquad(role: TeamRosterStaffRole, squadId: string) {
    setMemberConfigDraftEnabledStaffRoles((current) => uniqueValues([...current, role]));
    setMemberConfigDraftStaffSquadIdsByRole((current) => {
      const currentRoleSquads = current[role] ?? [];
      const isSelected = currentRoleSquads.includes(squadId);
      const nextRoleSquads = isSelected
        ? currentRoleSquads.filter((item) => item !== squadId)
        : [...currentRoleSquads, squadId];

      if (role === 'COMMITTEE' && isSelected) {
        setMemberConfigDraftHeadCoachFramesBySquadId((currentFrames) => {
          const nextFrames = { ...currentFrames };
          delete nextFrames[squadId];
          return nextFrames;
        });
      }

      return {
        ...current,
        [role]: nextRoleSquads,
      };
    });
  }

  function handleChangeMemberConfigFramePositions(
    squadId: string,
    frameType: TeamRosterPlayerFrameType,
    positionCodes: ModalityPositionCode[],
  ) {
    setMemberConfigDraftPlayerFrameContextsBySquadId((current) => ({
      ...current,
      [squadId]: {
        ...(current[squadId] ?? {}),
        [frameType]: uniqueValues(positionCodes),
      },
    }));
  }

  function handleChangeMemberConfigJerseyNumber(squadId: string, frameType: TeamRosterPlayerFrameType, value: string) {
    const numericValue = value.replace(/\D/g, '').slice(0, 3);
    const jerseyNumber = numericValue ? Number(numericValue) : null;

    setMemberConfigDraftJerseyNumbersBySquadFrame((current) => ({
      ...current,
      [squadId]: {
        ...(current[squadId] ?? {}),
        [frameType]: jerseyNumber && jerseyNumber > 0 ? jerseyNumber : null,
      },
    }));
  }

  function toggleMemberConfigStaffRole(role: TeamRosterStaffRole, enabled: boolean) {
    setMemberConfigDraftEnabledStaffRoles((current) => {
      if (enabled) {
        return uniqueValues([...current, role]);
      }

      const nextRoles = current.filter((item) => item !== role);
      return role === 'DIRECTOR' ? nextRoles.filter((item) => item !== 'PRESIDENT') : nextRoles;
    });

    if (!enabled) {
      setMemberConfigDraftStaffSquadIdsByRole((current) => {
        const next = { ...current };
        delete next[role];

        if (role === 'DIRECTOR') {
          delete next.PRESIDENT;
        }

        return next;
      });

      if (role === 'COMMITTEE') {
        setMemberConfigDraftHeadCoachFramesBySquadId({});
      }
    }

    if (enabled && singleActiveTeamSquad) {
      setMemberConfigDraftStaffSquadIdsByRole((current) => ({
        ...current,
        [role]: uniqueValues([...(current[role] ?? []), singleActiveTeamSquad.id]),
      }));
    }
  }

  function toggleMemberConfigHeadCoachFrame(squadId: string, frameType: TeamRosterStaffFrameType) {
    setMemberConfigDraftEnabledStaffRoles((current) => uniqueValues([...current, 'COMMITTEE']));
    setMemberConfigDraftStaffSquadIdsByRole((current) => ({
      ...current,
      COMMITTEE: uniqueValues([...(current.COMMITTEE ?? []), squadId]),
    }));

    setMemberConfigDraftHeadCoachFramesBySquadId((current) => {
      const currentFrames = current[squadId] ?? [];
      const nextFrames = currentFrames.includes(frameType)
        ? currentFrames.filter((item) => item !== frameType)
        : [...currentFrames, frameType];
      const next = { ...current };

      if (nextFrames.length) {
        next[squadId] = nextFrames;
      } else {
        delete next[squadId];
      }

      return next;
    });
  }

  async function handlePickMemberConfigAvatarFromLibrary() {
    setFeedbackMessage(null);

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      setFeedbackMessage('Permissão para a galeria não foi concedida.');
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

    await handleTemporaryMemberConfigAvatarUpload(result.assets[0], 'gallery');
  }

  async function handlePickMemberConfigAvatarFromCamera() {
    setFeedbackMessage(null);

    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      setFeedbackMessage('Permissão para a câmera não foi concedida.');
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

    await handleTemporaryMemberConfigAvatarUpload(result.assets[0], 'camera');
  }

  async function handleTemporaryMemberConfigAvatarUpload(
    asset: ImagePicker.ImagePickerAsset,
    source: 'camera' | 'gallery',
  ) {
    if (!asset.base64 || !asset.mimeType) {
      setFeedbackMessage('Não foi possível preparar a imagem agora.');
      return;
    }

    setIsMemberConfigAvatarUploading(true);

    try {
      const dataUrl = `data:${asset.mimeType};base64,${asset.base64}`;
      const byteSize = typeof asset.fileSize === 'number' ? asset.fileSize : Math.ceil((asset.base64.length * 3) / 4);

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

      setMemberConfigDraftAvatarUploadToken(uploadResult.uploadToken);
      setMemberConfigDraftAvatarUrl(uploadResult.publicUrl);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível enviar a foto agora.';
      setFeedbackMessage(message);
    } finally {
      setIsMemberConfigAvatarUploading(false);
    }
  }

  async function handleSaveMemberConfig() {
    if (!selectedMember) {
      return;
    }

    if (memberConfigDraftIsPlayer && !isBinaryPersonGender(memberConfigDraftGender)) {
      setFeedbackMessage('Informe Masculino ou Feminino para configurar categorias de atleta.');
      return;
    }

    try {
      setIsMemberConfigSaving(true);
      setFeedbackMessage(null);

      await saveTeamRosterMemberConfig(selectedMember.id, {
        addAsPlayer: memberConfigDraftIsPlayer && !selectedMember.teamPlayerId,
        avatarUploadToken: selectedMember.hasLinkedUser ? null : memberConfigDraftAvatarUploadToken,
        fullName: selectedMember.hasLinkedUser ? null : memberConfigDraftFullName.trim(),
        gender: memberConfigDraftGender,
        jerseyNumbersBySquadFrame: buildMemberConfigJerseyNumbersPayload(
          memberConfigDraftSquadIds,
          memberConfigDraftJerseyNumbersBySquadFrame,
          memberConfigDraftPlayerFrameContextsBySquadId,
        ),
        playerFrameAssignments: buildMemberConfigPlayerFramePayload(memberConfigDraftSquadIds, memberConfigDraftPlayerFrameContextsBySquadId),
        positionCodesByModality: memberConfigDraftIsPlayer
          ? buildMemberConfigPositionPayloadFromFrames(team.modalities, memberConfigDraftSquadIds, memberConfigDraftPlayerFrameContextsBySquadId, squads)
          : {},
        staffSquadIdsByRole: buildMemberConfigStaffPayload(memberConfigDraftStaffSquadIdsByRole),
        staffFrameAssignments: buildMemberConfigHeadCoachPayload(
          memberConfigDraftStaffSquadIdsByRole,
          memberConfigDraftHeadCoachFramesBySquadId,
        ),
        nickname: selectedMember.hasLinkedUser ? null : memberConfigDraftNickname.trim(),
        squadIds: memberConfigDraftIsPlayer ? memberConfigDraftSquadIds : [],
      });
      await reloadRoster();
      closeMemberConfigModal();
      setFeedbackMessage('Configurações do integrante salvas.');
    } catch (error) {
      console.warn('Could not save team member squads.', error);
      setFeedbackMessage('Não foi possível salvar as configurações do integrante agora.');
    } finally {
      setIsMemberConfigSaving(false);
    }
  }

  async function handleConfirmStartPresidencyElection() {
    if (!selectedMember || !currentUserRosterMember) {
      return;
    }

    if (!canCurrentRosterMemberStartPresidencyElection(currentUserRosterMember, selectedMember)) {
      setPresidencyElectionFeedbackMessage('Apenas diretores podem abrir votação para presidência de outro diretor.');
      return;
    }

    try {
      setIsPresidencyElectionSaving(true);
      setPresidencyElectionFeedbackMessage(null);

      await startTeamPresidencyElection({
        candidateTeamMemberId: selectedMember.id,
        createdByTeamMemberId: currentUserRosterMember.id,
        teamId: team.id,
      });

      setIsPresidencyElectionConfirmOpen(false);
      setFeedbackMessage(`Votação aberta para indicar ${selectedMember.displayName} à presidência.`);
    } catch (error) {
      console.warn('Could not start team presidency election.', error);
      setPresidencyElectionFeedbackMessage('Não foi possível abrir a votação para presidência agora.');
    } finally {
      setIsPresidencyElectionSaving(false);
    }
  }

  async function handleSaveQuickAdd(draft: QuickPersonDraft) {
    const fullName = draft.fullName.trim();
    const nickname = draft.nickname.trim();

    if (!fullName && !nickname) {
      setQuickAddFeedbackMessage('Preencha ao menos nome ou apelido para cadastrar o integrante.');
      return;
    }

    if (!draft.addAsPlayer && !draft.addAsCommittee && !draft.addAsDirector) {
      setQuickAddFeedbackMessage('Selecione jogador, comissão ou diretoria para cadastrar o integrante.');
      return;
    }

    if (draft.addAsPresident) {
      setQuickAddFeedbackMessage('Presidência ainda depende de usuário vinculado. Salve como comissão, diretoria ou jogador por enquanto.');
      return;
    }

    try {
      setIsQuickAddSaving(true);
      setQuickAddFeedbackMessage(null);
      setFeedbackMessage(null);

      await createQuickTeamRosterPerson(team.id, {
        addAsCommittee: draft.addAsCommittee,
        addAsDirector: draft.addAsDirector,
        addAsPlayer: draft.addAsPlayer,
        avatarUploadToken: draft.avatarUploadToken,
        dominantFoot: draft.dominantFoot,
        fullName,
        gender: draft.gender,
        modality: draft.addAsPlayer ? draft.modality : null,
        nickname,
        positionCodes: draft.addAsPlayer ? draft.positionCodes : [],
        shirtNumber: draft.addAsPlayer ? draft.shirtNumber : null,
        sportContexts: draft.addAsPlayer ? draft.sportContexts : {},
      });

      await reloadRoster();
      setFeedbackMessage('Integrante salvo no banco.');
      closeQuickAddModal();
    } catch (error) {
      console.warn('Could not save quick roster person.', error);
      setQuickAddFeedbackMessage('Não foi possível salvar o integrante agora.');
    } finally {
      setIsQuickAddSaving(false);
    }
  }

  async function applyRosterContextSelection(nextSelection: TeamContextSelection) {
    setSelectedRosterModality(nextSelection.modality ?? rosterModalities[0]);
    setSelectedSquadId(nextSelection.squadId);

    try {
      await saveTeamContextPreference(team.id, nextSelection);
    } catch {
      // Preference persistence should not block roster browsing.
    }
  }

  function handleChangeContextModality(value: SportModality[]) {
    const nextSelection = resolveTeamContextSelection(activeTeamSquads, {
      modality: value[0] ?? null,
    });

    void applyRosterContextSelection(nextSelection);
  }

  function handleChangeContextAgeCategory(value: TeamSquad['age_category'][]) {
    const nextSelection = resolveTeamContextSelection(activeTeamSquads, {
      ageCategory: value[0] ?? null,
      modality: contextSelection.modality,
    });

    void applyRosterContextSelection(nextSelection);
  }

  function handleChangeContextGender(value: TeamSquad['gender_category'][]) {
    const nextSelection = resolveTeamContextSelection(activeTeamSquads, {
      ageCategory: contextSelection.ageCategory,
      genderCategory: value[0] ?? null,
      modality: contextSelection.modality,
    });

    void applyRosterContextSelection(nextSelection);
  }

  function handleOpenContextFilter(filter: TeamContextFilterKey) {
    if (openContextFilter === filter) {
      setOpenContextFilter(null);
      setOpenContextFilterLayout(null);
      return;
    }

    if (!getTeamContextDropdownOptions(filter, visibleContextFilters, contextSelection).length) {
      setOpenContextFilter(null);
      setOpenContextFilterLayout(null);
      return;
    }

    const triggerRef = filterTriggerRefs.current[filter];
    if (!triggerRef) {
      setOpenContextFilter(filter);
      setOpenContextFilterLayout(null);
      return;
    }

    triggerRef.measureInWindow((x, y, layoutWidth, layoutHeight) => {
      setOpenContextFilter(filter);
      setOpenContextFilterLayout({
        height: layoutHeight,
        width: layoutWidth,
        x,
        y,
      });
    });
  }

  function handleSelectOpenContextOption(value: string) {
    if (openContextFilter === 'modality') {
      handleChangeContextModality([value as SportModality]);
    }

    if (openContextFilter === 'ageCategory') {
      handleChangeContextAgeCategory([value as TeamSquad['age_category']]);
    }

    if (openContextFilter === 'gender') {
      handleChangeContextGender([value as TeamSquad['gender_category']]);
    }

    setOpenContextFilter(null);
    setOpenContextFilterLayout(null);
  }

  return (
    <View className="flex-1" style={{ backgroundColor: experienceTheme.surfaceBase }} {...hookProps('team-roster-container-main')}>
      <View
        className="overflow-hidden bg-black/50"
        style={{ height: TEAM_CONTEXT_HEADER_HEIGHT }}
        {...hookProps('team-roster-container-context-header')}
      >
        <TeamContextHeader
          contextFilterCapacity={contextFilterCapacity}
          contextSelection={contextSelection}
          filterTriggerRefs={filterTriggerRefs}
          hookPrefix="team-roster"
          isCompact={isCompact}
          onBack={onBack}
          onOpenContextFilter={handleOpenContextFilter}
          openContextFilter={openContextFilter}
          renderRightAction={() => (
            <TeamContextHeaderIconButton
              hookId="team-roster-button-quick-add"
              iconName="person-add-outline"
              isCompact={isCompact}
              onPress={openQuickAddModal}
              theme={experienceTheme}
            />
          )}
          theme={experienceTheme}
          visibleContextFilters={visibleContextFilters}
        />
      </View>
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-[110px]"
        showsVerticalScrollIndicator={false}
        {...hookProps('team-roster-container-scroll')}
      >
        <View
          className="self-center w-full gap-4 pt-3"
          style={{ maxWidth: shellWidth, paddingHorizontal: pageHorizontalPadding }}
          {...hookProps('team-roster-container-shell')}
        >
          <View {...hookProps('team-roster-card-summary')}>
            <View className="w-full flex-row gap-3" {...hookProps('team-roster-container-summary-metrics')}>
              <RosterMetricCard label="Integrantes" theme={experienceTheme} value={contextRosterMembers.length} {...hookProps('team-roster-metric-members')} />
              <RosterMetricCard label="Jogadores" theme={experienceTheme} value={contextPlayerMembers.length} {...hookProps('team-roster-metric-players')} />
              <RosterMetricCard label="Usuários" theme={experienceTheme} value={contextLinkedUserCount} {...hookProps('team-roster-metric-linked-users')} />
            </View>
          </View>

          {/*{feedbackMessage ? (
            <View
              className="rounded-xl border px-4 py-3"
              style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
              {...hookProps('team-roster-container-feedback')}
            >
              <Text className="text-base leading-5" style={{ color: experienceTheme.textMuted }} {...hookProps('team-roster-text-feedback')}>
                {feedbackMessage}
              </Text>
            </View>
          ) : null}*/}

          {isLoading ? (
            <View
              className="rounded-xl border p-4"
              style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
              {...hookProps('team-roster-card-loading')}
            >
              <Text className="text-[1rem] leading-6" style={{ color: experienceTheme.textMuted }}>
                Carregando elenco...
              </Text>
            </View>
          ) : (
            <View className="gap-4" {...hookProps('team-roster-container-sections')}>
              <RosterPlayersByModality
                members={members}
                isCompact={isCompact}
                modalities={[selectedRosterModality]}
                onSelectModality={setSelectedRosterModality}
                onSelectSquad={setSelectedSquadId}
                selectedAgeCategory={contextSelection.ageCategory}
                selectedModality={selectedRosterModality}
                selectedSquadId={selectedSquadId}
                squads={activeSquads}
                onOpenMemberConfig={openMemberConfig}
                team={team}
                theme={experienceTheme}
              />
              <AppView
                className="w-full"
                gap={16}
                grid={{ base: 1, md: 2 }}
                {...hookProps('team-roster-container-sections-cards')}
              >
                <AppView span={{ base: 1, md: 1}}>
                  <RosterSection
                    emptyLabel="Nenhum integrante de comissão cadastrado ainda."
                    iconName="people-outline"
                    members={contextCommitteeMembers}
                    isCompact={isCompact}
                    onOpenMemberConfig={openMemberConfig}
                    sectionKey="committee"
                    theme={experienceTheme}
                    title="Comissão"
                  />
                </AppView>
                <AppView span={{ base: 1, md: 1}}>
                  <RosterSection
                    emptyLabel="Nenhum diretor cadastrado ainda."
                    iconName="briefcase-outline"
                    members={contextDirectorMembers}
                    isCompact={isCompact}
                    onOpenMemberConfig={openMemberConfig}
                    sectionKey="directors"
                    theme={experienceTheme}
                    title="Diretoria"
                  />
                </AppView>
                <AppView span={{ base: 1, md: 1}}>
                  <RosterSection
                    emptyLabel="Nenhuma presidência cadastrada ainda."
                    iconFamily="material-community"
                    iconName="crown-outline"
                    members={contextPresidentMembers}
                    isCompact={isCompact}
                    onOpenMemberConfig={openMemberConfig}
                    sectionKey="presidents"
                    theme={experienceTheme}
                    title="Presidência"
                  />
                </AppView>

              </AppView>

            </View>
          )}
        </View>
      </ScrollView>

      <TeamContextDropdownLayer
        dropdown={openContextDropdown}
        hookPrefix="team-roster"
        layout={openContextFilterLayout}
        onClose={() => {
          setOpenContextFilter(null);
          setOpenContextFilterLayout(null);
        }}
        onSelect={handleSelectOpenContextOption}
        openFilter={openContextFilter}
        screenWidth={width}
        theme={experienceTheme}
      />

      <AppBottomBar
        activeKey={null}
        hasUnreadNotifications={hasUnreadNotifications}
        isProfileMenuOpen={isProfileMenuOpen}
        onCloseProfileMenu={onCloseProfileMenu}
        onLogoutPress={onLogoutPress}
        onNotificationsPress={onOpenNotifications}
        onOpenProfilePress={onOpenProfilePress}
        onProfilePress={onProfilePress}
        onSearchPress={onOpenSearch}
        profileAvatarUrl={profileAvatarUrl}
        theme={experienceTheme}
      />

      <Modal animationType="fade" transparent visible={isQuickAddOpen} onRequestClose={closeQuickAddModal}>
        <View className="flex-1 items-center justify-center bg-black/70 px-4" {...hookProps('team-roster-modal-quick-add-overlay')}>
          <View className="w-full max-w-[420px]" {...hookProps('team-roster-modal-quick-add-card')}>
            <QuickPersonFlow
              availableModalityFrameCounts={team.modality_frame_counts}
              availableModalities={team.modalities.length ? team.modalities : ['FUTSAL']}
              availablePlayerSquads={activeTeamSquads}
              canAssignLeadershipRoles
              initialDraft={INITIAL_QUICK_PERSON_DRAFT}
              isSubmitting={isQuickAddSaving}
              mode="roster"
              onCancel={closeQuickAddModal}
              onSubmit={handleSaveQuickAdd}
              theme={experienceTheme}
            />
            {quickAddFeedbackMessage ? (
              <View
                className="mt-3 rounded-lg border px-4 py-3"
                style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
                {...hookProps('team-roster-modal-quick-add-feedback')}
              >
                <Text className="text-base leading-5" style={{ color: experienceTheme.textMuted }}>
                  {quickAddFeedbackMessage}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal animationType="fade" transparent visible={isMemberConfigOpen} onRequestClose={closeMemberConfigModal}>
        <View className="flex-1 items-center justify-center bg-black/70 px-4 py-6" {...hookProps('team-roster-modal-member-config-overlay')}>
          <View
            className="w-full max-w-[430px] overflow-hidden rounded-xl border"
            style={{
              backgroundColor: experienceTheme.surfaceCard,
              borderColor: experienceTheme.borderDefault,
              maxHeight: memberConfigModalMaxHeight,
            }}
            {...hookProps('team-roster-modal-member-config-card')}
          >
          <ScrollView
            contentContainerClassName="gap-4 p-4"
            showsVerticalScrollIndicator={false}
            {...hookProps('team-roster-modal-member-config-scroll')}
          >
            <View className="flex-row items-start justify-between gap-3" {...hookProps('team-roster-modal-member-config-header')}>
              <View className="min-w-0 flex-1">
                <Text className="font-slab text-4xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-roster-modal-member-config-title')}>
                  Perfil do integrante
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                className="h-9 w-9 items-center justify-center rounded-lg"
                onPress={closeMemberConfigModal}
                {...hookProps('team-roster-button-close-member-config')}
              >
                <Ionicons color={experienceTheme.textMuted} name="close-outline" size={24} />
              </Pressable>
            </View>

            {selectedMember && memberConfigMode === 'edit' && !selectedMember.hasLinkedUser ? (
              <View className="gap-4" {...hookProps('team-roster-container-member-config-operational-identity')}>
                <ImagePreviewCard
                  entityType="person"
                  hookId="team-roster-member-config-avatar-preview"
                  imageUri={memberConfigDraftAvatarUrl}
                  isUploading={isMemberConfigAvatarUploading}
                  onPickFromCamera={() => void handlePickMemberConfigAvatarFromCamera()}
                  onPickFromLibrary={() => void handlePickMemberConfigAvatarFromLibrary()}
                  theme={experienceTheme}
                  title=""
                />

                <MemberConfigTextField
                  hookId="team-roster-field-member-config-full-name"
                  label="Nome completo"
                  onChangeText={setMemberConfigDraftFullName}
                  placeholder="Ex.: Eduardo Lima"
                  theme={experienceTheme}
                  value={memberConfigDraftFullName}
                />

                <MemberConfigTextField
                  hookId="team-roster-field-member-config-nickname"
                  label="Apelido"
                  onChangeText={setMemberConfigDraftNickname}
                  placeholder="Ex.: Dudu"
                  theme={experienceTheme}
                  value={memberConfigDraftNickname}
                />
              </View>
            ) : (
              <PersonAvatarSummary
                avatarBorderColor={experienceTheme.surfaceBase}
                avatarUrl={selectedMember?.avatarUrl ?? null}
                hookId="team-roster-modal-member-config-identity"
                name={selectedMember?.displayName ?? 'Integrante'}
                nameClassName="min-w-0 flex-1 text-2xl font-slab uppercase"
                showName
                showNumber={false}
                showPositions={false}
                theme={experienceTheme}
              />
            )}

            {selectedMember ? (
              <OptionSelectField
                mode={memberConfigMode}
                label="Gênero da pessoa"
                modalTitle={memberConfigDraftIsPlayer ? 'Gênero do atleta' : 'Gênero da pessoa'}
                onChange={(value) => handleChangeMemberConfigGender(value[0] ?? null)}
                options={memberConfigDraftIsPlayer ? PLAYER_PERSON_GENDER_OPTIONS : PERSON_GENDER_OPTIONS}
                placeholder="Selecionar gênero"
                searchPlaceholder="Buscar gênero"

                selectionMode="single"
                theme={experienceTheme}
                value={memberConfigDraftGender ? [memberConfigDraftGender] : []}
                searchEnabled={false}
                selectedBorderHighlight={false}
                {...hookProps('team-roster-select-member-config-person-gender')}
              />
            ) : null}

            {selectedMember && (memberConfigMode === 'edit' || memberConfigDraftIsPlayer) ? (
              <View
                className="gap-3 rounded-xl border p-3"
                style={{
                  backgroundColor: experienceTheme.surfaceBase,
                  borderColor: memberConfigDraftIsPlayer ? experienceTheme.accentPrimary : experienceTheme.borderDefault,
                }}
                {...hookProps('team-roster-container-member-config-player-toggle')}
              >
                <View className="min-h-[36px] flex-row items-center justify-between gap-3">
                  <View className="min-w-0 flex-1 flex-row items-center gap-2">
                    <Ionicons color={experienceTheme.accentPrimary} name="football-outline" size={18} />
                    <Text className="min-w-0 flex-1 text-xl font-bold leading-6" style={{ color: experienceTheme.textPrimary }} {...hookProps('team-roster-text-member-config-player-toggle')}>
                      Jogador
                    </Text>
                  </View>

                  {memberConfigMode === 'edit' ? (
                    <Pressable
                      accessibilityRole="switch"
                      accessibilityState={{ checked: memberConfigDraftIsPlayer, disabled: Boolean(selectedMember.teamPlayerId) }}
                      className="h-[28px] w-[48px] justify-center rounded-full px-[3px]"
                      disabled={Boolean(selectedMember.teamPlayerId)}
                      onPress={() => {
                        setMemberConfigDraftIsPlayer((current) => {
                          const nextIsPlayer = !current;

                          if (nextIsPlayer && singleActiveTeamSquad) {
                            ensureSinglePlayerContextDraft(singleActiveTeamSquad);
                          } else if (nextIsPlayer && !isBinaryPersonGender(memberConfigDraftGender)) {
                            setMemberConfigDraftGender(null);
                            setMemberConfigDraftSquadIds([]);
                            setMemberConfigDraftPlayerFrameContextsBySquadId({});
                            setMemberConfigDraftJerseyNumbersBySquadFrame({});
                            setMemberConfigDraftPositionCodesByModality({});
                          }

                          return nextIsPlayer;
                        });
                      }}
                      style={{
                        backgroundColor: memberConfigDraftIsPlayer ? `${experienceTheme.accentPrimary}55` : experienceTheme.borderDefault,
                        opacity: selectedMember.teamPlayerId ? 0.7 : 1,
                      }}
                      {...hookProps('team-roster-switch-member-config-player')}
                    >
                      <View
                        className="h-[22px] w-[22px] rounded-full"
                        style={{
                          alignSelf: memberConfigDraftIsPlayer ? 'flex-end' : 'flex-start',
                          backgroundColor: memberConfigDraftIsPlayer ? experienceTheme.accentPrimary : experienceTheme.textMuted,
                        }}
                      />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {selectedMember && memberConfigDraftIsPlayer ? (
              <View className="gap-4" {...hookProps('team-roster-container-member-config-squads')}>
                {shouldShowMemberConfigSportContextSelection ? (
                  <>
                    {memberConfigMode === 'edit' ? (
                      <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-roster-text-member-config-description')}>
                        Selecione em quais categorias este jogador participa.
                      </Text>
                    ) : null}

                    {team.modalities.map((modality) => {
                      const modalitySquads = activeTeamSquads.filter(
                        (squad) =>
                          squad.modality === modality
                          && teamRosterPresentation.isSquadCompatibleWithPersonGender(squad, memberConfigDraftGender)
                          && (memberConfigMode === 'edit' || memberConfigDraftSquadIds.includes(squad.id)),
                      );
                      const hasSelectedModalitySquad = hasSelectedSquadForModality(memberConfigDraftSquadIds, modalitySquads, modality);

                      if (!modalitySquads.length) {
                        return null;
                      }

                      return (
                        <View
                          className="gap-3 rounded-lg border p-3"
                          key={modality}
                          style={{ backgroundColor: experienceTheme.surfaceBase, borderColor: experienceTheme.borderDefault }}
                          {...hookProps(`team-roster-container-member-config-squads-${modality.toLowerCase()}`)}
                        >
                          <View className="flex-row items-center gap-2">
                            <Ionicons color={experienceTheme.accentPrimary} name="football-outline" size={18} />
                            <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.textPrimary }} {...hookProps(`team-roster-text-member-config-squads-${modality.toLowerCase()}`)}>
                              {getModalityLabel(modality)}
                            </Text>
                          </View>

                          <View className="flex-row flex-wrap gap-2" {...hookProps(`team-roster-container-member-config-squad-options-${modality.toLowerCase()}`)}>
                            {modalitySquads.map((squad) => {
                              const isSelected = memberConfigDraftSquadIds.includes(squad.id);

                              return (
                                <Pressable
                                  accessibilityRole="button"
                                  className="rounded-lg border px-4 py-2"
                                  disabled={memberConfigMode === 'view'}
                                  key={squad.id}
                                  onPress={() => toggleMemberConfigSquad(squad.id)}
                                  style={{
                                    backgroundColor: isSelected ? experienceTheme.accentPrimary : experienceTheme.surfaceCard,
                                    borderColor: isSelected ? experienceTheme.accentPrimary : experienceTheme.borderDefault,
                                  }}
                                  {...hookProps(`team-roster-button-member-config-squad-${squad.id}`)}
                                >
                                  <Text
                                    className="text-base font-bold leading-6"
                                    style={{ color: isSelected ? experienceTheme.accentOnPrimary : experienceTheme.textPrimary }}
                                    {...hookProps(`team-roster-text-member-config-squad-${squad.id}`)}
                                  >
                                    {getSquadLabel(squad)}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>

                          {hasSelectedModalitySquad ? (
                            <View className="gap-3" {...hookProps(`team-roster-container-member-config-player-frames-${modality.toLowerCase()}`)}>
                              {modalitySquads
                                .filter((squad) => memberConfigDraftSquadIds.includes(squad.id))
                                .map((squad) => (
                                  <PlayerFramePositionEditor
                                    frameCount={team.modality_frame_counts[squad.modality] ?? 1}
                                    frameContext={memberConfigDraftPlayerFrameContextsBySquadId[squad.id] ?? {}}
                                    key={squad.id}
                                    jerseyNumbersByFrame={memberConfigDraftJerseyNumbersBySquadFrame[squad.id] ?? {}}
                                    mode={memberConfigMode}
                                    onChangeJerseyNumber={(frameType, value) => handleChangeMemberConfigJerseyNumber(squad.id, frameType, value)}
                                    onChangePositions={(frameType, positionCodes) => handleChangeMemberConfigFramePositions(squad.id, frameType, positionCodes)}
                                    positionOptions={teamRosterPresentation.getPositionSelectOptions(squad.modality)}
                                    squad={squad}
                                    theme={experienceTheme}
                                  />
                                ))}
                            </View>
                          ) : null}

                          {false && hasSelectedModalitySquad ? (
                            <OptionSelectField
                              mode={memberConfigMode}
                              label={`Posição - ${getModalityLabel(modality)}`}
                              modalTitle={`Posição - ${getModalityLabel(modality)}`}
                              onChange={(value) => handleChangeMemberConfigPositions(modality, value)}
                              options={teamRosterPresentation.getPositionSelectOptions(modality)}
                              placeholder="Selecionar posições"
                              searchPlaceholder="Buscar posição"
                              selectionMode="multi"
                              theme={experienceTheme}
                              value={memberConfigDraftPositionCodesByModality[modality] ?? []}
                              {...hookProps(`team-roster-select-member-config-positions-${modality.toLowerCase()}`)}
                            />
                          ) : null}
                        </View>
                      );
                    })}
                  </>
                ) : singleActiveTeamSquad && (memberConfigMode === 'edit' || memberConfigDraftSquadIds.includes(singleActiveTeamSquad.id)) ? (
                  <View className="gap-3" {...hookProps('team-roster-container-member-config-single-player-context')}>
                    <PlayerFramePositionEditor
                      frameCount={team.modality_frame_counts[singleActiveTeamSquad.modality] ?? 1}
                      frameContext={memberConfigDraftPlayerFrameContextsBySquadId[singleActiveTeamSquad.id] ?? {}}
                      jerseyNumbersByFrame={memberConfigDraftJerseyNumbersBySquadFrame[singleActiveTeamSquad.id] ?? {}}
                      mode={memberConfigMode}
                      onChangeJerseyNumber={(frameType, value) => handleChangeMemberConfigJerseyNumber(singleActiveTeamSquad.id, frameType, value)}
                      onChangePositions={(frameType, positionCodes) => handleChangeMemberConfigFramePositions(singleActiveTeamSquad.id, frameType, positionCodes)}
                      positionOptions={teamRosterPresentation.getPositionSelectOptions(singleActiveTeamSquad.modality)}
                      squad={singleActiveTeamSquad}
                      theme={experienceTheme}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}

            {selectedMember && (memberConfigMode === 'edit' || memberConfigDraftEnabledStaffRoles.length) ? (
            <MemberStaffAssignmentsEditor
              draftSquadIdsByRole={memberConfigDraftStaffSquadIdsByRole}
              enabledRoles={memberConfigDraftEnabledStaffRoles}
              headCoachFramesBySquadId={memberConfigDraftHeadCoachFramesBySquadId}
              frameCounts={team.modality_frame_counts}
              isSelfMember={!isCurrentUserAppAdmin && Boolean(currentUserPersonId && selectedMember.personId === currentUserPersonId)}
              mode={memberConfigMode}
              onToggleRole={toggleMemberConfigStaffRole}
                onToggleHeadCoachFrame={toggleMemberConfigHeadCoachFrame}
                onToggleSquad={toggleMemberConfigStaffSquad}
                shouldShowSportContextSelection={shouldShowMemberConfigSportContextSelection}
                singleActiveSquad={singleActiveTeamSquad}
                squads={activeTeamSquads}
                theme={experienceTheme}
              />
            ) : null}

            {memberConfigMode === 'view' && canStartSelectedMemberPresidencyElection && selectedMember ? (
              <Pressable
                accessibilityRole="button"
                className="gap-3 rounded-xl border p-3"
                disabled={isPresidencyElectionSaving}
                onPress={() => {
                  setPresidencyElectionFeedbackMessage(null);
                  setIsPresidencyElectionConfirmOpen(true);
                }}
                style={{ backgroundColor: experienceTheme.surfaceBase, borderColor: experienceTheme.borderDefault }}
                {...hookProps('team-roster-container-member-config-start-presidency-election')}
              >
                <View className="min-h-[36px] flex-row items-center justify-between gap-3">
                  <View className="min-w-0 flex-1 flex-row items-center gap-2">
                    <MaterialCommunityIcons color={experienceTheme.accentPrimary} name="crown-outline" size={18} />
                    <Text
                      className="min-w-0 flex-1 text-xl font-bold leading-6"
                      style={{ color: experienceTheme.textPrimary }}
                      {...hookProps('team-roster-text-member-config-start-presidency-election')}
                    >
                      Presidência
                    </Text>
                  </View>
                  <View
                    className="h-[28px] w-[48px] justify-center rounded-full px-[3px]"
                    style={{ backgroundColor: experienceTheme.borderDefault }}
                    {...hookProps('team-roster-switch-member-config-start-presidency-election')}
                  >
                    <View className="h-[22px] w-[22px] rounded-full" style={{ backgroundColor: experienceTheme.textMuted }} />
                  </View>
                </View>
              </Pressable>
            ) : null}

            {memberConfigMode === 'view' ? (
              <View className="w-full flex-row gap-4">
                <Pressable
                  accessibilityRole="button"
                  className="min-h-[54px] items-center justify-center rounded-lg px-[18px] flex-1"
                  disabled={isMemberConfigSaving}
                  onPress={closeMemberConfigModal}
                  style={{ borderColor: experienceTheme.accentPrimary, borderWidth: 1 }}
                  {...hookProps('team-roster-button-close-member-config-view')}
                >
                  <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentPrimary }}>
                    Fechar
                  </Text>
                </Pressable>

                {canEditSelectedMemberConfig ? (
                  <Pressable
                    accessibilityRole="button"
                    className="min-h-[54px] items-center justify-center rounded-lg px-[18px] flex-1"
                    disabled={!selectedMember}
                    onPress={() => setMemberConfigMode('edit')}
                    style={{ backgroundColor: experienceTheme.accentPrimary, opacity: selectedMember ? 1 : 0.6 }}
                    {...hookProps('team-roster-button-edit-member-config')}
                  >
                    <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }}>
                      Editar
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View className="w-full flex-row gap-4">
                <Pressable
                  accessibilityRole="button"
                  className="min-h-[54px] items-center justify-center rounded-lg px-[18px] flex-1"
                  disabled={isMemberConfigSaving}
                  onPress={handleCancelMemberConfigEdit}
                  style={{ borderColor: experienceTheme.accentPrimary, borderWidth: 1 }}
                  {...hookProps('team-roster-button-cancel-member-config')}
                >
                  <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-roster-text-cancel-member-config')}>
                    Cancelar
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  className="min-h-[54px] items-center justify-center rounded-lg px-[18px] flex-1"
                  disabled={isMemberConfigSaving || !selectedMember || Boolean(memberConfigDraftIsPlayer && !isBinaryPersonGender(memberConfigDraftGender))}
                  onPress={() => void handleSaveMemberConfig()}
                  style={{
                    backgroundColor: experienceTheme.accentPrimary,
                    opacity: isMemberConfigSaving || !selectedMember || Boolean(memberConfigDraftIsPlayer && !isBinaryPersonGender(memberConfigDraftGender)) ? 0.6 : 1,
                  }}
                  {...hookProps('team-roster-button-save-member-config')}
                >
                  <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }} {...hookProps('team-roster-text-save-member-config')}>
                    {isMemberConfigSaving ? 'Salvando...' : 'Salvar'}
                  </Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent
        visible={isPresidencyElectionConfirmOpen}
        onRequestClose={() => {
          setPresidencyElectionFeedbackMessage(null);
          setIsPresidencyElectionConfirmOpen(false);
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-roster-modal-presidency-election-confirm-overlay')}>
          <View
            className="w-full max-w-[390px] gap-4 rounded-xl border p-4"
            style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
            {...hookProps('team-roster-modal-presidency-election-confirm-card')}
          >
            <View className="flex-row items-start justify-between gap-3">
              <Text
                className="min-w-0 flex-1 font-slab text-4xl uppercase"
                style={{ color: experienceTheme.accentPrimary }}
                {...hookProps('team-roster-text-presidency-election-confirm-title')}
              >
                Confirmar votação
              </Text>
              <Pressable
                accessibilityRole="button"
                className="h-9 w-9 items-center justify-center rounded-lg border"
                disabled={isPresidencyElectionSaving}
                onPress={() => {
                  setPresidencyElectionFeedbackMessage(null);
                  setIsPresidencyElectionConfirmOpen(false);
                }}
                style={{ borderColor: experienceTheme.borderDefault }}
                {...hookProps('team-roster-button-close-presidency-election-confirm')}
              >
                <Ionicons color={experienceTheme.textMuted} name="close-outline" size={22} />
              </Pressable>
            </View>

            <Text
              className="text-base leading-6"
              style={{ color: experienceTheme.textPrimary }}
              {...hookProps('team-roster-text-presidency-election-confirm-message')}
            >
              {`Você está abrindo uma votação para que "${selectedMember?.displayName ?? 'este dirigente'}" seja o novo presidente do time.`}
            </Text>

            {presidencyElectionFeedbackMessage ? (
              <View
                className="rounded-lg border px-3 py-2"
                style={{ backgroundColor: `${experienceTheme.accentPrimary}18`, borderColor: experienceTheme.borderDefault }}
                {...hookProps('team-roster-modal-presidency-election-confirm-feedback')}
              >
                <Text className="text-base font-bold leading-5" style={{ color: experienceTheme.textPrimary }}>
                  {presidencyElectionFeedbackMessage}
                </Text>
              </View>
            ) : null}

            <View className="flex-row gap-3 mt-2">
              <Pressable
                accessibilityRole="button"
                className="min-h-[50px] flex-1 items-center justify-center rounded-lg border px-4"
                disabled={isPresidencyElectionSaving}
                onPress={() => {
                  setPresidencyElectionFeedbackMessage(null);
                  setIsPresidencyElectionConfirmOpen(false);
                }}
                style={{ borderColor: experienceTheme.accentPrimary }}
                {...hookProps('team-roster-button-cancel-presidency-election-confirm')}
              >
                <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentPrimary }}>
                  Cancelar
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                className="min-h-[50px] flex-1 items-center justify-center rounded-lg px-4"
                disabled={isPresidencyElectionSaving}
                onPress={() => void handleConfirmStartPresidencyElection()}
                style={{
                  backgroundColor: experienceTheme.accentPrimary,
                  opacity: isPresidencyElectionSaving ? 0.65 : 1,
                }}
                {...hookProps('team-roster-button-confirm-presidency-election')}
              >
                <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }}>
                  {isPresidencyElectionSaving ? 'Abrindo...' : 'Confirmar'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function MemberConfigTextField({
  hookId,
  label,
  onChangeText,
  placeholder,
  theme,
  value,
}: {
  hookId: string;
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  theme: TeamExperienceTheme;
  value: string;
}) {
  return (
    <View className="gap-2" {...hookProps(hookId)}>
      <Text className="text-base font-bold leading-5" style={{ color: theme.accentPrimary }} {...hookProps(`${hookId}-label`)}>
        {label}
      </Text>
      <TextInput
        className="min-h-[48px] rounded-lg border px-3 text-base leading-5"
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        style={{
          backgroundColor: theme.surfaceBase,
          borderColor: theme.borderDefault,
          color: theme.textPrimary,
        }}
        value={value}
        {...hookProps(`${hookId}-input`)}
      />
    </View>
  );
}

function PlayerFramePositionEditor({
  frameContext,
  frameCount,
  jerseyNumbersByFrame,
  mode,
  onChangeJerseyNumber,
  onChangePositions,
  positionOptions,
  squad,
  theme,
}: {
  frameContext: Partial<Record<TeamRosterPlayerFrameType, ModalityPositionCode[]>>;
  frameCount: number;
  jerseyNumbersByFrame: Partial<Record<TeamRosterPlayerFrameType, number | null>>;
  mode: MemberConfigMode;
  onChangeJerseyNumber: (frameType: TeamRosterPlayerFrameType, value: string) => void;
  onChangePositions: (frameType: TeamRosterPlayerFrameType, positionCodes: ModalityPositionCode[]) => void;
  positionOptions: ReturnType<typeof getPositionSelectOptions>;
  squad: TeamSquad;
  theme: TeamExperienceTheme;
}) {
  const isEditMode = mode === 'edit';
  const frameOptions = getPlayerFrameOptions(frameCount);
  const initialFocusedFrameType = getInitialFocusedPlayerFrameType(frameOptions, frameContext);
  const [focusedFrameType, setFocusedFrameType] = useState<TeamRosterPlayerFrameType>(initialFocusedFrameType);
  const visibleFrameOptions = isEditMode
    ? frameOptions
    : frameOptions.filter((frameOption) => hasFramePositions(frameContext, frameOption.value));
  const selectedFrameOption = frameOptions.find((frameOption) => frameOption.value === focusedFrameType) ?? frameOptions[0];
  const editablePositionFrameOptions = selectedFrameOption ? [selectedFrameOption] : [];

  useEffect(() => {
    if (!frameOptions.some((frameOption) => frameOption.value === focusedFrameType)) {
      setFocusedFrameType(initialFocusedFrameType);
    }
  }, [focusedFrameType, frameOptions, initialFocusedFrameType]);

  if (!visibleFrameOptions.length) {
    return null;
  }

  return (
    <View className="gap-3" {...hookProps(`team-roster-container-member-config-player-frame-${squad.id}`)}>
      {isEditMode && frameCount > 1 ? (
        <View className="gap-2" {...hookProps(`team-roster-container-member-config-player-frame-options-${squad.id}`)}>
          <View className="flex-row gap-2">
            {frameOptions.map((frameOption) => {
              const isSelected = hasFramePositions(frameContext, frameOption.value);
              const isFocused = focusedFrameType === frameOption.value;

              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ checked: isSelected, selected: isFocused }}
                  className="min-h-[36px] flex-1 flex-row items-center justify-center gap-2 rounded-lg border px-3 py-2"
                  key={frameOption.value}
                  onPress={() => {
                    setFocusedFrameType(frameOption.value);
                  }}
                  style={{
                    backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceCard,
                    borderColor: isFocused || isSelected ? theme.accentPrimary : theme.borderDefault,
                  }}
                  {...hookProps(`team-roster-button-member-config-player-frame-${squad.id}-${frameOption.value.toLowerCase()}`)}
                >
                  <Text
                    className="text-center text-base font-bold leading-5"
                    style={{ color: isSelected ? theme.accentOnPrimary : theme.textPrimary }}
                  >
                    {frameOption.label}
                  </Text>
                  {isSelected ? (
                    <Ionicons color={theme.accentOnPrimary} name="checkmark-circle" size={15} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {(isEditMode ? editablePositionFrameOptions : visibleFrameOptions).map((frameOption) => {
        const jerseyNumber = jerseyNumbersByFrame[frameOption.value] ?? null;

        return (
          <View className="gap-3" key={frameOption.value} {...hookProps(`team-roster-container-member-config-frame-details-${squad.id}-${frameOption.value.toLowerCase()}`)}>
            <OptionSelectField
              label={frameCount > 1 ? `Posição - ${frameOption.label}` : `Posição - ${getModalityLabel(squad.modality)}`}
              mode={mode}
              modalTitle={frameCount > 1 ? `Posições - ${frameOption.label}` : `Posições - ${getModalityLabel(squad.modality)}`}
              onChange={(value) => onChangePositions(frameOption.value, value)}
              options={positionOptions}
              placeholder="Selecionar posições"
              searchPlaceholder="Buscar posição"
              selectionMode="multi"
              theme={theme}
              value={frameContext[frameOption.value] ?? []}
              {...hookProps(`team-roster-select-member-config-frame-positions-${squad.id}-${frameOption.value.toLowerCase()}`)}
            />

            {isEditMode || jerseyNumber ? (
              <View className="gap-2" {...hookProps(`team-roster-container-member-config-jersey-number-${squad.id}-${frameOption.value.toLowerCase()}`)}>
                <Text className="text-base font-bold leading-5" style={{ color: theme.accentPrimary }}>
                  {frameCount > 1 ? `Camisa - ${frameOption.label}` : 'Camisa'}
                </Text>
                {isEditMode ? (
                  <TextInput
                    className="min-h-[42px] w-[80px] rounded-lg border px-3 py-2 text-base leading-5"
                    keyboardType="number-pad"
                    maxLength={3}
                    onChangeText={(value) => onChangeJerseyNumber(frameOption.value, value)}
                    placeholder="Número da camisa"
                    placeholderTextColor={theme.textMuted}
                    style={{
                      backgroundColor: theme.surfaceBase,
                      borderColor: theme.borderDefault,
                      color: theme.textPrimary,
                    }}
                    value={jerseyNumber ? String(jerseyNumber) : ''}
                    {...hookProps(`team-roster-input-member-config-jersey-number-${squad.id}-${frameOption.value.toLowerCase()}`)}
                  />
                ) : (
                  <View
                    className="self-start rounded-full border px-3 py-1"
                    style={{ backgroundColor: theme.surfaceBase, borderColor: `${theme.textMuted}70` }}
                    {...hookProps(`team-roster-badge-member-config-jersey-number-${squad.id}-${frameOption.value.toLowerCase()}`)}
                  >
                    <Text className="text-base font-bold leading-5" style={{ color: theme.textMuted }}>
                      {jerseyNumber}
                    </Text>
                  </View>
                )}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
function MemberStaffAssignmentsEditor({
  draftSquadIdsByRole,
  enabledRoles,
  frameCounts,
  headCoachFramesBySquadId,
  isSelfMember,
  mode,
  onToggleRole,
  onToggleHeadCoachFrame,
  onToggleSquad,
  shouldShowSportContextSelection,
  singleActiveSquad,
  squads,
  theme,
}: {
  draftSquadIdsByRole: Partial<Record<TeamRosterStaffRole, string[]>>;
  enabledRoles: TeamRosterStaffRole[];
  frameCounts: TeamSummary['modality_frame_counts'];
  headCoachFramesBySquadId: Partial<Record<string, TeamRosterStaffFrameType[]>>;
  isSelfMember: boolean;
  mode: MemberConfigMode;
  onToggleRole: (role: TeamRosterStaffRole, enabled: boolean) => void;
  onToggleHeadCoachFrame: (squadId: string, frameType: TeamRosterStaffFrameType) => void;
  onToggleSquad: (role: TeamRosterStaffRole, squadId: string) => void;
  shouldShowSportContextSelection: boolean;
  singleActiveSquad: TeamSquad | null;
  squads: TeamSquad[];
  theme: TeamExperienceTheme;
}) {
  const isEditMode = mode === 'edit';
  const isDirectorEnabled = enabledRoles.includes('DIRECTOR');
  const shouldShowPresidentRole = !isSelfMember || enabledRoles.includes('PRESIDENT');
  const staffRoles: TeamRosterStaffRole[] = (isDirectorEnabled && shouldShowPresidentRole
    ? ['COMMITTEE', 'DIRECTOR', 'PRESIDENT']
    : ['COMMITTEE', 'DIRECTOR']);

  return (
    <View className="gap-4" {...hookProps('team-roster-container-member-config-staff-assignments')}>
      {staffRoles.map((role) => {
        const isRoleEnabled = enabledRoles.includes(role);

        if (!isEditMode && !isRoleEnabled) {
          return null;
        }

        return (
        <View
          className="gap-3 rounded-xl border p-3"
          key={role}
          style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
          {...hookProps(`team-roster-container-member-config-staff-${role.toLowerCase()}`)}
        >
          <View className="min-h-[36px] flex-row items-center justify-between gap-3">
            <View className="min-w-0 flex-1 flex-row items-center gap-2">
              {renderStaffRoleIcon(role, theme)}
              <Text className="min-w-0 flex-1 text-xl font-bold leading-6" style={{ color: theme.textPrimary }} {...hookProps(`team-roster-text-member-config-staff-${role.toLowerCase()}`)}>
                {STAFF_ROLE_LABELS[role]}
              </Text>
            </View>

            {isEditMode ? (
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: isRoleEnabled, disabled: !isEditMode }}
              className="h-[28px] w-[48px] justify-center rounded-full px-[3px]"
              disabled={!isEditMode}
              onPress={() => onToggleRole(role, !isRoleEnabled)}
              style={{ backgroundColor: isRoleEnabled ? `${theme.accentPrimary}55` : theme.borderDefault, opacity: isEditMode ? 1 : 0.85 }}
              {...hookProps(`team-roster-switch-member-config-staff-${role.toLowerCase()}`)}
            >
              <View
                className="h-[22px] w-[22px] rounded-full"
                style={{
                  alignSelf: isRoleEnabled ? 'flex-end' : 'flex-start',
                  backgroundColor: isRoleEnabled ? theme.accentPrimary : theme.textMuted,
                }}
              />
            </Pressable>
            ) : null}
          </View>

          {isRoleEnabled && !shouldShowSportContextSelection && singleActiveSquad ? (
            <SingleContextStaffRoleDetails
              draftSquadIdsByRole={draftSquadIdsByRole}
              frameCounts={frameCounts}
              headCoachFramesBySquadId={headCoachFramesBySquadId}
              isEditMode={isEditMode}
              onToggleHeadCoachFrame={onToggleHeadCoachFrame}
              role={role}
              squad={singleActiveSquad}
              theme={theme}
            />
          ) : null}

          {isRoleEnabled && shouldShowSportContextSelection ? (
          <View className="gap-3" {...hookProps(`team-roster-container-member-config-staff-modalities-${role.toLowerCase()}`)}>
                {MODALITY_OPTIONS.map((modality) => {
                  const roleSquadIds = draftSquadIdsByRole[role] ?? [];
                  const modalitySquads = squads.filter(
                    (squad) => squad.modality === modality && (isEditMode || roleSquadIds.includes(squad.id)),
                  );

              if (!modalitySquads.length) {
                return null;
              }

              return (
                <View className="gap-2" key={`${role}-${modality}`} {...hookProps(`team-roster-container-member-config-staff-${role.toLowerCase()}-${modality.toLowerCase()}`)}>
                  <Text className="text-[0.85rem] font-bold uppercase leading-4" style={{ color: theme.textMuted }}>
                    {getModalityLabel(modality)}
                  </Text>

                  <View className="gap-2" {...hookProps(`team-roster-container-member-config-staff-${role.toLowerCase()}-${modality.toLowerCase()}-squads`)}>
                    {modalitySquads.map((squad) => {
                      const isSelected = (draftSquadIdsByRole[role] ?? []).includes(squad.id);
                      const configuredHeadCoachFrames = headCoachFramesBySquadId[squad.id] ?? [];
                      const visibleHeadCoachFrameOptions = getStaffFrameOptions(frameCounts[squad.modality] ?? 1).filter((frameOption) => (
                        isEditMode || configuredHeadCoachFrames.includes(frameOption.value)
                      ));

                      return (
                        <View
                          className="gap-2"
                          key={squad.id}
                          {...hookProps(`team-roster-container-member-config-staff-${role.toLowerCase()}-squad-${squad.id}`)}
                        >
                          <Pressable
                            accessibilityRole="button"
                            className="self-start rounded-lg border px-4 py-2"
                            disabled={!isEditMode}
                            onPress={() => onToggleSquad(role, squad.id)}
                            style={{
                              backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceCard,
                              borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                              opacity: isEditMode || isSelected ? 1 : 0.55,
                            }}
                            {...hookProps(`team-roster-button-member-config-staff-${role.toLowerCase()}-squad-${squad.id}`)}
                          >
                            <Text
                              className="text-base font-bold leading-6"
                              style={{ color: isSelected ? theme.accentOnPrimary : theme.textPrimary }}
                              {...hookProps(`team-roster-text-member-config-staff-${role.toLowerCase()}-squad-${squad.id}`)}
                            >
                              {getSquadLabel(squad)}
                            </Text>
                          </Pressable>

                          {role === 'COMMITTEE' && isSelected && visibleHeadCoachFrameOptions.length ? (
                            <View className="gap-2" {...hookProps(`team-roster-container-member-config-head-coach-${squad.id}`)}>
                              <Text className="text-[0.75rem] font-bold uppercase leading-3" style={{ color: theme.textMuted }}>
                                Técnico por quadro
                              </Text>
                              <View className="gap-2">
                                {visibleHeadCoachFrameOptions.map((frameOption) => {
                                  const isHeadCoach = Boolean(configuredHeadCoachFrames.includes(frameOption.value));

                                  return (
                                    <View
                                      className="min-h-[40px] flex-row items-center justify-between gap-3 rounded-lg border px-3 py-2"
                                      key={frameOption.value}
                                      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
                                      {...hookProps(`team-roster-container-member-config-head-coach-${squad.id}-${frameOption.value.toLowerCase()}`)}
                                    >
                                      <Text className="text-base font-bold leading-5" style={{ color: theme.textPrimary }}>
                                        {frameOption.label}
                                      </Text>
                                      {isEditMode ? (
                                      <View className="flex-row items-center gap-2">
                                        <Text className="text-base font-bold leading-5" style={{ color: isHeadCoach ? theme.accentPrimary : theme.textMuted }}>Técnico</Text>
                                        <Pressable
                                          accessibilityRole="switch"
                                          accessibilityState={{ checked: isHeadCoach, disabled: !isEditMode }}
                                          className="h-[28px] w-[48px] justify-center rounded-full px-[3px]"
                                          disabled={!isEditMode}
                                          onPress={() => onToggleHeadCoachFrame(squad.id, frameOption.value)}
                                          style={{ backgroundColor: isHeadCoach ? `${theme.accentPrimary}55` : theme.borderDefault, opacity: isEditMode || isHeadCoach ? 1 : 0.55 }}
                                          {...hookProps(`team-roster-switch-member-config-head-coach-${squad.id}-${frameOption.value.toLowerCase()}`)}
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
                                      ) : null}
                                    </View>
                                  );
                                })}
                              </View>
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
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
  );
}

function SingleContextStaffRoleDetails({
  draftSquadIdsByRole,
  frameCounts,
  headCoachFramesBySquadId,
  isEditMode,
  onToggleHeadCoachFrame,
  role,
  squad,
  theme,
}: {
  draftSquadIdsByRole: Partial<Record<TeamRosterStaffRole, string[]>>;
  frameCounts: TeamSummary['modality_frame_counts'];
  headCoachFramesBySquadId: Partial<Record<string, TeamRosterStaffFrameType[]>>;
  isEditMode: boolean;
  onToggleHeadCoachFrame: (squadId: string, frameType: TeamRosterStaffFrameType) => void;
  role: TeamRosterStaffRole;
  squad: TeamSquad;
  theme: TeamExperienceTheme;
}) {
  if (role !== 'COMMITTEE') {
    return null;
  }

  const isSelected = Boolean(draftSquadIdsByRole.COMMITTEE?.includes(squad.id));
  const configuredHeadCoachFrames = headCoachFramesBySquadId[squad.id] ?? [];
  const visibleHeadCoachFrameOptions = getStaffFrameOptions(frameCounts[squad.modality] ?? 1).filter((frameOption) => (
    isEditMode || configuredHeadCoachFrames.includes(frameOption.value)
  ));

  if (!isSelected || !visibleHeadCoachFrameOptions.length) {
    return null;
  }

  return (
    <View className="gap-2" {...hookProps(`team-roster-container-member-config-head-coach-${squad.id}`)}>
      <Text className="text-[0.75rem] font-bold uppercase leading-3" style={{ color: theme.textMuted }}>
        Técnico por quadro
      </Text>
      <View className="gap-2">
        {visibleHeadCoachFrameOptions.map((frameOption) => {
          const isHeadCoach = Boolean(configuredHeadCoachFrames.includes(frameOption.value));

          return (
            <View
              className="min-h-[40px] flex-row items-center justify-between gap-3 rounded-lg border px-3 py-2"
              key={frameOption.value}
              style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
              {...hookProps(`team-roster-container-member-config-head-coach-${squad.id}-${frameOption.value.toLowerCase()}`)}
            >
              <Text className="text-base font-bold leading-5" style={{ color: theme.textPrimary }}>
                {frameOption.label}
              </Text>
              {isEditMode ? (
                <View className="flex-row items-center gap-2">
                  <Text className="text-base font-bold leading-5" style={{ color: isHeadCoach ? theme.accentPrimary : theme.textMuted }}>Técnico</Text>
                  <Pressable
                    accessibilityRole="switch"
                    accessibilityState={{ checked: isHeadCoach, disabled: !isEditMode }}
                    className="h-[28px] w-[48px] justify-center rounded-full px-[3px]"
                    disabled={!isEditMode}
                    onPress={() => onToggleHeadCoachFrame(squad.id, frameOption.value)}
                    style={{ backgroundColor: isHeadCoach ? `${theme.accentPrimary}55` : theme.borderDefault, opacity: isEditMode || isHeadCoach ? 1 : 0.55 }}
                    {...hookProps(`team-roster-switch-member-config-head-coach-${squad.id}-${frameOption.value.toLowerCase()}`)}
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
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function RosterMetricCard({
  label,
  theme,
  value,
  ...props
}: {
  label: string;
  theme: TeamExperienceTheme;
  value: number;
  nativeID?: string;
  testID?: string;
}) {
  return (
    <View className="flex-1 rounded-xl border px-4 py-3" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }} {...props}>
      <Text className="mb-2 text-center font-slab text-[50px] uppercase" style={{ color: theme.accentPrimary }}>
        {value}
      </Text>
      <Text className="w-full truncate text-center text-[0.8rem] uppercase leading-4" style={{ color: theme.textMuted }}>
        {label}
      </Text>
    </View>
  );
}

function RosterPlayersByModality({
  isCompact,
  members,
  modalities,
  onOpenMemberConfig,
  onSelectModality,
  onSelectSquad,
  selectedAgeCategory,
  selectedModality,
  selectedSquadId,
  squads,
  team,
  theme,
}: {
  isCompact: boolean;
  members: TeamRosterMember[];
  modalities: SportModality[];
  onOpenMemberConfig: (member: TeamRosterMember) => void;
  onSelectModality: (modality: SportModality) => void;
  onSelectSquad: (squadId: string | null) => void;
  selectedAgeCategory: TeamSquad['age_category'] | null;
  selectedModality: SportModality;
  selectedSquadId: string | null;
  squads: TeamSquad[];
  team: TeamSummary;
  theme: TeamExperienceTheme;
}) {
  const [selectedFrameType, setSelectedFrameType] = useState<TeamRosterFrameType>('FIRST_FRAME');
  const selectedFrameCount = team.modality_frame_counts[selectedModality] ?? 1;
  const selectedSquad = useMemo(
    () => (selectedSquadId ? squads.find((squad) => squad.id === selectedSquadId) ?? null : null),
    [selectedSquadId, squads],
  );
  const modalityMembers = useMemo(
    () =>
      teamRosterPresentation.sortRosterMembersByTacticalPosition(
        members
          .filter((member) => member.roles.includes('PLAYER'))
          .filter((member) => teamRosterPresentation.hasPlayerModality(member, selectedModality))
          .filter((member) => {
            if (!selectedSquadId) {
              return true;
            }

            if (member.squadIds.includes(selectedSquadId)) {
              return true;
            }

            if (member.squadIds.length) {
              return false;
            }

            return selectedSquad ? teamRosterPresentation.isSquadCompatibleWithPersonGender(selectedSquad, member.gender) : true;
          }),
        selectedModality,
      ),
    [members, selectedModality, selectedSquadId, selectedSquad],
  );
  const relatedMembers = useMemo(
    () => modalityMembers.filter((member) => teamRosterPresentation.isMemberAssignedToAnyFrame(member, selectedModality, selectedFrameCount, squads, selectedSquadId)),
    [modalityMembers, selectedModality, selectedFrameCount, squads, selectedSquadId],
  );
  const unassignedMembers = useMemo(
    () => modalityMembers.filter((member) => !relatedMembers.some((related) => related.id === member.id)),
    [modalityMembers, relatedMembers],
  );
  const frameGroups: TeamRosterFrameGroup[] = getRosterFrameGroups(selectedFrameCount);
  const activeFrameGroup = frameGroups.find((frameGroup) => frameGroup.frameType === selectedFrameType) ?? frameGroups[0];
  const shouldUseFrameTabs = isCompact && frameGroups.length > 1;
  const playersTitle = getRosterPlayersTitle(selectedAgeCategory);

  useEffect(() => {
    setSelectedFrameType(frameGroups[0]?.frameType ?? 'UNASSIGNED');
  }, [selectedModality, selectedFrameCount, selectedSquadId]);

  function renderFrameGroup(frameGroup: TeamRosterFrameGroup, index: number) {
    const frameMembers = teamRosterPresentation.sortRosterMembersByTacticalPosition(
      modalityMembers.filter((member) => teamRosterPresentation.isMemberAssignedToFrame(member, selectedModality, frameGroup.frameType, selectedFrameCount, squads, selectedSquadId)),
      selectedModality,
      (member) => teamRosterPresentation.getMemberFramePositionLabels(member, selectedModality, frameGroup.frameType, selectedFrameCount, squads, selectedSquadId),
    );
    const headCoachMembers = teamRosterPresentation.getFrameHeadCoachMembers(members, selectedModality, frameGroup.frameType, squads, selectedSquadId);
    const hasFrameContent = frameMembers.length || headCoachMembers.length;

    return (
      <View
        className={shouldUseFrameTabs ? 'gap-3' : 'gap-3 rounded-xl border px-3 py-3'}
        key={frameGroup.frameType}
        style={shouldUseFrameTabs ? undefined : { backgroundColor: theme.surfaceBase, borderColor: `${theme.borderDefault}70` }}
        {...hookProps(`team-roster-container-frame-${selectedModality.toLowerCase()}-${index + 1}`)}
      >
        {!shouldUseFrameTabs ? (
          <Text className="text-base font-bold uppercase leading-5" style={{ color: theme.textMuted }} {...hookProps(`team-roster-text-frame-${selectedModality.toLowerCase()}-${index + 1}`)}>
            {frameGroup.label}
          </Text>
        ) : null}
        {hasFrameContent ? (
          <View className="gap-3" {...hookProps(`team-roster-container-frame-members-${selectedModality.toLowerCase()}-${index + 1}`)}>
            {frameMembers.map((member) => {
              const framePositionLabels = teamRosterPresentation.getMemberFramePositionLabels(member, selectedModality, frameGroup.frameType, selectedFrameCount, squads, selectedSquadId);
              const frameShirtNumber = teamRosterPresentation.getMemberJerseyNumber(member, selectedModality, frameGroup.frameType, squads, selectedSquadId);
              const frameRowKey = `frame-${selectedModality.toLowerCase()}-${frameGroup.frameType.toLowerCase()}-${member.id}`;

              return (
                <RosterMemberRow
                  key={frameRowKey}
                  member={member}
                  modality={selectedModality}
                  onPress={() => onOpenMemberConfig(member)}
                  positionLabelsOverride={framePositionLabels}
                  rowKey={frameRowKey}
                  showPlayerBadge
                  shirtNumberOverride={frameShirtNumber}
                  theme={theme}
                />
              );
            })}
            {headCoachMembers.map((member) => {
              const headCoachRowKey = `head-coach-${selectedModality.toLowerCase()}-${frameGroup.frameType.toLowerCase()}-${member.id}`;

              return (
                <RosterHeadCoachRow
                  key={headCoachRowKey}
                  member={member}
                  onPress={() => onOpenMemberConfig(member)}
                  rowKey={headCoachRowKey}
                  theme={theme}
                />
              );
            })}
          </View>
        ) : (
          <Text className="text-base leading-6" style={{ color: theme.textMuted }} {...hookProps(`team-roster-text-frame-empty-${selectedModality.toLowerCase()}-${index + 1}`)}>
            Nenhum jogador relacionado neste quadro.
          </Text>
        )}
      </View>
    );
  }

  return (
    <View className="gap-4" {...hookProps('team-roster-container-player-modality-area')}>
      {modalities.length > 1 ? (
        <View
          className="max-w-lg"
          // className="gap-3 rounded-[26px] border p-4"
          // style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps('team-roster-card-modality-filters')}
        >
          {/*<Text className="font-slab text-[1.35rem] leading-5 uppercase" style={{ color: theme.accentPrimary }} {...hookProps('team-roster-text-modality-filters-title')}>
            Modalidade
          </Text>*/}
          <View className="flex-row flex-wrap gap-[10px]" {...hookProps('team-roster-container-modality-filters')}>
            {modalities.map((modality) => {
              const isSelected = modality === selectedModality;

              return (
                <Pressable
                  accessibilityRole="button"
                  className="rounded-full border px-[14px] py-[10px] flex-1"
                  key={modality}
                  onPress={() => onSelectModality(modality)}
                  style={{
                    backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceBase,
                    borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                  }}
                  {...hookProps(`team-roster-button-modality-filter-${modality.toLowerCase()}`)}
                >
                  <View className="flex-row items-center justify-center gap-2">
                    <Ionicons color={isSelected ? theme.accentOnPrimary : theme.accentPrimary} name="football-outline" size={16} />
                    <Text
                      className="text-center text-base font-bold leading-6"
                      style={{ color: isSelected ? theme.accentOnPrimary : theme.textPrimary }}
                      {...hookProps(`team-roster-text-modality-filter-${modality.toLowerCase()}`)}
                    >
                      {getModalityLabel(modality)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/*{squads.length > 1 ? (
        <View
          className="max-w-lg"
          {...hookProps('team-roster-card-squad-filters')}
        >
          <View className="flex-row flex-wrap gap-[10px]" {...hookProps('team-roster-container-squad-filters')}>
            <Pressable
              accessibilityRole="button"
              className="rounded-full border px-[14px] py-[10px]"
              onPress={() => onSelectSquad(null)}
              style={{
                backgroundColor: !selectedSquadId ? theme.accentPrimary : theme.surfaceBase,
                borderColor: !selectedSquadId ? theme.accentPrimary : theme.borderDefault,
              }}
              {...hookProps('team-roster-button-squad-filter-all')}
            >
              <Text
                className="text-center text-base font-bold leading-6"
                style={{ color: !selectedSquadId ? theme.accentOnPrimary : theme.textPrimary }}
                {...hookProps('team-roster-text-squad-filter-all')}
              >
                Todos
              </Text>
            </Pressable>
            {squads.map((squad) => {
              const isSelected = squad.id === selectedSquadId;

              return (
                <Pressable
                  accessibilityRole="button"
                  className="rounded-full border px-[14px] py-[10px]"
                  key={squad.id}
                  onPress={() => onSelectSquad(squad.id)}
                  style={{
                    backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceBase,
                    borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                  }}
                  {...hookProps(`team-roster-button-squad-filter-${squad.id}`)}
                >
                  <Text
                    className="text-center text-base font-bold leading-6"
                    style={{ color: isSelected ? theme.accentOnPrimary : theme.textPrimary }}
                    {...hookProps(`team-roster-text-squad-filter-${squad.id}`)}
                  >
                    {getSquadLabel(squad)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}*/}

      <View
        className="gap-4 rounded-xl border p-4"
        style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
        {...hookProps(`team-roster-card-players-by-frame-${selectedModality.toLowerCase()}`)}
      >
        <View className="min-w-0 flex-row items-start gap-2">
          <MaterialCommunityIcons
            color={theme.accentPrimary}
            name="run-fast"
            size={isCompact ? 26 : 30}
            style={{ marginTop: isCompact ? 2 : 4 }}
          />
          <Text
            className={
              isCompact
                ? 'min-w-0 flex-1 flex-wrap font-slab text-3xl uppercase'
                : 'min-w-0 flex-1 flex-wrap font-slab text-[30px] leading-[34px] uppercase'
            }
            style={{ color: theme.accentPrimary }}
            {...hookProps('team-roster-text-players-by-frame-title')}
          >
            {playersTitle}
          </Text>
        </View>

        {shouldUseFrameTabs ? (
          <>
            <FrameTabs
              frameGroups={frameGroups}
              onSelectFrame={setSelectedFrameType}
              selectedFrameType={activeFrameGroup.frameType}
              theme={theme}
              hookPrefix={`team-roster-${selectedModality.toLowerCase()}-players`}
            />
            <View className="gap-3" {...hookProps(`team-roster-container-frame-groups-${selectedModality.toLowerCase()}`)}>
              {renderFrameGroup(activeFrameGroup, frameGroups.indexOf(activeFrameGroup))}
            </View>
          </>
        ) : (
          <AppView
            breakpointSource="container"
            className="w-full"
            gap={12}
            grid={{ base: 1, md: 2 }}
            {...hookProps(`team-roster-container-frame-groups-${selectedModality.toLowerCase()}`)}
          >
            {frameGroups.map((frameGroup, index) => (
              <AppView key={frameGroup.frameType}>
                {renderFrameGroup(frameGroup, index)}
              </AppView>
            ))}
          </AppView>
        )}
      </View>

      {unassignedMembers.length ? (
        <View
          className="gap-3 rounded-xl border p-4"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps(`team-roster-card-unassigned-players-${selectedModality.toLowerCase()}`)}
        >
          <Text
            className={
              isCompact
                ? 'font-slab text-3xl uppercase'
                : 'font-slab text-[30px] leading-[34px] uppercase'
            }
            style={{ color: theme.accentPrimary }}
            {...hookProps('team-roster-text-unassigned-players-title')}
          >
            Sem quadro definido
          </Text>
          <View className="gap-3" {...hookProps(`team-roster-container-unassigned-players-${selectedModality.toLowerCase()}`)}>
            {unassignedMembers.map((member) => (
              <RosterMemberRow
                key={member.id}
                member={member}
                modality={selectedModality}
                onPress={() => onOpenMemberConfig(member)}
                rowKey={`unassigned-${selectedModality.toLowerCase()}-${member.id}`}
                showPlayerBadge
                theme={theme}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function FrameTabs({
  frameGroups,
  hookPrefix,
  onSelectFrame,
  selectedFrameType,
  theme,
}: {
  frameGroups: TeamRosterFrameGroup[];
  hookPrefix: string;
  onSelectFrame: (frameType: TeamRosterFrameType) => void;
  selectedFrameType: TeamRosterFrameType;
  theme: TeamExperienceTheme;
}) {
  return (
    <View className="flex-row gap-2" {...hookProps(`${hookPrefix}-container-frame-tabs`)}>
      {frameGroups.map((frameGroup) => {
        const isSelected = frameGroup.frameType === selectedFrameType;

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            className="min-h-[38px] flex-1 items-center justify-center rounded-lg border px-3 py-2"
            key={frameGroup.frameType}
            onPress={() => onSelectFrame(frameGroup.frameType)}
            style={{
              backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceBase,
              borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
            }}
            {...hookProps(`${hookPrefix}-button-frame-tab-${frameGroup.frameType.toLowerCase()}`)}
          >
            <Text
              className="text-center text-base font-bold leading-5"
              style={{ color: isSelected ? theme.accentOnPrimary : theme.textPrimary }}
              {...hookProps(`${hookPrefix}-text-frame-tab-${frameGroup.frameType.toLowerCase()}`)}
            >
              {frameGroup.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function RosterSection({
  emptyLabel,
  iconFamily = 'ionicons',
  iconName,
  isCompact,
  members,
  onOpenMemberConfig,
  sectionKey,
  theme,
  title,
}: {
  emptyLabel: string;
  iconFamily?: 'ionicons' | 'material-community';
  iconName?: React.ComponentProps<typeof Ionicons>['name'] | React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  isCompact: boolean;
  members: TeamRosterMember[];
  onOpenMemberConfig?: (member: TeamRosterMember) => void;
  sectionKey: string;
  theme: TeamExperienceTheme;
  title: string;
}) {
  return (
    <View
      className="h-full gap-3 rounded-xl border p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps(`team-roster-section-${sectionKey}`)}
    >
      <View className="min-w-0 flex-row items-start gap-2">
        {iconName && iconFamily === 'material-community' ? (
          <MaterialCommunityIcons
            color={theme.accentPrimary}
            name={iconName as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
            size={isCompact ? 26 : 30}
            style={{ marginTop: isCompact ? 2 : 4 }}
          />
        ) : iconName ? (
          <Ionicons
            color={theme.accentPrimary}
            name={iconName as React.ComponentProps<typeof Ionicons>['name']}
            size={isCompact ? 26 : 30}
            style={{ marginTop: isCompact ? 2 : 4 }}
          />
        ) : null}
        <Text
          className="min-w-0 flex-1 flex-wrap font-slab text-3xl uppercase"
          style={{ color: theme.accentPrimary }}
          {...hookProps(`team-roster-section-${sectionKey}-title`)}
        >
          {title}
        </Text>
      </View>

      {members.length ? (
        <View className="gap-3" {...hookProps(`team-roster-section-${sectionKey}-list`)}>
          {members.map((member) => (
            <Pressable
              accessibilityRole={onOpenMemberConfig ? 'button' : undefined}
              className="flex-row gap-3 border-b pb-5 pt-1 last:border-0 last:pb-0"
              key={member.id}
              onPress={onOpenMemberConfig ? () => onOpenMemberConfig(member) : undefined}
              style={{ borderColor: `${theme.borderDefault}50` }}
              {...hookProps(`team-roster-member-${member.id}`)}
            >
              <PersonAvatarSummary
                avatarBorderColor={theme.surfaceBase}
                avatarUrl={member.avatarUrl}
                hookId={`team-roster-member-${member.id}-summary`}
                name={member.displayName}
                shirtNumber={member.shirtNumber}
                showName
                showNumber={false}
                showPositions={false}
                theme={theme}
              />
            </Pressable>
          ))}
        </View>
      ) : (
        <Text className="text-base leading-6" style={{ color: theme.textMuted }} {...hookProps(`team-roster-section-${sectionKey}-empty`)}>
          {emptyLabel}
        </Text>
      )}
    </View>
  );
}
function RosterMemberRow({
  member,
  modality,
  onPress,
  positionLabelsOverride,
  rowKey,
  showPlayerBadge,
  shirtNumberOverride,
  theme,
}: {
  member: TeamRosterMember;
  modality?: SportModality;
  onPress?: () => void;
  positionLabelsOverride?: string[];
  rowKey: string;
  showPlayerBadge: boolean;
  shirtNumberOverride?: number | null;
  theme: TeamExperienceTheme;
}) {
  const positionLabels = positionLabelsOverride ?? (modality
    ? member.positionLabelsByModality[modality] ?? []
    : member.positionLabel?.split(',').map((label) => label.trim()).filter(Boolean) ?? []);
  const positionBadgeColors = positionLabels.map((positionLabel) =>
    modality ? getModalityPositionGroupColor(getModalityPositionGroupByShortLabel(modality, positionLabel)) : null,
  );
  const shirtNumber = shirtNumberOverride ?? member.shirtNumber;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      className="flex-row gap-3 border-b pb-5 pt-1 last:border-0 last:pb-0"
      onPress={onPress}
      style={{ borderColor: `${theme.borderDefault}50` }}
      {...hookProps(`team-roster-member-${rowKey}`)}
    >
      <PersonAvatarSummary
        avatarUrl={member.avatarUrl}
        hookId={`team-roster-member-${rowKey}-summary`}
        name={member.displayName}
        positionColors={positionBadgeColors}
        positionLabels={positionLabels}
        shirtNumber={shirtNumber}
        showName
        showNumber
        showPositions={showPlayerBadge && member.roles.includes('PLAYER')}
        theme={theme}
      />
    </Pressable>
  );
}

function RosterHeadCoachRow({
  member,
  onPress,
  rowKey,
  theme,
}: {
  member: TeamRosterMember;
  onPress?: () => void;
  rowKey: string;
  theme: TeamExperienceTheme;
}) {
  const headCoachColor = TEAM_STAFF_FUNCTION_COLORS.HEAD_COACH;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      className="rounded-bl-xl rounded-br-xl px-3 py-3 -ml-[16px] -mr-[16px] -mt-[13px] -mb-[16px]"
      onPress={onPress}
      style={{
        backgroundColor: `${headCoachColor}20`,
        borderColor: `${headCoachColor}80`,
      }}
      {...hookProps(`team-roster-member-${rowKey}`)}
    >
      <PersonAvatarSummary
        avatarBorderColor={headCoachColor}
        avatarUrl={member.avatarUrl}
        hookId={`team-roster-member-${rowKey}-summary`}
        name={member.displayName}
        nameColor={theme.textPrimary}
        showName
        showNumber={false}
        showPositions={false}
        supportingText="Técnico"
        supportingTextColor={headCoachColor}
        supportingTextClassName="text-base font-bold uppercase leading-5"
        theme={theme}
      />
    </Pressable>
  );
}

function hasPlayerModality(member: TeamRosterMember, modality: SportModality) {
  const modalityPositions = member.positionLabelsByModality[modality];
  return !Object.keys(member.positionLabelsByModality).length || Boolean(modalityPositions?.length);
}

function sortRosterMembersByTacticalPosition(
  members: TeamRosterMember[],
  modality: SportModality,
  getPositionLabels: (member: TeamRosterMember) => string[] = (member) => member.positionLabelsByModality[modality] ?? [],
) {
  return [...members].sort((firstMember, secondMember) => {
    const firstSort = getRosterMemberTacticalSort(firstMember, modality, getPositionLabels(firstMember));
    const secondSort = getRosterMemberTacticalSort(secondMember, modality, getPositionLabels(secondMember));
    const primaryGroupDiff = firstSort.primaryGroupOrder - secondSort.primaryGroupOrder;

    if (primaryGroupDiff !== 0) {
      return primaryGroupDiff;
    }

    const maxGroupDiff = firstSort.maxGroupOrder - secondSort.maxGroupOrder;

    if (maxGroupDiff !== 0) {
      return maxGroupDiff;
    }

    const positionDiff = firstSort.primaryOrder - secondSort.primaryOrder;

    if (positionDiff !== 0) {
      return positionDiff;
    }

    const positionCountDiff = firstSort.positionCount - secondSort.positionCount;

    if (positionCountDiff !== 0) {
      return positionCountDiff;
    }

    const maxOrderDiff = firstSort.maxOrder - secondSort.maxOrder;

    if (maxOrderDiff !== 0) {
      return maxOrderDiff;
    }

    const averageOrderDiff = firstSort.averageOrder - secondSort.averageOrder;

    if (averageOrderDiff !== 0) {
      return averageOrderDiff;
    }

    return firstMember.displayName.localeCompare(secondMember.displayName, 'pt-BR', { sensitivity: 'base' });
  });
}

function getRosterMemberTacticalSort(member: TeamRosterMember, modality: SportModality, positionLabels: string[]) {
  if (!positionLabels.length) {
    return {
      averageOrder: 999,
      maxGroupOrder: 999,
      maxOrder: 999,
      positionCount: 999,
      primaryGroupOrder: 999,
      primaryOrder: 999,
    };
  }

  const positionOrders = positionLabels.map((positionLabel) => getModalityPositionSortOrderByShortLabel(modality, positionLabel));
  const groupOrders = positionLabels.map((positionLabel) => getModalityPositionGroupSortOrder(getModalityPositionGroupByShortLabel(modality, positionLabel)));

  return {
    averageOrder: positionOrders.reduce((total, order) => total + order, 0) / positionOrders.length,
    maxGroupOrder: Math.max(...groupOrders),
    maxOrder: Math.max(...positionOrders),
    positionCount: positionOrders.length,
    primaryGroupOrder: Math.min(...groupOrders),
    primaryOrder: Math.min(...positionOrders),
  };
}

function getModalityPositionGroupSortOrder(group: ReturnType<typeof getModalityPositionGroupByShortLabel>) {
  if (group === 'GOL') {
    return 1;
  }

  if (group === 'DEFESA') {
    return 2;
  }

  if (group === 'MEIO') {
    return 3;
  }

  if (group === 'ATAQUE') {
    return 4;
  }

  return 999;
}

function isMemberAssignedToAnyFrame(
  member: TeamRosterMember,
  modality: SportModality,
  frameCount: number,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  const frameOptions: TeamRosterFrameGroup[] = frameCount > 1
    ? [
        { frameType: 'FIRST_FRAME', label: '1º quadro' },
        { frameType: 'SECOND_FRAME', label: '2º quadro' },
      ]
    : [{ frameType: 'UNASSIGNED', label: 'Quadro único' }];

  return frameOptions.some((frameOption) =>
    isMemberAssignedToFrame(member, modality, frameOption.frameType, frameCount, squads, selectedSquadId),
  );
}

function isMemberAssignedToFrame(
  member: TeamRosterMember,
  modality: SportModality,
  frameType: TeamRosterFrameType,
  frameCount: number,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  return hasMemberPlayerFrameAssignment(member, modality, frameType, frameCount, squads, selectedSquadId);
}

function hasMemberPlayerFrameAssignment(
  member: TeamRosterMember,
  modality: SportModality,
  frameType: TeamRosterFrameType,
  frameCount: number,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  const playerFrameType = normalizeRosterFrameType(frameType);
  const relatedSquads = getRelatedMemberSquads(member, modality, squads, selectedSquadId);
  const hasCurrentFrameAssignment = relatedSquads.some((squad) =>
    Object.prototype.hasOwnProperty.call(member.playerFrameContextsBySquadId[squad.id] ?? {}, playerFrameType),
  );

  if (hasCurrentFrameAssignment) {
    return true;
  }

  const defaultFrameType = member.frameDefaultsByModality[modality];
  return defaultFrameType === frameType || (frameCount === 1 && frameType === 'UNASSIGNED' && defaultFrameType === 'UNASSIGNED');
}

function getMemberFramePositionLabels(
  member: TeamRosterMember,
  modality: SportModality,
  frameType: TeamRosterFrameType,
  frameCount: number,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  const playerFrameType = normalizeRosterFrameType(frameType);
  const positionLabelByCode = new Map(getPositionSelectOptions(modality).map((option) => [option.value, option.shortLabel ?? option.label]));
  const relatedSquads = getRelatedMemberSquads(member, modality, squads, selectedSquadId);
  const framePositionCodes = relatedSquads.flatMap((squad) => member.playerFrameContextsBySquadId[squad.id]?.[playerFrameType] ?? []);
  const uniquePositionCodes = uniqueValues(framePositionCodes);

  if (uniquePositionCodes.length) {
    return uniquePositionCodes.map((code) => positionLabelByCode.get(code) ?? code);
  }

  const defaultFrameType = member.frameDefaultsByModality[modality];
  const matchesLegacyFrame = defaultFrameType === frameType || (frameCount === 1 && frameType === 'UNASSIGNED' && defaultFrameType === 'UNASSIGNED');

  return matchesLegacyFrame ? member.positionLabelsByModality[modality] ?? [] : [];
}

function getRelatedMemberSquads(
  member: TeamRosterMember,
  modality: SportModality,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  return squads.filter((squad) =>
    squad.modality === modality
    && member.squadIds.includes(squad.id)
    && (!selectedSquadId || squad.id === selectedSquadId),
  );
}

function getMemberJerseyNumber(
  member: TeamRosterMember,
  modality: SportModality,
  frameType: TeamRosterFrameType,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  const playerFrameType = normalizeRosterFrameType(frameType);
  return getRelatedMemberSquads(member, modality, squads, selectedSquadId)
    .map((squad) => member.jerseyNumbersBySquadFrame[squad.id]?.[playerFrameType] ?? member.jerseyNumbersBySquadId[squad.id])
    .find((jerseyNumber) => typeof jerseyNumber === 'number') ?? null;
}

function getFrameHeadCoachMembers(
  members: TeamRosterMember[],
  modality: SportModality,
  frameType: TeamRosterFrameType,
  squads: TeamSquad[],
  selectedSquadId: string | null,
) {
  const playerFrameType = normalizeRosterFrameType(frameType);
  const relatedSquadIds = new Set(
    squads
      .filter((squad) => squad.modality === modality && (!selectedSquadId || squad.id === selectedSquadId))
      .map((squad) => squad.id),
  );

  return members
    .filter((member) => member.roles.includes('COMMITTEE'))
    .filter((member) =>
      Object.entries(member.staffFrameAssignmentsBySquadId).some(([squadId, frameTypes]) =>
        relatedSquadIds.has(squadId) && Boolean(frameTypes?.includes(playerFrameType)),
      ),
    )
    .sort((firstMember, secondMember) =>
      firstMember.displayName.localeCompare(secondMember.displayName, 'pt-BR', { sensitivity: 'base' }),
    );
}

function getRosterContextSquadIds(
  modality: SportModality,
  selectedSquadId: string | null,
  squads: TeamSquad[],
) {
  return new Set(
    squads
      .filter((squad) => squad.modality === modality && (!selectedSquadId || squad.id === selectedSquadId))
      .map((squad) => squad.id),
  );
}

function isPlayerMemberRelatedToRosterContext(
  member: TeamRosterMember,
  modality: SportModality,
  selectedSquadId: string | null,
  squads: TeamSquad[],
) {
  if (!member.roles.includes('PLAYER')) {
    return false;
  }

  const modalitySquadIds = new Set(
    squads
      .filter((squad) => squad.modality === modality && (!selectedSquadId || squad.id === selectedSquadId))
      .map((squad) => squad.id),
  );
  const hasPlayerSquad = member.squadIds.some((squadId) => modalitySquadIds.has(squadId));

  if (hasPlayerSquad) {
    return hasPlayerSquad;
  }

  if (member.squadIds.length && selectedSquadId) {
    return false;
  }

  return hasPlayerModality(member, modality);
}

function isStaffMemberRelatedToRosterContext(
  member: TeamRosterMember,
  role: TeamRosterStaffRole,
  modality: SportModality,
  selectedSquadId: string | null,
  squads: TeamSquad[],
) {
  if (!member.roles.includes(role)) {
    return false;
  }

  const contextSquadIds = getRosterContextSquadIds(modality, selectedSquadId, squads);

  return Boolean(member.staffSquadIdsByRole[role]?.some((squadId) => contextSquadIds.has(squadId)));
}

function isMemberRelatedToRosterContext(
  member: TeamRosterMember,
  modality: SportModality,
  selectedSquadId: string | null,
  squads: TeamSquad[],
) {
  const hasPlayerContext = isPlayerMemberRelatedToRosterContext(member, modality, selectedSquadId, squads);
  const hasStaffContext = (['COMMITTEE', 'DIRECTOR', 'PRESIDENT'] as TeamRosterStaffRole[]).some((role) =>
    isStaffMemberRelatedToRosterContext(member, role, modality, selectedSquadId, squads),
  );

  return hasPlayerContext || hasStaffContext;
}

function normalizeRosterFrameType(frameType: TeamRosterFrameType): TeamRosterPlayerFrameType {
  return frameType === 'SECOND_FRAME' ? 'SECOND_FRAME' : 'FIRST_FRAME';
}

function isSquadCompatibleWithPersonGender(squad: TeamSquad, gender: PersonGender | null) {
  if (squad.gender_category === 'MALE' || squad.gender_category === 'FEMALE') {
    return squad.gender_category === gender;
  }

  return false;
}

function getPersonGenderFromSquadGender(genderCategory: TeamSquad['gender_category']): PersonGender | null {
  if (genderCategory === 'MALE' || genderCategory === 'FEMALE') {
    return genderCategory;
  }

  return null;
}

function getPositionSelectOptions(modality: SportModality) {
  return getModalityPositionOptions(modality).map((option) => ({
    group: option.group,
    label: option.label,
    shortLabel: option.shortLabel,
    value: option.code,
  }));
}

function hasSelectedSquadForModality(squadIds: string[], squads: TeamSquad[], modality: SportModality) {
  return squadIds.some((squadId) => squads.some((squad) => squad.id === squadId && squad.modality === modality));
}

function prunePositionCodesByAvailableSquads(
  positionCodesByModality: Partial<Record<SportModality, ModalityPositionCode[]>>,
  squads: TeamSquad[],
  gender: PersonGender | null,
) {
  const availableModalities = new Set(
    squads
      .filter((squad) => teamRosterPresentation.isSquadCompatibleWithPersonGender(squad, gender))
      .map((squad) => squad.modality),
  );

  return Object.entries(positionCodesByModality).reduce<Partial<Record<SportModality, ModalityPositionCode[]>>>(
    (nextPositionCodesByModality, [modality, positionCodes]) => {
      if (availableModalities.has(modality as SportModality)) {
        nextPositionCodesByModality[modality as SportModality] = positionCodes ?? [];
      }

      return nextPositionCodesByModality;
    },
    {},
  );
}

function buildMemberConfigPositionPayload(
  modalities: SportModality[],
  squadIds: string[],
  positionCodesByModality: Partial<Record<SportModality, ModalityPositionCode[]>>,
  squads: TeamSquad[],
) {
  return modalities.reduce<Partial<Record<SportModality, ModalityPositionCode[]>>>((payload, modality) => {
    payload[modality] = hasSelectedSquadForModality(squadIds, squads, modality)
      ? uniqueValues(positionCodesByModality[modality] ?? [])
      : [];

    return payload;
  }, {});
}

function buildMemberConfigPositionPayloadFromFrames(
  modalities: SportModality[],
  squadIds: string[],
  contexts: MemberConfigPlayerFrameContexts,
  squads: TeamSquad[],
) {
  return modalities.reduce<Partial<Record<SportModality, ModalityPositionCode[]>>>((payload, modality) => {
    const modalitySquadIds = squadIds.filter((squadId) => squads.some((squad) => squad.id === squadId && squad.modality === modality));
    const positionCodes = modalitySquadIds.flatMap((squadId) => {
      const context = contexts[squadId] ?? {};
      return Object.values(context).flatMap((codes) => codes ?? []);
    });

    payload[modality] = uniqueValues(positionCodes);
    return payload;
  }, {});
}

function buildMemberConfigJerseyNumbersPayload(
  squadIds: string[],
  jerseyNumbersBySquadFrame: MemberConfigJerseyNumbersBySquadFrame,
  contexts: MemberConfigPlayerFrameContexts,
) {
  const selectedSquadIds = new Set(squadIds);

  return Object.entries(jerseyNumbersBySquadFrame).reduce<MemberConfigJerseyNumbersBySquadFrame>((payload, [squadId, jerseyNumbersByFrame]) => {
    if (selectedSquadIds.has(squadId)) {
      payload[squadId] = (['FIRST_FRAME', 'SECOND_FRAME'] as TeamRosterPlayerFrameType[]).reduce<Partial<Record<TeamRosterPlayerFrameType, number | null>>>(
        (framePayload, frameType) => {
          if (!hasFramePositions(contexts[squadId] ?? {}, frameType)) {
            return framePayload;
          }

          const jerseyNumber = jerseyNumbersByFrame?.[frameType] ?? null;
          framePayload[frameType] = jerseyNumber && jerseyNumber > 0 ? jerseyNumber : null;
          return framePayload;
        },
        {},
      );
    }

    return payload;
  }, {});
}

function buildInitialJerseyNumbersBySquadFrame(
  member: TeamRosterMember,
  squads: TeamSquad[],
  frameCounts: TeamSummary['modality_frame_counts'],
): MemberConfigJerseyNumbersBySquadFrame {
  return member.squadIds.reduce<MemberConfigJerseyNumbersBySquadFrame>((jerseyNumbers, squadId) => {
    const squad = squads.find((item) => item.id === squadId);

    if (!squad) {
      return jerseyNumbers;
    }

    const frameOptions = getPlayerFrameOptions(frameCounts[squad.modality] ?? 1);
    const frameNumbers = frameOptions.reduce<Partial<Record<TeamRosterPlayerFrameType, number | null>>>((numbers, frameOption) => {
      numbers[frameOption.value] = member.jerseyNumbersBySquadFrame[squadId]?.[frameOption.value] ?? member.jerseyNumbersBySquadId[squadId] ?? null;
      return numbers;
    }, {});

    jerseyNumbers[squadId] = frameNumbers;
    return jerseyNumbers;
  }, {});
}

function buildInitialPlayerFrameContexts(
  member: TeamRosterMember,
  squads: TeamSquad[],
  frameCounts: TeamSummary['modality_frame_counts'],
): MemberConfigPlayerFrameContexts {
  if (Object.keys(member.playerFrameContextsBySquadId).length) {
    return member.playerFrameContextsBySquadId;
  }

  return member.squadIds.reduce<MemberConfigPlayerFrameContexts>((contexts, squadId) => {
    const squad = squads.find((item) => item.id === squadId);

    if (!squad) {
      return contexts;
    }

    contexts[squadId] = buildDefaultPlayerFrameContextForSquad(
      squad,
      member,
      frameCounts,
      member.positionCodesByModality,
    );

    return contexts;
  }, {});
}

function buildDefaultPlayerFrameContextForSquad(
  squad: TeamSquad,
  member: TeamRosterMember | null,
  frameCounts: TeamSummary['modality_frame_counts'],
  positionCodesByModality: Partial<Record<SportModality, ModalityPositionCode[]>>,
): Partial<Record<TeamRosterPlayerFrameType, ModalityPositionCode[]>> {
  const frameCount = frameCounts[squad.modality] ?? 1;
  const modalityPositions = positionCodesByModality[squad.modality] ?? [];
  const defaultFrame = member?.frameDefaultsByModality[squad.modality];

  if (frameCount <= 1) {
    return { FIRST_FRAME: modalityPositions };
  }

  if (defaultFrame === 'SECOND_FRAME') {
    return { SECOND_FRAME: modalityPositions };
  }

  return { FIRST_FRAME: modalityPositions };
}

function prunePlayerFrameContextsByAvailableGender(
  contexts: MemberConfigPlayerFrameContexts,
  squads: TeamSquad[],
  gender: PersonGender | null,
) {
  return Object.entries(contexts).reduce<MemberConfigPlayerFrameContexts>((nextContexts, [squadId, context]) => {
    const squad = squads.find((item) => item.id === squadId);

    if (squad && teamRosterPresentation.isSquadCompatibleWithPersonGender(squad, gender)) {
      nextContexts[squadId] = context;
    }

    return nextContexts;
  }, {});
}

function buildMemberConfigPlayerFramePayload(
  squadIds: string[],
  contexts: MemberConfigPlayerFrameContexts,
) {
  const selectedSquadIds = new Set(squadIds);

  return Object.entries(contexts).flatMap(([squadId, context]) => {
    if (!selectedSquadIds.has(squadId)) {
      return [];
    }

    return getPlayerFrameOptions(2).flatMap((frameOption) => {
      const positionCodes = uniqueValues(context?.[frameOption.value] ?? []);

      if (!positionCodes.length) {
        return [];
      }

      return [{
        frameType: frameOption.value,
        positionCodes,
        squadId,
      }];
    });
  });
}

function hasFramePositions(
  frameContext: Partial<Record<TeamRosterPlayerFrameType, ModalityPositionCode[]>>,
  frameType: TeamRosterPlayerFrameType,
) {
  return Boolean(frameContext[frameType]?.length);
}

function getInitialFocusedPlayerFrameType(
  frameOptions: Array<{ label: string; value: TeamRosterPlayerFrameType }>,
  frameContext: Partial<Record<TeamRosterPlayerFrameType, ModalityPositionCode[]>>,
) {
  return frameOptions.find((frameOption) => hasFramePositions(frameContext, frameOption.value))?.value ?? frameOptions[0]?.value ?? 'FIRST_FRAME';
}

function getPlayerFrameOptions(frameCount: number): Array<{ label: string; value: TeamRosterPlayerFrameType }> {
  if (frameCount > 1) {
    return [
      { label: '1º quadro', value: 'FIRST_FRAME' },
      { label: '2º quadro', value: 'SECOND_FRAME' },
    ];
  }

  return [{ label: 'Quadro único', value: 'FIRST_FRAME' }];
}

function uniqueValues<T>(values: T[]) {
  return Array.from(new Set(values));
}

function buildMemberConfigStaffPayload(
  draftSquadIdsByRole: Partial<Record<TeamRosterStaffRole, string[]>>,
) {
  return (['COMMITTEE', 'DIRECTOR', 'PRESIDENT'] as TeamRosterStaffRole[]).reduce<Partial<Record<TeamRosterStaffRole, string[]>>>((payload, role) => {
    payload[role] = draftSquadIdsByRole[role] ?? [];
    return payload;
  }, {});
}

function getEnabledStaffRolesFromDraft(
  draftSquadIdsByRole: Partial<Record<TeamRosterStaffRole, string[]>>,
) {
  const roles = (['COMMITTEE', 'DIRECTOR', 'PRESIDENT'] as TeamRosterStaffRole[]).filter(
    (role) => Boolean(draftSquadIdsByRole[role]?.length),
  );

  if (roles.includes('PRESIDENT') && !roles.includes('DIRECTOR')) {
    roles.push('DIRECTOR');
  }

  return uniqueValues(roles);
}

function canCurrentRosterMemberEditMemberConfig(
  currentMember: TeamRosterMember | null,
  targetMember: TeamRosterMember,
  isAppAdmin = false,
) {
  if (isAppAdmin) {
    return true;
  }

  if (!currentMember) {
    return false;
  }

  const isSelf = currentMember.personId === targetMember.personId;

  if (currentMember.roles.includes('PRESIDENT')) {
    return true;
  }

  if (currentMember.roles.includes('DIRECTOR')) {
    if (isSelf) {
      return true;
    }

    return !targetMember.roles.includes('DIRECTOR') && !targetMember.roles.includes('PRESIDENT');
  }

  return isSelf;
}

function canCurrentRosterMemberStartPresidencyElection(
  currentMember: TeamRosterMember | null,
  targetMember: TeamRosterMember,
  isAppAdmin = false,
) {
  if (isAppAdmin) {
    return false;
  }

  if (!currentMember) {
    return false;
  }

  const isSelf = currentMember.personId === targetMember.personId;

  return (
    !isSelf
    && currentMember.roles.includes('DIRECTOR')
    && targetMember.roles.includes('DIRECTOR')
    && !targetMember.roles.includes('PRESIDENT')
  );
}

function buildMemberConfigHeadCoachPayload(
  draftSquadIdsByRole: Partial<Record<TeamRosterStaffRole, string[]>>,
  headCoachFramesBySquadId: Partial<Record<string, TeamRosterStaffFrameType[]>>,
) {
  const committeeSquadIds = new Set(draftSquadIdsByRole.COMMITTEE ?? []);

  return Object.entries(headCoachFramesBySquadId).flatMap(([squadId, frameTypes]) => {
    if (!committeeSquadIds.has(squadId)) {
      return [];
    }

    return uniqueValues(frameTypes ?? []).map((frameType) => ({
      frameType,
      squadId,
      staffFunction: 'HEAD_COACH' as const,
    }));
  });
}

function getStaffFrameOptions(frameCount: number): Array<{ label: string; value: TeamRosterStaffFrameType }> {
  if (frameCount > 1) {
    return [
      { label: '1º quadro', value: 'FIRST_FRAME' },
      { label: '2º quadro', value: 'SECOND_FRAME' },
    ];
  }

  return [{ label: 'Quadro único', value: 'FIRST_FRAME' }];
}

function renderStaffRoleIcon(role: TeamRosterStaffRole, theme: TeamExperienceTheme) {
  if (role === 'PRESIDENT') {
    return <MaterialCommunityIcons color={theme.accentPrimary} name="crown-outline" size={18} />;
  }

  if (role === 'DIRECTOR') {
    return <Ionicons color={theme.accentPrimary} name="briefcase-outline" size={18} />;
  }

  return <Ionicons color={theme.accentPrimary} name="people-outline" size={18} />;
}

function getRosterPlayersTitle(ageCategory: TeamSquad['age_category'] | null) {
  if (!ageCategory || ageCategory === 'ADULT' || ageCategory === 'OPEN') {
    return 'Jogadores do elenco';
  }

  return `Jogadores do elenco ${getAgeCategoryLabel(ageCategory)}`;
}

function getSquadLabel(squad: TeamSquad) {
  return squad.name || [
    getModalityLabel(squad.modality),
    getAgeCategoryLabel(squad.age_category),
    squad.gender_category === 'NOT_APPLICABLE' ? null : getGenderCategoryLabel(squad.gender_category),
  ].filter(Boolean).join(' ');
}
