import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { PersonAvatarSummary } from '../../../components/person/PersonAvatarSummary';
import type { TeamExperienceTheme } from '../../../theme/teamExperienceTheme';
import {
  createPersonClaimRequest,
  searchPeopleAndPlayers,
  searchTeamsForPersonClaim,
  type PersonClaimTeamSearchResult,
  type PersonPlayerSearchResult,
} from '../services/personPlayerSearchService';

type PersonHistoryConsolidationPanelProps = {
  contentBottomPadding?: number;
  onBack?: () => void;
  theme: TeamExperienceTheme;
};

const MIN_QUERY_LENGTH = 2;

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function PersonHistoryConsolidationPanel({
  contentBottomPadding = 0,
  onBack,
  theme,
}: PersonHistoryConsolidationPanelProps) {
  const [teamQuery, setTeamQuery] = useState('');
  const [teamResults, setTeamResults] = useState<PersonClaimTeamSearchResult[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<PersonClaimTeamSearchResult | null>(null);
  const [isSearchingTeams, setIsSearchingTeams] = useState(false);
  const [personQuery, setPersonQuery] = useState('');
  const [personResults, setPersonResults] = useState<PersonPlayerSearchResult[]>([]);
  const [isSearchingPeople, setIsSearchingPeople] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<PersonPlayerSearchResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const trimmedTeamQuery = teamQuery.trim();
  const trimmedPersonQuery = personQuery.trim();

  useEffect(() => {
    let cancelled = false;

    if (!trimmedTeamQuery) {
      setTeamResults([]);
      setIsSearchingTeams(false);
      return () => {
        cancelled = true;
      };
    }

    if (trimmedTeamQuery.length < MIN_QUERY_LENGTH) {
      setTeamResults([]);
      setFeedbackMessage(`Digite pelo menos ${MIN_QUERY_LENGTH} caracteres para buscar um time.`);
      setIsSearchingTeams(false);
      return () => {
        cancelled = true;
      };
    }

    setIsSearchingTeams(true);
    setFeedbackMessage(null);

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const items = await searchTeamsForPersonClaim(trimmedTeamQuery);

          if (cancelled) {
            return;
          }

          setTeamResults(items);
          setFeedbackMessage(items.length ? null : 'Nenhum time encontrado. Tente outro nome.');
        } catch (error) {
          if (cancelled) {
            return;
          }

          console.warn('Could not search teams for person claim.', error);
          setTeamResults([]);
          setFeedbackMessage('Não foi possível buscar times agora.');
        } finally {
          if (!cancelled) {
            setIsSearchingTeams(false);
          }
        }
      })();
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedTeamQuery]);

  useEffect(() => {
    let cancelled = false;

    if (!selectedTeam || !trimmedPersonQuery) {
      setPersonResults([]);
      setIsSearchingPeople(false);
      return () => {
        cancelled = true;
      };
    }

    if (trimmedPersonQuery.length < MIN_QUERY_LENGTH) {
      setPersonResults([]);
      setFeedbackMessage(`Digite pelo menos ${MIN_QUERY_LENGTH} caracteres para buscar uma pessoa.`);
      setIsSearchingPeople(false);
      return () => {
        cancelled = true;
      };
    }

    setIsSearchingPeople(true);
    setFeedbackMessage(null);

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const items = await searchPeopleAndPlayers(trimmedPersonQuery, selectedTeam.id);
          const teamItems = items.filter((item) => item.teamMemberId);

          if (cancelled) {
            return;
          }

          setPersonResults(teamItems);
          setFeedbackMessage(teamItems.length ? null : 'Nenhuma pessoa encontrada nesse time.');
        } catch (error) {
          if (cancelled) {
            return;
          }

          console.warn('Could not search people for person claim.', error);
          setPersonResults([]);
          setFeedbackMessage('Não foi possível buscar pessoas agora.');
        } finally {
          if (!cancelled) {
            setIsSearchingPeople(false);
          }
        }
      })();
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedTeam, trimmedPersonQuery]);

  function handleSelectTeam(team: PersonClaimTeamSearchResult) {
    setSelectedTeam(team);
    setTeamQuery(team.name);
    setTeamResults([]);
    setPersonQuery('');
    setPersonResults([]);
    setFeedbackMessage(null);
  }

  function handleClearSelectedTeam() {
    setSelectedTeam(null);
    setPersonQuery('');
    setPersonResults([]);
    setSelectedPerson(null);
    setFeedbackMessage(null);
  }

  async function handleConfirmPersonClaim() {
    if (!selectedPerson) {
      return;
    }

    try {
      setIsSubmitting(true);
      setFeedbackMessage(null);

      const response = await createPersonClaimRequest(selectedPerson);
      const routingLabel = response.sentTo === 'PRESIDENT' ? 'presidência' : 'diretoria';

      setSelectedPerson(null);
      setFeedbackMessage(`Solicitação de consolidação enviada para a ${routingLabel} do time.`);
    } catch (error) {
      console.warn('Could not create person claim request.', error);
      setFeedbackMessage(resolveClaimRequestErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ gap: 16, paddingBottom: contentBottomPadding, paddingHorizontal: 16 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        {...hookProps('person-history-consolidation-container-scroll')}
      >
        {onBack ? (
          <View className="flex-row items-center justify-between gap-3" {...hookProps('person-history-consolidation-container-header')}>
            <Text className="font-slab text-3xl uppercase leading-8" style={{ color: theme.accentPrimary }}>
              Consolidar histórico
            </Text>
            <Pressable
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-lg"
              onPress={onBack}
              style={{ backgroundColor: theme.surfaceCard }}
              {...hookProps('person-history-consolidation-button-back')}
            >
              <Ionicons color={theme.accentPrimary} name="arrow-back" size={20} />
            </Pressable>
          </View>
        ) : null}

        <View
          className="gap-3 rounded-xl border p-4"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps('person-history-consolidation-card-intro')}
        >
          <Text className="font-slab text-3xl uppercase leading-7" style={{ color: theme.accentPrimary }}>
            Solicitar consolidação
          </Text>
          <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
            Busque o time, selecione uma pessoa cadastrada nele e envie uma solicitação para consolidar esse histórico ao seu perfil.
          </Text>
        </View>

        <View
          className="gap-3 rounded-xl border p-4"
          style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          {...hookProps('person-history-consolidation-card-team-search')}
        >
          <Text className="font-slab text-3xl uppercase leading-7" style={{ color: theme.accentPrimary }}>
            Time
          </Text>
          <SearchInput
            editable={!selectedTeam}
            hookId="person-history-consolidation-input-team"
            onChangeText={setTeamQuery}
            onClear={selectedTeam ? handleClearSelectedTeam : teamQuery ? () => setTeamQuery('') : undefined}
            placeholder="Digite o nome do time"
            theme={theme}
            value={teamQuery}
          />

          {isSearchingTeams ? <MessageCard message="Buscando times..." theme={theme} /> : null}
          {!selectedTeam && teamResults.length ? (
            <View className="gap-2" {...hookProps('person-history-consolidation-container-team-results')}>
              {teamResults.map((team) => (
                <TeamResultRow key={team.id} onPress={() => handleSelectTeam(team)} team={team} theme={theme} />
              ))}
            </View>
          ) : null}
        </View>

        {selectedTeam ? (
          <View
            className="gap-3 rounded-xl border p-4"
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
            {...hookProps('person-history-consolidation-card-person-search')}
          >
            <Text className="font-slab text-3xl uppercase leading-7" style={{ color: theme.accentPrimary }}>
              Pessoa no time
            </Text>
            <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
              A busca inclui atletas, comissão, diretoria e presidência, com ou sem usuário vinculado.
            </Text>
            <SearchInput
              hookId="person-history-consolidation-input-person"
              onChangeText={setPersonQuery}
              onClear={personQuery ? () => setPersonQuery('') : undefined}
              placeholder="Digite nome ou apelido"
              theme={theme}
              value={personQuery}
            />

            {isSearchingPeople ? <MessageCard message="Buscando pessoas..." theme={theme} /> : null}
            {!isSearchingPeople && personResults.length ? (
              <View className="gap-2" {...hookProps('person-history-consolidation-container-person-results')}>
                {personResults.map((person) => (
                  <PersonResultRow key={person.personId} onPress={() => setSelectedPerson(person)} person={person} theme={theme} />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {feedbackMessage ? <MessageCard message={feedbackMessage} theme={theme} /> : null}
      </ScrollView>

      <Modal animationType="fade" onRequestClose={() => setSelectedPerson(null)} transparent visible={Boolean(selectedPerson)}>
        <View className="flex-1 justify-center bg-black/70 px-5" {...hookProps('person-history-consolidation-modal-overlay')}>
          <View
            className="gap-4 rounded-xl border p-4"
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
            {...hookProps('person-history-consolidation-modal-card-confirm')}
          >
            <Text className="font-slab text-3xl uppercase" style={{ color: theme.accentPrimary }}>
              Solicitar consolidação
            </Text>
            <Text className="text-base leading-6" style={{ color: theme.textPrimary }}>
              Criar solicitação para consolidação de histórico com "{selectedPerson?.displayName ?? 'essa pessoa'}"?
            </Text>
            <View className="flex-row gap-3 mt-2">
              <Pressable
                accessibilityRole="button"
                className="min-h-[48px] flex-1 items-center justify-center rounded-lg border px-4"
                disabled={isSubmitting}
                onPress={() => setSelectedPerson(null)}
                style={{ borderColor: theme.borderDefault, opacity: isSubmitting ? 0.6 : 1 }}
                {...hookProps('person-history-consolidation-modal-button-cancel')}
              >
                <Text className="text-xl font-bold leading-5" style={{ color: theme.textPrimary }}>
                  Cancelar
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                className="min-h-[48px] flex-1 flex-row items-center justify-center gap-2 rounded-lg px-4"
                disabled={isSubmitting}
                onPress={() => void handleConfirmPersonClaim()}
                style={{ backgroundColor: theme.accentPrimary, opacity: isSubmitting ? 0.6 : 1 }}
                {...hookProps('person-history-consolidation-modal-button-confirm')}
              >
                <Ionicons color={theme.accentOnPrimary} name="checkmark-outline" size={18} />
                <Text className="text-xl font-bold leading-5" style={{ color: theme.accentOnPrimary }}>
                  {isSubmitting ? 'Enviando...' : 'Confirmar'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

function SearchInput({
  editable = true,
  hookId,
  onChangeText,
  onClear,
  placeholder,
  theme,
  value,
}: {
  editable?: boolean;
  hookId: string;
  onChangeText: (value: string) => void;
  onClear?: () => void;
  placeholder: string;
  theme: TeamExperienceTheme;
  value: string;
}) {
  return (
    <View
      className="min-h-[50px] flex-row items-center gap-3 rounded-lg border px-3"
      style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault, opacity: editable ? 1 : 0.9 }}
      {...hookProps(`${hookId}-container`)}
    >
      <Ionicons color={theme.textMuted} name="search" size={18} />
      <TextInput
        autoCapitalize="words"
        autoCorrect={false}
        className="min-w-0 flex-1 py-3 text-lg leading-6"
        editable={editable}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        style={{ color: theme.textPrimary }}
        value={value}
        {...hookProps(hookId)}
      />
      {onClear ? (
        <Pressable accessibilityRole="button" onPress={onClear} {...hookProps(`${hookId}-button-clear`)}>
          <Ionicons color={theme.textMuted} name="close-circle" size={20} />
        </Pressable>
      ) : null}
    </View>
  );
}

function TeamResultRow({
  onPress,
  team,
  theme,
}: {
  onPress: () => void;
  team: PersonClaimTeamSearchResult;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="gap-1 rounded-lg border p-3"
      onPress={onPress}
      style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
      {...hookProps(`person-history-consolidation-team-result-${team.id}`)}
    >
      <Text className="font-slab text-xl uppercase leading-6" style={{ color: theme.accentPrimary }}>
        {team.name}
      </Text>
      <Text className="text-base leading-5" style={{ color: theme.textMuted }}>
        {team.locationLabel ?? 'Localidade não informada'}
      </Text>
    </Pressable>
  );
}

function PersonResultRow({
  onPress,
  person,
  theme,
}: {
  onPress: () => void;
  person: PersonPlayerSearchResult;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="gap-3 rounded-lg border p-3"
      onPress={onPress}
      style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault }}
      {...hookProps(`person-history-consolidation-person-result-${person.personId}`)}
    >
      <PersonAvatarSummary
        avatarBorderColor={theme.surfaceCard}
        avatarSize={70}
        avatarUrl={person.avatarUrl}
        fallbackIconName="person-outline"
        hookId={`person-history-consolidation-person-result-${person.personId}-summary`}
        name={person.displayName}
        nameClassName="font-slab text-3xl uppercase"
        nameColor={theme.accentPrimary}
        showNumber={false}
        showPositions={false}
        supportingText={person.fullName && person.fullName !== person.displayName ? person.fullName : getPersonStatusLabel(person)}
        supportingTextClassName="text-base leading-5"
        theme={theme}
      />
      <View className="flex-row flex-wrap gap-2" {...hookProps(`person-history-consolidation-person-result-${person.personId}-badges`)}>
        <ResultBadge label={person.playerId ? 'Atleta' : 'Pessoa'} theme={theme} />
        <ResultBadge label={person.hasLinkedUser ? 'Com usuário' : 'Operacional'} theme={theme} />
      </View>
    </Pressable>
  );
}

function MessageCard({ message, theme }: { message: string; theme: TeamExperienceTheme }) {
  return (
    <View className="rounded-xl border p-4" style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}>
      <Text className="text-base leading-6" style={{ color: theme.textMuted }}>
        {message}
      </Text>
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

function getPersonStatusLabel(person: PersonPlayerSearchResult) {
  if (person.teamPlayerId) {
    return 'Atleta do time';
  }

  return 'Integrante do time';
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

  return 'Não foi possível enviar a solicitação de consolidação agora.';
}
