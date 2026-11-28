import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { join } from "node:path";
import { openDatabase } from "../../database/open";

test.beforeEach(() => {
  const db = openDatabase(process.env.COY_E2E_DB!);
  try {
    db.exec(
      "BEGIN IMMEDIATE; DELETE FROM matches; DELETE FROM swipes WHERE from_user_id = 1; COMMIT;",
    );
  } finally {
    db.close();
  }
});

const card = (page: Page) => page.getByRole("article");
const screenshotDir = process.env.COY_SCREENSHOT_DIR;

test("blank Home, full profile, and empty Matches navigation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toBeEmpty();
  await page.getByRole("link", { name: "Discover", exact: true }).click();
  await expect(card(page)).toContainText("Mira Rao, 24");
  await expect(card(page)).toContainText("Bengaluru");
  await expect(
    card(page).getByRole("list", { name: "Interests" }),
  ).toContainText("Pottery");
  await expect(card(page).getByRole("img")).toBeVisible();
  if (screenshotDir)
    await page.screenshot({
      path: join(screenshotDir, "discover-desktop.png"),
      animations: "disabled",
      fullPage: true,
    });
  await page.getByRole("link", { name: "Matches", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No mutual matches yet" }),
  ).toBeVisible();
});

test("confirms a mutual match, opens Matches, and persists after refresh", async ({
  page,
}) => {
  await page.goto("/discover");
  await expect(card(page)).toContainText("Mira Rao");
  await page.getByRole("button", { name: "Like", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "It’s a match!" }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Keep browsing" }),
  ).toBeFocused();
  if (screenshotDir)
    await page.screenshot({
      path: join(screenshotDir, "mutual-match.png"),
      animations: "disabled",
    });
  await dialog.getByRole("link", { name: /view matches/i }).click();
  await expect(
    page.getByRole("list", { name: "Mutual matches" }),
  ).toContainText("Mira Rao, 24");
  await page.reload();
  await expect(page.locator("time")).toHaveAttribute("datetime", /T.*Z/);
  await page.getByRole("link", { name: "Discover", exact: true }).click();
  await expect(card(page)).toContainText("Arjun Mehta");
  await page.getByRole("button", { name: "Pass", exact: true }).click();
  await expect(card(page)).toContainText("Leena Das");
  await page.reload();
  await expect(card(page)).toContainText("Leena Das");
});

test("recovers the same genuine match after the server commits but the response is lost", async ({
  page,
}) => {
  await page.route(
    "**/swipe",
    async (route) => {
      expect((await route.fetch()).ok()).toBe(true);
      await route.abort("failed");
    },
    { times: 1 },
  );
  await page.goto("/discover");
  await expect(card(page)).toContainText("Mira Rao");
  await page.getByRole("button", { name: "Like", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: /confirm your swipe/ }),
  ).toBeVisible();
  await expect(card(page)).toContainText("Mira Rao");
  await expect(
    page.getByRole("button", { name: "Pass", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Retry like" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card(page)).toContainText("Arjun Mehta");
  await expect(card(page).getByRole("heading")).toBeFocused();
});

test("arrow keys and pointer drags distinguish pass and like", async ({
  page,
}) => {
  await page.goto("/discover");
  await expect(card(page)).toContainText("Mira Rao");
  await page.getByRole("group", { name: "Swipe deck" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(card(page)).toContainText("Arjun Mehta");
  const box = (await card(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 106);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 140, box.y + 106, {
    steps: 12,
  });
  await page.mouse.up();
  await expect(card(page)).toContainText("Leena Das");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("rapid actions produce one submission and the empty deck never recycles profiles", async ({
  page,
  request,
}) => {
  const initial = (await (await request.get("/feed")).json()).profiles as {
    id: number;
  }[];
  for (const { id } of initial.slice(0, -1)) {
    expect(
      (
        await request.post("/swipe", {
          data: { profileId: id, action: "pass" },
        })
      ).ok(),
    ).toBe(true);
  }
  let posts = 0;
  await page.route("**/swipe", async (route) => {
    posts++;
    await route.continue();
  });
  await page.goto("/discover");
  await expect(card(page)).toContainText("Yash Malhotra");
  await page
    .getByRole("button", { name: "Pass", exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
      button.click();
    });
  await expect(
    page.getByRole("heading", { name: "No more profiles for now" }),
  ).toBeVisible();
  expect(posts).toBe(1);
  await page.reload();
  await expect(page.getByRole("link", { name: /view matches/i })).toBeVisible();
});

test("loading, feed failures, and image failures recover", async ({ page }) => {
  let finishFeed!: () => void;
  const waiting = new Promise<void>((resolve) => {
    finishFeed = resolve;
  });
  let allowFeed = false;
  await page.route("**/feed", async (route) => {
    if (allowFeed) return route.continue();
    await waiting;
    await route.abort();
  });
  await page.route("**/profiles/2.webp", (route) => route.abort());
  await page.goto("/discover", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("status", { name: "Loading profiles" }),
  ).toBeVisible();
  finishFeed();
  await expect(
    page.getByRole("alert").filter({ hasText: /load this page/ }),
  ).toBeVisible();
  allowFeed = true;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("img", { name: "Portrait unavailable for Mira Rao" }),
  ).toBeVisible();
});

test("API keeps unilateral likes private and handles concurrent, invalid, and conflicting writes", async ({
  request,
}) => {
  const feed = await request.get("/feed");
  expect(feed.headers()["cache-control"]).toMatch(/no-store/);
  const { profiles } = await feed.json();
  expect(profiles).toHaveLength(30);
  expect(Object.keys(profiles[0]).sort()).toEqual([
    "age",
    "bio",
    "city",
    "college",
    "id",
    "interests",
    "name",
    "photoUrl",
  ]);
  expect(await (await request.get("/matches")).json()).toEqual({ matches: [] });
  expect(
    (
      await request.post("/swipe", { data: { profileId: 1, action: "like" } })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/swipe", { data: { profileId: 2, action: "skip" } })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/swipe", {
        data: { profileId: 2, action: "like", userId: 3 },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/swipe", { data: { profileId: 999, action: "like" } })
    ).status(),
  ).toBe(404);
  expect(
    (
      await request.post("/swipe", {
        data: "{",
        headers: { "Content-Type": "application/json" },
      })
    ).status(),
  ).toBe(400);
  expect((await request.post("/swipe", { data: "text" })).status()).toBe(415);
  const oversized = await request.post("/swipe", {
    data: JSON.stringify({ profileId: 2, action: "like" }) + " ".repeat(1024),
    headers: { "Content-Type": "application/json" },
  });
  expect(oversized.status()).toBe(413);
  expect(await (await request.get("/matches")).json()).toEqual({ matches: [] });
  const responses = await Promise.all(
    Array.from({ length: 8 }, () =>
      request.post("/swipe", { data: { profileId: 2, action: "like" } }),
    ),
  );
  const results = await Promise.all(
    responses.map((response) => response.json()),
  );
  expect(results.filter((result) => result.createdMatch)).toHaveLength(1);
  expect(
    results.every(
      (result) => result.isMatch && result.matchId === results[0].matchId,
    ),
  ).toBe(true);
  expect(
    (
      await request.post("/swipe", { data: { profileId: 2, action: "pass" } })
    ).status(),
  ).toBe(409);
  expect((await (await request.get("/matches")).json()).matches).toHaveLength(
    1,
  );
});

for (const width of [320, 375, 390, 768, 1024, 1440]) {
  test(`profile and controls fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/discover");
    await expect(card(page)).toContainText("Mira Rao");
    await expect(
      page.getByRole("button", { name: "Like", exact: true }),
    ).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

test("touch drag on a mobile browser and reduced motion", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  try {
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:3188/discover");
    await expect(card(page)).toContainText("Mira Rao");
    if (screenshotDir)
      await page.screenshot({
        path: join(screenshotDir, "discover-mobile.png"),
        animations: "disabled",
        fullPage: true,
      });
    const cdp = await context.newCDPSession(page);
    const box = (await card(page).boundingBox())!;
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + 95);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let distance = 12; distance <= 132; distance += 12) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + distance, y }],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(page.getByRole("dialog")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("ignores arrow keys in navigation and accepts them inside the deck", async ({
  page,
  request,
}) => {
  await page.goto("/discover");
  await expect(card(page)).toContainText("Mira Rao");
  await page.getByRole("link", { name: "Home", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("link", { name: "Home", exact: true }),
  ).toBeFocused();
  expect((await (await request.get("/feed")).json()).profiles[0].id).toBe(2);
  await page.getByRole("group", { name: "Swipe deck" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(
    card(page).getByRole("heading", { name: "Arjun Mehta, 27" }),
  ).toBeFocused();
});

test("checks the server before showing a card already swiped elsewhere", async ({
  page,
  request,
}) => {
  await page.goto("/discover");
  await expect(card(page)).toContainText("Mira Rao");
  expect(
    (
      await request.post("/swipe", { data: { profileId: 3, action: "pass" } })
    ).ok(),
  ).toBe(true);
  const firstCard = page.locator(".profile-card").first();
  await firstCard.evaluate(() => {
    const deck = document.querySelector(".deck")!;
    const names: string[] = [];
    Reflect.set(window, "observedCardNames", names);
    new MutationObserver(() => {
      const name = deck.querySelector("article h2")?.textContent;
      if (name) names.push(name);
    }).observe(deck, { childList: true, subtree: true });
  });
  await page.getByRole("button", { name: "Pass", exact: true }).click();
  await expect(card(page)).toContainText("Leena Das");
  expect(
    await page.evaluate(() => Reflect.get(window, "observedCardNames")),
  ).not.toContain("Arjun Mehta, 27");
});

test("preserves the first decision when a stale client submits the opposite action", async ({
  page,
  request,
}) => {
  await page.goto("/discover");
  await expect(card(page)).toContainText("Mira Rao");
  expect(
    (
      await request.post("/swipe", { data: { profileId: 2, action: "pass" } })
    ).ok(),
  ).toBe(true);
  await page.getByRole("button", { name: "Like", exact: true }).click();
  const refresh = page.getByRole("button", { name: "Refresh profiles" });
  await expect(refresh).toBeFocused();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await refresh.click();
  await expect(
    card(page).getByRole("heading", { name: "Arjun Mehta, 27" }),
  ).toBeFocused();
  expect(await (await request.get("/matches")).json()).toEqual({ matches: [] });
});

test("malformed swipe confirmations keep the card and never celebrate", async ({
  page,
}) => {
  await page.route(
    "**/swipe",
    (route) =>
      route.fulfill({ json: { isMatch: "false", createdMatch: true } }),
    { times: 1 },
  );
  await page.goto("/discover");
  await expect(card(page)).toContainText("Mira Rao");
  await page.getByRole("button", { name: "Like", exact: true }).click();
  await expect(page.getByRole("button", { name: "Retry like" })).toBeFocused();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(card(page)).toContainText("Mira Rao");
  await page.getByRole("button", { name: "Retry like" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a feed request that stalls becomes retryable", async ({ page }) => {
  let resume: () => void = () => {};
  let allowFeed = false;
  const waiting = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.clock.install();
  await page.route("**/feed", async (route) => {
    if (allowFeed) return route.continue();
    await waiting;
    await route.abort();
  });
  try {
    const requested = page.waitForRequest(
      (request) => new URL(request.url()).pathname === "/feed",
    );
    await page.goto("/discover", { waitUntil: "domcontentloaded" });
    await requested;
    await page.clock.fastForward(8100);
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    allowFeed = true;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(card(page)).toContainText("Mira Rao");
  } finally {
    resume();
  }
});

test("cancelled touch and vertical scroll leave the card untouched on a short phone", async ({
  browser,
  baseURL,
  request,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 320, height: 568 },
    reducedMotion: "reduce",
  });
  try {
    const page = await context.newPage();
    await page.goto(baseURL + "/discover");
    await expect(card(page)).toContainText("Mira Rao");
    await expect(
      page.getByRole("button", { name: "Pass", exact: true }),
    ).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 320, height: 448 });
    const cdp = await context.newCDPSession(page);
    const box = (await card(page).boundingBox())!;
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + 150);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let distance = 12; distance <= 108; distance += 12) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + distance, y }],
      });
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    await expect(card(page)).toContainText("Mira Rao");
    await expect(
      page.getByRole("button", { name: "Like", exact: true }),
    ).toBeEnabled();

    await expect
      .poll(async () => (await card(page).boundingBox())?.x)
      .toBeCloseTo(box.x, 0);
    const metrics = await page.evaluate(() => ({
      viewport: window.innerHeight,
      document: document.documentElement.scrollHeight,
      touchAction: getComputedStyle(document.querySelector("article")!)
        .touchAction,
    }));
    expect(metrics.document).toBeGreaterThan(metrics.viewport);
    expect(metrics.touchAction).toContain("pan-y");
    expect(metrics.touchAction).toContain("pinch-zoom");
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let distance = 18; distance <= 144; distance += 18) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y: y - distance }],
      });
      // Pace the synthetic touch so Chromium can process native scroll frames.
      await new Promise((resolve) => setTimeout(resolve, 24));
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
    expect((await (await request.get("/feed")).json()).profiles[0].id).toBe(2);
    await page.getByRole("button", { name: "Pass", exact: true }).click();
    await expect(card(page)).toContainText("Arjun Mehta");
  } finally {
    await context.close();
  }
});

test("automated accessibility checks across Home, Discover, dialog, and Matches", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  async function check() {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      results.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map(({ target }) => target),
      })),
    ).toEqual([]);
  }

  await page.goto("/");
  await check();
  await page.getByRole("link", { name: "Discover", exact: true }).click();
  await expect(card(page)).toContainText("Mira Rao");
  await check();
  await page.getByRole("button", { name: "Like", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await check();
  await dialog.getByRole("link", { name: /view matches/i }).click();
  await expect(
    page.getByRole("list", { name: "Mutual matches" }),
  ).toBeVisible();
  await check();
});

test("malformed Discover and Matches responses show recoverable errors", async ({
  page,
}) => {
  for (const [url, endpoint, ready] of [
    ["/discover", "/feed", "Mira Rao"],
    ["/discover/matches", "/matches", "No mutual matches yet"],
  ]) {
    let malformed = true;
    await page.route(
      (url) => url.pathname === endpoint,
      (route) => (malformed ? route.fulfill({ json: {} }) : route.continue()),
    );
    await page.goto(url);
    const retry = page.getByRole("button", { name: "Try again" });
    await expect(retry).toBeVisible();
    malformed = false;
    await retry.click();
    await expect(
      page.getByRole("heading", { name: new RegExp(ready) }),
    ).toBeVisible();
  }
});

test("leaving during a card exit keeps the confirmed swipe", async ({
  page,
}) => {
  await page.goto("/discover");
  await expect(card(page)).toContainText("Mira Rao");
  await page.getByRole("button", { name: "Pass", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Passed" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page.getByRole("main")).toBeEmpty();
  await page.getByRole("link", { name: "Discover", exact: true }).click();
  await expect(card(page)).toContainText("Arjun Mehta");
});
