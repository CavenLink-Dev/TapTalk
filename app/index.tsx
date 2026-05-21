/**
 * TapTalk — Root Index
 *
 * Reads the resolved role from the store and redirects to the
 * correct app surface. If no session, sends to auth.
 */

import { Redirect } from "expo-router";
import { useAppStore, roleToSurface } from "@/store/appStore";

export default function RootIndex() {
  const session = useAppStore((s) => s.session);
  const role = useAppStore((s) => s.role);
  const surface = roleToSurface(role);

  if (!session) return <Redirect href="/(auth)/welcome" />;

  // #region agent log
  fetch("http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "aafa42",
    },
    body: JSON.stringify({
      sessionId: "aafa42",
      runId: "merge-audit-1",
      hypothesisId: "H1",
      location: "app/index.tsx:17",
      message: "RootIndex role/surface evaluation",
      data: { role, surface, hasSession: !!session },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  switch (surface) {
    case "worker":
      return <Redirect href="/(worker)/" />;
    case "business":
      return <Redirect href="/(business)/" />;
    case "aac":
    default:
      return <Redirect href="/(aac)/" />;
  }
}
