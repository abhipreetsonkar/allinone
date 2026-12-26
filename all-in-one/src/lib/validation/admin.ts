import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
  totpCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a 6-digit authenticator code")
    .optional()
    .or(z.literal("")),
});

export const toolUpdateSchema = z.object({
  isEnabled: z.boolean().optional(),
  isPopular: z.boolean().optional(),
  maxFileSizeMb: z.number().int().min(1).max(500).optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  categoryId: z.string().min(1).max(100).optional(),
  titleEn: z.string().trim().min(2).max(120).optional(),
  titleHi: z.string().trim().min(2).max(160).optional(),
  descriptionEn: z.string().trim().min(5).max(400).optional(),
  descriptionHi: z.string().trim().min(5).max(500).optional(),
  guideEn: z.string().max(8000).nullable().optional(),
  guideHi: z.string().max(10000).nullable().optional(),
  faqEn: z
    .array(
      z.object({
        question: z.string().trim().min(2).max(300),
        answer: z.string().trim().min(2).max(1500),
      }),
    )
    .max(20)
    .nullable()
    .optional(),
  faqHi: z
    .array(
      z.object({
        question: z.string().trim().min(2).max(300),
        answer: z.string().trim().min(2).max(1500),
      }),
    )
    .max(20)
    .nullable()
    .optional(),
});

export const categoryCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only"),
  route: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .refine((v) => v.startsWith("/"), "Route must start with /"),
  icon: z.string().trim().min(1).max(40).default("Wrench"),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isEnabled: z.boolean().default(true),
  nameEn: z.string().trim().min(2).max(80),
  nameHi: z.string().trim().min(2).max(100),
  descriptionEn: z.string().trim().min(5).max(300),
  descriptionHi: z.string().trim().min(5).max(400),
});

export const categoryUpdateSchema = categoryCreateSchema.partial().omit({ slug: true });

export const adsSettingsSchema = z.object({
  adsEnabled: z.boolean(),
  publisherId: z
    .string()
    .trim()
    .max(60)
    .regex(/^(ca-pub-\d{10,20})?$/, "Publisher ID must match ca-pub-XXXXXXXXXXXX or be empty")
    .nullable()
    .optional(),
  adsTxt: z.string().max(10000),
  slotConfig: z.record(z.string(), z.boolean()),
  confirmPassword: z.string().min(1, "Password confirmation required").max(200),
});

export const seoUpdateSchema = z.object({
  path: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((v) => v.startsWith("/"), "Path must start with /"),
  titleEn: z.string().trim().min(2).max(160),
  titleHi: z.string().trim().min(2).max(200),
  descriptionEn: z.string().trim().min(5).max(320),
  descriptionHi: z.string().trim().min(5).max(400),
  ogImageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === "" || v.startsWith("https://") || v.startsWith("/"),
      "OG image URL must start with https:// or /",
    )
    .nullable()
    .optional(),
  noIndex: z.boolean().default(false),
});

export const siteSettingsSchema = z.object({
  maintenanceMode: z.boolean(),
  globalMaxUploadMb: z.number().int().min(1).max(500),
  allowedExpirationsHours: z.array(z.number().int().min(1).max(720)).min(1).max(10),
  defaultResultRetentionHours: z.number().int().min(1).max(168),
  confirmPassword: z.string().max(200).optional(),
});

export const totpVerifySchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit code"),
});

export const confirmPasswordSchema = z.object({
  confirmPassword: z.string().min(1).max(200),
});
