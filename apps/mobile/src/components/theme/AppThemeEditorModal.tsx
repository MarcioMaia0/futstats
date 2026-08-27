import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { ColorPickerModal, normalizeHexColor } from '../inputs/ColorPickerModal';
import { BackCircleButton } from '../navigation/BackCircleButton';
import type { TeamExperienceTheme, TeamExperienceThemeOverrides } from '../../theme/teamExperienceTheme';

export type AppThemeEditorDraft = TeamExperienceTheme;
export type AppThemeTokenKey = keyof AppThemeEditorDraft;

type AppThemeEditorModalProps = {
  applyLabel?: string;
  baseTheme: TeamExperienceTheme;
  description?: string;
  extraContent?: ReactNode;
  hookId: string;
  initialTheme: TeamExperienceTheme;
  isCompact?: boolean;
  isSaving?: boolean;
  onApply: (draft: AppThemeEditorDraft, overrides: TeamExperienceThemeOverrides | null) => Promise<void> | void;
  onClose: () => void;
  onDraftChange?: (draft: AppThemeEditorDraft) => void;
  resetLabel?: string;
  shellWidth: number;
  title: string;
  visible: boolean;
};

const THEME_TOKEN_SECTIONS: Array<{
  items: Array<{ description: string; key: AppThemeTokenKey; label: string }>;
  title: string;
}> = [
  {
    title: 'Base do tema',
    items: [
      { key: 'surfaceBase', label: 'Background', description: 'Cor principal do fundo onde a textura aparece.' },
      { key: 'surfaceCard', label: 'Background dos containers', description: 'Cor base dos cards, caixas e áreas de configuração.' },
      { key: 'borderDefault', label: 'Borda padrão', description: 'Cor das bordas e separações visuais do tema.' },
    ],
  },
  {
    title: 'Textos e destaque',
    items: [
      { key: 'textPrimary', label: 'Texto principal', description: 'Texto de leitura principal dentro dos cards e áreas neutras.' },
      { key: 'textMuted', label: 'Texto complementar', description: 'Texto secundário, descrições e estados mais discretos.' },
      { key: 'accentPrimary', label: 'Cor principal', description: 'Cor de destaque usada em títulos, botões e elementos de ação.' },
      { key: 'accentOnPrimary', label: 'Texto sobre destaque', description: 'Cor do texto aplicado sobre a cor principal.' },
    ],
  },
];

function hookProps(id: string) {
  return {
    nativeID: id,
    testID: id,
  };
}

export function AppThemeEditorModal({
  applyLabel = 'Aplicar e voltar',
  baseTheme,
  description = 'Ajuste todas as variáveis visuais e acompanhe o resultado no preview abaixo.',
  extraContent,
  hookId,
  initialTheme,
  isCompact = false,
  isSaving = false,
  onApply,
  onClose,
  onDraftChange,
  resetLabel = 'Restaurar padrão',
  shellWidth,
  title,
  visible,
}: AppThemeEditorModalProps) {
  const [draft, setDraft] = useState<AppThemeEditorDraft>(() => buildThemeEditorDraft(initialTheme));
  const [activeToken, setActiveToken] = useState<AppThemeTokenKey | null>(null);
  const [colorDraftValue, setColorDraftValue] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }

    const nextDraft = buildThemeEditorDraft(initialTheme);
    setDraft(nextDraft);
  }, [initialTheme, visible]);

  const overrides = useMemo(() => buildThemeOverrides(draft, baseTheme), [baseTheme, draft]);

  function updateDraft(token: AppThemeTokenKey, value: string) {
    setDraft((current) => {
      const nextDraft = {
        ...current,
        [token]: value,
      };

      onDraftChange?.(nextDraft);
      return nextDraft;
    });
  }

  function handleOpenTokenPicker(token: AppThemeTokenKey) {
    setActiveToken(token);
    setColorDraftValue(draft[token] || '');
  }

  function handleApplyColor(nextColor = colorDraftValue) {
    if (!activeToken) {
      return;
    }

    const normalized = normalizeHexColor(nextColor);
    const nextTokenValue = normalized ?? '';
    setColorDraftValue(nextTokenValue);
    updateDraft(activeToken, nextTokenValue);
    setActiveToken(null);
  }

  function handleReset() {
    const nextDraft = buildThemeEditorDraft(baseTheme);
    setDraft(nextDraft);
    onDraftChange?.(nextDraft);
  }

  return (
    <>
      <Modal animationType="slide" onRequestClose={onClose} transparent={false} visible={visible}>
        <View className="flex-1" style={{ backgroundColor: draft.surfaceBase }}>
          <View className="flex-1 bg-transparent" {...hookProps(hookId)}>
            <ScrollView
              className="flex-1"
              contentContainerClassName={isCompact ? 'px-4 pb-10 pt-3' : 'px-4 pb-10 pt-4'}
              showsVerticalScrollIndicator={false}
              {...hookProps(`${hookId}-scroll`)}
            >
              <View className="w-full self-center gap-4" style={{ maxWidth: shellWidth }} {...hookProps(`${hookId}-shell`)}>
                <View className="min-h-[42px] flex-row items-center justify-between" {...hookProps(`${hookId}-header`)}>
                  <BackCircleButton onPress={onClose} theme={draft} {...hookProps(`${hookId}-button-close`)} />
                  <Text className="font-slab text-4xl uppercase" style={{ color: draft.accentPrimary }} {...hookProps(`${hookId}-title`)}>
                    {title}
                  </Text>
                  <View className="h-[42px] w-[42px]" />
                </View>

                <View className="gap-4 rounded-xl p-4" style={{ backgroundColor: draft.surfaceCard, borderColor: draft.borderDefault, borderWidth: 1 }} {...hookProps(`${hookId}-card`)}>
                  <Text className="text-base" style={{ color: draft.textMuted }}>
                    {description}
                  </Text>

                  {extraContent}

                  <ThemePreview draft={draft} hookId={`${hookId}-preview`} />

                  <View className="gap-3" {...hookProps(`${hookId}-token-list`)}>
                    {THEME_TOKEN_SECTIONS.map((section) => (
                      <View className="gap-3" key={section.title}>
                        <Text className="font-slab text-2xl leading-6 uppercase" style={{ color: draft.accentPrimary }}>
                          {section.title}
                        </Text>
                        {section.items.map((item) => (
                          <ThemeTokenEditorRow
                            description={item.description}
                            hookId={`${hookId}-token-${item.key}`}
                            key={item.key}
                            label={item.label}
                            onPress={() => handleOpenTokenPicker(item.key)}
                            theme={draft}
                            value={draft[item.key]}
                          />
                        ))}
                      </View>
                    ))}
                  </View>

                  <View className="flex-row flex-wrap gap-3" {...hookProps(`${hookId}-actions`)}>
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-[50px] flex-1 items-center justify-center rounded-lg px-4"
                      disabled={isSaving}
                      onPress={handleReset}
                      style={{ borderColor: draft.borderDefault, borderWidth: 1 }}
                      {...hookProps(`${hookId}-button-reset`)}
                    >
                      <Text className="text-base font-bold leading-6" style={{ color: draft.textPrimary }}>
                        {resetLabel}
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      className="min-h-[50px] flex-1 items-center justify-center rounded-lg px-4"
                      disabled={isSaving}
                      onPress={() => void onApply(draft, overrides)}
                      style={{ backgroundColor: draft.accentPrimary }}
                      {...hookProps(`${hookId}-button-confirm`)}
                    >
                      <Text className="text-base font-bold leading-6" style={{ color: draft.accentOnPrimary }}>
                        {isSaving ? 'Salvando tema...' : applyLabel}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ColorPickerModal
        hookId={`${hookId}-color-picker`}
        onApply={handleApplyColor}
        onChange={setColorDraftValue}
        onClose={() => setActiveToken(null)}
        showHexInput
        theme={draft}
        value={colorDraftValue}
        visible={activeToken !== null}
      />
    </>
  );
}

function ThemePreview({ draft, hookId }: { draft: AppThemeEditorDraft; hookId: string }) {
  return (
    <View className="h-fit overflow-hidden rounded-xl" style={{ borderColor: draft.borderDefault, borderWidth: 1 }} {...hookProps(hookId)}>
      <View className="flex-1" style={{ backgroundColor: draft.surfaceBase }}>
        <View className="flex-1 gap-2 p-3">
          <View className="gap-1 rounded-lg p-4" style={{ backgroundColor: draft.surfaceCard, borderColor: draft.borderDefault, borderWidth: 1 }}>
            <Text className="font-slab text-2xl uppercase" style={{ color: draft.accentPrimary }}>
              Preview do tema
            </Text>
            <Text className="text-lg" style={{ color: draft.textPrimary }}>
              Texto principal aplicado em um card comum.
            </Text>
            <Text className="text-base leading-6" style={{ color: draft.textMuted }}>
              Texto complementar para validar legibilidade e contraste.
            </Text>
          </View>

          <View className="flex-row gap-2">
            <View className="flex-1 rounded-lg p-4" style={{ backgroundColor: draft.accentPrimary, borderColor: draft.borderDefault, borderWidth: 1 }}>
              <Text className="font-slab text-2xl uppercase" style={{ color: draft.accentOnPrimary }}>
                Destaque principal
              </Text>
              <Text className="text-base" style={{ color: draft.accentOnPrimary }}>
                Card com cor principal e texto sobre destaque.
              </Text>
            </View>

            <View className="w-[120px] justify-start rounded-lg p-4" style={{ backgroundColor: draft.surfaceCard, borderColor: draft.borderDefault, borderWidth: 1 }}>
              <Text className="text-base" style={{ color: draft.textMuted }}>
                Borda
              </Text>
              <View className="h-10 rounded-lg" style={{ backgroundColor: draft.surfaceBase, borderColor: draft.borderDefault, borderWidth: 1 }} />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function ThemeTokenEditorRow({
  description,
  hookId,
  label,
  onPress,
  theme,
  value,
}: {
  description: string;
  hookId: string;
  label: string;
  onPress: () => void;
  theme: AppThemeEditorDraft;
  value: string;
}) {
  const normalized = normalizeHexColor(value);

  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row items-start gap-3 rounded-xl p-4"
      onPress={onPress}
      style={{ backgroundColor: theme.surfaceBase, borderColor: theme.borderDefault, borderWidth: 1 }}
      {...hookProps(hookId)}
    >
      <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: normalized ?? theme.surfaceCard, borderColor: theme.borderDefault, borderWidth: 1 }}>
        {!normalized ? <View className="h-[3px] w-[72px] -rotate-45 bg-[#D72638]" /> : null}
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-xl leading-6" style={{ color: theme.accentPrimary }}>
          {label}
        </Text>
        <Text className="text-sm leading-5" style={{ color: theme.textMuted }}>
          {description}
        </Text>
      </View>
    </Pressable>
  );
}

export function buildThemeEditorDraft(theme: TeamExperienceTheme): AppThemeEditorDraft {
  return {
    accentOnPrimary: theme.accentOnPrimary,
    accentPrimary: theme.accentPrimary,
    borderDefault: theme.borderDefault,
    surfaceBase: theme.surfaceBase,
    surfaceCard: theme.surfaceCard,
    textMuted: theme.textMuted,
    textPrimary: theme.textPrimary,
  };
}

export function buildThemeOverrides(draft: AppThemeEditorDraft, baseTheme: TeamExperienceTheme): TeamExperienceThemeOverrides | null {
  const overrides: TeamExperienceThemeOverrides = {};

  if (normalizeHexColor(draft.accentOnPrimary) !== normalizeHexColor(baseTheme.accentOnPrimary)) {
    overrides.accentOnPrimary = draft.accentOnPrimary;
  }
  if (normalizeHexColor(draft.accentPrimary) !== normalizeHexColor(baseTheme.accentPrimary)) {
    overrides.accentPrimary = draft.accentPrimary;
  }
  if (normalizeHexColor(draft.borderDefault) !== normalizeHexColor(baseTheme.borderDefault)) {
    overrides.borderDefault = draft.borderDefault;
  }
  if (normalizeHexColor(draft.surfaceBase) !== normalizeHexColor(baseTheme.surfaceBase)) {
    overrides.surfaceBase = draft.surfaceBase;
  }
  if (normalizeHexColor(draft.surfaceCard) !== normalizeHexColor(baseTheme.surfaceCard)) {
    overrides.surfaceCard = draft.surfaceCard;
  }
  if (normalizeHexColor(draft.textMuted) !== normalizeHexColor(baseTheme.textMuted)) {
    overrides.textMuted = draft.textMuted;
  }
  if (normalizeHexColor(draft.textPrimary) !== normalizeHexColor(baseTheme.textPrimary)) {
    overrides.textPrimary = draft.textPrimary;
  }

  return Object.keys(overrides).length ? overrides : null;
}
