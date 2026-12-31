import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { assertFullyDecoded, decodePlugin } from "./decode.mjs";

// 脚本放在 scripts/ 下，统一切到仓库根目录，下面的相对路径才与调用位置无关。
process.chdir(fileURLToPath(new URL("..", import.meta.url)));

const BUNDLE = "dist/main.js";

/**
 * 用 esbuild 的 JS API 构建：只有 JS API 能挂载插件，
 * `scripts/decode.mjs` 的 `onLoad` 会在这里把 `DECODE("...")` 换成明文。
 */
async function bundle() {
  const result = await build({
    entryPoints: ["src/index.ts"],
    bundle: true,
    platform: "browser",
    format: "esm",
    target: "es2020",
    charset: "utf8",
    external: ["@plugscape/sdk"],
    legalComments: "none",
    outfile: BUNDLE,
    // 由 Node 落盘，避免部分受限环境下 esbuild 子进程无法写输出文件。
    write: false,
    plugins: [decodePlugin()],
  });
  const output = result.outputFiles?.[0];
  if (!output) {
    throw new Error("构建未生成产物");
  }
  await mkdir("dist", { recursive: true });
  await writeFile(BUNDLE, output.contents);

  // 漏替换会让插件在运行时报 `DECODE is not defined`，这里提前失败。
  assertFullyDecoded(await readFile(BUNDLE, "utf8"), BUNDLE);
}

await bundle();

await Promise.all([
  copyFile("plugin.json", "dist/plugin.json"),
  copyFile("LICENSE", "dist/LICENSE"),
]);

if (!existsSync(BUNDLE)) {
  throw new Error(`缺少构建产物 ${BUNDLE}`);
}

const manifest = JSON.parse(await readFile("dist/plugin.json", "utf8"));
const entry = manifest.entry ?? "main.js";
if (!existsSync(`dist/${entry}`)) {
  throw new Error(`清单入口 dist/${entry} 不存在`);
}

const size = (await readFile(BUNDLE)).byteLength;
console.log(`已构建 ${BUNDLE}（${size} 字节），插件版本 ${manifest.version}`);
