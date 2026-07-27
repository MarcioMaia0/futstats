import type { ComponentProps } from 'react';

import type { Ionicons } from '@expo/vector-icons';

import type {
  SocialPlatform,
  SportModality,
  TeamSquadAgeCategory,
  TeamSquadGenderCategory,
} from '../services/teamService';

export type TeamOption<TValue extends string> = {
  label: string;
  shortLabel?: string;
  value: TValue;
};

export const SPORT_MODALITY_OPTIONS: Array<TeamOption<SportModality>> = [
  { label: 'Futsal', shortLabel: 'Futsal', value: 'FUTSAL' },
  { label: 'Campo', shortLabel: 'Campo', value: 'FIELD' },
  { label: 'Society', shortLabel: 'Society', value: 'SOCIETY' },
];

export const SPORT_MODALITIES = SPORT_MODALITY_OPTIONS.map((option) => option.value);

export const TEAM_SQUAD_AGE_CATEGORY_OPTIONS: Array<TeamOption<TeamSquadAgeCategory>> = [
  { label: 'Geral', shortLabel: 'Geral', value: 'OPEN' },
  { label: 'Adulto', shortLabel: 'Adulto', value: 'ADULT' },
  { label: 'Sub-20', shortLabel: 'S20', value: 'SUB_20' },
  { label: 'Sub-17', shortLabel: 'S17', value: 'SUB_17' },
  { label: 'Sub-15', shortLabel: 'S15', value: 'SUB_15' },
  { label: 'Sub-13', shortLabel: 'S13', value: 'SUB_13' },
  { label: 'Sub-12', shortLabel: 'S12', value: 'SUB_12' },
  { label: 'Sub-11', shortLabel: 'S11', value: 'SUB_11' },
  { label: 'Sub-10', shortLabel: 'S10', value: 'SUB_10' },
  { label: 'Sub-9', shortLabel: 'S9', value: 'SUB_09' },
  { label: 'Sub-7', shortLabel: 'S7', value: 'SUB_07' },
];

export const TEAM_SQUAD_CONFIG_AGE_CATEGORY_OPTIONS = TEAM_SQUAD_AGE_CATEGORY_OPTIONS.filter(
  (option) => option.value !== 'OPEN',
);

export const TEAM_SQUAD_GENDER_CATEGORY_OPTIONS: Array<TeamOption<TeamSquadGenderCategory>> = [
  { label: 'Não se aplica', shortLabel: 'Geral', value: 'NOT_APPLICABLE' },
  { label: 'Masculino', shortLabel: 'Masc.', value: 'MALE' },
  { label: 'Feminino', shortLabel: 'Fem.', value: 'FEMALE' },
  { label: 'Misto', shortLabel: 'Misto', value: 'MIXED' },
];

export const ATHLETE_SQUAD_GENDER_CATEGORY_OPTIONS = TEAM_SQUAD_GENDER_CATEGORY_OPTIONS.filter(
  (option) => option.value === 'MALE' || option.value === 'FEMALE',
);

export const TEAM_SOCIAL_PLATFORM_OPTIONS: Array<{
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  platform: SocialPlatform;
}> = [
  { label: 'Instagram', platform: 'INSTAGRAM', icon: 'logo-instagram' },
  { label: 'TikTok', platform: 'TIKTOK', icon: 'musical-notes-outline' },
  { label: 'YouTube', platform: 'YOUTUBE', icon: 'logo-youtube' },
];

export function getModalityLabel(modality: SportModality) {
  return SPORT_MODALITY_OPTIONS.find((option) => option.value === modality)?.label ?? modality;
}

export function getModalityShortLabel(modality: SportModality) {
  return SPORT_MODALITY_OPTIONS.find((option) => option.value === modality)?.shortLabel ?? getModalityLabel(modality);
}

export function getAgeCategoryLabel(ageCategory: TeamSquadAgeCategory) {
  return TEAM_SQUAD_AGE_CATEGORY_OPTIONS.find((option) => option.value === ageCategory)?.label ?? ageCategory;
}

export function getAgeCategoryShortLabel(ageCategory: TeamSquadAgeCategory) {
  return TEAM_SQUAD_AGE_CATEGORY_OPTIONS.find((option) => option.value === ageCategory)?.shortLabel ?? getAgeCategoryLabel(ageCategory);
}

export function getGenderCategoryLabel(genderCategory: TeamSquadGenderCategory) {
  return TEAM_SQUAD_GENDER_CATEGORY_OPTIONS.find((option) => option.value === genderCategory)?.label ?? genderCategory;
}

export function getGenderCategoryShortLabel(genderCategory: TeamSquadGenderCategory) {
  return TEAM_SQUAD_GENDER_CATEGORY_OPTIONS.find((option) => option.value === genderCategory)?.shortLabel ?? getGenderCategoryLabel(genderCategory);
}

export function getSocialPlatformLabel(platform: SocialPlatform) {
  return TEAM_SOCIAL_PLATFORM_OPTIONS.find((option) => option.platform === platform)?.label ?? platform;
}

export function getSocialPlatformIcon(platform: SocialPlatform): ComponentProps<typeof Ionicons>['name'] {
  return TEAM_SOCIAL_PLATFORM_OPTIONS.find((option) => option.platform === platform)?.icon ?? 'link-outline';
}
