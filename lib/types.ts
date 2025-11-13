export type PlatformKey = "twitter" | "linkedin" | "facebook";

export interface PlatformPayload {
  platform: PlatformKey;
  text: string;
  link?: string;
  imageUrl?: string;
  scheduledAt?: string | null;
  tags?: string[];
}

export interface PublishRequest {
  title: string;
  summary: string;
  canonicalUrl: string;
  heroImage?: string;
  tags: string[];
  platforms: PlatformPayload[];
  meta?: Record<string, unknown>;
}

export interface PublishResult {
  platform: PlatformKey;
  success: boolean;
  externalId?: string;
  error?: string;
}
