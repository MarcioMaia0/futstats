import type { ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, Text, View } from 'react-native';
import { RemoteImage } from '../../../../components/media/RemoteImage';

import { AppView } from '../../../../components/layout/AppPrimitives';
import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import { ScheduledMatchSummary, type ScheduledMatchSummaryItem } from '../schedule/ScheduledMatchSummary';
import type { TeamSquad } from '../../services/teamService';
import { AGENDA_ITEMS, FEATURED_PLAYERS, hookProps, type IoniconName } from './teamProfileUtils';

type TeamProfileFeatureCardsProps = {
  canShowPreMatch?: boolean;
  configuredFrameCountForContext?: 1 | 2 | null;
  configuredSquads?: TeamSquad[];
  crestUri?: string | null;
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  nextMatchSummaryItem?: ScheduledMatchSummaryItem | null;
  onOpenSchedule?: () => void;
  onPreMatchPress?: () => void;
  teamName: string;
};

export function TeamProfileFeatureCards({
  canShowPreMatch = false,
  configuredFrameCountForContext = null,
  configuredSquads = [],
  crestUri,
  experienceTheme,
  isCompact,
  nextMatchSummaryItem = null,
  onOpenSchedule,
  onPreMatchPress,
  teamName,
}: TeamProfileFeatureCardsProps) {
  return (
    <AppView
      className="w-full"
      gap={16}
      grid={{ base: 1, md: 2 }}
      {...hookProps('team-profile-container-cards-grid')}
    >
      <AppView span={{ base: 1, md: 1}} {...hookProps('team-profile-container-grid-item-next-match')}>
        <NextMatchCard
          canShowPreMatch={canShowPreMatch}
          configuredFrameCountForContext={configuredFrameCountForContext}
          configuredSquads={configuredSquads}
          crestUri={crestUri}
          experienceTheme={experienceTheme}
          isCompact={isCompact}
          nextMatchSummaryItem={nextMatchSummaryItem}
          onOpenSchedule={onOpenSchedule}
          onPreMatchPress={onPreMatchPress}
          teamName={teamName}
        />
      </AppView>
      <AppView span={{ base: 1, md: 1}} {...hookProps('team-profile-container-grid-item-latest-post')}>
        <LatestPostCard crestUri={crestUri} experienceTheme={experienceTheme} isCompact={isCompact} teamName={teamName} />
      </AppView>
      <AppView span={{ base: 1, md: 1}} {...hookProps('team-profile-container-grid-item-featured-players')}>
        <FeaturedPlayersCard experienceTheme={experienceTheme} isCompact={isCompact} />
      </AppView>
      <AppView span={{ base: 1, md: 1}} {...hookProps('team-profile-container-grid-item-agenda')}>
        <AgendaCard experienceTheme={experienceTheme} isCompact={isCompact} onOpenSchedule={onOpenSchedule} />
      </AppView>
    </AppView>
  );
}

function NextMatchCard({
  canShowPreMatch,
  configuredFrameCountForContext,
  configuredSquads,
  crestUri,
  experienceTheme,
  isCompact,
  nextMatchSummaryItem,
  onOpenSchedule,
  onPreMatchPress,
  teamName,
}: {
  canShowPreMatch: boolean;
  configuredFrameCountForContext?: 1 | 2 | null;
  configuredSquads: TeamSquad[];
  crestUri?: string | null;
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  nextMatchSummaryItem?: ScheduledMatchSummaryItem | null;
  onOpenSchedule?: () => void;
  onPreMatchPress?: () => void;
  teamName: string;
}) {
  return (
    <FeatureCard
      actionLabel="Ver detalhes"
      actionStyle="primary"
      experienceTheme={experienceTheme}
      isCompact={isCompact}
      onActionPress={onOpenSchedule}
      title="Próximo jogo"
      titleIcon="trophy-outline"
      {...hookProps('team-profile-card-next-match')}
    >
      {nextMatchSummaryItem ? (
        <ScheduledMatchSummary
          context={{
            configuredFrameCountForContext,
            configuredModalities: configuredSquads.map((squad) => squad.modality),
            configuredSquads,
          }}
          display={{ attendance: false }}
          hookPrefix="team-profile-next-match-summary"
          item={nextMatchSummaryItem}
          matchupImageSize={108}
          theme={experienceTheme}
          variant="compact"
        />
      ) : (
        <View
          className="min-h-[168px] items-center justify-center rounded-lg px-4"
          style={{ backgroundColor: experienceTheme.surfaceBase }}
          {...hookProps('team-profile-card-next-match-empty')}
        >
          <Ionicons color={experienceTheme.accentPrimary} name="calendar-clear-outline" size={32} />
          <Text className="mt-2 text-center text-xl font-bold leading-6" style={{ color: experienceTheme.textPrimary }}>
            Nenhum jogo agendado
          </Text>
        </View>
      )}
      {canShowPreMatch ? (
        <Pressable
          accessibilityRole="button"
          className="min-h-12 flex-row items-center justify-center gap-[10px] rounded-lg px-[14px]"
          onPress={onPreMatchPress ?? onOpenSchedule}
          style={{ backgroundColor: experienceTheme.accentPrimary }}
          {...hookProps('team-profile-card-next-match-button-pre-match')}
        >
          <Ionicons color={experienceTheme.accentOnPrimary} name="play-circle-outline" size={18} />
          <Text className="text-[1.2rem] font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }}>
            Pré-jogo
          </Text>
        </Pressable>
      ) : null}
    </FeatureCard>
  );
}

function LatestPostCard({
  crestUri,
  experienceTheme,
  isCompact,
  teamName,
}: {
  crestUri?: string | null;
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  teamName: string;
}) {
  return (
    <FeatureCard
      experienceTheme={experienceTheme}
      isCompact={isCompact}
      title="Última publicação"
      titleIcon="megaphone-outline"
      {...hookProps('team-profile-card-latest-post')}
    >
      <View className="flex-row items-center gap-[10px]">
        <View
          className="h-[50px] w-[50px] items-center justify-center overflow-hidden rounded-full"
          style={{ borderColor: experienceTheme.accentPrimary, borderWidth: 1 }}
        >
          {crestUri ? (
            <RemoteImage displayHeight={50} displayWidth={50} resizeMode="contain" style={{ height: '100%', width: '100%' }} uri={crestUri} />
          ) : (
            <Ionicons color={experienceTheme.accentPrimary} name="shield-outline" size={16} />
          )}
        </View>
        <View className="flex-1">
          <Text className="text-lg font-bold leading-6" style={{ color: experienceTheme.textPrimary }}>
            {teamName}
          </Text>
          <Text className="text-base leading-4" style={{ color: experienceTheme.textMuted }}>
            Agora mesmo
          </Text>
        </View>
        <Ionicons color={experienceTheme.textMuted} name="ellipsis-vertical" size={14} />
      </View>

      <View className="h-[120px] overflow-hidden rounded-lg" style={{ backgroundColor: experienceTheme.surfaceBase }} />
      <Text className="text-base leading-5" style={{ color: experienceTheme.textPrimary }}>
        Sua primeira publicação do time aparece aqui. Use esse espaço para resultados, avisos e resenha.
      </Text>

      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-[6px]">
          <Ionicons color={experienceTheme.accentPrimary} name="heart-outline" size={24} />
          <Text className="text-base leading-3" style={{ color: experienceTheme.textPrimary }}>
            0
          </Text>
        </View>
        <View className="flex-row items-center gap-[6px]">
          <Ionicons color={experienceTheme.textPrimary} name="chatbubble-outline" size={24} />
          <Text className="text-base leading-3" style={{ color: experienceTheme.textPrimary }}>
            0
          </Text>
        </View>
        <Text className="text-xs leading-3" style={{ color: experienceTheme.textMuted }}>
          Ver todos
        </Text>
      </View>
    </FeatureCard>
  );
}

function FeaturedPlayersCard({
  experienceTheme,
  isCompact,
}: {
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
}) {
  return (
    <FeatureCard
      experienceTheme={experienceTheme}
      isCompact={isCompact}
      title="Elenco em destaque"
      titleIcon="person-add-outline"
      {...hookProps('team-profile-card-featured-players')}
    >
      <View className="flex-row items-center justify-end" />
      <View className="gap-3">
        {FEATURED_PLAYERS.map((player, index) => (
          <FeaturedPlayerRow experienceTheme={experienceTheme} index={index} key={player.name} player={player} />
        ))}
      </View>

      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          {[0, 1, 2, 3, 4].map((item) => (
            <View
              className="-mr-2 h-7 w-7 items-center justify-center rounded-full"
              key={item}
              style={{
                backgroundColor: experienceTheme.surfaceBase,
                borderColor: experienceTheme.accentPrimary,
                borderWidth: 1,
              }}
            >
              <Ionicons color={experienceTheme.accentPrimary} name="person-outline" size={10} />
            </View>
          ))}
        </View>
        <View className="h-[30px] w-[30px] items-center justify-center rounded-full" style={{ backgroundColor: experienceTheme.surfaceBase }}>
          <Text className="text-xs leading-3" style={{ color: experienceTheme.textPrimary }}>
            +5
          </Text>
        </View>
      </View>
    </FeatureCard>
  );
}

function FeaturedPlayerRow({
  experienceTheme,
  index,
  player,
}: {
  experienceTheme: TeamExperienceTheme;
  index: number;
  player: (typeof FEATURED_PLAYERS)[number];
}) {
  const isLast = index === FEATURED_PLAYERS.length - 1;

  return (
    <View
      className={isLast ? 'flex-row items-center gap-3 pb-0' : 'flex-row items-center gap-3 pb-3'}
      style={isLast ? undefined : { borderBottomColor: experienceTheme.borderDefault, borderBottomWidth: 1 }}
    >
      <View
        className="h-[52px] w-[52px] items-center justify-center rounded-full"
        style={{
          backgroundColor: experienceTheme.surfaceBase,
          borderColor: experienceTheme.accentPrimary,
          borderWidth: 1,
        }}
      >
        <Ionicons color={experienceTheme.accentPrimary} name="person-outline" size={18} />
      </View>

      <View className="flex-1 gap-[2px]">
        <View className="flex-row flex-wrap items-baseline gap-1">
          <Text className="font-slab text-xl leading-7 uppercase" style={{ color: experienceTheme.accentPrimary }}>
            {player.number}
          </Text>
          <Text className="text-xl font-bold leading-7" style={{ color: experienceTheme.textPrimary }}>
            {player.name}
          </Text>
        </View>
        <Text className="text-sm leading-[18px]" style={{ color: experienceTheme.textMuted }}>
          {player.role}
        </Text>
      </View>

      <View
        className="h-[42px] w-[42px] items-center justify-center rounded-[16px]"
        style={{ borderColor: experienceTheme.borderDefault, borderWidth: 1 }}
      >
        <Ionicons
          color={experienceTheme.accentPrimary}
          name={index === 0 ? 'trophy-outline' : index === 1 ? 'ribbon-outline' : 'hand-left-outline'}
          size={16}
        />
      </View>
    </View>
  );
}

function AgendaCard({
  experienceTheme,
  isCompact,
  onOpenSchedule,
}: {
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  onOpenSchedule?: () => void;
}) {
  return (
    <FeatureCard
      experienceTheme={experienceTheme}
      isCompact={isCompact}
      onActionPress={onOpenSchedule}
      title="Agenda"
      titleIcon="calendar-outline"
      {...hookProps('team-profile-card-agenda')}
    >
      <View className="gap-3">
        {AGENDA_ITEMS.map((item, index) => (
          <AgendaItem experienceTheme={experienceTheme} index={index} item={item} key={`${item.month}-${item.date}`} />
        ))}
      </View>
      <Pressable accessibilityRole="button" className="flex-row items-center justify-end" onPress={onOpenSchedule}>
        <Text className="text-xs leading-3" style={{ color: experienceTheme.textMuted }}>
          Ver agenda
        </Text>
      </Pressable>
    </FeatureCard>
  );
}

function AgendaItem({
  experienceTheme,
  index,
  item,
}: {
  experienceTheme: TeamExperienceTheme;
  index: number;
  item: (typeof AGENDA_ITEMS)[number];
}) {
  const isLast = index === AGENDA_ITEMS.length - 1;

  return (
    <View
      className={isLast ? 'flex-row items-center gap-3 pb-0' : 'flex-row items-center gap-3 pb-3'}
      style={isLast ? undefined : { borderBottomColor: experienceTheme.borderDefault, borderBottomWidth: 1 }}
    >
      <View className="h-16 w-[54px] items-center overflow-hidden rounded-lg" style={{ backgroundColor: experienceTheme.surfaceBase }}>
        <Text className="text-xs leading-5 bg-black/40 w-full text-center py-1 mb-1" style={{ color: experienceTheme.textMuted }}>
          {item.month}
        </Text>
        <Text className="font-slab text-3xl leading-4 uppercase" style={{ color: experienceTheme.textPrimary }}>
          {item.date}
        </Text>
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-lg font-bold leading-6" style={{ color: experienceTheme.textPrimary }}>
          {item.title}
        </Text>
        <Text className="text-xs leading-[18px]" style={{ color: experienceTheme.textMuted }}>
          {item.subtitle}
        </Text>
      </View>
      <View
        className="h-[10px] w-[10px] rounded-full"
        style={{ backgroundColor: index === 0 ? experienceTheme.accentPrimary : experienceTheme.textMuted }}
      />
    </View>
  );
}

function FeatureCard({
  actionLabel,
  actionStyle,
  children,
  experienceTheme,
  isCompact,
  onActionPress,
  title,
  titleIcon,
  ...props
}: {
  actionLabel?: string;
  actionStyle?: 'primary';
  children: ReactNode;
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  onActionPress?: () => void;
  title: string;
  titleIcon?: IoniconName;
  nativeID?: string;
  testID?: string;
}) {
  return (
    <View
      className={isCompact ? 'min-h-[252px] gap-4 rounded-xl p-[14px] h-full justify-between' : 'min-h-[286px] gap-[14px] rounded-xl p-[18px] h-full justify-between'}
      style={{
        backgroundColor: experienceTheme.surfaceCard,
        borderColor: experienceTheme.borderDefault,
        borderWidth: 1,
        width: '100%',
      }}
      {...props}
    >
      <View className="min-w-0 gap-4">
        <View className="min-w-0 flex-row gap-2 items-center">
          {titleIcon ? (
            <Ionicons
              color={experienceTheme.accentPrimary}
              name={titleIcon}
              size={isCompact ? 22 : 26}
              //style={{ marginTop: isCompact ? 2 : 4 }}
            />
          ) : null}
          <Text
            className={
              isCompact
                ? 'min-w-0 flex-1 flex-wrap font-slab text-3xl uppercase'
                : 'min-w-0 flex-1 flex-wrap font-slab text-[30px] uppercase'
            }
            style={{ color: experienceTheme.accentPrimary }}
          >
            {title}
          </Text>
        </View>
        {children}
      </View>
      {actionLabel && actionStyle === 'primary' ? (
        <Pressable
          accessibilityRole="button"
          className="min-h-12 flex-row items-center justify-center gap-[10px] rounded-lg px-[14px]"
          onPress={onActionPress}
          style={{ backgroundColor: experienceTheme.accentPrimary }}
        >
          <Text className="text-[1.2rem] font-bold leading-6" style={{ color: experienceTheme.accentOnPrimary }}>
            {actionLabel}
          </Text>
          <Ionicons color={experienceTheme.accentOnPrimary} name="chevron-forward" size={14} />
        </Pressable>
      ) : null}
    </View>
  );
}
