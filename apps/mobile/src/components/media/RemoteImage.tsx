import { Image as ExpoImage, type ImageContentFit } from 'expo-image';
import { PixelRatio, type ImageResizeMode, type ImageStyle, type StyleProp } from 'react-native';

import { env } from '../../config/env';

type RemoteImageProps = {
  accessibilityLabel?: string;
  // Rendered size in layout points. When given and the image lives in this project's public
  // Storage, the server returns a copy at that size times the screen density (same framing as
  // `resizeMode` would produce on the device), instead of the full original.
  displayHeight?: number;
  displayWidth?: number;
  nativeID?: string;
  onError?: () => void;
  resizeMode?: ImageResizeMode;
  style?: StyleProp<ImageStyle>;
  testID?: string;
  uri: string;
};

const CONTENT_FIT_BY_RESIZE_MODE: Record<ImageResizeMode, ImageContentFit> = {
  center: 'none',
  contain: 'contain',
  cover: 'cover',
  none: 'none',
  repeat: 'cover',
  stretch: 'fill',
};

// Drop-in for <Image source={{ uri }} /> on remote avatars and crests: same fit and styles, plus
// memory and disk cache (the decoded image is reused when the component mounts again) and no
// fade-in, so it looks exactly like the React Native Image it replaces.
export function RemoteImage({
  accessibilityLabel,
  displayHeight,
  displayWidth,
  nativeID,
  onError,
  resizeMode = 'cover',
  style,
  testID,
  uri,
}: RemoteImageProps) {
  return (
    <ExpoImage
      accessibilityLabel={accessibilityLabel}
      cachePolicy="memory-disk"
      contentFit={CONTENT_FIT_BY_RESIZE_MODE[resizeMode]}
      nativeID={nativeID}
      onError={onError}
      source={{ uri: buildImageVariantUri(uri, displayWidth, displayHeight, resizeMode) }}
      style={style}
      testID={testID}
      transition={0}
    />
  );
}

const STORAGE_OBJECT_SEGMENT = '/storage/v1/object/public/';
const STORAGE_RENDER_SEGMENT = '/storage/v1/render/image/public/';
// Pixel sizes are rounded up to these steps so the same image shown at close sizes shares one
// cached variant.
const SIZE_STEP_PX = 64;
const MAX_VARIANT_PX = 2048;

export function buildImageVariantUri(
  uri: string,
  displayWidth?: number,
  displayHeight?: number,
  resizeMode: ImageResizeMode = 'cover',
) {
  const supabaseUrl = env.supabaseUrl?.replace(/\/+$/, '');

  if (
    !supabaseUrl ||
    !displayWidth ||
    !displayHeight ||
    (resizeMode !== 'cover' && resizeMode !== 'contain') ||
    !uri.startsWith(`${supabaseUrl}${STORAGE_OBJECT_SEGMENT}`)
  ) {
    return uri;
  }

  // Scale the display box up to the next size step on its larger side, keeping its exact aspect
  // ratio: the server then crops (cover) or fits (contain) exactly like the device would.
  const largestSidePx = Math.max(displayWidth, displayHeight) * PixelRatio.get();
  const targetLargestSidePx = Math.min(MAX_VARIANT_PX, Math.ceil(largestSidePx / SIZE_STEP_PX) * SIZE_STEP_PX);
  const scale = targetLargestSidePx / Math.max(displayWidth, displayHeight);
  const [path, query] = uri.split('?');
  const params = new URLSearchParams(query ?? '');

  params.set('width', String(Math.max(1, Math.round(displayWidth * scale))));
  params.set('height', String(Math.max(1, Math.round(displayHeight * scale))));
  params.set('resize', resizeMode);
  params.set('quality', '90');
  // Keep the original format (no automatic WebP conversion).
  params.set('format', 'origin');

  return `${path.replace(STORAGE_OBJECT_SEGMENT, STORAGE_RENDER_SEGMENT)}?${params.toString()}`;
}
