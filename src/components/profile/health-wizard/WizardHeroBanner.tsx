import React, { useEffect } from 'react'
import { Text, View } from 'react-native'
import { Image, type ImageSource } from 'expo-image'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'

export interface WizardHeroBannerProps {
  imageSource: ImageSource
  title: string
  subtitle: string
}

export const WizardHeroBanner: React.FC<WizardHeroBannerProps> = ({
  imageSource,
  title,
  subtitle,
}) => {
  const floatY = useSharedValue(0)
  const breatheScale = useSharedValue(1)

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 1600, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    )
    breatheScale.value = withRepeat(
      withSequence(
        withTiming(1.03, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    )
  }, [floatY, breatheScale])

  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }, { scale: breatheScale.value }],
  }))

  return (
    <View className="mb-5">
      <View className="h-44 w-full bg-white items-center justify-center overflow-hidden">
        <Animated.View style={[{ width: '100%', height: '100%' }, animatedImageStyle]}>
          <Image
            source={imageSource}
            style={{ width: '100%', height: '100%' }}
            contentFit="contain"
            transition={200}
          />
        </Animated.View>
      </View>
      <View className="pt-2">
        <Text className="text-base font-extrabold text-slate-900 text-center">{title}</Text>
        <Text className="text-xs text-slate-500 mt-1 leading-4 text-center">{subtitle}</Text>
      </View>
    </View>
  )
}
