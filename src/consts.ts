/**
 * 站点常量。站点域名与站点文案以编码形式保存，
 * 构建时由 `scripts/decode.mjs` 在 `onLoad` 阶段还原成明文。
 */

export const SITE_URL = DECODE("aHR0cHM6Ly9oYW5pbWUxLm1l");
/** 站点主机名，供链接过滤与标题后缀清理复用。 */
export const SITE_HOST = new URL(SITE_URL).hostname;
/** 站点页面标题里的站点副标题，兜底标题时需要去掉。 */
export const SITE_TAGLINE = DECODE("SOWLlea8qy/oo4/nlaov57ea5LiK55yL");

export const HOME_URL = `${SITE_URL}/`;
export const WATCH_URL = `${SITE_URL}/watch`;
export const SEARCH_URL = `${SITE_URL}/search`;

export const CHROME_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.0.0 Safari/537.36";

export const SEC_CH_UA =
  '"Chromium";v="118", "Google Chrome";v="118", "Not?A_Brand";v="99"';

/** 站点图片防盗链所需的请求头（宿主 Image.headers）。 */
export const IMAGE_HEADERS: Record<string, string> = {
  Referer: `${SITE_URL}/`,
  "User-Agent": CHROME_USER_AGENT,
};

/** 横向卡片的封面比例，站点缩略图为 16:9。 */
export const CARD_ASPECT = 16 / 9;
/** 竖向卡片的封面比例，站点相关影片封面为 9:16。 */
export const POSTER_ASPECT = 9 / 16;

/** 单次网络请求上限。宿主默认调用时限 30 秒，用户还可以调高。 */
export const REQUEST_TIMEOUT_MS = 20_000;
