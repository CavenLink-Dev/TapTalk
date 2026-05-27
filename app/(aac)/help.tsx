import NavBar from "@/components/NavBar";
import { CardRowSkeleton, BubbleSkeleton } from "@/components/SkeletonLoader";
import {
  Fonts,
  FontSize,
  Radius,
  Spacing,
  MaxFontScale,
} from "@/constants/theme";
import { replayGuidedTour } from "@/lib/guidedTour";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { File, Paths } from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import React, { useMemo, useState } from "react";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── FAQ Data ─────────────────────────────────────────────────────────────────

const FAQS = [
  {
    q: "How do I add a symbol to my board?",
    a: "Go to the Home tab, tap the edit icon (pencil) in the top-right, then tap the + tile that appears. You can search the symbol library, take a photo, or use an emoji.",
  },
  {
    q: "How do I change my voice?",
    a: "Go to More → Settings → Voice Settings. You can preview and select from all voices available on your device. Premium users also get access to natural AI voices.",
  },
  {
    q: "Can a carer edit my boards?",
    a: "Yes. Log in to TapTalk on a second device with the same account. Changes sync in real-time via Supabase. Use Caregiver Mode (More → Settings → Caregiver Mode) to lock the user-facing device from edits.",
  },
  {
    q: "Does the app work offline?",
    a: "Yes. Your boards, phrases, and routines are cached locally. You can still tap symbols and speak while offline. Word suggestions download when online; core words always work.",
  },
  {
    q: "How do word suggestions download?",
    a: "TapTalk downloads an expanded suggestions pack in the background after sign in. Check Settings → About → Word Suggestions Pack for the version. Core autocorrect works even if the pack has not downloaded yet.",
  },
  {
    q: "Can I replay the app tour?",
    a: "Yes. Open Help & Support and tap Replay App Tour, or go to Settings → About → Replay App Tour.",
  },
  {
    q: "Is TapTalk funded by NDIS?",
    a: "TapTalk may be claimable under NDIS Assistive Technology (AT Code 05 - Communication). Use the NDIS Provider Letter Generator below to create a formatted letter for your plan manager or support coordinator.",
  },
  {
    q: "How do I set up Guided Access for classroom use?",
    a: "Go to iOS Settings → Accessibility → Guided Access, enable it and set a passcode. Then open TapTalk, triple-press the side button, and tap Start. This locks the device to TapTalk only.",
  },
  {
    q: "How do I create a daily routine?",
    a: "Open the My Plan tab, tap Edit routines, and create a custom routine with your own steps. You can reorder steps, mark them done as you go, and turn on Remind me for a daily nudge.",
  },
  {
    q: "Can I export my communication data?",
    a: "Yes. Go to More → Data Export to download your phrases, emotion history, and routine completions as a CSV or PDF report - useful for speech pathology reviews.",
  },
  {
    q: "How do I back up my boards?",
    a: "Everything syncs automatically to Supabase as long as you are signed in and online. Your data is backed up on our servers (ap-southeast-2 region) and restored when you sign in on a new device.",
  },
  {
    q: "What is the free plan limit?",
    a: "Free users can have 1 board (up to 50 symbols), 20 phrases, and 5 routines. Premium users get unlimited boards, symbols, and phrases, plus AI voices and word prediction.",
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function HelpScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [letterName, setLetterName] = useState(profile?.full_name ?? "");
  const [letterNdis, setLetterNdis] = useState(profile?.ndis_number ?? "");
  const [letterSp, setLetterSp] = useState("");
  const [letterGoal, setLetterGoal] = useState("");
  const [generating, setGenerating] = useState(false);
  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        heading: { color: colors.text },
        sectionHeader: { color: colors.textSecondary },
        card: { backgroundColor: colors.surface, borderColor: colors.border },
        cardBodyText: { color: colors.textSecondary },
        stepBadge: { backgroundColor: colors.primary },
        stepText: { color: colors.text },
        faqQuestion: { color: colors.text },
        faqChevron: { color: colors.textSecondary },
        faqAnswer: { color: colors.textSecondary },
        divider: { backgroundColor: colors.border },
        fieldLabel: { color: colors.textSecondary },
        input: {
          borderColor: colors.border,
          color: colors.text,
          backgroundColor: colors.background,
        },
        primaryBtn: { backgroundColor: colors.primary },
        primaryBtnText: { color: colors.white },
        secondaryBtn: { borderColor: colors.primary },
        secondaryBtnText: { color: colors.primary },
        tipRow: { borderBottomColor: colors.border },
        tipTitle: { color: colors.text },
        tipBody: { color: colors.textSecondary },
        footer: { color: colors.textSecondary },
      }),
    [colors],
  );

  function toggleFaq(index: number) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedFaq(expandedFaq === index ? null : index);
  }

  async function generateNdisLetter() {
    if (!letterName.trim() || !letterNdis.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      toast.error("Missing details", {
        description:
          "Please enter your name and NDIS number before generating the letter.",
      });
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setGenerating(true);

    try {
      // Generate plain-text letter (PDF generation requires native module not yet added)
      const today = new Date().toLocaleDateString("en-AU", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const letter = buildNdisLetter(
        letterName.trim(),
        letterNdis.trim(),
        letterSp.trim(),
        letterGoal.trim(),
        today,
      );

      // Write to a temporary file and share
      const file = new File(Paths.document, "TapTalk_NDIS_Letter.txt");
      file.create({ overwrite: true });
      file.write(letter);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(file.uri, {
          mimeType: "text/plain",
          dialogTitle: "Share NDIS Letter",
          UTI: "public.plain-text",
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        toast.error("Sharing unavailable", {
          description: "Please copy the letter content manually.",
        });
      }
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      toast.error("Error", {
        description: "Could not generate letter. Please try again.",
      });
    } finally {
      setGenerating(false);
    }
  }

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom", "left", "right"]}
    >
      <NavBar title="Help & Support" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header */}
        <Text
          style={[styles.heading, themed.heading]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Help & Support
        </Text>

        {/* ── Getting Started ── */}
        <SectionHeader title="Getting Started" />
        <View style={[styles.card, themed.card]}>
          {[
            {
              step: "1",
              text: "Tap a symbol tile on the Home screen to build a sentence.",
            },
            {
              step: "2",
              text: "Tap the green Speak button to hear your sentence read aloud.",
            },
            {
              step: "3",
              text: "Go to the Routine tab to create a visual daily schedule.",
            },
            {
              step: "4",
              text: "Go to Phrases to save and quickly re-use common messages.",
            },
          ].map((item) => (
            <View key={item.step} style={styles.stepRow}>
              <View style={[styles.stepBadge, themed.stepBadge]}>
                <Text
                  style={styles.stepNumber}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {item.step}
                </Text>
              </View>
              <Text
                style={[styles.stepText, themed.stepText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {item.text}
              </Text>
            </View>
          ))}
          <TouchableOpacity
            style={[styles.primaryBtn, themed.primaryBtn, { marginTop: 12 }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              replayGuidedTour();
              router.push("/(aac)/");
            }}
            accessibilityRole="button"
            accessibilityLabel="Replay app tour"
          >
            <Text
              style={[styles.primaryBtnText, themed.primaryBtnText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Replay App Tour
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── FAQs ── */}
        <SectionHeader title="Frequently Asked Questions" />
        <View style={[styles.card, themed.card]}>
          {FAQS.map((faq, i) => (
            <View key={i}>
              <TouchableOpacity
                style={styles.faqRow}
                onPress={() => toggleFaq(i)}
                accessibilityRole="button"
                accessibilityLabel={faq.q}
                accessibilityHint="Double-tap to expand answer"
                accessibilityState={{ expanded: expandedFaq === i }}
              >
                <Text
                  style={[styles.faqQuestion, themed.faqQuestion]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {faq.q}
                </Text>
                <Text
                  style={[styles.faqChevron, themed.faqChevron]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {expandedFaq === i ? "▲" : "▼"}
                </Text>
              </TouchableOpacity>
              {expandedFaq === i && (
                <Text
                  style={[styles.faqAnswer, themed.faqAnswer]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {faq.a}
                </Text>
              )}
              {i < FAQS.length - 1 && (
                <View style={[styles.divider, themed.divider]} />
              )}
            </View>
          ))}
        </View>

        {/* ── NDIS Provider Letter Generator ── */}
        <SectionHeader title="NDIS Provider Letter Generator" />
        <View style={[styles.card, themed.card]}>
          <Text
            style={[styles.cardBodyText, themed.cardBodyText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Generate a formatted letter for your NDIS plan manager or support
            coordinator, justifying TapTalk as Assistive Technology under AT
            Code 05 - Communication.
          </Text>

          <Text
            style={[styles.fieldLabel, themed.fieldLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Full name *
          </Text>
          <TextInput
            style={[styles.input, themed.input]}
            value={letterName}
            onChangeText={setLetterName}
            placeholder="Your full name"
            accessibilityLabel="Full name"
          />

          <Text
            style={[styles.fieldLabel, themed.fieldLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            NDIS number *
          </Text>
          <TextInput
            style={[styles.input, themed.input]}
            value={letterNdis}
            onChangeText={setLetterNdis}
            placeholder="e.g. 4300123456"
            keyboardType="number-pad"
            accessibilityLabel="NDIS number"
          />

          <Text
            style={[styles.fieldLabel, themed.fieldLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Speech pathologist name (optional)
          </Text>
          <TextInput
            style={[styles.input, themed.input]}
            value={letterSp}
            onChangeText={setLetterSp}
            placeholder="e.g. Jane Smith"
            accessibilityLabel="Speech pathologist name"
          />

          <Text
            style={[styles.fieldLabel, themed.fieldLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Communication goals (optional)
          </Text>
          <TextInput
            style={[styles.input, themed.input, styles.inputMulti]}
            value={letterGoal}
            onChangeText={setLetterGoal}
            placeholder="e.g. Increase independent communication across home and community settings"
            multiline
            numberOfLines={3}
            accessibilityLabel="Communication goals"
          />

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              themed.primaryBtn,
              generating && styles.primaryBtnDisabled,
            ]}
            onPress={generateNdisLetter}
            disabled={generating}
            accessibilityRole="button"
            accessibilityLabel="Generate NDIS letter"
          >
            {generating ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text
                style={[styles.primaryBtnText, themed.primaryBtnText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Generate & Share Letter
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* ── Accessibility Tips ── */}
        <SectionHeader title="Accessibility Tips" />
        <View style={[styles.card, themed.card]}>
          {[
            {
              title: "VoiceOver",
              body: "Enable in iOS Settings → Accessibility → VoiceOver. Every button and symbol in TapTalk has a spoken label and hint.",
            },
            {
              title: "Switch Control",
              body: "Enable in iOS Settings → Accessibility → Switch Control. TapTalk groups symbols into scan rows for single-switch scanning.",
            },
            {
              title: "Guided Access",
              body: "Triple-press the side button after enabling Guided Access in Settings to lock the device to TapTalk only. Ideal for classrooms and therapy.",
            },
            {
              title: "Dynamic Type",
              body: "Change text size in iOS Settings → Accessibility → Display & Text Size → Larger Text. TapTalk supports up to Accessibility Size 5.",
            },
          ].map((tip) => (
            <View key={tip.title} style={[styles.tipRow, themed.tipRow]}>
              <Text
                style={[styles.tipTitle, themed.tipTitle]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {tip.title}
              </Text>
              <Text
                style={[styles.tipBody, themed.tipBody]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {tip.body}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Contact ── */}
        <SectionHeader title="Contact Support" />
        <View style={[styles.card, themed.card]}>
          <Text
            style={[styles.cardBodyText, themed.cardBodyText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Can't find an answer? Email our support team. We respond within 24
            hours on business days (48 hours weekends).
          </Text>
          <TouchableOpacity
            style={[styles.secondaryBtn, themed.secondaryBtn]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL(
                "mailto:support@TapTalk.app?subject=TapTalk%20Support%20Request",
              );
            }}
            accessibilityRole="link"
            accessibilityLabel="Email support"
          >
            <Text
              style={[styles.secondaryBtnText, themed.secondaryBtnText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Email support@TapTalk.app
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Contact & Business Information ── */}
        <SectionHeader title="Contact & Business Information" />
        <View style={[styles.card, themed.card]}>
          <Text
            style={[styles.cardBodyText, themed.cardBodyText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            <Text
              style={{ fontWeight: "700" }}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              TapTalk Pty Ltd{"\n"}
            </Text>
            {
              "ABN: 00 000 000 000 · ACN: 000 000 000\nAdelaide, South Australia, Australia"
            }
          </Text>
          <TouchableOpacity
            style={{ marginTop: Spacing.sm }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL("mailto:support@TapTalk.app");
            }}
            accessibilityRole="link"
            accessibilityLabel="Email support@TapTalk.app"
          >
            <Text
              style={[
                styles.cardBodyText,
                themed.cardBodyText,
                { marginBottom: Spacing.xs },
              ]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {
                "support@TapTalk.app\nAcknowledged \u2264 2 business days \u00b7 Resolved \u2264 10 business days"
              }
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ marginTop: Spacing.xs }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL("mailto:legal@TapTalk.app");
            }}
            accessibilityRole="link"
            accessibilityLabel="Email legal@TapTalk.app"
          >
            <Text
              style={[
                styles.cardBodyText,
                themed.cardBodyText,
                { marginBottom: Spacing.xs },
              ]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              legal@TapTalk.app - Legal &amp; contract enquiries
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ marginTop: Spacing.xs }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL("mailto:privacy@TapTalk.app");
            }}
            accessibilityRole="link"
            accessibilityLabel="Email privacy@TapTalk.app"
          >
            <Text
              style={[
                styles.cardBodyText,
                themed.cardBodyText,
                { marginBottom: Spacing.xs },
              ]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              privacy@TapTalk.app - Privacy &amp; data requests
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ marginTop: Spacing.xs }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL("tel:0800000000");
            }}
            accessibilityRole="link"
            accessibilityLabel="Call (08) 0000 0000"
          >
            <Text
              style={[styles.cardBodyText, themed.cardBodyText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              (08) 0000 0000 - ACST business hours
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Regulatory Bodies & Escalation ── */}
        <SectionHeader title="Regulatory Bodies & Escalation" />
        <View style={[styles.card, themed.card]}>
          <Text
            style={[styles.cardBodyText, themed.cardBodyText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            If TapTalk cannot resolve your complaint within 10 business days,
            you may escalate to:
          </Text>
          {[
            {
              step: "1",
              text: "Contact TapTalk directly - support@TapTalk.app or (08) 0000 0000.",
            },
            {
              step: "2",
              text: "If unresolved after 10 business days, escalate to the relevant external regulator below.",
            },
          ].map((item) => (
            <View key={item.step} style={styles.stepRow}>
              <View style={[styles.stepBadge, themed.stepBadge]}>
                <Text
                  style={styles.stepNumber}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {item.step}
                </Text>
              </View>
              <Text
                style={[styles.stepText, themed.stepText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {item.text}
              </Text>
            </View>
          ))}
          <TouchableOpacity
            style={{ marginTop: Spacing.sm }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL("https://www.ndiscommission.gov.au");
            }}
            accessibilityRole="link"
            accessibilityLabel="Visit NDIS Quality and Safeguards Commission website"
          >
            <Text
              style={[
                styles.cardBodyText,
                themed.cardBodyText,
                { fontWeight: "700", marginBottom: 2 },
              ]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              NDIS Quality &amp; Safeguards Commission
            </Text>
            <Text
              style={[styles.cardBodyText, themed.cardBodyText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              1800 035 544 · ndiscommission.gov.au
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ marginTop: Spacing.sm }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL("https://www.oaic.gov.au");
            }}
            accessibilityRole="link"
            accessibilityLabel="Visit OAIC website"
          >
            <Text
              style={[
                styles.cardBodyText,
                themed.cardBodyText,
                { fontWeight: "700", marginBottom: 2 },
              ]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Office of the Australian Information Commissioner (OAIC)
            </Text>
            <Text
              style={[styles.cardBodyText, themed.cardBodyText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              1300 363 992 · oaic.gov.au - Privacy Act 1988 complaints
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ marginTop: Spacing.sm }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Linking.openURL("https://www.esafety.gov.au");
            }}
            accessibilityRole="link"
            accessibilityLabel="Visit eSafety Commissioner website"
          >
            <Text
              style={[
                styles.cardBodyText,
                themed.cardBodyText,
                { fontWeight: "700", marginBottom: 2 },
              ]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              eSafety Commissioner
            </Text>
            <Text
              style={[styles.cardBodyText, themed.cardBodyText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              esafety.gov.au - Online safety, child safety, cyberbullying
            </Text>
          </TouchableOpacity>
        </View>

        <Text
          style={[styles.footer, themed.footer]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          TapTalk Pty Ltd · ABN 00 000 000 000 · Help Centre v3.0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  const styles = useStyles();

  const { colors } = useTheme();
  return (
    <Text
      style={[styles.sectionHeader, { color: colors.textSecondary }]}
      maxFontSizeMultiplier={MaxFontScale.body}
    >
      {title.toUpperCase()}
    </Text>
  );
}

// ─── NDIS Letter Builder ──────────────────────────────────────────────────────

function buildNdisLetter(
  name: string,
  ndis: string,
  sp: string,
  goal: string,
  date: string,
): string {
  return `NDIS ASSISTIVE TECHNOLOGY JUSTIFICATION LETTER
TapTalk AAC Application - AT Support Category 05 (Communication)

Date: ${date}

PARTICIPANT DETAILS
Name:             ${name}
NDIS Number:      ${ndis}
${sp ? `Speech Pathologist: ${sp}` : ""}

TO WHOM IT MAY CONCERN,

This letter is provided to support the inclusion of TapTalk as Assistive Technology
in the participant's NDIS plan under Support Category 05 - Communication.

ABOUT TapTalk
TapTalk is an iOS Augmentative and Alternative Communication (AAC) application designed
for non-verbal and minimally verbal individuals. It combines a symbol-based picture board
with a full text-to-speech keyboard, daily routine planner, and emotion check-in tool.

NDIS ELIGIBILITY
TapTalk qualifies as Assistive Technology for Communication (AT Code 05) under the NDIS
Assistive Technology framework. It addresses documented communication barriers by providing:

  • Symbol-based communication board (configurable vocabulary, multiple boards)
  • Text-to-speech output (device voices + premium AI voices)
  • Daily routine visual schedule (supports independence and predictability)
  • Emotion check-in with caregiver sharing (supports wellbeing monitoring)
  • Caregiver lock mode and remote board editing for support workers
  • Accessible Venues finder for community participation
  • Offline capability (full function without internet connection)

RESEARCH BASIS
TapTalk's design is grounded in the following evidence-based frameworks:

  • Light & McNaughton (2014) AAC Participation Model - emphasises communication
    participation across home, school, community, and employment contexts.
  • Beukelman & Mirenda (2013) AAC Assessment Framework - addresses operational,
    linguistic, social, and strategic communication competencies.
  • ASHA (2016) AAC Position Statements - advocate for early access, multimodal
    communication, and caregiver training. TapTalk supports all three.

COST COMPARISON
  TapTalk Premium (annual):     AUD $79.99/year (NDIS claimable)
  Proloquo2Go (competitor):      AUD $329.99 one-time (no trial period)
  Snap Core First (competitor):  AUD $399.99 one-time

TapTalk's significantly lower cost point makes it viable as a low-cost AT option,
potentially accessible under Core Supports or Consumables without requiring a full
formal AT assessment, reducing both time and administrative burden.
${goal ? `\nCOMMUNICATION GOALS\n${goal}\n` : ""}
SUBSCRIPTION INFORMATION
TapTalk is available for download from the Apple App Store (free, with optional
Premium subscription). The Premium subscription can be claimed under:

  • NDIS Core Supports (Consumables) for ongoing subscription costs
  • NDIS Capacity Building - Improved Daily Living (if therapy goal directed)

DECLARATION
This letter is generated within TapTalk to assist participants and their support
coordinators in documenting TapTalk as a reasonable and necessary support under
the NDIS. A qualified AT assessor or speech pathologist should be consulted for
formal AT plans where required.

For further information, contact: support@TapTalk.app

────────────────────────────────────────────────────────────
TapTalk - Your voice, your way
support@TapTalk.app · TapTalk.app
NDIS Provider Letter Generator · ${date}
`;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        content: { padding: Spacing.md, paddingBottom: 140 },
        heading: {
          fontFamily: Fonts.bold,
          fontSize: 28,
          color: colors.text,
          marginBottom: Spacing.sm,
        },
        sectionHeader: {
          fontFamily: Fonts.semibold,
          fontSize: FontSize.xs,
          color: colors.textSecondary,
          letterSpacing: 0.5,
          marginTop: Spacing.lg,
          marginBottom: Spacing.sm,
          marginLeft: Spacing.sm,
        },
        card: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
        },
        cardBodyText: {
          fontFamily: Fonts.regular,
          fontSize: FontSize.md,
          color: colors.textSecondary,
          lineHeight: 22,
          marginBottom: Spacing.md,
        },
        // Steps
        stepRow: {
          flexDirection: "row",
          alignItems: "flex-start",
          gap: Spacing.sm,
          marginBottom: Spacing.sm,
        },
        stepBadge: {
          width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
        },
        stepNumber: {
          fontFamily: Fonts.bold,
          fontSize: FontSize.sm,
          color: "#fff",
        },
        stepText: {
          fontFamily: Fonts.regular,
          fontSize: FontSize.md,
          color: colors.text,
          flex: 1,
          lineHeight: 22,
        },
        // FAQ
        faqRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingVertical: Spacing.sm,
          minHeight: 44,
        },
        faqQuestion: {
          fontFamily: Fonts.semibold,
          fontSize: FontSize.md,
          color: colors.text,
          flex: 1,
          paddingRight: Spacing.sm,
        },
        faqChevron: {
          fontSize: 12,
          color: colors.textSecondary,
        },
        faqAnswer: {
          fontFamily: Fonts.regular,
          fontSize: FontSize.sm,
          color: colors.textSecondary,
          lineHeight: 20,
          paddingBottom: Spacing.sm,
        },
        divider: {
          height: 1,
          backgroundColor: colors.border,
        },
        // NDIS letter form
        fieldLabel: {
          fontFamily: Fonts.medium,
          fontSize: FontSize.sm,
          color: colors.textSecondary,
          marginTop: Spacing.sm,
          marginBottom: 4,
        },
        input: {
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.sm,
          paddingVertical: 10,
          fontFamily: Fonts.regular,
          fontSize: FontSize.md,
          color: colors.text,
          backgroundColor: colors.background,
        },
        inputMulti: {
          height: 80,
          textAlignVertical: "top",
        },
        primaryBtn: {
          marginTop: Spacing.md,
          backgroundColor: colors.primary,
          borderRadius: Radius.md,
          height: 50,
          alignItems: "center",
          justifyContent: "center",
        },
        primaryBtnDisabled: {
          opacity: 0.6,
        },
        primaryBtnText: {
          fontFamily: Fonts.semibold,
          fontSize: FontSize.md,
          color: "#fff",
        },
        secondaryBtn: {
          borderWidth: 1.5,
          borderColor: colors.primary,
          borderRadius: Radius.md,
          height: 50,
          alignItems: "center",
          justifyContent: "center",
        },
        secondaryBtnText: {
          fontFamily: Fonts.medium,
          fontSize: FontSize.md,
          color: colors.primary,
        },
        // Accessibility tips
        tipRow: {
          marginBottom: Spacing.sm,
          paddingBottom: Spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        tipTitle: {
          fontFamily: Fonts.semibold,
          fontSize: FontSize.md,
          color: colors.text,
          marginBottom: 2,
        },
        tipBody: {
          fontFamily: Fonts.regular,
          fontSize: FontSize.sm,
          color: colors.textSecondary,
          lineHeight: 18,
        },
        footer: {
          fontFamily: Fonts.regular,
          fontSize: FontSize.xs,
          color: colors.textSecondary,
          textAlign: "center",
          marginTop: Spacing.xl,
        },
      }),
    [colors],
  );
}
