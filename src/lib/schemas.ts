import { z } from "zod"
import { isIsoDate } from "./time"

// Shared zod pieces for server action inputs.

export const id = z.uuid({ message: "Invalid id." })
/** A full ordering: every id once, first to last. */
export const orderedIds = z
  .array(id)
  .min(1)
  .max(500)
  .refine((ids) => new Set(ids).size === ids.length, { message: "Each item can appear only once." })
export const optionalId = z.uuid().nullable().optional().transform((v) => v ?? null)
export const isoDate = z.string().refine(isIsoDate, { message: "Invalid date." })
export const optionalDate = isoDate.nullable().optional().transform((v) => v ?? null)
export const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { message: "Use HH:MM time." })
export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, { message: "Pick a color." })
export const title = (label = "Title") =>
  z.string().trim().min(1, { message: `${label} is required.` }).max(200, { message: `${label} is too long.` })
export const optionalText = z
  .string()
  .trim()
  .max(4000)
  .nullable()
  .optional()
  .transform((v) => (v ? v : null))
export const optionalMinutes = z.number().int().positive().max(24 * 60).nullable().optional().transform((v) => v ?? null)
export const daysOfWeek = z
  .array(z.number().int().min(0).max(6))
  .min(1, { message: "Pick at least one day." })
  .transform((days) => [...new Set(days)].sort())
export const instant = z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), { message: "Invalid time." })
