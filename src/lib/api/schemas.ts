/** Request bodies for the API routes — build spec §6.
 *  Every route validates with one of these before touching the database. */

import { z } from "zod";
import { REACTIONS } from "@/lib/livekit/messages";

export const displayName = z
  .string()
  .trim()
  .min(1, "Add your name so people know who's hosting.")
  .max(20);

export const roomCode = z
  .string()
  .transform((value) => value.replace(/\D/g, ""))
  .pipe(z.string().length(6));

export const createRoomBody = z.object({
  name: z.string().trim().min(1).max(40),
  type: z.literal("private"),
  displayName,
});

export const joinRoomBody = z.object({ displayName });

export const startRoomBody = z.object({
  movieTitle: z.string().trim().min(1).max(200),
  durationSec: z.number().positive(),
  sizeBytes: z.number().positive(),
  quality: z.enum(["data_saver", "standard", "hd"]),
});

export const controlBody = z
  .object({
    action: z.enum(["play", "pause", "seek"]),
    positionSec: z.number().min(0).optional(),
  })
  .refine(
    (value) => value.action !== "seek" || value.positionSec !== undefined,
    { message: "seek needs a position", path: ["positionSec"] },
  );

export const messageBody = z.discriminatedUnion("type", [
  z.object({ type: z.literal("chat"), body: z.string().trim().min(1).max(300) }),
  z.object({ type: z.literal("reaction"), body: z.enum(REACTIONS) }),
]);

export const permissionsBody = z.object({
  controlMode: z.enum(["everyone", "host_only", "selected"]),
  selected: z.array(z.uuid()).optional(),
});

export const participantPatchBody = z
  .object({ muted: z.boolean().optional(), canControl: z.boolean().optional() })
  .refine((value) => value.muted !== undefined || value.canControl !== undefined, {
    message: "nothing to change",
  });

export const lockBody = z.object({ locked: z.boolean() });

export const reportBody = z.object({
  reportedId: z.uuid(),
  reason: z.enum(["spam", "harassment", "inappropriate", "other"]),
  details: z.string().trim().max(500).optional(),
});

/** Rate limits, per person — build spec §12. */
export const RATE_LIMITS = {
  createRoom: { per: "hour", max: 5 },
  join: { per: "minute", max: 20 },
  chat: { per: "second", max: 1 },
  control: { per: "second", max: 4 },
  codeLookup: { per: "minute", max: 10 },
} as const;
