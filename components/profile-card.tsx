"use client";

import { MapPin } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { Profile, SwipeAction } from "@/lib/types";
import { ProfilePhoto } from "./profile-photo";

export function ProfileCard({
  profile,
  disabled,
  onSwipe,
}: {
  profile: Profile;
  disabled: boolean;
  onSwipe: (action: SwipeAction) => void;
}) {
  const x = useMotionValue(0);
  const reduced = useReducedMotion();
  const rotate = useTransform(x, [-180, 180], reduced ? [0, 0] : [-11, 11]);
  const like = useTransform(x, [12, 100], [0, 1]);
  const pass = useTransform(x, [-100, -12], [1, 0]);

  return (
    <motion.article
      aria-label={`Profile of ${profile.name}`}
      className="profile-card"
      style={{ x, rotate }}
      drag={disabled ? false : "x"}
      dragMomentum={false}
      onDragEnd={(event, info) => {
        const horizontal = Math.abs(info.offset.x);
        if (
          event.type === "pointerup" &&
          horizontal > Math.abs(info.offset.y) &&
          (horizontal >= 90 ||
            (horizontal >= 40 && Math.abs(info.velocity.x) >= 750))
        ) {
          onSwipe(info.offset.x > 0 ? "like" : "pass");
        }
        if (reduced) x.set(0);
        else
          void animate(x, 0, { type: "spring", stiffness: 350, damping: 29 });
      }}
    >
      <div className="portrait-wrap">
        <ProfilePhoto profile={profile} />
        <div className="portrait-shade" />
        <div className="profile-heading">
          <h2 data-deck-focus tabIndex={-1}>
            {profile.name}
            <span>, {profile.age}</span>
          </h2>
          <div className="location">
            <MapPin size={16} aria-hidden />
            {profile.city}
            {profile.college ? ` · ${profile.college}` : ""}
          </div>
        </div>
        <motion.span
          aria-hidden
          className="stamp stamp-like"
          style={{ opacity: like }}
        >
          LIKE
        </motion.span>
        <motion.span
          aria-hidden
          className="stamp stamp-pass"
          style={{ opacity: pass }}
        >
          PASS
        </motion.span>
      </div>
      <div className="profile-copy">
        <p>{profile.bio}</p>
        <ul aria-label="Interests" className="interests">
          {profile.interests.map((interest) => (
            <li key={interest}>{interest}</li>
          ))}
        </ul>
      </div>
    </motion.article>
  );
}
