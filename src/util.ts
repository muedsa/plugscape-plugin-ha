import type { StreamKind } from "@plugscape/sdk";
import { SITE_HOST, SITE_TAGLINE, SITE_URL } from "./consts.ts";

const WHITESPACE = /[\s\u00a0]+/g;
const VIDEO_ID = /^[0-9A-Za-z_-]+$/;

/** 宿主 DOM 文本已经归一化，这里再做一次兜底，兼容测试与不同宿主实现。 */
export function cleanText(value: unknown): string {
  return typeof value === "string" ? value.replace(WHITESPACE, " ").trim() : "";
}

/** 把相对地址补全为绝对地址，供宿主直接加载图片或交给播放器。 */
export function absolutizeUrl(value: string, base = `${SITE_URL}/`): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  try {
    return new URL(trimmed, base).href;
  } catch {
    return trimmed;
  }
}

/** 站点主机名或它的 www 变体。 */
function isSiteHost(hostname: string): boolean {
  return hostname === SITE_HOST || hostname === `www.${SITE_HOST}`;
}

/** 从站点的 watch 链接中读取作品 ID。外部广告链接返回 null。 */
export function videoIdFromHref(href: string): string | null {
  const trimmed = href.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed, `${SITE_URL}/`);
    if (!isSiteHost(url.hostname)) {
      return null;
    }
    if (url.pathname !== "/watch") return null;
    return normalizeVideoId(url.searchParams.get("v") ?? "");
  } catch {
    return null;
  }
}

/** 兼容作品 ID、完整 watch 地址和 `v=...` 形式，统一成作品 ID。 */
export function normalizeVideoId(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes("/watch?")) {
    return videoIdFromHref(trimmed);
  }
  if (trimmed.startsWith("v=")) {
    return normalizeVideoId(trimmed.slice(2));
  }
  return VIDEO_ID.test(trimmed) ? trimmed : null;
}

/** 根据地址后缀判断播放流类型，未知类型交给宿主处理。 */
export function streamKindFromUrl(url: string): StreamKind {
  const path = url.split(/[?#]/)[0]?.toLowerCase() ?? "";
  if (path.endsWith(".m3u8")) return "hls";
  if (path.endsWith(".mp4") || path.endsWith(".m4v")) return "mp4";
  if (path.endsWith(".flv")) return "flv";
  if (path.endsWith(".mpd")) return "dash";
  return "other";
}

/** 详情页标签文本带有 `(2)` 这样的影片计数，展示时去掉。 */
export function stripTrailingCount(value: string): string {
  return value.replace(/[\s\u00a0]*\(\d+\)\s*$/, "").trim();
}

export function firstNumber(value: string): number | null {
  const match = /\d+/.exec(value);
  if (!match) return null;
  const number = Number(match[0]);
  return Number.isFinite(number) ? number : null;
}

/** 从播放页提取的地址可能带 HTML 实体或相对路径，统一规范化。 */
export function normalizeStreamUrl(value: string): string {
  const trimmed = value
    .trim()
    .replace(/&amp;/g, "&")
    .replace(/^['"]|['"]$/g, "");
  if (!trimmed) return "";
  return absolutizeUrl(trimmed);
}

/** 页面 `<title>` / `og:title` 末尾的站点后缀，兜底标题时去掉。 */
export function cleanPageTitle(value: string): string {
  const parts = cleanText(value).split(/\s+-\s+/);
  while (parts.length > 1) {
    const last = (parts[parts.length - 1] ?? "").trim().toLowerCase();
    if (
      last === SITE_HOST.toLowerCase() ||
      last === SITE_TAGLINE.toLowerCase()
    ) {
      parts.pop();
      continue;
    }
    break;
  }
  return parts.join(" - ").trim();
}
