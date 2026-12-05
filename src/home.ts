import type { MediaRow, MediaSummary } from "@plugscape/sdk";
import { HOME_URL } from "./consts.ts";
import { logInfo, logWarn } from "./logger.ts";
import {
  asRows,
  buildRow,
  cardsFromRows,
  type HorizontalCardRow,
  mergeCards,
  type VerticalCardRow,
  verticalCardsFromRows,
} from "./media.ts";
import { loadPage } from "./page.ts";
import { HOME_QUERY } from "./queries.ts";
import { cleanText } from "./util.ts";

interface HomeBlock {
  title?: string | null;
  wrapperClass?: string | null;
  horizontal?: unknown;
  vertical?: unknown;
}

interface HomeRowBuilder {
  title: string;
  horizontal: boolean;
  items: MediaSummary[];
}

function appendRow(rows: MediaRow[], row: HomeRowBuilder | null): void {
  if (!row) return;
  const mapped = buildRow(
    `home-${rows.length + 1}`,
    row.title,
    row.items,
    row.horizontal,
  );
  if (mapped) rows.push(mapped);
}

/**
 * 插件首页：解析站首页带标题的栏目块。
 * 标题链接和卡片容器是 `#home-rows-wrapper` 的兄弟节点，按出现顺序配对。
 */
export async function home(): Promise<{ rows: MediaRow[] }> {
  const started = Date.now();
  const { data } = await loadPage(HOME_URL, HOME_URL, HOME_QUERY);

  const rows: MediaRow[] = [];
  let current: HomeRowBuilder | null = null;

  for (const block of asRows<HomeBlock>(data.blocks)) {
    const title = cleanText(block.title);
    if (title) {
      appendRow(rows, current);
      current = { title, horizontal: true, items: [] };
    }

    const horizontalItems = cardsFromRows(
      asRows<HorizontalCardRow>(block.horizontal),
    );
    const verticalItems = verticalCardsFromRows(
      asRows<VerticalCardRow>(block.vertical),
    );
    const items = mergeCards(horizontalItems, verticalItems);
    if (items.length === 0) continue;

    if (!current) {
      current = {
        title: "",
        horizontal: horizontalItems.length > 0,
        items: [],
      };
    }
    const wrapperClass = cleanText(block.wrapperClass);
    current.horizontal =
      wrapperClass.split(/\s+/).includes("horizontal-row") ||
      horizontalItems.length > 0;
    current.items.push(...items);
  }
  appendRow(rows, current);

  if (rows.length === 0) {
    logWarn("首页未解析到栏目");
    return { rows: [] };
  }

  const items = rows.reduce((total, row) => total + row.items.length, 0);
  logInfo("首页加载完成", {
    rows: rows.length,
    items,
    ms: Date.now() - started,
  });
  return { rows };
}
