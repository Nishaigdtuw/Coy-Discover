"use client";

import { UserRound } from "lucide-react";
import { useState } from "react";
import type { Profile } from "@/lib/types";

export function ProfilePhoto({ profile }: { profile: Profile }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="profile-photo">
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
        // Portraits are small, pre-compressed WebP files.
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
