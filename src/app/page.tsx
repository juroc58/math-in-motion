import { redirect } from "next/navigation";
import { STARTER_DECK_SLUG } from "@/lib/decks";

export default function Home() {
  // Zero friction: landing on / immediately opens the starter deck.
  redirect(`/deck/${STARTER_DECK_SLUG}`);
}
