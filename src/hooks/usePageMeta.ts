import { useEffect } from "react";

type PageMetaOptions = {
  title: string;
  description: string;
  image?: string;
  canonicalPath?: string;
};

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

const PRODUCTION_SITE_URL = "https://port-folio-liard-six.vercel.app";

/**
 * Updates document.title, description, Open Graph, Twitter cards, and canonical link per route.
 * Uses VITE_SITE_URL when configured, defaulting to the confirmed production origin.
 */
export function usePageMeta({ title, description, image, canonicalPath }: PageMetaOptions) {
  useEffect(() => {
    if (typeof document === "undefined") return;

    const envOrigin = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, "");
    const origin = envOrigin || PRODUCTION_SITE_URL;
    const path = canonicalPath ?? `${window.location.pathname}${window.location.search}`;
    const canonicalUrl = `${origin}${path.startsWith("/") ? path : `/${path}`}`;
    const imagePath = image || "/images/projects/ai-creator.webp";
    const absoluteImage = /^https?:\/\//i.test(imagePath)
      ? imagePath
      : `${origin}${imagePath.startsWith("/") ? imagePath : `/${imagePath}`}`;

    document.title = title;
    upsertMeta("name", "description", description);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:image", absoluteImage);
    upsertMeta("name", "twitter:url", canonicalUrl);
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", absoluteImage);
    upsertCanonical(canonicalUrl);
  }, [title, description, image, canonicalPath]);
}
