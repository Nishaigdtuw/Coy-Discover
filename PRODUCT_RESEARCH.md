# Coy product research

**Draft for personal validation before submission.** This document draws on Coy’s public materials. The assignment author’s authenticated observations still need to be added after phone OTP login, adding an informed and consenting adult contact, verifying email, exploring the invite link, and opening the extra-slots screen. The assignment calls for viewing that screen without buying.

## Public product evidence

Coy is a double-blind service for people who already know one another. People add a phone number, an email, or both. The recipient may receive an anonymous heads-up, and each person learns who the other is when their interest is mutual. Phone login and a verified email enable those matching routes. Coy describes using WhatsApp, SMS or email with notification limits and opt-out. [How Coy works](https://getcoy.com/blog/how-coy-works) · [Coy privacy policy](https://getcoy.com/privacy)

Coy describes three free slots and ways to acquire more by purchasing them or inviting friends. Its explainer says one additional slot is earned when three invitees join and add a crush. The proposal assumes the earn rule is server-controlled. Confirm the wording and the points at which invite credit appears in the app. [Coy product explainer](https://getcoy.com/blog/how-coy-works) · [Coy terms](https://getcoy.com/terms)

## Proposal 1 · Review before adding

**Problem and rationale.** A wrong digit, old email, or wrong contact can consume a limited slot and send a sensitive notification to the wrong person. Coy uses post-add restrictions to discourage enumeration, so an editing or undo feature after activation could weaken that control. A review step covers the earliest point at which a genuine mistake is still easy to fix. [Coy’s explanation of add restrictions](https://getcoy.com/blog/how-coy-works#why-adding-is-final)

**Journey.** After entering the contact, the user sees the private label and just enough of each normalized address to verify it. They can edit or confirm. Optionally keep an unsent draft for a short period on the same signed-in device, with explicit send required. On confirm, the server consumes the slot, applies existing rules, and activates matching and notification together. An ambiguous retry returns the same activation result.

**Privacy and abuse.** Preview runs entirely on the input and never checks who is registered, verified, opted out, or already interested. No drafts trigger notifications, increase counters tied to a recipient, or participate in matching. Once the server activates the add, the original rate limits and removal lock apply. The activation result must avoid delivery or account-existence signals. Put a short expiration on drafts and use device-local storage only if it meets Coy’s account and device privacy expectations.

**User and business value.** Users get a chance to correct the most consequential mistakes confidently. The service can reduce misdirected contact and support disputes over slots, at the cost of one more confirmation.

**Measure.** Compare submitted-to-activated conversion and corrections on the review screen. Track aggregate reports of wrong recipients and slot disputes. Use activation time and abandoned adds as guardrails. Keep contact fields and private labels out of analytics.

## Proposal 2 · Mutual next-step preferences

**Problem and rationale.** A match answers whether interest is mutual. Starting the conversation still requires one person to choose a channel and pace without knowing the other’s comfort level. An optional shared suggestion can make that first step easier.

**Journey.** Within a confirmed match, either person can select a small set of options such as chat in Coy, say hello over a channel already visible to the pair, or take some time. Both submit once per round. If their selected options overlap, the app shows the shared options. Normal chat remains available without using preferences. Keep the same neutral screen before a shared result and when there is no overlap.

**Privacy and abuse.** Unilateral submissions, choice counts, edit times and the reason for an absent result stay private. Commit one sealed submission per person per round. Require both people to opt in before starting a new round, and prohibit cycling options within a round. Blocking or unmatching invalidates pending submissions. Reveal only the agreed options and expire pending state. An overlap still reveals acceptance of the shared choices, so explain that before submission.

**User and business value.** Matched users get a low-pressure way to begin at a pace they both chose. Coy can support conversations that start with an agreed interaction.

**Measure.** Compare the fraction of matches with a first message and a two-way exchange within 48 hours. Track preference adoption, reports or blocks, and time to first message for those who skip the feature. Use aggregate events without storing choice payloads in analytics.

## Personal validation to add

| Flow                           | Observation to record after exploring                                     |
| ------------------------------ | ------------------------------------------------------------------------- |
| Phone OTP login                | Where the user first sees privacy and consent language                    |
| Add a consenting adult contact | What details are shown before and immediately after committing            |
| Email verification             | Where the verification status appears and what it changes                 |
| Invite link                    | Which screen describes earning a slot and how it words invite eligibility |
| Extra-slots screen             | How slot balance, packs, and payment entry points are presented           |

Update both proposals if the live flow already addresses their underlying problems. Remove or revise assumptions that conflict with your observations before submitting.
