"use client";

import { Button, EmptyState } from "@/components/ui";
import { AlertTriangle } from "lucide-react";

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState icon={AlertTriangle} title="This page could not be loaded" action={<Button onClick={reset}>Try again</Button>}>
      The records may be temporarily unavailable. If this keeps happening, tell the system administrator.
    </EmptyState>
  );
}
