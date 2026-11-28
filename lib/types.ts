export interface Profile {
  id: number;
  name: string;
  age: number;
  photoUrl: string;
  bio: string;
  city: string;
  college: string | null;
  interests: string[];
}

export type SwipeAction = "like" | "pass";
export type SwipeResult =
  | { isMatch: false; createdMatch: false }
  | { isMatch: true; createdMatch: boolean; matchId: number };

export interface Match {
  id: number;
  matchedAt: string;
  profile: Profile;
}
