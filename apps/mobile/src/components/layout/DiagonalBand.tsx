import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

/*
Manual de configuracao do DiagonalBand

O DiagonalBand renderiza uma barra com duas bases retas e uma faixa inclinada
absoluta por cima. A base bodyColor representa a barra, a base cutColor
representa a cor externa que cria a sensacao de corte, e edgeColor representa
a faixa diagonal.

A composicao com texto, icones ou multiplas barras deve ser feita no
componente/tela que chama o DiagonalBand.

Props principais:
- bodyColor: cor do corpo central da barra.
- edgeColor: cor das partes inclinadas. Se omitida, usa bodyColor.
- cutColor: cor da area de corte. Se omitida, usa backgroundColor ou
  transparent.
- fillColor/edgeFillColor/backgroundColor: aliases legados mantidos para
  compatibilidade. Prefira bodyColor/edgeColor/cutColor nos novos usos.
- className: classes NativeWind para tamanho/layout, como "w-full h-[30px]",
  "w-[50px] h-[24px]" ou "w-fit h-[28px]".
- width: largura via style quando nao quiser usar className.
  Se omitida e houver inclinacao, usa a largura calculada pela altura, angulo
  e diagonalWidth.
- height: altura via style quando nao quiser usar className.
- leftInclined: ativa inclinacao na ponta esquerda.
- rightInclined: ativa inclinacao na ponta direita.
- leftAngle: grau da inclinacao esquerda. Padrao: 9.
- rightAngle: grau da inclinacao direita. Padrao: 9.
- leftDirection: direcao da inclinacao esquerda, "in" ou "out". Padrao: "out".
- rightDirection: direcao da inclinacao direita, "in" ou "out". Padrao: "out".
- diagonalWidth: largura visual da faixa inclinada. Padrao: 12.
- edgeBleed: folga em px aplicada na faixa inclinada para cobrir
  arredondamento/subpixel nas extremidades. Padrao: 0.
- hookId: nativeID/testID base para testes e inspecao.
- style: ajustes finais de ViewStyle quando necessario.

Exemplos:

Barra cheia com inclinacao na direita:
<DiagonalBand bodyColor="#4A4A4A" className="w-full h-[30px]" rightInclined />

Barra curta com inclinacao nas duas pontas e bordas em outra cor:
<DiagonalBand
  className="w-[90px] h-[28px]"
  bodyColor="#4A4A4A"
  edgeColor="#E6A52E"
  cutColor="#242424"
  leftInclined
  rightInclined
/>
*/

type DiagonalBandDirection = 'in' | 'out';

type DiagonalBandProps = {
  backgroundColor?: string;
  bodyColor?: string;
  className?: string;
  cutColor?: string;
  diagonalWidth?: number;
  edgeBleed?: number;
  edgeColor?: string;
  edgeFillColor?: string;
  fillColor?: string;
  height?: DimensionValue;
  hookId?: string;
  leftAngle?: number;
  leftDirection?: DiagonalBandDirection;
  leftInclined?: boolean;
  rightAngle?: number;
  rightDirection?: DiagonalBandDirection;
  rightInclined?: boolean;
  style?: StyleProp<ViewStyle>;
  width?: DimensionValue;
};

function hookProps(id?: string) {
  return id
    ? {
        nativeID: id,
        testID: id,
      }
    : {};
}

export function DiagonalBand({
  backgroundColor,
  bodyColor,
  className,
  cutColor,
  diagonalWidth = 8,
  edgeBleed = 0,
  edgeColor,
  edgeFillColor,
  fillColor,
  height,
  hookId,
  leftAngle = 9,
  leftDirection = 'out',
  leftInclined = false,
  rightAngle = 9,
  rightDirection = 'out',
  rightInclined = false,
  style,
  width,
}: DiagonalBandProps) {
  const effectiveBodyColor = bodyColor ?? fillColor ?? 'transparent';
  const effectiveEdgeColor = edgeColor ?? edgeFillColor ?? effectiveBodyColor;
  const effectiveCutColor = cutColor ?? backgroundColor ?? 'transparent';
  const leftAngleValue = resolveEdgeAngle('left', leftDirection, leftAngle);
  const rightAngleValue = resolveEdgeAngle('right', rightDirection, rightAngle);
  const leftCutWidth = leftInclined ? resolveBandWidth(height, leftAngle, diagonalWidth) : 0;
  const rightCutWidth = rightInclined ? resolveBandWidth(height, rightAngle, diagonalWidth) : 0;
  const hasExplicitWidth = width !== undefined || Boolean(className?.match(/\bw-/));
  const resolvedWidth = width ?? (!hasExplicitWidth && (leftInclined || rightInclined) ? leftCutWidth + rightCutWidth : undefined);

  return (
    <View
      className={`relative flex-row overflow-hidden ${className ?? ''}`}
      style={[{ backgroundColor: effectiveBodyColor, height, width: resolvedWidth }, style]}
      {...hookProps(hookId)}
    >
      {leftInclined ? (
        <>
          <DiagonalBandBase color={effectiveCutColor} hookId={hookId ? `${hookId}-left-cut` : undefined} width={leftCutWidth / 2} />
          <DiagonalBandBase color={effectiveBodyColor} hookId={hookId ? `${hookId}-left-body` : undefined} width={leftCutWidth / 2} />
        </>
      ) : null}

      <View
        className={hasExplicitWidth ? 'h-full flex-1' : 'h-full'}
        style={{ backgroundColor: effectiveBodyColor, width: hasExplicitWidth ? undefined : 0 }}
        {...hookProps(hookId ? `${hookId}-body` : undefined)}
      />

      {leftInclined ? (
        <DiagonalBandEdge
          angle={leftAngleValue}
          edgeBleed={edgeBleed}
          diagonalWidth={diagonalWidth}
          fillColor={effectiveEdgeColor}
          hookId={hookId ? `${hookId}-left-edge` : undefined}
          side="left"
          totalWidth={leftCutWidth}
        />
      ) : null}

      {rightInclined ? (
        <>
          <DiagonalBandBase color={effectiveBodyColor} hookId={hookId ? `${hookId}-right-body` : undefined} width={rightCutWidth / 2} />
          <DiagonalBandBase color={effectiveCutColor} hookId={hookId ? `${hookId}-right-cut` : undefined} width={rightCutWidth / 2} />
        </>
      ) : null}

      {rightInclined ? (
        <DiagonalBandEdge
          angle={rightAngleValue}
          edgeBleed={edgeBleed}
          diagonalWidth={diagonalWidth}
          fillColor={effectiveEdgeColor}
          hookId={hookId ? `${hookId}-right-edge` : undefined}
          side="right"
          totalWidth={rightCutWidth}
        />
      ) : null}
    </View>
  );
}

function DiagonalBandBase({
  color,
  hookId,
  width,
}: {
  color: string;
  hookId?: string;
  width: number;
}) {
  return <View className="h-full" style={{ backgroundColor: color, width }} {...hookProps(hookId)} />;
}

function DiagonalBandEdge({
  angle,
  diagonalWidth,
  edgeBleed,
  fillColor,
  hookId,
  side,
  totalWidth,
}: {
  angle: number;
  diagonalWidth: number;
  edgeBleed: number;
  fillColor: string;
  hookId?: string;
  side: 'left' | 'right';
  totalWidth: number;
}) {
  const edgeWidth = diagonalWidth + edgeBleed;
  const edgeOffset = Math.max(0, (totalWidth - diagonalWidth) / 2 - edgeBleed / 2);

  return (
    <View
      className="absolute"
      style={{
        backgroundColor: fillColor,
        bottom: -8 - edgeBleed,
        left: side === 'left' ? edgeOffset : undefined,
        right: side === 'right' ? edgeOffset : undefined,
        top: -8 - edgeBleed,
        transform: [{ skewX: `${angle}deg` }],
        width: edgeWidth,
      }}
      {...hookProps(hookId)}
    />
  );
}

function resolveEdgeAngle(side: 'left' | 'right', direction: DiagonalBandDirection, angle: number) {
  if (side === 'left') {
    return direction === 'out' ? -angle : angle;
  }

  return direction === 'out' ? angle : -angle;
}

function resolveBandWidth(height: DimensionValue | undefined, angle: number, diagonalWidth: number) {
  if (typeof height !== 'number') {
    return diagonalWidth * 2;
  }

  const skewCompensation = Math.ceil(Math.tan((Math.abs(angle) * Math.PI) / 180) * height);

  return diagonalWidth + skewCompensation;
}
