import { Image } from "expo-image";
import React, { useRef, useEffect, useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, Platform, useWindowDimensions } from "react-native";
import Animated, { 
  useAnimatedStyle, 
  useSharedValue, 
  useAnimatedScrollHandler,
  interpolate,
  Extrapolate,
  SharedValue
} from 'react-native-reanimated';
import { Track } from '../../types';
import { useAccentColor } from '../../hooks/use-theme-color';
import { Ionicons } from "@expo/vector-icons";
const AnimatedExpoImage = Animated.createAnimatedComponent(Image);

// Carousel Dimensions
interface AlbumArtCarouselProps {
  queue: Track[];
  currentTrack: Track;
  onTrackChange: (index: number) => void;
  currentIndex: number;
  animatedImageStyle?: any;
  glowIntensity?: SharedValue<number>;
}

const CarouselItem = ({ 
  track, 
  index, 
  scrollX, 
  animatedImageStyle,
  glowIntensity,
  itemWidth,
  coverSize,
}: { 
  track: Track; 
  index: number; 
  scrollX: SharedValue<number>;
  animatedImageStyle?: any;
  glowIntensity?: SharedValue<number>;
  itemWidth: number;
  coverSize: number;
}) => {
  const accentColor = useAccentColor();

  const scrollAnimatedStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * itemWidth,
      index * itemWidth,
      (index + 1) * itemWidth,
    ];

    const scale = interpolate(
      scrollX.value,
      inputRange,
      [0.85, 1, 0.85],
      Extrapolate.CLAMP
    );

    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.5, 1, 0.5],
      Extrapolate.CLAMP
    );

    return {
      transform: [{ scale }],
      opacity,
    };
  });

  const glowStyle = useAnimatedStyle(() => {
    if (!glowIntensity) return { opacity: 0 };
    
    // Only show glow if this is the active-ish item
    const distance = Math.abs(scrollX.value - (index * itemWidth));
    const opacityMult = interpolate(distance, [0, itemWidth / 2], [1, 0], Extrapolate.CLAMP);

    return {
      opacity: glowIntensity.value * 0.4 * opacityMult,
      transform: [{ scale: 1.15 }],
    };
  });

  return (
    <View style={[styles.itemContainer, { width: itemWidth }]}>
      {/* Background layer for the glow */}
      <View 
        style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center', zIndex: -1 }]}
        pointerEvents="none"
      >
        <AnimatedExpoImage 
          source={track.image ? { uri: track.image } : undefined}
          style={[
            styles.glowBackground, 
            glowStyle,
            { width: coverSize, height: coverSize, borderRadius: coverSize }
          ]}
          blurRadius={Platform.OS === 'ios' ? 60 : 20}
          contentFit="cover"
        />
      </View>

      {/* Main Artwork Container */}
      <Animated.View style={[
        scrollAnimatedStyle, 
        { width: coverSize, height: coverSize, zIndex: 10, justifyContent: 'center', alignItems: 'center' }
      ]}>
        <Animated.View style={[
          styles.albumArtWrapper,
          animatedImageStyle,
          { width: '100%', height: '100%', backgroundColor: 'rgba(255, 255, 255, 0.05)' }
        ]}>
          <Image
            source={track.image ? { uri: track.image } : undefined}
            style={[styles.albumArt, { width: '100%', height: '100%', borderRadius: 24 }]}
            contentFit="cover"
          />
          {!track.image && (
            <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]}>
              <Ionicons name="musical-notes" size={itemWidth * 0.3} color={accentColor + "40"} />
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </View>
  );
};

export const AlbumArtCarousel = React.memo(({
  queue,
  currentTrack,
  onTrackChange,
  currentIndex,
  animatedImageStyle,
  glowIntensity
}: AlbumArtCarouselProps) => {
  const { width, height } = useWindowDimensions();
  const isShortScreen = height < 750;
  const itemWidth = isShortScreen ? Math.min(width * 0.6, height * 0.28) : width * 0.72;
  const itemSpacing = (width - itemWidth) / 2;
  const coverSize = itemWidth;
  const scrollX = useSharedValue(0);
  const flatListRef = useRef<FlatList>(null);
  const carouselQueue = useMemo(() => {
    if (queue.length === 0) {
      return [currentTrack];
    }

    if (currentIndex >= 0) {
      return queue;
    }

    return [currentTrack, ...queue.filter((track) => track.id !== currentTrack.id)];
  }, [currentIndex, currentTrack, queue]);
  const activeIndex = currentIndex >= 0 ? currentIndex : 0;
  const isUserScrolling = useRef(false);
  const isMountedRef = useRef(false);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const getItemLayout = useCallback((_: any, index: number) => ({
    length: itemWidth,
    offset: itemWidth * index,
    index,
  }), [itemWidth]);

  // Sync list position when currentTrack changes (e.g. from player controls)
  useEffect(() => {
    if (flatListRef.current && carouselQueue.length > 0) {
      const shouldAnimate = isMountedRef.current;
      flatListRef.current.scrollToOffset({
        offset: activeIndex * itemWidth,
        animated: shouldAnimate,
      });
      isMountedRef.current = true;
    }
  }, [activeIndex, carouselQueue.length, itemWidth]);

  return (
    <View style={[styles.container, { height: coverSize + 40 }]}>
      <Animated.FlatList
        ref={flatListRef as any}
        data={carouselQueue}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={itemWidth}
        decelerationRate="fast"
        getItemLayout={getItemLayout as any}
        initialScrollIndex={activeIndex}
        contentContainerStyle={{
          paddingHorizontal: itemSpacing,
          alignItems: 'center',
         }}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          isUserScrolling.current = true;
        }}
        onMomentumScrollEnd={(e) => {
          if (!isUserScrolling.current) return;
          isUserScrolling.current = false;

          const newIndex = Math.round(e.nativeEvent.contentOffset.x / itemWidth);
          if (newIndex !== activeIndex) {
            const queueIndex = currentIndex >= 0 ? newIndex : newIndex - 1;
            if (queueIndex >= 0 && queueIndex < queue.length) {
              onTrackChange(queueIndex);
            }
          }
        }}
        renderItem={({ item, index }) => (
          <CarouselItem 
            track={item} 
            index={index} 
            scrollX={scrollX} 
            animatedImageStyle={index === activeIndex ? animatedImageStyle : undefined}
            glowIntensity={index === activeIndex ? glowIntensity : undefined}
            itemWidth={itemWidth}
            coverSize={coverSize}
          />
        )}
        windowSize={3}
        maxToRenderPerBatch={3}
        initialNumToRender={3}
        removeClippedSubviews={Platform.OS === 'android'}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginVertical: 20,
  },
  itemContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  albumArtWrapper: {
    borderRadius: 24,
    backgroundColor: '#000', // Fix for Android elevation rendering as a black box
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  albumArt: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  glowBackground: {
    position: 'absolute',
    opacity: 0,
    zIndex: -1, // Ensure it's behind the cover
  },
});
