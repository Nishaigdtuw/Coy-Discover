import { z } from "zod";

export const swipeInput = z.strictObject({
  profileId: z.number().int().positive(),
  action: z.enum(["like", "pass"]),
});
