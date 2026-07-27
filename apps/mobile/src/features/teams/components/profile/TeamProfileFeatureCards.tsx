import type { ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, Text, View } from 'react-native';

import { AngledImage } from '../../../../components/media/AngledImage';
import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import { AGENDA_ITEMS, FEATURED_PLAYERS, hookProps, type IoniconName } from './teamProfileUtils';

type TeamProfileFeatureCardsProps = {
  contentCardWidth: number | '100%';
  crestUri?: string | null;
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  teamName: string;
};

export function TeamProfileFeatureCards({
  contentCardWidth,
  crestUri,
  experienceTheme,
  isCompact,
  teamName,
}: TeamProfileFeatureCardsProps) {
  return (
    <View className="flex-row flex-wrap gap-4" {...hookProps('team-profile-container-cards-grid')}>
      <NextMatchCard
        contentCardWidth={contentCardWidth}
        crestUri={crestUri}
        experienceTheme={experienceTheme}
        isCompact={isCompact}
      />
      <LatestPostCard
        contentCardWidth={contentCardWidth}
        crestUri={crestUri}
        experienceTheme={experienceTheme}
        isCompact={isCompact}
        teamName={teamName}
      />
      <FeaturedPlayersCard contentCardWidth={contentCardWidth} experienceTheme={experienceTheme} isCompact={isCompact} />
      <AgendaCard contentCardWidth={contentCardWidth} experienceTheme={experienceTheme} isCompact={isCompact} />
    </View>
  );
}

function NextMatchCard({
  contentCardWidth,
  crestUri,
  experienceTheme,
  isCompact,
}: {
  contentCardWidth: number | '100%';
  crestUri?: string | null;
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
}) {
  return (
    <FeatureCard
      actionLabel="Ver detalhes"
      actionStyle="primary"
      contentCardWidth={contentCardWidth}
      experienceTheme={experienceTheme}
      isCompact={isCompact}
      title="Próximo jogo"
      titleIcon="trophy-outline"
      {...hookProps('team-profile-card-next-match')}
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-xs uppercase leading-4" style={{ color: experienceTheme.textMuted }}>
          Primeiro desafio
        </Text>
        <Text className="text-xs leading-4" style={{ color: experienceTheme.accentPrimary }}>
          A definir
        </Text>
      </View>

      <View className="flex-row items-center justify-between">
        <AngledImage
          backgroundColor={experienceTheme.surfaceBase}
          fallback={<Ionicons color={experienceTheme.accentPrimary} name="shield-outline" size={isCompact ? 100 : 120} />}
          height={isCompact ? 100 : 120}
          imageUri={crestUri}
          leftBorderColor={experienceTheme.accentPrimary}
          leftBorderWidth={isCompact ? 3 : 4}
          resizeMode="contain"
          rightBorderColor={experienceTheme.accentPrimary}
          rightBorderWidth={isCompact ? 3 : 4}
          skewDeg={9}
          testID="team-profile-card-next-match-home-crest"
          tiltDirection="left"
          width={isCompact ? 100 : 120}
        />
        <Text
          className={isCompact ? 'font-slab text-[28px] leading-[30px] uppercase' : 'font-slab text-[38px] leading-10 uppercase'}
          style={{ color: experienceTheme.textPrimary }}
        >
          X
        </Text>
        <AngledImage
          backgroundColor={experienceTheme.surfaceBase}
          fallback={<Ionicons color={experienceTheme.accentPrimary} name="shield-outline" size={isCompact ? 80 : 100} />}
          height={isCompact ? 100 : 120}
          leftBorderColor={experienceTheme.borderDefault}
          leftBorderWidth={isCompact ? 3 : 4}
          rightBorderColor={experienceTheme.borderDefault}
          rightBorderWidth={isCompact ? 3 : 4}
          skewDeg={9}
          testID="team-profile-card-next-match-away-crest"
          tiltDirection="right"
          width={isCompact ? 100 : 120}
        />
      </View>

      <View className="gap-2">
        <Text className="text-base leading-5" style={{ color: experienceTheme.textPrimary }}>
          Defina adversário, data e local para abrir a agenda do time.
        </Text>
      </View>
    </FeatureCard>
  );
}

function LatestPostCard({
  contentCardWidth,
  crestUri,
  experienceTheme,
  isCompact,
  teamName,
}: {
  contentCardWidth: number | '100%';
  crestUri?: string | null;
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  teamName: string;
}) {
  return (
    <FeatureCard
      contentCardWidth={contentCardWidth}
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
            <Image resizeMode="contain" source={{ uri: crestUri }} style={{ height: '100%', width: '100%' }} />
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
  contentCardWidth,
  experienceTheme,
  isCompact,
}: {
  contentCardWidth: number | '100%';
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
}) {
  return (
    <FeatureCard
      contentCardWidth={contentCardWidth}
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
  contentCardWidth,
  experienceTheme,
  isCompact,
}: {
  contentCardWidth: number | '100%';
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
}) {
  return (
    <FeatureCard
      contentCardWidth={contentCardWidth}
      experienceTheme={experienceTheme}
      isCompact={isCompact}
      title="Agenda"
      titleIcon="calendar-outline"
      {...hookProps('team-profile-card-agenda')}
    >
      <View className="gap-3">
        {AGENDA_ITEMS.map((item, index) => (
          <AgendaItem experienceTheme={experienceTheme} index={index} item={item} key={`${item.month}-${item.date}`} />
        ))}
      </View>
      <View className="flex-row items-center justify-end">
        <Text className="text-xs leading-3" style={{ color: experienceTheme.textMuted }}>
          Ver agenda
        </Text>
      </View>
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
  contentCardWidth,
  experienceTheme,
  isCompact,
  title,
  titleIcon,
  ...props
}: {
  actionLabel?: string;
  actionStyle?: 'primary';
  children: ReactNode;
  contentCardWidth: number | '100%';
  experienceTheme: TeamExperienceTheme;
  isCompact: boolean;
  title: string;
  titleIcon?: IoniconName;
  nativeID?: string;
  testID?: string;
}) {
  return (
    <View
      className={isCompact ? 'min-h-[252px] gap-[14px] rounded-xl p-[14px]' : 'min-h-[286px] gap-[14px] rounded-xl p-[18px]'}
      style={{
        backgroundColor: experienceTheme.surfaceCard,
        borderColor: experienceTheme.borderDefault,
        borderWidth: 1,
        width: contentCardWidth,
      }}
      {...props}
    >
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
      {actionLabel && actionStyle === 'primary' ? (
        <Pressable
          accessibilityRole="button"
          className="min-h-12 flex-row items-center justify-center gap-[10px] rounded-lg px-[14px]"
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
