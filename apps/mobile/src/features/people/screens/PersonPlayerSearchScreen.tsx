import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ThemedTextureBackground } from '../../../components/layout/ThemedTextureBackground';
import { BackCircleButton } from '../../../components/navigation/BackCircleButton';
import { AppBottomBar } from '../../../components/navigation/AppBottomBar';
import { PersonAvatarSummary } from '../../../components/person/PersonAvatarSummary';
import {
  resolveExperienceTheme,
  type TeamExperienceTheme,
  type TeamExperienceThemeOverrides,
  type UserThemePreferenceKey,
} from '../../../theme/teamExperienceTheme';
import type { TeamSummary } from '../../teams/services/teamService';
import {
  createPersonClaimRequest,
  searchPeopleAndPlayers,
  type PersonPlayerSearchResult,
} from '../services/personPlayerSearchService';

type PersonPlayerSearchScreenProps = {
  hasUnreadNotifications?: boolean;
  isProfileMenuOpen?: boolean;
  onBack?: () => void;
  onCloseProfileMenu?: () => void;
  onLogoutPress?: () => void;
  onOpenNotifications?: () => void;
  onOpenProfilePress?: () => void;
  onProfilePress?: () => void;
  onReturnHome?: () => void;
  preferredThemeKey?: UserThemePreferenceKey | null;
  profileAvatarUrl?: string | null;
  team?: TeamSummary | null;
  themeOverrides?: TeamExperienceThemeOverrides | null;
};

const MIN_QUERY_LENGTH = 2;

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function PersonPlayerSearchScreen({
  hasUnreadNotifications = false,
  isProfileMenuOpen = false,
  onBack,
  onCloseProfileMenu,
  onLogoutPress,
  onOpenNotifications,
  onOpenProfilePress,
  onProfilePress,
  onReturnHome,
  preferredThemeKey = null,
  profileAvatarUrl = null,
  team = null,
  themeOverrides = null,
}: PersonPlayerSearchScreenProps) {
  const experienceAppearance = useMemo(
    () =>
      resolveExperienceTheme({
        context: team ? 'team' : 'app',
        preferredThemeKey,
        teamOverrides: themeOverrides,
      }),
    [preferredThemeKey, team, themeOverrides],
  );
  const theme = experienceAppearance.theme;
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PersonPlayerSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [claimSubmittingPersonId, setClaimSubmittingPersonId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const trimmedQuery = query.trim();
  const hasTypedQuery = trimmedQuery.length > 0;

  useEffect(() => {
    let cancelled = false;

    if (!hasTypedQuery) {
      setResults([]);
      setFeedbackMessage(null);
      setIsSearching(false);
      return () => {
        cancelled = true;
      };
    }

    if (trimmedQuery.length < MIN_QUERY_LENGTH) {
      setResults([]);
      setFeedbackMessage(`Digite pelo menos ${MIN_QUERY_LENGTH} caracteres para buscar uma pessoa.`);
      setIsSearching(false);
      return () => {
        cancelled = true;
      };
    }

    setIsSearching(true);
    setFeedbackMessage(null);

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const items = await searchPeopleAndPlayers(trimmedQuery, team?.id);

          if (cancelled) {
            return;
          }

          setResults(items);
          setFeedbackMessage(items.length ? null : 'Nenhuma pessoa encontrada. Tente outro nome ou apelido.');
        } catch (error) {
          if (cancelled) {
            return;
          }

          console.warn('Could not search people and players.', error);
          setResults([]);
          setFeedbackMessage('Não foi possível buscar pessoas agora.');
        } finally {
          if (!cancelled) {
            setIsSearching(false);
          }
        }
      })();
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasTypedQuery, team?.id, trimmedQuery]);

  const localResults = results.filter((result) => result.scope === 'TEAM');
  const globalResults = results.filter((result) => result.scope === 'GLOBAL');

  async function handleCreateClaimRequest(result: PersonPlayerSearchResult) {
    try {
      setClaimSubmittingPersonId(result.personId);
      setFeedbackMessage(null);

      const response = await createPersonClaimRequest(result);
      const routingLabel = response.sentTo === 'PRESIDENT' ? 'presidência' : 'diretoria';

      setFeedbackMessage(`Solicitação enviada para a ${routingLabel} do time.`);
    } catch (error) {
      console.warn('Could not create person claim request.', error);
      setFeedbackMessage(resolveClaimRequestErrorMessage(error));
    } finally {
      setClaimSubmittingPersonId(null);
    }
  }

  return (
    <ThemedTextureBackground baseColor={theme.surfaceBase} mode={experienceAppearance.mode}>
      <View className="flex-1 bg-transparent" {...hookProps('person-player-search-container-main')}>
        <View className="flex-row items-center justify-between px-4 pb-4 pt-3" {...hookProps('person-player-search-container-header')}>
          <BackCircleButton onPress={onBack ?? onReturnHome} theme={theme} {...hookProps('person-player-search-button-back')} />
          <Text className="font-slab text-4xl uppercase leading-9" style={{ color: theme.accentPrimary }} {...hookProps('person-player-search-text-header')}>
            Buscar pessoas
          </Text>
          <View className="h-[42px] w-[42px]" />
        </View>

        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-4 px-4 pb-[120px]"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          {...hookProps('person-player-search-container-scroll')}
        >
          <View
            className="gap-4 rounded-xl border p-4"
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
            {...hookProps('person-player-search-card-form')}
          >
            <View className="gap-2" {...hookProps('person-player-search-container-copy')}>
              <Text className="font-slab text-2xl uppercase leading-7" style={{ color: theme.accentPrimary }} {...hookProps('person-player-search-text-title')}>
                Encontre atletas e integrantes
              </Text>
              <Text className="text-base leading-6" style={{ color: theme.textMuted }} {...hookProps('person-player-search-text-subtitle')}>
                Busque por nome ou apelido. Os resultados do time aparecem separados dos resultados globais.
              </Text>
            </View>

            <View
              className="min-h-[54px] flex-row items-center gap-3 rounded-lg border px-4"
              style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
              {...hookProps('person-player-search-container-input')}
            >
              <Ionicons color={theme.textMuted} name="search" size={20} />
              <TextInput
                autoCapitalize="words"
                autoCorrect={false}
                className="flex-1 py-3 text-lg leading-6"
                onChangeText={setQuery}
                placeholder="Digite nome ou apelido"
                placeholderTextColor={theme.textMuted}
                style={{ color: theme.textPrimary }}
                value={query}
                {...hookProps('person-player-search-input-query')}
              />
              {query.length ? (
                <Pressable accessibilityRole="button" onPress={() => setQuery('')} {...hookProps('person-player-search-button-clear-query')}>
                  <Ionicons color={theme.textMuted} name="close-circle" size={20} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {hasTypedQuery ? (
            <View className="gap-4" {...hookProps('person-player-search-container-results')}>
              {isSearching ? (
                <SearchMessageCard message="Buscando pessoas..." theme={theme} hookId="person-player-search-card-loading" />
              ) : null}

              {!isSearching && feedbackMessage ? (
                <SearchMessageCard message={feedbackMessage} theme={theme} hookId="person-player-search-card-feedback" />
              ) : null}

              {!isSearching && localResults.length ? (
                <SearchResultSection
                  claimSubmittingPersonId={claimSubmittingPersonId}
                  hookId="person-player-search-card-local-results"
                  onCreateClaimRequest={handleCreateClaimRequest}
                  results={localResults}
                  theme={theme}
                  title="Neste time"
                />
              ) : null}

              {!isSearching && globalResults.length ? (
                <SearchResultSection
                  claimSubmittingPersonId={claimSubmittingPersonId}
                  hookId="person-player-search-card-global-results"
                  results={globalResults}
                  theme={theme}
                  title="Outras pessoas"
                />
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        {team ? (
          <AppBottomBar
            activeKey="search"
            hasUnreadNotifications={hasUnreadNotifications}
            isProfileMenuOpen={isProfileMenuOpen}
            onCloseProfileMenu={onCloseProfileMenu}
            onHomePress={onReturnHome}
            onLogoutPress={onLogoutPress}
            onNotificationsPress={onOpenNotifications}
            onOpenProfilePress={onOpenProfilePress}
            onProfilePress={onProfilePress}
            profileAvatarUrl={profileAvatarUrl}
            theme={theme}
          />
        ) : null}
      </View>
    </ThemedTextureBackground>
  );
}

function SearchMessageCard({ hookId, message, theme }: { hookId: string; message: string; theme: TeamExperienceTheme }) {
  return (
    <View
      className="rounded-xl border p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps(hookId)}
    >
      <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
        {message}
      </Text>
    </View>
  );
}

function SearchResultSection({
  claimSubmittingPersonId,
  hookId,
  onCreateClaimRequest,
  results,
  theme,
  title,
}: {
  claimSubmittingPersonId?: string | null;
  hookId: string;
  onCreateClaimRequest?: (result: PersonPlayerSearchResult) => void;
  results: PersonPlayerSearchResult[];
  theme: TeamExperienceTheme;
  title: string;
}) {
  return (
    <View
      className="gap-3 rounded-xl border p-4"
      style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
      {...hookProps(hookId)}
    >
      <Text className="font-slab text-2xl uppercase leading-7" style={{ color: theme.accentPrimary }} {...hookProps(`${hookId}-title`)}>
        {title}
      </Text>
      <View className="gap-3" {...hookProps(`${hookId}-list`)}>
        {results.map((result) => (
          <SearchResultRow
            isClaimSubmitting={claimSubmittingPersonId === result.personId}
            key={result.personId}
            onCreateClaimRequest={onCreateClaimRequest}
            result={result}
            theme={theme}
          />
        ))}
      </View>
    </View>
  );
}

function SearchResultRow({
  isClaimSubmitting = false,
  onCreateClaimRequest,
  result,
  theme,
}: {
  isClaimSubmitting?: boolean;
  onCreateClaimRequest?: (result: PersonPlayerSearchResult) => void;
  result: PersonPlayerSearchResult;
  theme: TeamExperienceTheme;
}) {
  const statusLabel = getResultStatusLabel(result);
  const canRequestClaim = Boolean(onCreateClaimRequest && result.scope === 'TEAM' && result.isOperational && result.teamMemberId);

  return (
    <View
      className="gap-3 rounded-xl border p-3"
      style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
      {...hookProps(`person-player-search-result-${result.personId}`)}
    >
      <PersonAvatarSummary
        avatarBorderColor={theme.surfaceCard}
        avatarSize={56}
        avatarUrl={result.avatarUrl}
        fallbackIconName={result.playerId ? 'person-outline' : 'person-circle-outline'}
        hookId={`person-player-search-result-${result.personId}-summary`}
        name={result.displayName}
        nameClassName="font-slab text-2xl uppercase leading-6"
        nameColor={theme.accentPrimary}
        showNumber={false}
        showPositions={false}
        supportingText={statusLabel}
        supportingTextClassName="text-base leading-5"
        theme={theme}
      />

      {result.fullName && result.fullName !== result.displayName ? (
        <Text className="text-base leading-5" style={{ color: theme.textMuted }} {...hookProps(`person-player-search-result-${result.personId}-full-name`)}>
          {result.fullName}
        </Text>
      ) : null}

      <View className="flex-row flex-wrap gap-2" {...hookProps(`person-player-search-result-${result.personId}-badges`)}>
        <ResultBadge label={result.playerId ? 'Atleta' : 'Pessoa'} theme={theme} />
        <ResultBadge label={result.hasLinkedUser ? 'Com usuário' : 'Operacional'} theme={theme} />
        {result.isCurrentTeamMember ? <ResultBadge label="No time" theme={theme} /> : null}
      </View>

      {canRequestClaim ? (
        <Pressable
          accessibilityRole="button"
          className="min-h-[46px] flex-row items-center justify-center gap-2 rounded-lg px-4"
          disabled={isClaimSubmitting}
          onPress={() => onCreateClaimRequest?.(result)}
          style={{
            backgroundColor: theme.accentPrimary,
            opacity: isClaimSubmitting ? 0.5 : 1,
          }}
          {...hookProps(`person-player-search-button-claim-${result.personId}`)}
        >
          <Ionicons color={theme.accentOnPrimary} name="git-merge-outline" size={18} />
          <Text className="text-xl font-bold leading-6" style={{ color: theme.accentOnPrimary }}>
            {isClaimSubmitting ? 'Enviando...' : 'Solicitar histórico'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function ResultBadge({ label, theme }: { label: string; theme: TeamExperienceTheme }) {
  return (
    <Text
      className="rounded-full border px-2 py-1 text-base leading-5"
      style={{
        backgroundColor: `${theme.accentPrimary}18`,
        borderColor: `${theme.accentPrimary}90`,
        borderWidth: 1,
        color: theme.textPrimary,
      }}
    >
      {label}
    </Text>
  );
}

function getResultStatusLabel(result: PersonPlayerSearchResult) {
  if (result.isCurrentTeamMember && result.teamPlayerId) {
    return 'Atleta do time atual';
  }

  if (result.isCurrentTeamMember) {
    return 'Integrante do time atual';
  }

  if (result.playerId) {
    return 'Atleta global';
  }

  return 'Pessoa global';
}

function resolveClaimRequestErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? '');

  if (message.includes('duplicate') || message.includes('person_claim_requests_unique_pending')) {
    return 'Já existe uma solicitação pendente para esse histórico.';
  }

  if (message.includes('CANNOT_CLAIM_OWN_PERSON')) {
    return 'Você não pode solicitar o histórico do seu próprio perfil.';
  }

  if (message.includes('PERSON_CLAIM_APPROVER_NOT_FOUND')) {
    return 'Não encontramos um aprovador disponível para esse time.';
  }

  return 'Não foi possível enviar a solicitação de histórico agora.';
}
