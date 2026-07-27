import type { OptionSelectItem } from '../../../../components/inputs/ContextFilterSelect';
import {
  getModalityLabel,
  SPORT_MODALITIES,
  TEAM_SQUAD_AGE_CATEGORY_OPTIONS,
  TEAM_SQUAD_GENDER_CATEGORY_OPTIONS,
} from '../../config/teamOptions';
import {
  fetchTeamViewPreference,
  saveTeamViewPreference,
  type SportModality,
  type TeamSquad,
  type TeamSquadAgeCategory,
  type TeamSquadGenderCategory,
  type TeamViewPreference,
} from '../../services/teamService';

export const TEAM_CONTEXT_HEADER_HEIGHT = 66;

export const MODALITY_OPTIONS: SportModality[] = SPORT_MODALITIES;

export type TeamContextSelection = {
  ageCategory: TeamSquadAgeCategory | null;
  genderCategory: TeamSquadGenderCategory | null;
  modality: SportModality | null;
  squadId: string | null;
};

export type TeamContextFilterKey = 'ageCategory' | 'gender' | 'modality';

export type TeamContextFilterLayout = {
  height?: number;
  width: number;
  x: number;
  y?: number;
};

export type TeamContextOpenDropdown = {
  emptyLabel: string;
  options: Array<OptionSelectItem<string>>;
  title: string;
  value: string | null;
};

export type TeamContextFilterCapacity = {
  canShowAgeCategory: boolean;
  canShowGender: boolean;
  canShowModality: boolean;
  maxVisibleFilters: 0 | 1 | 2 | 3;
};

export function buildTeamContextFilters(squads: TeamSquad[], selection: TeamContextSelection) {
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

export function buildTeamContextFilterCapacity(squads: TeamSquad[]): TeamContextFilterCapacity {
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

export function getTeamContextDropdownOptions(
  filter: TeamContextFilterKey,
  filters: ReturnType<typeof buildTeamContextFilters>,
  selection: TeamContextSelection,
): Array<OptionSelectItem<string>> {
  if (filter === 'modality') {
    return filters.modalityOptions.filter((option) => option.value !== selection.modality);
  }

  if (filter === 'ageCategory') {
    return filters.ageCategoryOptions.filter((option) => option.value !== selection.ageCategory);
  }

  return filters.genderOptions.filter((option) => option.value !== selection.genderCategory);
}

export function buildTeamContextOpenDropdown(
  openFilter: TeamContextFilterKey | null,
  filters: ReturnType<typeof buildTeamContextFilters>,
  selection: TeamContextSelection,
): TeamContextOpenDropdown | null {
  if (openFilter === 'modality') {
    return {
      emptyLabel: 'Nenhuma modalidade configurada.',
      options: getTeamContextDropdownOptions('modality', filters, selection),
      title: 'Selecionar modalidade',
      value: selection.modality,
    };
  }

  if (openFilter === 'ageCategory') {
    return {
      emptyLabel: 'Nenhuma categoria configurada.',
      options: getTeamContextDropdownOptions('ageCategory', filters, selection),
      title: 'Selecionar categoria',
      value: selection.ageCategory,
    };
  }

  if (openFilter === 'gender') {
    return {
      emptyLabel: 'Nenhum gênero configurado.',
      options: getTeamContextDropdownOptions('gender', filters, selection),
      title: 'Selecionar gênero',
      value: selection.genderCategory,
    };
  }

  return null;
}

export function getTeamContextFilterContainerClass(maxVisibleFilters: TeamContextFilterCapacity['maxVisibleFilters']) {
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

export function buildTeamContextDropdownFrame(screenWidth: number, triggerLayout: TeamContextFilterLayout) {
  const preferredWidth = Math.min(Math.max(triggerLayout.width, 156), screenWidth - 32);
  const preferredLeft = triggerLayout.x;
  const maxLeft = Math.max(16, screenWidth - preferredWidth - 16);

  return {
    left: Math.min(Math.max(16, preferredLeft), maxLeft),
    top: (triggerLayout.y ?? 0) + (triggerLayout.height ?? 42) + 2,
    width: preferredWidth,
  };
}

export function resolveTeamContextSelection(
  squads: TeamSquad[],
  preference?: Partial<TeamContextSelection> | TeamViewPreference | null,
): TeamContextSelection {
  if (!squads.length) {
    return {
      ageCategory: null,
      genderCategory: null,
      modality: null,
      squadId: null,
    };
  }

  const preferenceRecord = preference as (Partial<TeamContextSelection> & Partial<TeamViewPreference>) | null | undefined;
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

export async function saveTeamContextPreference(teamId: string, selection: TeamContextSelection) {
  await saveTeamViewPreference(teamId, {
    selectedGender: selection.genderCategory,
    selectedModality: selection.modality,
    selectedSquadId: selection.squadId,
  });
}

export async function fetchTeamContextPreference(teamId: string) {
  return fetchTeamViewPreference(teamId);
}

export function buildModalityOptions(squads: TeamSquad[]): Array<OptionSelectItem<SportModality>> {
  return MODALITY_OPTIONS
    .filter((modality) => squads.some((squad) => squad.modality === modality))
    .map((modality) => ({
      label: getModalityLabel(modality),
      shortLabel: getModalityLabel(modality),
      value: modality,
    }));
}

export function buildAgeCategoryOptions(squads: TeamSquad[]): Array<OptionSelectItem<TeamSquadAgeCategory>> {
  const ageCategories = uniqueValues(squads.map((squad) => squad.age_category));

  return TEAM_SQUAD_AGE_CATEGORY_OPTIONS
    .filter((option) => ageCategories.includes(option.value))
    .map((option) => ({
      label: option.label,
      shortLabel: option.shortLabel,
      value: option.value,
    }));
}

export function buildGenderOptions(squads: TeamSquad[]): Array<OptionSelectItem<TeamSquadGenderCategory>> {
  const genderCategories = uniqueValues(squads.map((squad) => squad.gender_category));

  return TEAM_SQUAD_GENDER_CATEGORY_OPTIONS
    .filter((option) => genderCategories.includes(option.value))
    .map((option) => ({
      label: option.label,
      shortLabel: option.shortLabel,
      value: option.value,
    }));
}

function buildContextSelectionFromSquad(squad: TeamSquad): TeamContextSelection {
  return {
    ageCategory: squad.age_category,
    genderCategory: squad.gender_category,
    modality: squad.modality,
    squadId: squad.id,
  };
}

function uniqueValues<TValue extends string>(values: TValue[]): TValue[] {
  return Array.from(new Set(values));
}
