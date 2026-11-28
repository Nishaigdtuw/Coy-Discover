"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Profile } from "@/lib/types";
import { ProfilePhoto } from "./profile-photo";

export function MatchDialog({
  profile,
  onClose,
}: {
  profile: Profile;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      continueButton.current?.focus();
    }
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="match-dialog"
      aria-labelledby="match-heading"
      aria-describedby="match-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button
        aria-label="Close match"
        className="close-dialog"
        onClick={onClose}
      >
        <X size={21} aria-hidden />
      </button>
      <div className="match-photo">
        <ProfilePhoto profile={profile} />
      </div>
      <h2 id="match-heading">It’s a match!</h2>
      <p id="match-description">You and {profile.name} liked each other.</p>
      <div className="dialog-actions">
        <button
          className="button primary"
          ref={continueButton}
          onClick={onClose}
        >
          Keep browsing
        </button>
        <Link className="button secondary" href="/discover/matches">
          View matches
        </Link>
      </div>
    </dialog>
  );
}
