import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import ColorPicker, { HueSlider, OpacitySlider, Panel1, Swatches } from 'reanimated-color-picker';
import type { ColorFormatsObject } from 'reanimated-color-picker';

import { defaultTheme } from '../../theme/tokens';
import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';

type ColorPickerTheme = Pick<
  TeamExperienceTheme,
  'accentOnPrimary' | 'accentPrimary' | 'borderDefault' | 'surfaceBase' | 'surfaceCard' | 'textMuted' | 'textPrimary'
>;

type ColorPickerModalProps = {
  applyLabel?: string;
  cancelLabel?: string;
  hookId?: string;
  onApply: (value: string) => void;
  onChange: (value: string) => void;
  onClose: () => void;
  showHexInput?: boolean;
  theme?: ColorPickerTheme;
  title?: string;
  value: string;
  visible: boolean;
};

const FOOTBALL_SWATCHES = [
  '#050F0A',
  '#FFFFFF',
  '#000000',
  '#F2AD24',
  '#D72638',
  '#C13C57',
  '#185ADB',
  '#117A37',
  '#76E041',
  '#7C1C1C',
  '#A67C1C',
  '#F4E6D2',
];

export function ColorPickerModal({
  applyLabel = 'Aplicar cor',
  cancelLabel = 'Cancelar',
  hookId = 'color-picker',
  onApply,
  onChange,
  onClose,
  showHexInput = false,
  theme,
  title = 'Escolha uma cor',
  value,
  visible,
}: ColorPickerModalProps) {
  const pickerTheme = resolveColorPickerTheme(theme);
  const [localValue, setLocalValue] = useState(value);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const localValueRef = useRef(value);
  const normalizedValue = normalizeHexColor(localValue);
  const pickerValue = normalizedValue || '#F2AD24';
  const previewColor = normalizedValue || null;
  const sliderThumbStyle = useMemo(
    () => ({
      backgroundColor: pickerTheme.accentPrimary,
      borderColor: pickerTheme.borderDefault,
      borderWidth: 1,
    }),
    [pickerTheme.accentPrimary, pickerTheme.borderDefault],
  );

  useEffect(() => {
    if (visible) {
      localValueRef.current = value;
      setLocalValue(value);
      setCopyFeedback(null);
    }
  }, [value, visible]);

  function handleChange(nextValue: string) {
    localValueRef.current = nextValue;
    setLocalValue(nextValue);
    setCopyFeedback(null);
    onChange(nextValue);
  }

  function handlePickerChange(colors: ColorFormatsObject) {
    handleChange(colors.hex.toUpperCase());
  }

  async function handleCopyHexValue() {
    const valueToCopy = normalizedValue || localValue.trim();

    if (!valueToCopy) {
      setCopyFeedback('Nenhuma cor para copiar.');
      return;
    }

    await Clipboard.setStringAsync(valueToCopy);
    setCopyFeedback('Copiado.');
  }

  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/75 px-4" {...hookProps(`${hookId}-overlay`)}>
        <View
          className="w-full max-w-[340px] overflow-hidden rounded-xl"
          style={{
            backgroundColor: pickerTheme.surfaceCard,
            borderColor: pickerTheme.borderDefault,
            borderWidth: 1,
            maxHeight: '88%',
          }}
          {...hookProps(`${hookId}-card`)}
        >
          <ScrollView
            contentContainerClassName="gap-4 p-4"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            {...hookProps(`${hookId}-scroll`)}
          >
            <Text
              className="font-slab text-3xl uppercase"
              style={{ color: pickerTheme.accentPrimary }}
              {...hookProps(`${hookId}-title`)}
            >
              {title}
            </Text>

            <ColorPicker
              boundedThumb
              onChangeJS={handlePickerChange}
              thumbShape="ring"
              thumbSize={24}
              thumbStyle={sliderThumbStyle}
              value={pickerValue}
            >
              <View className="gap-4" {...hookProps(`${hookId}-advanced-picker`)}>
                <View {...hookProps(`${hookId}-saturation-panel`)}>
                  <Panel1
                    style={{
                      borderColor: pickerTheme.borderDefault,
                      borderRadius: 10,
                      borderWidth: 1,
                      height: 170,
                      overflow: 'hidden',
                      width: '100%',
                    }}
                  />
                </View>

                <View {...hookProps(`${hookId}-hue-slider`)}>
                  <HueSlider style={{ borderRadius: 999, height: 22 }} thumbShape="ring" thumbSize={24} />
                </View>

                <View {...hookProps(`${hookId}-opacity-slider`)}>
                  <OpacitySlider style={{ borderRadius: 999, height: 22 }} thumbShape="ring" thumbSize={24} />
                </View>

                <View {...hookProps(`${hookId}-swatches`)}>
                  <Swatches
                    colors={FOOTBALL_SWATCHES}
                    style={{ gap: 10, justifyContent: 'space-between' }}
                    swatchStyle={{
                      borderColor: pickerTheme.borderDefault,
                      borderRadius: 999,
                      borderWidth: 1,
                      height: 30,
                      width: 30,
                    }}
                  />
                </View>
              </View>
            </ColorPicker>

            <View className="flex-row gap-2" {...hookProps(`${hookId}-special-options`)}>
              <Pressable
                accessibilityRole="button"
                className="h-7 w-7 flex-row items-center justify-center"
                onPress={() => handleChange('')}
                style={{
                  backgroundColor: pickerTheme.surfaceBase,
                  borderColor: localValue.trim() === '' ? pickerTheme.accentPrimary : pickerTheme.borderDefault,
                  borderWidth: 1,
                }}
                {...hookProps(`${hookId}-special-none`)}
              >
                <ColorPreviewBox color={null} hookId={`${hookId}-special-none-preview`} sizeClassName="h-full w-full rounded-lg border" />
              </Pressable>
            </View>

            {showHexInput ? (
              <View className="gap-2" {...hookProps(`${hookId}-hex-field`)}>
                <View className="flex-row items-center gap-3">
                  <TextInput
                    autoCapitalize="characters"
                    className="min-h-[50px] min-w-0 flex-1 rounded-lg px-4 text-base leading-6"
                    onChangeText={handleChange}
                    placeholder="#F2AD24"
                    placeholderTextColor={pickerTheme.textMuted}
                    style={{
                      backgroundColor: pickerTheme.surfaceBase,
                      borderColor: pickerTheme.borderDefault,
                      borderWidth: 1,
                      color: pickerTheme.textPrimary,
                    }}
                    value={localValue}
                    {...hookProps(`${hookId}-hex-input`)}
                  />
                  <Pressable
                    accessibilityLabel="Copiar codigo hexadecimal"
                    accessibilityRole="button"
                    className="h-[50px] w-[50px] items-center justify-center rounded-lg border"
                    onPress={() => void handleCopyHexValue()}
                    style={{
                      backgroundColor: pickerTheme.surfaceBase,
                      borderColor: pickerTheme.borderDefault,
                    }}
                    {...hookProps(`${hookId}-hex-copy-button`)}
                  >
                    <Ionicons color={pickerTheme.accentPrimary} name="copy-outline" size={22} />
                  </Pressable>
                  <ColorPreviewBox color={previewColor} hookId={`${hookId}-hex-preview`} sizeClassName="h-[50px] w-[50px]" />
                </View>
                {copyFeedback ? (
                  <Text
                    className="text-[13px] font-bold leading-[18px]"
                    style={{ color: pickerTheme.accentPrimary }}
                    {...hookProps(`${hookId}-hex-copy-feedback`)}
                  >
                    {copyFeedback}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View className="w-full flex-row gap-4">
              <Pressable
                accessibilityRole="button"
                className="min-h-[54px] flex-1 items-center justify-center rounded-lg px-[18px]"
                onPress={onClose}
                style={{ borderColor: pickerTheme.accentPrimary, borderWidth: 1 }}
                {...hookProps(`${hookId}-button-cancel`)}
              >
                <Text
                  className="text-xl font-bold leading-6"
                  style={{ color: pickerTheme.accentPrimary }}
                  {...hookProps(`${hookId}-text-cancel`)}
                >
                  {cancelLabel}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                className="min-h-[54px] flex-1 items-center justify-center rounded-lg px-[18px]"
                onPress={() => onApply(localValueRef.current)}
                style={{ backgroundColor: pickerTheme.accentPrimary }}
                {...hookProps(`${hookId}-button-apply`)}
              >
                <Text
                  className="text-xl font-bold leading-6"
                  style={{ color: pickerTheme.accentOnPrimary }}
                  {...hookProps(`${hookId}-text-apply`)}
                >
                  {applyLabel}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function ColorPreviewBox({
  color,
  hookId,
  sizeClassName,
}: {
  color: string | null;
  hookId: string;
  sizeClassName: string;
}) {
  return (
    <View
      className={`${sizeClassName} items-center justify-center overflow-hidden rounded-md`}
      style={{
        backgroundColor: color ?? '#FFFFFF',
        borderColor: color === '#FFFFFF' || !color ? defaultTheme.border.default : color,
        borderWidth: 1,
      }}
      {...hookProps(hookId)}
    >
      {!color ? <View className="h-[2px] w-[72px] -rotate-45 bg-[#D72638]" /> : null}
    </View>
  );
}

export function normalizeHexColor(value: string) {
  const normalized = value.trim().toUpperCase();
  if (!normalized) {
    return '';
  }

  const withHash = normalized.startsWith('#') ? normalized : `#${normalized}`;
  return /^#[0-9A-F]{6}$/.test(withHash) ? withHash : null;
}

function resolveColorPickerTheme(theme?: ColorPickerTheme): ColorPickerTheme {
  return {
    accentOnPrimary: theme?.accentOnPrimary ?? '#17120A',
    accentPrimary: theme?.accentPrimary ?? defaultTheme.color.primary,
    borderDefault: theme?.borderDefault ?? defaultTheme.border.default,
    surfaceBase: theme?.surfaceBase ?? defaultTheme.surface.input,
    surfaceCard: theme?.surfaceCard ?? defaultTheme.surface.card,
    textMuted: theme?.textMuted ?? defaultTheme.text.muted,
    textPrimary: theme?.textPrimary ?? defaultTheme.text.body,
  };
}

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}
