import { asRows, type TextRow } from "./media.ts";
import { cleanText, firstNumber } from "./util.ts";

export interface PagingRows {
  activePage?: unknown;
  pageItems?: unknown;
}

export interface PagingResult {
  /** 当前页，分页条缺失时使用请求页。 */
  page: number;
  /** 下一页页码；已经是末页或没有分页条时为 null。 */
  next: number | null;
}

/** 从原生分页条读取当前页和下一页。数字项中的最大值视为末页。 */
export function parsePaging(
  data: PagingRows,
  requestedPage: number,
): PagingResult {
  const activeRow = asRows<TextRow>(data.activePage)[0];
  const page = firstNumber(cleanText(activeRow?.text)) ?? requestedPage;

  let maxPage = 0;
  for (const row of asRows<TextRow>(data.pageItems)) {
    const value = firstNumber(cleanText(row.text));
    if (value !== null && value > maxPage) {
      maxPage = value;
    }
  }

  return {
    page,
    next: maxPage > page ? page + 1 : null,
  };
}
