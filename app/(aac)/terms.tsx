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
const TERMS_VERSION = "3.0";
const COMPANY_NAME = "VocaLink Pty Ltd";
const ABN = "00 000 000 000"; // placeholder - update before App Store submission
const ACN = "000 000 000"; // placeholder - update before App Store submission
const COMPANY_ADDRESS = "Adelaide, South Australia, Australia";
const CONTACT_EMAIL = "legal@vocalink.app";
const SUPPORT_EMAIL = "support@vocalink.app";
const PRIVACY_EMAIL = "privacy@vocalink.app";
const SUPPORT_PHONE = "(08) 0000 0000";
const NDIS_COMMISSION_PHONE = "1800 035 544";
const OAIC_PHONE = "1300 363 992";

interface Section {
  title: string;
  body: string;
}

const SECTIONS: Section[] = [
  {
    title: "1. About VocaLink & Legal Entity",
    body: `VocaLink is an Augmentative and Alternative Communication (AAC) tool and NDIS support journal developed and operated in Australia by:\n\n${COMPANY_NAME}\nABN: ${ABN} | ACN: ${ACN}\nRegistered address: ${COMPANY_ADDRESS}\nLegal: ${CONTACT_EMAIL} | Support: ${SUPPORT_EMAIL}\nPhone: ${SUPPORT_PHONE} (ACST business hours, Mon-Fri)\n\nThe app is NOT a registered medical device, NOT a clinical service, and is NOT affiliated with the National Disability Insurance Agency (NDIA), the NDIS Quality and Safeguards Commission, or any government body.\n\nVersion ${TERMS_VERSION} of these Terms applies to all users from ${LAST_UPDATED}.`,
  },
  {
    title: "2. Acceptance of Terms",
    body: "By downloading, installing, or using VocaLink you confirm you have read, understood, and agree to these Terms and our Privacy Policy in full.\n\nIf you are setting up the app on behalf of a person with disability, you confirm you have lawful authority (parental responsibility, guardianship order, or explicit written authorisation) to agree on their behalf.\n\nIf you do not agree, uninstall the app and contact us to request account deletion. Your continued use after any update to these Terms constitutes acceptance of the updated Terms.",
  },
  {
    title: "3. Eligibility & Age Restrictions",
    body: "MINIMUM AGE: You must be at least 18 years old to create an account independently.\n\nCHILDREN (UNDER 18): May use VocaLink only under direct supervision of a parent, legal guardian, or NDIS-registered support worker who accepts these Terms on their behalf and remains responsible for their use.\n\nCHILD SAFETY COMMITMENT:\n• We do not knowingly collect personal data from children without verified parental/guardian consent\n• Accounts used by or for persons under 18 must be created and managed by a responsible adult\n• Any child-facing content complies with the Online Safety Act 2021 (Cth) and eSafety Commissioner guidelines\n• We comply with Australia's child safety standards and Basic Online Safety Expectations (BOSE)\n• If we discover an account has been created by an under-18 without guardian consent, we will suspend and delete it promptly\n• To report a child safety concern: ${SUPPORT_EMAIL} or eSafety Commissioner esafety.gov.au",
  },
  {
    title: "4. Accounts & Security",
    body: "You are solely responsible for:\n• Keeping your password and biometric lock secure and confidential\n• Not sharing your login credentials with any person\n• Immediately notifying us of suspected unauthorised access at ${CONTACT_EMAIL}\n• Keeping your email address current for account recovery\n• All activity that occurs under your account\n\nBIOMETRIC AUTHENTICATION: Face ID / Touch ID is processed entirely by your device OS and never transmitted to our servers.\n\nCAREGIVER MODE: Requires a separate passcode distinct from the participant's access. This passcode must never be shared with the participant without their informed consent. Caregiver access logs are recorded for accountability.\n\nACCOUNT DELETION: You may request full account and data deletion at any time via Settings → Account → Delete Account, or by emailing ${CONTACT_EMAIL}.",
  },
  {
    title: "5. Acceptable Use",
    body: "You must NOT use VocaLink to:\n• Harm, harass, stalk, coerce, intimidate, or impersonate any person\n• Access, view, or modify another participant's data without authorisation\n• Upload content that infringes copyright, trademarks, or third-party rights\n• Reverse-engineer, scrape, decompile, or overload our systems\n• Violate the NDIS Code of Conduct, NDIS Act 2013, or any applicable law\n• Make false reports to emergency services, the NDIA, or any authority\n• Circumvent security, Row Level Security (RLS), or privacy controls\n• Transmit malware, spam, or unsolicited communications\n• Collect or harvest other users' personal information\n• Use the app for commercial AAC services without a written business licence agreement\n\nViolations may result in immediate suspension, account termination, and referral to relevant authorities.",
  },
  {
    title: "6. NDIS Information Disclaimer",
    body: "VocaLink provides NDIS budget tracking, plan summaries, pricing information, and goal tools as a CONVENIENCE ONLY. This information:\n• Is NOT financial, legal, or clinical advice\n• May not reflect the most current NDIS Pricing Arrangements and Support Catalogue\n• Is NOT a substitute for advice from your Support Coordinator, Plan Manager, or LAC\n• Does not constitute an official NDIS plan or NDIS-funded service\n• Cannot guarantee specific NDIS plan outcomes or approval\n\nNDIS PRICING: Pricing data is sourced from the NDIS Price Guide but may lag official updates by up to 30 days. Always verify with the NDIA at ndis.gov.au.\n\nAlways verify all funding decisions, budgets, and support arrangements with your planner or a registered NDIS provider before making financial commitments.",
  },
  {
    title: "7. Emergency Disclaimer - CRITICAL",
    body: " LIFE-THREATENING EMERGENCIES: CALL 000 IMMEDIATELY.\n\nVocaLink is a COMMUNICATION TOOL ONLY. It:\n• Is NOT a monitored emergency or duress alarm service\n• CANNOT dispatch police, ambulance, or fire services\n• Is NOT staffed 24 hours a day, 7 days a week\n• Does NOT guarantee message delivery in the event of network outages, device failure, or app crashes\n• Does NOT replace trained crisis support or clinical intervention\n\nThe Emergency screen (SOS button) provides quick access to pre-saved phrases and crisis line phone numbers to assist communication. Pre-saved phrases and contacts are NOT automatically transmitted to anyone.\n\nNDIS SAFEGUARDING: If you witness or experience abuse, neglect, or exploitation, contact the NDIS Quality and Safeguards Commission on ${NDIS_COMMISSION_PHONE}.\n\nCRISIS LINES (free, 24/7):\n• Emergency: 000\n• Lifeline: 13 11 14\n• Beyond Blue: 1300 22 4636\n• Suicide Call Back Service: 1300 659 467\n• 1800RESPECT: 1800 737 732",
  },
  {
    title: "8. Health & Medical Disclaimer",
    body: "Medication tracking, wellbeing check-ins, incident reporting, and behaviour support note features are organisational tools only.\n\nThey do NOT:\n• Constitute medical, psychiatric, nursing, or clinical advice\n• Replace or supplement a clinical assessment or treatment plan\n• Function as a recognised health record for regulatory, insurance, or legal purposes\n• Satisfy mandatory reporting or clinical documentation obligations\n\nAll medical decisions - including medication changes, dosing, and health interventions - must be made in consultation with a qualified health professional registered under AHPRA or equivalent authority.\n\nFor medical emergencies: call 000.",
  },
  {
    title: "9. Duty of Care & Mandatory Reporting",
    body: "Where you are a registered NDIS provider or support worker using VocaLink in a professional capacity:\n\n• You retain your full statutory duty of care obligations under applicable State/Territory law\n• VocaLink's incident recording tool does NOT satisfy mandatory reporting obligations under the NDIS Act 2013 or State/Territory child protection legislation\n• Reportable incidents involving NDIS participants must be reported to the NDIS Quality and Safeguards Commission via ndiscommission.gov.au within required timeframes\n• Child protection concerns must be reported to the relevant State/Territory child protection authority\n• VocaLink records may be subpoenaed or requested by regulators - maintain records accordingly\n\nVocaLink Pty Ltd is not liable for any failure by support workers or providers to meet their mandatory reporting obligations.",
  },
  {
    title: "10. NDIS Code of Conduct Compliance",
    body: "Registered NDIS providers and workers using this app must at all times comply with the NDIS Code of Conduct (NDIS Act 2013, s73B), including obligations to:\n• Act with respect for individual rights to self-determination and decision-making\n• Respect the privacy of people with disability\n• Provide supports and services in a safe and competent manner\n• Act with integrity, honesty, and transparency\n• Promptly take steps to raise and act on concerns about matters that might affect the quality and safety of supports\n• Take all reasonable steps to prevent and respond to all forms of violence, exploitation, neglect, and abuse\n\nVocaLink tool features (behaviour support notes, incident records, goal tracking) are designed to support - not replace - compliance with these obligations.",
  },
  {
    title: "11. Subscriptions & Refunds",
    body: "VocaLink Pro is billed via Apple App Store or Google Play. All purchases are subject to the relevant platform terms:\n• Apple App Store: apple.com/legal/internet-services/itunes\n• Google Play: play.google.com/about/play-terms\n\nCANCELLATION: Cancelling a subscription stops future billing but does not refund the current billing period.\n\nNDIS PLAN MANAGEMENT: If you are seeking to use VocaLink as an NDIS-funded reasonable and necessary support, contact your Plan Manager or Support Coordinator for eligibility guidance. VocaLink Pty Ltd does not bill the NDIA directly.\n\nAUSTRALIAN CONSUMER LAW (ACL) REFUNDS: If you believe you are entitled to a remedy under the ACL (e.g. for a major failure of the service), contact ${CONTACT_EMAIL}. Nothing in these Terms excludes, restricts, or modifies any right or remedy you have under the ACL that cannot be lawfully excluded.\n\nCONSUMER GUARANTEES: Under ACL s.64A, we guarantee our services are rendered with due care and skill, are fit for the purpose communicated to us, and will be delivered within a reasonable time.",
  },
  {
    title: "12. Intellectual Property",
    body: "VocaLink and all its content, code, designs, trademarks, and trade dress are owned by VocaLink Pty Ltd and protected by Australian and international IP laws.\n\nLICENCED COMPONENTS:\n• Mulberry Symbols: © Cboard OÜ / Steve Lee, licensed CC BY-SA 4.0 (mulberrysymbols.co.uk)\n• Expo, React Native: MIT licence\n• ElevenLabs API: used under ElevenLabs Terms of Service\n• Supabase: Apache 2.0\n\nUSER CONTENT: You retain ownership of all communication phrases, journal entries, and personal data you create. You grant VocaLink Pty Ltd a limited, non-exclusive licence to store and process this data solely to provide the app service.\n\nYou must NOT copy, distribute, sublicence, or commercialise any part of the VocaLink app, design, or code without prior written consent from VocaLink Pty Ltd.",
  },
  {
    title: "13. Accessibility Commitment",
    body: "VocaLink is designed to meet WCAG 2.1 AA, iOS Human Interface Guidelines, and Australian accessibility standards.\n\nFEATURES SUPPORTED:\n• VoiceOver (iOS) and TalkBack (Android) screen readers\n• Dynamic Type and large font sizes - no truncation at any size\n• Reduce Motion: all animations respect the system preference\n• Reduce Transparency: all surfaces respect the system preference\n• High contrast and Dark Mode\n• Switch Control (iOS) and Switch Access (Android)\n• Guided Access: compatible for locked single-app classroom use\n• Mulberry Symbols for AAC communication (CC BY-SA)\n• Easy English option for key screens\n• Customisable symbol grid (2×2 to 8×8)\n\nNDIS AT COMPATIBILITY: VocaLink is tested with common AAC hardware (Apple iPad, iOS devices with Switch Control). For compatibility with specific NDIS-funded AT hardware, contact ${SUPPORT_EMAIL}.\n\nACCESSIBILITY COMPLAINT: If you experience a barrier, email ${SUPPORT_EMAIL}. We acknowledge within 2 business days and resolve within 30 days. Unresolved complaints can be escalated to the Australian Human Rights Commission (humanrights.gov.au).",
  },
  {
    title: "14. Data & Privacy Summary",
    body: "Your use of VocaLink is governed by our Privacy Policy (accessible at Settings → Privacy Policy or via the link in the app footer).\n\nKEY SUMMARY:\n• Data stored in Australia (Supabase Sydney ap-southeast-2)\n• Never sold to third parties\n• Sensitive disability and health data handled under Privacy Act 1988 (Cth) and Australian Privacy Principles (APPs 1-13)\n• Notifiable Data Breach (NDB) scheme compliance - Part IIIC, Privacy Act 1988\n• You may access, correct, or delete your account and all data at any time\n• Communication logging is OFF by default\n• Biometric data (Face ID / Touch ID) is processed on-device only - never transmitted\n\nFor privacy questions: ${PRIVACY_EMAIL}",
  },
  {
    title: "15. Consumer Guarantees & Warranty Disclaimer",
    body: 'CONSUMER GUARANTEES: Nothing in these Terms excludes, restricts, or modifies any consumer guarantee, right, or remedy under the Australian Consumer Law (ACL, Schedule 2 of the Competition and Consumer Act 2010) that cannot lawfully be excluded.\n\nWARRANTY DISCLAIMER (to the maximum extent permitted by law):\n• VocaLink is provided "as is" and "as available" without warranties of any kind\n• We do not warrant that the app will be error-free, uninterrupted, or free of viruses\n• We do not warrant the accuracy, completeness, or suitability of NDIS pricing data, budget estimates, or information provided through the app\n• We do not warrant that the app will meet your specific clinical, legal, or compliance requirements\n\nRESIDENT REMEDY: If a consumer guarantee is breached, your remedy under the ACL may include a repair, replacement, refund, or compensation for consequential loss.',
  },
  {
    title: "16. Limitation of Liability",
    body: "TO THE MAXIMUM EXTENT PERMITTED BY AUSTRALIAN LAW, VocaLink Pty Ltd is not liable for:\n• Any indirect, incidental, special, or consequential loss\n• Loss of data arising from device failure, network outage, or user error\n• Financial decisions made based on NDIS budget or pricing information in the app\n• Clinical or health outcomes from use of health-tracking features\n• Service interruptions due to third-party providers (Supabase, ElevenLabs, Apple, Google, Cloudflare)\n• Loss or damage arising from unauthorised access to your account caused by your failure to secure credentials\n\nOUR CAP: Where liability cannot be excluded under the ACL, our total aggregate liability to you for all claims arising from use of the app is limited to the amount you paid for the app subscription in the 12 months preceding the claim, or AU$100 - whichever is greater.\n\nNothing in these Terms excludes liability for death or personal injury caused by our negligence, or for fraud or fraudulent misrepresentation.",
  },
  {
    title: "17. Indemnification",
    body: "You agree to indemnify, defend, and hold harmless VocaLink Pty Ltd, its officers, directors, employees, and contractors from and against any claims, damages, penalties, fines, losses, and expenses (including reasonable legal fees) arising out of or related to:\n• Your breach of these Terms\n• Your violation of any applicable law or regulation\n• Your misuse of the app or its features\n• Your infringement of any third-party intellectual property, privacy, or other rights\n• False, inaccurate, or misleading information you provide through the app\n\nThis indemnification obligation does not apply to the extent any claim arises from VocaLink Pty Ltd's own negligence, wilful misconduct, or breach of the ACL.",
  },
  {
    title: "18. Dispute Resolution & Alternative Dispute Resolution",
    body: "STEP 1 - DIRECT RESOLUTION: Contact ${CONTACT_EMAIL}. We will acknowledge within 2 business days and attempt to resolve within 30 calendar days.\n\nSTEP 2 - MEDIATION: If direct resolution fails, either party may refer the dispute to mediation administered by the Australian Disputes Centre (adc.org.au) or a mutually agreed mediator in South Australia. Costs shared equally unless otherwise agreed.\n\nSTEP 3 - LITIGATION: If mediation fails, disputes are subject to the jurisdiction of the courts of South Australia, Australia.\n\nEXCEPTIONS - You may immediately refer the following to the relevant authority without following Steps 1-2:\n• Privacy complaints → Office of the Australian Information Commissioner (OAIC): ${OAIC_PHONE} or oaic.gov.au\n• NDIS complaints → NDIS Quality and Safeguards Commission: ${NDIS_COMMISSION_PHONE} or ndiscommission.gov.au\n• Online safety concerns → eSafety Commissioner: esafety.gov.au\n• Consumer disputes → Australian Competition and Consumer Commission (ACCC): accc.gov.au",
  },
  {
    title: "19. App Store & Google Play Compliance",
    body: "APPLE APP STORE:\n• This app is licensed (not sold) to you under the Apple Media Services Terms and Conditions\n• Apple is not a party to these Terms and bears no responsibility for VocaLink\n• Apple has no obligation to provide maintenance or support for VocaLink\n• Apple's standard EULA applies as supplementary terms (apple.com/legal/internet-services/itunes/appstore/)\n• In-app purchases are processed by Apple under their standard terms\n• You may contact Apple support for refund requests that qualify under Apple's refund policy\n\nGOOGLE PLAY:\n• This app complies with Google Play Developer Program Policies including Data Safety section requirements\n• Google is not a party to these Terms\n• In-app purchases are processed by Google under Google Play's terms of service\n• Data safety disclosures are maintained accurately in the Google Play Store listing\n\nBOTH PLATFORMS:\n• We maintain age-rating compliance (minimum 17+ iOS / Teen Android due to health data features)\n• Content and feature ratings are reviewed with each release\n• Platform-specific subscription terms take precedence over these Terms for billing disputes",
  },
  {
    title: "20. Third-Party Services",
    body: "VocaLink integrates the following third-party services under their respective terms:\n\n• SUPABASE (supabase.com/terms): backend database, authentication, and file storage (Australia region)\n• ELEVENLABS (elevenlabs.io/terms): AI voice synthesis for premium text-to-speech features\n• APPLE (apple.com/legal): Face ID, Sign in with Apple, App Store billing, push notifications\n• GOOGLE (policies.google.com): Google Play billing, Firebase crash reporting (if enabled)\n• EXPO (expo.dev): app build and update infrastructure\n• MULBERRY SYMBOLS (mulberrysymbols.co.uk): AAC symbol library (CC BY-SA 4.0)\n\nVocaLink Pty Ltd is not responsible for the availability, accuracy, or privacy practices of these third-party services. Your use of third-party features is subject to their respective terms.",
  },
  {
    title: "21. Force Majeure",
    body: "VocaLink Pty Ltd is not liable for any failure or delay in performing its obligations under these Terms if such failure or delay results from circumstances beyond our reasonable control, including but not limited to:\n• Natural disasters, pandemic, or public health emergency\n• Government action, regulation, or law\n• Power, internet, or telecommunications infrastructure failure\n• Third-party platform outages (Supabase, Apple, Google, ElevenLabs, Cloudflare)\n• Cyber-attacks, DDoS attacks, or security incidents outside our control\n\nWe will notify users via in-app banner or email of any material service interruption within 24 hours of becoming aware, and provide an estimated resolution timeframe where possible.",
  },
  {
    title: "22. Changes to These Terms",
    body: "We may update these Terms as our services evolve, legislation changes, or new features are added.\n\nNOTIFICATION PROCESS:\n• Material changes: in-app banner at least 14 days before the change takes effect; you will be asked to acknowledge before continuing\n• Minor clarifications (grammar, typos, formatting): effective immediately with updated date\n\nVERSION HISTORY: All prior versions are archived and available on request at ${CONTACT_EMAIL}.\n\nCONTINUED USE: Your continued use of VocaLink after the effective date of any change constitutes acceptance. If you do not agree, you may close your account before the effective date.",
  },
  {
    title: "23. Governing Law & Jurisdiction",
    body: "These Terms are governed exclusively by the laws of South Australia, Australia, without regard to conflict of law principles.\n\nYou irrevocably submit to the non-exclusive jurisdiction of the courts of South Australia and the Federal Court of Australia for any dispute arising from these Terms.\n\nCONSUMER LAW SUPREMACY: Nothing in this clause limits any right or remedy you have under the Australian Consumer Law, which applies nationwide regardless of jurisdiction choice.\n\nINTERNATIONAL USERS: If you access VocaLink from outside Australia, you are responsible for compliance with local laws. Data transferred internationally is handled as described in our Privacy Policy.",
  },
  {
    title: "24. Severability & Entire Agreement",
    body: "SEVERABILITY: If any provision of these Terms is found to be unlawful, void, or unenforceable by a court of competent jurisdiction, that provision will be deemed severed from the remainder of the Terms, which will continue in full force and effect.\n\nENTIRE AGREEMENT: These Terms, together with our Privacy Policy and any additional platform-specific terms (Apple, Google), constitute the entire agreement between you and VocaLink Pty Ltd regarding your use of the app. They supersede all prior oral or written agreements.\n\nWAIVER: No failure or delay by VocaLink Pty Ltd in exercising any right under these Terms constitutes a waiver of that right.\n\nASSIGNMENT: You may not assign your rights or obligations under these Terms without prior written consent. We may assign our rights in connection with a corporate restructure, merger, or acquisition.",
  },
  {
    title: "25. Contact, Complaints & Escalation",
    body: `${COMPANY_NAME}\nABN: ${ABN} | ACN: ${ACN}\nAddress: ${COMPANY_ADDRESS}\n\nCONTACT CHANNELS:\n• Legal: ${CONTACT_EMAIL}\n• Support: ${SUPPORT_EMAIL}\n• Privacy Officer: ${PRIVACY_EMAIL}\n• Phone: ${SUPPORT_PHONE} (ACST, Mon-Fri 9am-5pm)\n\nCOMPLAINT PROCEDURE:\n1. Submit complaint to ${CONTACT_EMAIL} with full details\n2. We acknowledge within 2 business days\n3. We resolve within 30 calendar days where possible\n4. Written outcome provided\n\nEXTERNAL ESCALATION:\n• Privacy complaints → OAIC: ${OAIC_PHONE} or oaic.gov.au\n• NDIS concerns → NDIS Quality and Safeguards Commission: ${NDIS_COMMISSION_PHONE}\n• Consumer disputes → ACCC: accc.gov.au\n• Online safety → eSafety Commissioner: esafety.gov.au\n• Accessibility → Australian Human Rights Commission: humanrights.gov.au`,
  },
];

export default function TermsScreen() {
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
        emergencyCard: {
          backgroundColor: "#FF3B3015",
          borderColor: "#FF3B30",
          borderWidth: 1.5,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.lg,
        },
        emergencyText: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.semibold,
          color: "#FF3B30",
          lineHeight: 20,
        },
        contactBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.xs,
          backgroundColor: colors.primaryLight,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.lg,
        },
        contactText: {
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
      <NavBar title="Terms & Conditions" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <Text style={styles.meta} maxFontSizeMultiplier={MaxFontScale.body}>
          Last updated: {LAST_UPDATED} · ABN {ABN}
        </Text>

        {/* Emergency call-out */}
        <View
          style={styles.emergencyCard}
          accessible
          accessibilityLabel="Emergency warning: if there is an immediate threat to life, call 000"
        >
          <Text
            style={styles.emergencyText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {" "}
            Emergency: If there is an immediate threat to life, call 000.
            VocaLink does not replace emergency services.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.contactBtn}
          onPress={() =>
            Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})
          }
          accessibilityRole="link"
          accessibilityLabel={`Email legal team at ${CONTACT_EMAIL}`}
        >
          <Ionicons name="mail" size={18} color={colors.primary} />
          <Text
            style={styles.contactText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Questions? Email our legal team: {CONTACT_EMAIL}
          </Text>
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
