import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const GITHUB_PAT = Deno.env.get("GITHUB_PAT");
const REPO = "CavenLink-Dev/CavenLink";
const BRANCH = "master";

async function fetchFileFromGitHub(filePath) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${filePath}?ref=${BRANCH}`, {
    headers: {
      "Authorization": `Bearer ${GITHUB_PAT}`,
      "Accept": "application/vnd.github+json",
    }
  });
  const data = await res.json();
  if (data.content) return atob(data.content.replace(/\n/g, ""));
  return null;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { featureDescription, filesToRead = [] } = await req.json();

    // Fetch relevant files from GitHub for context
    const fileContents = {};
    const defaultFiles = [
      "store/appStore.ts",
      "constants/theme.ts",
      "types/database.ts",
      ...filesToRead
    ];

    for (const f of defaultFiles.slice(0, 5)) {
      const content = await fetchFileFromGitHub(f);
      if (content) fileContents[f] = content.slice(0, 3000); // Limit size
    }

    const contextSummary = Object.entries(fileContents)
      .map(([path, content]) => `\n\n=== ${path} (excerpt) ===\n${content}`)
      .join("");

    const prompt = `You are an expert Expo React Native / TypeScript developer working on VocaLink/CavenLink — an AAC (Augmentative & Alternative Communication) app for NDIS participants (kids 8+ and adults with disabilities).

TECH STACK:
- Expo SDK 54, React Native 0.81, TypeScript
- Expo Router (file-based routing under app/(app)/ and app/(auth)/)
- Zustand state in store/appStore.ts
- Supabase backend (Sydney region)
- ElevenLabs TTS
- iOS-first design (Apple HIG, Dynamic Type, VoiceOver)

HOUSE RULES:
- Never break offline AAC communication or emergency flows
- All UI must be iOS-native (Apple HIG, SF-style, haptics, safe areas)
- Use theme tokens from constants/theme.ts, never hardcode colors
- Use Ionicons, never emoji in UI
- TypeScript strict — no 'any' types
- Validation: npx tsc --noEmit must pass

EXISTING CODEBASE CONTEXT:
${contextSummary}

FEATURE REQUEST:
${featureDescription}

Generate a complete, production-ready implementation. For each file that needs to be created or modified:
1. State the full file path
2. Whether it's a NEW file or EDIT to existing
3. The complete file content (for new files) OR the exact find/replace patches (for edits)
4. A brief explanation of what changed and why

Format your response as:
---
## Implementation Plan
[Brief overview]

## Files

### FILE 1: [path] (NEW/EDIT)
[explanation]
\`\`\`typescript
[complete content or patches]
\`\`\`

### FILE 2: [path] (NEW/EDIT)
...
---

## Commit Message
[conventional commit message]

## EAS Deploy Command
\`\`\`
eas update --channel preview --message "[message]"
\`\`\`

## Validation
- [ ] npx tsc --noEmit
- [ ] npx expo-doctor
- [ ] Test on iPhone Expo Go`;

    const result = await base44.integrations.Core.InvokeLLM({
      prompt,
      model: "claude_sonnet_4_6",
      response_json_schema: null
    });

    return Response.json({ code: result, filesRead: Object.keys(fileContents) });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});