"use client";

interface ManimMediaProps {
  /** URL path relative to public/, e.g. "/media/wave-propagation.mp4". */
  mediaUrl: string;
  /** "video" or "image". Defaults to "video". */
  mediaType?: "video" | "image";
  /** Alt text for accessibility. */
  mediaAlt?: string;
}

export default function ManimMedia({
  mediaUrl,
  mediaType = "video",
  mediaAlt,
}: ManimMediaProps) {
  const isVideo = mediaType === "video";

  return (
    <div className="mt-4 flex flex-col items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30 overflow-hidden">
      {isVideo ? (
        <video
          src={mediaUrl}
          autoPlay
          loop
          muted
          playsInline
          className="w-full max-w-[640px] h-auto block"
          aria-label={mediaAlt || "Manim animation"}
        />
      ) : (
        <img
          src={mediaUrl}
          alt={mediaAlt || "Manim illustration"}
          className="w-full max-w-[640px] h-auto block"
        />
      )}
      {mediaAlt && (
        <p className="text-[0.75rem] text-zinc-500 dark:text-zinc-400 text-center px-2">
          {mediaAlt}
        </p>
      )}
    </div>
  );
}
