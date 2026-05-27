import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Linking,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import Slider from "@react-native-community/slider";
import * as Speech from "expo-speech";
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/appStore";
import {
  getElevenLabsVoices,
  ElevenLabsVoice,
  elevenLabsSpeak,
  isElevenLabsVoice,
  toPrefixedVoiceId,
  toRawVoiceId,
} from "@/lib/elevenlabs";
import {
  curateElevenLabsVoices,
  CURATED_VOICE_PROFILES,
  getCuratedVoiceProfileByName,
  getCuratedVoiceProfileById,
  getVoiceGender,
  getVoiceAvatar,
  type CuratedVoiceProfile,
} from "@/constants/voiceCatalog";
import {
  Spacing,
  FontSize,
  Fonts,
  Radius,
  MIN_TOUCH_TARGET,
  MaxFontScale,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import NavBar from "@/components/NavBar";
import { useTheme } from "@/lib/theme";

type CuratedElevenLabsVoice = ElevenLabsVoice & {
  curatedProfile: CuratedVoiceProfile;
};

async function playElevenLabsPreview(
  rawVoiceId: string,
  sampleText: string,
): Promise<AudioPlayer | null> {
  const mp3 = await elevenLabsSpeak(rawVoiceId, sampleText);
  if (!mp3) return null;
  const audioFile = new File(
    Paths.cache,
    `preview_${rawVoiceId}_${Date.now()}.mp3`,
  );
  audioFile.create({ overwrite: true });
  audioFile.write(mp3);
  const player = createAudioPlayer(
    { uri: audioFile.uri },
    { updateInterval: 250 },
  );
  player.play();
  return player;
}

// ── VoiceAvatarCircle — gradient circle with pulsing ring when playing ──────
type VoiceAvatarCircleProps = Readonly<{
  profileKey: string | null;
  voiceName: string;
  playing: boolean;
  size?: number;
}>;

function VoiceAvatarCircle({
  profileKey,
  voiceName,
  playing,
  size = 56,
}: VoiceAvatarCircleProps) {
  const avatar = profileKey ? getVoiceAvatar(profileKey) : null;
  const ringScale = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!playing) {
      ringScale.setValue(1);
      ringOpacity.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(ringScale, {
            toValue: 1.45,
            duration: 900,
            useNativeDriver: true,
          }),
          Animated.timing(ringScale, {
            toValue: 1,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(ringOpacity, {
            toValue: 0.55,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.timing(ringOpacity, {
            toValue: 0,
            duration: 780,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [playing]);

  const gradientColors = avatar?.gradientColors ?? ["#5A6EFF", "#0A84FF"];
  const accentColor = avatar?.accentColor ?? "#5A6EFF";
  const initials = avatar?.initials ?? voiceName.slice(0, 2).toUpperCase();
  const r = size / 2;

  return (
    <View
      style={{
        width: size,
        height: size,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {/* Pulsing ring */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          width: size,
          height: size,
          borderRadius: r,
          borderWidth: 2.5,
          borderColor: accentColor,
          opacity: ringOpacity,
          transform: [{ scale: ringScale }],
        }}
      />
      {/* Gradient circle */}
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: size,
          height: size,
          borderRadius: r,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text
          style={{
            fontSize: size * 0.3,
            fontFamily: Fonts.black,
            color: "#FFFFFF",
            letterSpacing: 0.5,
          }}
          maxFontSizeMultiplier={1}
          accessibilityLabel={`${voiceName} avatar`}
        >
          {initials}
        </Text>
      </LinearGradient>
    </View>
  );
}

function PlayingWaveform({ accentColor }: { accentColor?: string }) {
  // 5 bars with independent animation durations for organic feel
  const DURATIONS = [240, 310, 190, 280, 220];
  const bars = useRef(DURATIONS.map(() => new Animated.Value(6))).current;
  const { colors } = useTheme();
  const barColor = accentColor ?? colors.primary;

  useEffect(() => {
    const loops = bars.map((bar, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(bar, {
            toValue: 22,
            duration: DURATIONS[index],
            useNativeDriver: false, // height is not native-driver compatible
          }),
          Animated.timing(bar, {
            toValue: 6,
            duration: DURATIONS[index],
            useNativeDriver: false,
          }),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [bars]);

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 3,
        height: 22,
      }}
    >
      {bars.map((bar, index) => (
        <Animated.View
          key={index}
          style={{
            width: 4,
            height: bar, // animate height directly — grows upward from baseline
            borderRadius: 2,
            backgroundColor: barColor,
          }}
        />
      ))}
      <Text
        style={{
          color: barColor,
          fontFamily: Fonts.semibold,
          fontSize: FontSize.sm,
          marginLeft: 6,
          alignSelf: "center",
        }}
        maxFontSizeMultiplier={MaxFontScale.body}
      >
        playing...
      </Text>
    </View>
  );
}

export default function VoiceSettingsScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        title: { color: colors.text },
        sliderSection: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        sliderLabel: { color: colors.text },
        sliderValue: { color: colors.primary },
        sliderEnd: { color: colors.textMuted },
        sectionTitle: { color: colors.textMuted },
        elBadge: { backgroundColor: colors.primary },
        elBadgeText: { color: colors.white },
        voiceItem: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        voiceItemActive: {
          borderColor: colors.primary,
          backgroundColor: colors.primaryLight,
        },
        voiceName: { color: colors.text },
        voiceNameActive: { color: colors.primaryDark },
        voiceDesc: { color: colors.textSecondary },
        genderPill: {
          backgroundColor: colors.surfaceSecondary,
          borderColor: colors.border,
        },
        genderPillText: { color: colors.textSecondary },
        aiBadge: { backgroundColor: colors.primaryLight },
        aiBadgeText: { color: colors.primary },
        loadingText: { color: colors.textMuted },
        emptyText: { color: colors.textMuted },
        saveBtn: { backgroundColor: colors.primary },
        saveBtnText: { color: colors.white },
      }),
    [colors],
  );
  const session = useAppStore((s) => s.session);
  const profile = useAppStore((s) => s.profile);
  const setProfile = useAppStore((s) => s.setProfile);
  const [deviceVoices, setDeviceVoices] = useState<Speech.Voice[]>([]);
  const [personalVoices, setPersonalVoices] = useState<Speech.Voice[]>([]);
  const [elVoices, setElVoices] = useState<CuratedElevenLabsVoice[]>([]);
  const [loadingEl, setLoadingEl] = useState(true);

  const [selectedVoice, setSelectedVoice] = useState<string | null>(
    profile?.preferred_voice ?? null,
  );
  const [rate, setRate] = useState<number>(profile?.speech_rate ?? 1.0);
  const [pitch, setPitch] = useState<number>(profile?.speech_pitch ?? 1.0);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const previewPlayerRef = useRef<AudioPlayer | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistVoiceSettings = useCallback(
    (voice: string | null, r: number, p: number) => {
      if (!session?.user.id) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        const updates = {
          preferred_voice: voice,
          speech_rate: r,
          speech_pitch: p,
        };
        await supabase
          .from("profiles")
          .update(updates)
          .eq("id", session.user.id);
        if (profile) setProfile({ ...profile, ...updates });
      }, 800);
    },
    [session?.user.id, profile, setProfile],
  );

  const selectVoice = (v: string | null) => {
    setSelectedVoice(v);
    persistVoiceSettings(v, rate, pitch);
  };
  const changeRate = (r: number) => {
    setRate(r);
    persistVoiceSettings(selectedVoice, r, pitch);
  };
  const changePitch = (p: number) => {
    setPitch(p);
    persistVoiceSettings(selectedVoice, rate, p);
  };

  useEffect(() => {
    Speech.getAvailableVoicesAsync().then((v) => {
      // Separate Personal Voice (iOS 17+) from standard curated voices.
      // Personal Voice identifiers contain 'personal' (case-insensitive).
      const pVoices = v.filter((voice) =>
        voice.identifier.toLowerCase().includes("personal"),
      );
      setPersonalVoices(pVoices);

      // Filter to only show curated voices — match by name against the
      // curated profile aliases. Karen, Daniel, Moira, Rishi, Samantha,
      // Tessa, Eddy/Eddie, Flo, Zarzaur. Everything else is hidden.
      const byProfile = new Map<string, Speech.Voice>();
      for (const voice of v) {
        const language = voice.language.toLowerCase().replace("_", "-");
        if (language !== "en" && !language.startsWith("en-")) continue;

        const curatedProfile = getCuratedVoiceProfileByName(voice.name);
        if (!curatedProfile || byProfile.has(curatedProfile.key)) continue;

        byProfile.set(curatedProfile.key, voice);
      }

      setDeviceVoices(
        CURATED_VOICE_PROFILES.map((profile) =>
          byProfile.get(profile.key),
        ).filter((voice): voice is Speech.Voice => Boolean(voice)),
      );
    });
    getElevenLabsVoices().then((v) => {
      const curated = curateElevenLabsVoices(v);
      setElVoices(curated);
      setLoadingEl(false);
    });
    return () => {
      Speech.stop();
      try {
        previewPlayerRef.current?.pause();
        previewPlayerRef.current?.remove();
      } catch {
        /* non-fatal cleanup */
      }
    };
  }, []);

  const handlePreview = async (
    voiceId: string,
    isEl: boolean,
    sampleText: string,
  ) => {
    Speech.stop();
    if (previewPlayerRef.current) {
      try {
        previewPlayerRef.current.pause();
        previewPlayerRef.current.remove();
      } catch {
        /* non-fatal cleanup */
      }
      previewPlayerRef.current = null;
    }
    if (previewingId === voiceId) {
      setPreviewingId(null);
      return;
    }
    setPreviewingId(voiceId);
    if (isEl) {
      const player = await playElevenLabsPreview(
        toRawVoiceId(voiceId),
        sampleText,
      );
      if (player) {
        previewPlayerRef.current = player;
        let subscription: { remove: () => void } | null = null;
        subscription = player.addListener("playbackStatusUpdate", (s) => {
          if (s.didJustFinish) {
            subscription?.remove();
            player.remove();
            previewPlayerRef.current = null;
            setPreviewingId(null);
          }
        });
      } else {
        setPreviewingId(null);
      }
    } else {
      Speech.speak(sampleText, {
        voice: voiceId,
        rate,
        pitch,
        onDone: () => setPreviewingId(null),
        onError: () => setPreviewingId(null),
      });
    }
  };

  useEffect(() => {
    if (loadingEl) return;
    if (!isElevenLabsVoice(selectedVoice)) return;
    const exists = elVoices.some(
      (voice) => toPrefixedVoiceId(voice.voice_id) === selectedVoice,
    );
    if (exists) return;
    const fallback = elVoices[0];
    const next = fallback ? toPrefixedVoiceId(fallback.voice_id) : null;
    setSelectedVoice(next);
    persistVoiceSettings(next, rate, pitch);
  }, [elVoices, loadingEl, pitch, persistVoiceSettings, rate, selectedVoice]);

  // ── Gender pill (used for both device and AI voice cards) ───────────
  const renderGenderPill = (gender: string | null) => {
    if (!gender) return null;
    return (
      <View style={[styles.genderPill, themed.genderPill]}>
        <Ionicons
          name={gender === "Female" ? "female" : "male"}
          size={11}
          color={colors.textSecondary}
        />
        <Text
          style={[styles.genderPillText, themed.genderPillText]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          {gender}
        </Text>
      </View>
    );
  };

  const renderDeviceVoice = (voice: Speech.Voice) => {
    const isSelected = selectedVoice === voice.identifier;
    const isPreviewing = previewingId === voice.identifier;
    const profile = getCuratedVoiceProfileByName(voice.name);
    const profileKey = profile?.key ?? null;
    const description =
      profile?.description ?? "Device voice for clear everyday speech.";
    const sampleText =
      profile?.sampleText ??
      `Hello, I'm ${voice.name}. This is what I sound like.`;
    const gender = profileKey ? getVoiceGender(profileKey) : null;

    return (
      <View key={voice.identifier} style={styles.voiceCardWrap}>
        <TouchableOpacity
          style={[
            styles.voiceItem,
            themed.voiceItem,
            isSelected && styles.voiceItemActive,
            isSelected && themed.voiceItemActive,
          ]}
          onPress={() => selectVoice(voice.identifier)}
          accessibilityRole="radio"
          accessibilityLabel={`${voice.name} device voice. ${description}`}
          accessibilityState={{ checked: isSelected }}
          activeOpacity={0.85}
        >
          <VoiceAvatarCircle
            profileKey={profileKey}
            voiceName={voice.name}
            playing={isPreviewing}
          />
          <View style={styles.voiceInfo}>
            <View style={styles.voiceNameRow}>
              <Text
                style={[
                  styles.voiceName,
                  themed.voiceName,
                  isSelected && themed.voiceNameActive,
                ]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {voice.name}
              </Text>
              {renderGenderPill(gender)}
            </View>
            <Text
              style={[styles.voiceDesc, themed.voiceDesc]}
              numberOfLines={2}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {description}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.previewBtn}
            onPress={() => handlePreview(voice.identifier, false, sampleText)}
            accessibilityRole="button"
            accessibilityLabel={`Preview ${voice.name}`}
          >
            <Ionicons
              name={isPreviewing ? "stop-circle" : "play-circle"}
              size={32}
              color={colors.primary}
            />
          </TouchableOpacity>
          {isSelected && (
            <Ionicons
              name="checkmark-circle"
              size={20}
              color={colors.primary}
              style={{ position: "absolute", top: 8, right: 8 }}
            />
          )}
        </TouchableOpacity>
        {isPreviewing && (
          <View style={styles.playingRow}>
            <PlayingWaveform />
          </View>
        )}
      </View>
    );
  };

  const renderElVoice = (voice: CuratedElevenLabsVoice) => {
    const prefixed = toPrefixedVoiceId(voice.voice_id);
    const isSelected = selectedVoice === prefixed;
    const isPreviewing = previewingId === prefixed;
    const profile = voice.curatedProfile;
    const profileKey = profile.key;
    const gender = getVoiceGender(profileKey);
    const accentColor = profile.accentColor;

    return (
      <View key={voice.voice_id} style={styles.voiceCardWrap}>
        <TouchableOpacity
          style={[
            styles.voiceItem,
            themed.voiceItem,
            isSelected && {
              borderColor: accentColor,
              borderWidth: 2,
              backgroundColor: profile.tagColor,
            },
          ]}
          onPress={() => selectVoice(prefixed)}
          accessibilityRole="radio"
          accessibilityLabel={`${profile.displayName} AI voice. ${profile.description}`}
          accessibilityState={{ checked: isSelected }}
          activeOpacity={0.85}
        >
          <VoiceAvatarCircle
            profileKey={profileKey}
            voiceName={profile.displayName}
            playing={isPreviewing}
            size={56}
          />
          <View style={styles.voiceInfo}>
            {/* Name row */}
            <View style={styles.voiceNameRow}>
              <Text
                style={[
                  styles.voiceName,
                  themed.voiceName,
                  isSelected && { color: accentColor },
                ]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {profile.displayName}
              </Text>
              {/* AI badge */}
              <View
                style={[styles.aiBadge, { backgroundColor: profile.tagColor }]}
              >
                <Text
                  style={[styles.aiBadgeText, { color: accentColor }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  AI
                </Text>
              </View>
              {/* Gender pill */}
              {gender && renderGenderPill(gender)}
            </View>
            {/* Tag pill — personality descriptor */}
            <View
              style={[styles.tagPill, { backgroundColor: profile.tagColor }]}
            >
              <Text
                style={[styles.tagText, { color: accentColor }]}
                maxFontSizeMultiplier={1}
              >
                {profile.tag}
              </Text>
            </View>
            {/* Description */}
            <Text
              style={[styles.voiceDesc, themed.voiceDesc]}
              numberOfLines={2}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {profile.description}
            </Text>
          </View>
          {/* Preview button */}
          <TouchableOpacity
            style={styles.previewBtn}
            onPress={() => handlePreview(prefixed, true, profile.sampleText)}
            accessibilityRole="button"
            accessibilityLabel={`Preview ${profile.displayName}`}
          >
            <Ionicons
              name={isPreviewing ? "stop-circle" : "play-circle"}
              size={34}
              color={accentColor}
            />
          </TouchableOpacity>
          {isSelected && (
            <Ionicons
              name="checkmark-circle"
              size={20}
              color={accentColor}
              style={{ position: "absolute", top: 8, right: 8 }}
            />
          )}
        </TouchableOpacity>
        {isPreviewing && (
          <View
            style={[styles.playingRow, { backgroundColor: profile.tagColor }]}
          >
            <PlayingWaveform accentColor={accentColor} />
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom", "left", "right"]}
    >
      <NavBar title="Voice Settings" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text
          style={[styles.title, themed.title]}
          accessibilityRole="header"
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Voice & Speech
        </Text>

        {/* Rate slider */}
        <View style={[styles.sliderSection, themed.sliderSection]}>
          <Text
            style={[styles.sliderLabel, themed.sliderLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Speaking Speed
          </Text>
          <Text
            style={[styles.sliderValue, themed.sliderValue]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {rate.toFixed(1)}×
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={0.5}
            maximumValue={2.0}
            step={0.1}
            value={rate}
            onValueChange={changeRate}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.primary}
            accessibilityLabel="Speech rate"
          />
          <View style={styles.sliderEndLabels}>
            <Text
              style={[styles.sliderEnd, themed.sliderEnd]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Slow
            </Text>
            <Text
              style={[styles.sliderEnd, themed.sliderEnd]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Fast
            </Text>
          </View>
        </View>

        {/* Pitch slider - device voices only */}
        {!isElevenLabsVoice(selectedVoice) && (
          <View style={[styles.sliderSection, themed.sliderSection]}>
            <Text
              style={[styles.sliderLabel, themed.sliderLabel]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Voice Pitch
            </Text>
            <Text
              style={[styles.sliderValue, themed.sliderValue]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {pitch.toFixed(1)}
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={0.5}
              maximumValue={2.0}
              step={0.1}
              value={pitch}
              onValueChange={changePitch}
              minimumTrackTintColor={colors.primary}
              maximumTrackTintColor={colors.border}
              thumbTintColor={colors.primary}
              accessibilityLabel="Speech pitch"
            />
            <View style={styles.sliderEndLabels}>
              <Text
                style={[styles.sliderEnd, themed.sliderEnd]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Low
              </Text>
              <Text
                style={[styles.sliderEnd, themed.sliderEnd]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                High
              </Text>
            </View>
          </View>
        )}

        {/* Personal Voice banner (iOS 17+) */}
        {Platform.OS === "ios" && (
          <View style={[styles.section, { marginBottom: 0 }]}>
            <View style={[styles.sectionHeader]}>
              <Text
                style={[styles.sectionTitle, themed.sectionTitle]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {personalVoices.length > 0
                  ? `Personal Voice (${personalVoices.length})`
                  : "Apple Personal Voice"}
              </Text>
            </View>
            <View
              style={[
                {
                  backgroundColor: themed.voiceItem.backgroundColor,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: themed.voiceItem.borderColor,
                  padding: Spacing.md,
                  gap: Spacing.sm,
                  marginBottom: Spacing.md,
                },
              ]}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: Spacing.sm,
                }}
              >
                <Ionicons
                  name="person-circle"
                  size={28}
                  color={colors.primary}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: colors.text,
                      fontFamily: Fonts.bold,
                      fontSize: FontSize.md,
                    }}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Clone Your Own Voice
                  </Text>
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: FontSize.sm,
                      lineHeight: 18,
                      marginTop: 2,
                    }}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    iOS 17+ lets people with ALS, MS, or Parkinson’s save their
                    voice before losing it. TapTalk will speak in your actual
                    voice.
                  </Text>
                </View>
              </View>
              {personalVoices.length === 0 ? (
                <TouchableOpacity
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingTop: 4,
                  }}
                  onPress={() => Linking.openURL("App-prefs:ACCESSIBILITY")}
                  accessibilityRole="button"
                  accessibilityLabel="Open iOS Accessibility settings to set up Personal Voice"
                  accessibilityHint="Opens Settings → Accessibility → Personal Voice"
                >
                  <Ionicons
                    name="settings-outline"
                    size={16}
                    color={colors.primary}
                  />
                  <Text
                    style={{
                      color: colors.primary,
                      fontFamily: Fonts.semibold,
                      fontSize: FontSize.sm,
                    }}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Set Up in Settings → Accessibility → Personal Voice
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={colors.primary}
                  />
                </TouchableOpacity>
              ) : (
                personalVoices.map((pv) => {
                  const isSelected = selectedVoice === pv.identifier;
                  const isPreviewing = previewingId === pv.identifier;
                  return (
                    <TouchableOpacity
                      key={pv.identifier}
                      style={[
                        styles.voiceItem,
                        themed.voiceItem,
                        isSelected && styles.voiceItemActive,
                        isSelected && themed.voiceItemActive,
                        { marginBottom: 0 },
                      ]}
                      onPress={() => selectVoice(pv.identifier)}
                      accessibilityRole="radio"
                      accessibilityLabel={`${pv.name} Personal Voice`}
                      accessibilityState={{ checked: isSelected }}
                    >
                      <View
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 24,
                          backgroundColor: colors.primaryLight,
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <Ionicons
                          name="person"
                          size={26}
                          color={colors.primary}
                        />
                      </View>
                      <View style={styles.voiceInfo}>
                        <View style={styles.voiceNameRow}>
                          <Text
                            style={[
                              styles.voiceName,
                              themed.voiceName,
                              isSelected && themed.voiceNameActive,
                            ]}
                            maxFontSizeMultiplier={MaxFontScale.body}
                          >
                            {pv.name}
                          </Text>
                          <View
                            style={[
                              styles.aiBadge,
                              { backgroundColor: "#34C75920" },
                            ]}
                          >
                            <Text
                              style={[styles.aiBadgeText, { color: "#34C759" }]}
                              maxFontSizeMultiplier={MaxFontScale.body}
                            >
                              Personal
                            </Text>
                          </View>
                        </View>
                        <Text
                          style={[styles.voiceDesc, themed.voiceDesc]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          Your cloned Personal Voice from iOS Settings
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.previewBtn}
                        onPress={() =>
                          handlePreview(
                            pv.identifier,
                            false,
                            "Hello, this is my personal voice speaking through TapTalk.",
                          )
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`Preview ${pv.name}`}
                      >
                        <Ionicons
                          name={isPreviewing ? "stop-circle" : "play-circle"}
                          size={32}
                          color={colors.primary}
                        />
                      </TouchableOpacity>
                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color={colors.primary}
                          style={{ position: "absolute", top: 8, right: 8 }}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          </View>
        )}

        {/* Device voices */}
        {deviceVoices.length > 0 && (
          <View style={styles.section}>
            <Text
              style={[styles.sectionTitle, themed.sectionTitle]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Device Voices
            </Text>
            {deviceVoices.map(renderDeviceVoice)}
          </View>
        )}

        {/* ElevenLabs AI voices */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text
              style={[styles.sectionTitle, themed.sectionTitle]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {`AI Voices (${CURATED_VOICE_PROFILES.length})`}
            </Text>
            <View style={[styles.elBadge, themed.elBadge]}>
              <Text
                style={[styles.elBadgeText, themed.elBadgeText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                ElevenLabs
              </Text>
            </View>
          </View>
          {loadingEl ? (
            <View style={styles.skeletonList}>
              {[0, 1, 2].map((item) => (
                <CardRowSkeleton key={item} style={styles.voiceSkeleton} />
              ))}
            </View>
          ) : elVoices.length === 0 ? (
            <Text
              style={[styles.emptyText, themed.emptyText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              No AI voices available. Check your internet connection.
            </Text>
          ) : (
            elVoices.map(renderElVoice)
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        scrollContent: { paddingBottom: 140 },
        title: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.heavy,
          color: colors.text,
          paddingHorizontal: Spacing.md,
          paddingTop: Spacing.sm,
          paddingBottom: Spacing.sm,
        },

        sliderSection: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.md,
          padding: Spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
        },
        sliderLabel: {
          fontSize: FontSize.md,
          fontFamily: Fonts.bold,
          color: colors.text,
          marginBottom: 4,
        },
        sliderValue: {
          fontSize: FontSize.xl,
          fontFamily: Fonts.heavy,
          color: colors.primary,
          textAlign: "center",
        },
        slider: { width: "100%", height: 40 },
        sliderEndLabels: {
          flexDirection: "row",
          justifyContent: "space-between",
        },
        sliderEnd: { fontSize: FontSize.xs, color: colors.textMuted },

        section: { paddingHorizontal: Spacing.md, paddingTop: Spacing.sm },
        sectionHeader: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
          marginBottom: Spacing.sm,
        },
        sectionTitle: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.heavy,
          color: colors.textMuted,
          textTransform: "uppercase",
          letterSpacing: 0.5,
          marginBottom: Spacing.sm,
        },
        elBadge: {
          backgroundColor: colors.primary,
          borderRadius: Radius.sm,
          paddingHorizontal: 6,
          paddingVertical: 2,
        },
        elBadgeText: {
          fontSize: FontSize.caption2,
          fontFamily: Fonts.heavy,
          color: colors.white,
        },

        voiceItem: {
          flexDirection: "row",
          alignItems: "center",
          padding: Spacing.md,
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 0,
          minHeight: MIN_TOUCH_TARGET + 12,
          gap: Spacing.md,
          position: "relative",
        },
        voiceCardWrap: {
          marginBottom: Spacing.sm,
        },
        voiceItemActive: {
          borderColor: colors.primary,
          backgroundColor: colors.primaryLight,
          borderWidth: 2,
        },
        voiceInfo: { flex: 1, gap: 4 },
        voiceNameRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          flexWrap: "wrap",
        },
        voiceName: {
          fontSize: FontSize.md,
          fontFamily: Fonts.bold,
          color: colors.text,
        },
        voiceNameActive: { color: colors.primaryDark },
        voiceDesc: {
          fontSize: FontSize.sm,
          color: colors.textSecondary,
          lineHeight: 18,
          fontFamily: Fonts.regular,
        },
        // Tag pill — e.g. "Warm · Australian"
        tagPill: {
          alignSelf: "flex-start",
          borderRadius: Radius.full,
          paddingHorizontal: 8,
          paddingVertical: 2,
          marginBottom: 2,
        },
        tagText: {
          fontSize: FontSize.caption2,
          fontFamily: Fonts.bold,
          letterSpacing: 0.2,
        },
        genderPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 3,
          backgroundColor: colors.surfaceSecondary,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          borderRadius: Radius.sm,
          paddingHorizontal: 6,
          paddingVertical: 2,
        },
        genderPillText: {
          fontSize: FontSize.caption2,
          fontFamily: Fonts.semibold,
          color: colors.textSecondary,
        },
        aiBadge: {
          backgroundColor: colors.primaryLight,
          borderRadius: Radius.sm,
          paddingHorizontal: 6,
          paddingVertical: 2,
        },
        aiBadgeText: {
          fontSize: FontSize.caption2,
          fontFamily: Fonts.heavy,
          color: colors.primary,
        },
        previewBtn: { padding: Spacing.xs, minWidth: 40, alignItems: "center" },
        playingRow: {
          marginTop: -Spacing.xs,
          marginBottom: Spacing.sm,
          marginHorizontal: Spacing.md,
          paddingHorizontal: Spacing.md,
          paddingVertical: Spacing.xs,
          borderRadius: Radius.md,
          backgroundColor: colors.primaryLight,
        },
        skeletonList: {
          gap: Spacing.sm,
        },
        voiceSkeleton: {
          padding: Spacing.md,
          minHeight: MIN_TOUCH_TARGET + 12,
          borderRadius: Radius.lg,
          backgroundColor: colors.surface,
        },

        loadingRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
          padding: Spacing.md,
        },
        loadingText: { fontSize: FontSize.sm, color: colors.textMuted },
        emptyText: {
          fontSize: FontSize.sm,
          color: colors.textMuted,
          padding: Spacing.md,
        },
      }),
    [colors],
  );
}
