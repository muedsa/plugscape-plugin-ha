import type { SearchOptions, SearchResult } from "@plugscape/sdk";
import { HOME_URL, SEARCH_URL } from "./consts.ts";
import { logInfo } from "./logger.ts";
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
import { SEARCH_QUERY } from "./queries.ts";

function normalizePage(page: number | undefined): number {
  return Number.isInteger(page) && (page ?? 0) > 0 ? (page as number) : 1;
}

/** 关键词搜索，支持站点分页。空关键词直接返回空结果。 */
export async function search(
  query: string,
  options?: SearchOptions,
): Promise<SearchResult> {
  const started = Date.now();
  const keyword = query.trim();
  if (!keyword) {
    return { items: [], hasMore: false, title: "搜索结果" };
  }

  const page = normalizePage(options?.page);
  const url = new URL(SEARCH_URL);
  url.searchParams.set("query", keyword);
  url.searchParams.set("page", String(page));

  const { data } = await loadPage(url.href, HOME_URL, SEARCH_QUERY);
  const items = mergeCards(
    cardsFromRows(asRows<HorizontalCardRow>(data.horizontal)),
    verticalCardsFromRows(asRows<VerticalCardRow>(data.vertical)),
  );
  const paging = parsePaging(data, page);

  const result: SearchResult = {
    items,
    hasMore: paging.next !== null,
    title: "搜索结果",
    layout: "wide",
  };
  logInfo("搜索完成", {
    keywordLength: keyword.length,
    page,
    items: result.items.length,
    hasMore: result.hasMore,
    ms: Date.now() - started,
  });
  return result;
}
