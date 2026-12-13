import { Suspense, type ReactNode } from "react";
import { ConsoleShell } from "@/components/console/shell";

/**
 * Every page here depends on the signed-in user (token in localStorage), so there is no
 * meaningful static shell to validate for instant navigation.
 */
export const instant = false;

/** The route group is the shell; every page inside is a client page that reads the signed-in user. */
export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <ConsoleShell>{children}</ConsoleShell>
    </Suspense>
  );
}
