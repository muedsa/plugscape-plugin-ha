import {
  type Episode,
  type PlaybackDescriptor,
  SourceError,
} from "@plugscape/sdk";
import { CHROME_USER_AGENT, HOME_URL } from "./consts.ts";
import { logInfo } from "./logger.ts";
import { cleanText, normalizeStreamUrl, streamKindFromUrl } from "./util.ts";

/**
 * 取流：详情页已经解析出签名地址，这里补上播放器请求头。
 * 签名地址通常短期内有效，宿主从详情进入播放时立即使用。
 */
export function resolvePlay(episode: Episode): PlaybackDescriptor {
  const streamUrl = normalizeStreamUrl(cleanText(episode.extras?.streamUrl));
  if (!streamUrl) {
    throw new SourceError("NOT_FOUND", "该作品没有可用的播放地址");
  }

  const referer = cleanText(episode.extras?.referer) || HOME_URL;
  const kind = streamKindFromUrl(streamUrl);
  logInfo("播放地址解析完成", { kind });

  return {
    url: streamUrl,
    kind,
    headers: {
      Referer: referer,
      "User-Agent": CHROME_USER_AGENT,
    },
  };
}
