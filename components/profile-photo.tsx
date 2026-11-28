"use client";

import { UserRound } from "lucide-react";
import { useState } from "react";
import type { Profile } from "@/lib/types";

export function ProfilePhoto({
  profile,
  className,
}: {
  profile: Profile;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`profile-photo ${className ?? ""}`}>
      {failed ? (
        <span
          className="photo-fallback"
          role="img"
          aria-label={`Portrait unavailable for ${profile.name}`}
        >
          <UserRound aria-hidden />
          <span>
            {profile.name
              .split(" ")
              .map((word) => word[0])
              .join("")}
          </span>
        </span>
      ) : (
        // Local, pre-compressed WebP portraits are already served at their native size.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={profile.photoUrl}
          alt={`Portrait of ${profile.name}`}
          draggable={false}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
