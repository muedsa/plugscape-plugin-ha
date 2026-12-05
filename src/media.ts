import type { MediaRow, MediaSummary } from "@plugscape/sdk";
import { CARD_ASPECT, IMAGE_HEADERS, POSTER_ASPECT } from "./consts.ts";
import { absolutizeUrl, cleanText, videoIdFromHref } from "./util.ts";

/** 横向卡片查询结果。 */
export interface HorizontalCardRow {
  href?: string | null;
  title?: string | null;
  subtitle?: string | null;
  cover?: string | null;
}

/** 竖向卡片查询结果。 */
export interface VerticalCardRow {
  href?: string | null;
  title?: string | null;
  subtitle?: string | null;
  cover?: string | null;
}

/** 查询返回的任意字段列表。 */
export interface TextRow {
  text?: string | null;
}

/** 把查询返回的 null 或非数组值统一成数组。 */
export function asRows<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function summaryFromRow(
  row: HorizontalCardRow | VerticalCardRow,
  aspect: number,
): MediaSummary | null {
  const id = videoIdFromHref(cleanText(row.href));
  const title = cleanText(row.title);
  if (!id || !title) return null;

  const coverUrl = cleanText(row.cover);
  const subtitle = cleanText(row.subtitle);
  return {
    id,
    title,
    ...(subtitle ? { subtitle } : {}),
    ...(coverUrl
      ? {
          cover: {
            url: absolutizeUrl(coverUrl),
            aspect,
            headers: IMAGE_HEADERS,
          },
        }
      : {}),
  };
}

/** 把卡片查询结果映射成宿主卡片，按作品 ID 去重。 */
export function cardsFromRows(
  rows: readonly HorizontalCardRow[],
): MediaSummary[] {
  const cards: MediaSummary[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const card = summaryFromRow(row, CARD_ASPECT);
    if (!card || seen.has(card.id)) continue;
    seen.add(card.id);
    cards.push(card);
  }
  return cards;
}

/** 竖向卡片映射，封面使用 9:16。 */
export function verticalCardsFromRows(
  rows: readonly VerticalCardRow[],
): MediaSummary[] {
  const cards: MediaSummary[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const card = summaryFromRow(row, POSTER_ASPECT);
    if (!card || seen.has(card.id)) continue;
    seen.add(card.id);
    cards.push(card);
  }
  return cards;
}

/** 合并两类卡片并按 ID 去重，保留首次出现的顺序。 */
export function mergeCards(
  ...groups: readonly MediaSummary[][]
): MediaSummary[] {
  const cards: MediaSummary[] = [];
  const seen = new Set<string>();
  for (const group of groups) {
    for (const card of group) {
      if (seen.has(card.id)) continue;
      seen.add(card.id);
      cards.push(card);
    }
  }
  return cards;
}

/** 组装一行；没有标题或卡片时返回 null。 */
export function buildRow(
  id: string,
  title: string,
  items: MediaSummary[],
  horizontal: boolean,
): MediaRow | null {
  const cleanTitle = cleanText(title);
  if (!cleanTitle || items.length === 0) return null;
  return {
    id,
    title: cleanTitle,
    layout: horizontal ? "wide" : "poster",
    aspect: horizontal ? CARD_ASPECT : POSTER_ASPECT,
    items,
  };
}
