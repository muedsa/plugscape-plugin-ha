import {
  type DomQueries,
  type DomResult,
  type DomRow,
  http,
  SourceError,
} from "@plugscape/sdk";
import { assertHttpStatus, buildRequestOptions } from "./http.ts";
import { errorText, logWarn, safeUrl } from "./logger.ts";
import { PAGE_META_QUERY } from "./queries.ts";
import { cleanText } from "./util.ts";

export interface LoadedPage<Q extends DomQueries> {
  data: DomResult<Q> & { meta?: DomRow[] };
  /** 跟随重定向后的地址。 */
  finalUrl: string;
}

type PageResponse<Q extends DomQueries> = {
  status: number;
  finalUrl: string;
  data: (DomResult<Q> & { meta?: DomRow[] }) | null;
};

/** fetchDom 的返回值由运行时按 queries 是否存在选择分支，这里收敛成页面读取使用的形状。 */
async function fetchPage<Q extends DomQueries>(
  url: string,
  referer: string | undefined,
  queries: Q,
): Promise<PageResponse<Q>> {
  const response = await http.fetchDom(url, {
    request: buildRequestOptions({ referer }),
    queries,
  });
  return response as unknown as PageResponse<Q>;
}

function metaText(meta: DomRow | undefined, key: string): string {
  const value = meta?.[key];
  return typeof value === "string" ? value.trim() : "";
}

/** 站点被人机验证拦截时返回的页面标题。 */
const BLOCKED_TITLE = /just a moment|attention required|access denied/i;

/**
 * 请求页面并把 HTML 解析交给宿主原生 DOM。
 * 站点没有登录或验证码流程；遇到 Cloudflare 拦截页时给出可读的网络错误。
 */
export async function loadPage<Q extends DomQueries>(
  url: string,
  referer: string | undefined,
  queries: Q,
): Promise<LoadedPage<Q>> {
  const allQueries = { ...queries, meta: PAGE_META_QUERY.meta };
  let response: PageResponse<Q>;
  try {
    response = await fetchPage(url, referer, allQueries);
  } catch (error) {
    logWarn("页面请求失败", {
      url: safeUrl(url),
      error: errorText(error),
    });
    throw error;
  }

  assertHttpStatus(response.status, url);

  const data = response.data as (DomResult<Q> & { meta?: DomRow[] }) | null;
  if (!data) {
    throw new SourceError("PARSE", "页面解析失败");
  }

  const title = metaText(data.meta?.[0], "title");
  if (BLOCKED_TITLE.test(title)) {
    logWarn("站点返回人机验证页", { url: safeUrl(url) });
    throw new SourceError("NETWORK", "站点要求人机验证，请稍后重试");
  }

  return { data, finalUrl: response.finalUrl };
}

/** 读取第一行指定字段，空值返回空串。 */
export function firstField(rows: unknown, key: string): string {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  const row = rows[0] as Record<string, unknown> | null;
  return cleanText(row?.[key]);
}

/** 读取第一行文本字段，空值返回空串。 */
export function firstText(rows: unknown): string {
  return firstField(rows, "text");
}
