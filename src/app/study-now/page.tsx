import React, { Suspense } from "react";
import { StudyNowView } from "@/components/study/StudyNowView";

export default function StudyNowPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      }
    >
      <StudyNowView />
    </Suspense>
  );
}
