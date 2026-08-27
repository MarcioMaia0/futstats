import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type ImageResizeMode,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const fallbackPlayerAthleteImage = require('../../assets/player-frames/fallback-player-athlete.png');

type AngledImageTiltDirection = 'left' | 'right';

type AngledImageProps = {
  backgroundColor?: string;
  fallback?: ReactNode;
  height: number;
  imageStyle?: StyleProp<ImageStyle>;
  imageUri?: string | null;
  leftBorderColor?: string;
  leftBorderWidth?: number;
  nativeID?: string;
  resizeMode?: ImageResizeMode;
  rightBorderColor?: string;
  rightBorderWidth?: number;
  skewDeg?: number;
  source?: ImageSourcePropType | null;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  tiltDirection?: AngledImageTiltDirection;
  width: number;
};

export function AngledImage({
  backgroundColor = 'transparent',
  fallback,
  height,
  imageStyle,
  imageUri = null,
  leftBorderColor = 'transparent',
  leftBorderWidth = 0,
  nativeID,
  resizeMode = 'cover',
  rightBorderColor = 'transparent',
  rightBorderWidth = 0,
  skewDeg = 10,
  source = null,
  style,
  testID,
  tiltDirection = 'right',
  width,
}: AngledImageProps) {
  const [didImageFail, setDidImageFail] = useState(false);
  const normalizedSkewDeg = Math.max(0, Math.abs(skewDeg));
  const signedSkewDeg = tiltDirection === 'right' ? -normalizedSkewDeg : normalizedSkewDeg;
  const imageSource = didImageFail ? null : source ?? (imageUri ? { uri: imageUri } : null);
  const compensation = Math.ceil(Math.tan((normalizedSkewDeg * Math.PI) / 180) * height) + leftBorderWidth + rightBorderWidth;
  const imageWidth = width + compensation;

  useEffect(() => {
    setDidImageFail(false);
  }, [imageUri, source]);

  return (
    <View
      nativeID={nativeID}
      style={[
        styles.container,
        {
          backgroundColor,
          borderLeftColor: leftBorderColor,
          borderLeftWidth: leftBorderWidth,
          borderRightColor: rightBorderColor,
          borderRightWidth: rightBorderWidth,
          height,
          transform: [{ skewX: `${signedSkewDeg}deg` }],
          width,
        },
        style,
      ]}
      testID={testID}
    >
      <View
        style={[
          styles.content,
          {
            height,
            marginLeft: -compensation / 2 - 2,
            transform: [{ skewX: `${-signedSkewDeg}deg` }],
            width: imageWidth,
          },
        ]}
      >
        {imageSource ? (
          <Image 
            onError={() => setDidImageFail(true)}
            resizeMode={resizeMode} 
            source={imageSource} 
            style={[styles.image, imageStyle]} 
          />
        ) : (
          fallback ?? (
            <Image resizeMode={resizeMode} source={fallbackPlayerAthleteImage} style={[styles.image, imageStyle]} />
          )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    alignItems: 'center',
    height: '100%',
    justifyContent: 'center',
    width: '100%',
  },
  image: {
    height: '105%',
    width: '105%',
  },
});
