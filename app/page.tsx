"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import QueryProvider from "@/components/providers/QueryProvider";
import { buildDefaultPayloads } from "@/lib/generatePlatformCopy";
import type { PlatformKey, PlatformPayload, PublishResult } from "@/lib/types";
import { formatDistanceToNow } from "date-fns";
import clsx from "clsx";

type ComposerForm = {
  title: string;
  summary: string;
  canonicalUrl: string;
  heroImage?: string;
  tags: string;
};

type PlatformState = {
  enabled: boolean;
  text: string;
  link: string;
  imageUrl?: string;
  scheduledAt: string | null;
  dirty: boolean;
};

const platformMeta: Record<
  PlatformKey,
  { label: string; description: string; charLimit?: number; accent: string }
> = {
  twitter: {
    label: "X (Twitter)",
    description: "Short, punchy updates. Keep it concise and eye-catching.",
    charLimit: 280,
    accent: "border-sky-500/40"
  },
  linkedin: {
    label: "LinkedIn",
    description: "Professional tone with key insights to drive engagement.",
    charLimit: 3000,
    accent: "border-blue-400/40"
  },
  facebook: {
    label: "Facebook",
    description: "Conversational copy that invites discussion and shares.",
    charLimit: 63206,
    accent: "border-indigo-400/40"
  }
};

const defaultFormValues: ComposerForm = {
  title: "Automating Blog Distribution Across Social Channels",
  summary:
    "We just launched an automation that syncs every new blog post to the social channels our audience lives on. Here's how we orchestrate the workflow and what we learned along the way.",
  canonicalUrl: "https://acme.dev/blog/blog-automation-launch",
  heroImage: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f",
  tags: "automation,content-marketing,growth"
};

const defaultTagArray = defaultFormValues.tags
  .split(",")
  .map((tag) => tag.trim())
  .filter(Boolean);

const initialPlatformPayloads = buildDefaultPayloads(
  {
    title: defaultFormValues.title,
    summary: defaultFormValues.summary,
    canonicalUrl: defaultFormValues.canonicalUrl,
    tags: defaultTagArray
  },
  defaultFormValues.heroImage
);

const initialPlatformState = initialPlatformPayloads.reduce<Record<PlatformKey, PlatformState>>(
  (acc, payload) => {
    acc[payload.platform] = {
      enabled: true,
      text: payload.text,
      link: payload.link ?? defaultFormValues.canonicalUrl,
      imageUrl: payload.imageUrl,
      scheduledAt: null,
      dirty: false
    };
    return acc;
  },
  {
    twitter: {
      enabled: true,
      text: "",
      link: defaultFormValues.canonicalUrl,
      imageUrl: defaultFormValues.heroImage,
      scheduledAt: null,
      dirty: false
    },
    linkedin: {
      enabled: true,
      text: "",
      link: defaultFormValues.canonicalUrl,
      imageUrl: defaultFormValues.heroImage,
      scheduledAt: null,
      dirty: false
    },
    facebook: {
      enabled: true,
      text: "",
      link: defaultFormValues.canonicalUrl,
      imageUrl: defaultFormValues.heroImage,
      scheduledAt: null,
      dirty: false
    }
  }
);

function Page() {
  return (
    <QueryProvider>
      <Composer />
    </QueryProvider>
  );
}

function Composer() {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { isSubmitting }
  } = useForm<ComposerForm>({
    defaultValues: defaultFormValues
  });

  const [platforms, setPlatforms] = useState<Record<PlatformKey, PlatformState>>(initialPlatformState);
  const [publishResults, setPublishResults] = useState<PublishResult[]>([]);

  const selectedPlatforms = useMemo(
    () =>
      (Object.entries(platforms) as [PlatformKey, PlatformState][])
        .filter(([, state]) => state.enabled)
        .map(([key]) => key),
    [platforms]
  );

  useEffect(() => {
    const subscription = watch((value) => {
      const tags = (value.tags ?? "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
      const generated = buildDefaultPayloads(
        {
          title: value.title ?? "",
          summary: value.summary ?? "",
          canonicalUrl: value.canonicalUrl || "https://example.com/blog",
          tags
        },
        value.heroImage
      );

      setPlatforms((prev) => {
        const next = { ...prev };
        generated.forEach((payload) => {
          const current = prev[payload.platform];
          next[payload.platform] = {
            ...current,
            text: current?.dirty ? current.text : payload.text,
            link: payload.link ?? value.canonicalUrl ?? current?.link ?? "",
            imageUrl: value.heroImage || current?.imageUrl,
            dirty: current?.dirty ?? false
          };
        });
        return next;
      });
    });

    return () => subscription.unsubscribe();
  }, [watch]);

  const mutation = useMutation({
    mutationFn: async (publishPayload: {
      title: string;
      summary: string;
      canonicalUrl: string;
      heroImage?: string;
      tags: string[];
      platforms: PlatformPayload[];
    }) => {
      const response = await fetch("/api/publish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(publishPayload)
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        const message = typeof data.error === "string" ? data.error : response.statusText;
        throw new Error(message);
      }

      return (await response.json()) as { results: PublishResult[] };
    },
    onSuccess: (data) => {
      setPublishResults(data.results);
    }
  });

  const onSubmit = handleSubmit(async (formValues) => {
    const tags = formValues.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const activePayloads: PlatformPayload[] = selectedPlatforms.map((platformKey) => {
      const state = platforms[platformKey];

      return {
        platform: platformKey,
        text: state.text,
        link: state.link || formValues.canonicalUrl,
        imageUrl: state.imageUrl || formValues.heroImage || undefined,
        scheduledAt: state.scheduledAt ? new Date(state.scheduledAt).toISOString() : undefined,
        tags
      };
    });

    await mutation.mutateAsync({
      title: formValues.title,
      summary: formValues.summary,
      canonicalUrl: formValues.canonicalUrl,
      heroImage: formValues.heroImage,
      tags,
      platforms: activePayloads
    });
  });

  const handleTogglePlatform = (platform: PlatformKey) => {
    setPlatforms((prev) => ({
      ...prev,
      [platform]: {
        ...prev[platform],
        enabled: !prev[platform].enabled
      }
    }));
  };

  const handlePlatformChange = (
    platform: PlatformKey,
    patch: Partial<Omit<PlatformState, "enabled">>
  ) => {
    setPlatforms((prev) => ({
      ...prev,
      [platform]: {
        ...prev[platform],
        ...patch,
        dirty:
          patch.dirty !== undefined
            ? patch.dirty
            : patch.text !== undefined
            ? true
            : prev[platform].dirty
      }
    }));
  };

  const resetPlatformCopy = (platform: PlatformKey) => {
    const formValues = watch();
    const tags = (formValues.tags ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    const generated = buildDefaultPayloads(
      {
        title: formValues.title ?? "",
        summary: formValues.summary ?? "",
        canonicalUrl: formValues.canonicalUrl || "https://example.com/blog",
        tags
      },
      formValues.heroImage
    );
    const fallback = generated.find((payload) => payload.platform === platform);

    if (!fallback) {
      return;
    }

    handlePlatformChange(platform, { text: fallback.text, dirty: false });
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-midnight-800/80 bg-midnight-900/40 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-widest text-midnight-300">Bloge Automations</p>
            <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">
              Publish every blog post everywhere—automatically
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-midnight-200">
              Craft channel-specific copy, schedule releases, and ship updates to all social platforms
              in one push.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className={clsx(
                "rounded-full border border-midnight-600 bg-midnight-800 px-4 py-2 text-sm font-medium text-midnight-100 transition hover:border-midnight-500 hover:text-white"
              )}
              onClick={() => {
                setValue("title", defaultFormValues.title);
                setValue("summary", defaultFormValues.summary);
                setValue("canonicalUrl", defaultFormValues.canonicalUrl);
                setValue("heroImage", defaultFormValues.heroImage ?? "");
                setValue("tags", defaultFormValues.tags);
              }}
            >
              Load sample data
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-8">
        <section className="grid gap-6 lg:grid-cols-[2fr,3fr]">
          <article className="space-y-6 rounded-3xl border border-midnight-800/70 bg-midnight-900/40 p-6">
            <h2 className="text-lg font-semibold text-white">Blog metadata</h2>
            <div className="grid gap-4">
              <label className="block">
                <span className="text-sm text-midnight-200">Title</span>
                <input
                  {...register("title")}
                  className="mt-1 w-full rounded-xl border border-midnight-700 bg-midnight-950/80 px-3 py-2 text-sm text-white outline-none transition focus:border-midnight-400 focus:ring-1 focus:ring-midnight-400/60"
                  placeholder="Title of your blog post"
                />
              </label>
              <label className="block">
                <span className="text-sm text-midnight-200">Summary</span>
                <textarea
                  {...register("summary")}
                  rows={6}
                  className="mt-1 w-full rounded-xl border border-midnight-700 bg-midnight-950/80 px-3 py-2 text-sm text-white outline-none transition focus:border-midnight-400 focus:ring-1 focus:ring-midnight-400/60"
                  placeholder="Short overview that captures the essence of the article."
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm text-midnight-200">Canonical URL</span>
                  <input
                    {...register("canonicalUrl")}
                    className="mt-1 w-full rounded-xl border border-midnight-700 bg-midnight-950/80 px-3 py-2 text-sm text-white outline-none transition focus:border-midnight-400 focus:ring-1 focus:ring-midnight-400/60"
                    placeholder="https://yourdomain.com/blog/launch"
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-midnight-200">Hero image URL</span>
                  <input
                    {...register("heroImage")}
                    className="mt-1 w-full rounded-xl border border-midnight-700 bg-midnight-950/80 px-3 py-2 text-sm text-white outline-none transition focus:border-midnight-400 focus:ring-1 focus:ring-midnight-400/60"
                    placeholder="https://images..."
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-sm text-midnight-200">Tags (comma separated)</span>
                <input
                  {...register("tags")}
                  className="mt-1 w-full rounded-xl border border-midnight-700 bg-midnight-950/80 px-3 py-2 text-sm text-white outline-none transition focus:border-midnight-400 focus:ring-1 focus:ring-midnight-400/60"
                  placeholder="product, launch, ai"
                />
              </label>
            </div>
          </article>
          <article className="space-y-6 rounded-3xl border border-midnight-800/70 bg-midnight-900/30 p-6">
            <h2 className="text-lg font-semibold text-white">Configuration</h2>
            <div className="space-y-4">
              {(Object.entries(platforms) as [PlatformKey, PlatformState][]).map(
                ([platformKey, state]) => (
                  <div
                    key={platformKey}
                    className={clsx(
                      "rounded-2xl border bg-midnight-950/70 p-4 transition",
                      platformMeta[platformKey].accent,
                      state.enabled ? "shadow-lg shadow-midnight-900/40" : "opacity-60"
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">{platformMeta[platformKey].label}</p>
                        <p className="text-xs text-midnight-300">
                          {platformMeta[platformKey].description}
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={state.enabled}
                          onChange={() => handleTogglePlatform(platformKey)}
                          className="h-4 w-4 rounded-md border-midnight-600 bg-midnight-950 text-midnight-400 focus:ring-midnight-400"
                        />
                        Enable
                      </label>
                    </div>
                    <textarea
                      value={state.text}
                      onChange={(event) =>
                        handlePlatformChange(platformKey, { text: event.target.value })
                      }
                      rows={4}
                      className="mt-4 w-full rounded-xl border border-midnight-700 bg-midnight-900/70 px-3 py-2 text-sm text-white outline-none transition focus:border-midnight-400 focus:ring-1 focus:ring-midnight-400/60"
                      placeholder="Compose the message that will be posted to this platform."
                    />
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs text-midnight-300">
                        Source link
                        <input
                          value={state.link}
                          onChange={(event) =>
                            handlePlatformChange(platformKey, { link: event.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-midnight-800 bg-midnight-950/80 px-3 py-2 text-xs text-white outline-none transition focus:border-midnight-400 focus:ring-1 focus:ring-midnight-400/60"
                          placeholder="https://..."
                        />
                      </label>
                      <label className="block text-xs text-midnight-300">
                        Schedule (optional)
                        <input
                          type="datetime-local"
                          value={state.scheduledAt ?? ""}
                          onChange={(event) =>
                            handlePlatformChange(platformKey, {
                              scheduledAt: event.target.value || null
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-midnight-800 bg-midnight-950/80 px-3 py-2 text-xs text-white outline-none transition focus:border-midnight-400 focus:ring-1 focus:ring-midnight-400/60"
                        />
                      </label>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-midnight-300">
                      <span>
                        {state.text.length} characters
                        {platformMeta[platformKey].charLimit
                          ? ` / ${platformMeta[platformKey].charLimit}`
                          : ""}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => resetPlatformCopy(platformKey)}
                          className="rounded-lg border border-midnight-700 px-2 py-1 text-xs text-midnight-200 transition hover:border-midnight-500 hover:text-white"
                        >
                          Regenerate copy
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
          </article>
        </section>
        <section className="grid gap-6 lg:grid-cols-[2fr,3fr]">
          <article className="space-y-6 rounded-3xl border border-midnight-800/70 bg-midnight-900/40 p-6">
            <h2 className="text-lg font-semibold text-white">Live status</h2>
            {mutation.isPending || isSubmitting ? (
              <div className="rounded-2xl border border-midnight-800/60 bg-midnight-950/70 p-4 text-sm text-midnight-200">
                Dispatching posts...
              </div>
            ) : publishResults.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-midnight-800/60 bg-midnight-950/30 p-4 text-sm text-midnight-300">
                Results will appear here after you publish or schedule.
              </div>
            ) : (
              <div className="space-y-3">
                {publishResults.map((result) => (
                  <div
                    key={`${result.platform}-${result.externalId ?? result.error ?? "unknown"}`}
                    className={clsx(
                      "rounded-2xl border px-4 py-3 text-sm",
                      result.success
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                        : "border-rose-500/40 bg-rose-500/10 text-rose-200"
                    )}
                  >
                    <p className="font-medium">
                      {platformMeta[result.platform].label}
                      {result.success ? " dispatched" : " failed"}
                    </p>
                    {result.success ? (
                      <p className="text-xs text-emerald-100/80">
                        Message ID: {result.externalId ?? "N/A"}
                      </p>
                    ) : (
                      <p className="text-xs text-rose-100/80">{result.error}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </article>
          <article className="space-y-6 rounded-3xl border border-midnight-800/70 bg-midnight-900/30 p-6">
            <h2 className="text-lg font-semibold text-white">Channel previews</h2>
            <div className="grid gap-4">
              {selectedPlatforms.map((platformKey) => (
                <PreviewCard
                  key={platformKey}
                  platform={platformKey}
                  text={platforms[platformKey].text}
                  link={platforms[platformKey].link}
                  imageUrl={platforms[platformKey].imageUrl}
                  scheduledAt={platforms[platformKey].scheduledAt}
                />
              ))}
            </div>
          </article>
        </section>
      </main>
      <footer className="border-t border-midnight-900/80 bg-midnight-950/80">
        <form
          onSubmit={onSubmit}
          className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="text-sm text-midnight-300">
            {selectedPlatforms.length} platform
            {selectedPlatforms.length === 1 ? "" : "s"} selected
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {mutation.isError ? (
              <p className="text-sm text-rose-300">{(mutation.error as Error).message}</p>
            ) : null}
            <button
              type="submit"
              disabled={mutation.isPending || isSubmitting}
              className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-midnight-900 transition hover:bg-midnight-200 disabled:cursor-not-allowed disabled:bg-midnight-700 disabled:text-midnight-300"
            >
              {mutation.isPending || isSubmitting ? "Publishing..." : "Publish / Schedule"}
            </button>
          </div>
        </form>
      </footer>
    </div>
  );
}

function PreviewCard({
  platform,
  text,
  link,
  imageUrl,
  scheduledAt
}: {
  platform: PlatformKey;
  text: string;
  link?: string;
  imageUrl?: string;
  scheduledAt: string | null;
}) {
  const meta = platformMeta[platform];
  return (
    <div className="rounded-2xl border border-midnight-800/60 bg-midnight-950/60 p-4 text-sm text-midnight-100">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-white">{meta.label}</p>
        {scheduledAt ? (
          <span className="text-xs text-midnight-300">
            Scheduled {formatDistanceToNow(new Date(scheduledAt), { addSuffix: true })}
          </span>
        ) : (
          <span className="text-xs text-midnight-300">Queued for immediate publish</span>
        )}
      </div>
      <p className="mt-3 whitespace-pre-line">{text}</p>
      {link ? (
        <p className="mt-3 text-xs text-midnight-300">
          {link}
        </p>
      ) : null}
      {imageUrl ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-midnight-800/70">
          <img src={imageUrl} alt="" className="h-40 w-full object-cover" />
        </div>
      ) : null}
    </div>
  );
}

export default Page;
