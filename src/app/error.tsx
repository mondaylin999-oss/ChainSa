"use client";

import { useEffect } from "react";
import { RecoveryFallback } from "./app-error-boundary";

export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <RecoveryFallback message={error.message} onReload={() => retry()} />;
}
