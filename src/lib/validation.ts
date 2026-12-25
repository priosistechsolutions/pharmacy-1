import { z } from "zod";
import { appEnv } from "./env";

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
export const PIN_CODE_REGEX = /^[1-9][0-9]{5}$/;
export const PHONE_REGEX = /^[+\d()\-\s]{6,20}$/;

export const ALLOWED_BRAND_ASSET_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
] as const;

export const ALLOWED_COMPLIANCE_DOC_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const MAX_BRAND_ASSET_BYTES = 5 * 1024 * 1024;
export const MAX_COMPLIANCE_DOC_BYTES = 10 * 1024 * 1024;

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(10, "Password must be at least 10 characters.")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
      .regex(/[a-z]/, "Password must include at least one lowercase letter.")
      .regex(/[0-9]/, "Password must include at least one digit."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters.")
  .max(80, "Slug must be 80 characters or fewer.")
  .regex(SLUG_REGEX, "Slug may only contain lowercase letters, numbers, and single hyphens.");

export function isReservedPlatformDomain(hostname: string, primaryDomain = appEnv.VITE_PRIMARY_DOMAIN): boolean {
  const normalized = hostname.trim().toLowerCase();
  const base = primaryDomain.trim().toLowerCase();
  return (
    normalized === base ||
    normalized === `www.${base}` ||
    normalized.endsWith(`.${base}`) ||
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".vercel.app") ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(normalized)
  );
}

export const customDomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(HOSTNAME_REGEX, "Enter a valid domain hostname (e.g., medicalstore1.in).")
  .refine((val) => !val.includes("://") && !val.includes("/"), {
    message: "Enter a bare domain hostname without http:// or paths (e.g., citypharmacy.in).",
  })
  .refine((val) => !isReservedPlatformDomain(val), {
    message: "Platform, localhost, IP, and preview domains cannot be registered as pharmacy custom domains.",
  });

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function validateUploadFile(
  file: { type: string; size: number; name: string },
  kind: "brand_asset" | "compliance_document"
): { valid: true } | { valid: false; error: string } {
  if (kind === "brand_asset") {
    if (!ALLOWED_BRAND_ASSET_MIME_TYPES.includes(file.type as (typeof ALLOWED_BRAND_ASSET_MIME_TYPES)[number])) {
      return {
        valid: false,
        error: "Unsupported image format. Allowed: PNG, JPG, WEBP, SVG, ICO.",
      };
    }
    if (file.size <= 0 || file.size > MAX_BRAND_ASSET_BYTES) {
      return {
        valid: false,
        error: "Brand asset must be between 1 byte and 5 MB.",
      };
    }
    return { valid: true };
  }

  if (!ALLOWED_COMPLIANCE_DOC_MIME_TYPES.includes(file.type as (typeof ALLOWED_COMPLIANCE_DOC_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: "Unsupported document format. Allowed: PDF, PNG, JPG, WEBP.",
    };
  }
  if (file.size <= 0 || file.size > MAX_COMPLIANCE_DOC_BYTES) {
    return {
      valid: false,
      error: "Compliance document must be between 1 byte and 10 MB.",
    };
  }
  return { valid: true };
}

export const organizationFormSchema = z.object({
  name: z.string().trim().min(2, "Organization name must be at least 2 characters.").max(120),
  slug: slugSchema,
  legal_name: z.string().trim().max(150).optional().or(z.literal("")),
  contact_email: z.string().trim().email("Enter a valid contact email.").optional().or(z.literal("")),
  contact_phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(250).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  district: z.string().trim().max(80).optional().or(z.literal("")),
  state: z.string().trim().max(80).optional().or(z.literal("")),
  postal_code: z
    .string()
    .trim()
    .regex(PIN_CODE_REGEX, "Enter a valid 6-digit PIN code.")
    .optional()
    .or(z.literal("")),
  is_active: z.boolean().default(true),
});

export const pharmacyFormSchema = z.object({
  pharmacy_name: z.string().trim().min(2, "Pharmacy name must be at least 2 characters.").max(140),
  pharmacy_type: z.enum(["retail", "hospital"]),
  organization_id: z.string().uuid("Select a valid organization.").nullable().optional(),
  organization_name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters.")
    .max(140),
  owner_name: z.string().trim().min(2, "Owner name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Enter a valid primary email address."),
  phone: z.string().trim().regex(PHONE_REGEX, "Enter a valid primary phone number (6-20 chars)."),
  public_email: z
    .string()
    .trim()
    .email("Enter a valid public email address.")
    .optional()
    .or(z.literal("")),
  public_phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, "Enter a valid public phone number.")
    .optional()
    .or(z.literal("")),
  address_line1: z.string().trim().min(3, "Address line 1 is required.").max(200),
  address_line2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2, "City is required.").max(80),
  district: z.string().trim().min(2, "District is required.").max(80),
  state: z.string().trim().min(2, "State is required.").max(80),
  postal_code: z.string().trim().regex(PIN_CODE_REGEX, "Enter a valid 6-digit PIN code (e.g., 400001)."),
  country: z.string().trim().min(2).default("India"),
  slug: slugSchema,
  website_status: z.enum(["draft", "active", "inactive", "suspended"]).default("draft"),
  account_status: z.enum(["active", "inactive", "suspended", "archived"]).default("active"),
  is_main_branch: z.boolean().default(false),
  require_publish_approval: z.boolean().default(false),
  ptr_ptc_enabled: z.boolean().default(false),
});

export const pharmacyProfileSelfUpdateSchema = z.object({
  pharmacy_name: z.string().trim().min(2, "Pharmacy name must be at least 2 characters.").max(140),
  owner_name: z.string().trim().min(2, "Owner name is required.").max(120),
  phone: z.string().trim().regex(PHONE_REGEX, "Enter a valid contact phone."),
  public_email: z.string().trim().email("Enter a valid public email.").optional().or(z.literal("")),
  public_phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, "Enter a valid public phone.")
    .optional()
    .or(z.literal("")),
  address_line1: z.string().trim().min(3, "Address line 1 is required.").max(200),
  address_line2: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().min(2, "City is required.").max(80),
  district: z.string().trim().min(2, "District is required.").max(80),
  state: z.string().trim().min(2, "State is required.").max(80),
  postal_code: z.string().trim().regex(PIN_CODE_REGEX, "Enter a valid 6-digit PIN code."),
});

export const memberAssignmentSchema = z.object({
  email: z.string().trim().email("Enter a valid work email address."),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  role: z.enum(["super_admin", "organization_admin", "pharmacy_admin", "pharmacy_staff"]),
  organizationId: z.string().uuid().nullable().optional(),
  pharmacyId: z.string().uuid().nullable().optional(),
  isPrimaryOwner: z.boolean().default(false),
});

export const profileSelfUpdateSchema = z.object({
  full_name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
});
