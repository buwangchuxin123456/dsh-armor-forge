import { readFileSync } from "node:fs";
import {
  detectDshVersion,
  getCompatibility,
  SUPPORTED_DSH_RANGE,
  TESTED_DSH_VERSIONS,
} from "../lib/compat.js";
import { PLUGIN_VERSION } from "../lib/version.js";

const version = detectDshVersion();
const compatibility = getCompatibility(version);
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

console.log(`Armor Forge v${PLUGIN_VERSION}`);
console.log(`当前 DSH 版本：${version || "未检测到"}`);
console.log(`插件声明范围：engines.dsh=${pkg.engines?.dsh || "未声明"}；兼容窗口=${SUPPORTED_DSH_RANGE}`);
console.log(`专项验证版本：${TESTED_DSH_VERSIONS.join(", ")}`);
console.log(`状态：${compatibility.status}（${compatibility.message}）`);
console.log(compatibility.advice);

if (!version) {
  console.error("未检测到 DSH 安装版本：请设置 DSH_INSTALL_DIR 或确认当前处于 DSH 进程环境。");
  process.exitCode = 2;
} else if (compatibility.status === "unsupported") {
  process.exitCode = 1;
} else if (compatibility.status === "compatible-untested") {
  process.exitCode = 3;
}
