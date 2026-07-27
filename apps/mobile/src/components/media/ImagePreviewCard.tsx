import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';

import { defaultTheme } from '../../theme';
import type { TeamExperienceTheme } from '../../theme/teamExperienceTheme';

type ImagePreviewCardProps = {
  entityType?: 'person' | 'team';
  hookId?: string;
  imageUri?: string | null;
  isUploading?: boolean;
  onEdit?: () => void;
  onPickFromCamera?: () => void;
  onPickFromLibrary?: () => void;
  pickerDescription?: string;
  pickerTitle?: string;
  theme?: Pick<TeamExperienceTheme, 'accentOnPrimary' | 'accentPrimary' | 'borderDefault' | 'surfaceBase' | 'surfaceCard' | 'textMuted'>;
  title: string;
};

export function ImagePreviewCard({
  entityType = 'team',
  hookId,
  imageUri,
  isUploading = false,
  onEdit,
  onPickFromCamera,
  onPickFromLibrary,
  pickerDescription,
  pickerTitle,
  theme,
  title,
}: ImagePreviewCardProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const fallbackIconName = entityType === 'person' ? 'person-outline' : 'shield-outline';
  const uploadingLabel = entityType === 'person' ? 'Enviando foto...' : 'Enviando escudo...';
  const hasPickerActions = Boolean(onPickFromLibrary || onPickFromCamera);
  const resolvedPickerTitle =
    pickerTitle ?? (entityType === 'person' ? (imageUri ? 'Alterar foto' : 'Adicionar foto') : imageUri ? 'Alterar escudo' : 'Adicionar escudo');
  const resolvedPickerDescription =
    pickerDescription ?? (entityType === 'person' ? 'Escolha como deseja selecionar a imagem.' : 'Escolha como deseja enviar a imagem do time.');

  function handleOpenPicker() {
    if (hasPickerActions) {
      setIsPickerOpen(true);
      return;
    }

    onEdit?.();
  }

  function handlePickFromLibrary() {
    setIsPickerOpen(false);
    onPickFromLibrary?.();
  }

  function handlePickFromCamera() {
    setIsPickerOpen(false);
    onPickFromCamera?.();
  }

  return (
    <>
      <View
        className="items-center gap-3 rounded-xl border border-dashed px-8 py-8"
        style={{
          backgroundColor: theme?.surfaceCard ?? defaultTheme.surface.input,
          borderColor: theme?.borderDefault ?? defaultTheme.border.default,
        }}
        {...(hookId ? hookProps(`${hookId}-container`) : {})}
      >
        <Pressable
          accessibilityRole="button"
          className="relative"
          onPress={handleOpenPicker}
          {...(hookId ? hookProps(`${hookId}-button-edit`) : {})}
        >
          <View
            className="h-[200px] w-[200px] items-center justify-center overflow-hidden rounded-xl border"
            style={{
              backgroundColor: theme?.surfaceBase ?? 'rgba(0, 0, 0, 0.14)',
              borderColor: theme?.borderDefault ?? defaultTheme.border.subtle,
            }}
            {...(hookId ? hookProps(`${hookId}-preview`) : {})}
          >
            {imageUri ? (
              <Image
                className="h-full w-full rounded-lg"
                resizeMode="cover"
                source={{ uri: imageUri }}
                {...(hookId ? hookProps(`${hookId}-image`) : {})}
              />
            ) : (
              <Ionicons color={theme?.accentPrimary ?? defaultTheme.icon.accent} name={fallbackIconName} size={82} />
            )}
          </View>

          <View
            pointerEvents="none"
            className="absolute right-[-2px] top-[-4px] h-[34px] w-[34px] items-center justify-center rounded-full"
            style={{
              backgroundColor: theme?.accentPrimary ?? defaultTheme.surface.primaryAction,
            }}
            {...(hookId ? hookProps(`${hookId}-edit-badge`) : {})}
          >
            <Ionicons color={theme?.accentOnPrimary ?? defaultTheme.text.onPrimary} name="pencil" size={16} />
          </View>
        </Pressable>

        {title ? (
          <Text
            className="text-center text-base leading-6"
            style={{ color: theme?.textMuted ?? defaultTheme.text.muted }}
            {...(hookId ? hookProps(`${hookId}-title`) : {})}
          >
            {title}
          </Text>
        ) : null}

        {isUploading ? (
          <Text
            className="text-center text-[13px] font-bold leading-[18px]"
            style={{ color: theme?.accentPrimary ?? defaultTheme.text.accent }}
            {...(hookId ? hookProps(`${hookId}-status`) : {})}
          >
            {uploadingLabel}
          </Text>
        ) : null}
      </View>

      <Modal animationType="fade" transparent visible={isPickerOpen} onRequestClose={() => setIsPickerOpen(false)}>
        <View className="flex-1 items-center justify-center bg-black/70 px-4" {...(hookId ? hookProps(`${hookId}-picker-overlay`) : {})}>
          <View
            className="w-full max-w-[400px] gap-3 rounded-xl border p-5"
            style={{
              backgroundColor: theme?.surfaceCard ?? defaultTheme.surface.card,
              borderColor: theme?.borderDefault ?? defaultTheme.border.default,
            }}
            {...(hookId ? hookProps(`${hookId}-picker-card`) : {})}
          >
            <Text
              className="font-slab text-4xl uppercase"
              style={{ color: theme?.accentPrimary ?? defaultTheme.text.accent }}
              {...(hookId ? hookProps(`${hookId}-picker-title`) : {})}
            >
              {resolvedPickerTitle}
            </Text>

            <Text
              className="text-lg leading-5"
              style={{ color: theme?.textMuted ?? defaultTheme.text.muted }}
              {...(hookId ? hookProps(`${hookId}-picker-description`) : {})}
            >
              {resolvedPickerDescription}
            </Text>

            {onPickFromLibrary ? (
              <Pressable
                accessibilityRole="button"
                className="min-h-[48px] items-center justify-center rounded-lg"
                onPress={handlePickFromLibrary}
                style={{ backgroundColor: theme?.accentPrimary ?? defaultTheme.surface.primaryAction }}
                {...(hookId ? hookProps(`${hookId}-picker-button-upload`) : {})}
              >
                <Text
                  className="text-xl font-bold leading-6"
                  style={{ color: theme?.accentOnPrimary ?? defaultTheme.text.onPrimary }}
                  {...(hookId ? hookProps(`${hookId}-picker-text-upload`) : {})}
                >
                  Fazer upload
                </Text>
              </Pressable>
            ) : null}

            {onPickFromCamera ? (
              <Pressable
                accessibilityRole="button"
                className="min-h-[48px] items-center justify-center rounded-lg"
                onPress={handlePickFromCamera}
                style={{ backgroundColor: theme?.accentPrimary ?? defaultTheme.surface.primaryAction }}
                {...(hookId ? hookProps(`${hookId}-picker-button-camera`) : {})}
              >
                <Text
                  className="text-xl font-bold leading-6"
                  style={{ color: theme?.accentOnPrimary ?? defaultTheme.text.onPrimary }}
                  {...(hookId ? hookProps(`${hookId}-picker-text-camera`) : {})}
                >
                  Usar câmera
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              className="min-h-[48px] items-center justify-center rounded-lg border"
              onPress={() => setIsPickerOpen(false)}
              style={{ borderColor: theme?.borderDefault ?? defaultTheme.border.default }}
              {...(hookId ? hookProps(`${hookId}-picker-button-cancel`) : {})}
            >
              <Text
                className="text-xl font-bold leading-6"
                style={{ color: theme?.textMuted ?? defaultTheme.text.body }}
                {...(hookId ? hookProps(`${hookId}-picker-text-cancel`) : {})}
              >
                Cancelar
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}
