/**
 * TapTalk — Root Index
 *
 * Reads the resolved role from the store and redirects to the
 * correct app surface. If no session, sends to auth.
 */

import { roleToSurface, useAppStore } from "@/store/appStore";
import { Redirect } from "expo-router";

export default function RootIndex() {
  const session = useAppStore((s) => s.session);
  const isDemo = useAppStore((s) => s.isDemo);
  const role = useAppStore((s) => s.role);
  const surface = roleToSurface(role);

  if (!session && !isDemo) return <Redirect href="/(auth)/welcome" />;

  switch (surface) {
    case "worker":
      return <Redirect href="/(worker)/" />;
    case "business":
      return <Redirect href="/(business)/" />;
    case "practitioner":
      return <Redirect href="/(practitioner)/" />;
    case "aac":
    default:
      return <Redirect href="/(aac)/" />;
  }
}
