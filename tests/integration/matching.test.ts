import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "@/database/open";
import { recordSwipe } from "@/lib/server/matching";
import { getFeed, getMatches } from "@/lib/server/profiles";
import { swipeInput } from "@/lib/validation";

let directory: string;
let path: string;
let db: DatabaseSync;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "coy-test-"));
  path = join(directory, "test.sqlite");
  db = openDatabase(path);
});

afterEach(() => {
  db.close();
  rmSync(directory, { force: true, recursive: true });
});

describe("atomic swipe decisions", () => {
  it("creates one canonical match for mutual likes and returns it on retry", () => {
    const first = recordSwipe(db, 1, 2, "like");
    expect(first).toEqual({ isMatch: true, createdMatch: true, matchId: 1 });
    expect(recordSwipe(db, 1, 2, "like")).toEqual({
      ...first,
      createdMatch: false,
    });
    expect({
      ...db.prepare("SELECT user_one_id, user_two_id FROM matches").get(),
    }).toEqual({ user_one_id: 1, user_two_id: 2 });
    expect(db.prepare("SELECT id FROM matches").all()).toHaveLength(1);
    expect(
      db.prepare("SELECT id FROM swipes WHERE from_user_id = 1").all(),
    ).toHaveLength(1);
  });

  it.each([
    [3, "like"],
    [2, "pass"],
  ] as const)("leaves profile %i unmatched after %s", (id, action) => {
    expect(recordSwipe(db, 1, id, action)).toEqual({
      isMatch: false,
      createdMatch: false,
    });
    expect(recordSwipe(db, 1, id, action)).toEqual({
      isMatch: false,
      createdMatch: false,
    });
    expect(getMatches(db, 1)).toEqual([]);
  });

  it("rejects a conflicting decision, a self swipe, and a missing target", () => {
    recordSwipe(db, 1, 2, "pass");
    expect(() => recordSwipe(db, 1, 2, "like")).toThrow(/different swipe/);
    expect(() => recordSwipe(db, 1, 1, "like")).toThrow(/your own/);
    expect(() => recordSwipe(db, 1, 9999, "like")).toThrow(/not found/);
  });

  it("rejects invalid inputs and user ID injection", () => {
    for (const body of [
      { profileId: 2, action: "later" },
      { profileId: -2, action: "like" },
      { profileId: "2", action: "like" },
      { profileId: 1.6, action: "like" },
      { profileId: 2, action: "like", userId: 5 },
    ]) {
      expect(swipeInput.safeParse(body).success).toBe(false);
    }
  });

  it("enforces foreign keys, unique pairs and valid actions at the database layer", () => {
    expect(() =>
      db.exec(
        "INSERT INTO swipes (from_user_id,to_user_id,action) VALUES (1,9999,'like')",
      ),
    ).toThrow();
    expect(() =>
      db.exec(
        "INSERT INTO swipes (from_user_id,to_user_id,action) VALUES (1,1,'pass')",
      ),
    ).toThrow();
    expect(() =>
      db.exec(
        "INSERT INTO swipes (from_user_id,to_user_id,action) VALUES (1,2,'skip')",
      ),
    ).toThrow();
    expect(() =>
      db.exec("INSERT INTO matches (user_one_id,user_two_id) VALUES (2,1)"),
    ).toThrow();
    recordSwipe(db, 1, 2, "like");
    expect(() =>
      db.exec("INSERT INTO matches (user_one_id,user_two_id) VALUES (1,2)"),
    ).toThrow();
    expect(() =>
      db.exec(
        "INSERT INTO swipes (from_user_id,to_user_id,action) VALUES (1,2,'like')",
      ),
    ).toThrow();
  });

  it("rolls back the swipe if saving the match fails", () => {
    db.exec(
      "CREATE TRIGGER fail_match BEFORE INSERT ON matches BEGIN SELECT RAISE(ABORT, 'test failure'); END",
    );
    expect(() => recordSwipe(db, 1, 2, "like")).toThrow(/test failure/);
    expect(getFeed(db, 1)[0].id).toBe(2);
    expect(getMatches(db, 1)).toEqual([]);
  });
});

describe("public reads", () => {
  it("only returns public fields and orders independent of incoming likes", () => {
    const before = getFeed(db, 1);
    expect(before.map(({ id }) => id)).toEqual(
      Array.from({ length: 30 }, (_, i) => i + 2),
    );
    expect(Object.keys(before[0])).toEqual([
      "id",
      "name",
      "age",
      "photoUrl",
      "bio",
      "city",
      "college",
      "interests",
    ]);
    db.exec("DELETE FROM swipes WHERE to_user_id = 1");
    expect(getFeed(db, 1)).toEqual(before);
  });

  it("removes likes and passes and returns an empty feed after exhaustion", () => {
    recordSwipe(db, 1, 2, "like");
    recordSwipe(db, 1, 3, "pass");
    expect(getFeed(db, 1)[0].id).toBe(4);
    for (const { id } of getFeed(db, 1)) recordSwipe(db, 1, id, "pass");
    expect(getFeed(db, 1)).toEqual([]);
  });

  it("returns only genuine mutual pairs belonging to the current user", () => {
    recordSwipe(db, 1, 2, "like");
    db.exec("INSERT INTO matches (user_one_id,user_two_id) VALUES (1,5)");
    recordSwipe(db, 3, 4, "like");
    recordSwipe(db, 4, 3, "like");
    expect(getMatches(db, 1).map(({ profile }) => profile.id)).toEqual([2]);
    expect(getMatches(db, 2).map(({ profile }) => profile.id)).toEqual([1]);
  });

  it("preserves confirmed swipes and matches across connections", () => {
    recordSwipe(db, 1, 2, "like");
    recordSwipe(db, 1, 3, "pass");
    db.close();
    db = openDatabase(path);
    expect(getFeed(db, 1)[0].id).toBe(4);
    expect(getMatches(db, 1)[0].profile.id).toBe(2);
  });
});
