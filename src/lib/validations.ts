import { z } from "zod";
import { ROLE_VALUES, GOAL_VALUES, AVAILABILITY_VALUES } from "./constants";
import { utcOffsetMinutes } from "./chemistry";

export const registerSchema = z.object({
  name: z.string().min(2).max(60),
  username: z
    .string()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, underscores only"),
  email: z.string().email(),
  password: z.string().min(8).max(72),
});

export const profileUpdateSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  bio: z.string().max(500).optional(),
  college: z.string().max(120).optional(),
  gradYear: z.number().int().min(2020).max(2035).optional(),
  timezone: z
    .string()
    .max(60)
    .refine((tz) => tz === "" || utcOffsetMinutes(tz) !== null, "Choose a valid timezone, e.g. Asia/Kolkata")
    .optional(),
  avatarUrl: z
    .string()
    .url()
    .refine((u) => /^https?:\/\//i.test(u), "Avatar must be an http(s) link")
    .optional()
    .or(z.literal("")),
  goals: z.array(z.enum(GOAL_VALUES as [string, ...string[]])).max(10).optional(),
  roles: z.array(z.enum(ROLE_VALUES as [string, ...string[]])).max(10).optional(),
  availability: z.array(z.enum(AVAILABILITY_VALUES as [string, ...string[]])).max(4).optional(),
  skills: z
    .array(z.object({ name: z.string().min(1).max(40), level: z.string().min(1).max(20) }))
    .max(25)
    .optional(),
});

export const connectionRequestSchema = z.object({
  receiverId: z.string().min(1),
  message: z.string().max(300).optional(),
});

export const teamSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().min(5).max(1000),
  eventId: z.string().optional().nullable(),
  maxMembers: z.number().int().min(2).max(12).default(5),
  lookingForRoles: z.array(z.enum(ROLE_VALUES as [string, ...string[]])).max(8).default([]),
  lookingForSkills: z.array(z.string().min(1).max(40)).max(10).default([]),
  isOpen: z.boolean().default(true),
});

export const eventSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(2000),
  type: z.string().min(2).max(40),
  startDate: z.string(),
  endDate: z.string(),
  location: z.string().max(120).optional(),
  isOnline: z.boolean().default(true),
  maxTeamSize: z.number().int().min(1).max(12).default(4),
  tags: z.array(z.string()).max(10).default([]),
});

export const eventUpdateSchema = eventSchema.partial();

export const teamRequestSchema = z.object({
  userId: z.string().min(1).optional(), // set by a leader to invite someone
  message: z.string().max(400).optional(),
});

export const teamRequestDecisionSchema = z.object({
  action: z.enum(["accept", "decline", "cancel"]),
});

export const eventJoinSchema = z.object({
  lookingForTeam: z.boolean().optional(),
  note: z.string().max(200).optional().nullable(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(72),
});

export const messageSchema = z.object({
  content: z.string().min(1).max(4000),
});

export const settingsSchema = z.object({
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  profileVisibility: z.enum(["public", "connections", "private"]).optional(),
  showAvailability: z.boolean().optional(),
});

export const ideaSchema = z.object({
  title: z.string().trim().min(3).max(80),
  pitch: z.string().trim().min(10).max(600),
  neededRoles: z.array(z.enum(ROLE_VALUES as [string, ...string[]])).max(6).default([]),
});

export const endorsementSchema = z.object({
  toId: z.string().min(1),
  traits: z.array(z.string()).max(3),
});

const httpsUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => {
    try {
      return new URL(v).protocol === "https:";
    } catch {
      return false;
    }
  }, "Links must start with https://");

export const projectSchema = z.object({
  title: z.string().trim().min(3).max(80),
  summary: z.string().trim().min(20).max(800),
  demoUrl: z.union([httpsUrl, z.literal("")]).optional().transform((v) => v || null),
  repoUrl: z.union([httpsUrl, z.literal("")]).optional().transform((v) => v || null),
  tags: z.array(z.string().trim().min(1).max(24)).max(6).default([]),
});

export const taskCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  assigneeId: z.string().min(1).nullable().optional(),
});

export const taskUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    status: z.enum(["TODO", "DOING", "DONE"]),
    assigneeId: z.string().min(1).nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");
