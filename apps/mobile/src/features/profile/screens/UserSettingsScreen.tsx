import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { RemoteImage } from '../../../components/media/RemoteImage';

import { OptionSelectField } from '../../../components/inputs/OptionSelectField';
import { PublicationSettingsCard } from '../../../components/settings/PublicationSettingsCard';
import { ThemeToggle } from '../../../components/inputs/ThemeToggle';
import { useDashboardShell } from '../../../components/layout/useDashboardShell';
import { ImagePreviewCard } from '../../../components/media/ImagePreviewCard';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { AppBottomBar } from '../../../components/navigation/AppBottomBar';
import {
  AppThemeEditorModal,
  buildThemeEditorDraft,
  type AppThemeEditorDraft,
} from '../../../components/theme/AppThemeEditorModal';
import { PERSON_GENDER_OPTIONS, type PersonGender } from '../../../config/personGender';
import {
  checkUsernameAvailability,
  validateUsernameCandidate,
} from '../../auth/services/signUpService';
import { createTemporaryImageUpload } from '../../media/services/temporaryUploadService';
import {
  resolveExperienceTheme,
  type TeamExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import {
  getSocialPlatformIcon,
  getSocialPlatformLabel,
  TEAM_SOCIAL_PLATFORM_OPTIONS,
} from '../../teams/config/teamOptions';
import {
  searchTeamsForThemeCopy,
  type SocialPlatform,
  type TeamSummary,
  type TeamThemeCopySearchItem,
} from '../../teams/services/teamService';
import {
  fetchCurrentUserProfileSummary,
  saveCurrentUserProfileSettings,
  type UserProfileSummary,
} from '../services/userProfileService';

type UserSettingsScreenProps = {
  hasUnreadNotifications?: boolean;
  isProfileMenuOpen?: boolean;
  onBack?: () => void;
  onCloseProfileMenu?: () => void;
  onLogoutPress?: () => void;
  onOpenHistoryConsolidation?: () => void;
  onOpenMyRequests?: () => void;
  onOpenNotifications?: () => void;
  onOpenProfilePress?: () => void;
  onOpenSearch?: () => void;
  onProfileAvatarUrlChange?: (avatarUrl: string | null) => void;
  onUserThemeOverridesChange?: (overrides: TeamExperienceThemeOverrides | null, sourceTeamId?: string | null) => Promise<void> | void;
  onReturnHome?: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  profileAvatarUrl?: string | null;
  team?: TeamSummary | null;
  themeOverrides?: TeamExperienceThemeOverrides | null;
  userThemeOverrides?: TeamExperienceThemeOverrides | null;
};

type PublicationChannelId = 'APP' | SocialPlatform;

type IdentityDraft = {
  birthDate: string;
  email: string;
  fullName: string;
  gender: PersonGender | null;
  nickname: string;
  phone: string;
  username: string;
};

type SocialDraft = {
  channelUrl: string;
  handle: string;
  publishEnabled: boolean;
};

type SettingsInputHelperTone = 'danger' | 'default' | 'success';

const PUBLICATION_CHANNELS: Array<{
  icon: keyof typeof Ionicons.glyphMap;
  id: PublicationChannelId;
  label: string;
}> = [
  { id: 'APP', label: 'Futstats', icon: 'football-outline' },
  ...TEAM_SOCIAL_PLATFORM_OPTIONS.map((option) => ({
    id: option.platform,
    label: option.label,
    icon: option.icon,
  })),
];

const INITIAL_SOCIAL_DRAFT: SocialDraft = {
  channelUrl: '',
  handle: '',
  publishEnabled: false,
};

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function UserSettingsScreen({
  hasUnreadNotifications = false,
  isProfileMenuOpen = false,
  onBack,
  onCloseProfileMenu,
  onLogoutPress,
  onOpenHistoryConsolidation,
  onOpenMyRequests,
  onOpenNotifications,
  onOpenProfilePress,
  onOpenSearch,
  onProfileAvatarUrlChange,
  onUserThemeOverridesChange,
  onReturnHome,
  preferredThemeKey = null,
  profileAvatarUrl = null,
  userThemeOverrides = null,
}: UserSettingsScreenProps) {
  const { shellWidth } = useDashboardShell();
  const experienceAppearance = useMemo(
    () =>
      resolveExperienceTheme({
        context: userThemeOverrides ? 'team' : 'app',
        preferredThemeKey,
        teamOverrides: userThemeOverrides,
      }),
    [preferredThemeKey, userThemeOverrides],
  );
  const theme = experienceAppearance.theme;
  const appBaseTheme = useMemo(
    () =>
      resolveExperienceTheme({
        context: 'app',
        preferredThemeKey,
      }).theme,
    [preferredThemeKey],
  );
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);
  const [identityDraft, setIdentityDraft] = useState<IdentityDraft>(() => buildIdentityDraft(null));
  const [avatarPreviewUri, setAvatarPreviewUri] = useState<string | null>(null);
  const [avatarUploadToken, setAvatarUploadToken] = useState<string | null>(null);
  const [isAvatarUploading, setIsAvatarUploading] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isThemeEditorOpen, setIsThemeEditorOpen] = useState(false);
  const [themeEditorDraft, setThemeEditorDraft] = useState<AppThemeEditorDraft>(() => buildThemeEditorDraft(theme));
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isSavingTheme, setIsSavingTheme] = useState(false);
  const [isUsernameAvailable, setIsUsernameAvailable] = useState<boolean | null>(null);
  const [isUsernameLoading, setIsUsernameLoading] = useState(false);
  const [themeSourceTeamId, setThemeSourceTeamId] = useState<string | null>(null);
  const [selectedPublicationChannel, setSelectedPublicationChannel] = useState<PublicationChannelId>('APP');
  const [socialDrafts, setSocialDrafts] = useState<Record<PublicationChannelId, SocialDraft>>(() => buildInitialSocialDrafts());

  useEffect(() => {
    setThemeEditorDraft(buildThemeEditorDraft(theme));
  }, [theme]);

  useEffect(() => {
    let isActive = true;

    void (async () => {
      try {
        const nextProfile = await fetchCurrentUserProfileSummary();

        if (isActive) {
          setProfile(nextProfile);
          setIdentityDraft(buildIdentityDraft(nextProfile));
          setAvatarPreviewUri(null);
          setAvatarUploadToken(null);
        }
      } catch (error) {
        console.warn('Could not load user settings profile.', error);
        if (isActive) {
          setFeedbackMessage('Não foi possível carregar os dados do perfil agora.');
        }
      }
    })();

    return () => {
      isActive = false;
    };
  }, []);

  const currentUsername = useMemo(() => normalizeUsername(profile?.username ?? ''), [profile?.username]);
  const usernameValidation = useMemo(() => validateUsernameCandidate(identityDraft.username), [identityDraft.username]);
  const normalizedDraftUsername = usernameValidation.username;
  const isUsernameUnchanged = !!currentUsername && normalizedDraftUsername === currentUsername;
  const isUsernameValidForSave = usernameValidation.valid && (isUsernameUnchanged || isUsernameAvailable === true);
  const usernameHelperText = useMemo(() => {
    if (!identityDraft.username.trim()) {
      return 'Informe um @usuario público para seu perfil.';
    }

    if (isUsernameUnchanged) {
      return 'Esse é o @usuario atual.';
    }

    if (isUsernameLoading) {
      return 'Validando disponibilidade...';
    }

    if (!usernameValidation.valid) {
      if (usernameValidation.code === 'TOO_SHORT') {
        return 'O @usuario precisa ter pelo menos 3 caracteres.';
      }

      if (usernameValidation.code === 'TOO_LONG') {
        return 'O @usuario pode ter no máximo 20 caracteres.';
      }

      if (usernameValidation.code === 'RESERVED') {
        return 'Esse @usuario é reservado.';
      }

      return 'Use apenas letras minúsculas, números, _ e .';
    }

    if (isUsernameAvailable === false) {
      return 'Esse @usuario já está em uso.';
    }

    if (isUsernameAvailable === true) {
      return 'Esse @usuario está disponível.';
    }

    return 'Edite se quiser alterar seu @usuario.';
  }, [identityDraft.username, isUsernameAvailable, isUsernameLoading, isUsernameUnchanged, usernameValidation]);
  const usernameHelperTone =
    isUsernameUnchanged || isUsernameAvailable === true
      ? 'success'
      : isUsernameAvailable === false || (!usernameValidation.valid && !!identityDraft.username.trim())
        ? 'danger'
        : 'default';
  const canSaveProfileSettings = !isSavingProfile && !isAvatarUploading && isUsernameValidForSave;

  useEffect(() => {
    if (!identityDraft.username.trim() || isUsernameUnchanged) {
      setIsUsernameAvailable(isUsernameUnchanged ? true : null);
      setIsUsernameLoading(false);
      return;
    }

    if (!usernameValidation.valid) {
      setIsUsernameAvailable(false);
      setIsUsernameLoading(false);
      return;
    }

    let isActive = true;
    const timeoutId = setTimeout(async () => {
      setIsUsernameLoading(true);

      const result = await checkUsernameAvailability(usernameValidation.username);

      if (!isActive) {
        return;
      }

      setIsUsernameAvailable(result.available);
      setIsUsernameLoading(false);
    }, 300);

    return () => {
      isActive = false;
      clearTimeout(timeoutId);
    };
  }, [identityDraft.username, isUsernameUnchanged, usernameValidation]);

  function updateIdentityDraft(patch: Partial<IdentityDraft>) {
    setIdentityDraft((currentDraft) => ({ ...currentDraft, ...patch }));
  }

  function updateSocialDraft(channel: PublicationChannelId, patch: Partial<SocialDraft>) {
    setSocialDrafts((currentDrafts) => ({
      ...currentDrafts,
      [channel]: {
        ...currentDrafts[channel],
        ...patch,
      },
    }));
  }

  async function handlePickAvatarFromLibrary() {
    setFeedbackMessage(null);

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      setFeedbackMessage('Permissão para galeria não foi concedida.');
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

  async function handlePickAvatarFromCamera() {
    setFeedbackMessage(null);

    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (!permissionResult.granted) {
      setFeedbackMessage('Permissão para câmera não foi concedida.');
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

  async function handleTemporaryAvatarUpload(asset: ImagePicker.ImagePickerAsset, source: 'camera' | 'gallery') {
    if (!asset.base64 || !asset.mimeType) {
      setFeedbackMessage('Não foi possível preparar a imagem agora.');
      return;
    }

    setIsAvatarUploading(true);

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

      setAvatarPreviewUri(uploadResult.publicUrl);
      setAvatarUploadToken(uploadResult.uploadToken);
    } catch (error) {
      console.warn('Could not upload profile avatar preview.', error);
      setFeedbackMessage('Não foi possível preparar a foto agora.');
    } finally {
      setIsAvatarUploading(false);
    }
  }

  async function handleSaveProfileSettings() {
    setFeedbackMessage(null);

    if (!isUsernameValidForSave) {
      setFeedbackMessage('Revise o @usuario antes de salvar.');
      return;
    }

    setIsSavingProfile(true);

    try {
      const savedProfile = await saveCurrentUserProfileSettings({
        avatarUploadToken,
        birthDate: parseBirthDateInput(identityDraft.birthDate),
        contactPhone: onlyDigits(identityDraft.phone),
        fullName: identityDraft.fullName.trim(),
        gender: identityDraft.gender,
        nickname: identityDraft.nickname.trim(),
        username: normalizedDraftUsername,
      });

      setProfile(savedProfile);
      setIdentityDraft(buildIdentityDraft(savedProfile));
      setAvatarPreviewUri(null);
      setAvatarUploadToken(null);
      onProfileAvatarUrlChange?.(savedProfile.avatarUrl);
      setFeedbackMessage('Perfil salvo com sucesso.');
    } catch (error) {
      console.warn('Could not save user profile settings.', error);
      setFeedbackMessage(resolveProfileSaveErrorMessage(error));
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleApplyUserTheme(draft: AppThemeEditorDraft, overrides: TeamExperienceThemeOverrides | null) {
    setThemeEditorDraft(draft);
    setIsSavingTheme(true);

    try {
      await onUserThemeOverridesChange?.(overrides, themeSourceTeamId);
      setFeedbackMessage('Tema do usuário salvo com sucesso.');
      setIsThemeEditorOpen(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível salvar o tema do usuário agora.';
      setFeedbackMessage(message);
    } finally {
      setIsSavingTheme(false);
    }
  }

  return (
    <View className="flex-1" style={{ backgroundColor: theme.surfaceBase }}>
      <View className="flex-1 bg-transparent" {...hookProps('user-settings-container-main')}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ alignSelf: 'center', gap: 16, maxWidth: shellWidth, paddingBottom: 120, width: '100%' }}
          showsVerticalScrollIndicator={false}
          {...hookProps('user-settings-container-scroll')}
        >
          <View className="flex-row items-center justify-between pb-4 pt-3" {...hookProps('user-settings-container-header')}>
            <BackCircleButton onPress={onBack ?? onReturnHome} theme={theme} {...hookProps('user-settings-button-back')} />
            <Text className="font-slab text-4xl uppercase" style={{ color: theme.accentPrimary }} {...hookProps('user-settings-text-header')}>
              Configurações
            </Text>
            <View className="h-[42px] w-[42px]" />
          </View>

        
          <UserIdentityCard
            draft={identityDraft}
            onChangeDraft={updateIdentityDraft}
            onPickAvatarFromCamera={() => void handlePickAvatarFromCamera()}
            onPickAvatarFromLibrary={() => void handlePickAvatarFromLibrary()}
            profileAvatarUrl={avatarPreviewUri ?? profile?.avatarUrl ?? profileAvatarUrl}
            isAvatarUploading={isAvatarUploading}
            theme={theme}
            usernameHelperText={usernameHelperText}
            usernameHelperTone={usernameHelperTone}
          />

          <UserContactCard draft={identityDraft} onChangeDraft={updateIdentityDraft} theme={theme} />

          <SharedUserPublicationSettingsCard
            onChangeSocialDraft={updateSocialDraft}
            selectedChannel={selectedPublicationChannel}
            setSelectedChannel={setSelectedPublicationChannel}
            socialDrafts={socialDrafts}
            theme={theme}
          />

          <UserThemeSettingsCard onOpenThemeEditor={() => setIsThemeEditorOpen(true)} theme={theme} />

          <UserHistoryConsolidationsCard
            onOpenHistoryConsolidation={onOpenHistoryConsolidation}
            theme={theme}
          />

          <UserRequestsCard onOpenMyRequests={onOpenMyRequests} theme={theme} />

          <UserConnectionsCard theme={theme} />

          <PrimaryButton
            disabled={!canSaveProfileSettings}
            hookId="user-settings-button-save-profile"
            label={isSavingProfile ? 'Salvando...' : 'Salvar alterações'}
            onPress={() => void handleSaveProfileSettings()}
            theme={theme}
          />

          {/*{feedbackMessage ? (
            <Text className="rounded-lg px-3 py-2 text-base leading-5" style={{ backgroundColor: theme.surfaceCard, color: theme.textMuted }} {...hookProps('user-settings-text-feedback')}>
              {feedbackMessage}
            </Text>
          ) : null}*/}
        </ScrollView>

        <AppThemeEditorModal
          baseTheme={appBaseTheme}
          extraContent={
            <TeamThemeCopyPanel
              onCopyTheme={(teamId, teamTheme) => {
                const nextDraft = buildThemeEditorDraft({
                  ...appBaseTheme,
                  ...(teamTheme ?? {}),
                });
                setThemeSourceTeamId(teamId);
                setThemeEditorDraft(nextDraft);
                setFeedbackMessage('Tema do time copiado para o editor. Revise e aplique para usar.');
              }}
              theme={themeEditorDraft}
            />
          }
          hookId="user-settings-theme-editor"
          initialTheme={themeEditorDraft}
          isSaving={isSavingTheme}
          onApply={handleApplyUserTheme}
          onClose={() => setIsThemeEditorOpen(false)}
          onDraftChange={setThemeEditorDraft}
          shellWidth={shellWidth}
          title="Tema do usuário"
          visible={isThemeEditorOpen}
        />

        <AppBottomBar
          activeKey="profile"
          hasUnreadNotifications={hasUnreadNotifications}
          isProfileMenuOpen={isProfileMenuOpen}
          onCloseProfileMenu={onCloseProfileMenu}
          onHomePress={onReturnHome}
          onLogoutPress={onLogoutPress}
          onNotificationsPress={onOpenNotifications}
          onOpenProfilePress={onOpenProfilePress}
          onSearchPress={onOpenSearch}
          profileAvatarUrl={profileAvatarUrl}
          theme={theme}
        />
      </View>
    </View>
  );
}

function SettingsCard({
  children,
  hookId,
  subtitle,
  theme,
  title,
}: {
  children: ReactNode;
  hookId: string;
  subtitle?: string;
  theme: TeamExperienceTheme;
  title: string;
}) {
  return (
    <View
      className="gap-3 rounded-xl border p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps(hookId)}
    >
      <Text className="font-slab text-3xl uppercase leading-7" style={{ color: theme.accentPrimary }}>
        {title}
      </Text>
      {subtitle ? (
        <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
          {subtitle}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

function UserIdentityCard({
  draft,
  onChangeDraft,
  onPickAvatarFromCamera,
  onPickAvatarFromLibrary,
  profileAvatarUrl,
  isAvatarUploading,
  theme,
  usernameHelperText,
  usernameHelperTone,
}: {
  draft: IdentityDraft;
  isAvatarUploading: boolean;
  onChangeDraft: (patch: Partial<IdentityDraft>) => void;
  onPickAvatarFromCamera: () => void;
  onPickAvatarFromLibrary: () => void;
  profileAvatarUrl: string | null;
  theme: TeamExperienceTheme;
  usernameHelperText: string;
  usernameHelperTone: SettingsInputHelperTone;
}) {
  return (
    <SettingsCard hookId="user-settings-card-identity" subtitle="Atualize como você aparece no Futstats." theme={theme} title="Identidade">
      <ImagePreviewCard
        entityType="person"
        hookId="user-settings-avatar"
        imageUri={profileAvatarUrl}
        isUploading={isAvatarUploading}
        onPickFromCamera={onPickAvatarFromCamera}
        onPickFromLibrary={onPickAvatarFromLibrary}
        pickerDescription="Escolha como deseja selecionar a imagem do perfil."
        pickerTitle="Alterar foto"
        theme={theme}
        title="Toque para trocar ou reposicionar a foto"
      />

      <SettingsInputField
        hookId="user-settings-input-full-name"
        label="Nome completo"
        onChangeText={(value) => onChangeDraft({ fullName: value })}
        placeholder="Ex.: Marcio Maia"
        theme={theme}
        value={draft.fullName}
      />
      <SettingsInputField
        hookId="user-settings-input-nickname"
        label="Apelido"
        onChangeText={(value) => onChangeDraft({ nickname: value })}
        placeholder="Ex.: Marcinho"
        theme={theme}
        value={draft.nickname}
      />
      <SettingsInputField
        autoCapitalize="none"
        helperText={usernameHelperText}
        helperTone={usernameHelperTone}
        hookId="user-settings-input-username"
        label="Usuário"
        onChangeText={(value) => onChangeDraft({ username: value.toLowerCase() })}
        placeholder="@usuario"
        theme={theme}
        value={draft.username}
      />
      <OptionSelectField
        label="Gênero"
        modalTitle="Gênero da pessoa"
        onChange={(value) => onChangeDraft({ gender: value[0] ?? null })}
        options={PERSON_GENDER_OPTIONS}
        placeholder="Selecionar gênero"
        searchEnabled={false}
        selectionMode="single"
        theme={theme}
        value={draft.gender ? [draft.gender] : []}
        {...hookProps('user-settings-select-gender')}
      />
      <SettingsInputField
        hookId="user-settings-input-birth-date"
        label="Data de nascimento"
        onChangeText={(value) => onChangeDraft({ birthDate: formatBirthDateInput(value) })}
        placeholder="DD/MM/AAAA"
        theme={theme}
        value={draft.birthDate}
      />
    </SettingsCard>
  );
}

function UserContactCard({
  draft,
  onChangeDraft,
  theme,
}: {
  draft: IdentityDraft;
  onChangeDraft: (patch: Partial<IdentityDraft>) => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <SettingsCard hookId="user-settings-card-contact" subtitle="Dados usados para login, recuperação de acesso e solicitações." theme={theme} title="Contato">
      <SettingsInputField
        editable={false}
        hookId="user-settings-input-email"
        label="E-mail"
        onChangeText={(value) => onChangeDraft({ email: value })}
        placeholder="nome@email.com"
        theme={theme}
        value={draft.email}
      />
      <SettingsInputField
        hookId="user-settings-input-phone"
        keyboardType="phone-pad"
        label="Telefone"
        onChangeText={(value) => onChangeDraft({ phone: formatPhoneInput(value) })}
        placeholder="(11) 99999-9999"
        theme={theme}
        value={draft.phone}
      />
    </SettingsCard>
  );
}

function UserPublicationSettingsCard({
  onChangeSocialDraft,
  selectedChannel,
  setSelectedChannel,
  socialDrafts,
  theme,
}: {
  onChangeSocialDraft: (channel: PublicationChannelId, patch: Partial<SocialDraft>) => void;
  selectedChannel: PublicationChannelId;
  setSelectedChannel: (channel: PublicationChannelId) => void;
  socialDrafts: Record<PublicationChannelId, SocialDraft>;
  theme: TeamExperienceTheme;
}) {
  const selectedSocialChannel = selectedChannel === 'APP' ? null : selectedChannel as SocialPlatform;
  const selectedDraft = socialDrafts[selectedChannel];

  return (
    <SettingsCard hookId="user-settings-card-publishing" subtitle="Configure onde o conteúdo do usuário pode aparecer." theme={theme} title="Publicações">
      <View className="flex-row gap-1" {...hookProps('user-settings-container-publication-tabs')}>
        {PUBLICATION_CHANNELS.map((channel) => {
          const isActive = channel.id === selectedChannel;

          return (
            <Pressable
              accessibilityRole="button"
              className="min-h-[62px] flex-1 items-center justify-center rounded-lg border px-2 py-[10px]"
              key={channel.id}
              onPress={() => setSelectedChannel(channel.id)}
              style={{
                backgroundColor: theme.surfaceBase,
                borderColor: isActive ? theme.accentPrimary : theme.borderDefault,
              }}
              {...hookProps(`user-settings-button-publication-${channel.id.toLowerCase()}`)}
            >
              <View className="items-center justify-center gap-1.5">
                <Ionicons color={isActive ? theme.accentPrimary : theme.textMuted} name={channel.icon} size={28} />
                <Text className="text-center text-sm leading-5" numberOfLines={1} style={{ color: isActive ? theme.accentPrimary : theme.textMuted }}>
                  {channel.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View
        className="gap-3 rounded-lg border p-4"
        style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
        {...hookProps(`user-settings-card-publication-${selectedChannel.toLowerCase()}`)}
      >
        <View className="flex-row items-center gap-3">
          <Ionicons
            color={theme.accentPrimary}
            name={selectedSocialChannel ? getSocialPlatformIcon(selectedSocialChannel) : 'football-outline'}
            size={22}
          />
          <Text className="font-slab text-xl uppercase leading-6" style={{ color: theme.accentPrimary }}>
            {selectedSocialChannel ? getSocialPlatformLabel(selectedSocialChannel) : 'Futstats'}
          </Text>
        </View>

        {selectedChannel === 'APP' ? (
          <View className="gap-3">
            <StatusBadge hookId="user-settings-publication-app-status" label="Disponível no app" theme={theme} />
            <View className="flex-row items-center justify-between gap-3 opacity-60" {...hookProps('user-settings-toggle-publication-app-profile')}>
              <Text className="min-w-0 flex-1 text-base leading-6" style={{ color: theme.textPrimary }}>
                Permitir publicações no perfil
              </Text>
              <ThemeToggle
                activeColor={theme.accentPrimary}
                inactiveColor={theme.borderDefault}
                onValueChange={(value) => onChangeSocialDraft('APP', { publishEnabled: value })}
                value={selectedDraft.publishEnabled}
              />
            </View>
          </View>
        ) : selectedSocialChannel ? (
          <View className="gap-3">
            <SettingsInputField
              hookId={`user-settings-field-social-handle-${selectedChannel.toLowerCase()}`}
              label="Handle ou nome público"
              onChangeText={(value) => onChangeSocialDraft(selectedChannel, { handle: value })}
              placeholder={`Ex.: @seu${getSocialPlatformLabel(selectedSocialChannel).toLowerCase()}`}
              theme={theme}
              value={selectedDraft.handle}
            />
            <SettingsInputField
              hookId={`user-settings-field-social-url-${selectedChannel.toLowerCase()}`}
              label="URL pública"
              onChangeText={(value) => onChangeSocialDraft(selectedChannel, { channelUrl: value })}
              placeholder="https://..."
              theme={theme}
              value={selectedDraft.channelUrl}
            />
            <View className="gap-2" {...hookProps(`user-settings-container-social-${selectedChannel.toLowerCase()}-status`)}>
              <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
                Status da conexão
              </Text>
              <StatusBadge hookId={`user-settings-social-${selectedChannel.toLowerCase()}-status`} label="Conexão pendente" theme={theme} />
            </View>
            <View className="flex-row flex-wrap gap-2" {...hookProps(`user-settings-container-social-${selectedChannel.toLowerCase()}-actions`)}>
              <SmallActionButton disabled hookId={`user-settings-button-social-connect-${selectedChannel.toLowerCase()}`} label="Conectar conta" theme={theme} variant="primary" />
              <SmallActionButton disabled hookId={`user-settings-button-social-validate-${selectedChannel.toLowerCase()}`} label="Validar conexão" theme={theme} variant="secondary" />
              <SmallActionButton
                hookId={`user-settings-button-social-clear-${selectedChannel.toLowerCase()}`}
                label="Limpar"
                onPress={() => onChangeSocialDraft(selectedChannel, { channelUrl: '', handle: '', publishEnabled: false })}
                theme={theme}
                variant="ghost"
              />
            </View>
            <View className="flex-row items-center justify-between gap-3 opacity-60" {...hookProps(`user-settings-toggle-social-${selectedChannel.toLowerCase()}-publish`)}>
              <Text className="min-w-0 flex-1 text-base leading-6" style={{ color: theme.textPrimary }}>
                Publicar nesta rede
              </Text>
              <ThemeToggle
                activeColor={theme.accentPrimary}
                inactiveColor={theme.borderDefault}
                onValueChange={(value) => onChangeSocialDraft(selectedChannel, { publishEnabled: value })}
                value={selectedDraft.publishEnabled}
              />
            </View>
            <Text className="text-base leading-4" style={{ color: theme.textMuted }}>
              A conexão oficial e a publicação automática ficam disponíveis quando o serviço de redes do usuário for ativado.
            </Text>
          </View>
        ) : null}
      </View>
    </SettingsCard>
  );
}

function SharedUserPublicationSettingsCard({
  onChangeSocialDraft,
  selectedChannel,
  setSelectedChannel,
  socialDrafts,
  theme,
}: {
  onChangeSocialDraft: (channel: PublicationChannelId, patch: Partial<SocialDraft>) => void;
  selectedChannel: PublicationChannelId;
  setSelectedChannel: (channel: PublicationChannelId) => void;
  socialDrafts: Record<PublicationChannelId, SocialDraft>;
  theme: TeamExperienceTheme;
}) {
  const selectedSocialChannel = selectedChannel === 'APP' ? null : selectedChannel as SocialPlatform;
  const selectedDraft = socialDrafts[selectedChannel];

  return (
    <PublicationSettingsCard
      channels={PUBLICATION_CHANNELS}
      hookId="user-settings-card-publishing"
      onSelectChannel={setSelectedChannel}
      selectedChannel={selectedChannel}
      subtitle="Configure onde o conteúdo do usuário pode aparecer."
      theme={theme}
      title="Publicações"
      renderSelectedChannel={() => (
        <>
          <View className="flex-row items-center gap-3">
            <Ionicons
              color={theme.accentPrimary}
              name={selectedSocialChannel ? getSocialPlatformIcon(selectedSocialChannel) : 'football-outline'}
              size={22}
            />
            <Text className="font-slab text-xl uppercase leading-6" style={{ color: theme.accentPrimary }}>
              {selectedSocialChannel ? getSocialPlatformLabel(selectedSocialChannel) : 'Futstats'}
            </Text>
          </View>

          {selectedChannel === 'APP' ? (
            <View className="gap-3">
              <StatusBadge hookId="user-settings-publication-app-status" label="Disponível no app" theme={theme} />
              <View className="flex-row items-center justify-between gap-3 opacity-60" {...hookProps('user-settings-toggle-publication-app-profile')}>
                <Text className="min-w-0 flex-1 text-base leading-6" style={{ color: theme.textPrimary }}>
                  Permitir publicações no perfil
                </Text>
                <ThemeToggle
                  activeColor={theme.accentPrimary}
                  inactiveColor={theme.borderDefault}
                  onValueChange={(value) => onChangeSocialDraft('APP', { publishEnabled: value })}
                  value={selectedDraft.publishEnabled}
                />
              </View>
            </View>
          ) : selectedSocialChannel ? (
            <View className="gap-3">
              <SettingsInputField
                hookId={`user-settings-field-social-handle-${selectedChannel.toLowerCase()}`}
                label="Handle ou nome público"
                onChangeText={(value) => onChangeSocialDraft(selectedChannel, { handle: value })}
                placeholder={`Ex.: @seu${getSocialPlatformLabel(selectedSocialChannel).toLowerCase()}`}
                theme={theme}
                value={selectedDraft.handle}
              />
              <SettingsInputField
                hookId={`user-settings-field-social-url-${selectedChannel.toLowerCase()}`}
                label="URL pública"
                onChangeText={(value) => onChangeSocialDraft(selectedChannel, { channelUrl: value })}
                placeholder="https://..."
                theme={theme}
                value={selectedDraft.channelUrl}
              />
              <View className="gap-2" {...hookProps(`user-settings-container-social-${selectedChannel.toLowerCase()}-status`)}>
                <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
                  Status da conexão
                </Text>
                <StatusBadge hookId={`user-settings-social-${selectedChannel.toLowerCase()}-status`} label="Conexão pendente" theme={theme} />
              </View>
              <View className="flex-row flex-wrap gap-2" {...hookProps(`user-settings-container-social-${selectedChannel.toLowerCase()}-actions`)}>
                <SmallActionButton disabled hookId={`user-settings-button-social-connect-${selectedChannel.toLowerCase()}`} label="Conectar conta" theme={theme} variant="primary" />
                <SmallActionButton disabled hookId={`user-settings-button-social-validate-${selectedChannel.toLowerCase()}`} label="Validar conexão" theme={theme} variant="secondary" />
                <SmallActionButton
                  hookId={`user-settings-button-social-clear-${selectedChannel.toLowerCase()}`}
                  label="Limpar"
                  onPress={() => onChangeSocialDraft(selectedChannel, { channelUrl: '', handle: '', publishEnabled: false })}
                  theme={theme}
                  variant="ghost"
                />
              </View>
              <View className="flex-row items-center justify-between gap-3 opacity-60" {...hookProps(`user-settings-toggle-social-${selectedChannel.toLowerCase()}-publish`)}>
                <Text className="min-w-0 flex-1 text-base leading-6" style={{ color: theme.textPrimary }}>
                  Publicar nesta rede
                </Text>
                <ThemeToggle
                  activeColor={theme.accentPrimary}
                  inactiveColor={theme.borderDefault}
                  onValueChange={(value) => onChangeSocialDraft(selectedChannel, { publishEnabled: value })}
                  value={selectedDraft.publishEnabled}
                />
              </View>
              <Text className="text-base leading-4" style={{ color: theme.textMuted }}>
                A conexão oficial e a publicação automática ficam disponíveis quando o serviço de redes do usuário for ativado.
              </Text>
            </View>
          ) : null}
        </>
      )}
    />
  );
}

function UserThemeSettingsCard({ onOpenThemeEditor, theme }: { onOpenThemeEditor: () => void; theme: TeamExperienceTheme }) {
  return (
    <SettingsCard hookId="user-settings-card-theme" subtitle="Personalize o tema do perfil e configure fundo, cards, bordas e textos." theme={theme} title="Cores de tema">
      <PrimaryButton
        hookId="user-settings-button-theme-editor"
        label="Configurar tema do perfil"
        onPress={onOpenThemeEditor}
        theme={theme}
      />
    </SettingsCard>
  );
}

function UserHistoryConsolidationsCard({
  onOpenHistoryConsolidation,
  theme,
}: {
  onOpenHistoryConsolidation?: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <SettingsCard hookId="user-settings-card-history-consolidations" subtitle="Solicite vínculos com históricos cadastrados em times." theme={theme} title="Consolidações de histórico">
      <View className="gap-2">
        <PrimaryButton
          hookId="user-settings-button-history-consolidation"
          label="Solicitar consolidação"
          onPress={onOpenHistoryConsolidation}
          theme={theme}
        />
      </View>
    </SettingsCard>
  );
}

function UserRequestsCard({
  onOpenMyRequests,
  theme,
}: {
  onOpenMyRequests?: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <SettingsCard hookId="user-settings-card-my-requests" subtitle="Acompanhe pedidos enviados por você, como entrada em times, consolidações e futuras solicitações." theme={theme} title="Minhas solicitações">
      <SecondaryButton
        hookId="user-settings-button-my-requests"
        label="Ver solicitações"
        onPress={onOpenMyRequests}
        theme={theme}
      />
    </SettingsCard>
  );
}

function UserConnectionsCard({ theme }: { theme: TeamExperienceTheme }) {
  return (
    <SettingsCard hookId="user-settings-card-connections" subtitle="Acesse relações sociais vinculadas ao seu perfil." theme={theme} title="Seguidores e seguindo">
      <View className="flex-row gap-2">
        <SecondaryButton disabled hookId="user-settings-button-following" label="Seguindo" theme={theme} />
        <SecondaryButton disabled hookId="user-settings-button-followers" label="Seguidores" theme={theme} />
      </View>
      <Text className="text-base leading-4" style={{ color: theme.textMuted }}>
        Esse módulo será conectado ao sistema de seguidores.
      </Text>
    </SettingsCard>
  );
}

function SettingsInputField({
  autoCapitalize = 'sentences',
  editable = true,
  helperText,
  helperTone = 'default',
  hookId,
  keyboardType = 'default',
  label,
  onChangeText,
  placeholder,
  theme,
  value,
}: {
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  editable?: boolean;
  helperText?: string | null;
  helperTone?: SettingsInputHelperTone;
  hookId: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  label: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  theme: TeamExperienceTheme;
  value: string;
}) {
  const helperColor =
    helperTone === 'success'
      ? '#77D38B'
      : helperTone === 'danger'
        ? '#FF7B7B'
        : theme.textMuted;

  return (
    <View className="gap-2" {...hookProps(`${hookId}-container`)}>
      <Text className="text-lg font-bold leading-5" style={{ color: theme.accentPrimary }} {...hookProps(`${hookId}-label`)}>
        {label}
      </Text>
      <TextInput
        autoCapitalize={autoCapitalize}
        className="min-h-[50px] rounded-lg border px-3 text-base leading-6"
        editable={editable}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        style={{
          backgroundColor: theme.surfaceBase,
          borderColor: theme.borderDefault,
          color: editable ? theme.textPrimary : theme.textMuted,
          opacity: editable ? 1 : 0.78,
        }}
        value={value}
        {...hookProps(hookId)}
      />
      {helperText ? (
        <Text className="text-base leading-4" style={{ color: helperColor }} {...hookProps(`${hookId}-helper`)}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

function PrimaryButton({
  disabled = false,
  hookId,
  label,
  onPress,
  theme,
}: {
  disabled?: boolean;
  hookId: string;
  label: string;
  onPress?: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[50px] flex-1 items-center justify-center rounded-lg px-4"
      disabled={disabled || !onPress}
      onPress={onPress}
      style={{ backgroundColor: theme.accentPrimary, opacity: disabled ? 0.55 : 1 }}
      {...hookProps(hookId)}
    >
      <Text className="text-xl font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
        {label}
      </Text>
    </Pressable>
  );
}

function SecondaryButton({
  disabled = false,
  hookId,
  label,
  onPress,
  theme,
}: {
  disabled?: boolean;
  hookId: string;
  label: string;
  onPress?: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[50px] flex-1 items-center justify-center rounded-lg border px-4"
      disabled={disabled || !onPress}
      onPress={onPress}
      style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault, opacity: disabled ? 0.55 : 1 }}
      {...hookProps(hookId)}
    >
      <Text className="text-xl font-bold leading-6" style={{ color: theme.accentPrimary }}>
        {label}
      </Text>
    </Pressable>
  );
}

function SmallActionButton({
  disabled = false,
  hookId,
  label,
  onPress,
  theme,
  variant,
}: {
  disabled?: boolean;
  hookId: string;
  label: string;
  onPress?: () => void;
  theme: TeamExperienceTheme;
  variant: 'ghost' | 'primary' | 'secondary';
}) {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[40px] items-center justify-center rounded-lg border px-3"
      disabled={disabled || !onPress}
      onPress={onPress}
      style={{
        backgroundColor: isPrimary ? theme.accentPrimary : theme.surfaceBase,
        borderColor: isPrimary ? theme.accentPrimary : theme.borderDefault,
        opacity: disabled ? 0.55 : 1,
      }}
      {...hookProps(hookId)}
    >
      <Text className="text-base font-bold leading-5" style={{ color: isPrimary ? theme.accentOnPrimary : theme.accentPrimary }}>
        {label}
      </Text>
    </Pressable>
  );
}

function StatusBadge({ hookId, label, theme }: { hookId: string; label: string; theme: TeamExperienceTheme }) {
  return (
    <View className="self-start rounded-lg border px-3 py-2" style={{ borderColor: `${theme.accentPrimary}AA` }} {...hookProps(hookId)}>
      <Text className="text-base leading-5" style={{ color: theme.accentPrimary }}>
        {label}
      </Text>
    </View>
  );
}

function TeamThemeCopyPanel({
  onCopyTheme,
  theme,
}: {
  onCopyTheme: (teamId: string, theme: TeamExperienceThemeOverrides | null) => void;
  theme: TeamExperienceTheme;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TeamThemeCopySearchItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 2) {
      setResults([]);
      return;
    }

    let isActive = true;
    setIsSearching(true);

    searchTeamsForThemeCopy(trimmedQuery)
      .then((items) => {
        if (isActive) {
          setResults(items);
        }
      })
      .catch(() => {
        if (isActive) {
          setResults([]);
        }
      })
      .finally(() => {
        if (isActive) {
          setIsSearching(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [query]);

  return (
    <View className="gap-3 rounded-xl border p-3" style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }} {...hookProps('user-settings-theme-copy-card')}>
      <Text className="font-slab text-3xl uppercase px-2" style={{ color: theme.accentPrimary }}>
        Copiar tema de um time
      </Text>
      <View className="min-h-[48px] flex-row items-center gap-2 rounded-lg border px-2" style={{ borderColor: theme.borderDefault }}>
        <Ionicons color={theme.textMuted} name="search" size={18} />
        <TextInput
          className="min-w-0 flex-1 text-base leading-5"
          onChangeText={setQuery}
          placeholder="Buscar time"
          placeholderTextColor={theme.textMuted}
          style={{ color: theme.textPrimary }}
          value={query}
          {...hookProps('user-settings-theme-copy-input')}
        />
      </View>
      {isSearching ? (
        <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
          Buscando times...
        </Text>
      ) : null}
      {results.map((team) => (
        <Pressable
          accessibilityRole="button"
          className="flex-row items-center gap-3 rounded-lg border p-3"
          key={team.id}
          onPress={() => onCopyTheme(team.id, team.theme)}
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps(`user-settings-theme-copy-team-${team.id}`)}
        >
          <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: theme.surfaceBase }}>
            {team.crest_url ? (
              <RemoteImage displayHeight={40} displayWidth={40} resizeMode="cover" style={{ height: '100%', width: '100%' }} uri={team.crest_url} />
            ) : (
              <Ionicons color={theme.accentPrimary} name="shield-outline" size={20} />
            )}
          </View>
          <View className="min-w-0 flex-1">
            <Text className="font-slab text-xl uppercase leading-6" numberOfLines={1} style={{ color: theme.textPrimary }}>
              {team.name}
            </Text>
            {team.location_label ? (
              <Text className="text-sm leading-4" numberOfLines={1} style={{ color: theme.textMuted }}>
                {team.location_label}
              </Text>
            ) : null}
          </View>
          <Ionicons color={theme.accentPrimary} name="copy-outline" size={18} />
        </Pressable>
      ))}
      {query.trim().length >= 2 && !isSearching && !results.length ? (
        <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
          Nenhum time encontrado.
        </Text>
      ) : null}
    </View>
  );
}

function buildIdentityDraft(profile: UserProfileSummary | null): IdentityDraft {
  return {
    birthDate: formatDateFromIso(profile?.birthDate),
    email: profile?.email ?? '',
    fullName: profile?.fullName ?? '',
    gender: profile?.gender ?? null,
    nickname: profile?.nickname ?? '',
    phone: formatPhoneInput(profile?.contactPhone ?? ''),
    username: profile?.username ?? '',
  };
}

function buildInitialSocialDrafts(): Record<PublicationChannelId, SocialDraft> {
  return PUBLICATION_CHANNELS.reduce<Record<PublicationChannelId, SocialDraft>>((drafts, channel) => {
    drafts[channel.id] = { ...INITIAL_SOCIAL_DRAFT };
    return drafts;
  }, {} as Record<PublicationChannelId, SocialDraft>);
}

function formatBirthDateInput(value: string) {
  const digits = onlyDigits(value).slice(0, 8);
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);

  return [day, month, year].filter(Boolean).join('/');
}

function formatDateFromIso(value: string | null | undefined) {
  if (!value) {
    return '';
  }

  const [year, month, day] = value.split('-');

  if (!year || !month || !day) {
    return formatBirthDateInput(value);
  }

  return formatBirthDateInput(`${day}${month}${year}`);
}

function parseBirthDateInput(value: string) {
  const digits = onlyDigits(value);

  if (!digits) {
    return null;
  }

  if (digits.length !== 8) {
    throw new Error('INVALID_BIRTH_DATE_LENGTH');
  }

  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);
  const isoDate = `${year}-${month}-${day}`;
  const parsedDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.getUTCFullYear() !== Number(year) ||
    parsedDate.getUTCMonth() + 1 !== Number(month) ||
    parsedDate.getUTCDate() !== Number(day)
  ) {
    throw new Error('INVALID_BIRTH_DATE');
  }

  return isoDate;
}

function formatPhoneInput(value: string) {
  const digits = onlyDigits(value).slice(0, 11);
  const areaCode = digits.slice(0, 2);
  const firstPart = digits.slice(2, 7);
  const secondPart = digits.slice(7, 11);

  if (!areaCode) {
    return '';
  }

  if (areaCode.length < 2) {
    return `(${areaCode}`;
  }

  if (!firstPart) {
    return `(${areaCode})`;
  }

  return secondPart ? `(${areaCode})${firstPart}-${secondPart}` : `(${areaCode})${firstPart}`;
}

function onlyDigits(value: string) {
  return value.replace(/\D/g, '');
}

function normalizeUsername(value: string) {
  return validateUsernameCandidate(value).username;
}

function resolveProfileSaveErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : '';

  if (message.includes('INVALID_BIRTH_DATE') || message.includes('BIRTH_DATE_IN_FUTURE')) {
    return 'Informe uma data de nascimento válida.';
  }

  if (message.includes('USERNAME_ALREADY_TAKEN')) {
    return 'Esse usuário já está em uso.';
  }

  if (message.includes('USERNAME_TOO_SHORT')) {
    return 'O usuário precisa ter pelo menos 3 caracteres.';
  }

  if (message.includes('USERNAME_TOO_LONG')) {
    return 'O usuário pode ter no máximo 20 caracteres.';
  }

  if (message.includes('USERNAME_INVALID_FORMAT') || message.includes('USERNAME_RESERVED')) {
    return 'Informe um usuário válido.';
  }

  if (message.includes('PERSON_NAME_REQUIRED')) {
    return 'Informe pelo menos um nome ou apelido.';
  }

  return 'Não foi possível salvar o perfil agora.';
}
