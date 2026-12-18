import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { ColorPickerModal, normalizeHexColor } from '../../../components/inputs/ColorPickerModal';
import { PublicationSettingsCard } from '../../../components/settings/PublicationSettingsCard';
import { ThemeToggle } from '../../../components/inputs/ThemeToggle';
import { ThemedTextureBackground } from '../../../components/layout/ThemedTextureBackground';
import { ImagePreviewCard } from '../../../components/media/ImagePreviewCard';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { PersonAvatarSummary } from '../../../components/person/PersonAvatarSummary';
import {
  AppThemeEditorModal,
  buildThemeEditorDraft as buildSharedThemeEditorDraft,
  buildThemeOverrides as buildSharedThemeOverrides,
  type AppThemeEditorDraft,
} from '../../../components/theme/AppThemeEditorModal';
import {
  resolveAppExperienceTheme,
  resolveExperienceTheme,
  type TeamExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import { createTemporaryImageUpload } from '../../media/services/temporaryUploadService';
import { formatContactPhone } from '../../auth/services/signUpService';
import {
  ATHLETE_SQUAD_GENDER_CATEGORY_OPTIONS,
  getAgeCategoryLabel,
  getGenderCategoryLabel,
  getModalityLabel,
  getSocialPlatformLabel,
  SPORT_MODALITIES,
  TEAM_SOCIAL_PLATFORM_OPTIONS,
  TEAM_SQUAD_AGE_CATEGORY_OPTIONS,
  TEAM_SQUAD_GENDER_CATEGORY_OPTIONS,
} from '../config/teamOptions';
import {
  disconnectTeamSocialConnection,
  fetchTeamSocialConnections,
  saveTeamSocialConnection,
  type SocialConnectionStatus,
  type TeamSocialConnection,
} from '../services/teamSocialConnectionsService';
import {
  archiveTeamContact,
  fetchTeamContacts,
  saveTeamContact,
  searchTeamContactCandidates,
  type SaveTeamContactPayload,
  type TeamContact,
  type TeamContactCandidate,
} from '../services/teamContactsService';
import {
  completeInstagramConnection,
  startInstagramConnection,
  validateInstagramConnection,
} from '../services/teamInstagramConnectionService';
import {
  createTeamVenue,
  deleteTeamVenue,
  fetchTeamSquads,
  fetchTeamVenues,
  saveTeamSettings,
  saveTeamThemeOverrides,
  setTeamPrimaryVenue,
  syncTeamSquadConfigurations,
  updateTeamVenue,
  type ModalityFrameCount,
  type ModalityFrameCounts,
  type SaveTeamVenuePayload,
  type SocialPlatform,
  type SportModality,
  type TeamSquad,
  type TeamSquadAgeCategory,
  type TeamSquadConfigurationPayload,
  type TeamSquadGenderCategory,
  type TeamSummary,
  type TeamVenue,
} from '../services/teamService';

type TeamSettingsScreenProps = {
  initialThemeOverrides?: TeamExperienceThemeOverrides | null;
  onBack?: () => void;
  onOpenHistoryConsolidations?: () => void;
  onTeamSaved?: (team: TeamSummary) => void;
  onThemeOverridesChange?: (overrides: TeamExperienceThemeOverrides | null) => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  team: TeamSummary;
};

type TeamColorKey = 'firstColor' | 'secondColor' | 'thirdColor';
type TeamPublicationChannelId = 'APP' | SocialPlatform;
type ThemeTokenKey =
  | 'accentOnPrimary'
  | 'accentPrimary'
  | 'borderDefault'
  | 'surfaceBase'
  | 'surfaceCard'
  | 'textMuted'
  | 'textPrimary';
type LayoutColorSource = 'FIRST_COLOR' | 'SECOND_COLOR' | 'THIRD_COLOR';

type SocialDraft = {
  handle: string;
  channelUrl: string;
  lastValidatedAt: string | null;
  publishEnabled: boolean;
  status: 'Conexâo pendente' | 'Publicação desativada';
};

type SocialAccountDraft = {
  channelUrl: string;
  handle: string;
  lastValidatedAt: string | null;
  publishEnabled: boolean;
  status: SocialConnectionStatus;
};

type TeamSettingsDraft = {
  commentsEnabled: boolean;
  crestUploadToken: string;
  displayName: string;
  firstColor: string;
  modalityFrameCounts: ModalityFrameCounts;
  modalities: SportModality[];
  name: string;
  primaryVenueLabel: string;
  publicFeedEnabled: boolean;
  reactionsEnabled: boolean;
  secondColor: string;
  socialAccounts: Record<SocialPlatform, SocialAccountDraft>;
  textAccentColorSource: LayoutColorSource;
  textSupportColorSource: LayoutColorSource;
  thirdColor: string;
  uiBackgroundColorSource: LayoutColorSource;
  defaultPublishTeamEvents: boolean;
};

type TeamVenueDraft = {
  addressDistrict: string;
  addressLine: string;
  addressNumber: string;
  id: string | null;
  name: string;
  postalCode: string;
  regionCity: string;
  regionState: string;
  regionZone: string;
};

type TeamContactDraft = {
  contactEmail: string;
  contactPhone: string;
  displayName: string;
  id: string | null;
  personId: string | null;
  selectedAgeCategory: TeamSquadAgeCategory | null;
  selectedGenderCategory: TeamSquadGenderCategory | null;
  selectedModality: SportModality | null;
  teamSquadIds: string[];
  userId: string | null;
};

type ModalitySquadConfig = {
  categories: Partial<Record<TeamSquadAgeCategory, TeamSquadGenderCategory[]>>;
};

type ThemeEditorDraft = AppThemeEditorDraft;

type ActiveColorTarget =
  | { field: TeamColorKey; scope: 'official' }
  | { field: ThemeTokenKey; scope: 'theme' }
  | null;

const SOCIAL_PLATFORMS: Array<{ label: string; platform: SocialPlatform; icon: React.ComponentProps<typeof Ionicons>['name'] }> = TEAM_SOCIAL_PLATFORM_OPTIONS;
const TEAM_PUBLICATION_CHANNELS: Array<{ icon: React.ComponentProps<typeof Ionicons>['name']; id: TeamPublicationChannelId; label: string }> = [
  { id: 'APP', label: 'Futstats', icon: 'football-outline' },
  ...TEAM_SOCIAL_PLATFORM_OPTIONS.map((option) => ({
    id: option.platform,
    label: option.label,
    icon: option.icon,
  })),
];
const MODALITY_OPTIONS: SportModality[] = SPORT_MODALITIES;
const SQUAD_AGE_OPTIONS = TEAM_SQUAD_AGE_CATEGORY_OPTIONS;
const SQUAD_GENDER_OPTIONS = TEAM_SQUAD_GENDER_CATEGORY_OPTIONS;
const MODALITY_CATEGORY_AGE_OPTIONS = TEAM_SQUAD_AGE_CATEGORY_OPTIONS.filter((option) => option.value !== 'OPEN');
const MODALITY_CATEGORY_GENDER_OPTIONS = ATHLETE_SQUAD_GENDER_CATEGORY_OPTIONS;
const THEME_TOKEN_SECTIONS: Array<{
  items: Array<{ description: string; key: ThemeTokenKey; label: string }>;
  title: string;
}> = [
  {
    title: 'Base do tema',
    items: [
      { key: 'surfaceBase', label: 'Background com textura', description: 'Cor principal do fundo onde a textura aparece.' },
      { key: 'surfaceCard', label: 'Background dos containers', description: 'Cor base dos cards, caixas e áreas de configuração.' },
      { key: 'borderDefault', label: 'Borda padrão', description: 'Cor das bordas e separações visuais do tema.' },
    ],
  },
  {
    title: 'Textos e destaque',
    items: [
      { key: 'textPrimary', label: 'Texto principal', description: 'Texto de leitura principal dentro dos cards e áreas neutras.' },
      { key: 'textMuted', label: 'Texto complementar', description: 'Texto secundário, descrições e estados mais discretos.' },
      { key: 'accentPrimary', label: 'Cor principal', description: 'Cor de destaque usada em títulos, botões e elementos de ação.' },
      { key: 'accentOnPrimary', label: 'Texto sobre destaque', description: 'Cor do texto aplicado sobre a cor principal.' },
    ],
  },
];

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function TeamSettingsScreen({
  initialThemeOverrides = null,
  onBack,
  onOpenHistoryConsolidations,
  onTeamSaved,
  onThemeOverridesChange,
  preferredThemeKey = null,
  team,
}: TeamSettingsScreenProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 520;
  const shellWidth = Math.min(width - 32, 760);
  const [draft, setDraft] = useState<TeamSettingsDraft>(() => buildInitialDraft(team));
  // Team whose social connections are already loaded into draft.socialAccounts.
  const socialAccountsTeamIdRef = useRef<string | null>(null);
  const [selectedPublicationChannel, setSelectedPublicationChannel] = useState<TeamPublicationChannelId>('APP');
  const [crestPreviewUrl, setCrestPreviewUrl] = useState<string | null>(team.crest_url);
  const [isCrestUploading, setIsCrestUploading] = useState(false);
  const [isThemeEditorOpen, setIsThemeEditorOpen] = useState(false);
  const [activeColorTarget, setActiveColorTarget] = useState<ActiveColorTarget>(null);
  const [colorDraftValue, setColorDraftValue] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [categoryConfigModalModality, setCategoryConfigModalModality] = useState<SportModality | null>(null);
  const [activeSettingsModality, setActiveSettingsModality] = useState<SportModality>('FUTSAL');
  const [isSocialConnectionsLoading, setIsSocialConnectionsLoading] = useState(true);
  const [isTeamContactsLoading, setIsTeamContactsLoading] = useState(true);
  const [isTeamContactModalOpen, setIsTeamContactModalOpen] = useState(false);
  const [isTeamContactSaving, setIsTeamContactSaving] = useState(false);
  const [teamContactFeedbackMessage, setTeamContactFeedbackMessage] = useState<string | null>(null);
  const [teamContacts, setTeamContacts] = useState<TeamContact[]>([]);
  const [teamContactCandidates, setTeamContactCandidates] = useState<TeamContactCandidate[]>([]);
  const [teamContactDraft, setTeamContactDraft] = useState<TeamContactDraft>(() => buildEmptyTeamContactDraft());
  const [isVenueModalOpen, setIsVenueModalOpen] = useState(false);
  const [isVenuesLoading, setIsVenuesLoading] = useState(true);
  const [isVenueSaving, setIsVenueSaving] = useState(false);
  const [socialActionPlatform, setSocialActionPlatform] = useState<SocialPlatform | null>(null);
  const [modalitySquadConfigs, setModalitySquadConfigs] = useState<Partial<Record<SportModality, ModalitySquadConfig>>>({});
  const [teamSquads, setTeamSquads] = useState<TeamSquad[]>([]);
  const [teamVenues, setTeamVenues] = useState<TeamVenue[]>([]);
  const [venueDraft, setVenueDraft] = useState<TeamVenueDraft>(() => buildEmptyVenueDraft());
  const teamModalitiesKey = useMemo(() => normalizeTeamModalities(team.modalities).join('|'), [team.modalities]);
  const teamModalityFrameCountsKey = useMemo(
    () =>
      MODALITY_OPTIONS.map((modality) => `${modality}:${team.modality_frame_counts[modality] ?? 1}`).join('|'),
    [team.modality_frame_counts],
  );
  const appExperienceAppearance = useMemo(() => resolveAppExperienceTheme(preferredThemeKey), [preferredThemeKey]);
  const appExperienceTheme = appExperienceAppearance.theme;
  const baseExperienceAppearance = useMemo(
    () =>
      resolveExperienceTheme({
        context: 'team',
        preferredThemeKey,
        teamOverrides: initialThemeOverrides,
      }),
    [initialThemeOverrides, preferredThemeKey],
  );
  const baseExperienceTheme = baseExperienceAppearance.theme;
  const [appliedThemeDraft, setAppliedThemeDraft] = useState<ThemeEditorDraft>(() => buildThemeEditorDraft(baseExperienceTheme));
  const [themeEditorDraft, setThemeEditorDraft] = useState<ThemeEditorDraft>(() => buildThemeEditorDraft(baseExperienceTheme));
  const experienceAppearance = useMemo(
    () =>
      resolveExperienceTheme({
        context: 'team',
        preferredThemeKey,
        teamOverrides: buildThemeOverrides(appliedThemeDraft, appExperienceTheme),
      }),
    [appliedThemeDraft, appExperienceTheme, preferredThemeKey],
  );
  const experienceTheme = experienceAppearance.theme;

  const colorOptions = useMemo(
    () => ({
      FIRST_COLOR: draft.firstColor || '#F2AD24',
      SECOND_COLOR: draft.secondColor || '#242424',
      THIRD_COLOR: draft.thirdColor || '#8E8E8E',
    }),
    [draft.firstColor, draft.secondColor, draft.thirdColor],
  );

  const layoutPreview = useMemo(
    () => ({
      accent: colorOptions[draft.textAccentColorSource],
      background: colorOptions[draft.uiBackgroundColorSource],
      support: colorOptions[draft.textSupportColorSource],
    }),
    [colorOptions, draft.textAccentColorSource, draft.textSupportColorSource, draft.uiBackgroundColorSource],
  );

  const configuredModalities = useMemo(
    () => MODALITY_OPTIONS.filter((modality) => isModalityConfigured(modalitySquadConfigs[modality])),
    [modalitySquadConfigs],
  );

  function updateDraft<K extends keyof TeamSettingsDraft>(key: K, value: TeamSettingsDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateSocial(platform: SocialPlatform, patch: Partial<SocialAccountDraft>) {
    setDraft((current) => ({
      ...current,
      socialAccounts: {
        ...current.socialAccounts,
        [platform]: {
          ...current.socialAccounts[platform],
          ...patch,
        },
      },
    }));
  }

  // buildInitialDraft has no social connections (they load separately), so rebuilding
  // the draft for the same team keeps the social accounts already loaded.
  function resetDraftFromTeam(nextTeam: typeof team) {
    setDraft((current) => {
      const nextDraft = buildInitialDraft(nextTeam);

      return socialAccountsTeamIdRef.current === nextTeam.id
        ? { ...nextDraft, socialAccounts: current.socialAccounts }
        : nextDraft;
    });
  }

  useEffect(() => {
    resetDraftFromTeam(team);
    setCrestPreviewUrl(team.crest_url);
  }, [team.id, team.crest_url, teamModalitiesKey, teamModalityFrameCountsKey]);

  useEffect(() => {
    let isMounted = true;

    async function loadTeamSquads() {
      try {
        const squads = await fetchTeamSquads(team.id);

        if (isMounted) {
          setTeamSquads(squads);
        }
      } catch (error) {
        if (isMounted) {
          const message = error instanceof Error ? error.message : 'Nao foi possivel carregar as categorias do time.';
          setFeedbackMessage(message);
        }
      }
    }

    void loadTeamSquads();

    return () => {
      isMounted = false;
    };
  }, [team.id, teamModalitiesKey]);

  useEffect(() => {
    setModalitySquadConfigs(buildModalitySquadConfigs(draft.modalities, teamSquads));
  }, [draft.modalities, teamSquads]);

  useEffect(() => {
    let isMounted = true;

    async function loadTeamContacts() {
      setIsTeamContactsLoading(true);

      try {
        const contacts = await fetchTeamContacts(team.id);

        if (isMounted) {
          setTeamContacts(contacts);
        }
      } catch (error) {
        if (isMounted) {
          const message = error instanceof Error ? error.message : 'Nao foi possivel carregar os contatos do time.';
          setFeedbackMessage(message);
        }
      } finally {
        if (isMounted) {
          setIsTeamContactsLoading(false);
        }
      }
    }

    void loadTeamContacts();

    return () => {
      isMounted = false;
    };
  }, [team.id]);

  useEffect(() => {
    let isMounted = true;
    const query = teamContactDraft.displayName.trim();

    if (!isTeamContactModalOpen || teamContactDraft.personId || query.length < 2) {
      setTeamContactCandidates([]);
      return;
    }

    const timeout = setTimeout(() => {
      void searchTeamContactCandidates(team.id, query)
        .then((candidates) => {
          if (isMounted) {
            setTeamContactCandidates(candidates);
          }
        })
        .catch(() => {
          if (isMounted) {
            setTeamContactCandidates([]);
          }
        });
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timeout);
    };
  }, [isTeamContactModalOpen, team.id, teamContactDraft.displayName, teamContactDraft.personId]);

  useEffect(() => {
    if (!MODALITY_OPTIONS.includes(activeSettingsModality)) {
      setActiveSettingsModality('FUTSAL');
    }
  }, [activeSettingsModality]);

  useEffect(() => {
    let isMounted = true;

    async function loadTeamVenues() {
      setIsVenuesLoading(true);

      try {
        const venues = await fetchTeamVenues(team.id, team.primary_venue_id);

        if (isMounted) {
          setTeamVenues(venues);
        }
      } catch (error) {
        if (isMounted) {
          const message = error instanceof Error ? error.message : 'Nao foi possivel carregar as quadras do time.';
          setFeedbackMessage(message);
        }
      } finally {
        if (isMounted) {
          setIsVenuesLoading(false);
        }
      }
    }

    void loadTeamVenues();

    return () => {
      isMounted = false;
    };
  }, [team.id, team.primary_venue_id]);

  useEffect(() => {
    let isMounted = true;

    async function loadSocialConnections() {
      setIsSocialConnectionsLoading(true);

      try {
        const connections = await fetchTeamSocialConnections(team.id);

        if (!isMounted || !connections.length) {
          return;
        }

        socialAccountsTeamIdRef.current = team.id;
        setDraft((current) => ({
          ...current,
          socialAccounts: mergeSocialConnections(current.socialAccounts, connections),
        }));
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Não foi possível carregar as conexões sociais do time.';
        setFeedbackMessage(message);
      } finally {
        if (isMounted) {
          setIsSocialConnectionsLoading(false);
        }
      }
    }

    void loadSocialConnections();

    return () => {
      isMounted = false;
    };
  }, [team.id]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }

    const url = new URL(window.location.href);
    const provider = url.searchParams.get('social_provider');
    const authorizationCode = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');
    const errorDescription = url.searchParams.get('error_description');

    if (provider !== 'instagram') {
      return;
    }

    if (error) {
      setFeedbackMessage(errorDescription ?? 'A autorização do Instagram foi cancelada ou falhou.');
      clearInstagramCallbackParams(url);
      return;
    }

    if (!authorizationCode || socialActionPlatform === 'INSTAGRAM') {
      return;
    }

    let isMounted = true;

    async function finishInstagramConnection() {
      setSocialActionPlatform('INSTAGRAM');

      try {
        const result = await completeInstagramConnection(team.id, authorizationCode!, state);
        updateSocial('INSTAGRAM', mapConnectionToDraftFromApi(result.connection));
        setFeedbackMessage('Instagram conectado com sucesso.');
      } catch (completionError) {
        const message =
          completionError instanceof Error
            ? completionError.message
            : 'Não foi possível concluir a conexão do Instagram.';
        setFeedbackMessage(message);
      } finally {
        if (isMounted) {
          setSocialActionPlatform(null);
          clearInstagramCallbackParams(url);
        }
      }
    }

    void finishInstagramConnection();

    return () => {
      isMounted = false;
    };
  }, [socialActionPlatform, team.id]);

  async function persistSocialDraft(
    platform: SocialPlatform,
    options?: {
      connectionStatus?: SocialConnectionStatus;
      lastValidatedAt?: string | null;
      publishEventsEnabled?: boolean;
    },
  ) {
    const socialDraft = draft.socialAccounts[platform];

    const connection = await saveTeamSocialConnection(team.id, platform, {
      channelUrl: socialDraft.channelUrl,
      connectionStatus: options?.connectionStatus,
      handle: socialDraft.handle,
      lastValidatedAt: options?.lastValidatedAt,
      publishEventsEnabled: options?.publishEventsEnabled,
    });

    updateSocial(platform, mapConnectionToDraft(connection));
    return connection;
  }

  async function handleStartSocialConnection(platform: SocialPlatform) {
    const socialDraft = draft.socialAccounts[platform];

    if (!socialDraft.handle.trim() && !socialDraft.channelUrl.trim()) {
      setFeedbackMessage(`Preencha ao menos o handle ou a URL de ${getSocialPlatformLabel(platform)} antes de conectar.`);
      return;
    }

    setSocialActionPlatform(platform);

    try {
      await persistSocialDraft(platform);

      if (platform !== 'INSTAGRAM') {
        setFeedbackMessage(`A conexão oficial de ${getSocialPlatformLabel(platform)} ainda não foi implementada. Só o Instagram entrou neste primeiro passo.`);
        return;
      }

      const startResult = await startInstagramConnection(team.id);

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.location.assign(startResult.authorizationUrl);
        return;
      }

      await Linking.openURL(startResult.authorizationUrl);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Não foi possível iniciar a conexão de ${getSocialPlatformLabel(platform)}.`;
      setFeedbackMessage(message);
    } finally {
      setSocialActionPlatform(null);
    }
  }

  async function handleValidateSocialConnection(platform: SocialPlatform) {
    const socialDraft = draft.socialAccounts[platform];
    const hasPublicReference = socialDraft.handle.trim().length > 0 || socialDraft.channelUrl.trim().length > 0;

    if (!hasPublicReference) {
      updateSocial(platform, { status: 'ERROR' });
      setFeedbackMessage(`Informe um handle ou URL pública para validar ${getSocialPlatformLabel(platform)}.`);
      return;
    }

    setSocialActionPlatform(platform);

    try {
      if (platform !== 'INSTAGRAM') {
        setFeedbackMessage(`A validação oficial ainda não foi implementada para ${getSocialPlatformLabel(platform)}.`);
        return;
      }

      if (socialDraft.status !== 'CONNECTED') {
        await persistSocialDraft(platform, {
          connectionStatus: 'PENDING',
          publishEventsEnabled: false,
        });
        setFeedbackMessage(`${getSocialPlatformLabel(platform)} ainda não pode ser validado porque a autorização oficial não foi concluída.`);
        return;
      }

      const result = await validateInstagramConnection(team.id);
      updateSocial(platform, mapConnectionToDraftFromApi(result.connection));
      setFeedbackMessage(`${getSocialPlatformLabel(platform)} revalidado com sucesso.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Não foi possível validar ${getSocialPlatformLabel(platform)}.`;
      setFeedbackMessage(message);
    } finally {
      setSocialActionPlatform(null);
    }
  }

  async function handleDisconnectSocialConnection(platform: SocialPlatform) {
    setSocialActionPlatform(platform);

    try {
      const connection = await disconnectTeamSocialConnection(team.id, platform);
      updateSocial(platform, mapConnectionToDraft(connection));
      setFeedbackMessage(`Conexão de ${getSocialPlatformLabel(platform)} desconectada com sucesso.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Não foi possível desconectar ${getSocialPlatformLabel(platform)}.`;
      setFeedbackMessage(message);
    } finally {
      setSocialActionPlatform(null);
    }
  }

  async function handleToggleSocialPublish(platform: SocialPlatform, value: boolean) {
    const socialDraft = draft.socialAccounts[platform];

    if (value && socialDraft.status !== 'CONNECTED') {
      setFeedbackMessage(`Conecte e valide ${getSocialPlatformLabel(platform)} antes de liberar publicações automáticas.`);
      return;
    }

    setSocialActionPlatform(platform);

    try {
      const connection = await saveTeamSocialConnection(team.id, platform, {
        channelUrl: socialDraft.channelUrl,
        handle: socialDraft.handle,
        publishEventsEnabled: value,
      });
      updateSocial(platform, mapConnectionToDraft(connection));
      setFeedbackMessage(
        value
          ? `Publicação automática ativada para ${getSocialPlatformLabel(platform)}.`
          : `Publicação automática desativada para ${getSocialPlatformLabel(platform)}.`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : `Não foi possível atualizar a publicação automática de ${getSocialPlatformLabel(platform)}.`;
      setFeedbackMessage(message);
    } finally {
      setSocialActionPlatform(null);
    }
  }

  function handleSelectModalityFrameCount(modality: SportModality, frameCount: ModalityFrameCount) {
    setDraft((current) => {
      return {
        ...current,
        modalityFrameCounts: {
          ...current.modalityFrameCounts,
          [modality]: frameCount,
        },
      };
    });
  }

  function handleToggleModalCategory(modality: SportModality, ageCategory: TeamSquadAgeCategory, value: boolean) {
    setModalitySquadConfigs((current) => {
      const currentConfig = current[modality] ?? buildDefaultModalitySquadConfig();
      const nextCategories = { ...currentConfig.categories };

      if (value) {
        nextCategories[ageCategory] = nextCategories[ageCategory]?.length ? nextCategories[ageCategory] : ['MALE'];
      } else {
        delete nextCategories[ageCategory];
      }

      return {
        ...current,
        [modality]: {
          ...currentConfig,
          categories: nextCategories,
        },
      };
    });
  }

  function handleToggleModalCategoryGender(
    modality: SportModality,
    ageCategory: TeamSquadAgeCategory,
    genderCategory: TeamSquadGenderCategory,
    value: boolean,
  ) {
    setModalitySquadConfigs((current) => {
      const currentConfig = current[modality] ?? buildDefaultModalitySquadConfig();
      const currentGenders = currentConfig.categories[ageCategory] ?? [];
      const nextGenders = value
        ? uniqueValues([...currentGenders, genderCategory])
        : currentGenders.filter((item) => item !== genderCategory);
      const nextCategories = { ...currentConfig.categories };

      if (nextGenders.length) {
        nextCategories[ageCategory] = nextGenders;
      } else {
        delete nextCategories[ageCategory];
      }

      return {
        ...current,
        [modality]: {
          ...currentConfig,
          categories: nextCategories,
        },
      };
    });
  }

  function handleOpenCategoryConfigModal(modality: SportModality) {
    setModalitySquadConfigs((current) => {
      if (isModalityConfigured(current[modality])) {
        return current;
      }

      return {
        ...current,
        [modality]: buildDefaultModalitySquadConfig(),
      };
    });
    setCategoryConfigModalModality(modality);
  }

  function handleOpenNewVenueModal() {
    setVenueDraft(buildEmptyVenueDraft());
    setIsVenueModalOpen(true);
  }

  function handleOpenEditVenueModal(venue: TeamVenue) {
    setVenueDraft(mapVenueToDraft(venue));
    setIsVenueModalOpen(true);
  }

  function updateVenueDraft<K extends keyof TeamVenueDraft>(key: K, value: TeamVenueDraft[K]) {
    setVenueDraft((current) => ({ ...current, [key]: value }));
  }

  function handleOpenNewTeamContactModal() {
    setTeamContactDraft(buildEmptyTeamContactDraft());
    setTeamContactCandidates([]);
    setTeamContactFeedbackMessage(null);
    setIsTeamContactModalOpen(true);
  }

  function handleOpenEditTeamContactModal(contact: TeamContact) {
    setTeamContactDraft(buildTeamContactDraftFromContact(contact, teamSquads));
    setTeamContactCandidates([]);
    setTeamContactFeedbackMessage(null);
    setIsTeamContactModalOpen(true);
  }

  function updateTeamContactDraft<K extends keyof TeamContactDraft>(key: K, value: TeamContactDraft[K]) {
    setTeamContactFeedbackMessage(null);
    setTeamContactDraft((current) => ({ ...current, [key]: value }));
  }

  function handleSelectTeamContactCandidate(candidate: TeamContactCandidate) {
    setTeamContactFeedbackMessage(null);
    setTeamContactDraft((current) => ({
      ...current,
      contactEmail: candidate.email ?? current.contactEmail,
      contactPhone: candidate.contactPhone ? formatContactPhone(candidate.contactPhone) : current.contactPhone,
      displayName: candidate.displayName ?? candidate.nickname ?? candidate.fullName ?? current.displayName,
      personId: candidate.personId,
      userId: candidate.userId,
    }));
    setTeamContactCandidates([]);
  }

  function handleToggleTeamContactSquad(squadId: string) {
    setTeamContactFeedbackMessage(null);
    setTeamContactDraft((current) => {
      const nextSquadIds = current.teamSquadIds.includes(squadId)
        ? current.teamSquadIds.filter((item) => item !== squadId)
        : [...current.teamSquadIds, squadId];

      return {
        ...current,
        selectedAgeCategory: null,
        selectedGenderCategory: null,
        selectedModality: null,
        teamSquadIds: uniqueValues(nextSquadIds),
      };
    });
  }

  async function handleSaveTeamContact() {
    const payload: SaveTeamContactPayload = {
      contactEmail: teamContactDraft.contactEmail,
      contactPhone: teamContactDraft.contactPhone,
      displayName: teamContactDraft.displayName,
      personId: teamContactDraft.personId,
      teamSquadIds: teamContactDraft.teamSquadIds,
      userId: teamContactDraft.userId,
    };

    if (!payload.displayName.trim()) {
      setTeamContactFeedbackMessage('Informe o nome do contato.');
      return;
    }

    if (!payload.contactPhone.trim()) {
      setTeamContactFeedbackMessage('Informe o telefone do contato.');
      return;
    }

    if (!payload.teamSquadIds.length) {
      setTeamContactFeedbackMessage('Escolha pelo menos um contexto para o contato.');
      return;
    }

    setIsTeamContactSaving(true);
    setTeamContactFeedbackMessage(null);
    setFeedbackMessage(null);

    try {
      await saveTeamContact(team.id, teamContactDraft.id, payload);
      setTeamContacts(await fetchTeamContacts(team.id));
      setIsTeamContactModalOpen(false);
      setTeamContactDraft(buildEmptyTeamContactDraft());
      setFeedbackMessage('Contato do time salvo com sucesso.');
    } catch (error) {
      console.warn('Could not save team contact.', error);
      const message = error instanceof Error ? error.message : 'Nao foi possivel salvar o contato do time.';
      setTeamContactFeedbackMessage(message);
    } finally {
      setIsTeamContactSaving(false);
    }
  }

  function handleArchiveTeamContact(contact: TeamContact) {
    Alert.alert('Remover contato', `Remover ${contact.displayName} dos contatos do time?`, [
      { style: 'cancel', text: 'Cancelar' },
      {
        style: 'destructive',
        text: 'Remover',
        onPress: () => void confirmArchiveTeamContact(contact.id),
      },
    ]);
  }

  async function confirmArchiveTeamContact(contactId: string) {
    setIsTeamContactSaving(true);
    setFeedbackMessage(null);

    try {
      await archiveTeamContact(team.id, contactId);
      setTeamContacts(await fetchTeamContacts(team.id));
      setFeedbackMessage('Contato removido.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Nao foi possivel remover o contato.';
      setFeedbackMessage(message);
    } finally {
      setIsTeamContactSaving(false);
    }
  }

  async function handleSaveVenue() {
    setIsVenueSaving(true);
    setFeedbackMessage(null);

    try {
      const payload = buildVenuePayload(venueDraft);
      const savedVenue = venueDraft.id
        ? await updateTeamVenue(venueDraft.id, payload, team.primary_venue_id)
        : await createTeamVenue(team.id, payload, team.primary_venue_id);

      let savedTeam = team;

      if (!team.primary_venue_id) {
        savedTeam = await setTeamPrimaryVenue(team.id, savedVenue.id);
        onTeamSaved?.(savedTeam);
      }

      const venues = await fetchTeamVenues(team.id, savedTeam.primary_venue_id);
      setTeamVenues(venues);
      setIsVenueModalOpen(false);
      setVenueDraft(buildEmptyVenueDraft());
      setFeedbackMessage('Quadra salva com sucesso.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Nao foi possivel salvar a quadra agora.';
      setFeedbackMessage(message);
    } finally {
      setIsVenueSaving(false);
    }
  }

  async function handleSetPrimaryVenue(venueId: string) {
    setIsVenueSaving(true);
    setFeedbackMessage(null);

    try {
      const savedTeam = await setTeamPrimaryVenue(team.id, venueId);
      const venues = await fetchTeamVenues(team.id, savedTeam.primary_venue_id);
      setTeamVenues(venues);
      onTeamSaved?.(savedTeam);
      setFeedbackMessage('Quadra principal atualizada.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Nao foi possivel definir a quadra principal agora.';
      setFeedbackMessage(message);
    } finally {
      setIsVenueSaving(false);
    }
  }

  function handleDeleteVenue(venue: TeamVenue) {
    Alert.alert('Remover quadra', `Remover ${venue.name}?`, [
      { style: 'cancel', text: 'Cancelar' },
      {
        style: 'destructive',
        text: 'Remover',
        onPress: () => void confirmDeleteVenue(venue.id),
      },
    ]);
  }

  async function confirmDeleteVenue(venueId: string) {
    setIsVenueSaving(true);
    setFeedbackMessage(null);

    try {
      const savedTeam = await deleteTeamVenue(team.id, venueId);
      const venues = await fetchTeamVenues(team.id, savedTeam.primary_venue_id);
      setTeamVenues(venues);
      onTeamSaved?.(savedTeam);
      setFeedbackMessage('Quadra removida.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Nao foi possivel remover a quadra agora.';
      setFeedbackMessage(message);
    } finally {
      setIsVenueSaving(false);
    }
  }

  async function handlePickCrestFromLibrary() {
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
      quality: 0.9,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    await handleTemporaryCrestUpload(result.assets[0], 'gallery');
  }

  async function handlePickCrestFromCamera() {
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
      cameraType: ImagePicker.CameraType.back,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
    });

    if (result.canceled || !result.assets.length) {
      return;
    }

    await handleTemporaryCrestUpload(result.assets[0], 'camera');
  }

  async function handleTemporaryCrestUpload(asset: ImagePicker.ImagePickerAsset, source: 'camera' | 'gallery') {
    if (!asset.base64 || !asset.mimeType) {
      setFeedbackMessage('Não foi possível preparar a imagem do escudo.');
      return;
    }

    setIsCrestUploading(true);

    try {
      const dataUrl = `data:${asset.mimeType};base64,${asset.base64}`;
      const byteSize = typeof asset.fileSize === 'number' ? asset.fileSize : Math.ceil((asset.base64.length * 3) / 4);

      const uploadResult = await createTemporaryImageUpload({
        byteSize,
        dataUrl,
        domain: 'TEAMS',
        metadata: {
          assetHeight: asset.height,
          assetName: asset.fileName ?? null,
          assetWidth: asset.width,
          source,
        },
        mimeType: asset.mimeType,
        purpose: 'TEAM_CREST',
      });

      setCrestPreviewUrl(uploadResult.publicUrl);
      updateDraft('crestUploadToken', uploadResult.uploadToken);
      setFeedbackMessage('Escudo pronto para salvar.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possivel enviar o escudo agora.';
      setFeedbackMessage(message);
    } finally {
      setIsCrestUploading(false);
    }
  }

  function handleOpenOfficialColorPicker(colorKey: TeamColorKey) {
    setActiveColorTarget({ field: colorKey, scope: 'official' });
    setColorDraftValue(draft[colorKey] || '');
  }

  function handleOpenThemeTokenPicker(tokenKey: ThemeTokenKey) {
    setActiveColorTarget({ field: tokenKey, scope: 'theme' });
    setColorDraftValue(themeEditorDraft[tokenKey] || '');
  }

  function handleOpenThemeEditor() {
    setThemeEditorDraft(buildThemeEditorDraft(experienceTheme));
    setIsThemeEditorOpen(true);
  }

  function handleApplyColor(nextColor = colorDraftValue) {
    if (!activeColorTarget) {
      return;
    }

    const normalized = normalizeHexColor(nextColor);
    if (!normalized && nextColor.trim()) {
      setFeedbackMessage('Informe uma cor hexadecimal válida, como #F2AD24.');
      return;
    }

    if (activeColorTarget.scope === 'official') {
      updateDraft(activeColorTarget.field, normalized ?? '');
    } else {
      setThemeEditorDraft((current) => ({
        ...current,
        [activeColorTarget.field]: normalized ?? '',
      }));
    }
    setFeedbackMessage(null);
    setActiveColorTarget(null);
  }

  function handleResetThemeEditor() {
    setThemeEditorDraft(buildThemeEditorDraft(appExperienceTheme));
    setFeedbackMessage('Preview do tema restaurado para o padrão do app. Use aplicar para refletir na tela.');
  }

  async function persistThemeDraft(nextDraft: ThemeEditorDraft) {
    const nextOverrides = buildThemeOverrides(nextDraft, appExperienceTheme);
    const persistedTheme = await saveTeamThemeOverrides(team.id, nextOverrides);
    const resolvedPersistedTheme = resolveExperienceTheme({
      context: 'team',
      preferredThemeKey,
      teamOverrides: persistedTheme,
    }).theme;

    setAppliedThemeDraft(buildThemeEditorDraft(resolvedPersistedTheme));
    onThemeOverridesChange?.(persistedTheme);
    return persistedTheme;
  }

  async function handleApplyThemeEditor(nextDraft?: ThemeEditorDraft | unknown) {
    const draftToApply = isThemeEditorDraft(nextDraft) ? nextDraft : themeEditorDraft;
    const nextOverrides = buildThemeOverrides(draftToApply, appExperienceTheme);
    setAppliedThemeDraft({ ...draftToApply });
    onThemeOverridesChange?.(nextOverrides);
    setIsSavingSettings(true);

    try {
      await persistThemeDraft(draftToApply);
      setIsThemeEditorOpen(false);
      setFeedbackMessage('Tema do time salvo com sucesso.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível salvar o tema do time agora.';
      setFeedbackMessage(message);
    } finally {
      setIsSavingSettings(false);
    }
  }

  async function handleSaveSettings() {
    setIsSavingSettings(true);
    setFeedbackMessage(null);

    try {
      const nextThemeOverrides = buildThemeOverrides(appliedThemeDraft, appExperienceTheme);
      const nextModalities = configuredModalities;
      const modalityWithoutFrameCount = nextModalities.find((modality) => !draft.modalityFrameCounts[modality]);

      if (modalityWithoutFrameCount) {
        setFeedbackMessage(`Escolha a quantidade de quadros para ${getModalityLabel(modalityWithoutFrameCount)} antes de salvar.`);
        return;
      }

      const savedTeam = await saveTeamSettings(team.id, {
        commentsEnabled: draft.commentsEnabled,
        crestUploadToken: draft.crestUploadToken,
        defaultPublishTeamEvents: draft.defaultPublishTeamEvents,
        firstColor: draft.firstColor,
        modalityFrameCounts: draft.modalityFrameCounts,
        modalities: nextModalities,
        name: draft.name,
        publicFeedEnabled: draft.publicFeedEnabled,
        reactionsEnabled: draft.reactionsEnabled,
        secondColor: draft.secondColor,
        themeOverrides: nextThemeOverrides,
        thirdColor: draft.thirdColor,
      });
      const syncedSquads = await syncTeamSquadConfigurations(
        savedTeam.id,
        buildTeamSquadConfigurationPayloads(nextModalities, modalitySquadConfigs),
      );

      setTeamSquads(syncedSquads);
      resetDraftFromTeam(savedTeam);
      setCrestPreviewUrl(savedTeam.crest_url);
      onTeamSaved?.(savedTeam);
      onThemeOverridesChange?.(savedTeam.theme ?? null);
      setFeedbackMessage('Configuracoes do time salvas com sucesso.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Nao foi possivel salvar as configuracoes do time agora.';
      setFeedbackMessage(message);
    } finally {
      setIsSavingSettings(false);
    }

    return;

    Alert.alert(
      'Salvar configurações',
      'A tela ja esta pronta visualmente, mas a persistência dessa configuração ainda nâo foi conectada no backend.',
    );
  }

  async function handlePersistThemeSettings() {
    setIsSavingSettings(true);

    try {
      await persistThemeDraft(appliedThemeDraft);
      setFeedbackMessage('Tema do time salvo com sucesso.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível salvar o tema do time agora.';
      setFeedbackMessage(message);
    } finally {
      setIsSavingSettings(false);
    }
  }

  return (
    <View className="flex-1" style={{ backgroundColor: experienceTheme.surfaceBase }}>
      <View className="flex-1 bg-transparent" {...hookProps('team-settings-container-main')}>
        <ScrollView
          className="flex-1"
          contentContainerClassName={isCompact ? 'px-4 pb-10 pt-3' : 'px-4 pb-10 pt-4'}
          showsVerticalScrollIndicator={false}
          {...hookProps('team-settings-container-scroll')}
        >
          <View className="w-full self-center gap-4" style={{ maxWidth: shellWidth }} {...hookProps('team-settings-container-shell')}>
          <View className="min-h-[42px] flex-row items-center justify-between" {...hookProps('team-settings-container-header')}>
            <BackCircleButton onPress={onBack} theme={experienceTheme} {...hookProps('team-settings-button-back')} />
            <Text className="font-slab text-4xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-text-title')}>
              Configurações do time
            </Text>
            <View className="h-[42px] w-[42px]" />
          </View>

          <View className="gap-4 rounded-xl p-4" style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-card-identity')}>
            <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-title-identity')}>Identidade do time</Text>

            <ImagePreviewCard
              hookId="team-settings-crest-preview"
              imageUri={crestPreviewUrl}
              isUploading={isCrestUploading}
              onPickFromCamera={() => void handlePickCrestFromCamera()}
              onPickFromLibrary={() => void handlePickCrestFromLibrary()}
              pickerTitle="Alterar escudo"
              theme={experienceTheme}
              title="Toque para trocar ou reposicionar o escudo"
            />

            <SettingsField
              hookId="team-settings-field-name"
              label="Nome oficial do time"
              placeholder="Ex.: Old'Dog Futebol Clube"
              value={draft.name}
              onChangeText={(value) => updateDraft('name', value)}
              theme={experienceTheme}
            />

            <SettingsField
              hookId="team-settings-field-display-name"
              label="Nome de exibição"
              placeholder="Ex.: Old'Dog F C"
              value={draft.displayName}
              onChangeText={(value) => updateDraft('displayName', value)}
              theme={experienceTheme}
            />
          </View>

          <View className="gap-4 rounded-xl p-4" style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-card-official-colors')}>
            <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-title-official-colors')}>Cores do time</Text>
            <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-text-official-colors-description')}>
              Defina as cores oficiais do time. A ordem aqui representa a identidade do clube.
            </Text>

            <View className="flex-row gap-3" {...hookProps('team-settings-container-official-swatches')}>
              <ColorPreview hookId="team-settings-swatch-first-color" theme={experienceTheme} value={draft.firstColor} onPress={() => handleOpenOfficialColorPicker('firstColor')} />
              <ColorPreview hookId="team-settings-swatch-second-color" theme={experienceTheme} value={draft.secondColor} onPress={() => handleOpenOfficialColorPicker('secondColor')} />
              <ColorPreview hookId="team-settings-swatch-third-color" theme={experienceTheme} value={draft.thirdColor} onPress={() => handleOpenOfficialColorPicker('thirdColor')} />
            </View>

            <SettingsField
              hookId="team-settings-field-first-color"
              label="Primeira cor"
              placeholder="#F2AD24"
              value={draft.firstColor}
              onChangeText={(value) => updateDraft('firstColor', value)}
              theme={experienceTheme}
            />
            <SettingsField
              hookId="team-settings-field-second-color"
              label="Segunda cor"
              placeholder="#181818"
              value={draft.secondColor}
              onChangeText={(value) => updateDraft('secondColor', value)}
              theme={experienceTheme}
            />
            <SettingsField
              hookId="team-settings-field-third-color"
              label="Terceira cor"
              placeholder="#8E8E8E"
              value={draft.thirdColor}
              onChangeText={(value) => updateDraft('thirdColor', value)}
              theme={experienceTheme}
            />
          </View>

          <View className="gap-4 rounded-xl p-4" style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-card-layout-colors')}>
            <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-title-layout-colors')}>Cores de tema</Text>
            <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-text-layout-colors-description')}>
              Personalize o tema do time e configure fundo, cards, bordas e textos com preview vivo.
            </Text>

            <Pressable
              accessibilityRole="button"
              className="min-h-[54px] items-center justify-center rounded-lg px-[18px]"
              onPress={handleOpenThemeEditor}
              style={{ backgroundColor: experienceTheme.accentPrimary }}
              {...hookProps('team-settings-button-open-theme-editor')}
            >
              <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }} {...hookProps('team-settings-text-open-theme-editor')}>
                Configurar tema do time
              </Text>
            </Pressable>
          </View>

          <>
          <View className="gap-4 rounded-xl p-4" style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-card-modalities')}>
            <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-title-modalities')}>Modalidades</Text>
            <View className="flex-row gap-[10px]" {...hookProps('team-settings-container-modality-options')}>
              {MODALITY_OPTIONS.map((modality) => {
                const isActive = activeSettingsModality === modality;
                const isConfigured = isModalityConfigured(modalitySquadConfigs[modality]);
                const selectedFrameCount = draft.modalityFrameCounts[modality] ?? null;
                const squadConfig = modalitySquadConfigs[modality] ?? buildDefaultModalitySquadConfig();
                return (
                  <Pressable
                    accessibilityRole="button"
                    className="min-h-[50px] flex-1 flex-row items-center justify-center gap-2 rounded-lg border px-[10px]"
                    key={modality}
                    onPress={() => setActiveSettingsModality(modality)}
                    style={{
                      backgroundColor: isActive ? experienceTheme.accentPrimary : experienceTheme.surfaceBase,
                      borderColor: isActive ? experienceTheme.accentPrimary : experienceTheme.borderDefault,
                    }}
                    {...hookProps(`team-settings-chip-modality-${modality.toLowerCase()}`)}
                  >
                    <View
                      className="flex-1 flex-row items-center justify-center gap-2"
                    >
                      <Text
                        className="text-base font-bold text-center"
                        style={{ color: isActive ? experienceTheme.accentOnPrimary : experienceTheme.textPrimary }}
                        {...hookProps(`team-settings-text-modality-${modality.toLowerCase()}`)}
                      >
                        {getModalityLabel(modality)}
                      </Text>
                      {isConfigured ? (
                        <Ionicons
                          color={isActive ? experienceTheme.accentOnPrimary : experienceTheme.accentPrimary}
                          name="checkmark-circle"
                          size={16}
                        />
                      ) : null}
                    </View>

                    {false ? (
                      <View className="gap-2" {...hookProps(`team-settings-container-modality-${modality.toLowerCase()}-frame-count`)}>
                        <View className="flex-row" {...hookProps(`team-settings-container-modality-${modality.toLowerCase()}-frame-count-options`)}>
                          {([1, 2] as const).map((frameCount) => {
                            const isFrameCountSelected = selectedFrameCount === frameCount;
                            const frameCountShapeClass =
                              frameCount === 1
                                ? 'rounded-tl-lg rounded-bl-lg'
                                : 'rounded-tr-lg rounded-br-lg';
                            return (
                              <Pressable
                                accessibilityRole="button"
                                className={`${frameCountShapeClass} border py-1 flex-1`}
                                key={frameCount}
                                onPress={() => handleSelectModalityFrameCount(modality, frameCount)}
                                style={{
                                  backgroundColor: isFrameCountSelected ? experienceTheme.accentPrimary : experienceTheme.surfaceBase,
                                  borderColor: isFrameCountSelected ? experienceTheme.accentPrimary : experienceTheme.borderDefault,
                                }}
                                {...hookProps(`team-settings-button-modality-${modality.toLowerCase()}-frame-count-${frameCount}`)}
                              >
                                <Text
                                  className="text-base font-bold leading-6 text-center"
                                  style={{ color: isFrameCountSelected ? experienceTheme.accentOnPrimary : experienceTheme.textPrimary }}
                                  {...hookProps(`team-settings-text-modality-${modality.toLowerCase()}-frame-count-${frameCount}`)}
                                >
                                  {frameCount}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                        <Text
                          className="text-[12px] font-bold leading-4 text-center"
                          style={{ color: experienceTheme.textMuted }}
                          {...hookProps(`team-settings-text-modality-${modality.toLowerCase()}-frame-count-label`)}
                        >
                          Quantidade de quadros
                        </Text>
                      </View>
                    ) : null}

                    {false ? (
                      <View
                        className="gap-3 rounded-lg border p-3"
                        style={{ backgroundColor: experienceTheme.surfaceBase, borderColor: experienceTheme.borderDefault }}
                        {...hookProps(`team-settings-container-modality-${modality.toLowerCase()}-squad-config`)}
                      >
                        <View className="gap-2" {...hookProps(`team-settings-container-modality-${modality.toLowerCase()}-age-categories`)}>
                          <Text
                            className="text-[13px] font-bold leading-5"
                            style={{ color: experienceTheme.accentPrimary }}
                            {...hookProps(`team-settings-text-modality-${modality.toLowerCase()}-age-categories-label`)}
                          >
                            Categorias
                          </Text>
                          <View className="flex-row flex-wrap gap-2">
                            {SQUAD_AGE_OPTIONS.map((option) => (
                              <SquadOptionChip
                                hookId={`team-settings-modality-${modality.toLowerCase()}-age-${option.value.toLowerCase()}`}
                                isSelected={getConfiguredAgeCategories(squadConfig).includes(option.value)}
                                key={option.value}
                                label={option.label}
                                onPress={() => undefined}
                                theme={experienceTheme}
                              />
                            ))}
                          </View>
                        </View>

                        <View className="gap-2" {...hookProps(`team-settings-container-modality-${modality.toLowerCase()}-gender-categories`)}>
                          <Text
                            className="text-[13px] font-bold leading-5"
                            style={{ color: experienceTheme.accentPrimary }}
                            {...hookProps(`team-settings-text-modality-${modality.toLowerCase()}-gender-categories-label`)}
                          >
                            Gênero
                          </Text>
                          <View className="flex-row flex-wrap gap-2">
                            {SQUAD_GENDER_OPTIONS.map((option) => (
                              <SquadOptionChip
                                hookId={`team-settings-modality-${modality.toLowerCase()}-gender-${option.value.toLowerCase()}`}
                                isSelected={getConfiguredGenderCategories(squadConfig).includes(option.value)}
                                key={option.value}
                                label={option.label}
                                onPress={() => undefined}
                                theme={experienceTheme}
                              />
                            ))}
                          </View>
                        </View>

                        <Text
                          className="text-[12px] leading-4"
                          style={{ color: experienceTheme.textMuted }}
                          {...hookProps(`team-settings-text-modality-${modality.toLowerCase()}-squad-config-help`)}
                        >
                          A quantidade de quadros escolhida acima será aplicada a todas as categorias e gêneros desta modalidade.
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            <View className="gap-4" {...hookProps(`team-settings-container-modality-${activeSettingsModality.toLowerCase()}-active-panel`)}>
              <View className="max-w-[100px] gap-2" {...hookProps(`team-settings-container-modality-${activeSettingsModality.toLowerCase()}-frame-count`)}>
                <View className="flex-row" {...hookProps(`team-settings-container-modality-${activeSettingsModality.toLowerCase()}-frame-count-options`)}>
                  {([1, 2] as const).map((frameCount) => {
                    const selectedFrameCount = draft.modalityFrameCounts[activeSettingsModality] ?? null;
                    const isFrameCountSelected = selectedFrameCount === frameCount;
                    const frameCountShapeClass =
                      frameCount === 1
                        ? 'rounded-tl-lg rounded-bl-lg'
                        : 'rounded-tr-lg rounded-br-lg';

                    return (
                      <Pressable
                        accessibilityRole="button"
                        className={`${frameCountShapeClass} min-h-[28px] flex-1 border px-3`}
                        key={frameCount}
                        onPress={() => handleSelectModalityFrameCount(activeSettingsModality, frameCount)}
                        style={{
                          backgroundColor: isFrameCountSelected ? experienceTheme.accentPrimary : experienceTheme.surfaceBase,
                          borderColor: isFrameCountSelected ? experienceTheme.accentPrimary : experienceTheme.borderDefault,
                        }}
                        {...hookProps(`team-settings-button-modality-${activeSettingsModality.toLowerCase()}-frame-count-${frameCount}`)}
                      >
                        <Text
                          className="text-base font-bold leading-6 text-center"
                          style={{ color: isFrameCountSelected ? experienceTheme.accentOnPrimary : experienceTheme.textPrimary }}
                          {...hookProps(`team-settings-text-modality-${activeSettingsModality.toLowerCase()}-frame-count-${frameCount}`)}
                        >
                          {frameCount}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="gap-2" {...hookProps(`team-settings-container-modality-${activeSettingsModality.toLowerCase()}-category-summary`)}>
                <Text className="font-slab text-2xl leading-6 uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps(`team-settings-title-modality-${activeSettingsModality.toLowerCase()}-category-summary`)}>
                  Categorias
                </Text>
                <View className="min-h-[54px] flex-row items-center justify-between gap-3 rounded-lg px-3 py-2" style={{ backgroundColor: experienceTheme.surfaceBase }} {...hookProps(`team-settings-container-modality-${activeSettingsModality.toLowerCase()}-category-summary-content`)}>
                  <View className="min-w-0 flex-1 flex-row flex-wrap gap-2" {...hookProps(`team-settings-container-modality-${activeSettingsModality.toLowerCase()}-category-summary-chips`)}>
                    {getConfiguredCategoryGenderSummaries(modalitySquadConfigs[activeSettingsModality]).length ? (
                      getConfiguredCategoryGenderSummaries(modalitySquadConfigs[activeSettingsModality]).map((summary) => (
                        <View
                          className="min-h-[24px] items-center justify-center rounded-full px-3"
                          key={`${summary.ageCategory}-${summary.genderCategory}`}
                          style={{ backgroundColor: experienceTheme.surfaceCard }}
                          {...hookProps(`team-settings-chip-modality-${activeSettingsModality.toLowerCase()}-category-${summary.ageCategory.toLowerCase()}-${summary.genderCategory.toLowerCase()}`)}
                        >
                          <Text className="py-2 text-sm leading-4" style={{ color: experienceTheme.textMuted }} {...hookProps(`team-settings-text-modality-${activeSettingsModality.toLowerCase()}-category-${summary.ageCategory.toLowerCase()}-${summary.genderCategory.toLowerCase()}`)}>
                            {summary.label}
                          </Text>
                        </View>
                      ))
                    ) : (
                      <Text className="text-[13px] leading-5" style={{ color: experienceTheme.textMuted }} {...hookProps(`team-settings-text-modality-${activeSettingsModality.toLowerCase()}-category-empty`)}>
                        Nenhuma categoria configurada.
                      </Text>
                    )}
                  </View>
                  <AddCircleButton
                    hookId={`team-settings-button-modality-${activeSettingsModality.toLowerCase()}-open-category-modal`}
                    onPress={() => handleOpenCategoryConfigModal(activeSettingsModality)}
                    theme={experienceTheme}
                  />
                </View>
              </View>
            </View>
          </View>

          <TeamContactsSettingsCard
            contacts={teamContacts}
            isLoading={isTeamContactsLoading}
            onArchiveContact={handleArchiveTeamContact}
            onEditContact={handleOpenEditTeamContactModal}
            onOpenCreate={handleOpenNewTeamContactModal}
            squads={teamSquads}
            theme={experienceTheme}
          />

          <View className="gap-4 rounded-xl p-4" 
            style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} 
            {...hookProps('team-settings-card-venues')}
          >
            <View className="flex-row  justify-between gap-3">
                <View className="min-w-0 flex-1" {...hookProps('team-settings-container-venues-heading')}>
                <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-title-venues')}>Quadras do time</Text>
                <Text className="mt-1 text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-text-venues-description')}>
                  Cadastre as quadras usadas pelo time e escolha uma como principal.
                </Text>
              </View>
              <AddCircleButton
                disabled={isVenueSaving}
                hookId="team-settings-button-add-venue"
                onPress={handleOpenNewVenueModal}
                theme={experienceTheme}
              />
            </View>

            {isVenuesLoading ? (
              <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-text-venues-loading')}>Carregando quadras...</Text>
            ) : teamVenues.length ? (
              <View className="gap-3" {...hookProps('team-settings-container-venues-list')}>
                {teamVenues.map((venue) => (
                  <View
                    key={venue.id}
                    className="rounded-lg border p-3"
                    style={{ backgroundColor: experienceTheme.surfaceBase, borderColor: venue.is_primary ? experienceTheme.accentPrimary : experienceTheme.borderDefault }}
                    {...hookProps(`team-settings-venue-${venue.id}`)}
                  >
                    <View className="flex-row flex-wrap items-start justify-between gap-3">
                      <View className="min-w-0 flex-1">
                        <View className="flex-row flex-wrap items-center gap-2">
                          <Text className="text-base font-bold leading-5" style={{ color: experienceTheme.textPrimary }} {...hookProps(`team-settings-venue-${venue.id}-name`)}>{venue.name}</Text>
                          {venue.is_primary ? (
                            <View className="rounded-full px-2 py-1" style={{ backgroundColor: `${experienceTheme.accentPrimary}22` }}>
                              <Text className="text-[0.75rem] font-bold leading-3" style={{ color: experienceTheme.accentPrimary }} {...hookProps(`team-settings-venue-${venue.id}-primary-label`)}>Principal</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text className="mt-1 text-base leading-5" style={{ color: experienceTheme.textMuted }} {...hookProps(`team-settings-venue-${venue.id}-address`)}>{formatVenueAddress(venue)}</Text>
                      </View>

                      <View className=" flex-wrap justify-end gap-2" {...hookProps(`team-settings-venue-${venue.id}-actions`)}>
                        {!venue.is_primary ? (
                          <VenueActionButton
                            disabled={isVenueSaving}
                            hookId={`team-settings-venue-${venue.id}-button-set-primary`}
                            label="Definir principal"
                            onPress={() => void handleSetPrimaryVenue(venue.id)}
                            theme={experienceTheme}
                          />
                        ) : null}
                        <VenueActionButton
                          disabled={isVenueSaving}
                          label="Editar"
                          enabledIcon
                          hookId={`team-settings-venue-${venue.id}-button-edit`}
                          iconType="edit"
                          onPress={() => handleOpenEditVenueModal(venue)}
                          theme={experienceTheme}
                        />
                        <VenueActionButton
                          destructive
                          disabled={isVenueSaving}
                          label="Remover"
                          enabledIcon
                          hookId={`team-settings-venue-${venue.id}-button-remove`}
                          iconType="remove"
                          onPress={() => handleDeleteVenue(venue)}
                          theme={experienceTheme}
                        />
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-text-venues-empty')}>Nenhuma quadra cadastrada ainda.</Text>
            )}

            {/*<Pressable
              accessibilityRole="button"
              className="min-h-[48px] items-center justify-center rounded-[16px] px-4"
              disabled={isVenueSaving}
              onPress={handleOpenNewVenueModal}
              style={{ backgroundColor: experienceTheme.surfaceBase, borderColor: experienceTheme.accentPrimary, borderWidth: 1 }}
              {...hookProps('team-settings-button-add-venue-secondary')}
            >
              <Text className="text-base font-bold leading-6" style={{ color: experienceTheme.accentPrimary }}>Adicionar quadra</Text>
            </Pressable>*/}
          </View>

          <TeamPublicationSettingsCard
            draft={draft}
            experienceTheme={experienceTheme}
            isSocialConnectionsLoading={isSocialConnectionsLoading}
            onChangeDraft={updateDraft}
            onChangeSocial={updateSocial}
            onDisconnectSocialConnection={handleDisconnectSocialConnection}
            onSelectChannel={setSelectedPublicationChannel}
            onStartSocialConnection={handleStartSocialConnection}
            onToggleSocialPublish={handleToggleSocialPublish}
            onValidateSocialConnection={handleValidateSocialConnection}
            selectedChannel={selectedPublicationChannel}
            socialActionPlatform={socialActionPlatform}
          />

          {false ? (
          <>
          <View className="hidden gap-4 rounded-xl p-4" style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-card-community')}>
            <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-title-community')}>Comentários e reações</Text>
            <ToggleRow
              hookId="team-settings-toggle-comments"
              label="Permitir comentários"
              value={draft.commentsEnabled}
              onValueChange={(value) => updateDraft('commentsEnabled', value)}
              theme={experienceTheme}
            />
            <ToggleRow
              hookId="team-settings-toggle-reactions"
              label="Permitir reações"
              value={draft.reactionsEnabled}
              onValueChange={(value) => updateDraft('reactionsEnabled', value)}
              theme={experienceTheme}
            />
          </View>

          <View className="hidden gap-4 rounded-xl p-4" style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-card-public-feed')}>
            <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-title-public-feed')}>Feed público do time</Text>
            <ToggleRow
              hookId="team-settings-toggle-public-feed"
              label="Permitir feed público"
              value={draft.publicFeedEnabled}
              onValueChange={(value) => updateDraft('publicFeedEnabled', value)}
              theme={experienceTheme}
            />
          </View>

          <View className="hidden gap-4 rounded-xl p-4" style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-card-social-connections')}>
            <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-title-social-connections')}>Redes sociais conectadas</Text>
            {isSocialConnectionsLoading ? (
              <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-text-social-connections-loading')}>
                Carregando conexoes salvas...
              </Text>
            ) : null}
            {SOCIAL_PLATFORMS.map((item) => {
              const socialDraft = draft.socialAccounts[item.platform];
              return (
                <View className="gap-3 rounded-lg p-4" style={{ backgroundColor: experienceTheme.surfaceBase, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} key={item.platform} {...hookProps(`team-settings-card-social-${item.platform.toLowerCase()}`)}>
                  <View className="flex-row items-center gap-3" {...hookProps(`team-settings-container-social-${item.platform.toLowerCase()}-header`)}>
                    <Ionicons color={experienceTheme.accentPrimary} name={item.icon} size={22} />
                    <Text className="font-slab text-xl leading-6 uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps(`team-settings-title-social-${item.platform.toLowerCase()}`)}>{item.label}</Text>
                  </View>
                  <SettingsField
                    hookId={`team-settings-field-social-handle-${item.platform.toLowerCase()}`}
                    label="Handle ou URL pública"
                    labelFont="system"
                    labelTone="primary"
                    placeholder={`Ex.: @seu${item.label.toLowerCase()}`}
                    value={socialDraft.handle}
                    onChangeText={(value) => updateSocial(item.platform, { handle: value })}
                    theme={experienceTheme}
                  />
                  <SettingsField
                    hookId={`team-settings-field-social-url-${item.platform.toLowerCase()}`}
                    label="URL pública"
                    labelFont="system"
                    labelTone="muted"
                    placeholder="https://..."
                    value={socialDraft.channelUrl}
                    onChangeText={(value) => updateSocial(item.platform, { channelUrl: value })}
                    theme={experienceTheme}
                  />
                  <View className=" gap-3" {...hookProps(`team-settings-container-social-${item.platform.toLowerCase()}-status`)}>
                    <Text className="text-xl leading-5" style={{ color: experienceTheme.textMuted }} {...hookProps(`team-settings-text-social-${item.platform.toLowerCase()}-status-label`)}>
                      Status da conexão
                    </Text>
                    <View className="rounded-lg px-3 py-2" style={{ borderColor: getSocialStatusColor(socialDraft.status, experienceTheme), borderWidth: 1 }} {...hookProps(`team-settings-container-social-${item.platform.toLowerCase()}-status-badge`)}>
                      <Text className="text-base" style={{ color: getSocialStatusColor(socialDraft.status, experienceTheme) }} {...hookProps(`team-settings-text-social-${item.platform.toLowerCase()}-status-value`)}>
                        {getSocialStatusLabel(socialDraft.status)}
                      </Text>
                    </View>
                    {socialDraft.lastValidatedAt ? (
                      <Text className="text-base" style={{ color: experienceTheme.textMuted }}>
                        Última validação: {formatValidationDate(socialDraft.lastValidatedAt)}
                      </Text>
                    ) : null}
                    {socialActionPlatform === item.platform ? (
                      <Text className="text-base" style={{ color: experienceTheme.textMuted }}>
                        Sincronizando com o banco...
                      </Text>
                    ) : null}
                    <View className="flex-row flex-wrap gap-2" {...hookProps(`team-settings-container-social-${item.platform.toLowerCase()}-actions`)}>
                      <SmallActionButton
                        hookId={`team-settings-button-social-connect-${item.platform.toLowerCase()}`}
                        label={socialDraft.status === 'CONNECTED' ? 'Reconectar conta' : 'Conectar conta'}
                        onPress={() => handleStartSocialConnection(item.platform)}
                        theme={experienceTheme}
                        variant="primary"
                      />
                      <SmallActionButton
                        hookId={`team-settings-button-social-validate-${item.platform.toLowerCase()}`}
                        label="Validar conexão"
                        onPress={() => handleValidateSocialConnection(item.platform)}
                        theme={experienceTheme}
                        variant="secondary"
                      />
                      <SmallActionButton
                        hookId={`team-settings-button-social-disconnect-${item.platform.toLowerCase()}`}
                        label="Desconectar"
                        onPress={() => handleDisconnectSocialConnection(item.platform)}
                        theme={experienceTheme}
                        variant="ghost"
                      />
                    </View>
                    <ToggleRow
                      compact
                      hookId={`team-settings-toggle-social-${item.platform.toLowerCase()}`}
                      label="Publicar eventos nesta rede"
                      value={socialDraft.publishEnabled}
                      onValueChange={(value) => handleToggleSocialPublish(item.platform, value)}
                      theme={experienceTheme}
                    />
                  </View>
                </View>
              );
            })}
          </View>
          </>
          ) : null}

          <View
            className="gap-3 rounded-xl p-4"
            style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }}
            {...hookProps('team-settings-card-history-consolidations')}
          >
            <View className="flex-row items-center gap-3" {...hookProps('team-settings-container-history-consolidations-header')}>
              <Ionicons color={experienceTheme.accentPrimary} name="git-compare-outline" size={22} />
              <Text
                className="min-w-0 flex-1 font-slab text-3xl uppercase"
                style={{ color: experienceTheme.accentPrimary }}
                {...hookProps('team-settings-title-history-consolidations')}
              >
                Consolidações de histórico
              </Text>
            </View>
            <Text
              className="text-base leading-6"
              style={{ color: experienceTheme.textMuted }}
              {...hookProps('team-settings-text-history-consolidations-description')}
            >
              Acompanhe vínculos de histórico aprovados e possíveis reversões administrativas.
            </Text>
            <Pressable
              accessibilityRole="button"
              className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-lg px-4"
              onPress={onOpenHistoryConsolidations}
              style={{ backgroundColor: experienceTheme.accentPrimary, opacity: onOpenHistoryConsolidations ? 1 : 0.6 }}
              {...hookProps('team-settings-button-history-consolidations-open')}
            >
              <Ionicons color={experienceTheme.accentOnPrimary} name="git-compare-outline" size={18} />
              <Text
                className="text-base font-bold leading-5"
                style={{ color: experienceTheme.accentOnPrimary }}
                {...hookProps('team-settings-text-history-consolidations-open')}
              >
                Ver consolidações
              </Text>
            </Pressable>
          </View>

          {false ? (
          <View className="hidden gap-4 rounded-xl p-4" style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-card-publish-default')}>
            <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-title-publish-default')}>Preferência de publicação</Text>
            <ToggleRow
              hookId="team-settings-toggle-default-publish-events"
              label="Sugerir publicação dos eventos do time"
              value={draft.defaultPublishTeamEvents}
              onValueChange={(value) => updateDraft('defaultPublishTeamEvents', value)}
              theme={experienceTheme}
            />
          </View>
          ) : null}
          </>

          {feedbackMessage ? (
            <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-text-feedback')}>
              {feedbackMessage}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={isSavingSettings}
            className="min-h-[54px] items-center justify-center rounded-xl px-[18px]"
            onPress={handleSaveSettings}
            {...hookProps('team-settings-button-save')}
            style={{ backgroundColor: experienceTheme.accentPrimary }}
          >
            <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }} {...hookProps('team-settings-text-save')}>
              {isSavingSettings ? 'Salvando tema...' : 'Salvar alterações'}
            </Text>
          </Pressable>
          </View>
        </ScrollView>

        <AppThemeEditorModal
          baseTheme={appExperienceTheme}
          hookId="team-settings"
          initialTheme={themeEditorDraft}
          isCompact={isCompact}
          isSaving={isSavingSettings}
          onApply={handleApplyThemeEditor}
          onClose={() => setIsThemeEditorOpen(false)}
          onDraftChange={setThemeEditorDraft}
          shellWidth={shellWidth}
          title="Tema do time"
          visible={isThemeEditorOpen}
        />

        <TeamContactEditorModal
          candidates={teamContactCandidates}
          draft={teamContactDraft}
          feedbackMessage={teamContactFeedbackMessage}
          isSaving={isTeamContactSaving}
          onChangeDraft={updateTeamContactDraft}
          onClose={() => setIsTeamContactModalOpen(false)}
          onSave={handleSaveTeamContact}
          onSelectCandidate={handleSelectTeamContactCandidate}
          onToggleSquad={handleToggleTeamContactSquad}
          squads={teamSquads}
          theme={experienceTheme}
          visible={isTeamContactModalOpen}
        />

        <Modal animationType="slide" visible={false} transparent={false} onRequestClose={() => setIsThemeEditorOpen(false)}>
          <View className="flex-1" style={{ backgroundColor: experienceTheme.surfaceBase }}>
            <View className="flex-1 bg-transparent" {...hookProps('team-settings-modal-theme-editor')}>
              <ScrollView
                className="flex-1"
                contentContainerClassName={isCompact ? 'px-4 pb-10 pt-3' : 'px-4 pb-10 pt-4'}
                showsVerticalScrollIndicator={false}
                {...hookProps('team-settings-modal-theme-editor-scroll')}
              >
                <View className="w-full self-center gap-4" style={{ maxWidth: shellWidth }} {...hookProps('team-settings-modal-theme-editor-shell')}>
                  <View className="min-h-[42px] flex-row items-center justify-between" {...hookProps('team-settings-modal-theme-editor-header')}>
                    <BackCircleButton onPress={() => setIsThemeEditorOpen(false)} theme={themeEditorDraft} {...hookProps('team-settings-button-close-theme-editor')} />
                    <Text className="font-slab text-4xl uppercase" style={{ color: themeEditorDraft.accentPrimary }} {...hookProps('team-settings-modal-theme-editor-title')}>
                      Tema do time
                    </Text>
                    <View className="h-[42px] w-[42px]" />
                  </View>

                  <View className="gap-4 rounded-xl p-4" style={{ backgroundColor: themeEditorDraft.surfaceCard, borderColor: themeEditorDraft.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-subscreen-theme-editor')}>
                    <Text className="text-base" style={{ color: themeEditorDraft.textMuted }}>
                      Ajuste todas as variáveis visuais e acompanhe o resultado no preview abaixo.
                    </Text>

                    <View className="h-fit overflow-hidden rounded-xl" style={{ borderColor: themeEditorDraft.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-theme-preview')}>
                      <View className="flex-1" style={{ backgroundColor: themeEditorDraft.surfaceBase }}>
                        <View className="flex-1 gap-2 p-3">
                          <View className="gap-1 rounded-lg p-4" style={{ backgroundColor: themeEditorDraft.surfaceCard, borderColor: themeEditorDraft.borderDefault, borderWidth: 1 }}>
                            <Text className="font-slab text-2xl uppercase" style={{ color: themeEditorDraft.accentPrimary }}>
                              Preview do tema
                            </Text>
                            <Text className="text-lg" style={{ color: themeEditorDraft.textPrimary }}>
                              Texto principal aplicado em um card comum.
                            </Text>
                            <Text className="text-base leading-6" style={{ color: themeEditorDraft.textMuted }}>
                              Texto complementar para validar legibilidade e contraste.
                            </Text>
                          </View>

                          <View className="flex-row gap-2">
                            <View className="flex-1 rounded-lg p-4" style={{ backgroundColor: themeEditorDraft.accentPrimary, borderColor: themeEditorDraft.borderDefault, borderWidth: 1 }}>
                              <Text className="font-slab text-2xl uppercase" style={{ color: themeEditorDraft.accentOnPrimary }}>
                                Destaque principal
                              </Text>
                              <Text className="text-base" style={{ color: themeEditorDraft.accentOnPrimary }}>
                                Card com cor principal e texto sobre destaque.
                              </Text>
                            </View>

                            <View className="w-[120px] justify-start rounded-lg p-4" style={{ backgroundColor: themeEditorDraft.surfaceCard, borderColor: themeEditorDraft.borderDefault, borderWidth: 1 }}>
                              <Text className="text-base" style={{ color: themeEditorDraft.textMuted }}>
                                Borda
                              </Text>
                              <View className="h-10 rounded-lg" style={{ backgroundColor: themeEditorDraft.surfaceBase, borderColor: themeEditorDraft.borderDefault, borderWidth: 1 }} />
                            </View>
                          </View>
                        </View>
                      </View>
                    </View>

                    <View className="gap-3" {...hookProps('team-settings-theme-token-list')}>
                      {THEME_TOKEN_SECTIONS.map((section) => (
                        <View className="gap-3" key={section.title}>
                          <Text className="font-slab text-2xl leading-6 uppercase" style={{ color: themeEditorDraft.accentPrimary }}>
                            {section.title}
                          </Text>
                          {section.items.map((item) => (
                            <ThemeTokenEditorRow
                              description={item.description}
                              hookId={`team-settings-theme-token-${item.key}`}
                              key={item.key}
                              label={item.label}
                              onPress={() => handleOpenThemeTokenPicker(item.key)}
                              theme={themeEditorDraft}
                              value={themeEditorDraft[item.key]}
                            />
                          ))}
                        </View>
                      ))}
                    </View>

                    <View className="flex-row flex-wrap gap-3" {...hookProps('team-settings-theme-editor-actions')}>
                      <Pressable
                        accessibilityRole="button"
                        className="min-h-[50px] flex-1 items-center justify-center rounded-lg px-4"
                        disabled={isSavingSettings}
                        onPress={handleResetThemeEditor}
                        style={{ borderColor: themeEditorDraft.borderDefault, borderWidth: 1 }}
                        {...hookProps('team-settings-button-reset-theme-editor')}
                      >
                        <Text className="text-base font-bold leading-6" style={{ color: themeEditorDraft.textPrimary }}>
                          Restaurar padrão
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        className="min-h-[50px] flex-1 items-center justify-center rounded-lg px-4"
                        disabled={isSavingSettings}
                        onPress={handleApplyThemeEditor}
                        style={{ backgroundColor: themeEditorDraft.accentPrimary }}
                        {...hookProps('team-settings-button-confirm-theme-editor')}
                      >
                        <Text className="text-base font-bold leading-6" style={{ color: themeEditorDraft.accentOnPrimary }}>
                          {isSavingSettings ? 'Salvando tema...' : 'Aplicar e voltar'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>

        <ColorPickerModal
          hookId="team-settings-modal-color-picker"
          onApply={handleApplyColor}
          onChange={setColorDraftValue}
          onClose={() => setActiveColorTarget(null)}
          showHexInput
          theme={experienceTheme}
          value={colorDraftValue}
          visible={activeColorTarget !== null}
        />

        <Modal
          animationType="fade"
          visible={categoryConfigModalModality !== null}
          transparent
          onRequestClose={() => setCategoryConfigModalModality(null)}
        >
          <View className="flex-1 justify-center bg-black/75 px-4 pb-4" {...hookProps('team-settings-modal-modality-category-overlay')}>
            {categoryConfigModalModality ? (
              <View
                className="max-h-[86%] gap-4 rounded-xl border p-4"
                style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault }}
                {...hookProps(`team-settings-modal-modality-${categoryConfigModalModality.toLowerCase()}-categories`)}
              >
                <View className="flex-row items-start justify-between gap-3" {...hookProps(`team-settings-modal-modality-${categoryConfigModalModality.toLowerCase()}-categories-header`)}>
                  <Text className="min-w-0 flex-1 font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps(`team-settings-modal-modality-${categoryConfigModalModality.toLowerCase()}-categories-title`)}>
                    {getModalityLabel(categoryConfigModalModality)}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    className="h-9 w-9 items-center justify-center rounded-full"
                    onPress={() => setCategoryConfigModalModality(null)}
                    // style={{ borderColor: experienceTheme.borderDefault, borderWidth: 1 }}
                    {...hookProps('team-settings-button-close-modality-category-modal')}
                  >
                    <Ionicons color={experienceTheme.textMuted} name="close" size={18} />
                  </Pressable>
                </View>

                <ScrollView className="max-h-[520px]" showsVerticalScrollIndicator={false} {...hookProps(`team-settings-modal-modality-${categoryConfigModalModality.toLowerCase()}-categories-scroll`)}>
                  <View className="gap-3" {...hookProps(`team-settings-modal-modality-${categoryConfigModalModality.toLowerCase()}-categories-list`)}>
                    {MODALITY_CATEGORY_AGE_OPTIONS.map((option) => (
                      <CategoryGenderToggleRow
                        ageCategory={option.value}
                        categoryLabel={option.label}
                        config={modalitySquadConfigs[categoryConfigModalModality] ?? buildDefaultModalitySquadConfig()}
                        key={option.value}
                        modality={categoryConfigModalModality}
                        onToggleCategory={handleToggleModalCategory}
                        onToggleGender={handleToggleModalCategoryGender}
                        theme={experienceTheme}
                      />
                    ))}
                  </View>
                </ScrollView>

                <Pressable
                  accessibilityRole="button"
                  className="min-h-[50px] items-center justify-center rounded-lg px-4"
                  onPress={() => setCategoryConfigModalModality(null)}
                  style={{ backgroundColor: experienceTheme.accentPrimary }}
                  {...hookProps('team-settings-button-confirm-modality-category-modal')}
                >
                  <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }} {...hookProps('team-settings-text-confirm-modality-category-modal')}>
                    Concluir
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </Modal>

      <Modal animationType="fade" visible={isVenueModalOpen} transparent onRequestClose={() => setIsVenueModalOpen(false)}>
        <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-settings-modal-venue-overlay')}>
          <View className="w-full max-w-[420px] gap-4 rounded-xl p-4" style={{ backgroundColor: experienceTheme.surfaceCard, borderColor: experienceTheme.borderDefault, borderWidth: 1 }} {...hookProps('team-settings-modal-venue-card')}>
            <View className="flex-row items-start justify-between gap-3" {...hookProps('team-settings-modal-venue-header')}>
              <View className="min-w-0 flex-1" {...hookProps('team-settings-modal-venue-heading')}>
                <Text className="font-slab text-3xl uppercase" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-modal-venue-title')}>
                  {venueDraft.id ? 'Editar quadra' : 'Adicionar quadra'}
                </Text>
                <Text className="mt-1 text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-modal-venue-description')}>
                  Nome e localidade bastam para usar a quadra nos proximos fluxos.
                </Text>
              </View>
              <Pressable className="h-9 w-9 items-center justify-center rounded-full" onPress={() => setIsVenueModalOpen(false)} {...hookProps('team-settings-modal-venue-button-close')}>
                <Text className="text-base font-bold" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-modal-venue-text-close')}>x</Text>
              </Pressable>
            </View>

            <SettingsField
              hookId="team-settings-venue-field-name"
              label="Nome da quadra"
              onChangeText={(value) => updateVenueDraft('name', value)}
              placeholder="Ex.: Arena Vila Matilde"
              theme={experienceTheme}
              value={venueDraft.name}
            />
            <View className="flex-row gap-3" {...hookProps('team-settings-modal-venue-container-region')}>
              <View className="flex-1" {...hookProps('team-settings-modal-venue-container-state')}>
                <SettingsField
                  hookId="team-settings-venue-field-state"
                  label="Estado"
                  labelFont="system"
                  onChangeText={(value) => updateVenueDraft('regionState', value)}
                  placeholder="SP"
                  theme={experienceTheme}
                  value={venueDraft.regionState}
                />
              </View>
              <View className="flex-1" {...hookProps('team-settings-modal-venue-container-city')}>
                <SettingsField
                  hookId="team-settings-venue-field-city"
                  label="Cidade"
                  labelFont="system"
                  onChangeText={(value) => updateVenueDraft('regionCity', value)}
                  placeholder="Sao Paulo"
                  theme={experienceTheme}
                  value={venueDraft.regionCity}
                />
              </View>
            </View>
            <SettingsField
              hookId="team-settings-venue-field-zone"
              label="Regiao ou bairro"
              labelFont="system"
              onChangeText={(value) => updateVenueDraft('regionZone', value)}
              placeholder="Leste"
              theme={experienceTheme}
              value={venueDraft.regionZone}
            />
            <SettingsField
              hookId="team-settings-venue-field-address"
              label="Endereco"
              labelFont="system"
              onChangeText={(value) => updateVenueDraft('addressLine', value)}
              placeholder="Rua, avenida ou referencia"
              theme={experienceTheme}
              value={venueDraft.addressLine}
            />
            <View className="flex-row gap-3" {...hookProps('team-settings-modal-venue-container-address-details')}>
              <View className="w-[112px]" {...hookProps('team-settings-modal-venue-container-number')}>
                <SettingsField
                  hookId="team-settings-venue-field-number"
                  label="Numero"
                  labelFont="system"
                  onChangeText={(value) => updateVenueDraft('addressNumber', value)}
                  placeholder="123"
                  theme={experienceTheme}
                  value={venueDraft.addressNumber}
                />
              </View>
              <View className="flex-1" {...hookProps('team-settings-modal-venue-container-postal-code')}>
                <SettingsField
                  hookId="team-settings-venue-field-postal-code"
                  label="CEP"
                  labelFont="system"
                  onChangeText={(value) => updateVenueDraft('postalCode', value)}
                  placeholder="00000-000"
                  theme={experienceTheme}
                  value={venueDraft.postalCode}
                />
              </View>
            </View>

            <Pressable className="min-h-[54px] items-center justify-center rounded-lg px-[18px]" disabled={isVenueSaving} onPress={() => void handleSaveVenue()} style={{ backgroundColor: experienceTheme.accentPrimary }} {...hookProps('team-settings-modal-venue-button-save')}>
              <Text className="text-xl font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }} {...hookProps('team-settings-modal-venue-text-save')}>{isVenueSaving ? 'Salvando...' : 'Salvar quadra'}</Text>
            </Pressable>
            <Pressable className="min-h-[54px] items-center justify-center rounded-lg px-[18px]" disabled={isVenueSaving} onPress={() => setIsVenueModalOpen(false)} style={{ borderColor: experienceTheme.accentPrimary, borderWidth: 1 }} {...hookProps('team-settings-modal-venue-button-cancel')}>
              <Text className="text-base font-bold leading-6" style={{ color: experienceTheme.accentPrimary }} {...hookProps('team-settings-modal-venue-text-cancel')}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      </View>
    </View>
  );
}

function TeamContactsSettingsCard({
  contacts,
  isLoading,
  onArchiveContact,
  onEditContact,
  onOpenCreate,
  squads,
  theme,
}: {
  contacts: TeamContact[];
  isLoading: boolean;
  onArchiveContact: (contact: TeamContact) => void;
  onEditContact: (contact: TeamContact) => void;
  onOpenCreate: () => void;
  squads: TeamSquad[];
  theme: TeamExperienceTheme;
}) {
  return (
    <View
      className="gap-4 rounded-xl p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault, borderWidth: 1 }}
      {...hookProps('team-settings-card-team-contacts')}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1" {...hookProps('team-settings-container-team-contacts-heading')}>
          <Text className="font-slab text-3xl uppercase" style={{ color: theme.accentPrimary }} {...hookProps('team-settings-title-team-contacts')}>
            Contato do time
          </Text>
          <Text className="mt-1 text-base leading-6" style={{ color: theme.textMuted }} {...hookProps('team-settings-text-team-contacts-description')}>
            Defina quem responde pelos contatos de jogo em cada contexto.
          </Text>
        </View>
        <AddCircleButton
          hookId="team-settings-button-add-team-contact"
          onPress={onOpenCreate}
          theme={theme}
        />
      </View>

      {isLoading ? (
        <Text className="text-base leading-6" style={{ color: theme.textMuted }} {...hookProps('team-settings-text-team-contacts-loading')}>
          Carregando contatos...
        </Text>
      ) : contacts.length ? (
        <View className="gap-3" {...hookProps('team-settings-container-team-contacts-list')}>
          {contacts.map((contact) => (
            <View
              className="gap-3 rounded-lg border p-3"
              key={contact.id}
              style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
              {...hookProps(`team-settings-team-contact-${contact.id}`)}
            >
              <View className="flex-row items-start gap-3">
                <View className="min-w-0 flex-1">
                  <PersonAvatarSummary
                    avatarSize={54}
                    avatarUrl={contact.avatarUrl}
                    hookId={`team-settings-team-contact-${contact.id}-summary`}
                    name={contact.displayName}
                    nameClassName="text-base font-bold uppercase leading-5"
                    showNumber={false}
                    showPositions={false}
                    supportingText={contact.username ? `@${contact.username}` : contact.contactPhone}
                    supportingTextClassName="text-sm leading-5"
                    theme={theme}
                  />
                </View>
                <View className="flex-row gap-1">
                  <VenueActionButton
                    enabledIcon
                    hookId={`team-settings-team-contact-${contact.id}-button-edit`}
                    iconType="edit"
                    label="Editar"
                    onPress={() => onEditContact(contact)}
                    theme={theme}
                  />
                  <VenueActionButton
                    destructive
                    enabledIcon
                    hookId={`team-settings-team-contact-${contact.id}-button-remove`}
                    iconType="remove"
                    label="Remover"
                    onPress={() => onArchiveContact(contact)}
                    theme={theme}
                  />
                </View>
              </View>

              <View className="flex-row flex-wrap gap-2" {...hookProps(`team-settings-team-contact-${contact.id}-contexts`)}>
                {buildTeamContactContextLabels(contact.squads, squads).map((label) => (
                  <View className="rounded-full px-3 py-1" key={label} style={{ backgroundColor: theme.surfaceCard }}>
                    <Text className="text-sm font-bold leading-4" style={{ color: theme.textMuted }}>
                      {label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Text className="text-base leading-6" style={{ color: theme.textMuted }} {...hookProps('team-settings-text-team-contacts-empty')}>
          Nenhum contato cadastrado ainda.
        </Text>
      )}
    </View>
  );
}

function TeamContactEditorModal({
  candidates,
  draft,
  feedbackMessage,
  isSaving,
  onChangeDraft,
  onClose,
  onSave,
  onSelectCandidate,
  onToggleSquad,
  squads,
  theme,
  visible,
}: {
  candidates: TeamContactCandidate[];
  draft: TeamContactDraft;
  feedbackMessage?: string | null;
  isSaving: boolean;
  onChangeDraft: <K extends keyof TeamContactDraft>(key: K, value: TeamContactDraft[K]) => void;
  onClose: () => void;
  onSave: () => void;
  onSelectCandidate: (candidate: TeamContactCandidate) => void;
  onToggleSquad: (squadId: string) => void;
  squads: TeamSquad[];
  theme: TeamExperienceTheme;
  visible: boolean;
}) {
  const activeSquads = squads.filter((squad) => squad.status === 'ACTIVE');
  const modalityOptions = uniqueValues(activeSquads.map((squad) => squad.modality));

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps('team-settings-team-contact-modal-overlay')}>
        <View
          className="w-full max-w-[430px] overflow-hidden rounded-xl border"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault, maxHeight: '90%' }}
          {...hookProps('team-settings-team-contact-modal-card')}
        >
          <ScrollView contentContainerClassName="gap-4 p-4" showsVerticalScrollIndicator={false}>
            <View className="flex-row items-start justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Text className="font-slab text-3xl uppercase" style={{ color: theme.accentPrimary }}>
                  Contato do time
                </Text>
                <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
                  Cadastre o responsavel pelos contatos de jogo.
                </Text>
              </View>
              <Pressable accessibilityRole="button" className="h-10 w-10 items-center justify-center rounded-lg" onPress={onClose}>
                <Ionicons color={theme.accentPrimary} name="close" size={20} />
              </Pressable>
            </View>

            <View className="relative z-10">
              <SettingsField
                hookId="team-settings-team-contact-field-name"
                label="Nome do contato"
                onChangeText={(value) => {
                  onChangeDraft('displayName', value);
                  if (draft.personId) {
                    onChangeDraft('personId', null);
                    onChangeDraft('userId', null);
                  }
                }}
                placeholder="Digite nome, apelido ou @username"
                theme={theme}
                value={draft.displayName}
              />
              {candidates.length ? (
                <View
                  className="absolute left-0 right-0 top-[76px] z-20 overflow-hidden rounded-lg border"
                  style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
                  {...hookProps('team-settings-team-contact-candidates')}
                >
                  {candidates.map((candidate) => (
                    <Pressable
                      accessibilityRole="button"
                      className="border-b p-3"
                      key={candidate.teamMemberId}
                      onPress={() => onSelectCandidate(candidate)}
                      style={{ borderColor: `${theme.borderDefault}70` }}
                      {...hookProps(`team-settings-team-contact-candidate-${candidate.teamMemberId}`)}
                    >
                      <PersonAvatarSummary
                        avatarSize={42}
                        avatarUrl={candidate.avatarUrl}
                        hookId={`team-settings-team-contact-candidate-${candidate.teamMemberId}-summary`}
                        name={candidate.displayName ?? candidate.nickname ?? candidate.fullName}
                        nameClassName="text-base font-bold uppercase leading-5"
                        showNumber={false}
                        showPositions={false}
                        supportingText={candidate.username ? `@${candidate.username}` : candidate.fullName}
                        supportingTextClassName="text-sm leading-4"
                        theme={theme}
                      />
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>

            <SettingsField
              hookId="team-settings-team-contact-field-phone"
              keyboardType="phone-pad"
              label="Telefone"
              onChangeText={(value) => onChangeDraft('contactPhone', formatContactPhone(value))}
              placeholder="Telefone com DDD"
              theme={theme}
              value={draft.contactPhone}
            />

            <SettingsField
              hookId="team-settings-team-contact-field-email"
              keyboardType="email-address"
              label="E-mail"
              onChangeText={(value) => onChangeDraft('contactEmail', value)}
              placeholder="Opcional"
              theme={theme}
              value={draft.contactEmail}
            />

            <View
              className="gap-3"
              {...hookProps('team-settings-team-contact-context-picker')}
            >
              <Text className="font-slab text-2xl uppercase leading-6" style={{ color: theme.accentPrimary }}>
                Contexto
              </Text>

              <View className="gap-3" {...hookProps('team-settings-team-contact-context-squads')}>
                {modalityOptions.map((modality) => {
                  const modalitySquads = activeSquads.filter((squad) => squad.modality === modality);

                  if (!modalitySquads.length) {
                    return null;
                  }

                  return (
                    <View className="gap-2" key={modality} {...hookProps(`team-settings-team-contact-context-modality-${modality.toLowerCase()}`)}>
                      <Text className="text-sm font-bold uppercase leading-4" style={{ color: theme.textMuted }}>
                        {getModalityLabel(modality)}
                      </Text>
                      <View className="flex-row flex-wrap gap-2" {...hookProps(`team-settings-team-contact-context-modality-${modality.toLowerCase()}-squads`)}>
                        {modalitySquads.map((squad) => {
                          const isSelected = draft.teamSquadIds.includes(squad.id);

                          return (
                            <Pressable
                              accessibilityRole="button"
                              className="min-h-[38px] items-center justify-center rounded-lg border px-3"
                              key={squad.id}
                              onPress={() => onToggleSquad(squad.id)}
                              style={{
                                backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceBase,
                                borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                              }}
                              {...hookProps(`team-settings-team-contact-context-squad-${squad.id}`)}
                            >
                              <Text
                                className="text-base font-bold leading-4"
                                style={{ color: isSelected ? theme.accentOnPrimary : theme.textPrimary }}
                              >
                                {getTeamContactSquadLabel(squad)}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </View>

              {/*<View className="flex-row flex-wrap gap-2">
                {buildTeamContactDraftContextLabels(draft, activeSquads).map((label) => (
                  <View className="rounded-full px-3 py-1" key={label} style={{ backgroundColor: theme.surfaceCard }}>
                    <Text className="text-sm font-bold leading-4" style={{ color: theme.textMuted }}>
                      {label}
                    </Text>
                  </View>
                ))}
              </View>*/}
            </View>

            {feedbackMessage ? (
              <View
                className="rounded-lg border px-3 py-2"
                style={{ backgroundColor: theme.surfaceBase, borderColor: theme.accentPrimary }}
                {...hookProps('team-settings-team-contact-feedback')}
              >
                <Text className="text-sm font-bold leading-5" style={{ color: theme.accentPrimary }}>
                  {feedbackMessage}
                </Text>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              className="min-h-[52px] items-center justify-center rounded-lg px-4"
              disabled={isSaving}
              onPress={onSave}
              style={{ backgroundColor: theme.accentPrimary, opacity: isSaving ? 0.6 : 1 }}
              {...hookProps('team-settings-team-contact-button-save')}
            >
              <Text className="text-xl font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
                {isSaving ? 'Salvando...' : 'Salvar contato'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function SettingsField({
  hookId,
  keyboardType = 'default',
  label,
  labelFont = 'slab',
  labelTone = 'accent',
  onChangeText,
  placeholder,
  theme,
  value,
}: {
  hookId: string;
  keyboardType?: React.ComponentProps<typeof TextInput>['keyboardType'];
  label: string;
  labelFont?: 'slab' | 'system';
  labelTone?: 'accent' | 'muted' | 'primary';
  onChangeText: (value: string) => void;
  placeholder: string;
  theme: TeamExperienceTheme;
  value: string;
}) {
  return (
    <View className="gap-2" {...hookProps(`${hookId}-container`)}>
      <Text
        className={labelFont === 'system' ? 'text-2xl leading-6' : 'font-slab text-2xl leading-6 uppercase'}
        style={{
          color:
            labelTone === 'muted'
              ? theme.textMuted
              : labelTone === 'primary'
                ? theme.textPrimary
                : theme.accentPrimary,
        }}
      >
        {label}
      </Text>
      <TextInput
        className="min-h-[50px] rounded-lg px-4 text-base leading-6"
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault, borderWidth: 1, color: theme.textPrimary }}
        value={value}
        {...hookProps(hookId)}
      />
    </View>
  );
}

function TeamPublicationSettingsCard({
  draft,
  experienceTheme,
  isSocialConnectionsLoading,
  onChangeDraft,
  onChangeSocial,
  onDisconnectSocialConnection,
  onSelectChannel,
  onStartSocialConnection,
  onToggleSocialPublish,
  onValidateSocialConnection,
  selectedChannel,
  socialActionPlatform,
}: {
  draft: TeamSettingsDraft;
  experienceTheme: TeamExperienceTheme;
  isSocialConnectionsLoading: boolean;
  onChangeDraft: <K extends keyof TeamSettingsDraft>(key: K, value: TeamSettingsDraft[K]) => void;
  onChangeSocial: (platform: SocialPlatform, patch: Partial<SocialAccountDraft>) => void;
  onDisconnectSocialConnection: (platform: SocialPlatform) => void;
  onSelectChannel: (channel: TeamPublicationChannelId) => void;
  onStartSocialConnection: (platform: SocialPlatform) => void;
  onToggleSocialPublish: (platform: SocialPlatform, value: boolean) => void;
  onValidateSocialConnection: (platform: SocialPlatform) => void;
  selectedChannel: TeamPublicationChannelId;
  socialActionPlatform: SocialPlatform | null;
}) {
  const selectedSocialChannel = selectedChannel === 'APP' ? null : selectedChannel as SocialPlatform;
  const selectedSocialOption = selectedSocialChannel
    ? SOCIAL_PLATFORMS.find((item) => item.platform === selectedSocialChannel)
    : null;
  const selectedSocialDraft = selectedSocialChannel ? draft.socialAccounts[selectedSocialChannel] : null;

  return (
    <PublicationSettingsCard
      channels={TEAM_PUBLICATION_CHANNELS}
      hookId="team-settings-card-publishing"
      onSelectChannel={onSelectChannel}
      selectedChannel={selectedChannel}
      subtitle="Configure feed, interações e redes sociais do time."
      theme={experienceTheme}
      title="Publicações"
      renderSelectedChannel={() => (
        <>
          <View className="flex-row items-center gap-3">
            <Ionicons color={experienceTheme.accentPrimary} name={selectedSocialOption?.icon ?? 'football-outline'} size={22} />
            <Text className="font-slab text-xl uppercase leading-6" style={{ color: experienceTheme.accentPrimary }}>
              {selectedSocialOption?.label ?? 'Futstats'}
            </Text>
          </View>

          {selectedChannel === 'APP' ? (
            <View className="gap-3">
              <ToggleRow
                hookId="team-settings-toggle-public-feed"
                label="Permitir feed público"
                onValueChange={(value) => onChangeDraft('publicFeedEnabled', value)}
                theme={experienceTheme}
                value={draft.publicFeedEnabled}
              />
              <ToggleRow
                hookId="team-settings-toggle-comments"
                label="Permitir comentários"
                onValueChange={(value) => onChangeDraft('commentsEnabled', value)}
                theme={experienceTheme}
                value={draft.commentsEnabled}
              />
              <ToggleRow
                hookId="team-settings-toggle-reactions"
                label="Permitir reações"
                onValueChange={(value) => onChangeDraft('reactionsEnabled', value)}
                theme={experienceTheme}
                value={draft.reactionsEnabled}
              />
              <ToggleRow
                hookId="team-settings-toggle-default-publish-events"
                label="Sugerir publicação dos eventos do time"
                onValueChange={(value) => onChangeDraft('defaultPublishTeamEvents', value)}
                theme={experienceTheme}
                value={draft.defaultPublishTeamEvents}
              />
            </View>
          ) : selectedSocialChannel && selectedSocialDraft ? (
            <View className="gap-3">
              {isSocialConnectionsLoading ? (
                <Text className="text-base leading-6" style={{ color: experienceTheme.textMuted }} {...hookProps('team-settings-text-social-connections-loading')}>
                  Carregando conexões salvas...
                </Text>
              ) : null}
              <SettingsField
                hookId={`team-settings-field-social-handle-${selectedSocialChannel.toLowerCase()}`}
                label="Handle ou URL pública"
                labelFont="system"
                labelTone="primary"
                onChangeText={(value) => onChangeSocial(selectedSocialChannel, { handle: value })}
                placeholder={`Ex.: @seu${(selectedSocialOption?.label ?? '').toLowerCase()}`}
                theme={experienceTheme}
                value={selectedSocialDraft.handle}
              />
              <SettingsField
                hookId={`team-settings-field-social-url-${selectedSocialChannel.toLowerCase()}`}
                label="URL pública"
                labelFont="system"
                labelTone="muted"
                onChangeText={(value) => onChangeSocial(selectedSocialChannel, { channelUrl: value })}
                placeholder="https://..."
                theme={experienceTheme}
                value={selectedSocialDraft.channelUrl}
              />
              <View className="gap-3" {...hookProps(`team-settings-container-social-${selectedSocialChannel.toLowerCase()}-status`)}>
                <Text className="text-xl leading-5" style={{ color: experienceTheme.textMuted }}>
                  Status da conexão
                </Text>
                <View
                  className="rounded-lg px-3 py-2"
                  style={{ borderColor: getSocialStatusColor(selectedSocialDraft.status, experienceTheme), borderWidth: 1 }}
                  {...hookProps(`team-settings-container-social-${selectedSocialChannel.toLowerCase()}-status-badge`)}
                >
                  <Text className="text-base" style={{ color: getSocialStatusColor(selectedSocialDraft.status, experienceTheme) }}>
                    {getSocialStatusLabel(selectedSocialDraft.status)}
                  </Text>
                </View>
                {selectedSocialDraft.lastValidatedAt ? (
                  <Text className="text-base" style={{ color: experienceTheme.textMuted }}>
                    Última validação: {formatValidationDate(selectedSocialDraft.lastValidatedAt)}
                  </Text>
                ) : null}
                {socialActionPlatform === selectedSocialChannel ? (
                  <Text className="text-base" style={{ color: experienceTheme.textMuted }}>
                    Sincronizando com o banco...
                  </Text>
                ) : null}
                <View className="flex-row flex-wrap gap-2" {...hookProps(`team-settings-container-social-${selectedSocialChannel.toLowerCase()}-actions`)}>
                  <SmallActionButton
                    hookId={`team-settings-button-social-connect-${selectedSocialChannel.toLowerCase()}`}
                    label={selectedSocialDraft.status === 'CONNECTED' ? 'Reconectar conta' : 'Conectar conta'}
                    onPress={() => onStartSocialConnection(selectedSocialChannel)}
                    theme={experienceTheme}
                    variant="primary"
                  />
                  <SmallActionButton
                    hookId={`team-settings-button-social-validate-${selectedSocialChannel.toLowerCase()}`}
                    label="Validar conexão"
                    onPress={() => onValidateSocialConnection(selectedSocialChannel)}
                    theme={experienceTheme}
                    variant="secondary"
                  />
                  <SmallActionButton
                    hookId={`team-settings-button-social-disconnect-${selectedSocialChannel.toLowerCase()}`}
                    label="Desconectar"
                    onPress={() => onDisconnectSocialConnection(selectedSocialChannel)}
                    theme={experienceTheme}
                    variant="ghost"
                  />
                </View>
                <ToggleRow
                  compact
                  hookId={`team-settings-toggle-social-${selectedSocialChannel.toLowerCase()}`}
                  label="Publicar eventos nesta rede"
                  onValueChange={(value) => onToggleSocialPublish(selectedSocialChannel, value)}
                  theme={experienceTheme}
                  value={selectedSocialDraft.publishEnabled}
                />
              </View>
            </View>
          ) : null}
        </>
      )}
    />
  );
}

function ToggleRow({
  compact = false,
  hookId,
  label,
  onValueChange,
  theme,
  value,
}: {
  compact?: boolean;
  hookId: string;
  label: string;
  onValueChange: (value: boolean) => void;
  theme: TeamExperienceTheme;
  value: boolean;
}) {
  return (
    <View className={`flex-row items-center justify-between gap-3 ${compact ? '' : 'min-h-[44px]'}`} {...hookProps(hookId)}>
      <Text className={`${compact ? 'flex-1 text-base leading-[18px]' : 'flex-1 text-base leading-6'}`} style={{ color: theme.textPrimary }}>{label}</Text>
      <ThemeToggle activeColor={theme.accentPrimary} inactiveColor={theme.borderDefault} onValueChange={onValueChange} value={value} />
    </View>
  );
}

function CategoryGenderToggleRow({
  ageCategory,
  categoryLabel,
  config,
  modality,
  onToggleCategory,
  onToggleGender,
  theme,
}: {
  ageCategory: TeamSquadAgeCategory;
  categoryLabel: string;
  config: ModalitySquadConfig;
  modality: SportModality;
  onToggleCategory: (modality: SportModality, ageCategory: TeamSquadAgeCategory, value: boolean) => void;
  onToggleGender: (
    modality: SportModality,
    ageCategory: TeamSquadAgeCategory,
    genderCategory: TeamSquadGenderCategory,
    value: boolean,
  ) => void;
  theme: TeamExperienceTheme;
}) {
  const selectedGenders = config.categories[ageCategory] ?? [];
  const isCategoryActive = selectedGenders.length > 0;
  const isMaleActive = selectedGenders.includes('MALE');
  const isFemaleActive = selectedGenders.includes('FEMALE');

  return (
    <View
      className="gap-3 rounded-lg border p-3"
      style={{ backgroundColor: isCategoryActive ? theme.surfaceBase : 'transparent', borderColor: theme.borderDefault }}
      {...hookProps(`team-settings-category-gender-row-${modality.toLowerCase()}-${ageCategory.toLowerCase()}`)}
    >
      <View className="flex-row items-center justify-between gap-3">
        <Text className="min-w-0 flex-1 font-slab text-2xl leading-7 uppercase" style={{ color: theme.textPrimary }}>
          {categoryLabel}
        </Text>
        <ThemeToggle
          activeColor={theme.accentPrimary}
          inactiveColor={theme.borderDefault}
          onValueChange={(value) => onToggleCategory(modality, ageCategory, value)}
          value={isCategoryActive}
        />
      </View>

      {isCategoryActive ? (
        <View className="flex-row gap-3 border-t pt-3" style={{ borderColor: `${theme.borderDefault}80` }}>
          {MODALITY_CATEGORY_GENDER_OPTIONS.map((option) => {
            const value = option.value;
            const isGenderActive = value === 'MALE' ? isMaleActive : isFemaleActive;

            const classNameGenre =
              value === 'MALE'
                ? 'min-w-0 flex-1 flex-row items-center justify-start gap-3'
                : 'min-w-0 flex-1 flex-row items-center justify-end gap-3';
            return (
              <View className={classNameGenre} key={value}>
                <Text className="min-w-0 text-lg leading-6" style={{ color: theme.textPrimary }} numberOfLines={1}>
                  {value === 'MALE' ? 'Masculino' : 'Feminino'}
                </Text>
                <ThemeToggle
                  activeColor={theme.accentPrimary}
                  inactiveColor={theme.borderDefault}
                  onValueChange={(nextValue) => onToggleGender(modality, ageCategory, value, nextValue)}
                  value={isGenderActive}
                />
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function AddCircleButton({
  disabled = false,
  hookId,
  onPress,
  theme,
}: {
  disabled?: boolean;
  hookId: string;
  onPress: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="h-9 w-9 items-center justify-center rounded-full"
      disabled={disabled}
      onPress={onPress}
      style={{ backgroundColor: theme.accentPrimary, opacity: disabled ? 0.55 : 1 }}
      {...hookProps(hookId)}
    >
      <Ionicons color={theme.accentOnPrimary} name="add" size={22} />
    </Pressable>
  );
}

function SmallActionButton({
  hookId,
  label,
  onPress,
  theme,
  variant,
}: {
  hookId: string;
  label: string;
  onPress: () => void;
  theme: TeamExperienceTheme;
  variant: 'ghost' | 'primary' | 'secondary';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[42px] items-center justify-center rounded-lg px-2 py-2"
      onPress={onPress}
      style={{
        backgroundColor: variant === 'primary' ? theme.accentPrimary : variant === 'secondary' ? theme.surfaceCard : 'transparent',
        borderColor: variant === 'primary' ? theme.accentPrimary : theme.borderDefault,
        borderWidth: 1,
      }}
      {...hookProps(hookId)}
    >
      <Text
        className="text-base font-bold leading-[18px]"
        style={{ color: variant === 'primary' ? theme.accentOnPrimary : theme.textPrimary }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function SquadOptionChip({
  hookId,
  isSelected,
  label,
  onPress,
  theme,
}: {
  hookId: string;
  isSelected: boolean;
  label: string;
  onPress: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="rounded-full border px-4 py-2"
      onPress={onPress}
      style={{
        backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceBase,
        borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
      }}
      {...hookProps(hookId)}
    >
      <Text
        className="text-base font-bold leading-6"
        style={{ color: isSelected ? theme.accentOnPrimary : theme.textPrimary }}
        {...hookProps(`${hookId}-text`)}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function VenueActionButton({
  destructive = false,
  disabled = false,
  enabledIcon = false,
  hookId,
  iconType,
  label,
  onPress,
  theme,
}: {
  destructive?: boolean;
  disabled?: boolean;
  enabledIcon?: boolean;
  hookId?: string;
  iconType?: 'edit' | 'remove' | React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  theme: TeamExperienceTheme;
}) {
  const color = destructive ? '#FF7B7B' : theme.accentPrimary;
  const iconName = getVenueActionIconName(iconType);

  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[36px] min-w-[36px] items-center justify-center px-2"
      disabled={disabled}
      onPress={onPress}
      style={{ borderColor: color, opacity: disabled ? 0.55 : 1 }}
      {...(hookId ? hookProps(hookId) : {})}
    >
      {enabledIcon && iconName ? (
        <Ionicons color={color} name={iconName} size={20} classes="py-2" />
      ) : (
        <Text className="text-[0.85rem] font-bold leading-4" style={{ color }}>{label}</Text>
      )}
    </Pressable>
  );
}

function getVenueActionIconName(iconType?: 'edit' | 'remove' | React.ComponentProps<typeof Ionicons>['name']) {
  if (iconType === 'edit') {
    return 'create-outline';
  }

  if (iconType === 'remove') {
    return 'trash-outline';
  }

  return iconType;
}

function buildEmptyTeamContactDraft(): TeamContactDraft {
  return {
    contactEmail: '',
    contactPhone: '',
    displayName: '',
    id: null,
    personId: null,
    selectedAgeCategory: null,
    selectedGenderCategory: null,
    selectedModality: null,
    teamSquadIds: [],
    userId: null,
  };
}

function buildTeamContactDraftFromContact(contact: TeamContact, squads: TeamSquad[]): TeamContactDraft {
  const contactSquadIds = new Set(contact.squads.map((squad) => squad.id));
  const activeContactSquads = squads.filter((squad) => squad.status === 'ACTIVE' && contactSquadIds.has(squad.id));

  return {
    contactEmail: contact.contactEmail ?? '',
    contactPhone: formatContactPhone(contact.contactPhone),
    displayName: contact.displayName,
    id: contact.id,
    personId: contact.personId,
    selectedAgeCategory: null,
    selectedGenderCategory: null,
    selectedModality: null,
    teamSquadIds: activeContactSquads.length ? activeContactSquads.map((squad) => squad.id) : contact.squads.map((squad) => squad.id),
    userId: contact.userId,
  };
}

function buildTeamContactDraftContextLabels(draft: TeamContactDraft, squads: TeamSquad[]) {
  return buildTeamContactContextLabels(
    squads.filter((squad) => draft.teamSquadIds.includes(squad.id)),
    squads,
  );
}

function buildTeamContactContextLabels(contactSquads: TeamContactSquadLike[], allSquads: TeamContactSquadLike[]) {
  const activeAllSquads = allSquads.filter((squad) => !('status' in squad) || squad.status === 'ACTIVE');

  if (!contactSquads.length) {
    return ['Nenhum contexto'];
  }

  if (contactSquads.length === activeAllSquads.length) {
    return ['Todos os contextos'];
  }

  const labels: string[] = [];

  for (const modality of uniqueValues(contactSquads.map((squad) => squad.modality))) {
    const modalityContactSquads = contactSquads.filter((squad) => squad.modality === modality);
    const modalityAllSquads = activeAllSquads.filter((squad) => squad.modality === modality);

    if (sameSquadSet(modalityContactSquads, modalityAllSquads)) {
      labels.push(getModalityLabel(modality));
      continue;
    }

    for (const ageCategory of uniqueValues(modalityContactSquads.map((squad) => squad.age_category))) {
      const ageContactSquads = modalityContactSquads.filter((squad) => squad.age_category === ageCategory);
      const ageAllSquads = modalityAllSquads.filter((squad) => squad.age_category === ageCategory);

      if (sameSquadSet(ageContactSquads, ageAllSquads)) {
        labels.push(`${getModalityLabel(modality)} · ${getAgeCategoryLabel(ageCategory)}`);
        continue;
      }

      for (const squad of ageContactSquads) {
        labels.push(`${getModalityLabel(modality)} · ${getAgeCategoryLabel(squad.age_category)} · ${getGenderCategoryLabel(squad.gender_category)}`);
      }
    }
  }

  return labels;
}

function getTeamContactSquadLabel(squad: TeamSquad) {
  return squad.name || [
    getAgeCategoryLabel(squad.age_category),
    squad.gender_category === 'NOT_APPLICABLE' ? null : getGenderCategoryLabel(squad.gender_category),
  ].filter(Boolean).join(' ');
}

type TeamContactSquadLike = Pick<TeamSquad, 'age_category' | 'gender_category' | 'id' | 'modality'> & Partial<Pick<TeamSquad, 'status'>>;

function sameSquadSet(left: TeamContactSquadLike[], right: TeamContactSquadLike[]) {
  if (left.length !== right.length) {
    return false;
  }

  const rightIds = new Set(right.map((squad) => squad.id));
  return left.every((squad) => rightIds.has(squad.id));
}

function ColorPreview({
  hookId,
  onPress,
  theme,
  value,
}: {
  hookId?: string;
  onPress: () => void;
  theme: TeamExperienceTheme;
  value: string;
}) {
  const normalized = normalizeHexColor(value);

  return (
    <Pressable
      accessibilityRole="button"
      className="h-12 w-12 items-center justify-center overflow-hidden rounded-full"
      onPress={onPress}
      style={{ backgroundColor: normalized ?? theme.surfaceBase, borderColor: theme.borderDefault, borderWidth: 1 }}
      {...(hookId ? hookProps(hookId) : {})}
    >
      {!normalized ? <View className="h-[3px] w-[72px] -rotate-45 bg-[#D72638]" /> : null}
    </Pressable>
  );
}

function LayoutColorSelect({
  hookId,
  label,
  onChange,
  options,
  theme,
  value,
}: {
  hookId: string;
  label: string;
  onChange: (value: LayoutColorSource) => void;
  options: Record<LayoutColorSource, string>;
  theme: TeamExperienceTheme;
  value: LayoutColorSource;
}) {
  return (
    <View className="gap-2" {...hookProps(hookId)}>
      <Text className="font-slab text-[20px] leading-6 uppercase" style={{ color: theme.accentPrimary }}>{label}</Text>
      <View className="flex-row gap-3">
        {(['FIRST_COLOR', 'SECOND_COLOR', 'THIRD_COLOR'] as LayoutColorSource[]).map((option) => {
          const isSelected = option === value;
          return (
            <Pressable
              accessibilityRole="button"
              className="flex-1 rounded-lg p-3"
              key={option}
              onPress={() => onChange(option)}
              style={{
                backgroundColor: theme.surfaceBase,
                borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                borderWidth: 1,
              }}
            >
              <View className="mb-2 h-7 rounded-[12px]" style={{ backgroundColor: options[option] }} />
              <Text className="text-center text-[13px] leading-[18px]" style={{ color: isSelected ? theme.accentPrimary : theme.textPrimary }}>
                {getColorSourceLabel(option)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function ThemeTokenEditorRow({
  description,
  hookId,
  label,
  onPress,
  theme,
  value,
}: {
  description: string;
  hookId: string;
  label: string;
  onPress: () => void;
  theme: ThemeEditorDraft;
  value: string;
}) {
  const normalized = normalizeHexColor(value);

  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row items-start gap-3 rounded-xl p-4"
      onPress={onPress}
      style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault, borderWidth: 1 }}
      {...hookProps(hookId)}
    >
      <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: normalized ?? theme.surfaceCard, borderColor: theme.borderDefault, borderWidth: 1 }}>
        {!normalized ? <View className="h-[3px] w-[72px] -rotate-45 bg-[#D72638]" /> : null}
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-xl leading-6" style={{ color: theme.accentPrimary }}>
          {label}
        </Text>
        <Text className="text-sm leading-5" style={{ color: theme.textMuted }}>
          {description}
        </Text>
      </View>
    </Pressable>
  );
}

function buildInitialDraft(team: TeamSummary): TeamSettingsDraft {
  return {
    commentsEnabled: team.settings?.comments_enabled ?? true,
    crestUploadToken: '',
    defaultPublishTeamEvents: team.settings?.default_publish_team_events ?? false,
    displayName: createDisplayNameSuggestion(team.name),
    firstColor: team.colors.first_color ?? '',
    modalityFrameCounts: buildInitialModalityFrameCounts(team),
    modalities: normalizeTeamModalities(team.modalities),
    name: team.name,
    primaryVenueLabel: team.primary_venue_id
      ? 'Quadra principal ja vinculada ao time. Edicao detalhada entra no proximo passo.'
      : 'Nenhuma quadra principal definida ainda.',
    publicFeedEnabled: team.settings?.public_feed_enabled ?? true,
    reactionsEnabled: team.settings?.reactions_enabled ?? true,
    secondColor: team.colors.second_color ?? '',
    socialAccounts: {
      INSTAGRAM: { channelUrl: '', handle: '', lastValidatedAt: null, publishEnabled: false, status: 'PENDING' },
      TIKTOK: { channelUrl: '', handle: '', lastValidatedAt: null, publishEnabled: false, status: 'PENDING' },
      YOUTUBE: { channelUrl: '', handle: '', lastValidatedAt: null, publishEnabled: false, status: 'PENDING' },
    },
    textAccentColorSource: 'FIRST_COLOR',
    textSupportColorSource: 'THIRD_COLOR',
    thirdColor: team.colors.third_color ?? '',
    uiBackgroundColorSource: 'SECOND_COLOR',
  };
}

function buildInitialModalityFrameCounts(team: TeamSummary): ModalityFrameCounts {
  return normalizeTeamModalities(team.modalities).reduce<ModalityFrameCounts>((counts, modality) => {
    counts[modality] = normalizeModalityFrameCount(team.modality_frame_counts[modality]);
    return counts;
  }, {});
}

function normalizeModalityFrameCount(value?: number | null): ModalityFrameCount {
  return value === 2 ? 2 : 1;
}

function normalizeTeamModalities(modalities: Array<SportModality | string | null | undefined>): SportModality[] {
  const normalized = modalities
    .map((modality) => String(modality ?? '').trim().toUpperCase())
    .map((modality) => {
      if (modality === 'FUTSAL') {
        return 'FUTSAL';
      }

      if (modality === 'FIELD' || modality === 'CAMPO') {
        return 'FIELD';
      }

      if (modality === 'SOCIETY') {
        return 'SOCIETY';
      }

      return null;
    })
    .filter((modality): modality is SportModality => Boolean(modality));

  return Array.from(new Set(normalized));
}

function buildThemeEditorDraft(theme: TeamExperienceTheme): ThemeEditorDraft {
  return buildSharedThemeEditorDraft(theme);
}

function buildThemeOverrides(draft: ThemeEditorDraft, baseTheme: TeamExperienceTheme): TeamExperienceThemeOverrides | null {
  return buildSharedThemeOverrides(draft, baseTheme);
}

function isThemeEditorDraft(value: unknown): value is ThemeEditorDraft {
  return Boolean(
    value
      && typeof value === 'object'
      && 'surfaceBase' in value
      && 'surfaceCard' in value
      && 'accentPrimary' in value,
  );
}

function createDisplayNameSuggestion(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => (part.length <= 2 ? part.toUpperCase() : part))
    .join(' ');
}

function buildModalitySquadConfigs(
  modalities: SportModality[],
  squads: TeamSquad[],
): Partial<Record<SportModality, ModalitySquadConfig>> {
  return normalizeTeamModalities(modalities).reduce<Partial<Record<SportModality, ModalitySquadConfig>>>((configs, modality) => {
    const modalitySquads = squads.filter((squad) => squad.modality === modality);

    configs[modality] = modalitySquads.length
      ? buildModalitySquadConfigFromSquads(modalitySquads)
      : buildDefaultModalitySquadConfig();

    return configs;
  }, {});
}

function buildModalitySquadConfigFromSquads(squads: TeamSquad[]): ModalitySquadConfig {
  return squads.reduce<ModalitySquadConfig>((config, squad) => {
    const ageCategory = normalizeModalityConfigAgeCategory(squad.age_category);
    const genderCategory = normalizeModalityConfigGenderCategory(squad.gender_category);
    const currentGenders = config.categories[ageCategory] ?? [];

    config.categories[ageCategory] = uniqueValues([...currentGenders, genderCategory]);
    return config;
  }, { categories: {} });
}

function normalizeModalityConfigAgeCategory(ageCategory: TeamSquadAgeCategory): TeamSquadAgeCategory {
  return ageCategory === 'OPEN' ? 'ADULT' : ageCategory;
}

function normalizeModalityConfigGenderCategory(genderCategory: TeamSquadGenderCategory): TeamSquadGenderCategory {
  return genderCategory === 'NOT_APPLICABLE' || genderCategory === 'MIXED' ? 'MALE' : genderCategory;
}

function buildDefaultModalitySquadConfig(): ModalitySquadConfig {
  return {
    categories: {
      ADULT: ['MALE'],
    },
  };
}

function buildTeamSquadConfigurationPayloads(
  modalities: SportModality[],
  configs: Partial<Record<SportModality, ModalitySquadConfig>>,
): TeamSquadConfigurationPayload[] {
  return normalizeTeamModalities(modalities).map((modality) => {
    const config = configs[modality] ?? buildDefaultModalitySquadConfig();

    return {
      categories: getConfiguredAgeCategories(config).map((ageCategory) => ({
        ageCategory,
        genderCategories: config.categories[ageCategory] ?? [],
      })),
      modality,
    };
  });
}

function isModalityConfigured(config?: ModalitySquadConfig) {
  return getConfiguredAgeCategories(config).length > 0;
}

function getConfiguredAgeCategories(config?: ModalitySquadConfig): TeamSquadAgeCategory[] {
  if (!config) {
    return [];
  }

  return SQUAD_AGE_OPTIONS
    .map((option) => option.value)
    .filter((ageCategory) => (config.categories[ageCategory] ?? []).length > 0);
}

function getConfiguredCategoryGenderSummaries(config?: ModalitySquadConfig): Array<{
  ageCategory: TeamSquadAgeCategory;
  genderCategory: TeamSquadGenderCategory;
  label: string;
}> {
  if (!config) {
    return [];
  }

  return getConfiguredAgeCategories(config).flatMap((ageCategory) => {
    const selectedGenders = new Set(config.categories[ageCategory] ?? []);

    return MODALITY_CATEGORY_GENDER_OPTIONS
      .map((option) => option.value)
      .filter((genderCategory) => selectedGenders.has(genderCategory))
      .map((genderCategory) => ({
        ageCategory,
        genderCategory,
        label: `${getAgeCategoryLabel(ageCategory)} ${getGenderCategoryLabel(genderCategory)}`,
      }));
  });
}

function getConfiguredGenderCategories(config?: ModalitySquadConfig): TeamSquadGenderCategory[] {
  if (!config) {
    return [];
  }

  return uniqueValues(
    Object.values(config.categories)
      .flat()
      .filter((genderCategory): genderCategory is TeamSquadGenderCategory => Boolean(genderCategory)),
  );
}

function uniqueValues<TValue extends string>(values: TValue[]): TValue[] {
  return Array.from(new Set(values));
}

function buildEmptyVenueDraft(): TeamVenueDraft {
  return {
    addressDistrict: '',
    addressLine: '',
    addressNumber: '',
    id: null,
    name: '',
    postalCode: '',
    regionCity: '',
    regionState: '',
    regionZone: '',
  };
}

function mapVenueToDraft(venue: TeamVenue): TeamVenueDraft {
  return {
    addressDistrict: venue.address_district ?? '',
    addressLine: venue.address_line ?? '',
    addressNumber: venue.address_number ?? '',
    id: venue.id,
    name: venue.name,
    postalCode: venue.postal_code ?? '',
    regionCity: venue.region_city ?? '',
    regionState: venue.region_state ?? '',
    regionZone: venue.region_zone ?? '',
  };
}

function buildVenuePayload(draft: TeamVenueDraft): SaveTeamVenuePayload {
  return {
    addressDistrict: draft.addressDistrict,
    addressLine: draft.addressLine,
    addressNumber: draft.addressNumber,
    name: draft.name,
    postalCode: draft.postalCode,
    regionCity: draft.regionCity,
    regionState: draft.regionState,
    regionZone: draft.regionZone,
  };
}

function formatVenueAddress(venue: TeamVenue) {
  const address = [venue.address_line, venue.address_number].filter(Boolean).join(', ');
  const location = [venue.region_zone, venue.region_city, venue.region_state].filter(Boolean).join(' - ');

  return [address, location].filter(Boolean).join(' | ') || 'Sem endereco detalhado';
}

function getColorSourceLabel(source: LayoutColorSource) {
  if (source === 'FIRST_COLOR') {
    return 'Primeira cor';
  }

  if (source === 'SECOND_COLOR') {
    return 'Segunda cor';
  }

  return 'Terceira cor';
}

function getSocialStatusLabel(status: SocialConnectionStatus) {
  if (status === 'CONNECTED') {
    return 'Conectada';
  }

  if (status === 'EXPIRED') {
    return 'Conexao expirada';
  }

  if (status === 'ERROR') {
    return 'Falha de validação';
  }

  if (status === 'REVOKED') {
    return 'Desconectada';
  }

  return 'Conexao pendente';
}

function getSocialStatusColor(status: SocialConnectionStatus, theme: TeamExperienceTheme) {
  if (status === 'CONNECTED') {
    return '#65B45E';
  }

  if (status === 'EXPIRED') {
    return '#F2AD24';
  }

  if (status === 'ERROR') {
    return '#D72638';
  }

  if (status === 'REVOKED') {
    return theme.textMuted;
  }

  return theme.accentPrimary;
}

function formatValidationDate(value: string) {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return 'agora';
  }

  return parsed.toLocaleDateString('pt-BR');
}

function mergeSocialConnections(
  current: Record<SocialPlatform, SocialAccountDraft>,
  connections: TeamSocialConnection[],
) {
  const next = { ...current };

  for (const connection of connections) {
    next[connection.platform] = mapConnectionToDraft(connection);
  }

  return next;
}

function mapConnectionToDraft(connection: TeamSocialConnection): SocialAccountDraft {
  return {
    channelUrl: connection.channelUrl ?? '',
    handle: connection.handle ?? '',
    lastValidatedAt: connection.lastValidatedAt,
    publishEnabled: connection.publishEventsEnabled,
    status: connection.connectionStatus,
  };
}

function mapConnectionToDraftFromApi(connection: {
  channel_url: string | null;
  connection_status: SocialConnectionStatus;
  handle: string | null;
  last_validated_at: string | null;
  publish_events_enabled: boolean;
}): SocialAccountDraft {
  return {
    channelUrl: connection.channel_url ?? '',
    handle: connection.handle ?? '',
    lastValidatedAt: connection.last_validated_at,
    publishEnabled: connection.publish_events_enabled,
    status: connection.connection_status,
  };
}

function clearInstagramCallbackParams(url: URL) {
  if (typeof window === 'undefined') {
    return;
  }

  url.searchParams.delete('code');
  url.searchParams.delete('error');
  url.searchParams.delete('error_description');
  url.searchParams.delete('error_reason');
  url.searchParams.delete('state');
  window.history.replaceState({}, '', `${url.pathname}${url.search}`);
}
