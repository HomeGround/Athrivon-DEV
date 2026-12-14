import { randomUUID } from "crypto";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Storage } from "@google-cloud/storage";

export type UploadFolder = "avatar" | "cover" | "media" | "resume";

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "application/pdf": "pdf",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "pptx",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
};

@Injectable()
export class StorageService {
  private readonly storage: Storage;
  private readonly bucketName: string;

  constructor(configService: ConfigService) {
    this.bucketName = configService.getOrThrow<string>("GCS_BUCKET_NAME");
    const projectId = configService.getOrThrow<string>("GCP_PROJECT_ID");
    const clientEmail = configService.get<string>("GCP_CLIENT_EMAIL");
    // Env files can't hold real newlines, so the private key is stored with
    // literal \n escapes and un-escaped here.
    const privateKey = configService
      .get<string>("GCP_PRIVATE_KEY")
      ?.replace(/\\n/g, "\n");

    // GCP_CLIENT_EMAIL/GCP_PRIVATE_KEY are only needed where this doesn't
    // run on GCP infrastructure itself (local dev, or a non-GCP host).
    // Once this runs on a GCE instance with a service account attached
    // (e.g. the planned C4A box), leave those two unset — the client
    // library falls back to Application Default Credentials from the VM's
    // metadata server automatically, so the same service account can be
    // reused there with no key file to ship or rotate.
    this.storage = new Storage({
      projectId,
      ...(clientEmail && privateKey
        ? {
            credentials: { client_email: clientEmail, private_key: privateKey },
          }
        : {}),
    });
  }

  /** Uploads a buffer to GCS and returns the object's path — the DB's source of truth, not a URL. */
  async uploadFile(
    buffer: Buffer,
    options: {
      profileId: string;
      profileType: "coach" | "venue" | "athlete";
      folder: UploadFolder;
      mimetype: string;
    },
  ): Promise<string> {
    const extension = MIME_EXTENSIONS[options.mimetype] ?? "bin";
    const prefix =
      options.profileType === "venue"
        ? "venue-profiles"
        : options.profileType === "athlete"
          ? "athlete-profiles"
          : "coach-profiles";
    const path = `${prefix}/${options.profileId}/${options.folder}/${randomUUID()}.${extension}`;

    await this.storage
      .bucket(this.bucketName)
      .file(path)
      .save(buffer, { contentType: options.mimetype });

    return path;
  }

  /**
   * Stores an admin-uploaded working document (e.g. a curriculum PDF/PPT/Word
   * file) and returns its path. Names are random, so the link can't be
   * guessed — but like every file in this bucket the URL is not access
   * controlled.
   */
  async uploadAdminDocument(
    buffer: Buffer,
    options: { folder: "curricula"; mimetype: string },
  ): Promise<string> {
    const extension = MIME_EXTENSIONS[options.mimetype] ?? "bin";
    const path = `admin-uploads/${options.folder}/${randomUUID()}.${extension}`;

    await this.storage
      .bucket(this.bucketName)
      .file(path)
      .save(buffer, { contentType: options.mimetype });

    return path;
  }

  /** Best-effort delete — never throws, so a storage hiccup never blocks a DB write. */
  async deleteFile(path: string | null | undefined): Promise<void> {
    if (!path) return;

    try {
      await this.storage.bucket(this.bucketName).file(path).delete();
    } catch (error) {
      console.error(`Failed to delete GCS object "${path}":`, error);
    }
  }

  buildPublicUrl(path: string | null | undefined): string | null {
    return path
      ? `https://storage.googleapis.com/${this.bucketName}/${path}`
      : null;
  }

  /**
   * Maps a coach profile row's stored paths to display URLs for the API
   * response. Every controller method that returns a coach-profile row must
   * pass it through this — the columns are always present on the row
   * regardless of which fields the method actually changed.
   */
  withProfileUrls<
    T extends {
      avatarPath: string | null;
      coverImagePath: string | null;
      resumePath: string | null;
    },
  >(
    profile: T,
  ): Omit<T, "avatarPath" | "coverImagePath" | "resumePath"> & {
    avatarUrl: string | null;
    coverImageUrl: string | null;
    resumeUrl: string | null;
  } {
    const { avatarPath, coverImagePath, resumePath, ...rest } = profile;
    return {
      ...rest,
      avatarUrl: this.buildPublicUrl(avatarPath),
      coverImageUrl: this.buildPublicUrl(coverImagePath),
      resumeUrl: this.buildPublicUrl(resumePath),
    };
  }

  /** Maps a media item's stored path to a display URL — see withProfileUrls. */
  withMediaItemUrl<T extends { path: string }>(
    item: T,
  ): Omit<T, "path"> & { url: string } {
    const { path, ...rest } = item;
    return { ...rest, url: this.buildPublicUrl(path) as string };
  }

  /** Venue equivalent of withProfileUrls — VenueProfile has logoPath/coverImagePath, no resumePath. */
  withVenueProfileUrls<
    T extends {
      logoPath: string | null;
      coverImagePath: string | null;
    },
  >(
    profile: T,
  ): Omit<T, "logoPath" | "coverImagePath"> & {
    logoUrl: string | null;
    coverImageUrl: string | null;
  } {
    const { logoPath, coverImagePath, ...rest } = profile;
    return {
      ...rest,
      logoUrl: this.buildPublicUrl(logoPath),
      coverImageUrl: this.buildPublicUrl(coverImagePath),
    };
  }

  /** Athlete-profile equivalent of withProfileUrls — avatarPath + coverImagePath, no resume. */
  withAthleteProfileUrl<
    T extends { avatarPath: string | null; coverImagePath: string | null },
  >(
    profile: T,
  ): Omit<T, "avatarPath" | "coverImagePath"> & {
    avatarUrl: string | null;
    coverImageUrl: string | null;
  } {
    const { avatarPath, coverImagePath, ...rest } = profile;
    return {
      ...rest,
      avatarUrl: this.buildPublicUrl(avatarPath),
      coverImageUrl: this.buildPublicUrl(coverImagePath),
    };
  }
}
