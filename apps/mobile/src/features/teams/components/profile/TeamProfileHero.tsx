import { Ionicons } from '@expo/vector-icons';
import { Image, Text, View } from 'react-native';
import { RemoteImage } from '../../../../components/media/RemoteImage';

import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import type { TeamSummary } from '../../services/teamService';
import { hookProps } from './teamProfileUtils';

type TeamProfileHeroProps = {
  cityStateLabel: string;
  crestSize: number;
  crestUri?: string | null;
  experienceTheme: TeamExperienceTheme;
  foundedLabel: string | null;
  isCompact: boolean;
  locationClass: string;
  team: TeamSummary;
  titleClass: string;
  zoneLabel: string;
};

export function TeamProfileHero({
  cityStateLabel,
  crestSize,
  crestUri,
  experienceTheme,
  foundedLabel,
  isCompact,
  locationClass,
  team,
  titleClass,
  zoneLabel,
}: TeamProfileHeroProps) {
  return (
    <View className="w-full bg-black/50 pt-3" {...hookProps('team-profile-container-top-section')}>
      <View className="w-full self-center" {...hookProps('team-profile-container-top-section-inner')}>
        <View className="gap-2" {...hookProps('team-profile-container-hero-cluster')}>
          <View
            className={isCompact ? 'flex-row items-start gap-3 px-5 pb-4 pt-2' : 'flex-row items-start gap-4 px-5 pb-4 pt-2'}
            {...hookProps('team-profile-container-hero')}
          >
            <View className="justify-start" style={{ marginRight: 12, width: crestSize }} {...hookProps('team-profile-container-crest-column')}>
              <View
                className="items-center justify-center overflow-hidden rounded-full"
                style={{ backgroundColor: experienceTheme.surfaceCard, height: crestSize, width: crestSize }}
                {...hookProps('team-profile-container-crest-shell')}
              >
                {crestUri ? (
                  <RemoteImage
                    displayHeight={crestSize}
                    displayWidth={crestSize}
                    resizeMode="contain"
                    style={{ height: '100%', width: '100%' }}
                    uri={crestUri}
                    {...hookProps('team-profile-image-crest')}
                  />
                ) : (
                  <View className="flex-1 items-center justify-center" {...hookProps('team-profile-container-crest-fallback')}>
                    <Ionicons color={experienceTheme.accentPrimary} name="shield-outline" size={isCompact ? 72 : 88} />
                  </View>
                )}
              </View>
            </View>

            <View className="flex-1 gap-1" {...hookProps('team-profile-container-identity')}>
              <Text
                numberOfLines={2}
                className={`${titleClass} uppercase`}
                style={{ color: experienceTheme.accentPrimary }}
                {...hookProps('team-profile-text-team-name')}
              >
                {team.name}
              </Text>

              <View className="flex-row flex-wrap items-center gap-x-2" {...hookProps('team-profile-container-location')}>
                <Ionicons color={experienceTheme.textPrimary} name="location-outline" size={isCompact ? 14 : 16} />
                <Text className={locationClass} style={{ color: experienceTheme.textPrimary }}>
                  {cityStateLabel || 'Localidade em definição'}
                </Text>
                <Text className={locationClass} style={{ color: experienceTheme.textMuted }}>
                  •
                </Text>
                <Text className={locationClass} style={{ color: experienceTheme.textPrimary }}>
                  {zoneLabel}
                </Text>
              </View>

              {foundedLabel ? (
                <View className="flex-row flex-wrap gap-[10px]" {...hookProps('team-profile-container-meta-pills')}>
                  <View className="flex-row items-center gap-2" {...hookProps('team-profile-badge-founded')}>
                    <Ionicons color={experienceTheme.textMuted} name="trophy-outline" size={12} />
                    <Text className="text-[13px] font-normal leading-[18px]" style={{ color: experienceTheme.textMuted }}>
                      {foundedLabel}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
