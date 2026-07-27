import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';

import { OptionSelectField } from '../../../components/inputs/OptionSelectField';
import { QuickPersonFlow, INITIAL_QUICK_PERSON_DRAFT, type QuickPersonDraft } from '../../../components/person/QuickPersonFlow';
import { ThemedTextureBackground } from '../../../components/layout/ThemedTextureBackground';
import { TeamExperienceBottomBar } from '../../../components/navigation/TeamExperienceBottomBar';
import { isBinaryPersonGender, PERSON_GENDER_OPTIONS, type PersonGender } from '../../../config/personGender';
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
import { createQuickTeamRosterPerson, fetchTeamRoster, saveTeamRosterMemberConfig, type TeamRosterMember } from '../services/teamRosterService';

type TeamRosterScreenProps = {
  hasUnreadNotifications?: boolean;
  onBack?: () => void;
  onOpenNotifications?: () => void;
  onProfilePress?: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  profileAvatarUrl?: string | null;
  team: TeamSummary;
  themeOverrides?: TeamExperienceThemeOverrides | null;
};

const MODALITY_OPTIONS: SportModality[] = SPORT_MODALITIES;
const PLAYER_PERSON_GENDER_OPTIONS = PERSON_GENDER_OPTIONS.filter((option) => option.value === 'MALE' || option.value === 'FEMALE');
type TeamRosterStaffRole = Exclude<TeamRosterMember['roles'][number], 'PLAYER'>;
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
  hasUnreadNotifications = false,
  onBack,
  onOpenNotifications,
  onProfilePress,
  preferredThemeKey = null,
  profileAvatarUrl = null,
  team,
  themeOverrides = null,
}: TeamRosterScreenProps) {
  const { width } = useWindowDimensions();
  const shellWidth = Math.min(width - 28, 860);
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
  const [isMemberConfigOpen, setIsMemberConfigOpen] = useState(false);
  const [isMemberConfigSaving, setIsMemberConfigSaving] = useState(false);
  const [memberConfigDraftGender, setMemberConfigDraftGender] = useState<PersonGender | null>(null);
  const [memberConfigDraftStaffSquadIdsByRole, setMemberConfigDraftStaffSquadIdsByRole] = useState<
    Partial<Record<TeamRosterStaffRole, string[]>>
  >({});
  const [memberConfigDraftSquadIds, setMemberConfigDraftSquadIds] = useState<string[]>([]);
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

  const playerMembers = useMemo(() => members.filter((member) => member.roles.includes('PLAYER')), [members]);
  const committeeMembers = useMemo(() => members.filter((member) => member.roles.includes('COMMITTEE')), [members]);
  const directorMembers = useMemo(() => members.filter((member) => member.roles.includes('DIRECTOR')), [members]);
  const presidentMembers = useMemo(() => members.filter((member) => member.roles.includes('PRESIDENT')), [members]);
  const linkedUserCount = useMemo(() => members.filter((member) => member.hasLinkedUser).length, [members]);

  function closeQuickAddModal() {
    setIsQuickAddOpen(false);
  }

  function openMemberConfig(member: TeamRosterMember) {
    setSelectedMember(member);
    setMemberConfigDraftGender(member.gender);
    setMemberConfigDraftStaffSquadIdsByRole(member.staffSquadIdsByRole);
    setMemberConfigDraftSquadIds(member.squadIds);
    setIsMemberConfigOpen(true);
  }

  function closeMemberConfigModal() {
    setIsMemberConfigOpen(false);
    setSelectedMember(null);
    setMemberConfigDraftGender(null);
    setMemberConfigDraftStaffSquadIdsByRole({});
    setMemberConfigDraftSquadIds([]);
  }

  function handleChangeMemberConfigGender(value: PersonGender | null) {
    setMemberConfigDraftGender(value);

    if (!selectedMember?.teamPlayerId) {
      return;
    }

    setMemberConfigDraftSquadIds((current) =>
      current.filter((squadId) => {
        const squad = squads.find((item) => item.id === squadId);
        return squad ? isSquadCompatibleWithPersonGender(squad, value) : false;
      }),
    );
  }

  function toggleMemberConfigSquad(squadId: string) {
    setMemberConfigDraftSquadIds((current) =>
      current.includes(squadId)
        ? current.filter((item) => item !== squadId)
        : [...current, squadId],
    );
  }

  function toggleMemberConfigStaffSquad(role: TeamRosterStaffRole, squadId: string) {
    setMemberConfigDraftStaffSquadIdsByRole((current) => {
      const currentRoleSquads = current[role] ?? [];
      const nextRoleSquads = currentRoleSquads.includes(squadId)
        ? currentRoleSquads.filter((item) => item !== squadId)
        : [...currentRoleSquads, squadId];

      return {
        ...current,
        [role]: nextRoleSquads,
      };
    });
  }

  async function handleSaveMemberConfig() {
    if (!selectedMember) {
      return;
    }

    if (selectedMember.teamPlayerId && !isBinaryPersonGender(memberConfigDraftGender)) {
      setFeedbackMessage('Informe Masculino ou Feminino para configurar categorias de atleta.');
      return;
    }

    try {
      setIsMemberConfigSaving(true);
      setFeedbackMessage(null);

      await saveTeamRosterMemberConfig(selectedMember.id, {
        gender: memberConfigDraftGender,
        staffSquadIdsByRole: buildMemberConfigStaffPayload(selectedMember, memberConfigDraftStaffSquadIdsByRole),
        squadIds: selectedMember.teamPlayerId ? memberConfigDraftSquadIds : [],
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

  async function handleSaveQuickAdd(draft: QuickPersonDraft) {
    const fullName = draft.fullName.trim();
    const nickname = draft.nickname.trim();

    if (!fullName && !nickname) {
      setFeedbackMessage('Preencha ao menos nome ou apelido para cadastrar o integrante.');
      return;
    }

    if (!draft.addAsPlayer) {
      setFeedbackMessage('Cadastro rápido persistente salva apenas jogadores do elenco por enquanto.');
      return;
    }

    if (draft.addAsCommittee || draft.addAsDirector || draft.addAsPresident) {
      setFeedbackMessage('Comissão, diretoria e presidência dependem de usuário vinculado. Salve apenas como jogador por enquanto.');
      return;
    }

    try {
      setIsQuickAddSaving(true);
      setFeedbackMessage(null);

      await createQuickTeamRosterPerson(team.id, {
        addAsPlayer: draft.addAsPlayer,
        avatarUploadToken: draft.avatarUploadToken,
        dominantFoot: draft.dominantFoot,
        fullName,
        gender: draft.gender,
        modality: draft.addAsPlayer ? draft.modality : null,
        nickname,
        positionCodes: draft.addAsPlayer ? draft.positionCodes : [],
        sportContexts: draft.addAsPlayer ? draft.sportContexts : {},
      });

      await reloadRoster();
      setFeedbackMessage('Integrante salvo no banco.');
      closeQuickAddModal();
    } catch (error) {
      console.warn('Could not save quick roster person.', error);
      setFeedbackMessage('Não foi possível salvar o integrante agora.');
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
          isCompact={width < 520}
          onBack={onBack}
          onOpenContextFilter={handleOpenContextFilter}
          openContextFilter={openContextFilter}
          renderRightAction={() => (
            <TeamContextHeaderIconButton
              hookId="team-roster-button-quick-add"
              iconName="person-add-outline"
              isCompact={width < 520}
              onPress={() => setIsQuickAddOpen(true)}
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
        <View className="self-center w-full gap-4 px-[14px] pt-3" style={{ maxWidth: shellWidth }} {...hookProps('team-roster-container-shell')}>
          <View {...hookProps('team-roster-card-summary')}>
            <View className="max-w-[500px] flex-row gap-3" {...hookProps('team-roster-container-summary-metrics')}>
              <RosterMetricCard label="Integrantes" theme={experienceTheme} value={members.length} {...hookProps('team-roster-metric-members')} />
              <RosterMetricCard label="Jogadores" theme={experienceTheme} value={playerMembers.length} {...hookProps('team-roster-metric-players')} />
              <RosterMetricCard label="Usuários" theme={experienceTheme} value={linkedUserCount} {...hookProps('team-roster-metric-linked-users')} />
            </View>
          </View>

          {/*{feedbackMessage ? (
            <View
              className="rounded-xl border px-4 py-3"
              style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
              {...hookProps('team-roster-container-feedback')}
            >
              <Text className="text-[0.95rem] leading-5" style={{ color: experienceTheme.textMuted }} {...hookProps('team-roster-text-feedback')}>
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
                members={playerMembers}
                isCompact={width < 520}
                modalities={[selectedRosterModality]}
                onSelectModality={setSelectedRosterModality}
                onSelectSquad={setSelectedSquadId}
                selectedModality={selectedRosterModality}
                selectedSquadId={selectedSquadId}
                squads={[]}
                onOpenMemberConfig={openMemberConfig}
                team={team}
                theme={experienceTheme}
              />
              <RosterSection
                emptyLabel="Nenhuma presidência cadastrada ainda."
                iconFamily="material-community"
                iconName="crown-outline"
                members={presidentMembers}
                isCompact={width < 520}
                onOpenMemberConfig={openMemberConfig}
                sectionKey="presidents"
                theme={experienceTheme}
                title="Presidência"
              />
              <RosterSection
                emptyLabel="Nenhum diretor cadastrado ainda."
                iconName="briefcase-outline"
                members={directorMembers}
                isCompact={width < 520}
                onOpenMemberConfig={openMemberConfig}
                sectionKey="directors"
                theme={experienceTheme}
                title="Diretoria"
              />
              <RosterSection
                emptyLabel="Nenhum integrante de comissão cadastrado ainda."
                iconName="people-outline"
                members={committeeMembers}
                isCompact={width < 520}
                onOpenMemberConfig={openMemberConfig}
                sectionKey="committee"
                theme={experienceTheme}
                title="Comissão"
              />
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

      <TeamExperienceBottomBar
        activeKey={null}
        hasUnreadNotifications={hasUnreadNotifications}
        onNotificationsPress={onOpenNotifications}
        onProfilePress={onProfilePress}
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
              mode="roster"
              onCancel={closeQuickAddModal}
              onSubmit={handleSaveQuickAdd}
              theme={experienceTheme}
            />
          </View>
        </View>
      </Modal>

      <Modal animationType="fade" transparent visible={isMemberConfigOpen} onRequestClose={closeMemberConfigModal}>
        <View className="flex-1 items-center justify-center bg-black/70 px-4 py-6" {...hookProps('team-roster-modal-member-config-overlay')}>
          <View
            className="w-full max-w-[430px] overflow-hidden rounded-xl border"
            style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
            {...hookProps('team-roster-modal-member-config-card')}
          >
          <ScrollView
            contentContainerClassName="gap-4 p-4"
            showsVerticalScrollIndicator={false}
            {...hookProps('team-roster-modal-member-config-scroll')}
          >
            <View className="flex-row items-start justify-between gap-3" {...hookProps('team-roster-modal-member-config-header')}>
              <View className="min-w-0 flex-1">
                <Text className="font-slab text-[2rem] uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-roster-modal-member-config-title')}>
                  Configurar integrante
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

            <View className="flex-row items-center gap-3" {...hookProps('team-roster-modal-member-config-identity')}>
              <View
                className="h-[54px] w-[54px] items-center justify-center overflow-hidden rounded-full"
                style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.accentPrimary, borderWidth: 1 }}
                {...hookProps('team-roster-modal-member-config-avatar')}
              >
                {selectedMember?.avatarUrl ? (
                  <Image
                    resizeMode="cover"
                    source={{ uri: selectedMember.avatarUrl }}
                    style={{ height: '100%', width: '100%' }}
                    {...hookProps('team-roster-modal-member-config-avatar-image')}
                  />
                ) : (
                  <Ionicons color={experienceTheme.accentPrimary} name="person-outline" size={18} />
                )}
              </View>
              <Text
                className="min-w-0 flex-1 text-2xl "
                style={{ color: experienceTheme.textPrimary }}
                {...hookProps('team-roster-modal-member-config-name')}
              >
                {selectedMember?.displayName ?? 'Integrante'}
              </Text>
            </View>

            {selectedMember ? (
              <OptionSelectField
                label="Gênero da pessoa"
                modalTitle={selectedMember.teamPlayerId ? 'Gênero do atleta' : 'Gênero da pessoa'}
                onChange={(value) => handleChangeMemberConfigGender(value[0] ?? null)}
                options={selectedMember.teamPlayerId ? PLAYER_PERSON_GENDER_OPTIONS : PERSON_GENDER_OPTIONS}
                placeholder="Selecionar gênero"
                searchPlaceholder="Buscar gênero"
                selectionMode="single"
                theme={experienceTheme}
                value={memberConfigDraftGender ? [memberConfigDraftGender] : []}
                searchEnabled={false}
                {...hookProps('team-roster-select-member-config-person-gender')}
              />
            ) : null}

            {selectedMember?.teamPlayerId ? (
              <View className="gap-4" {...hookProps('team-roster-container-member-config-squads')}>
                <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-roster-text-member-config-description')}>
                  Selecione em quais categorias este jogador participa.
                </Text>

                {team.modalities.map((modality) => {
                  const modalitySquads = squads.filter((squad) => squad.modality === modality);

                  if (!modalitySquads.length) {
                    return null;
                  }

                  return (
                    <View
                      className="gap-3 rounded-[20px] border p-3"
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
                          const isCompatible = isSquadCompatibleWithPersonGender(squad, memberConfigDraftGender);

                          return (
                            <Pressable
                              accessibilityRole="button"
                              className="rounded-full border px-4 py-2"
                              disabled={!isCompatible}
                              key={squad.id}
                              onPress={() => toggleMemberConfigSquad(squad.id)}
                              style={{
                                backgroundColor: isSelected ? experienceTheme.accentPrimary : experienceTheme.surfaceCard,
                                borderColor: isSelected ? experienceTheme.accentPrimary : experienceTheme.borderDefault,
                                opacity: isCompatible ? 1 : 0.35,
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
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-roster-text-member-config-not-player')}>
                Este integrante não possui vínculo de jogador ativo. As categorias esportivas ficam disponíveis apenas para atletas.
              </Text>
            )}

            {selectedMember ? (
              <MemberStaffAssignmentsEditor
                draftSquadIdsByRole={memberConfigDraftStaffSquadIdsByRole}
                member={selectedMember}
                onToggleSquad={toggleMemberConfigStaffSquad}
                squads={squads}
                theme={experienceTheme}
              />
            ) : null}

            <Pressable
              accessibilityRole="button"
              className="min-h-[54px] items-center justify-center rounded-lg px-[18px]"
              disabled={isMemberConfigSaving || !selectedMember || Boolean(selectedMember.teamPlayerId && !isBinaryPersonGender(memberConfigDraftGender))}
              onPress={() => void handleSaveMemberConfig()}
              style={{
                backgroundColor: experienceTheme.accentPrimary,
                opacity: isMemberConfigSaving || !selectedMember || Boolean(selectedMember.teamPlayerId && !isBinaryPersonGender(memberConfigDraftGender)) ? 0.6 : 1,
              }}
              {...hookProps('team-roster-button-save-member-config')}
            >
              <Text className="text-[1.1rem] font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }} {...hookProps('team-roster-text-save-member-config')}>
                {isMemberConfigSaving ? 'Salvando...' : 'Salvar configurações'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              className="min-h-[54px] items-center justify-center rounded-lg px-[18px]"
              disabled={isMemberConfigSaving}
              onPress={closeMemberConfigModal}
              style={{ borderColor: experienceTheme.accentPrimary, borderWidth: 1 }}
              {...hookProps('team-roster-button-cancel-member-config')}
            >
              <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-roster-text-cancel-member-config')}>
                Cancelar
              </Text>
            </Pressable>
          </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function MemberStaffAssignmentsEditor({
  draftSquadIdsByRole,
  member,
  onToggleSquad,
  squads,
  theme,
}: {
  draftSquadIdsByRole: Partial<Record<TeamRosterStaffRole, string[]>>;
  member: TeamRosterMember;
  onToggleSquad: (role: TeamRosterStaffRole, squadId: string) => void;
  squads: TeamSquad[];
  theme: TeamExperienceTheme;
}) {
  const staffRoles = getMemberStaffRoles(member);

  if (!staffRoles.length) {
    return null;
  }

  return (
    <View className="gap-4" {...hookProps('team-roster-container-member-config-staff-assignments')}>
      <Text className="text-base leading-6" style={{ color: theme.textMuted }} {...hookProps('team-roster-text-member-config-staff-description')}>
        Selecione em quais categorias esta função atua.
      </Text>

      {staffRoles.map((role) => (
        <View
          className="gap-3 rounded-xl border p-3"
          key={role}
          style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
          {...hookProps(`team-roster-container-member-config-staff-${role.toLowerCase()}`)}
        >
          <View className="flex-row items-center gap-2">
            {renderStaffRoleIcon(role, theme)}
            <Text className="text-[1rem] font-bold leading-6" style={{ color: theme.textPrimary }} {...hookProps(`team-roster-text-member-config-staff-${role.toLowerCase()}`)}>
              {STAFF_ROLE_LABELS[role]}
            </Text>
          </View>

          <View className="gap-3" {...hookProps(`team-roster-container-member-config-staff-modalities-${role.toLowerCase()}`)}>
            {MODALITY_OPTIONS.map((modality) => {
              const modalitySquads = squads.filter((squad) => squad.modality === modality);

              if (!modalitySquads.length) {
                return null;
              }

              return (
                <View className="gap-2" key={`${role}-${modality}`} {...hookProps(`team-roster-container-member-config-staff-${role.toLowerCase()}-${modality.toLowerCase()}`)}>
                  <Text className="text-[0.85rem] font-bold uppercase leading-4" style={{ color: theme.textMuted }}>
                    {getModalityLabel(modality)}
                  </Text>

                  <View className="flex-row flex-wrap gap-2" {...hookProps(`team-roster-container-member-config-staff-${role.toLowerCase()}-${modality.toLowerCase()}-squads`)}>
                    {modalitySquads.map((squad) => {
                      const isSelected = (draftSquadIdsByRole[role] ?? []).includes(squad.id);

                      return (
                        <Pressable
                          accessibilityRole="button"
                          className="rounded-lg border px-4 py-2"
                          key={squad.id}
                          onPress={() => onToggleSquad(role, squad.id)}
                          style={{
                            backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceCard,
                            borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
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
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ))}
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
  selectedModality: SportModality;
  selectedSquadId: string | null;
  squads: TeamSquad[];
  team: TeamSummary;
  theme: TeamExperienceTheme;
}) {
  const selectedFrameCount = team.modality_frame_counts[selectedModality] ?? 1;
  const modalityMembers = members
    .filter((member) => hasPlayerModality(member, selectedModality))
    .filter((member) => !selectedSquadId || member.squadIds.includes(selectedSquadId));
  const relatedMembers = modalityMembers.filter((member) => isMemberAssignedToFrame(member, selectedModality, selectedFrameCount));
  const unassignedMembers = modalityMembers.filter((member) => !relatedMembers.some((related) => related.id === member.id));
  const frameGroups = selectedFrameCount === 2
    ? [
        { frameType: 'FIRST_FRAME' as const, label: '1º quadro' },
        { frameType: 'SECOND_FRAME' as const, label: '2º quadro' },
      ]
    : [{ frameType: 'UNASSIGNED' as const, label: 'Quadro único' }];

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

      {squads.length > 1 ? (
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
      ) : null}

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
            Jogadores do elenco
          </Text>
        </View>

        <View className="gap-3" {...hookProps(`team-roster-container-frame-groups-${selectedModality.toLowerCase()}`)}>
          {frameGroups.map((frameGroup, index) => {
            const frameMembers = modalityMembers.filter(
              (member) => member.frameDefaultsByModality[selectedModality] === frameGroup.frameType,
            );

            return (
              <View
                className="gap-3 rounded-xl border px-3 py-3"
                key={frameGroup.frameType}
                style={{ backgroundColor: theme.surfaceBase, borderColor: `${theme.borderDefault}70` }}
                {...hookProps(`team-roster-container-frame-${selectedModality.toLowerCase()}-${index + 1}`)}
              >
                <Text className="text-[0.9rem] font-bold uppercase leading-5" style={{ color: theme.textMuted }} {...hookProps(`team-roster-text-frame-${selectedModality.toLowerCase()}-${index + 1}`)}>
                  {frameGroup.label}
                </Text>
                {frameMembers.length ? (
                  <View className="gap-3" {...hookProps(`team-roster-container-frame-members-${selectedModality.toLowerCase()}-${index + 1}`)}>
                    {frameMembers.map((member) => (
                      <RosterMemberRow
                        key={member.id}
                        member={member}
                        modality={selectedModality}
                        onPress={() => onOpenMemberConfig(member)}
                        rowKey={`frame-${selectedModality.toLowerCase()}-${frameGroup.frameType.toLowerCase()}-${member.id}`}
                        showPlayerBadge
                        theme={theme}
                      />
                    ))}
                  </View>
                ) : (
                  <Text className="text-[0.95rem] leading-6" style={{ color: theme.textMuted }} {...hookProps(`team-roster-text-frame-empty-${selectedModality.toLowerCase()}-${index + 1}`)}>
                    Nenhum jogador relacionado neste quadro.
                  </Text>
                )}
              </View>
            );
          })}
        </View>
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
  const showPlayerBadge = sectionKey === 'players';

  return (
    <View
      className="gap-3 rounded-xl border p-4"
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
          className={
            isCompact
              ? 'min-w-0 flex-1 flex-wrap font-slab text-3xl uppercase'
              : 'min-w-0 flex-1 flex-wrap font-slab text-[30px] leading-[34px] uppercase'
          }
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
              key={member.id}
              className="flex-row gap-3 border-b pb-5 pt-1 last:border-0 last:pb-0"
              onPress={onOpenMemberConfig ? () => onOpenMemberConfig(member) : undefined}
              style={{ borderColor: `${theme.borderDefault}50` }}
              {...hookProps(`team-roster-member-${member.id}`)}
            >
              <View
                className="h-[54px] w-[54px] items-center justify-center overflow-hidden rounded-full"
                style={{ backgroundColor: theme.surfaceCard, borderColor: theme.accentPrimary, borderWidth: 1 }}
              >
                {member.avatarUrl ? (
                  <Image
                    resizeMode="cover"
                    source={{ uri: member.avatarUrl }}
                    style={{ height: '100%', width: '100%' }}
                    {...hookProps(`team-roster-member-${member.id}-avatar-image`)}
                  />
                ) : (
                  <Ionicons color={theme.accentPrimary} name="person-outline" size={18} />
                )}
              </View>

              <View className="min-w-0 flex-1 gap-1">
                <Text className="text-[1rem] font-bold leading-6" style={{ color: theme.textPrimary }}>
                  {member.shirtNumber ? `${member.shirtNumber} ` : ''}
                  {member.displayName}
                </Text>

                {showPlayerBadge && member.roles.includes('PLAYER') ? (
                  <Text
                    className="w-fit rounded-full border px-2 py-1 text-[0.9rem] leading-5"
                    style={{ color: theme.textMuted, borderColor: `${theme.textMuted}50`, borderWidth: 1 }}
                  >
                    {member.positionLabel || 'Posição em definição'}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      ) : (
        <Text className="text-[0.95rem] leading-6" style={{ color: theme.textMuted }} {...hookProps(`team-roster-section-${sectionKey}-empty`)}>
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
  rowKey,
  showPlayerBadge,
  theme,
}: {
  member: TeamRosterMember;
  modality?: SportModality;
  onPress?: () => void;
  rowKey: string;
  showPlayerBadge: boolean;
  theme: TeamExperienceTheme;
}) {
  const positionLabels = modality
    ? member.positionLabelsByModality[modality] ?? []
    : member.positionLabel?.split(',').map((label) => label.trim()).filter(Boolean) ?? [];

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      className="flex-row gap-3 border-b pb-5 pt-1 last:border-0 last:pb-0"
      onPress={onPress}
      style={{ borderColor: `${theme.borderDefault}50` }}
      {...hookProps(`team-roster-member-${rowKey}`)}
    >
      <View
        className="h-[54px] w-[54px] items-center justify-center overflow-hidden rounded-full"
        style={{ backgroundColor: theme.surfaceCard, borderColor: theme.accentPrimary, borderWidth: 1 }}
      >
        {member.avatarUrl ? (
          <Image
            resizeMode="cover"
            source={{ uri: member.avatarUrl }}
            style={{ height: '100%', width: '100%' }}
            {...hookProps(`team-roster-member-${rowKey}-avatar-image`)}
          />
        ) : (
          <Ionicons color={theme.accentPrimary} name="person-outline" size={18} />
        )}
      </View>

      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-[1rem] font-bold leading-6" style={{ color: theme.textPrimary }}>
          {member.shirtNumber ? `${member.shirtNumber} ` : ''}
          {member.displayName}
        </Text>

        {showPlayerBadge && member.roles.includes('PLAYER') ? (
          positionLabels.length ? (
            <View className="flex-row flex-wrap gap-1" {...hookProps(`team-roster-member-${rowKey}-position-badges`)}>
              {positionLabels.map((positionLabel) => (
                <Text
                  key={positionLabel}
                  className="rounded-full border px-2 py-1 text-[0.9rem] leading-5"
                  style={{ color: theme.textMuted, borderColor: `${theme.textMuted}50`, borderWidth: 1 }}
                  {...hookProps(`team-roster-member-${rowKey}-position-badge-${positionLabel.toLowerCase()}`)}
                >
                  {positionLabel}
                </Text>
              ))}
            </View>
          ) : (
            <Text
              className="self-start rounded-full border px-2 py-1 text-[0.9rem] leading-5"
              style={{ color: theme.textMuted, borderColor: `${theme.textMuted}50`, borderWidth: 1 }}
              {...hookProps(`team-roster-member-${rowKey}-position-empty`)}
            >
              Posição em definição
            </Text>
          )
        ) : null}
      </View>
    </Pressable>
  );
}

function hasPlayerModality(member: TeamRosterMember, modality: SportModality) {
  const modalityPositions = member.positionLabelsByModality[modality];
  return !Object.keys(member.positionLabelsByModality).length || Boolean(modalityPositions?.length);
}

function isMemberAssignedToFrame(member: TeamRosterMember, modality: SportModality, frameCount: number) {
  const frameType = member.frameDefaultsByModality[modality];
  return frameType === 'FIRST_FRAME' || frameType === 'SECOND_FRAME' || (frameCount === 1 && frameType === 'UNASSIGNED');
}

function isSquadCompatibleWithPersonGender(squad: TeamSquad, gender: PersonGender | null) {
  if (squad.gender_category === 'MALE' || squad.gender_category === 'FEMALE') {
    return squad.gender_category === gender;
  }

  return false;
}

function getMemberStaffRoles(member: TeamRosterMember): TeamRosterStaffRole[] {
  return member.roles.filter((role): role is TeamRosterStaffRole => role === 'COMMITTEE' || role === 'DIRECTOR' || role === 'PRESIDENT');
}

function buildMemberConfigStaffPayload(
  member: TeamRosterMember,
  draftSquadIdsByRole: Partial<Record<TeamRosterStaffRole, string[]>>,
) {
  return getMemberStaffRoles(member).reduce<Partial<Record<TeamRosterStaffRole, string[]>>>((payload, role) => {
    payload[role] = draftSquadIdsByRole[role] ?? [];
    return payload;
  }, {});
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

function getSquadLabel(squad: TeamSquad) {
  return squad.name || [
    getModalityLabel(squad.modality),
    getAgeCategoryLabel(squad.age_category),
    squad.gender_category === 'NOT_APPLICABLE' ? null : getGenderCategoryLabel(squad.gender_category),
  ].filter(Boolean).join(' ');
}
