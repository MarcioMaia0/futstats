import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ContextFilterSelect, type OptionSelectItem } from '../../../components/inputs/ContextFilterSelect';
import { ThemedTextureBackground } from '../../../components/layout/ThemedTextureBackground';
import { useDashboardShell } from '../../../components/layout/useDashboardShell';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { AppBottomBar } from '../../../components/navigation/AppBottomBar';
import { TeamProfileFeatureCards } from '../components/profile/TeamProfileFeatureCards';
import { TeamProfileCollapsibleLayout } from '../components/profile/TeamProfileCollapsibleLayout';
import { TeamProfileHero } from '../components/profile/TeamProfileHero';
import { TeamProfileQuickActions } from '../components/profile/TeamProfileQuickActions';
import type { ScheduledMatchSummaryItem } from '../components/schedule/ScheduledMatchSummary';
import { TeamProfileSummaryCard } from '../components/profile/TeamProfileSummaryCard';
import {
  buildSummaryStats,
  formatFoundedLabel,
  getAvailableSummaryFilters,
  getMatchesForFilter,
  hookProps,
  MOCK_TEAM_MATCHES,
  type SummaryFilterKey,
} from '../components/profile/teamProfileUtils';
import {
  getModalityLabel,
  SPORT_MODALITIES,
  TEAM_SQUAD_AGE_CATEGORY_OPTIONS,
  TEAM_SQUAD_GENDER_CATEGORY_OPTIONS,
} from '../config/teamOptions';
import {
  resolveExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import { fetchTeamScheduledMatches, type TeamScheduleItem } from '../services/teamScheduleService';
import { fetchTeamRoster, type TeamRosterMember } from '../services/teamRosterService';
import type { TeamSummary } from '../services/teamService';
import {
  fetchTeamSquads,
  fetchTeamViewPreference,
  saveTeamViewPreference,
  type SportModality,
  type TeamSquad,
  type TeamSquadAgeCategory,
  type TeamSquadGenderCategory,
  type TeamViewPreference,
} from '../services/teamService';
import { canShowMatchOperationEntryPoint } from '../utils/matchOperationEntryPoint';

type TeamProfileScreenProps = {
  canManageTeam?: boolean;
  currentUserPersonId?: string | null;
  hasUnreadNotifications?: boolean;
  isCurrentUserAppAdmin?: boolean;
  themeOverrides?: TeamExperienceThemeOverrides | null;
  onBack?: () => void;
  onOpenIconPreview?: () => void;
  onOpenNotifications?: () => void;
  onOpenRoster?: () => void;
  onOpenSchedule?: () => void;
  onOpenSearch?: () => void;
  onOpenSettings?: () => void;
  isProfileMenuOpen?: boolean;
  onCloseProfileMenu?: () => void;
  onLogoutPress?: () => void;
  onOpenProfilePress?: () => void;
  onProfilePress?: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  profileAvatarUrl?: string | null;
  team: TeamSummary;
};

const PROFILE_HEADER_AREA_HEIGHT = 66;
const MODALITY_OPTIONS: SportModality[] = SPORT_MODALITIES;
const AGE_CATEGORY_OPTIONS = TEAM_SQUAD_AGE_CATEGORY_OPTIONS;
const GENDER_CATEGORY_OPTIONS = TEAM_SQUAD_GENDER_CATEGORY_OPTIONS;

type TeamProfileContextSelection = {
  ageCategory: TeamSquadAgeCategory | null;
  genderCategory: TeamSquadGenderCategory | null;
  modality: SportModality | null;
  squadId: string | null;
};
type ContextFilterKey = 'ageCategory' | 'gender' | 'modality';
type ContextFilterLayout = {
  height?: number;
  width: number;
  x: number;
  y?: number;
};
type OpenContextDropdown = {
  emptyLabel: string;
  options: Array<OptionSelectItem<string>>;
  title: string;
  value: string | null;
};
type TeamProfileFilterCapacity = {
  canShowAgeCategory: boolean;
  canShowGender: boolean;
  canShowModality: boolean;
  maxVisibleFilters: 0 | 1 | 2 | 3;
};

export function TeamProfileScreen({
  canManageTeam = false,
  currentUserPersonId = null,
  hasUnreadNotifications = false,
  isCurrentUserAppAdmin = false,
  onBack,
  onOpenIconPreview,
  onOpenNotifications,
  onOpenRoster,
  onOpenSchedule,
  onOpenSearch,
  onOpenSettings,
  isProfileMenuOpen = false,
  onCloseProfileMenu,
  onLogoutPress,
  onOpenProfilePress,
  onProfilePress,
  preferredThemeKey = null,
  profileAvatarUrl = null,
  team,
  themeOverrides = null,
}: TeamProfileScreenProps) {
  const { width, isCompact, pageHorizontalPadding, shellWidth } = useDashboardShell();
  const shouldBreakSummaryRows = width <= 768;
  const crestSize = isCompact ? 136 : 224;
  const crestUri = team.crest_url;
  const cityStateLabel = [team.region_city, team.region_state].filter(Boolean).join(', ');
  const zoneLabel = team.region_zone?.trim() || 'Zona em definição';
  const foundedLabel = formatFoundedLabel(team);
  const [summaryFilter, setSummaryFilter] = useState<SummaryFilterKey>('start');
  const [nextScheduleMatch, setNextScheduleMatch] = useState<TeamScheduleItem | null>(null);
  const [rosterMembers, setRosterMembers] = useState<TeamRosterMember[]>([]);
  const [teamSquads, setTeamSquads] = useState<TeamSquad[]>([]);
  const [contextSelection, setContextSelection] = useState<TeamProfileContextSelection>({
    ageCategory: null,
    genderCategory: null,
    modality: null,
    squadId: null,
  });
  const [openContextFilter, setOpenContextFilter] = useState<ContextFilterKey | null>(null);
  const [openContextFilterLayout, setOpenContextFilterLayout] = useState<ContextFilterLayout | null>(null);
  const filterTriggerRefs = useRef<Partial<Record<ContextFilterKey, View | null>>>({});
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

  const availableFilters = useMemo(() => getAvailableSummaryFilters(new Date()), []);
  const filteredMatches = useMemo(
    () => getMatchesForFilter(MOCK_TEAM_MATCHES, summaryFilter, new Date()),
    [summaryFilter],
  );
  const summary = useMemo(() => buildSummaryStats(filteredMatches), [filteredMatches]);
  const activeTeamSquads = useMemo(() => teamSquads.filter((squad) => squad.status === 'ACTIVE'), [teamSquads]);
  const nextScheduleMatchSquad = useMemo(
    () => (nextScheduleMatch ? findTeamProfileScheduleSquad(nextScheduleMatch, activeTeamSquads) : null),
    [activeTeamSquads, nextScheduleMatch],
  );
  const nextMatchSummaryItem = useMemo(
    () => (nextScheduleMatch ? buildTeamProfileScheduledMatchSummaryItem(nextScheduleMatch, team) : null),
    [nextScheduleMatch, team],
  );
  const canShowNextMatchOperationEntryPoint = nextScheduleMatch
    ? canShowMatchOperationEntryPoint({
        canManageTeam,
        currentUserPersonId,
        frameCount: nextScheduleMatch.frameCount,
        isCurrentUserAppAdmin,
        matchDate: nextScheduleMatch.matchDate,
        modality: nextScheduleMatch.modality,
        rosterMembers,
        selectedSquadId: nextScheduleMatchSquad?.id ?? null,
        squads: activeTeamSquads,
      })
    : false;
  const visibleContextFilters = useMemo(
    () => buildTeamProfileContextFilters(activeTeamSquads, contextSelection),
    [activeTeamSquads, contextSelection],
  );
  const contextFilterCapacity = useMemo(
    () => buildTeamProfileFilterCapacity(activeTeamSquads),
    [activeTeamSquads],
  );
  const openContextDropdown = useMemo<OpenContextDropdown | null>(() => {
    if (openContextFilter === 'modality') {
      return {
        emptyLabel: 'Nenhuma modalidade configurada.',
        options: getContextDropdownOptions('modality', visibleContextFilters, contextSelection),
        title: 'Selecionar modalidade',
        value: contextSelection.modality,
      };
    }

    if (openContextFilter === 'ageCategory') {
      return {
        emptyLabel: 'Nenhuma categoria configurada.',
        options: getContextDropdownOptions('ageCategory', visibleContextFilters, contextSelection),
        title: 'Selecionar categoria',
        value: contextSelection.ageCategory,
      };
    }

    if (openContextFilter === 'gender') {
      return {
        emptyLabel: 'Nenhum gênero configurado.',
        options: getContextDropdownOptions('gender', visibleContextFilters, contextSelection),
        title: 'Selecionar gênero',
        value: contextSelection.genderCategory,
      };
    }

    return null;
  }, [contextSelection.ageCategory, contextSelection.genderCategory, contextSelection.modality, openContextFilter, visibleContextFilters]);

  const titleClass = isCompact ? 'font-slab text-[40px] uppercase' : 'font-slab text-[60px] leading-[60px] uppercase';
  const locationClass = isCompact ? 'text-base leading-6' : 'text-[20px] leading-7';

  useEffect(() => {
    let isMounted = true;

    async function loadTeamContext() {
      try {
        const [squads, preference, scheduleItems, nextRosterMembers] = await Promise.all([
          fetchTeamSquads(team.id),
          fetchTeamViewPreference(team.id),
          fetchTeamScheduledMatches(team.id),
          fetchTeamRoster(team.id),
        ]);

        if (!isMounted) {
          return;
        }

        const activeSquads = squads.filter((squad) => squad.status === 'ACTIVE');
        setTeamSquads(squads);
        setRosterMembers(nextRosterMembers);
        setNextScheduleMatch(scheduleItems.find((item) => item.status !== 'CANCELLED') ?? scheduleItems[0] ?? null);
        setContextSelection(resolveTeamProfileContextSelection(activeSquads, preference));
      } catch {
        if (isMounted) {
          setTeamSquads([]);
          setRosterMembers([]);
          setNextScheduleMatch(null);
          setContextSelection({ ageCategory: null, genderCategory: null, modality: null, squadId: null });
        }
      }
    }

    void loadTeamContext();

    return () => {
      isMounted = false;
    };
  }, [team.id]);

  useEffect(() => {
    setContextSelection((current) => resolveTeamProfileContextSelection(activeTeamSquads, current));
  }, [activeTeamSquads]);

  useEffect(() => {
    if (!openContextFilter || openContextDropdown) {
      return;
    }

    setOpenContextFilter(null);
    setOpenContextFilterLayout(null);
  }, [openContextDropdown, openContextFilter]);

  async function applyContextSelection(nextSelection: TeamProfileContextSelection) {
    setContextSelection(nextSelection);

    try {
      await saveTeamViewPreference(team.id, {
        selectedGender: nextSelection.genderCategory,
        selectedModality: nextSelection.modality,
        selectedSquadId: nextSelection.squadId,
      });
    } catch {
      // Preference persistence should not block the profile view.
    }
  }

  function handleChangeContextModality(value: SportModality[]) {
    const nextSelection = resolveTeamProfileContextSelection(activeTeamSquads, {
      modality: value[0] ?? null,
    });

    void applyContextSelection(nextSelection);
  }

  function handleChangeContextAgeCategory(value: TeamSquadAgeCategory[]) {
    const nextSelection = resolveTeamProfileContextSelection(activeTeamSquads, {
      ageCategory: value[0] ?? null,
      modality: contextSelection.modality,
    });

    void applyContextSelection(nextSelection);
  }

  function handleChangeContextGender(value: TeamSquadGenderCategory[]) {
    const nextSelection = resolveTeamProfileContextSelection(activeTeamSquads, {
      ageCategory: contextSelection.ageCategory,
      genderCategory: value[0] ?? null,
      modality: contextSelection.modality,
    });

    void applyContextSelection(nextSelection);
  }

  function handleOpenContextFilter(filter: ContextFilterKey) {
    if (openContextFilter === filter) {
      setOpenContextFilter(null);
      setOpenContextFilterLayout(null);
      return;
    }

    if (!getContextDropdownOptions(filter, visibleContextFilters, contextSelection).length) {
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
      handleChangeContextAgeCategory([value as TeamSquadAgeCategory]);
    }

    if (openContextFilter === 'gender') {
      handleChangeContextGender([value as TeamSquadGenderCategory]);
    }

    setOpenContextFilter(null);
    setOpenContextFilterLayout(null);
  }

  return (
    <View className="flex-1" style={{ backgroundColor: experienceTheme.surfaceBase }}>
      <View className="flex-1 bg-transparent" {...hookProps('team-profile-container-main')}>
        <TeamProfileCollapsibleLayout
          headerHeight={PROFILE_HEADER_AREA_HEIGHT}
          renderHeader={() => (
            <View
              className="h-[66px] overflow-hidden bg-black/50"
              {...hookProps('team-profile-container-collapsible-header')}
            >
          <View className="w-full flex-row items-center justify-between px-5 pt-3" {...hookProps('team-profile-container-header')}>
            <BackCircleButton
              onPress={onBack}
              theme={experienceTheme}
              {...hookProps('team-profile-button-back')}
            />
            <View
              className="min-w-0 flex-1 items-center px-3"
              {...hookProps('team-profile-container-modality-category-gender-filters')}
            >
              {visibleContextFilters.hasAnyFilter ? (
                <View
                  className={`min-w-0 flex-row items-center justify-center gap-2 ${getContextFilterContainerClass(contextFilterCapacity.maxVisibleFilters)}`}
                  {...hookProps('team-profile-container-context-filter-slots')}
                >
                  {contextFilterCapacity.canShowModality ? (
                    <View
                      className={`min-w-0 flex-1 ${visibleContextFilters.shouldShowModality ? '' : 'opacity-0'}`}
                      pointerEvents={visibleContextFilters.shouldShowModality ? 'auto' : 'none'}
                      ref={(node) => {
                        filterTriggerRefs.current.modality = node;
                      }}
                    >
                      <ContextFilterSelect
                        emptyLabel="Nenhuma modalidade configurada."
                        isOpen={openContextFilter === 'modality'}
                        modalTitle="Selecionar modalidade"
                        onOpen={() => handleOpenContextFilter('modality')}
                        options={visibleContextFilters.modalityOptions}
                        placeholder="Modalidade"
                        theme={experienceTheme}
                        value={contextSelection.modality}
                        {...hookProps('team-profile-select-context-modality')}
                      />
                    </View>
                  ) : null}

                  {contextFilterCapacity.canShowAgeCategory ? (
                    <View
                      className={`min-w-0 flex-1 ${visibleContextFilters.shouldShowAgeCategory ? '' : 'opacity-0'}`}
                      pointerEvents={visibleContextFilters.shouldShowAgeCategory ? 'auto' : 'none'}
                      ref={(node) => {
                        filterTriggerRefs.current.ageCategory = node;
                      }}
                    >
                      <ContextFilterSelect
                        emptyLabel="Nenhuma categoria configurada."
                        isOpen={openContextFilter === 'ageCategory'}
                        modalTitle="Selecionar categoria"
                        onOpen={() => handleOpenContextFilter('ageCategory')}
                        options={visibleContextFilters.ageCategoryOptions}
                        placeholder="Categoria"
                        theme={experienceTheme}
                        value={contextSelection.ageCategory}
                        {...hookProps('team-profile-select-context-age-category')}
                      />
                    </View>
                  ) : null}

                  {contextFilterCapacity.canShowGender ? (
                    <View
                      className={`min-w-0 flex-1 ${visibleContextFilters.shouldShowGender ? '' : 'opacity-0'}`}
                      pointerEvents={visibleContextFilters.shouldShowGender ? 'auto' : 'none'}
                      ref={(node) => {
                        filterTriggerRefs.current.gender = node;
                      }}
                    >
                      <ContextFilterSelect
                        emptyLabel="Nenhum gênero configurado."
                        isOpen={openContextFilter === 'gender'}
                        modalTitle="Selecionar gênero"
                        onOpen={() => handleOpenContextFilter('gender')}
                        options={visibleContextFilters.genderOptions}
                        placeholder="Gênero"
                        theme={experienceTheme}
                        value={contextSelection.genderCategory}
                        {...hookProps('team-profile-select-context-gender')}
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
            <View className="flex-row items-center gap-2" {...hookProps('team-profile-container-header-actions')}>
              {/*<Pressable
                accessibilityRole="button"
                className="min-h-[42px] w-[42px] flex items-center justify-center rounded-full"
                style={{
                  backgroundColor: experienceTheme.surfaceCard ?? 'rgba(0, 0, 0, 0.8)',
                }}
                {...hookProps('team-profile-button-share')}
              >
                <Ionicons color={experienceTheme.accentPrimary} name="share-social-outline" size={isCompact ? 18 : 20} />
              </Pressable>*/}
              <Pressable
                accessibilityRole="button"
                className="min-h-[42px] w-[42px] flex items-center justify-center rounded-lg"
                style={{
                  backgroundColor: experienceTheme.surfaceCard ?? 'rgba(0, 0, 0, 0.8)',
                }}
                onPress={onOpenSettings}
                {...hookProps('team-profile-button-settings')}
              >
                <Ionicons color={experienceTheme.accentPrimary} name="settings-outline" size={isCompact ? 18 : 20} />
              </Pressable>
            </View>
          </View>
            </View>
          )}
          renderTabBar={() => (
            <View className="bg-black/50" {...hookProps('team-profile-container-fixed-quick-actions')}>
              <TeamProfileQuickActions
                experienceTheme={experienceTheme}
                isCompact={isCompact}
                onOpenRoster={onOpenRoster}
                onOpenSchedule={onOpenSchedule}
              />
              <View
                className="h-px w-full mt-2"
                style={{ backgroundColor: experienceTheme.borderDefault }}
                {...hookProps('team-profile-divider-quick-actions')}
              />
            </View>
          )}
          scrollProps={{
            contentContainerStyle: { paddingBottom: 110 },
            showsVerticalScrollIndicator: false,
            ...hookProps('team-profile-container-scroll'),
          }}
          tabBarHeight={60}
        >

          <View className="w-full self-center gap-4" {...hookProps('team-profile-container-shell')}>
            <TeamProfileHero
              cityStateLabel={cityStateLabel}
              crestSize={crestSize}
              crestUri={crestUri}
              experienceTheme={experienceTheme}
              foundedLabel={foundedLabel}
              isCompact={isCompact}
              locationClass={locationClass}
              team={team}
              titleClass={titleClass}
              zoneLabel={zoneLabel}
            />

            <View
              className="w-full self-center gap-4"
              style={{ maxWidth: shellWidth, paddingHorizontal: pageHorizontalPadding }}
              {...hookProps('team-profile-container-content')}
            >
              <TeamProfileSummaryCard
                availableFilters={availableFilters}
                experienceTheme={experienceTheme}
                isCompact={isCompact}
                onSummaryFilterChange={setSummaryFilter}
                shouldBreakSummaryRows={shouldBreakSummaryRows}
                summary={summary}
                summaryFilter={summaryFilter}
              />
              <TeamProfileFeatureCards
                crestUri={crestUri}
                canShowPreMatch={canShowNextMatchOperationEntryPoint}
                configuredFrameCountForContext={nextScheduleMatch ? team.modality_frame_counts[nextScheduleMatch.modality] ?? null : null}
                configuredSquads={activeTeamSquads}
                experienceTheme={experienceTheme}
                isCompact={isCompact}
                nextMatchSummaryItem={nextMatchSummaryItem}
                onOpenSchedule={onOpenSchedule}
                onPreMatchPress={onOpenSchedule}
                teamName={team.name}
              />
            </View>
          </View>
        </TeamProfileCollapsibleLayout>

        {openContextFilter && openContextDropdown && openContextFilterLayout ? (
          <View
            className="absolute inset-x-0 top-0 z-50"
            pointerEvents="box-none"
            {...hookProps('team-profile-container-context-filter-dropdown-layer')}
          >
            <Pressable
              accessibilityRole="button"
              className="absolute inset-0 h-[999px]"
              onPress={() => {
                setOpenContextFilter(null);
                setOpenContextFilterLayout(null);
              }}
              {...hookProps('team-profile-button-close-context-filter-dropdown')}
            />
            <View
              className="absolute max-h-[220px] overflow-hidden rounded-xl border"
              style={{
                ...buildContextDropdownFrame(width, openContextFilterLayout),
                backgroundColor: experienceTheme.surfaceCard,
                borderColor: experienceTheme.borderDefault,
              }}
              {...hookProps(`team-profile-dropdown-context-${openContextFilter}`)}
            >
              <ScrollView showsVerticalScrollIndicator={false}>
                {openContextDropdown.options.length ? (
                  <View>
                    {openContextDropdown.options.map((option, index) => (
                      <View key={option.value}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ disabled: option.disabled, selected: option.value === openContextDropdown.value }}
                          className="min-h-[42px] justify-center px-4 py-2"
                          disabled={option.disabled}
                          onPress={() => handleSelectOpenContextOption(option.value)}
                          style={{
                            backgroundColor: experienceTheme.surfaceCard,
                            opacity: option.disabled ? 0.5 : 1,
                          }}
                        >
                          <Text
                            className="text-center text-[20px] leading-6"
                            ellipsizeMode="tail"
                            numberOfLines={1}
                            style={{ color: experienceTheme.accentPrimary }}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                        {index < openContextDropdown.options.length - 1 ? (
                          <View className="mx-4 h-px" style={{ backgroundColor: experienceTheme.borderDefault }} />
                        ) : null}
                      </View>
                    ))}
                  </View>
                ) : (
                  <View className="min-h-[72px] items-center justify-center px-3">
                    <Text className="text-center text-[13px] leading-5" style={{ color: experienceTheme.textMuted }}>
                      {openContextDropdown.emptyLabel}
                    </Text>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        ) : null}

        <AppBottomBar
          activeKey={null}
          hasUnreadNotifications={hasUnreadNotifications}
          isProfileMenuOpen={isProfileMenuOpen}
          onCloseProfileMenu={onCloseProfileMenu}
          onLogoutPress={onLogoutPress}
          onNotificationsPress={onOpenNotifications}
          onOpenProfilePress={onOpenProfilePress}
          onProfilePress={onProfilePress}
          onSearchPress={onOpenSearch ?? onOpenIconPreview}
          profileAvatarUrl={profileAvatarUrl}
          theme={experienceTheme}
        />
      </View>
    </View>
  );
}

function buildTeamProfileContextFilters(squads: TeamSquad[], selection: TeamProfileContextSelection) {
  const modalityOptions = buildModalityOptions(squads);
  const modality = selection.modality ?? modalityOptions[0]?.value ?? null;
  const modalitySquads = modality ? squads.filter((squad) => squad.modality === modality) : squads;
  const ageCategoryOptions = buildAgeCategoryOptions(modalitySquads);
  const ageCategory = selection.ageCategory ?? ageCategoryOptions[0]?.value ?? null;
  const ageCategorySquads = ageCategory
    ? modalitySquads.filter((squad) => squad.age_category === ageCategory)
    : modalitySquads;
  const genderOptions = buildGenderOptions(ageCategorySquads);
  const shouldShowModality = modalityOptions.length > 1;
  const shouldShowAgeCategory = shouldShowModality
    ? ageCategoryOptions.length > 1
    : buildAgeCategoryOptions(squads).length > 1;
  const shouldShowGender = shouldShowAgeCategory
    ? genderOptions.length > 1
    : buildGenderOptions(modalitySquads).length > 1;

  return {
    ageCategoryOptions,
    genderOptions,
    hasAnyFilter: shouldShowModality || shouldShowAgeCategory || shouldShowGender,
    modalityOptions,
    shouldShowAgeCategory,
    shouldShowGender,
    shouldShowModality,
  };
}

function findTeamProfileScheduleSquad(item: TeamScheduleItem, squads: TeamSquad[]) {
  return squads.find((squad) =>
    squad.status === 'ACTIVE'
    && squad.modality === item.modality
    && squad.age_category === item.ageCategory
    && squad.gender_category === item.genderCategory,
  ) ?? null;
}

function buildTeamProfileScheduledMatchSummaryItem(
  item: TeamScheduleItem,
  team: TeamSummary,
): ScheduledMatchSummaryItem {
  return {
    ageCategory: item.ageCategory,
    attendance: item.attendance,
    dateLabel: item.dateLabel,
    day: item.day,
    frameCount: item.frameCount,
    genderCategory: item.genderCategory,
    modality: item.modality,
    month: item.month,
    opponentCrestUrl: item.opponentCrestUrl,
    opponentName: item.opponent,
    statusTitle: item.title,
    teamCrestUrl: team.crest_url,
    teamName: team.name,
    timeLabel: item.timeLabel,
    venue: item.venue,
  };
}

function getContextDropdownOptions(
  filter: ContextFilterKey,
  filters: ReturnType<typeof buildTeamProfileContextFilters>,
  selection: TeamProfileContextSelection,
): Array<OptionSelectItem<string>> {
  if (filter === 'modality') {
    return filters.modalityOptions.filter((option) => option.value !== selection.modality);
  }

  if (filter === 'ageCategory') {
    return filters.ageCategoryOptions.filter((option) => option.value !== selection.ageCategory);
  }

  return filters.genderOptions.filter((option) => option.value !== selection.genderCategory);
}

function buildTeamProfileFilterCapacity(squads: TeamSquad[]): TeamProfileFilterCapacity {
  const canShowModality = buildModalityOptions(squads).length > 1;
  const canShowAgeCategory = MODALITY_OPTIONS.some((modality) => {
    const modalitySquads = squads.filter((squad) => squad.modality === modality);
    return buildAgeCategoryOptions(modalitySquads).length > 1;
  });
  const canShowGender = MODALITY_OPTIONS.some((modality) => {
    const modalitySquads = squads.filter((squad) => squad.modality === modality);
    const ageCategories = uniqueValues(modalitySquads.map((squad) => squad.age_category));

    return ageCategories.some((ageCategory) => {
      const ageCategorySquads = modalitySquads.filter((squad) => squad.age_category === ageCategory);
      return buildGenderOptions(ageCategorySquads).length > 1;
    });
  });
  const maxVisibleFilters = [canShowModality, canShowAgeCategory, canShowGender].filter(Boolean).length as 0 | 1 | 2 | 3;

  return {
    canShowAgeCategory,
    canShowGender,
    canShowModality,
    maxVisibleFilters,
  };
}

function getContextFilterContainerClass(maxVisibleFilters: TeamProfileFilterCapacity['maxVisibleFilters']) {
  if (maxVisibleFilters === 3) {
    return 'w-full max-w-[460px]';
  }

  if (maxVisibleFilters === 2) {
    return 'w-full max-w-[300px]';
  }

  if (maxVisibleFilters === 1) {
    return 'w-full max-w-[170px]';
  }

  return 'w-0';
}

function buildContextDropdownFrame(screenWidth: number, triggerLayout: ContextFilterLayout) {
  const preferredWidth = Math.min(Math.max(triggerLayout.width, 156), screenWidth - 32);
  const preferredLeft = triggerLayout.x;
  const maxLeft = Math.max(16, screenWidth - preferredWidth - 16);

  return {
    left: Math.min(Math.max(16, preferredLeft), maxLeft),
    top: (triggerLayout.y ?? 0) + (triggerLayout.height ?? 42) + 2,
    width: preferredWidth,
  };
}

function resolveTeamProfileContextSelection(
  squads: TeamSquad[],
  preference?: Partial<TeamProfileContextSelection> | TeamViewPreference | null,
): TeamProfileContextSelection {
  if (!squads.length) {
    return {
      ageCategory: null,
      genderCategory: null,
      modality: null,
      squadId: null,
    };
  }

  const preferenceRecord = preference as (Partial<TeamProfileContextSelection> & Partial<TeamViewPreference>) | null | undefined;
  const preferredSquadId = preferenceRecord?.selected_squad_id ?? preferenceRecord?.squadId ?? null;
  const preferredModality = preferenceRecord?.selected_modality ?? preferenceRecord?.modality ?? null;
  const preferredGender = preferenceRecord?.selected_gender ?? preferenceRecord?.genderCategory ?? null;
  const preferredAge = preferenceRecord?.ageCategory ?? null;
  const squadFromId = squads.find((squad) => squad.id === preferredSquadId);

  if (squadFromId) {
    return buildContextSelectionFromSquad(squadFromId);
  }

  const modalityOptions = buildModalityOptions(squads);
  const modality = preferredModality && modalityOptions.some((option) => option.value === preferredModality)
    ? preferredModality
    : modalityOptions[0]?.value ?? null;
  const modalitySquads = modality ? squads.filter((squad) => squad.modality === modality) : squads;
  const ageCategoryOptions = buildAgeCategoryOptions(modalitySquads);
  const ageCategory = preferredAge && ageCategoryOptions.some((option) => option.value === preferredAge)
    ? preferredAge
    : ageCategoryOptions[0]?.value ?? null;
  const ageCategorySquads = ageCategory
    ? modalitySquads.filter((squad) => squad.age_category === ageCategory)
    : modalitySquads;
  const genderOptions = buildGenderOptions(ageCategorySquads);
  const genderCategory = preferredGender && genderOptions.some((option) => option.value === preferredGender)
    ? preferredGender
    : genderOptions[0]?.value ?? null;
  const matchingSquad = ageCategorySquads.find((squad) => !genderCategory || squad.gender_category === genderCategory)
    ?? ageCategorySquads[0]
    ?? modalitySquads[0]
    ?? squads[0];

  return matchingSquad ? buildContextSelectionFromSquad(matchingSquad) : {
    ageCategory,
    genderCategory,
    modality,
    squadId: null,
  };
}

function buildContextSelectionFromSquad(squad: TeamSquad): TeamProfileContextSelection {
  return {
    ageCategory: squad.age_category,
    genderCategory: squad.gender_category,
    modality: squad.modality,
    squadId: squad.id,
  };
}

function buildModalityOptions(squads: TeamSquad[]): Array<OptionSelectItem<SportModality>> {
  return MODALITY_OPTIONS
    .filter((modality) => squads.some((squad) => squad.modality === modality))
    .map((modality) => ({
      label: getModalityLabel(modality),
      shortLabel: getModalityLabel(modality),
      value: modality,
    }));
}

function buildAgeCategoryOptions(squads: TeamSquad[]): Array<OptionSelectItem<TeamSquadAgeCategory>> {
  const ageCategories = uniqueValues(squads.map((squad) => squad.age_category));

  return AGE_CATEGORY_OPTIONS
    .filter((option) => ageCategories.includes(option.value))
    .map((option) => ({
      label: option.label,
      shortLabel: option.shortLabel,
      value: option.value,
    }));
}

function buildGenderOptions(squads: TeamSquad[]): Array<OptionSelectItem<TeamSquadGenderCategory>> {
  const genderCategories = uniqueValues(squads.map((squad) => squad.gender_category));

  return GENDER_CATEGORY_OPTIONS
    .filter((option) => genderCategories.includes(option.value))
    .map((option) => ({
      label: option.label,
      shortLabel: option.shortLabel,
      value: option.value,
    }));
}

function uniqueValues<TValue extends string>(values: TValue[]): TValue[] {
  return Array.from(new Set(values));
}
