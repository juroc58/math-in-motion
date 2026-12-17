import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDeck, DECK_SLUGS } from "@/lib/decks";
import SwipeDeck from "@/components/SwipeDeck";

export const generateStaticParams = () => {
  return DECK_SLUGS.map((slug) => ({ slug }));
};

async function DeckContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const deck = getDeck(slug);

  if (!deck) {
    notFound();
  }

  return <SwipeDeck slug={deck.slug} deck={deck} />;
}

export default function DeckPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-[100dvh]" />}>
      <DeckContent params={params} />
    </Suspense>
  );
}
