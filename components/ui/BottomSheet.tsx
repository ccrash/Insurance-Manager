import React from 'react'
import { Modal, Pressable, View, Text, Animated, Dimensions } from 'react-native'

interface BottomSheetProps {
  visible: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  height?: number
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,
  title,
  children,
  height = Dimensions.get('window').height * 0.6,
}) => {
  const slideAnim = React.useRef(new Animated.Value(height)).current

  React.useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start()
    } else {
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 250,
        useNativeDriver: true,
      }).start()
    }
  }, [visible, height])

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        className="flex-1 bg-black/50"
        onPress={onClose}
        accessible={false}
      >
        <Animated.View
          style={{
            transform: [{ translateY: slideAnim }],
          }}
          className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-3xl"
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            {/* Handle */}
            <View className="items-center py-3">
              <View className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full" />
            </View>

            {/* Header */}
            <View className="px-6 pb-4 border-b border-gray-200 dark:border-gray-700">
              <Text className="text-2xl font-bold text-text dark:text-white">
                {title}
              </Text>
            </View>

            {/* Content */}
            <View style={{ height }}>{children}</View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  )
}
