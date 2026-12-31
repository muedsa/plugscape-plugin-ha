# plugscape-plugin-ha

[Plugscape](https://github.com/muedsa/plugscape) 的媒体源插件。

## 功能

- **插件首页**：解析站点首页 12 个栏目，横向与竖向卡片自动选择 16:9 或 9:16 封面。
- **搜索**：按关键词搜索，支持站点分页（`hasMore`），参与 Plugscape 聚合搜索。
- **筛选目录**：类型与 7 组标签，按页码游标翻页；选项值使用站点的 `data-value`。
- **详情**：页面主标题、作者、简介、标签、16:9 背景图与封面、一集正片，以及「相关影片」推荐列表（新版横向卡片，兼容旧版竖向结构）。主标题取 `#shareBtn-title`，缺失时用 `og:title` 兜底。
- **取流**：从 `<source size>` 选择最高画质，兼容 `src`/`data-src` 延迟加载、`<video src>` 与旧页面的 `const source = '...'`；返回 MP4/HLS 类型，并附带站点 Referer 与 Chrome UA。
- **诊断日志**：初始化、首页/搜索/目录/详情/取流都会写入宿主日志；URL 只记录 origin 和 path，搜索关键词与签名参数不会进入日志。

## 开发

需要 Node.js 24+ 与 pnpm 12.31.0。

```sh
pnpm install
pnpm run typecheck
pnpm test
pnpm run build      # 生成 dist/main.js
pnpm run package    # 生成 dist/plugscape-plugin-ha-1.0.1.zip
```

`@plugscape/sdk` 与 `@plugscape/testing` 固定为 `3.6.0`，来自 GitHub Packages。项目 `.npmrc` 声明了 `@muedsa` 的 registry；首次安装需要具有 `read:packages` 权限的 `GITHUB_TOKEN`：

```ini
# 用户级 ~/.npmrc
@muedsa:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

pnpm 会忽略仓库级 `.npmrc` 中的令牌配置，因此请把 `_authToken` 放在用户级 `.npmrc`，或通过环境变量提供令牌。

构建使用 esbuild 的 JS API（只有 JS API 能挂载插件），HTML 解析交给宿主原生 DOM 接口，单文件 ESM 只保留 `@plugscape/sdk` 为外部依赖。

## 敏感字符串

仓库里不保存站点域名和内容敏感文案，源码写成 `DECODE("<Base64>")`：

```ts
export const SITE_URL = DECODE("<站点地址的 Base64>");
```

`scripts/decode.mjs` 提供 esbuild 插件，在 `onLoad` 阶段把整个调用替换成解码后的字符串字面量，因此 `dist/main.js` 里是可直接运行的明文，而源码和注释里不会出现这些内容。`src/globals.d.ts` 声明 `DECODE` 的类型，测试环境由 `test/setup.ts` 注入运行时实现（Vitest 不经过构建插件）。

构建结束会再检查一遍产物，仍有 `DECODE(` 说明漏替换，会直接失败，避免插件在运行时报 `DECODE is not defined`。

目录筛选的显示文案也编码存放；标签组标题与选项来自页面，不在源码里硬编码。

### 测试

测试使用 Vitest，直接运行 TypeScript：

```sh
pnpm test        # vitest run
pnpm test:watch  # 监听模式
```

`vitest.config.ts` 关闭了测试文件并行，避免多个文件同时安装 mock 宿主和共享插件模块状态导致干扰；并通过 `test/setup.ts` 给构建期常量提供运行时实现。

覆盖：首页横竖栏目配对与广告过滤、搜索分页、目录筛选值与游标、详情标题优先级与解析、最高画质选择、脚本回退取流、错误状态与日志脱敏。测试使用 `@plugscape/testing` 的模拟宿主响应 HTTP，DOM 查询由 `test/dom.ts` 的 node-html-parser 实现模拟。

### 项目结构

```text
src/
├── index.ts      插件入口，连接宿主生命周期
├── globals.d.ts  构建期 DECODE 的类型声明
├── home.ts       首页栏目解析
├── search.ts     关键词搜索
├── catalog.ts    筛选目录
├── detail.ts     详情与播放地址解析
├── play.ts       取流描述
├── queries.ts    原生 DOM 查询定义
├── media.ts      卡片映射
├── paging.ts     分页解析
├── page.ts       页面请求与解析
├── http.ts       请求头与状态检查
├── logger.ts     日志与 URL 脱敏
├── util.ts       URL、文本与流类型工具
└── consts.ts     站点常量
scripts/
├── build.mjs     esbuild 构建
├── decode.mjs    DECODE 替换插件
└── package.mjs   插件打包
```

## 安装

1. 构建并打包：`pnpm run package`。
2. 在 Plugscape 打开「插件源 → 安装插件」，选择 `dist/plugscape-plugin-ha-1.0.1.zip`；安装后在插件列表里显示为「HA视频源」。
3. 启用插件后可「进入」查看插件首页。

同一插件 ID 安装更高版本即可更新，收藏和观看记录会保留。
