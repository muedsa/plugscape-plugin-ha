import { SourceError } from "@plugscape/sdk";
import { CHROME_USER_AGENT, REQUEST_TIMEOUT_MS, SEC_CH_UA } from "./consts.ts";
import { logWarn, safeUrl } from "./logger.ts";

export interface RequestOptions {
  referer?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

function buildHeaders(options: RequestOptions): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": CHROME_USER_AGENT,
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    "Cache-Control": "no-cache",
    Pragma: "no-cache",
    Priority: "u=0, i",
    "Sec-Ch-Ua": SEC_CH_UA,
    "Sec-Ch-Ua-Platform": '"Windows"',
    "Upgrade-Insecure-Requests": "1",
    ...options.headers,
  };
  if (options.referer) {
    headers.Referer = options.referer;
  }
  return headers;
}

/** 生成页面请求共用的请求参数。 */
export function buildRequestOptions(options: RequestOptions = {}): {
  headers: Record<string, string>;
  timeoutMs: number;
} {
  return {
    headers: buildHeaders(options),
    timeoutMs: options.timeoutMs ?? REQUEST_TIMEOUT_MS,
  };
}

/** 非 2xx 状态写入日志并抛出 NETWORK 错误。 */
export function assertHttpStatus(status: number, url: string): void {
  if (status >= 200 && status < 300) return;
  logWarn("请求返回异常状态", {
    status,
    url: safeUrl(url),
  });
  throw new SourceError(
    "NETWORK",
    `请求失败[status:${status}]：${safeUrl(url)}`,
  );
}
