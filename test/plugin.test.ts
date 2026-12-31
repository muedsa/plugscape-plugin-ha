import assert from "node:assert/strict";
import {
  type CatalogConfig,
  type CatalogPage,
  type MediaDetail,
  type MediaRow,
  type PlaybackDescriptor,
  type SearchResult,
  SourceError,
} from "@plugscape/sdk";
import type { MockRequest, MockResponse } from "@plugscape/testing";
import { describe, test } from "vitest";
import {
  CHROME_USER_AGENT,
  SITE_HOST,
  SITE_TAGLINE,
  SITE_URL,
  WATCH_URL,
} from "../src/consts.ts";
import { parseStreamUrl } from "../src/detail.ts";
import source from "../src/index.ts";
import { parsePaging } from "../src/paging.ts";
import { cleanPageTitle } from "../src/util.ts";
import { createTestHost } from "./dom.ts";
import {
  BLOCKED_HTML,
  CATALOG_CONFIG_HTML,
  CATALOG_HTML,
  DETAIL_HTML,
  DETAIL_LAZY_HTML,
  DETAIL_META_TITLE_HTML,
  DETAIL_NO_PLAYER_HTML,
  DETAIL_NO_SOURCE_HTML,
  DETAIL_SCRIPT_HTML,
  DETAIL_SHIFTED_HTML,
  HOME_HTML,
  SEARCH_HTML,
  SEARCH_PAGE2_HTML,
} from "./fixtures.ts";

type Route = MockResponse | ((request: MockRequest) => MockResponse);

function handler(routes: Record<string, Route>) {
  return (request: MockRequest): MockResponse => {
    const route =
      routes[`${request.method} ${request.url}`] ?? routes[request.url];
    if (!route) return { status: 404, text: "not found" };
    return typeof route === "function" ? route(request) : route;
  };
}

function searchUrl(keyword: string, page = 1): string {
  const url = new URL(`${SITE_URL}/search`);
  url.searchParams.set("query", keyword);
  url.searchParams.set("page", String(page));
  return url.href;
}

function catalogUrl(
  genre: string | null,
  tags: readonly string[],
  page: number,
): string {
  const url = new URL(`${SITE_URL}/search`);
  url.searchParams.set("query", "");
  url.searchParams.set("page", String(page));
  if (genre) url.searchParams.set("genre", genre);
  for (const tag of tags) url.searchParams.append("tags[]", tag);
  return url.href;
}

async function captureError(
  action: () => Promise<unknown>,
): Promise<SourceError> {
  try {
    await action();
  } catch (error) {
    assert.ok(
      error instanceof SourceError,
      `期望 SourceError，实际为 ${String(error)}`,
    );
    return error;
  }
  throw new Error("期望抛出错误，但调用成功");
}

describe("首页", () => {
  test("home 解析横向、竖向栏目并过滤广告与重复卡片", async () => {
    const host = createTestHost({
      http: handler({ [`${SITE_URL}/`]: { text: HOME_HTML } }),
    });
    try {
      const result = await host.call<{ rows: MediaRow[] }>(source, "home");
      assert.equal(result.rows.length, 3);
      assert.deepEqual(
        result.rows.map((row) => row.title),
        ["栏目一", "栏目二", "栏目三"],
      );

      const first = result.rows[0];
      assert.equal(first.layout, "wide");
      assert.equal(first.aspect, 16 / 9);
      assert.equal(first.items.length, 2);
      assert.equal(first.items[0].id, "409202");
      assert.equal(first.items[0].subtitle, "作者甲 • 4分鐘前");
      assert.equal(
        first.items[0].cover?.url,
        "https://cdn.example/thumb/409202.jpg",
      );
      assert.equal(first.items[1].cover?.url, `${SITE_URL}/image/relative.jpg`);

      const vertical = result.rows[2];
      assert.equal(vertical.layout, "poster");
      assert.equal(vertical.aspect, 9 / 16);
      assert.deepEqual(
        vertical.items.map((item) => item.id),
        ["3001", "3002"],
      );

      assert.ok(
        host.log.entries.some((entry) =>
          entry.message.startsWith("插件初始化完成"),
        ),
      );
      assert.ok(
        host.log.entries.some((entry) =>
          entry.message.startsWith("首页加载完成"),
        ),
      );
    } finally {
      host.restore();
    }
  });
});

describe("搜索", () => {
  test("search 解析卡片、分页和请求参数", async () => {
    const host = createTestHost({
      http: handler({
        [searchUrl("关键词", 1)]: { text: SEARCH_HTML },
        [searchUrl("关键词", 2)]: { text: SEARCH_PAGE2_HTML },
      }),
    });
    try {
      const first = await host.call<SearchResult>(source, "search", [
        " 关键词 ",
      ]);
      assert.equal(first.items.length, 2);
      assert.equal(first.hasMore, true);
      assert.equal(first.title, "搜索结果");
      assert.equal(first.layout, "wide");
      assert.equal(first.items[0].id, "409202");
      assert.equal(
        first.items[0].cover?.url,
        "https://cdn.example/thumb/409202.jpg",
      );

      const request = host.http.requests[0];
      assert.equal(request?.url, searchUrl("关键词", 1));
      assert.equal(request?.headers["User-Agent"], CHROME_USER_AGENT);

      const second = await host.call<SearchResult>(source, "search", [
        "关键词",
        { page: 2 },
      ]);
      assert.equal(second.items.length, 1);
      assert.equal(second.hasMore, true);
      assert.equal(host.http.requests.at(-1)?.url, searchUrl("关键词", 2));
    } finally {
      host.restore();
    }
  });

  test("空关键词不请求站点，非法页码按第一页处理", async () => {
    const firstPage = searchUrl("关键词", 1);
    const host = createTestHost({
      http: handler({ [firstPage]: { text: SEARCH_HTML } }),
    });
    try {
      const empty = await host.call<SearchResult>(source, "search", ["   "]);
      assert.deepEqual(empty, {
        items: [],
        hasMore: false,
        title: "搜索结果",
      });
      assert.equal(host.http.requests.length, 0);

      await host.call<SearchResult>(source, "search", ["关键词", { page: 0 }]);
      assert.equal(host.http.requests.length, 1);
      assert.equal(host.http.requests[0]?.url, firstPage);
    } finally {
      host.restore();
    }
  });

  test("站点 500 时返回 NETWORK 错误且日志不含关键词", async () => {
    const url = searchUrl("秘密", 1);
    const host = createTestHost({
      http: handler({ [url]: { status: 500, text: "boom" } }),
    });
    try {
      const error = await captureError(() =>
        host.call(source, "search", ["秘密"]),
      );
      assert.equal(error.code, "NETWORK");
      assert.match(error.message, /status:500/);
      assert.equal(error.message.includes("query"), false);

      const text = host.log.entries.map((entry) => entry.message).join("\n");
      assert.ok(text.includes("请求返回异常状态"));
      assert.equal(text.includes("query="), false);
      assert.equal(text.includes("%E7%A7%98%E5%AF%86"), false);
    } finally {
      host.restore();
    }
  });

  test("人机验证页转为可读的网络错误", async () => {
    const host = createTestHost({
      http: handler({ [searchUrl("关键词", 1)]: { text: BLOCKED_HTML } }),
    });
    try {
      const error = await captureError(() =>
        host.call(source, "search", ["关键词"]),
      );
      assert.equal(error.code, "NETWORK");
      assert.match(error.message, /人机验证/);
    } finally {
      host.restore();
    }
  });
});

describe("目录", () => {
  test("catalogConfig 读取类型与标签，值使用站点 data-value", async () => {
    const host = createTestHost({
      http: handler({ [`${SITE_URL}/search`]: { text: CATALOG_CONFIG_HTML } }),
    });
    try {
      const config = await host.call<CatalogConfig>(source, "catalogConfig");
      assert.deepEqual(
        config.groups.map((group) => group.key),
        ["genre", "tags-分组甲", "tags-分组乙"],
      );

      const genre = config.groups[0];
      assert.equal(genre.required, true);
      assert.deepEqual(
        genre.options.map((option) => option.value),
        ["全部", "分类甲", "分类乙"],
      );
      assert.deepEqual(
        genre.options.map((option) => option.label),
        ["全部", "分类甲", "分类乙"],
      );
      assert.equal(genre.options[0].selected, true);

      const attributes = config.groups[1];
      assert.equal(attributes.multiple, true);
      assert.deepEqual(
        attributes.options.map((option) => [option.label, option.value]),
        [
          ["标签甲显示", "标签甲"],
          ["标签乙显示", "标签乙"],
        ],
      );
      const relation = config.groups[2];
      assert.deepEqual(
        relation.options.map((option) => option.value),
        ["标签丙"],
      );
    } finally {
      host.restore();
    }
  });

  test("catalogConfig 缺少筛选弹窗时报 PARSE", async () => {
    const host = createTestHost({
      http: handler({ [`${SITE_URL}/search`]: { text: HOME_HTML } }),
    });
    try {
      const error = await captureError(() =>
        host.call(source, "catalogConfig"),
      );
      assert.equal(error.code, "PARSE");
    } finally {
      host.restore();
    }
  });

  test("catalog 传递类型、标签和游标", async () => {
    const expectedUrl = catalogUrl("分类甲", ["标签甲", "标签丙"], 2);
    const host = createTestHost({
      http: handler({ [expectedUrl]: { text: CATALOG_HTML } }),
    });
    try {
      const page = await host.call<CatalogPage>(source, "catalog", [
        {
          genre: ["分类甲"],
          "tags-分组甲": ["标签甲"],
          "tags-分组乙": ["标签丙", "标签甲"],
        },
        "2",
      ]);
      assert.equal(page.items.length, 2);
      assert.deepEqual(
        page.items.map((item) => item.id),
        ["406899", "406900"],
      );
      assert.equal(page.next, "3");

      const request = host.http.requests[0];
      assert.equal(request?.url, expectedUrl);
      const params = new URL(request?.url ?? "").searchParams;
      assert.equal(params.get("query"), "");
      assert.equal(params.get("page"), "2");
      assert.equal(params.get("genre"), "分类甲");
      assert.deepEqual(params.getAll("tags[]"), ["标签甲", "标签丙"]);
    } finally {
      host.restore();
    }
  });

  test("catalog 非法游标按第一页处理", async () => {
    const expectedUrl = catalogUrl(null, [], 1);
    const host = createTestHost({
      http: handler({ [expectedUrl]: { text: CATALOG_HTML } }),
    });
    try {
      const page = await host.call<CatalogPage>(source, "catalog", [{}, "abc"]);
      assert.equal(page.items.length, 2);
      assert.equal(host.http.requests[0]?.url, expectedUrl);
    } finally {
      host.restore();
    }
  });
});

describe("详情与取流", () => {
  test("getDetail 解析标题、作者、标签、相关影片和最高画质", async () => {
    const watchUrl = `${WATCH_URL}?v=409202`;
    const host = createTestHost({
      http: handler({ [watchUrl]: { text: DETAIL_HTML } }),
    });
    try {
      const detail = await host.call<MediaDetail>(source, "getDetail", [
        "409202",
      ]);
      assert.equal(detail.id, "409202");
      assert.equal(detail.title, "示例作品甲 第一话 [示例]");
      assert.equal(detail.status, "作者甲");
      assert.deepEqual(detail.tags, ["标签甲", "标签乙"]);
      assert.match(detail.description ?? "", /示例作品甲的简介/);
      assert.equal(detail.cover?.url, "https://cdn.example/thumb/409202h.jpg");
      assert.equal(detail.backdrop?.url, detail.cover?.url);

      assert.equal(detail.playSources?.length, 1);
      const line = detail.playSources?.[0];
      assert.equal(line?.name, "HA");
      assert.equal(line?.episodes.length, 1);
      const episode = line?.episodes[0];
      assert.equal(episode?.id, "409202");
      assert.equal(episode?.title, "播放");
      assert.equal(
        episode?.extras?.streamUrl,
        "https://media.example/409202-720p.mp4?secure=high",
      );
      assert.equal(episode?.extras?.referer, watchUrl);

      assert.equal(detail.rows?.length, 1);
      assert.equal(detail.rows?.[0].title, "相关影片");
      assert.equal(detail.rows?.[0].layout, "poster");
      assert.deepEqual(
        detail.rows?.[0].items.map((item) => item.id),
        ["38068", "5001"],
      );
      assert.equal(detail.extras?.videoId, "409202");

      assert.equal(host.http.requests[0]?.url, watchUrl);
    } finally {
      host.restore();
    }
  });

  test("描述面板子节点顺序变化时仍取页面主标题", async () => {
    const watchUrl = `${WATCH_URL}?v=1194`;
    const host = createTestHost({
      http: handler({ [watchUrl]: { text: DETAIL_SHIFTED_HTML } }),
    });
    try {
      const detail = await host.call<MediaDetail>(source, "getDetail", [
        "1194",
      ]);
      assert.equal(detail.title, "示例作品乙 第二话");
      assert.equal(detail.status, "作者乙");
      assert.match(detail.description ?? "", /示例作品乙的简介/);
    } finally {
      host.restore();
    }
  });

  test("主标题缺失时用 og:title 兜底并去掉站点后缀", async () => {
    const watchUrl = `${WATCH_URL}?v=44`;
    const host = createTestHost({
      http: handler({ [watchUrl]: { text: DETAIL_META_TITLE_HTML } }),
    });
    try {
      const detail = await host.call<MediaDetail>(source, "getDetail", ["44"]);
      assert.equal(detail.title, "Fallback Title");
      assert.equal(detail.description, "简介");
    } finally {
      host.restore();
    }
  });

  test("getDetail 支持 data-src 播放源、横向相关推荐与带井号标签", async () => {
    const watchUrl = `${WATCH_URL}?v=700`;
    const host = createTestHost({
      http: handler({ [watchUrl]: { text: DETAIL_LAZY_HTML } }),
    });
    try {
      const detail = await host.call<MediaDetail>(source, "getDetail", ["700"]);
      assert.equal(detail.id, "700");
      assert.equal(detail.title, "示例作品丙 第三话");
      assert.equal(detail.status, "作者丙");
      assert.equal(detail.description, "示例作品丙的简介。");
      assert.deepEqual(detail.tags, ["标签丙", "标签丁"]);
      assert.equal(detail.cover?.url, "https://cdn.example/thumb/700h.jpg");

      const episode = detail.playSources?.[0]?.episodes[0];
      assert.equal(
        episode?.extras?.streamUrl,
        "https://media.example/700-1080p.mp4?secure=high",
      );

      assert.equal(detail.rows?.length, 1);
      const row = detail.rows?.[0];
      assert.equal(row?.layout, "wide");
      assert.equal(row?.aspect, 16 / 9);
      assert.deepEqual(
        row?.items.map((item) => item.id),
        ["8001", "8002"],
      );
      assert.equal(row?.items[0]?.title, "新版相关作品甲");
      assert.equal(row?.items[0]?.subtitle, "作者甲 • 1年前");
      assert.equal(
        row?.items[0]?.cover?.url,
        "https://img.example/cover/8001.jpg",
      );
      assert.equal(row?.items[0]?.cover?.aspect, 16 / 9);
    } finally {
      host.restore();
    }
  });

  test("getDetail 接受完整 watch 地址", async () => {
    const watchUrl = `${WATCH_URL}?v=409202`;
    const host = createTestHost({
      http: handler({ [watchUrl]: { text: DETAIL_HTML } }),
    });
    try {
      const detail = await host.call<MediaDetail>(source, "getDetail", [
        watchUrl,
      ]);
      assert.equal(detail.id, "409202");
    } finally {
      host.restore();
    }
  });

  test("旧页面使用脚本中的 const source 取流", async () => {
    const watchUrl = `${WATCH_URL}?v=42`;
    const host = createTestHost({
      http: handler({ [watchUrl]: { text: DETAIL_SCRIPT_HTML } }),
    });
    try {
      const detail = await host.call<MediaDetail>(source, "getDetail", ["42"]);
      assert.equal(detail.title, "脚本取流作品");
      const episode = detail.playSources?.[0]?.episodes[0];
      assert.equal(
        episode?.extras?.streamUrl,
        "https://media.example/script/index.m3u8",
      );
      const playback = await host.call<PlaybackDescriptor>(
        source,
        "resolvePlay",
        [episode],
      );
      assert.equal(playback.kind, "hls");
    } finally {
      host.restore();
    }
  });

  test("非法作品 ID 返回 NOT_FOUND", async () => {
    const host = createTestHost({ http: handler({}) });
    try {
      const error = await captureError(() =>
        host.call(source, "getDetail", ["not-an-id!"]),
      );
      assert.equal(error.code, "NOT_FOUND");
      assert.equal(host.http.requests.length, 0);
    } finally {
      host.restore();
    }
  });

  test("缺少播放器或播放地址时返回 PARSE", async () => {
    const host = createTestHost({
      http: handler({
        [`${WATCH_URL}?v=1`]: { text: DETAIL_NO_PLAYER_HTML },
        [`${WATCH_URL}?v=2`]: { text: DETAIL_NO_SOURCE_HTML },
      }),
    });
    try {
      const noPlayer = await captureError(() =>
        host.call(source, "getDetail", ["1"]),
      );
      assert.equal(noPlayer.code, "PARSE");
      const noSource = await captureError(() =>
        host.call(source, "getDetail", ["2"]),
      );
      assert.equal(noSource.code, "PARSE");
      assert.match(noSource.message, /播放地址/);
    } finally {
      host.restore();
    }
  });

  test("resolvePlay 返回地址、类型和请求头", async () => {
    const host = createTestHost({ http: handler({}) });
    try {
      const playback = await host.call<PlaybackDescriptor>(
        source,
        "resolvePlay",
        [
          {
            id: "409202",
            title: "播放",
            extras: {
              streamUrl: "https://media.example/409202-720p.mp4?secure=high",
              referer: `${WATCH_URL}?v=409202`,
            },
          },
        ],
      );
      assert.equal(playback.kind, "mp4");
      assert.equal(
        playback.url,
        "https://media.example/409202-720p.mp4?secure=high",
      );
      assert.equal(playback.headers?.Referer, `${WATCH_URL}?v=409202`);
      assert.equal(playback.headers?.["User-Agent"], CHROME_USER_AGENT);

      const error = await captureError(() =>
        host.call(source, "resolvePlay", [{ id: "empty", title: "播放" }]),
      );
      assert.equal(error.code, "NOT_FOUND");
    } finally {
      host.restore();
    }
  });
});

describe("解析工具", () => {
  test("parsePaging 读取当前页和下一页", () => {
    assert.deepEqual(
      parsePaging(
        {
          activePage: [{ text: "1" }],
          pageItems: [{ text: "1" }, { text: "2" }, { text: "392" }],
        },
        1,
      ),
      { page: 1, next: 2 },
    );
    assert.deepEqual(
      parsePaging(
        {
          activePage: [{ text: "392" }],
          pageItems: [{ text: "1" }, { text: "392" }],
        },
        392,
      ),
      { page: 392, next: null },
    );
    assert.deepEqual(parsePaging({}, 7), { page: 7, next: null });
    assert.deepEqual(parsePaging({ activePage: [{ text: "..." }] }, 3), {
      page: 3,
      next: null,
    });
  });

  test("cleanPageTitle 去掉站点标题后缀", () => {
    assert.equal(cleanPageTitle(`标题 - ${SITE_HOST}`), "标题");
    assert.equal(
      cleanPageTitle(`标题 - ${SITE_TAGLINE} - ${SITE_HOST}`),
      "标题",
    );
    assert.equal(cleanPageTitle("标题 - 副标题"), "标题 - 副标题");
  });

  test("parseStreamUrl 选择 size 最大的 source", () => {
    assert.equal(
      parseStreamUrl(
        {
          sources: [
            { src: "https://media.example/480.mp4", size: "480" },
            { src: "https://media.example/1080.mp4", size: "1080" },
            { src: "https://media.example/no-size.mp4" },
          ],
        },
        [],
      ),
      "https://media.example/1080.mp4",
    );
    assert.equal(
      parseStreamUrl({ src: "/video/index.m3u8" }, []),
      `${SITE_URL}/video/index.m3u8`,
    );
    assert.equal(
      parseStreamUrl({}, [
        {
          html: `<script>const source = '//media.example/a.m3u8';</script>`,
        },
      ]),
      "https://media.example/a.m3u8",
    );
    assert.equal(parseStreamUrl({}, []), null);
  });
});
