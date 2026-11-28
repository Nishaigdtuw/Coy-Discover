import { CircleAlert, HeartHandshake, Sparkles } from "lucide-react";
import Link from "next/link";

export function Loading({ label }: { label: string }) {
  return (
    <div className="skeleton" role="status" aria-label={label}>
      <div />
      <span />
      <span />
    </div>
  );
}

export function LoadError({
  onRetry,
  focusRetry = false,
}: {
  onRetry: () => void;
  focusRetry?: boolean;
}) {
  return (
    <section className="state-panel" role="alert">
      <CircleAlert aria-hidden />
      <h2>Couldn’t load this page</h2>
      <p>Check your connection and try again.</p>
      <button
        className="button primary"
        onClick={onRetry}
        autoFocus={focusRetry}
      >
        Try again
      </button>
    </section>
  );
}

export function EmptyState({ matches = false }: { matches?: boolean }) {
  const Icon = matches ? HeartHandshake : Sparkles;
  return (
    <section className="state-panel">
      <Icon aria-hidden />
      <h2 tabIndex={-1} data-deck-focus>
        {matches ? "No mutual matches yet" : "You’re all caught up"}
      </h2>
      <p>
        {matches
          ? "When you and someone else like each other, they’ll appear here."
          : "You’ve seen every profile in this round."}
      </p>
      <Link
        className="button primary"
        href={matches ? "/discover" : "/discover/matches"}
      >
        {matches ? "Go to Discover" : "View Matches"}
      </Link>
    </section>
  );
}
