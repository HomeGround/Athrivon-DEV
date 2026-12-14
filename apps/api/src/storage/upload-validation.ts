import { BadRequestException } from "@nestjs/common";

// Explicitly excludes image/svg+xml — inline SVG is an XSS vector.
export const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;
export const RESUME_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
const RESUME_MAX_BYTES = 5 * 1024 * 1024;

// Multer's own limit on the interceptor — just a hard outer bound so an
// oversized request never gets fully buffered into memory before the
// precise per-type check in validateUploadFile runs.
export const UPLOAD_INTERCEPTOR_LIMITS = { fileSize: VIDEO_MAX_BYTES };

/**
 * Rejects a file whose mimetype isn't in `allowed`, or that exceeds the size
 * cap for its type (images, videos, and resumes each get different caps, so
 * this can't be expressed as a single static multer `limits.fileSize`).
 */
export function validateUploadFile(
  file: Express.Multer.File | undefined,
  allowed: readonly string[],
): asserts file is Express.Multer.File {
  if (!file) throw new BadRequestException("No file uploaded");
  if (!allowed.includes(file.mimetype)) {
    throw new BadRequestException(`Unsupported file type: ${file.mimetype}`);
  }

  const isVideo = (VIDEO_MIME_TYPES as readonly string[]).includes(
    file.mimetype,
  );
  const isResume = (RESUME_MIME_TYPES as readonly string[]).includes(
    file.mimetype,
  );
  const maxBytes = isVideo
    ? VIDEO_MAX_BYTES
    : isResume
      ? RESUME_MAX_BYTES
      : IMAGE_MAX_BYTES;
  if (file.buffer.length > maxBytes) {
    throw new BadRequestException(
      `File too large — max ${Math.round(maxBytes / (1024 * 1024))}MB`,
    );
  }
}

export const ADMIN_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;

const ADMIN_DOCUMENT_MAX_BYTES = 25 * 1024 * 1024;

/** PDF / Word / PowerPoint up to 25MB — for admin working documents. */
export function validateAdminDocument(
  file: Express.Multer.File | undefined,
): asserts file is Express.Multer.File {
  if (!file) throw new BadRequestException("No file uploaded");
  if (
    !(ADMIN_DOCUMENT_MIME_TYPES as readonly string[]).includes(file.mimetype)
  ) {
    throw new BadRequestException(`Unsupported file type: ${file.mimetype}`);
  }
  if (file.buffer.length > ADMIN_DOCUMENT_MAX_BYTES) {
    throw new BadRequestException("File too large — max 25MB");
  }
}
