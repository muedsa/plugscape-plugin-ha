import { defineSource } from "@plugscape/sdk";
import { catalog, catalogConfig } from "./catalog.ts";
import { getDetail } from "./detail.ts";
import { home } from "./home.ts";
import { logInfo } from "./logger.ts";
import { resolvePlay } from "./play.ts";
import { search } from "./search.ts";

/** 插件入口：首页、搜索、目录、详情和取流。 */
export default defineSource({
  init() {
    logInfo("插件初始化完成");
  },
  home,
  catalogConfig,
  catalog,
  search,
  getDetail,
  resolvePlay,
});
