import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Pressable, ScrollView, Platform, Dimensions } from 'react-native';
import Slider from '@react-native-community/slider';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../redux/store/store';
import { setEqualizerSettings } from '../../redux/store/player/playerSlice';
import { audioPlayer } from '../../services/audio/AudioPlayerService';
import { useThemeColor, useAccentColor } from '../../hooks/use-theme-color';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const EQ_PREVIEW_THROTTLE_MS = 80;

interface EqualizerModalProps {
  visible: boolean;
  onClose: () => void;
}

export const EqualizerModal: React.FC<EqualizerModalProps> = ({ visible, onClose }) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const accentColor = useAccentColor();
  const textColor = useThemeColor({}, 'text');
  const isDark = useSelector((state: RootState) => state.theme.isDarkMode);

  const { enabled, bandLevels, currentPreset } = useSelector((state: RootState) => state.player.equalizerSettings);
  
  const [bands, setBands] = useState<{ freq: number }[]>([]);
  const [presets, setPresets] = useState<string[]>([]);
  const [minMax, setMinMax] = useState({ min: -1500, max: 1500 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localLevels, setLocalLevels] = useState<number[]>([]);
  const [pendingPreset, setPendingPreset] = useState<string | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const previewTimersRef = useRef<Array<ReturnType<typeof setTimeout> | null>>([]);
  const latestPreviewRef = useRef<number[]>([]);
  const lastPreviewAtRef = useRef<number[]>([]);
  const bandLevelsRef = useRef(bandLevels);

  const clearPreviewTimer = useCallback((index: number) => {
    const timer = previewTimersRef.current[index];
    if (timer) {
      clearTimeout(timer);
      previewTimersRef.current[index] = null;
    }
    audioPlayer.cancelEqualizerBandPreview(index);
  }, []);

  const clearPreviewTimers = useCallback(() => {
    previewTimersRef.current.forEach((timer, index) => {
      if (timer) {
        clearTimeout(timer);
        previewTimersRef.current[index] = null;
      }
    });
    audioPlayer.cancelEqualizerBandPreview();
  }, []);

  const scheduleBandPreview = useCallback((index: number, value: number) => {
    latestPreviewRef.current[index] = value;

    const runPreview = () => {
      previewTimersRef.current[index] = null;
      lastPreviewAtRef.current[index] = Date.now();
      audioPlayer.previewEqualizerBandLevel(index, latestPreviewRef.current[index] ?? value);
    };

    const elapsed = Date.now() - (lastPreviewAtRef.current[index] ?? 0);
    if (elapsed >= EQ_PREVIEW_THROTTLE_MS) {
      clearPreviewTimer(index);
      runPreview();
      return;
    }

    if (!previewTimersRef.current[index]) {
      previewTimersRef.current[index] = setTimeout(runPreview, EQ_PREVIEW_THROTTLE_MS - elapsed);
    }
  }, [clearPreviewTimer]);

  const updateLocalLevel = useCallback((index: number, value: number) => {
    setLocalLevels((previousLevels) => {
      const baseLevels = previousLevels.length > 0 ? previousLevels : bandLevels;
      if (baseLevels[index] === value) return previousLevels;

      const nextLevels = [...baseLevels];
      nextLevels[index] = value;
      return nextLevels;
    });
  }, [bandLevels]);

  // Sync local levels when Redux bandLevels change (e.g. from preset selection or restoration)
  useEffect(() => {
    bandLevelsRef.current = bandLevels;
    if (bandLevels && bandLevels.length > 0) {
      setLocalLevels(bandLevels);
    }
  }, [bandLevels]);

  const loadData = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    
    try {
      setLoading(true);
      setError(null);
      
      // Fetch bands
      const bandData = await audioPlayer.getEqualizerBands();
      if (bandData && bandData.count > 0) {
        setBands(bandData.bands.map(freq => ({ freq })));
        setMinMax({ min: bandData.min, max: bandData.max });
        
        // Ensure Redux has the latest levels if they're empty
        if (bandLevelsRef.current.length === 0) {
          dispatch(setEqualizerSettings({ bandLevels: bandData.levels }));
        }
      } else {
        throw new Error("Failed to initialize equalizer bands.");
      }

      // Fetch presets
      const presetData = await audioPlayer.getEqualizerPresets();
      setPresets(presetData);
      setLoading(false);
    } catch (err: any) {
      console.error("Equalizer load error:", err);
      setError(err.message || "Failed to load equalizer settings");
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    if (visible) {
      loadData();
    } else {
      clearPreviewTimers();
    }
  }, [visible, loadData, clearPreviewTimers]);

  useEffect(() => clearPreviewTimers, [clearPreviewTimers]);

  const handleToggle = async () => {
    if (isToggling || pendingPreset) return;

    const newState = !enabled;
    if (!newState) {
      clearPreviewTimers();
    }

    setIsToggling(true);
    // Optimistically update the UI state
    dispatch(setEqualizerSettings({ enabled: newState }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const success = await audioPlayer.setEqualizerEnabled(newState);
      if (!success) {
        // Revert on failure
        dispatch(setEqualizerSettings({ enabled: !newState }));
      }
    } catch (err) {
      console.error("Failed to toggle equalizer:", err);
      dispatch(setEqualizerSettings({ enabled: !newState }));
    } finally {
      setIsToggling(false);
    }
  };

  const handleBandValueChange = (index: number, value: number) => {
    const roundedValue = Math.round(value);
    updateLocalLevel(index, roundedValue);
    scheduleBandPreview(index, roundedValue);
  };

  const handleBandChangeComplete = (index: number, value: number) => {
    const roundedValue = Math.round(value);
    updateLocalLevel(index, roundedValue);
    clearPreviewTimer(index);
    audioPlayer.setEqualizerBandLevel(index, roundedValue);
  };

  const handlePresetSelect = async (index: number, name: string) => {
    if (isToggling || pendingPreset) return;

    clearPreviewTimers();
    setPendingPreset(name);
    // Optimistically update the UI state
    dispatch(setEqualizerSettings({ enabled: true, currentPreset: name }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      await audioPlayer.applyEqualizerPreset(index, name);
    } catch (err) {
      console.error("Failed to apply preset:", err);
    } finally {
      setPendingPreset(null);
    }
  };

  if (Platform.OS !== 'android') return null;

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View 
          entering={FadeIn}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        >
          <TouchableOpacity 
            style={StyleSheet.absoluteFill} 
            activeOpacity={1} 
            onPress={onClose} 
          />
        </Animated.View>
        
        <Animated.View 
          entering={SlideInDown.springify().damping(20).stiffness(90)}
          style={[
            styles.modalContainer, 
            { 
              backgroundColor: isDark ? '#151718' : '#FFFFFF',
              paddingBottom: Math.max(insets.bottom, 24),
              maxHeight: Dimensions.get('window').height * 0.85
            }
          ]}
        >
          <View style={styles.handle} />
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: textColor }]}>Equalizer</Text>
              <Text style={styles.subtitle}>Fine-tune your sound</Text>
            </View>
            
            <TouchableOpacity 
              onPress={handleToggle}
              disabled={isToggling || !!pendingPreset}
              style={[
                styles.toggleBtn, 
                { 
                  backgroundColor: enabled ? accentColor : (isDark ? '#2D3748' : '#E2E8F0'),
                  opacity: (isToggling || !!pendingPreset) ? 0.7 : 1
                }
              ]}
            >
              <Text style={[styles.toggleText, { color: enabled ? '#FFF' : textColor }]}>
                {enabled ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Sliders Container */}
          <View style={[styles.eqContainer, { opacity: enabled ? 1 : 0.4 }]} pointerEvents={enabled ? 'auto' : 'none'}>
            {loading ? (
              <View style={styles.placeholder}>
                <Text style={{ color: muted }}>Initializing bands...</Text>
              </View>
            ) : error ? (
              <View style={styles.placeholder}>
                <Text style={{ color: '#E53E3E', marginBottom: 12 }}>{error}</Text>
                <TouchableOpacity onPress={loadData} style={styles.retryBtn}>
                  <Text style={{ color: accentColor, fontWeight: 'bold' }}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ flex: 1 }}>
                {bands.length > 0 ? (
                  <View style={styles.bandsWrapper}>
                    {bands.map((band, i) => (
                      <View key={i} style={styles.bandColumn}>
                        <Text style={styles.freqText}>
                          {band.freq >= 1000 ? `${(band.freq/1000).toFixed(1)}k` : band.freq}
                        </Text>
                        <View style={styles.sliderWrapper}>
                          <Slider
                            style={styles.slider}
                            minimumValue={minMax.min}
                            maximumValue={minMax.max}
                            value={localLevels[i] ?? bandLevels[i] ?? 0}
                            onValueChange={(val) => handleBandValueChange(i, val)}
                            onSlidingComplete={(val) => handleBandChangeComplete(i, val)}
                            step={100}
                            minimumTrackTintColor={accentColor}
                            maximumTrackTintColor={isDark ? '#2D3748' : '#CBD5E0'}
                            thumbTintColor={accentColor}
                          />
                        </View>
                        <Text style={styles.levelText}>
                          {Math.round((localLevels[i] ?? bandLevels[i] ?? 0) / 100)}dB
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.placeholder}>
                    <Text style={{ color: muted }}>No equalizer bands found.</Text>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Presets */}
          <Text style={[styles.sectionLabel, { color: textColor }]}>Presets</Text>
          <View style={styles.presetsContainer}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              keyboardShouldPersistTaps="always"
              contentContainerStyle={styles.presetsList}
            >
              {presets.map((name, i) => {
                const isSelected = currentPreset === name || pendingPreset === name;

                return (
                  <Pressable
                    key={i}
                    onPress={() => handlePresetSelect(i, name)}
                    disabled={isToggling || !!pendingPreset}
                    android_ripple={{ color: isDark ? '#4A5568' : '#E2E8F0', borderless: false }}
                    hitSlop={6}
                    style={[
                      styles.presetChip,
                      { 
                        backgroundColor: isSelected ? accentColor : (isDark ? '#2D3748' : '#F7FAFC'),
                        borderColor: isSelected ? accentColor : (isDark ? '#4A5568' : '#E2E8F0'),
                        opacity: (isToggling || !!pendingPreset) 
                          ? (isSelected ? 0.85 : 0.5) 
                          : 1,
                      }
                    ]}
                  >
                    <Text style={[
                      styles.presetText, 
                      { color: isSelected ? '#FFF' : (isDark ? '#A0AEC0' : '#4A5568') }
                    ]}>
                      {name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <TouchableOpacity 
            style={[
              styles.closeBtn, 
              { 
                backgroundColor: isDark ? '#2D3748' : '#F7FAFC',
                opacity: (isToggling || !!pendingPreset) ? 0.5 : 1
              }
            ]} 
            disabled={isToggling || !!pendingPreset}
            onPress={onClose}
          >
            <Text style={[styles.closeBtnText, { color: textColor }]}>Close</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const muted = '#718096';

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalContainer: {
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    padding: 20,
    paddingTop: 12,
    width: '100%',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 20,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(128, 128, 128, 0.3)',
    alignSelf: 'center',
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    color: muted,
    marginTop: 2,
  },
  toggleBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 70,
    alignItems: 'center',
  },
  toggleText: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  eqContainer: {
    height: 220,
    marginBottom: 24,
  },
  bandsWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  bandColumn: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    minWidth: 0,
  },
  sliderWrapper: {
    height: 160,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slider: {
    width: 140, 
    height: 46,
    transform: [{ rotate: '-90deg' }],
  },
  freqText: {
    fontSize: 10,
    color: muted,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  levelText: {
    fontSize: 10,
    color: muted,
    marginTop: 8,
    textAlign: 'center',
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  presetsContainer: {
    height: 48,
  },
  presetsList: {
    alignItems: 'center',
  },
  presetChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '600',
  },
  closeBtn: {
    marginTop: 10,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  closeBtnText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
  }
});
