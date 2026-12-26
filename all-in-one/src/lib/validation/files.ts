import { randomUUID } from "crypto";
import path from "path";
import { z } from "zod";

export const BLOCKED_EXTENSIONS = new Set([
  "exe",
  "bat",
  "cmd",
  "sh",
  "msi",
  "dll",
  "com",
  "scr",
  "pif",
  "ps1",
  "vbs",
  "vbe",
  "jse",
  "wsf",
  "php",
  "phtml",
  "php5",
  "js",
  "mjs",
  "cjs",
  "ts",
  "html",
  "htm",
  "xhtml",
  "shtml",
  "svg",
  "svgz",
  "xml",
  "jar",
  "class",
  "py",
  "rb",
  "pl",
  "asp",
  "aspx",
  "jsp",
  "htaccess",
  "env",
  "apk",
  "appimage",
  "elf",
  "so",
  "dylib",
  "dmg",
]);

export const ALLOWED_EXTENSIONS: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  tif: "image/tiff",
  tiff: "image/tiff",
  txt: "text/plain",
  csv: "text/csv",
  json: "application/json",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

export function extractSafeExtension(filename: string): string {
  const base = path.basename(filename.replace(/\\/g, "/"));
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return "";
  return base.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function sanitizeFilename(rawName: string): string {
  const noSlashes = rawName.replace(/\\/g, "/");
  const base = path.basename(noSlashes);
  // Strip control chars, null bytes, quotes, and leading dots
  const cleaned = base
    .replace(/[\x00-\x1f\x7f"<>:|?*]/g, "")
    .replace(/^\.+/, "")
    .trim();

  if (!cleaned) return "file";
  if (cleaned.length <= 140) return cleaned;

  const ext = extractSafeExtension(cleaned);
  const suffix = ext ? `.${ext}` : "";
  return `${cleaned.slice(0, 140 - suffix.length)}${suffix}`;
}

export function isAllowedExtension(ext: string): boolean {
  if (!ext || BLOCKED_EXTENSIONS.has(ext)) return false;
  return Object.prototype.hasOwnProperty.call(ALLOWED_EXTENSIONS, ext);
}

export function generateStorageKey(
  prefix: "uploads" | "results",
  ext: string,
): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const safeExt = isAllowedExtension(ext) ? ext : "bin";
  return `${prefix}/${year}/${month}/${randomUUID()}.${safeExt}`;
}

function startsWithBytes(buf: Buffer, bytes: number[]): boolean {
  if (buf.length < bytes.length) return false;
  return bytes.every((b, idx) => buf[idx] === b);
}

function looksLikeExecutableOrScript(head: Buffer): boolean {
  // Windows PE ("MZ"), Linux ELF, Mach-O, shell shebang ("#!")
  if (startsWithBytes(head, [0x4d, 0x5a])) return true;
  if (startsWithBytes(head, [0x7f, 0x45, 0x4c, 0x46])) return true;
  if (startsWithBytes(head, [0x23, 0x21])) return true;

  const text = head.toString("utf8").trimStart().toLowerCase();
  if (
    text.startsWith("<!doctype html") ||
    text.startsWith("<html") ||
    text.startsWith("<script") ||
    text.startsWith("<svg") ||
    text.startsWith("<?php") ||
    text.includes("<script")
  ) {
    return true;
  }
  return false;
}

/**
 * Verifies uploaded file magic bytes against declared extension.
 * Rejects disguised executables, HTML/SVG payloads, and mismatched signatures.
 */
export function verifyMagicBytes(ext: string, head: Buffer): boolean {
  if (!isAllowedExtension(ext)) return false;
  if (head.length === 0) return false;

  // Reject executable/HTML/SVG masquerading under ANY extension (except JSON isn't HTML)
  if (looksLikeExecutableOrScript(head)) return false;

  switch (ext) {
    case "pdf":
      return head.subarray(0, 5).toString("ascii") === "%PDF-";
    case "jpg":
    case "jpeg":
      return startsWithBytes(head, [0xff, 0xd8, 0xff]);
    case "png":
      return startsWithBytes(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "gif": {
      const sig = head.subarray(0, 6).toString("ascii");
      return sig === "GIF87a" || sig === "GIF89a";
    }
    case "webp":
      return (
        head.length >= 12 &&
        head.subarray(0, 4).toString("ascii") === "RIFF" &&
        head.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "bmp":
      return startsWithBytes(head, [0x42, 0x4d]);
    case "tif":
    case "tiff":
      return (
        startsWithBytes(head, [0x49, 0x49, 0x2a, 0x00]) ||
        startsWithBytes(head, [0x4d, 0x4d, 0x00, 0x2a])
      );
    case "zip":
    case "docx":
    case "xlsx":
    case "pptx":
      return (
        startsWithBytes(head, [0x50, 0x4b, 0x03, 0x04]) ||
        startsWithBytes(head, [0x50, 0x4b, 0x05, 0x06]) ||
        startsWithBytes(head, [0x50, 0x4b, 0x07, 0x08])
      );
    case "doc":
    case "xls":
    case "ppt":
      return startsWithBytes(head, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case "wav":
      return (
        head.length >= 12 &&
        head.subarray(0, 4).toString("ascii") === "RIFF" &&
        head.subarray(8, 12).toString("ascii") === "WAVE"
      );
    case "mp3":
      return (
        head.subarray(0, 3).toString("ascii") === "ID3" ||
        (head.length >= 2 && head[0] === 0xff && (head[1] & 0xe0) === 0xe0)
      );
    case "mp4":
    case "m4a":
    case "mov":
      return head.length >= 8 && head.subarray(4, 8).toString("ascii") === "ftyp";
    case "webm":
      return startsWithBytes(head, [0x1a, 0x45, 0xdf, 0xa3]);
    case "txt":
    case "csv":
    case "json":
      // Reject binary null bytes in plain-text uploads
      return !head.includes(0x00);
    default:
      return false;
  }
}

export const transferInitSchema = z.object({
  files: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(260),
        sizeBytes: z.number().int().min(1),
        mimeType: z.string().trim().max(120).optional(),
      }),
    )
    .min(1)
    .max(10),
  expiresInHours: z.number().int().min(1).max(720).default(24),
  password: z.string().min(4).max(128).optional().or(z.literal("")),
  maxDownloads: z.number().int().min(1).max(500).nullable().optional(),
  oneTime: z.boolean().default(false),
});

export const transferCompleteSchema = z.object({
  shareToken: z.string().trim().min(20).max(120),
});

export const shareDownloadSchema = z.object({
  fileId: z.string().trim().min(1).max(100),
  password: z.string().max(128).optional(),
});

export function formatBytes(bytes: number | bigint): string {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(num) / Math.log(1024)), units.length - 1);
  return `${(num / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}
