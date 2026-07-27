import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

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

const COLOR_SWATCH_ROWS = buildColorSwatchRows();
const SPECIAL_COLOR_OPTIONS = [
  { label: 'Sem cor', value: '', type: 'none' },
  { label: 'Branco', value: '#FFFFFF', type: 'white' },
  { label: 'Preto', value: '#000000', type: 'black' },
] as const;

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
  const normalizedValue = normalizeHexColor(value);
  const selectedValue = normalizedValue ?? (value.trim() ? value : '');
  const previewColor = normalizedValue || null;
  const isNoColorSelected = value.trim() === '';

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

            <View
              className="aspect-square w-full overflow-hidden rounded-lg"
              style={{ borderColor: pickerTheme.accentPrimary, borderWidth: 1 }}
              {...hookProps(`${hookId}-grid`)}
            >
              {COLOR_SWATCH_ROWS.map((row, rowIndex) => (
                <View className="flex-1 flex-row" key={`row-${rowIndex}`} {...hookProps(`${hookId}-row-${rowIndex}`)}>
                  {row.map((color, columnIndex) => {
                    const isSelected = normalizeHexColor(color) === normalizedValue;

                    return (
                      <Pressable
                        accessibilityRole="button"
                        className="flex-1"
                        key={`${rowIndex}-${columnIndex}-${color}`}
                        onPress={() => onChange(color)}
                        style={{
                          backgroundColor: color,
                          borderColor: isSelected ? pickerTheme.accentPrimary : 'transparent',
                          borderWidth: isSelected ? 2 : 0,
                        }}
                        {...hookProps(`${hookId}-swatch-${rowIndex}-${columnIndex}`)}
                      />
                    );
                  })}
                </View>
              ))}
            </View>

            <View className="flex-row gap-2" {...hookProps(`${hookId}-special-options`)}>
              {SPECIAL_COLOR_OPTIONS.map((option) => {
                const isSelected = option.type === 'none' ? isNoColorSelected : selectedValue === option.value;

                return (
                  <Pressable
                    accessibilityRole="button"
                    className="h-7 w-7 flex-row items-center justify-center gap-2 "
                    key={option.type}
                    onPress={() => onChange(option.value)}
                    style={{
                      backgroundColor: pickerTheme.surfaceBase,
                      borderColor: isSelected ? pickerTheme.accentPrimary : pickerTheme.borderDefault,
                    }}
                    {...hookProps(`${hookId}-special-${option.type}`)}
                  >
                    <ColorPreviewBox color={option.value || null} hookId={`${hookId}-special-${option.type}-preview`} sizeClassName="h-full w-full rounded-lg border" />
                    {/*<Text
                    className="min-w-0 text-center text-[12px] font-bold leading-4"
                    numberOfLines={1}
                    style={{ color: isSelected ? pickerTheme.accentPrimary : pickerTheme.textPrimary }}
                    {...hookProps(`${hookId}-special-${option.type}-text`)}
                  >
                    {option.label}
                  </Text>*/}
                  </Pressable>
                );
              })}
            </View>

            {showHexInput ? (
              <View className="flex-row items-center gap-3" {...hookProps(`${hookId}-hex-field`)}>
                <TextInput
                  autoCapitalize="characters"
                  className="min-h-[50px] min-w-0 flex-1 rounded-lg px-4 text-base leading-6"
                  onChangeText={onChange}
                  placeholder="#F2AD24"
                  placeholderTextColor={pickerTheme.textMuted}
                  style={{
                    backgroundColor: pickerTheme.surfaceBase,
                    borderColor: pickerTheme.borderDefault,
                    borderWidth: 1,
                    color: pickerTheme.textPrimary,
                  }}
                  value={value}
                  {...hookProps(`${hookId}-hex-input`)}
                />
                <ColorPreviewBox color={previewColor} hookId={`${hookId}-hex-preview`} sizeClassName="h-[50px] w-[50px]" />
              </View>
            ) : null}

            <View className="flex-row w-full gap-4">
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
                onPress={() => onApply(value)}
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

function buildColorSwatchRows() {
  const hueColumns = [0, 22, 45, 68, 95, 128, 165, 205, 230, 275, 315];
  const rowScale = [
    { lightness: 94, saturation: 42 },
    { lightness: 88, saturation: 50 },
    { lightness: 80, saturation: 62 },
    { lightness: 72, saturation: 74 },
    { lightness: 64, saturation: 86 },
    { lightness: 54, saturation: 94 },
    { lightness: 44, saturation: 92 },
    { lightness: 36, saturation: 82 },
    { lightness: 28, saturation: 68 },
    { lightness: 20, saturation: 52 },
    { lightness: 14, saturation: 34 },
  ];

  return rowScale.map(({ lightness, saturation }) =>
    hueColumns.map((hue) => hslToHex(hue, saturation, lightness)),
  );
}

function hslToHex(hue: number, saturation: number, lightness: number) {
  const s = saturation / 100;
  const l = lightness / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;

  let red = 0;
  let green = 0;
  let blue = 0;

  if (hue < 60) {
    red = c;
    green = x;
  } else if (hue < 120) {
    red = x;
    green = c;
  } else if (hue < 180) {
    green = c;
    blue = x;
  } else if (hue < 240) {
    green = x;
    blue = c;
  } else if (hue < 300) {
    red = x;
    blue = c;
  } else {
    red = c;
    blue = x;
  }

  const toHex = (nextValue: number) =>
    Math.round((nextValue + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHex(red)}${toHex(green)}${toHex(blue)}`;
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
