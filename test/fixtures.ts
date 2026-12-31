import { SITE_HOST, SITE_URL } from "../src/consts.ts";

/** 测试使用的站点风格页面，只保留插件用到的结构；作品与站点信息都是虚构的示例数据。 */

const CDN = "https://cdn.example/thumb";
const COVER = "https://img.example/cover";

function horizontalCard(options: {
  id: string;
  title: string;
  subtitle?: string;
  cover?: string;
  ad?: boolean;
}): string {
  const href = options.ad
    ? "https://ads.example/click"
    : `${SITE_URL}/watch?v=${options.id}`;
  const cover = options.cover ?? `${CDN}/${options.id}.jpg`;
  const subtitle = options.subtitle
    ? `<div class="subtitle"><a href="${SITE_URL}/search?query=author">${options.subtitle}</a><span class="subtitle-time">&nbsp;• 4分鐘前</span></div>`
    : "";
  return `
    <div title="${options.title}" class="video-item-container">
      <div class="horizontal-card">
        <a href="${href}" class="video-link">
          <div class="thumb-container">
            <img class="main-thumb" src="${cover}" loading="lazy">
            <div class="duration">26:12</div>
          </div>
          <div class="title">${options.title}</div>
        </a>
        ${subtitle}
      </div>
    </div>`;
}

function verticalCard(options: {
  id: string;
  title: string;
  cover?: string;
}): string {
  const cover = options.cover ?? `${COVER}/${options.id}.jpg`;
  return `
    <a style="text-decoration: none;" href="${SITE_URL}/watch?v=${options.id}">
      <div class="home-rows-videos-div">
        <div class="video-card-inner">
          <img loading="lazy" src="${cover}">
          <div class="home-rows-videos-title">${options.title}</div>
        </div>
      </div>
    </a>`;
}

function rowTitle(title: string, href = `${SITE_URL}/search`): string {
  return `
    <a class="horizontal-row-title" style="text-decoration: none;" href="${href}">
      <h3>${title}<div><span class="hidden-xs">查看</span>更多<span class="material-icons">arrow_forward_ios</span></div></h3>
    </a>`;
}

function horizontalRow(cards: string): string {
  return `
    <div style="position: relative; margin-bottom: 20px;">
      <div class="home-rows-videos-wrapper home-row horizontal-row">${cards}</div>
    </div>`;
}

function verticalRow(cards: string): string {
  return `
    <div style="position: relative; margin-bottom: 20px;">
      <div class="home-rows-videos-wrapper home-row">${cards}</div>
    </div>`;
}

function page(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="zhs">
<head><title>${title}</title></head>
<body>
${body}
</body>
</html>`;
}

export const HOME_HTML = page(
  "示例站点",
  `<div id="home-rows-wrapper" class="home-rows-section-margin-top">
    ${rowTitle("栏目一")}
    ${horizontalRow(
      [
        horizontalCard({
          id: "409202",
          title: "示例作品甲",
          subtitle: "作者甲",
        }),
        horizontalCard({
          id: "409204",
          title: "示例作品乙",
          subtitle: "作者乙",
          cover: "/image/relative.jpg",
        }),
        horizontalCard({ id: "9999", title: "赞助内容", ad: true }),
      ].join(""),
    )}
    ${rowTitle("栏目二")}
    ${horizontalRow(
      [
        horizontalCard({
          id: "1194",
          title: "示例作品丙",
          subtitle: "作者丙",
        }),
        horizontalCard({
          id: "409202",
          title: "重复作品",
          subtitle: "重复作者",
        }),
      ].join(""),
    )}
    ${rowTitle("栏目三")}
    ${verticalRow(
      [
        verticalCard({ id: "3001", title: "竖版作品甲" }),
        verticalCard({ id: "3002", title: "竖版作品乙" }),
        `<a href="https://ads.example/click"><div class="home-rows-videos-div"><img src="https://img.example/ad.jpg"></div></a>`,
      ].join(""),
    )}
    ${rowTitle("空栏目")}
    ${horizontalRow("")}
  </div>`,
);

export const SEARCH_HTML = page(
  "搜索 - 示例站点",
  `<div id="home-rows-wrapper" class="search-rows-wrapper">
    <div class="search-pagination">
      <ul class="pagination" role="navigation">
        <li class="page-item disabled"><span class="page-link">&lsaquo;</span></li>
        <li class="page-item active"><span class="page-link">1</span></li>
        <li class="page-item"><a class="page-link" href="?page=2">2</a></li>
        <li class="page-item"><a class="page-link" href="?page=392">392</a></li>
        <li class="page-item"><a class="page-link" href="?page=2" rel="next">&rsaquo;</a></li>
      </ul>
    </div>
    <div class="content-padding-new">
      <div class="horizontal-row">
        ${horizontalCard({
          id: "409202",
          title: "示例作品甲",
          subtitle: "作者甲",
        })}
        ${horizontalCard({
          id: "409204",
          title: "示例作品乙",
          subtitle: "作者乙",
        })}
        ${horizontalCard({ id: "9999", title: "赞助内容", ad: true })}
        ${horizontalCard({
          id: "409202",
          title: "重复作品",
          subtitle: "重复作者",
        })}
      </div>
    </div>
  </div>`,
);

export const SEARCH_PAGE2_HTML = page(
  "搜索 第2页 - 示例站点",
  `<div id="home-rows-wrapper">
    <ul class="pagination" role="navigation">
      <li class="page-item"><a class="page-link" href="?page=1">1</a></li>
      <li class="page-item active"><span class="page-link">2</span></li>
      <li class="page-item"><a class="page-link" href="?page=3">3</a></li>
    </ul>
    <div class="content-padding-new">
      <div class="horizontal-row">
        ${horizontalCard({ id: "1194", title: "示例作品丙" })}
      </div>
    </div>
  </div>`,
);

export const CATALOG_CONFIG_HTML = page(
  "搜索 - 示例站点",
  `<div id="home-rows-wrapper"></div>
  <div id="genre-modal" class="modal">
    <div class="modal-dialog"><div class="modal-content">
      <div class="modal-body" style="padding: 0">
        <input type="hidden" id="genre" name="genre" value="">
        <div class="simple-dropdown-item genre-option" data-value="全部"><div class="genre-label">全部</div></div>
        <div class="simple-dropdown-item genre-option" data-value="分类甲"><div class="genre-label">分类甲</div></div>
        <div class="simple-dropdown-item genre-option" data-value="分类乙"><div class="genre-label">分类乙</div></div>
        <a href="https://ads.example/click"><div class="simple-dropdown-item">赞助分类</div></a>
      </div>
    </div></div>
  </div>
  <div id="tags" class="modal">
    <div class="modal-dialog"><div class="modal-content">
      <div class="modal-body">
        <div style="background-color: #323434">
          <h5>匹配模式<label class="mode-switch"><input type="checkbox" name="broad"></label></h5>
          <p>匹配说明。</p>
        </div>
        <h5>分组甲</h5>
        <label class="tag-option">
          <input name="tags[]" type="checkbox" value="标签甲">
          <span class="checkmark">标签甲显示</span>
        </label>
        <label class="tag-option">
          <input name="tags[]" type="checkbox" value="标签乙">
          <span class="checkmark">标签乙显示</span>
        </label>
        <h5>分组乙</h5>
        <label class="tag-option">
          <input name="tags[]" type="checkbox" value="标签丙">
          <span class="checkmark">标签丙显示</span>
        </label>
      </div>
    </div></div>
  </div>`,
);

export const CATALOG_HTML = page(
  "搜索 第2页 - 示例站点",
  `<div id="home-rows-wrapper" class="search-rows-wrapper">
    <div class="search-pagination">
      <ul class="pagination" role="navigation">
        <li class="page-item"><a class="page-link" href="?page=1">1</a></li>
        <li class="page-item active"><span class="page-link">2</span></li>
        <li class="page-item"><a class="page-link" href="?page=3">3</a></li>
      </ul>
    </div>
    <div class="content-padding-new">
      <div class="horizontal-row">
        ${horizontalCard({ id: "406899", title: "目录作品甲" })}
        ${horizontalCard({ id: "406900", title: "目录作品乙" })}
        ${horizontalCard({ id: "9999", title: "赞助内容", ad: true })}
      </div>
    </div>
  </div>`,
);

const DETAIL_BODY = `
  <div id="player-div-wrapper">
    <video id="player" poster="https://cdn.example/thumb/409202h.jpg">
      <source src="https://media.example/409202-480p.mp4?secure=low" type="video/mp4" size="480">
      <source src="https://media.example/409202-720p.mp4?secure=high" type="video/mp4" size="720">
    </video>
    <script>const source = 'https://media.example/fallback.m3u8';</script>
    <h3 id="shareBtn-title" class="video-details-wrapper">示例作品甲 第一话 [示例]</h3>
    <div class="video-details-wrapper">
      <div class="video-description-panel video-description-panel-hover">
        <div class="hidden-xs">观看次数：1.2万次&nbsp;&nbsp;2026-12-05</div>
        <div style="margin-bottom: 5px">示例作品甲 中文名</div>
        <div class="video-caption-text caption-ellipsis">示例作品甲的简介内容。</div>
      </div>
    </div>
    <div class="video-details-wrapper">
      <a id="video-artist-name" href="${SITE_URL}/search?query=author">作者甲</a>
    </div>
    <div class="video-details-wrapper video-tags-wrapper">
      <div class="single-video-tag"><a href="${SITE_URL}/search?tags%5B%5D=tag-a">标签甲&nbsp;<span>(2)</span></a></div>
      <div class="single-video-tag" data-toggle="modal" data-target="#signUpModal"><a>收藏</a></div>
      <div class="single-video-tag"><a href="${SITE_URL}/search?tags%5B%5D=tag-b">标签乙&nbsp;<span>(1)</span></a></div>
    </div>
  </div>
  <div id="related-tabcontent">
    <a href="${SITE_URL}/watch?v=38068">
      <div class="home-rows-videos-div"><div class="video-card-inner">
        <img src="${COVER}/38068.jpg">
        <div class="home-rows-videos-title">相关作品甲</div>
      </div></div>
    </a>
    <a href="https://ads.example/click">
      <div class="home-rows-videos-div"><div class="video-card-inner">
        <img src="https://img.example/ad.jpg">
        <div class="home-rows-videos-title">赞助内容</div>
      </div></div>
    </a>
  </div>
  <div class="related-watch-wrap">
    <div class="card-mobile-panel">
      <a href="${SITE_URL}/watch?v=5001"><img data-src="${COVER}/5001.jpg"></a>
      <div class="card-mobile-title">旧版相关作品</div>
      <div class="card-mobile-genre-wrapper">分类甲</div>
    </div>
  </div>`;

export const DETAIL_HTML = page("示例作品甲 - 示例站点", DETAIL_BODY);

/** 描述面板的 div 顺序会变化，标题仍应取详情页顶部的 #shareBtn-title。 */
export const DETAIL_SHIFTED_HTML = page(
  "示例作品乙 - 示例站点",
  `<div id="player-div-wrapper">
    <video id="player" poster="https://cdn.example/thumb/1194h.jpg">
      <source src="https://media.example/1194-720p.mp4?secure=high" type="video/mp4" size="720">
    </video>
    <h3 id="shareBtn-title" class="video-details-wrapper">示例作品乙 第二话</h3>
    <div class="video-description-panel">
      <div>占位</div>
      <div class="hidden-xs">观看次数：1.1万次&nbsp;&nbsp;2026-12-05</div>
      <div>示例作品乙 中文名</div>
      <div class="video-caption-text">示例作品乙的简介内容。</div>
    </div>
    <a id="video-artist-name">作者乙</a>
  </div>`,
);

/** 主标题节点缺失时使用 og:title，并去掉站点后缀。 */
export const DETAIL_META_TITLE_HTML = page(
  `Fallback Title - ${SITE_HOST}`,
  `<meta property="og:title" content="Fallback Title - ${SITE_HOST}">
  <div id="player-div-wrapper">
    <video id="player" poster="https://cdn.example/thumb/44h.jpg">
      <source src="https://media.example/44-480p.mp4" type="video/mp4" size="480">
    </video>
    <div class="video-description-panel">
      <div>占位</div>
      <div class="hidden-xs">观看次数：1万次</div>
      <div>错误的面板文本</div>
      <div class="video-caption-text">简介</div>
    </div>
  </div>`,
);

/** 当前详情页：播放源使用 data-src 延迟加载，相关推荐改为横向卡片。 */
export const DETAIL_LAZY_HTML = page(
  "示例作品丙 - 示例站点",
  `<div id="player-div-wrapper">
    <video id="player" poster="${CDN}/700h.jpg" preload="none">
      <source data-src="https://media.example/700-480p.mp4?secure=low" type="video/mp4" size="480">
      <source data-src="https://media.example/700-1080p.mp4?secure=high" type="video/mp4" size="1080">
      <source data-src="https://media.example/700-720p.mp4?secure=mid" type="video/mp4" size="720">
    </video>
    <h3 id="shareBtn-title">示例作品丙 第三话</h3>
    <div class="video-details-wrapper">
      <div class="video-description-panel">
        <div class="hidden-xs">观看次数：1万次</div>
        <div class="video-caption-text">示例作品丙的简介。</div>
      </div>
    </div>
    <a id="video-artist-name">作者丙</a>
    <div class="video-details-wrapper video-tags-wrapper">
      <div class="single-video-tag"><a href="${SITE_URL}/search?query=tag-c"><span>#</span>&nbsp;标签丙&nbsp;<span>(3)</span></a></div>
      <div class="single-video-tag" data-toggle="modal"><a>收藏</a></div>
      <div class="single-video-tag"><a href="${SITE_URL}/search?query=tag-d">#标签丁&nbsp;(1)</a></div>
    </div>
  </div>
  <div id="related-tabcontent">
    <div class="desktop-grid-item">
      <div class="video-item-container">
        <div class="horizontal-card">
          <a href="${SITE_URL}/watch?v=8001" class="video-link">
            <div class="thumb-container"><img class="main-thumb" src="${COVER}/8001.jpg"></div>
            <div class="title">新版相关作品甲</div>
          </a>
          <div class="subtitle"><a>作者甲</a><span class="subtitle-time">&nbsp;• 1年前</span></div>
        </div>
      </div>
    </div>
    <div class="desktop-grid-item">
      <div class="video-item-container">
        <div class="horizontal-card">
          <a href="https://ads.example/click" class="video-link">
            <div class="thumb-container"><img class="main-thumb" src="https://img.example/ad.jpg"></div>
            <div class="title">赞助内容</div>
          </a>
        </div>
      </div>
    </div>
    <div class="hidden-md hidden-lg">
      <div class="related-watch-wrap">
        <div class="playlist-item-row" data-href="${SITE_URL}/watch?v=8001">
          <div class="playlist-video-card video-item-container">
            <div class="video-thumb-container horizontal-card"><div class="thumb-container">
              <a href="${SITE_URL}/watch?v=8001"><img class="main-thumb" data-src="${COVER}/8001.jpg"></a>
            </div></div>
            <div class="video-info-container">
              <h4 class="video-title"><a href="${SITE_URL}/watch?v=8001">新版相关作品甲</a></h4>
              <div class="video-meta-data"><div class="meta-author">作者甲</div></div>
            </div>
          </div>
        </div>
        <div class="playlist-item-row" data-href="${SITE_URL}/watch?v=8002">
          <div class="playlist-video-card video-item-container">
            <div class="video-thumb-container horizontal-card"><div class="thumb-container">
              <a href="${SITE_URL}/watch?v=8002"><img class="main-thumb" data-src="${COVER}/8002.jpg"></a>
            </div></div>
            <div class="video-info-container">
              <h4 class="video-title"><a href="${SITE_URL}/watch?v=8002">新版相关作品乙</a></h4>
              <div class="video-meta-data"><div class="meta-author">作者乙</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`,
);

export const DETAIL_SCRIPT_HTML = page(
  "示例站点",
  `<div id="player-div-wrapper">
    <video id="player" poster="https://cdn.example/thumb/42h.jpg"></video>
    <script type="text/javascript">const source = 'https://media.example/script/index.m3u8';</script>
    <h3 id="shareBtn-title">脚本取流作品</h3>
    <div class="video-description-panel">
      <div>观看次数</div>
      <div>脚本取流作品</div>
      <div class="video-caption-text">简介</div>
    </div>
    <a id="video-artist-name">作者</a>
  </div>`,
);

export const DETAIL_NO_PLAYER_HTML = page(
  "示例站点",
  `<div class="video-description-panel"><div>观看次数</div><div>缺少播放器</div></div>`,
);

export const DETAIL_NO_SOURCE_HTML = page(
  "示例站点",
  `<div id="player-div-wrapper">
    <video id="player" poster="https://cdn.example/thumb/43h.jpg"></video>
    <div class="video-description-panel">
      <div>观看次数</div>
      <div>没有地址</div>
      <div class="video-caption-text">简介</div>
    </div>
  </div>`,
);

export const BLOCKED_HTML = `<!DOCTYPE html>
<html><head><title>Just a moment...</title></head>
<body><div id="challenge-running">Checking your browser before accessing the site.</div></body></html>`;
