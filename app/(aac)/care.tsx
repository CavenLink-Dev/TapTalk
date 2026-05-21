import { Redirect } from "expo-router";

export default function PractitionerCareEntry() {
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
      hypothesisId: "H5",
      location: "app/(aac)/care.tsx:4",
      message: "Practitioner care tab redirect invoked",
      data: { target: "/(practitioner)/" },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
  return <Redirect href="/(practitioner)/" />;
}
