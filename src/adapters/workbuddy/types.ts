import { z } from "zod";

const localized = z.object({ en: z.string().trim().min(1), zh: z.string().trim().min(1) }).strict();
export const metadataSchema = z.object({
  name: z.string().regex(/^[a-z]+(?:-[a-z]+)*$/),
  version: z.string().regex(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/),
  description: z.string().trim().min(1),
  author: z.object({ name: z.string().trim().min(1), email: z.string().email() }).strict(),
  displayName: localized,
  displayDescription: z.object({
    en: z.string().trim().min(1),
    zh: z.string().refine((s) => [...s].length >= 40 && [...s].length <= 50, "Chinese description must contain 40–50 characters"),
  }).strict(),
  categoryId: z.string().trim().min(1),
  tags: z.array(localized).length(3),
  quickPrompts: z.array(localized).length(3),
  connectors: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).default([]),
  routing: z.enum(["owner-relay", "member-direct"]),
  maxTurns: z.object({ lead: z.number().int().positive().max(1000), member: z.number().int().positive().max(1000) }).strict(),
}).strict();
export type WorkBuddyMetadata = z.infer<typeof metadataSchema>;
export interface Diagnostic {
  code: string;
  severity: "warning" | "error";
  agentId?: string;
  message: string;
}
export interface WorkBuddyProjection {
  files: Record<string, string>;
  diagnostics: Diagnostic[];
  agentIds: Record<string, string>;
  sourceHash: string;
  packageName: string;
  version: string;
  mode: "strict" | "preview";
}
