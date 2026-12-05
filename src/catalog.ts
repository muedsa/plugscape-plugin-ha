import {
  type CatalogConfig,
  type CatalogGroup,
  type CatalogOption,
  type CatalogPage,
  SourceError,
} from "@plugscape/sdk";
import { HOME_URL, SEARCH_URL } from "./consts.ts";
import { logError, logInfo } from "./logger.ts";
import {
  asRows,
  cardsFromRows,
  type HorizontalCardRow,
  mergeCards,
  type VerticalCardRow,
  verticalCardsFromRows,
} from "./media.ts";
import { loadPage } from "./page.ts";
import { parsePaging } from "./paging.ts";
import { CATALOG_CONFIG_QUERY, SEARCH_QUERY } from "./queries.ts";
import { cleanText } from "./util.ts";

/** 标签筛选组的键前缀，宿主把组内选中的值原样回传。 */
export const TAG_OPTION_PREFIX = "tags-";
const GENRE_KEY = "genre";
/** 筛选组显示文案同样编码存放，避免站点文案以明文出现在仓库里。 */
const GENRE_TITLE = DECODE("57G75Z6L");
const ALL_GENRE = DECODE("5YWo6YOo");

interface GenreRow {
  name?: string | null;
  value?: string | null;
}

interface TagItemRow {
  heading?: string | null;
  value?: string | null;
  label?: string | null;
}

function parseCursor(cursor: string | undefined): number {
  const page = Number(cursor ?? "1");
  return Number.isInteger(page) && page > 0 ? page : 1;
}

function genreGroup(rows: readonly GenreRow[]): CatalogGroup | null {
  const seen = new Set<string>();
  const options: CatalogOption[] = [];
  for (const row of rows) {
    const value = cleanText(row.value);
    if (!value || seen.has(value)) continue;
    seen.add(value);
    const label = cleanText(row.name) || value;
    options.push({
      label,
      value,
      ...(value === ALL_GENRE ? { selected: true } : {}),
    });
  }
  if (options.length === 0) return null;
  if (!options.some((option) => option.selected)) {
    options[0] = { ...options[0], selected: true };
  }
  return {
    key: GENRE_KEY,
    title: GENRE_TITLE,
    required: true,
    options,
  };
}

function tagGroups(rows: readonly TagItemRow[]): CatalogGroup[] {
  const groups: CatalogGroup[] = [];
  const usedKeys = new Set<string>();
  let title = "";
  let options: CatalogOption[] = [];
  let seen: Set<string> | null = null;

  const flush = () => {
    if (!title || !seen || options.length === 0) {
      title = "";
      options = [];
      seen = null;
      return;
    }
    const base = `${TAG_OPTION_PREFIX}${title}`;
    let key = base;
    let suffix = 2;
    while (usedKeys.has(key)) {
      key = `${base}-${suffix}`;
      suffix += 1;
    }
    usedKeys.add(key);
    groups.push({ key, title, multiple: true, options });
    title = "";
    options = [];
    seen = null;
  };

  for (const row of rows) {
    const value = cleanText(row.value);
    if (!value) {
      const heading = cleanText(row.heading);
      if (heading) {
        flush();
        title = heading;
        options = [];
        seen = new Set<string>();
      }
      continue;
    }
    if (!seen) continue;
    if (seen.has(value)) continue;
    seen.add(value);
    options.push({
      label: cleanText(row.label) || cleanText(row.heading) || value,
      value,
    });
  }
  flush();
  return groups;
}

/** 从搜索页的弹窗读取类型和标签筛选组。 */
export async function catalogConfig(): Promise<CatalogConfig> {
  const started = Date.now();
  const { data } = await loadPage(SEARCH_URL, HOME_URL, CATALOG_CONFIG_QUERY);

  const groups: CatalogGroup[] = [];
  const genre = genreGroup(asRows<GenreRow>(data.genres));
  if (genre) groups.push(genre);
  groups.push(...tagGroups(asRows<TagItemRow>(data.tagItems)));

  if (groups.length === 0) {
    logError("搜索页没有解析到筛选配置");
    throw new SourceError("PARSE", "获取筛选配置失败");
  }

  logInfo("目录配置加载完成", {
    groups: groups.length,
    genres: genre?.options.length ?? 0,
    tags: groups.reduce(
      (total, group) =>
        total +
        (group.key.startsWith(TAG_OPTION_PREFIX) ? group.options.length : 0),
      0,
    ),
    ms: Date.now() - started,
  });
  return { groups };
}

/** 按类型和标签加载目录，游标是页码。 */
export async function catalog(
  selection: Record<string, string[]>,
  cursor?: string,
): Promise<CatalogPage> {
  const started = Date.now();
  const chosen = selection ?? {};
  const page = parseCursor(cursor);
  const genre = cleanText(chosen[GENRE_KEY]?.[0]);

  const tags: string[] = [];
  const seen = new Set<string>();
  for (const [key, values] of Object.entries(chosen)) {
    if (!key.startsWith(TAG_OPTION_PREFIX) || !Array.isArray(values)) continue;
    for (const value of values) {
      const tag = cleanText(value);
      if (!tag || seen.has(tag)) continue;
      seen.add(tag);
      tags.push(tag);
    }
  }

  const url = new URL(SEARCH_URL);
  url.searchParams.set("query", "");
  url.searchParams.set("page", String(page));
  if (genre) url.searchParams.set(GENRE_KEY, genre);
  for (const tag of tags) {
    url.searchParams.append("tags[]", tag);
  }

  const { data } = await loadPage(url.href, HOME_URL, SEARCH_QUERY);
  const items = mergeCards(
    cardsFromRows(asRows<HorizontalCardRow>(data.horizontal)),
    verticalCardsFromRows(asRows<VerticalCardRow>(data.vertical)),
  );
  const paging = parsePaging(data, page);
  const next = paging.next === null ? null : String(paging.next);

  logInfo("目录加载完成", {
    genre: genre || "none",
    tags: tags.length,
    page,
    items: items.length,
    next,
    ms: Date.now() - started,
  });
  return { items, next };
}
