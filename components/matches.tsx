"use client";

import { MapPin } from "lucide-react";
import type { Match } from "@/lib/types";
import { ProfilePhoto } from "./profile-photo";
import { EmptyState, LoadError, Loading } from "./states";
import { useResource } from "./use-resource";

export function Matches() {
  const { resource, reload } = useResource<{ matches: Match[] }>("/matches");
  return (
    <main id="main-content" className="shell matches-layout" tabIndex={-1}>
      <h1>
        Matches<span>.</span>
      </h1>
      <p className="matches-intro">See who you’ve liked who liked you back.</p>
      {resource.status === "loading" && <Loading label="Loading matches" />}
      {resource.status === "error" && <LoadError onRetry={reload} />}
      {resource.status === "ready" &&
        (resource.value.matches.length ? (
          <ul className="matches-grid" aria-label="Mutual matches">
            {resource.value.matches.map(({ id, matchedAt, profile }) => (
              <li key={id} className="match-item">
                <ProfilePhoto profile={profile} />
                <div className="match-item-body">
                  <h2>
                    {profile.name}
                    <span>, {profile.age}</span>
                  </h2>
                  <p className="location">
                    <MapPin size={15} aria-hidden />
                    {profile.city}
                    {profile.college ? ` · ${profile.college}` : ""}
                  </p>
                  <time dateTime={matchedAt}>
                    Matched{" "}
                    {new Intl.DateTimeFormat("en-IN", {
                      dateStyle: "medium",
                    }).format(new Date(matchedAt))}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState matches />
        ))}
    </main>
  );
}
