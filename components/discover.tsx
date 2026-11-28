"use client";

import { CircleAlert, Heart, LockKeyhole, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Profile, SwipeAction, SwipeResult } from "@/lib/types";
import { MatchDialog } from "./match-dialog";
import { ProfileCard } from "./profile-card";
import { EmptyState, LoadError, Loading } from "./states";
import { useResource } from "./use-resource";

type SwipeState =
  | { phase: "idle" }
  | { phase: "saving" | "retry"; action: SwipeAction }
  | { phase: "conflict" }
  | { phase: "exiting"; action: SwipeAction; match: boolean }
  | { phase: "matched" };

export function Discover() {
  const { resource, reload } = useResource<{ profiles: Profile[] }>("/feed");
  const [restoreFocus, setRestoreFocus] = useState(false);

  function refreshAfterSwipe() {
    setRestoreFocus(true);
    reload();
  }

  return (
    <main id="main-content" className="shell discover-layout" tabIndex={-1}>
      <section className="discover-intro" aria-labelledby="discover-title">
        <h1 id="discover-title">
          Discover<span>.</span>
        </h1>
        <p>Meet someone new, one profile at a time.</p>
        <aside className="privacy-note">
          <LockKeyhole size={18} aria-hidden />
          <p>Likes stay private until you both like each other.</p>
        </aside>
      </section>
      <section className="deck" aria-label="Discover profiles">
        {resource.status === "loading" && <Loading label="Loading profiles" />}
        {resource.status === "error" && (
          <LoadError onRetry={reload} focusRetry={restoreFocus} />
        )}
        {resource.status === "ready" && (
          <SwipeDeck
            profile={resource.value.profiles[0]}
            refresh={refreshAfterSwipe}
            restoreFocus={restoreFocus}
          />
        )}
      </section>
    </main>
  );
}

function SwipeDeck({
  profile,
  refresh,
  restoreFocus,
}: {
  profile: Profile | undefined;
  refresh: () => void;
  restoreFocus: boolean;
}) {
  const [state, setState] = useState<SwipeState>({ phase: "idle" });
  const request = useRef<AbortController | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const busy = state.phase !== "idle";

  useEffect(
    () => () => {
      const controller = request.current;
      request.current = null;
      controller?.abort();
    },
    [],
  );
  useEffect(() => {
    if (restoreFocus)
      container.current
        ?.querySelector<HTMLElement>("[data-deck-focus]")
        ?.focus({ preventScroll: true });
  }, [restoreFocus]);

  async function submit(action: SwipeAction) {
    if (
      !profile ||
      request.current ||
      (state.phase !== "idle" &&
        (state.phase !== "retry" || state.action !== action))
    )
      return;
    const controller = new AbortController();
    request.current = controller;
    setState({ phase: "saving", action });
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch("/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: profile.id, action }),
        signal: controller.signal,
      });
      if (response.status === 409 || response.status === 404) {
        setState({ phase: "conflict" });
        return;
      }
      if (!response.ok) throw new Error("Swipe failed");
      const result: Partial<SwipeResult> | null = await response.json();
      const isConfirmedMatch =
        action === "like" &&
        result?.isMatch === true &&
        typeof result.createdMatch === "boolean" &&
        typeof result.matchId === "number" &&
        Number.isSafeInteger(result.matchId) &&
        result.matchId > 0;
      if (
        !isConfirmedMatch &&
        !(result?.isMatch === false && result.createdMatch === false)
      ) {
        throw new Error("Invalid swipe confirmation");
      }
      setState({ phase: "exiting", action, match: isConfirmedMatch });
    } catch {
      if (request.current === controller) {
        request.current = null;
        setState({ phase: "retry", action });
      }
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      busy ||
      !profile ||
      event.defaultPrevented ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      void submit(event.key === "ArrowRight" ? "like" : "pass");
    }
  }

  function finishExit() {
    if (state.phase !== "exiting") return;
    if (state.match) setState({ phase: "matched" });
    else refresh();
  }

  return (
    <div
      ref={container}
      tabIndex={profile ? 0 : undefined}
      role={profile ? "group" : undefined}
      aria-label={profile ? "Swipe deck" : undefined}
      aria-keyshortcuts={profile ? "ArrowLeft ArrowRight" : undefined}
      onKeyDown={onKeyDown}
    >
      <div
        className={profile ? "card-stage" : undefined}
        aria-busy={state.phase === "saving"}
      >
        <AnimatePresence
          custom={state.phase === "exiting" ? state.action : "pass"}
          onExitComplete={finishExit}
          mode="wait"
        >
          {profile &&
            state.phase !== "exiting" &&
            state.phase !== "matched" && (
              <motion.div
                key={profile.id}
                initial={reduced ? false : { opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: reduced ? 0 : 0.2 }}
                variants={{
                  exit: (action: SwipeAction) => ({
                    opacity: 0,
                    x: reduced ? 0 : action === "like" ? 160 : -160,
                    rotate: reduced ? 0 : action === "like" ? 10 : -10,
                  }),
                }}
                exit="exit"
              >
                <ProfileCard
                  profile={profile}
                  disabled={busy}
                  onSwipe={submit}
                />
              </motion.div>
            )}
        </AnimatePresence>
        {!profile && <EmptyState />}
      </div>
      {profile && state.phase !== "matched" && (
        <>
          <div className="controls">
            <button
              className="swipe-button pass"
              disabled={busy}
              onClick={() => void submit("pass")}
            >
              <X size={23} aria-hidden /> Pass
            </button>
            <button
              className="swipe-button like"
              disabled={busy}
              onClick={() => void submit("like")}
            >
              <Heart size={21} aria-hidden /> Like
            </button>
          </div>
          <div className="gesture-hint" role="status">
            {state.phase === "saving" ? (
              "Saving your choice…"
            ) : state.phase === "exiting" ? (
              state.action === "like" ? (
                "Liked"
              ) : (
                "Passed"
              )
            ) : (
              <>
                <span className="keyboard-hint">
                  <kbd>←</kbd> <kbd>→</kbd> Use arrow keys in the deck or drag
                </span>
                <span className="touch-hint">
                  Swipe left to pass or right to like
                </span>
              </>
            )}
          </div>
        </>
      )}
      {state.phase === "retry" && (
        <div className="swipe-error" role="alert">
          <CircleAlert size={18} aria-hidden />
          <p>We couldn’t confirm your swipe.</p>
          <button
            className="button secondary"
            autoFocus
            onClick={() => void submit(state.action)}
          >
            Retry {state.action}
          </button>
        </div>
      )}
      {state.phase === "conflict" && (
        <div className="swipe-error" role="alert">
          <CircleAlert size={18} aria-hidden />
          <p>This profile was already updated.</p>
          <button className="button secondary" autoFocus onClick={refresh}>
            Refresh profiles
          </button>
        </div>
      )}
      {state.phase === "matched" && profile && (
        <MatchDialog profile={profile} onClose={refresh} />
      )}
    </div>
  );
}
