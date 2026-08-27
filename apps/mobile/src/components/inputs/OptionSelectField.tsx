import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';

export type OptionSelectItem<TValue extends string = string> = {
  value: TValue;
  label: string;
  shortLabel?: string;
  description?: string;
  disabled?: boolean;
  group?: string;
};

type OptionSelectFieldProps<TValue extends string = string> = {
  emptyLabel?: string;
  label: string;
  mode?: 'view' | 'edit';
  modalTitle?: string;
  onChange: (value: TValue[]) => void;
  options: Array<OptionSelectItem<TValue>>;
  placeholder?: string;
  searchPlaceholder?: string;
  searchEnabled?: boolean;
  selectionMode?: 'single' | 'multi';
  selectedBorderHighlight?: boolean;
  theme: TeamExperienceTheme;
  value: TValue[];
  nativeID?: string;
  testID?: string;
};

export function OptionSelectField<TValue extends string = string>({
  emptyLabel = 'Nenhuma opcao encontrada.',
  label,
  mode = 'edit',
  modalTitle,
  onChange,
  options,
  placeholder = 'Selecionar',
  searchPlaceholder = 'Buscar',
  searchEnabled = true,
  selectionMode = 'single',
  selectedBorderHighlight = true,
  theme,
  value,
  nativeID,
  testID,
}: OptionSelectFieldProps<TValue>) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selectedValues = useMemo(() => new Set(value), [value]);
  const selectedOptions = useMemo(
    () => options.filter((option) => selectedValues.has(option.value)),
    [options, selectedValues],
  );
  const filteredOptions = useMemo(() => {
    const normalizedQuery = normalizeText(query);

    if (!normalizedQuery) {
      return options;
    }

    return options.filter((option) => {
      const searchableText = normalizeText(
        [option.label, option.shortLabel, option.description, option.group].filter(Boolean).join(' '),
      );

      return searchableText.includes(normalizedQuery);
    });
  }, [options, query]);
  const groupedOptions = useMemo(() => {
    return filteredOptions.reduce<Array<{ group: string | null; items: Array<OptionSelectItem<TValue>> }>>(
      (groups, option) => {
        const groupName = option.group ?? null;
        const currentGroup = groups.find((group) => group.group === groupName);

        if (currentGroup) {
          currentGroup.items.push(option);
          return groups;
        }

        groups.push({ group: groupName, items: [option] });
        return groups;
      },
      [],
    );
  }, [filteredOptions]);

  function handleToggleOption(option: OptionSelectItem<TValue>) {
    if (option.disabled) {
      return;
    }

    if (selectionMode === 'single') {
      onChange(selectedValues.has(option.value) ? [] : [option.value]);
      setIsOpen(false);
      setQuery('');
      return;
    }

    if (selectedValues.has(option.value)) {
      onChange(value.filter((item) => item !== option.value));
      return;
    }

    onChange([...value, option.value]);
  }

  function handleClose() {
    setIsOpen(false);
    setQuery('');
  }

  const summaryLabel = getSummaryLabel(selectedOptions, placeholder);
  const isViewMode = mode === 'view';

  return (
    <View className="gap-2" nativeID={nativeID} testID={testID}>
      <Text className="text-lg font-bold leading-5" style={{ color: theme.accentPrimary }}>
        {label}
      </Text>

      <Pressable
        accessibilityRole="button"
        className="min-h-[48px] flex-row items-center justify-between rounded-lg px-3 py-2"
        disabled={isViewMode}
        onPress={() => setIsOpen(true)}
        style={{
          backgroundColor: isViewMode ? 'transparent' : theme.surfaceBase,
          borderColor: isViewMode ? 'transparent' : selectedBorderHighlight && selectedOptions.length ? theme.accentPrimary : theme.borderDefault,
          borderWidth: isViewMode ? 0 : 1,
        }}
      >
        <View className="min-w-0 flex-1 pr-3">
          {selectedOptions.length ? (
            <View className="flex-row flex-wrap gap-2">
              {selectedOptions.map((option) => (
                <View
                  key={option.value}
                  className="min-h-[28px] items-center justify-center rounded-full border px-2"
                  style={{
                    backgroundColor: `${theme.accentPrimary}18`,
                    borderColor: `${theme.accentPrimary}AA`,
                  }}
                >
                  <Text className="text-lg font-bold leading-4" style={{ color: theme.accentPrimary }}>
                    {option.shortLabel ?? option.label}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text className="text-lg leading-5" style={{ color: theme.textMuted }}>
              {summaryLabel}
            </Text>
          )}
        </View>

        {isViewMode ? null : <Ionicons color={theme.accentPrimary} name="chevron-down" size={18} />}
      </Pressable>

      <Modal animationType="fade" transparent visible={isOpen} onRequestClose={handleClose}>
        <View className="flex-1 justify-center bg-black/70 px-4 pb-4">
          <View
            className="max-h-[82%] rounded-xl border p-4"
            style={{ backgroundColor: theme.surfaceCard, borderColor: theme.borderDefault }}
          >
            <View className="mb-4 flex-row items-start justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Text className="font-slab text-3xl leading-6 uppercase" style={{ color: theme.accentPrimary }}>
                  {modalTitle ?? label}
                </Text>
                <Text className="mt-1 text-lg leading-4" style={{ color: theme.textMuted }}>
                  {selectionMode === 'multi' ? 'Selecione uma ou mais opcoes.' : 'Selecione uma opcao.'}
                </Text>
              </View>

              <Pressable accessibilityRole="button" className="h-9 w-9 items-center justify-center rounded-lg" onPress={handleClose}>
                <Ionicons color={theme.textMuted} name="close" size={18} />
              </Pressable>
            </View>

            { searchEnabled ? (
              <TextInput
                className="mb-3 min-h-[44px] rounded-lg border px-3 text-lg"
                onChangeText={setQuery}
                placeholder={searchPlaceholder}
                placeholderTextColor={theme.textMuted}
                style={{
                  backgroundColor: theme.surfaceBase,
                  borderColor: theme.borderDefault,
                  color: theme.textPrimary,
                }}
                value={query}
              />
            ): null}

            <ScrollView className="max-h-[440px]" showsVerticalScrollIndicator={false}>
              {groupedOptions.length ? (
                <View className="gap-4">
                  {groupedOptions.map((group) => (
                    <View key={group.group ?? 'ungrouped'} className="gap-2">
                      {group.group ? (
                        <Text className="text-lg font-bold uppercase leading-4" style={{ color: theme.textMuted }}>
                          {group.group}
                        </Text>
                      ) : null}

                      <View className="gap-2">
                        {group.items.map((option) => {
                          const isSelected = selectedValues.has(option.value);

                          return (
                            <Pressable
                              key={option.value}
                              accessibilityRole={selectionMode === 'multi' ? 'checkbox' : 'button'}
                              accessibilityState={{ checked: isSelected, disabled: option.disabled }}
                              className="min-h-[54px] flex-row items-center gap-3 rounded-lg border px-3 py-2"
                              disabled={option.disabled}
                              onPress={() => handleToggleOption(option)}
                              style={{
                                backgroundColor: isSelected ? `${theme.accentPrimary}1F` : theme.surfaceBase,
                                borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                                opacity: option.disabled ? 0.5 : 1,
                              }}
                            >
                              {/*{option.shortLabel ? (
                                <View
                                  className="h-9 min-w-10 items-center justify-center rounded-lg border px-2"
                                  style={{
                                    backgroundColor: isSelected ? theme.accentPrimary : theme.surfaceCard,
                                    borderColor: isSelected ? theme.accentPrimary : theme.borderDefault,
                                  }}
                                >
                                  <Text
                                    className="text-lg font-bold leading-4"
                                    style={{ color: isSelected ? theme.accentOnPrimary : theme.textPrimary }}
                                  >
                                    {option.shortLabel}
                                  </Text>
                                </View>
                              ) : null}*/}

                              <View className="min-w-0 flex-1">
                                <Text className="text-lg font-bold leading-5" style={{ color: theme.textPrimary }}>
                                  {option.label}
                                </Text>
                                {option.description ? (
                                  <Text className="mt-1 text-lg leading-4" style={{ color: theme.textMuted }}>
                                    {option.description}
                                  </Text>
                                ) : null}
                              </View>

                              <Ionicons
                                color={isSelected ? theme.accentPrimary : theme.textMuted}
                                name={selectionMode === 'multi' ? (isSelected ? 'checkbox' : 'square-outline') : isSelected ? 'radio-button-on' : 'radio-button-off'}
                                size={20}
                              />
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View className="min-h-[96px] items-center justify-center">
                  <Text className="text-center text-lg leading-5" style={{ color: theme.textMuted }}>
                    {emptyLabel}
                  </Text>
                </View>
              )}
            </ScrollView>

            {selectionMode === 'multi' ? (
              <View className="w-full mt-8 items-center">
                <Pressable
                  accessibilityRole="button"
                  className="min-h-[52px] items-center justify-center rounded-lg px-4 w-[200px]"
                  onPress={handleClose}
                  style={{ backgroundColor: theme.accentPrimary }}
                >
                  <Text className="text-xl font-bold leading-5" style={{ color: theme.accentOnPrimary }}>
                    Confirmar
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function getSummaryLabel<TValue extends string>(selectedOptions: Array<OptionSelectItem<TValue>>, placeholder: string) {
  if (!selectedOptions.length) {
    return placeholder;
  }

  if (selectedOptions.length === 1) {
    return selectedOptions[0].label;
  }

  return `${selectedOptions.length} selecionadas`;
}

function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
