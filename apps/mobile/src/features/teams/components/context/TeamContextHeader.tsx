import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, MutableRefObject, ReactNode } from 'react';
import { Pressable, ScrollView, Text, View, type View as ViewType } from 'react-native';

import { ContextFilterSelect } from '../../../../components/inputs/ContextFilterSelect';
import { BackCircleButton } from '../../../../components/navigation/BackCircleButton';
import type { TeamExperienceTheme } from '../../../../theme/teamExperienceTheme';
import { hookProps } from '../profile/teamProfileUtils';
import {
  buildTeamContextDropdownFrame,
  getTeamContextFilterContainerClass,
  type TeamContextFilterKey,
  type TeamContextFilterLayout,
  type TeamContextOpenDropdown,
  type TeamContextSelection,
  type buildTeamContextFilterCapacity,
  type buildTeamContextFilters,
} from './teamContextFilters';

type TeamContextHeaderProps = {
  contextFilterCapacity: ReturnType<typeof buildTeamContextFilterCapacity>;
  contextSelection: TeamContextSelection;
  filterTriggerRefs: MutableRefObject<Partial<Record<TeamContextFilterKey, ViewType | null>>>;
  hookPrefix: string;
  isCompact: boolean;
  onBack?: () => void;
  onOpenContextFilter: (filter: TeamContextFilterKey) => void;
  openContextFilter: TeamContextFilterKey | null;
  renderRightAction: () => ReactNode;
  theme: TeamExperienceTheme;
  visibleContextFilters: ReturnType<typeof buildTeamContextFilters>;
};

type TeamContextDropdownLayerProps = {
  dropdown: TeamContextOpenDropdown | null;
  hookPrefix: string;
  layout: TeamContextFilterLayout | null;
  onClose: () => void;
  onSelect: (value: string) => void;
  openFilter: TeamContextFilterKey | null;
  screenWidth: number;
  theme: TeamExperienceTheme;
};

export function TeamContextHeader({
  contextFilterCapacity,
  contextSelection,
  filterTriggerRefs,
  hookPrefix,
  isCompact,
  onBack,
  onOpenContextFilter,
  openContextFilter,
  renderRightAction,
  theme,
  visibleContextFilters,
}: TeamContextHeaderProps) {
  return (
    <View className="w-full flex-row items-center justify-between px-5 pt-3" {...hookProps(`${hookPrefix}-container-header`)}>
      <BackCircleButton onPress={onBack} theme={theme} {...hookProps(`${hookPrefix}-button-back`)} />
      <View
        className="min-w-0 flex-1 items-center px-3"
        {...hookProps(`${hookPrefix}-container-modality-category-gender-filters`)}
      >
        {visibleContextFilters.hasAnyFilter ? (
          <View
            className={`min-w-0 flex-row items-center justify-center gap-2 ${getTeamContextFilterContainerClass(contextFilterCapacity.maxVisibleFilters)}`}
            {...hookProps(`${hookPrefix}-container-context-filter-slots`)}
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
                  onOpen={() => onOpenContextFilter('modality')}
                  options={visibleContextFilters.modalityOptions}
                  placeholder="Modalidade"
                  theme={theme}
                  value={contextSelection.modality}
                  {...hookProps(`${hookPrefix}-select-context-modality`)}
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
                  onOpen={() => onOpenContextFilter('ageCategory')}
                  options={visibleContextFilters.ageCategoryOptions}
                  placeholder="Categoria"
                  theme={theme}
                  value={contextSelection.ageCategory}
                  {...hookProps(`${hookPrefix}-select-context-age-category`)}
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
                  onOpen={() => onOpenContextFilter('gender')}
                  options={visibleContextFilters.genderOptions}
                  placeholder="Gênero"
                  theme={theme}
                  value={contextSelection.genderCategory}
                  {...hookProps(`${hookPrefix}-select-context-gender`)}
                />
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
      <View className="flex-row items-center gap-2" {...hookProps(`${hookPrefix}-container-header-actions`)}>
        {renderRightAction()}
      </View>
    </View>
  );
}

export function TeamContextDropdownLayer({
  dropdown,
  hookPrefix,
  layout,
  onClose,
  onSelect,
  openFilter,
  screenWidth,
  theme,
}: TeamContextDropdownLayerProps) {
  if (!openFilter || !dropdown || !layout) {
    return null;
  }

  return (
    <View
      className="absolute inset-x-0 top-0 z-50"
      pointerEvents="box-none"
      {...hookProps(`${hookPrefix}-container-context-filter-dropdown-layer`)}
    >
      <Pressable
        accessibilityRole="button"
        className="absolute inset-0 h-[999px]"
        onPress={onClose}
        {...hookProps(`${hookPrefix}-button-close-context-filter-dropdown`)}
      />
      <View
        className="absolute max-h-[220px] overflow-hidden rounded-lg border"
        style={{
          ...buildTeamContextDropdownFrame(screenWidth, layout),
          backgroundColor: theme.surfaceCard,
          borderColor: theme.borderDefault,
        }}
        {...hookProps(`${hookPrefix}-dropdown-context-${openFilter}`)}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {dropdown.options.length ? (
            <View>
              {dropdown.options.map((option, index) => (
                <View key={option.value}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: option.disabled, selected: option.value === dropdown.value }}
                    className="min-h-[42px] justify-center px-4 py-2"
                    disabled={option.disabled}
                    onPress={() => onSelect(option.value)}
                    style={{
                      backgroundColor: theme.surfaceCard,
                      opacity: option.disabled ? 0.5 : 1,
                    }}
                  >
                    <Text
                      className="text-center text-[20px] leading-6"
                      ellipsizeMode="tail"
                      numberOfLines={1}
                      style={{ color: theme.accentPrimary }}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                  {index < dropdown.options.length - 1 ? (
                    <View className="mx-4 h-px" style={{ backgroundColor: theme.borderDefault }} />
                  ) : null}
                </View>
              ))}
            </View>
          ) : (
            <View className="min-h-[72px] items-center justify-center px-3">
              <Text className="text-center text-[13px] leading-5" style={{ color: theme.textMuted }}>
                {dropdown.emptyLabel}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

export function TeamContextHeaderIconButton({
  hookId,
  iconName,
  isCompact,
  onPress,
  theme,
}: {
  hookId: string;
  iconName: ComponentProps<typeof Ionicons>['name'];
  isCompact: boolean;
  onPress?: () => void;
  theme: TeamExperienceTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-[42px] w-[42px] flex items-center justify-center rounded-lg"
      onPress={onPress}
      style={{
        backgroundColor: theme.surfaceCard ?? 'rgba(0, 0, 0, 0.8)',
      }}
      {...hookProps(hookId)}
    >
      <Ionicons color={theme.accentPrimary} name={iconName} size={isCompact ? 18 : 20} />
    </Pressable>
  );
}
