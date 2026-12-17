import { Suspense } from "react";
import ExploreContent from "./ExploreContent";

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 text-zinc-500 dark:text-zinc-400">Loading explore…</div>}>
      <ExploreContent />
    </Suspense>
  );
}
