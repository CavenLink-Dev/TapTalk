/**
 * Auth0 environment helpers for Expo.
 *
 * This keeps Auth0 configuration in one place and fails early with an
 * actionable message when required values are missing.
 */

type Auth0Config = {
  domain: string;
  clientId: string;
  audience?: string;
  customScheme: string;
};

const domain = process.env.EXPO_PUBLIC_AUTH0_DOMAIN?.trim() ?? "";
const clientId = process.env.EXPO_PUBLIC_AUTH0_CLIENT_ID?.trim() ?? "";
const audience = process.env.EXPO_PUBLIC_AUTH0_AUDIENCE?.trim() ?? "";
const customScheme =
  process.env.EXPO_PUBLIC_AUTH0_CUSTOM_SCHEME?.trim() ?? "vocalink";

export function isAuth0Configured(): boolean {
  return domain.length > 0 && clientId.length > 0;
}

export function getAuth0Config(): Auth0Config {
  if (!domain || !clientId) {
    throw new Error(
      "Auth0 is not configured. Set EXPO_PUBLIC_AUTH0_DOMAIN and EXPO_PUBLIC_AUTH0_CLIENT_ID in your .env file.",
    );
  }

  return {
    domain,
    clientId,
    audience: audience || undefined,
    customScheme,
  };
}

export function getAuth0CallbackUrls(
  bundleId: string,
  androidPackage: string,
): string[] {
  if (!domain) return [];

  return [
    `${customScheme}://${domain}/ios/${bundleId}/callback`,
    `${customScheme}://${domain}/android/${androidPackage}/callback`,
  ];
}
