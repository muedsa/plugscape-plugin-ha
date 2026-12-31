import {
  type Episode,
  type MediaDetail,
  type MediaRow,
  type PlaySource,
  SourceError,
} from "@plugscape/sdk";
import { CARD_ASPECT, HOME_URL, IMAGE_HEADERS, WATCH_URL } from "./consts.ts";
import { logError, logInfo } from "./logger.ts";
import {
  asRows,
  buildRow,
  cardsFromRows,
  type HorizontalCardRow,
  mergeCards,
  type TextRow,
  type VerticalCardRow,
  verticalCardsFromRows,
} from "./media.ts";
import { firstField, firstText, loadPage } from "./page.ts";
import { DETAIL_QUERY } from "./queries.ts";
import {
  absolutizeUrl,
  cleanPageTitle,
  cleanText,
  normalizeStreamUrl,
  normalizeVideoId,
  stripTrailingCount,
} from "./util.ts";

interface PlayerRow {
  poster?: string | null;
  src?: string | null;
  sources?: unknown;
}

interface SourceRow {
  src?: string | null;
  size?: string | null;
}

interface ScriptRow {
  html?: string | null;
}

/** 播放页的内嵌脚本里仍然可能出现 const source = '...' 这种旧写法。 */
const SOURCE_SCRIPT = /const\s+source\s*=\s*['"]([^'"]+)['"]/;

/**
 * 从播放器节点选最高画质：优先 `<source size>`，其次 `<video src>`，
 * 最后回退到脚本里的 `const source`。
 */
export function parseStreamUrl(
  player: PlayerRow,
  scripts: readonly ScriptRow[],
): string | null {
  let best: { url: string; size: number } | null = null;
  for (const source of asRows<SourceRow>(player.sources)) {
    const url = cleanText(source.src);
    if (!url) continue;
    const size = Number.parseInt(cleanText(source.size), 10);
    const normalized = normalizeStreamUrl(url);
    if (!normalized) continue;
    const candidateSize = Number.isFinite(size) ? size : 0;
    if (!best || candidateSize > best.size) {
      best = { url: normalized, size: candidateSize };
    }
  }
  if (best) return best.url;

  const videoSrc = normalizeStreamUrl(cleanText(player.src));
  if (videoSrc) return videoSrc;

  const scriptHtml = scripts
    .map((script) => String(script.html ?? ""))
    .join("\n");
  const match = SOURCE_SCRIPT.exec(scriptHtml);
  if (match) {
    return normalizeStreamUrl(match[1] ?? "") || null;
  }
  return null;
}

function parseTags(rows: readonly TextRow[]): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const tag = stripTrailingCount(
      cleanText(row.text).replace(/^[#＃]+\s*/, ""),
    );
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags;
}

function relatedCards(data: {
  related?: unknown;
  legacyRelated?: unknown;
  legacyRelatedCards?: unknown;
}): MediaRow | null {
  const current = cardsFromRows(asRows<HorizontalCardRow>(data.related));
  if (current.length > 0) {
    return buildRow("detail-related", "相关影片", current, true);
  }
  const legacyCards = verticalCardsFromRows(
    asRows<VerticalCardRow>(data.legacyRelatedCards),
  );
  const legacyMobile = verticalCardsFromRows(
    asRows<VerticalCardRow>(data.legacyRelated),
  );
  const items = mergeCards(legacyCards, legacyMobile);
  return buildRow("detail-related", "相关影片", items, false);
}

/** 解析作品详情、作者、标签、相关影片和播放地址。 */
export async function getDetail(id: string): Promise<MediaDetail> {
  const started = Date.now();
  const mediaId = normalizeVideoId(id);
  if (!mediaId) {
    throw new SourceError("NOT_FOUND", "不支持的作品地址");
  }

  const watchUrl = `${WATCH_URL}?v=${encodeURIComponent(mediaId)}`;
  const { data } = await loadPage(watchUrl, HOME_URL, DETAIL_QUERY);

  const player = asRows<PlayerRow>(data.player)[0];
  if (!player) {
    logError("详情页缺少播放器", { videoId: mediaId });
    throw new SourceError("PARSE", "获取视频详情失败");
  }

  const mainTitle = cleanText(firstText(data.mainTitle));
  const fallbackTitle = cleanPageTitle(
    firstField(data.ogTitle, "content") || firstText(data.metaTitle),
  );
  const title = mainTitle || fallbackTitle;
  if (!title) {
    logError("详情页缺少标题", { videoId: mediaId });
    throw new SourceError("PARSE", "获取视频标题失败");
  }

  const streamUrl = parseStreamUrl(player, asRows<ScriptRow>(data.scripts));
  if (!streamUrl) {
    logError("详情页没有播放地址", { videoId: mediaId });
    throw new SourceError("PARSE", "获取播放地址失败");
  }

  const poster = absolutizeUrl(cleanText(player.poster));
  const description = cleanText(firstText(data.description));
  const artist = cleanText(firstText(data.artist));
  const tags = parseTags(asRows<TextRow>(data.tags));
  const related = relatedCards(data);

  const episode: Episode = {
    id: mediaId,
    title: "播放",
    extras: {
      videoId: mediaId,
      streamUrl,
      referer: watchUrl,
    },
  };
  const playSource: PlaySource = {
    id: "ha",
    name: "HA",
    episodes: [episode],
  };

  const detail: MediaDetail = {
    id: mediaId,
    title,
    ...(poster
      ? {
          cover: {
            url: poster,
            aspect: CARD_ASPECT,
            headers: IMAGE_HEADERS,
          },
          backdrop: {
            url: poster,
            aspect: CARD_ASPECT,
            headers: IMAGE_HEADERS,
          },
        }
      : {}),
    ...(description ? { description } : {}),
    ...(tags.length > 0 ? { tags } : {}),
    ...(artist ? { status: artist } : {}),
    playSources: [playSource],
    ...(related ? { rows: [related] } : {}),
    extras: { videoId: mediaId },
  };

  logInfo("详情加载完成", {
    videoId: mediaId,
    lines: 1,
    episodes: 1,
    tags: tags.length,
    rows: related ? 1 : 0,
    ms: Date.now() - started,
  });
  return detail;
}
