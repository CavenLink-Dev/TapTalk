import NavBar from "@/components/NavBar";
import {
  Fonts,
  FontSize,
  Radius,
  Spacing,
  MaxFontScale,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const LAST_UPDATED = "13 May 2026";
const POLICY_VERSION = "3.0";
const CONTACT_EMAIL = "privacy@vocalink.app";
const SUPPORT_EMAIL = "support@vocalink.app";
const COMPANY_NAME = "VocaLink Pty Ltd";
const ABN = "00 000 000 000"; // Update before App Store submission
const ACN = "000 000 000"; // Update before App Store submission
const COMPANY_ADDRESS = "Adelaide, South Australia, Australia";
const SUPPORT_PHONE = "(08) 0000 0000";
const OAIC_PHONE = "1300 363 992";
const NDIS_COMMISSION_PHONE = "1800 035 544";

interface Section {
  title: string;
  body: string;
}

const SECTIONS: Section[] = [
  {
    title: "1. About This Policy & Our Company",
    body: `${COMPANY_NAME} (ABN ${ABN} | ACN ${ACN}), registered in South Australia, operates VocaLink - an Augmentative and Alternative Communication (AAC) tool and NDIS support app.\n\nRegistered address: ${COMPANY_ADDRESS}\nPrivacy Officer: ${CONTACT_EMAIL}\nSupport: ${SUPPORT_EMAIL}\nPhone: ${SUPPORT_PHONE} (ACST business hours, Mon-Fri)\n\nThis Privacy Policy (Version ${POLICY_VERSION}) governs all personal information we collect through the VocaLink app and website. We are bound by:\n• Privacy Act 1988 (Cth) and the Australian Privacy Principles (APPs 1-13)\n• Health Records Acts (applicable State/Territory)\n• NDIS Act 2013 and NDIS Quality and Safeguards Commission Practice Standards\n• Online Safety Act 2021 (Cth)\n• Consumer Data Right (where applicable)\n• Notifiable Data Breaches (NDB) scheme - Part IIIC of the Privacy Act`,
  },
  {
    title: "2. Our Core Privacy Commitments",
    body: "Data sovereignty: Your data never leaves Australia - stored in Supabase Sydney region (ap-southeast-2).\n Never sold: We do not sell, rent, or monetise your personal information.\n Voice opt-in: Communication logging and AI voice data transmission are OFF by default - you explicitly activate them.\n Encryption: AES-256 at rest, TLS 1.3 in transit, Row Level Security (RLS) per account.\n Child safety: Strict safeguards for accounts managed on behalf of persons under 18.\n Accessibility-first: We handle disability and health data with the highest sensitivity classification.\n Sensitive data: Disability, health, and NDIS information is treated as Sensitive Information (APP 3) requiring express consent.\n Audit trail: All consent choices are timestamped and stored in your account.",
  },
  {
    title: "3. What Personal Information We Collect",
    body: "ACCOUNT DATA: Email address, full name, optional date of birth, optional NDIS number, account creation date, subscription status.\n\nCOMMUNICATION DATA (opt-in only): AAC phrases and symbol boards you create, typed sentences, spoken utterances - only when you enable communication logging.\n\nHEALTH & DISABILITY DATA (sensitive - express consent required): Mood check-ins, wellbeing scores, medications you record, incident reports, behaviour support notes, diagnoses you choose to enter.\n\nNDIS MANAGEMENT DATA: Plan budgets and categories, goals and progress notes, service agreements, provider details, appointments, complaints, support worker information.\n\nBIOMETRIC DATA: If you enable Face ID / Touch ID - biometric authentication is processed entirely on your device by the OS (iOS/Android). VocaLink never receives, stores, or transmits your biometric data.\n\nDEVICE & DIAGNOSTICS: App version, OS version, device model, crash logs (anonymised). We never access your contacts, photos, microphone audio, or GPS location unless you explicitly grant permission for a specific named feature.\n\nLEGAL BASIS: We collect data under APP 3 (collection of sensitive information), with your express consent for health/disability data, and under our legitimate interests for operational and safety purposes.",
  },
  {
    title: "4. How We Use Your Data",
    body: "PRIMARY USES:\n• Operate the app and synchronise your data across your devices\n• Generate exports, AT support letters, progress reports, and NDIS evidence packs you request\n• Send reminders and notifications you configure\n• Enable caregiver and clinician sharing features you activate\n• Process subscription payments via App Store / Google Play\n\nSECONDARY USES (anonymised/aggregated only):\n• Improve app reliability and fix bugs\n• Understand feature usage to prioritise improvements\n• Comply with Australian law and regulatory requirements\n\nWE WILL NEVER:\n• Sell, rent, or exchange your personal information with third parties\n• Use your data to target advertising\n• Feed your communication data into AI/ML training models\n• Share disability or health data with employers, insurers, or government agencies without a lawful basis\n• Transfer data outside Australia without your explicit consent and appropriate safeguards",
  },
  {
    title: "5. Voice & Speech Synthesis - Detailed Consent",
    body: "ON-DEVICE VOICES (iOS/Android TTS): All text-to-speech processing happens entirely on your device. No audio, text, or phoneme data leaves your device. Apple and Google voice processing is governed by their respective privacy policies.\n\nPREMIUM AI VOICES (ElevenLabs): When you select an ElevenLabs voice:\n1. The text you want spoken is transmitted over HTTPS to our encrypted server-side proxy.\n2. Our proxy forwards the text to ElevenLabs API under our Data Processing Agreement (DPA).\n3. ElevenLabs returns audio; the text is not retained for AI training under our DPA.\n4. Audio is played and immediately discarded - not stored by VocaLink.\n\nCONSENT CONTROLS:\n• Premium voice is opt-in - you must actively select it in Settings → Voice.\n• You can revert to device voices at any time.\n• Revoking voice consent stops all future data transmission immediately.\n• A timestamped consent record is stored in your account.\n\nVOICE CLONING: VocaLink does not offer voice cloning. If this feature is added in future, it will require separate explicit written consent and a dedicated DPA.",
  },
  {
    title: "6. Secure Data Storage & Technical Safeguards",
    body: "DATA CENTRE: Supabase Sydney (ap-southeast-2) - all data stays within Australia.\n\nENCRYPTION:\n• At rest: AES-256 (database) + AES-256 (storage)\n• In transit: TLS 1.3 minimum\n• App binary: service-role keys are never bundled\n\nACCESS CONTROLS:\n• Row Level Security (RLS): every database row is cryptographically bound to the owning account - even database administrators cannot read another user's data via the app\n• JWT-based session tokens with 7-day expiry and automatic rotation\n• Biometric lock (Face ID / Touch ID) available as second factor - processed on-device only\n\nSECURITY PRACTICES:\n• Periodic third-party penetration tests\n• Automated vulnerability scanning on dependencies\n• Principle of least privilege on all API routes\n• No sensitive data in app logs or crash reports\n• Anonymous crash diagnostics only (Expo crash analytics)\n\nLIMITATION: No system is 100% secure. We encourage strong passwords and keeping your device OS updated.",
  },
  {
    title: "7. User Consent for Data & Voice - Full Record",
    body: "CONSENT PRINCIPLES:\n• Consent is granular: each data type has a separate on/off toggle\n• Required data (account operation) is clearly marked\n• Optional data (communication logging, AI voice, analytics) is OFF by default\n• Consent cannot be bundled - each toggle is independent\n• Easy language versions of all consent items are provided\n\nCONSENT RECORDS:\nEvery consent action (grant, revoke, change) is stored as a timestamped record with:\n- Consent type and version\n- Timestamp (UTC)\n- IP address hash (one-way, non-reversible)\n- App version at time of consent\n\nYou can view, download, or delete your consent history at Settings → Privacy → Consent Records.\n\nWITHDRAWING CONSENT:\n• Communication logging: Settings → Privacy → Communication Logging → Off\n• AI Voice: Settings → Voice → Switch to Device Voice\n• Analytics: Settings → Privacy → Analytics → Off\n• All consent: Submit deletion request at Settings → Privacy → Delete My Account\n\nWithdrawing consent does not affect lawful processing that occurred before withdrawal.",
  },
  {
    title: "8. Children's Privacy & Child Safety Protection",
    body: "AGE REQUIREMENTS:\nAccounts for users under 18 must be created and managed by a parent, legal guardian, or NDIS-registered support worker who expressly accepts our Terms on the child's behalf.\n\nSAFEGUARDS FOR MINORS:\n• We do not knowingly collect personal data from under-18s without verified adult consent\n• Guardian accounts must be created first; minors are linked as dependent users\n• Communication logs for minor users are protected with additional access controls\n• Minor accounts cannot be linked to payment methods\n\nCHILD SAFETY COMPLIANCE:\n• Online Safety Act 2021 (Cth) - we comply with all basic online safety expectations for app providers\n• eSafety Commissioner guidelines for services used by children with disability\n• NDIS Quality & Safeguards Commission Practice Standards - child safety requirements\n• Australian Government's National Framework for Protecting Australia's Children\n• Mandatory reporting: staff and contractors who become aware of suspected child abuse are required by law to report to relevant State/Territory authorities\n\nDATA DELETION FOR MINORS:\nIf you believe a child's data was collected without proper consent, contact privacy@vocalink.app immediately. We will delete the data within 24 hours and notify you of the deletion.\n\nCONTENT FILTERING:\nCommunication boards and symbol libraries are moderated for age-appropriate content.",
  },
  {
    title: "9. NDIS-Specific Data Handling",
    body: "NDIS DATA CLASSIFICATION:\nNDIS plan data, budgets, goals, service agreements, and provider information is treated as sensitive health and disability information under the Privacy Act 1988 (Cth).\n\nNDIS QUALITY & SAFEGUARDS:\n• We handle NDIS data in accordance with the NDIS Practice Standards (Quality Indicators)\n• NDIS participant information is never shared with the NDIA, NDIS Commission, or any other government body without a lawful basis or your explicit consent\n• Support workers you add are granted read-only access to the specific data you authorise - no broader access\n• You can revoke support worker access at any time in Settings → Support Network\n\nNDIS EVIDENCE PACKS:\nExported evidence packs are generated on your device or our secure server on demand. They are not stored after delivery. The content is exactly what you see in the app - we do not add, remove, or modify any NDIS data in exports.\n\nPLAN MANAGER DATA:\nIf you integrate with a plan manager or use our billing features, we process payment reference data under the NDIS Pricing Arrangements - never participant banking details.",
  },
  {
    title: "10. Data Sharing - Full Disclosure",
    body: "We share your data ONLY with:\n\n1. SUPABASE (data storage) - Sydney region (ap-southeast-2). Bound by Supabase DPA. Does not access, use, or retain your data beyond hosting.\n\n2. ELEVENLABS (premium voice only) - Limited strictly to text sent for speech generation under our DPA. No AI training. No data retention beyond the API call.\n\n3. APPLE / GOOGLE (platform services) - Purchase verification, crash analytics. Subject to Apple App Store and Google Play privacy policies respectively.\n\n4. EXPO (diagnostics) - Anonymised crash/error reports only. No personal information, no communication content.\n\n5. CLINICIANS / SUPPORT WORKERS YOU INVITE - You control who is added, what they can see, and can revoke access at any time. We are a data processor for this sharing; you are the controller.\n\n6. LAW ENFORCEMENT / COURTS - Only if required by a valid Australian court order, warrant, or statutory obligation. We will notify you where legally permitted before complying.\n\nWE WILL NEVER SHARE WITH:\n• Data brokers or data aggregators\n• Insurance companies without your written consent\n• Employers or government agencies for surveillance purposes\n• Marketing or advertising networks\n• Any entity outside Australia without your explicit cross-border consent",
  },
  {
    title: "11. Data Retention & Secure Deletion",
    body: "ACTIVE ACCOUNT: Data is retained for the duration of your account and subscription.\n\nACCOUNT DELETION:\n• Personal profile data: deleted within 14 days (we exceed the standard)\n• Communication logs: deleted immediately upon request\n• NDIS management data: deleted within 14 days\n• Consent records: retained for 7 years (legal obligation)\n• Anonymised aggregate statistics: retained indefinitely (non-identifiable)\n• Cloud backups: purged within 60 days\n• Supabase soft-deletion → hard-deletion pipeline: automated, auditable\n\nSECURE DELETION PROCESS:\n1. Data is overwritten with zeroes in the active database\n2. Row-level deletion confirmed by automated audit log\n3. Backup purge job runs within 60-day window\n4. Deletion confirmation email sent to you\n\nDATA PORTABILITY:\nBefore deleting, you can export all your data (Settings → Privacy → Export My Data) in JSON and CSV formats, including communication logs, routines, goals, and NDIS data.",
  },
  {
    title: "12. Your Rights Under Australian Privacy Law",
    body: "Under the Privacy Act 1988 (Cth) and Australian Privacy Principles:\n\nAPP 12 - ACCESS: Request a copy of all personal information we hold about you. We respond within 30 days.\n\nAPP 13 - CORRECTION: Request correction of inaccurate or out-of-date information. We act within 14 days or explain any refusal.\n\nAPP 1 - TRANSPARENCY: You have read this policy. It is always available in-app and at vocalink.app/privacy.\n\nAPP 6 - USE & DISCLOSURE: Limit how we use your data - see consent controls in Section 7.\n\nNOTIFIABLE DATA BREACH RIGHTS:\nUnder the NDB scheme, if a breach is likely to cause serious harm, we must notify you and the OAIC within 30 days of becoming aware. We maintain a 24-hour incident response team for breach detection.\n\nDATA PORTABILITY: Download your data any time - Settings → Privacy → Export My Data.\n\nDELETION: Request full account deletion - Settings → Privacy → Delete My Account, or email privacy@vocalink.app.\n\nTO EXERCISE ANY RIGHT: ${CONTACT_EMAIL} | Phone: ${SUPPORT_PHONE}",
  },
  {
    title: "13. Notifiable Data Breach Response Plan",
    body: "We maintain a formal Data Breach Response Plan under the Privacy Act 1988 Part IIIC:\n\nDETECTION & ASSESSMENT (0-24 hours):\n• Automated monitoring triggers on unusual data access patterns\n• Security incident response team assesses scope and impact within 4 hours\n• Containment actions initiated immediately\n\nNOTIFICATION (24-72 hours):\n• Affected users notified via in-app alert and email within 48 hours of confirmed eligible breach\n• OAIC notified within 30 days as required by law\n• Notification includes: what happened, what data was affected, what steps we took, what you should do\n\nREMEDIATION:\n• Root cause analysis completed within 7 days\n• Preventive measures implemented and documented\n• Post-incident review published to users within 30 days where possible\n\nREPORTING A SUSPECTED BREACH: If you believe your account has been accessed without authorisation, contact security@vocalink.app immediately.",
  },
  {
    title: "14. Accessibility Standards & NDIS Accessibility",
    body: "VocaLink is designed to meet and exceed accessibility standards:\n\nWEB CONTENT ACCESSIBILITY:\n• WCAG 2.1 Level AA (minimum) - targeting WCAG 2.2 Level AA\n• WCAG 2.1 Success Criterion 1.4.3 (contrast ratio ≥ 4.5:1)\n• Minimum touch target size: 44×44pt (Apple HIG / WCAG 2.5.5)\n\niOS ACCESSIBILITY:\n• VoiceOver: all interactive elements have accessibilityLabel and accessibilityHint\n• Dynamic Type: all text scales with system font size (maxFontSizeMultiplier applied)\n• Reduce Motion: all animations respect the system Reduce Motion setting\n• Reduce Transparency: all surfaces respect the system Reduce Transparency setting\n• High Contrast: full Dark Mode and high-contrast palette supported\n• Switch Control: all interactive elements are reachable via Switch Access\n• Guided Access: compatible for locked single-app classroom use\n\nANDROID ACCESSIBILITY:\n• TalkBack: content descriptions on all interactive elements\n• Large Text / Display Size: responsive layout with no truncation\n• Colour correction / inversion modes: all UI elements tested\n\nNDIS PARTICIPANT ACCESSIBILITY:\n• Easy English option for key screens\n• Mulberry Symbols (CC BY-SA) for AAC communication\n• Customisable symbol board size (2×2 to 8×8 grid)\n• Adjustable scan timing for switch access users\n• Caregiver mode to prevent accidental edits\n\nACCESSIBILITY COMPLAINTS: support@vocalink.app - we respond within 5 business days and resolve within 30 days.",
  },
  {
    title: "15. Business Registration & Legal Entity",
    body: `LEGAL ENTITY:\nCompany Name: ${COMPANY_NAME}\nABN: ${ABN}\nACN: ${ACN}\nRegistered State: South Australia, Australia\nRegistered Address: ${COMPANY_ADDRESS}\n\nREGULATORY COMPLIANCE:\n• Australian Business Register (ABR) registered entity\n• Compliant with Corporations Act 2001 (Cth)\n• NDIS provider obligations under NDIS Act 2013 (where applicable)\n• Consumer data obligations under Competition and Consumer Act 2010 (Cth)\n\nAPP STORE REGISTRATIONS:\n• Apple App Store: Developer account registered under ABN ${ABN}\n• Google Play Console: Developer account registered under ABN ${ABN}\n\nINSURANCE:\n• Professional indemnity insurance\n• Public liability insurance\n• Cyber liability insurance`,
  },
  {
    title: "16. App Store & Google Play Legal Compliance",
    body: "APPLE APP STORE COMPLIANCE:\n• Apple Developer Program License Agreement (DPLA)\n• App Store Review Guidelines - Section 5 (Legal): we comply with all applicable laws\n• App Store Data Safety Labels: accurately reflect data collection practices in this policy\n• IDFA / ATT: we do not use Apple's Advertising Identifier or request ATT authorisation\n• In-App Purchase: all purchases processed by Apple; subject to Apple's Media Services T&Cs\n• Age Rating: rated 4+ (no objectionable content)\n• App Store Small Business Program participant\n\nGOOGLE PLAY COMPLIANCE:\n• Google Play Developer Program Policies\n• Google Play Data Safety Section: declarations match this privacy policy\n• Android advertising ID: we do not use GAID or request advertising ID access\n• Permissions: all permissions declared in AndroidManifest with justification\n• Target API: compliant with Google's target API level requirements\n• In-App Billing: all purchases processed by Google; subject to Google Play T&Cs\n• Google Play Families Policy: compliant for apps used by children under adult supervision\n\nBOTH PLATFORMS:\n• Neither Apple nor Google is responsible for VocaLink content, support, or warranty\n• Both platforms' EULA applies as supplementary terms",
  },
  {
    title: "17. Cookies, Tracking & Analytics",
    body: "MOBILE APP: Does not use browser cookies.\n\nSESSION MANAGEMENT:\n• Supabase JWT session tokens - stored in device secure keychain (iOS Keychain / Android Keystore)\n• Session tokens expire after 7 days and auto-rotate on each use\n• Refresh tokens are single-use and cryptographically rotated\n\nLOCAL STORAGE:\n• AsyncStorage used only for non-sensitive preferences (theme, layout)\n• No health, identity, or NDIS data stored unencrypted in AsyncStorage\n\nCRASH ANALYTICS:\n• Expo Diagnostics (anonymised crash reports only)\n• No personal identifiers in crash payloads\n• Crash data aggregated and reviewed within 24 hours\n\nWE DO NOT USE:\n• Google Analytics, Firebase Analytics, or Google Tag Manager\n• Facebook SDK, Pixel, or Meta tracking\n• Cross-app tracking identifiers (ATT, GAID)\n• Third-party advertising networks or bidding platforms\n• Session replay tools (Hotjar, FullStory, etc.)",
  },
  {
    title: "18. Cross-Border Data Transfer Policy",
    body: "Australian data residency is our default and primary commitment.\n\nALL PRIMARY DATA STAYS IN AUSTRALIA:\n• Supabase database and file storage: Sydney region (ap-southeast-2)\n• No replication to overseas regions without your explicit consent\n\nLIMITED CROSS-BORDER TRANSFERS (only when you use specific features):\n• ElevenLabs (premium voice): text transmitted to ElevenLabs servers under DPA with Australian-law-equivalent protections\n• Apple/Google: crash analytics and purchase verification processed on their infrastructure (subject to their APPs-equivalent commitments)\n\nSAFEGUARDS FOR CROSS-BORDER TRANSFERS (APP 8):\n• We only transfer data internationally when necessary and with contractual data processing agreements\n• We ensure overseas recipients handle your data under standards at least equivalent to the APPs\n• You may opt out of cross-border transfers by using device voices only and not using third-party integrations\n\nYour explicit consent to cross-border transfer is captured in your Consent Records.",
  },
  {
    title: "19. Changes to This Privacy Policy",
    body: 'We may update this Privacy Policy as our practices evolve, legislation changes, or new features are added.\n\nNOTIFICATION OF CHANGES:\n• Material changes: in-app banner notification at least 14 days before the change takes effect\n• You will be asked to acknowledge material changes before continuing to use the app\n• Minor changes (typo corrections, clarifications): updated policy published without prior notice\n\nVERSION HISTORY:\n• All previous versions are archived and available on request at privacy@vocalink.app\n• The version number and "Last updated" date at the top of this policy always reflect the current version\n\nCONTINUED USE: Your continued use of VocaLink after the effective date of any changes constitutes acceptance of the updated policy. If you do not agree, you may request account deletion before the effective date.',
  },
  {
    title: "20. Complaints, Contact & Escalation",
    body: `STEP 1 - CONTACT US FIRST:\nPrivacy Officer: ${CONTACT_EMAIL}\nPhone: ${SUPPORT_PHONE} (Mon-Fri, ACST business hours)\nWe acknowledge complaints within 2 business days and aim to resolve within 30 days.\n\nSTEP 2 - EXTERNAL ESCALATION (if unresolved):\n\nOffice of the Australian Information Commissioner (OAIC):\nwww.oaic.gov.au | Phone: ${OAIC_PHONE}\nFor Privacy Act complaints about how we handle personal information.\n\nNDIS Quality and Safeguards Commission:\nndiscommission.gov.au | Phone: ${NDIS_COMMISSION_PHONE}\nFor complaints about NDIS data handling or support worker privacy breaches.\n\neSafety Commissioner:\nesafety.gov.au | For online safety concerns, child safety, or cyberbullying.\n\nAustralian Competition and Consumer Commission (ACCC):\naccc.gov.au | For consumer protection issues related to the app.\n\nState/Territory Health Complaints Bodies:\nFor health record complaints in your state or territory.`,
  },
];

export default function PrivacyPolicyScreen() {
  const { colors } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        meta: {
          paddingHorizontal: Spacing.md,
          paddingTop: Spacing.sm,
          paddingBottom: Spacing.xs,
          fontSize: FontSize.xs,
          fontFamily: Fonts.regular,
          color: colors.textMuted,
        },
        card: {
          backgroundColor: colors.surface,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
        },
        sectionTitle: {
          fontSize: FontSize.md,
          fontFamily: Fonts.bold,
          color: colors.text,
          marginBottom: Spacing.xs,
        },
        sectionBody: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          lineHeight: 20,
        },
        highlightCard: {
          backgroundColor: colors.primaryLight,
          borderColor: colors.primary,
          borderWidth: 1,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.lg,
        },
        highlightText: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.semibold,
          color: colors.primary,
          lineHeight: 20,
        },
        contactBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.xs,
          backgroundColor: colors.surface,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
        },
        contactText: {
          flex: 1,
          fontSize: FontSize.sm,
          fontFamily: Fonts.semibold,
          color: colors.primary,
        },
        footer: { height: Spacing.xxl },
      }),
    [colors],
  );

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <NavBar title="Privacy Policy" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <Text style={styles.meta} maxFontSizeMultiplier={MaxFontScale.body}>
          Version {POLICY_VERSION} · Last updated: {LAST_UPDATED} · Privacy Act
          1988 (Cth)
        </Text>

        <View style={styles.highlightCard}>
          <Text
            style={styles.highlightText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Data stored in Australia (Sydney) · Never sold · 20 detailed
            sections · APPs 1-13 compliant · NDB scheme · NDIS Practice
            Standards · Online Safety Act 2021
          </Text>
        </View>

        <TouchableOpacity
          style={styles.contactBtn}
          onPress={() =>
            Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})
          }
          accessibilityRole="link"
          accessibilityLabel={`Email privacy officer at ${CONTACT_EMAIL}`}
        >
          <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
          <Text
            style={styles.contactText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Privacy Officer: {CONTACT_EMAIL}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.contactBtn}
          onPress={() =>
            Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {})
          }
          accessibilityRole="link"
          accessibilityLabel={`Email support at ${SUPPORT_EMAIL}`}
        >
          <Ionicons name="help-circle" size={18} color={colors.primary} />
          <Text
            style={styles.contactText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Support: {SUPPORT_EMAIL}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.contactBtn}
          onPress={() =>
            Linking.openURL("https://www.oaic.gov.au").catch(() => {})
          }
          accessibilityRole="link"
          accessibilityLabel="Open OAIC website to lodge a complaint"
        >
          <Ionicons name="alert-circle" size={18} color={colors.primary} />
          <Text
            style={styles.contactText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Lodge complaint: OAIC (oaic.gov.au)
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </TouchableOpacity>

        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.card}>
            <Text style={styles.sectionTitle} maxFontSizeMultiplier={1.3}>
              {s.title}
            </Text>
            <Text style={styles.sectionBody} maxFontSizeMultiplier={1.4}>
              {s.body}
            </Text>
          </View>
        ))}

        <View style={styles.footer} />
      </ScrollView>
    </SafeAreaView>
  );
}
