import type { DomQueries } from "@plugscape/sdk";

/** 横向卡片（首页、搜索、目录）共用的提取字段。 */
const HORIZONTAL_CARD_FIELDS = {
  href: { select: 'a[href*="/watch?v="]', read: "attr", attr: "href" },
  title: { select: ".title", read: "text" },
  subtitle: { select: ".subtitle", read: "text" },
  cover: { select: "img.main-thumb", read: "attr", attr: ["src", "data-src"] },
} as const;

/** 竖向卡片的 `<a>` 本身就是一行，标题在 `.home-rows-videos-title`。 */
const VERTICAL_CARD_FIELDS = {
  href: { read: "attr", attr: "href" },
  title: { select: ".home-rows-videos-title", read: "text" },
  cover: { select: "img", read: "attr", attr: ["src", "data-src"] },
} as const;

/** 每个页面都需要读取标题，用于识别人机验证页。 */
export const PAGE_META_QUERY = {
  meta: {
    select: "html",
    limit: 1,
    fields: {
      title: { select: "title", read: "text" },
    },
  },
} satisfies DomQueries;

/**
 * 首页：`#home-rows-wrapper` 下标题链接和卡片容器交替出现。
 * 以直接子元素为单位依次读取，按出现顺序把卡片归入前一个标题。
 */
export const HOME_QUERY = {
  blocks: {
    select: "#home-rows-wrapper > *",
    fields: {
      title: { select: "h3", read: "ownText" },
      wrapperClass: {
        select: ".home-rows-videos-wrapper",
        read: "attr",
        attr: "class",
      },
    },
    lists: {
      horizontal: {
        select: ".video-item-container",
        fields: HORIZONTAL_CARD_FIELDS,
      },
      vertical: {
        select: 'a[href*="/watch?v="]',
        fields: VERTICAL_CARD_FIELDS,
      },
    },
  },
} satisfies DomQueries;

/** 搜索页与目录页：结果列表和分页条。 */
export const SEARCH_QUERY = {
  horizontal: {
    select: "#home-rows-wrapper .video-item-container",
    fields: HORIZONTAL_CARD_FIELDS,
  },
  vertical: {
    select: '#home-rows-wrapper a[href*="/watch?v="]',
    fields: VERTICAL_CARD_FIELDS,
  },
  activePage: {
    select: 'ul.pagination[role="navigation"] li.page-item.active',
    limit: 1,
    fields: { text: { read: "text" } },
  },
  pageItems: {
    select: 'ul.pagination[role="navigation"] li.page-item',
    fields: { text: { read: "text" } },
  },
} satisfies DomQueries;

/**
 * 目录筛选配置：类型下拉的每个选项把 `data-value` 作为查询参数值，
 * 标签弹窗里 `h5` 和 `label` 交替出现，按文档顺序读出分组。
 */
export const CATALOG_CONFIG_QUERY = {
  genres: {
    select: "#genre-modal .modal-body .genre-option",
    fields: {
      name: { read: "text" },
      value: { read: "attr", attr: "data-value" },
    },
  },
  tagItems: {
    select: "#tags .modal-body > h5, #tags .modal-body > label",
    fields: {
      heading: { read: "text" },
      value: { select: 'input[name="tags[]"]', read: "attr", attr: "value" },
      label: { select: ".checkmark", read: "text" },
    },
  },
} satisfies DomQueries;

/** 详情页：播放器、标题简介、作者、标签、相关影片和播放地址脚本。 */
export const DETAIL_QUERY = {
  player: {
    select: "#player",
    limit: 1,
    fields: {
      poster: { read: "attr", attr: "poster" },
      src: { read: "attr", attr: "src" },
    },
    lists: {
      sources: {
        select: "source",
        fields: {
          src: { read: "attr", attr: ["src", "data-src"] },
          size: { read: "attr", attr: "size" },
        },
      },
    },
  },
  /** 详情页主标题。描述面板的子节点顺序不固定，不能按位置取标题。 */
  mainTitle: {
    select: "#shareBtn-title",
    limit: 1,
    fields: { text: { read: "text" } },
  },
  /** 主标题缺失时使用 Open Graph 标题，作为结构变化后的兜底。 */
  ogTitle: {
    select: 'meta[property="og:title"]',
    limit: 1,
    fields: { content: { read: "attr", attr: "content" } },
  },
  description: {
    select: ".video-description-panel .video-caption-text",
    limit: 1,
    fields: { text: { read: "text" } },
  },
  artist: {
    select: "#video-artist-name",
    limit: 1,
    fields: { text: { read: "text" } },
  },
  tags: {
    select:
      ".video-details-wrapper.video-tags-wrapper .single-video-tag:not([data-toggle])",
    fields: { text: { read: "text" } },
  },
  related: {
    select: "#related-tabcontent .video-item-container",
    fields: {
      href: { select: 'a[href*="/watch?v="]', read: "attr", attr: "href" },
      title: { select: ".title, .video-title", read: "text" },
      subtitle: { select: ".subtitle, .meta-author", read: "text" },
      cover: {
        select: "img.main-thumb, img",
        read: "attr",
        attr: ["src", "data-src"],
      },
    },
  },
  /** 旧版详情页的相关推荐结构，保留兼容。 */
  legacyRelatedCards: {
    select: '#related-tabcontent > a[href*="/watch?v="]',
    fields: {
      href: { read: "attr", attr: "href" },
      title: { select: ".home-rows-videos-title", read: "text" },
      cover: { select: "img", read: "attr", attr: ["src", "data-src"] },
    },
  },
  /** 旧版移动端相关推荐卡片，保留兼容。 */
  legacyRelated: {
    select: ".related-watch-wrap .card-mobile-panel",
    fields: {
      href: {
        select: 'a[href*="/watch?v="]',
        read: "attr",
        attr: "href",
      },
      title: { select: ".card-mobile-title", read: "text" },
      subtitle: { select: ".card-mobile-genre-wrapper", read: "text" },
      cover: { select: "img", read: "attr", attr: ["data-src", "src"] },
    },
  },
  scripts: {
    select: "script",
    fields: { html: { read: "outerHtml" } },
  },
  metaTitle: {
    select: "title",
    limit: 1,
    fields: { text: { read: "text" } },
  },
} satisfies DomQueries;
