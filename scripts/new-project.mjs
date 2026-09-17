#!/usr/bin/env node
/**
 * scripts/new-project.mjs —— 把本工作区的工程骨架复制成一个新项目。
 *
 * 设计取舍：模板不存第二份副本，而是从这个仓库"活着的"骨架直接复制。
 * 这样规范只有一处权威，改一次全部新项目受益，不会出现模板过期。
 *
 * 用法：
 *   node scripts/new-project.mjs <目标目录> "<项目名>"
 *   node scripts/new-project.mjs <目标目录> "<项目名>" --dry-run
 *
 * 退出码：0 = 生成成功；1 = 参数或环境问题（不会写入任何文件）。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SOURCE_ROOT = path.resolve(HERE, "..");

const [, , targetArg, nameArg, ...flags] = process.argv;
const dryRun = flags.includes("--dry-run");

function fail(message) {
  process.stderr.write("[new-project] " + message + "\n");
  process.exit(1);
}

if (!targetArg || !nameArg) {
  fail(
    "用法：node scripts/new-project.mjs <目标目录> \"<项目名>\" [--dry-run]\n" +
      "例：node scripts/new-project.mjs D:\\work\\my-project \"我的新项目\""
  );
}

const TARGET = path.resolve(targetArg);
const PROJECT_NAME = nameArg;

if (TARGET === SOURCE_ROOT) fail("目标目录不能是骨架自身。");
if (TARGET.length < 6) fail("目标目录过短，拒绝执行以防误写。");

if (fs.existsSync(TARGET)) {
  const entries = fs.readdirSync(TARGET);
  if (entries.length > 0) {
    fail("目标目录已存在且非空：" + TARGET + "\n换一个空目录，避免覆盖已有文件。");
  }
} else if (!dryRun) {
  fs.mkdirSync(TARGET, { recursive: true });
}

/**
 * 要复制的骨架文件（相对本仓库根）。
 * 注意：docs/ 下的文档是"本项目的"内容，复制过去后必须改写，
 * 生成器不会假装它们已经是新项目的规格。
 */
const SKELETON_FILES = [
  "AGENTS.md",
  "CONSTRAINTS.md",
  "CONTRIBUTING.md",
  ".gitattributes",
  "docs/INDEX.md",
  "docs/lifecycle.md",
  "docs/risk-levels.md",
  "docs/prompts/README.md",
  "docs/prompts/01-新项目启动.md",
  "docs/prompts/02-需求规格.md",
  "docs/prompts/03-开发计划.md",
  "docs/prompts/04-实现.md",
  "docs/prompts/05-审查.md",
  "docs/prompts/06-完成前验证.md",
  ".github/pull_request_template.md",
  ".github/dependabot.yml",
  ".github/workflows/ci.yml",
  ".github/ISSUE_TEMPLATE/bug_report.yml",
  ".github/ISSUE_TEMPLATE/feature_request.yml",
  ".github/ISSUE_TEMPLATE/config.yml",
  "scripts/verify.mjs",
  "scripts/secret-scan.mjs",
  "scripts/structure-check.mjs",
  "scripts/encoding-check.mjs",
  "scripts/doc-sync-check.mjs",
  "scripts/index-check.mjs",
  "scripts/adr-check.mjs",
  "scripts/gate-selftest.mjs",
  "scripts/disk-credential-audit.mjs",
  "scripts/new-project.mjs",
  "templates/project-doc-stubs/product-spec.md",
  "templates/project-doc-stubs/architecture.md",
  "templates/project-doc-stubs/acceptance.md",
  "templates/project-doc-stubs/implementation-plan.md",
  "templates/project-doc-stubs/runbook.md",
  "templates/project-doc-stubs/credential-quarantine-log.md",
  "tests/gates.test.mjs",
];

const SUBSTITUTIONS = [
  { from: /E:\\WORKBUDDY\\Claw/g, to: TARGET },
  { from: /E:\/WORKBUDDY\/Claw/g, to: TARGET.split(path.sep).join("/") },
  { from: /念念内容生产工作区/g, to: PROJECT_NAME },
];

/** 先做完整前置检查，避免写到一半失败留下半成品。 */
const missing = SKELETON_FILES.filter(
  (rel) => !fs.existsSync(path.join(SOURCE_ROOT, rel))
);
if (missing.length) {
  fail(
    "骨架自身不完整，缺以下文件，先在本仓库补齐再生成：\n  - " +
      missing.join("\n  - ")
  );
}

/** 生成内容清单：先收集，再统一写盘。 */
const outputs = [];

for (const rel of SKELETON_FILES) {
  let content = fs.readFileSync(path.join(SOURCE_ROOT, rel), "utf8");
  for (const rule of SUBSTITUTIONS) content = content.replace(rule.from, rule.to);
  outputs.push({ rel, content });
}

/**
 * 项目专属文档用"占位骨架"而不是本项目的真实内容。
 * 直接把本项目的规格复制过去会造成两个问题：
 *   1. 新项目过不了自己的结构闸门（缺文件）
 *   2. 新人误以为那些内容已经适用于新项目
 * 所以这里放的是明确标注"待填写"的空壳。
 */
const DOC_STUBS = [
  ["product-spec.md", "docs/product-spec.md"],
  ["architecture.md", "docs/architecture.md"],
  ["acceptance.md", "docs/acceptance.md"],
  ["implementation-plan.md", "docs/implementation-plan.md"],
  ["runbook.md", "docs/runbook.md"],
  ["credential-quarantine-log.md", "docs/credential-quarantine-log.md"],
];

for (const [stub, dest] of DOC_STUBS) {
  const stubPath = path.join(SOURCE_ROOT, "templates", "project-doc-stubs", stub);
  if (!fs.existsSync(stubPath)) {
    fail("缺少占位文档模板：templates/project-doc-stubs/" + stub);
  }
  outputs.push({ rel: dest, content: fs.readFileSync(stubPath, "utf8") });
}

/** 入口说明：新项目必须能一眼看懂自己在哪、下一步做什么。 */
outputs.push({
  rel: "README.md",
  content:
    "# " + PROJECT_NAME + "\n\n" +
    "本项目的工程骨架由 `niannian-content-workspace` 的骨架生成，包含：\n\n" +
    "- 项目铁律（`AGENTS.md`）\n" +
    "- 跨项目质量约束（`CONSTRAINTS.md`）\n" +
    "- 开发生命周期与风险分级（`docs/`）\n" +
    "- 统一质量门（`npm run verify`）\n" +
    "- CI 与协作模板（`.github/`）\n\n" +
    "## 现在该做什么\n\n" +
    "这个骨架只是**容器**，还没有本项目的真实内容。按顺序补齐：\n\n" +
    "1. 用 `docs/prompts/01-新项目启动.md` 做一轮项目审计，产出 `PROJECT_CONTEXT.md`\n" +
    "2. 用 `docs/prompts/02-需求规格.md` 澄清需求，改写 `docs/product-spec.md`\n" +
    "3. 按本项目实际约束改写 `CONSTRAINTS.md` 与 `AGENTS.md`\n" +
    "4. 用 `docs/prompts/03-开发计划.md` 产出 `docs/implementation-plan.md`\n\n" +
    "## 质量门\n\n" +
    "```bash\n" +
    "npm run verify\n" +
    "```\n\n" +
    "7 道闸门：密钥扫描（S-010）→ 工程骨架完整性（S-011）→ 编码与换行完整性（S-015）\n" +
    "→ 索引一致性（S-013）→ ADR 索引一致性（S-013）→ 文档数字不漂移（S-016）\n" +
    "→ 闸门自测（S-014）。\n\n" +
    "## 待改写清单\n\n" +
    "以下文件目前是上一项目的描述，**必须改写**，不要留着：\n\n" +
    "- [ ] `docs/INDEX.md` 的目录地图与权威数据源\n" +
    "- [ ] `AGENTS.md` 的项目目标、红线、权威数据源\n" +
    "- [ ] `CONSTRAINTS.md` 的产出规格与架构边界\n" +
    "- [ ] `docs/adr/0001-*.md` 的背景与理由\n" +
    "- [ ] `docs/adr/0002-*.md` 的凭据位置\n\n" +
    "_生成：由 niannian-content-workspace 骨架生成器_\n",
});

/** 起始决策记录一：采用工程骨架。 */
outputs.push({
  rel: "docs/adr/0001-adopt-engineering-skeleton.md",
  content:
    "# ADR 0001：采用可复制的工程骨架\n\n" +
    "- 状态：已接受\n" +
    "- 日期：" + new Date().toISOString().slice(0, 10) + "\n" +
    "- 风险级别：L2\n\n" +
    "## 背景\n\n" +
    "项目开工时容易直接写代码：需求没澄清、边界没划、验收标准不可测，\n" +
    "结果是返工成本远高于前期澄清成本。\n\n" +
    "## 决策\n\n" +
    "本项目采用固定工程骨架：\n\n" +
    "```text\n" +
    "AGENTS.md              项目铁律\n" +
    "CONSTRAINTS.md         跨项目质量约束\n" +
    "docs/                  规格、架构、验收、计划、生命周期、风险分级、ADR\n" +
    ".github/               CI 与协作模板\n" +
    "scripts/               统一质量门\n" +
    "```\n\n" +
    "任何改动在宣布完成前必须通过 `npm run verify`。\n\n" +
    "## 理由\n\n" +
    "1. 决定质量的是每个阶段有没有**可验证的退出条件**，而不是装了多少工具。\n" +
    "2. 质量门必须可执行：能自动化的约束不能靠人记。\n" +
    "3. 规范只有一处权威，新项目直接复制骨架，不维护第二份模板。\n\n" +
    "## 后果\n\n" +
    "**正面**：AI 有固定节奏，不会一上来写代码；质量门可回归。\n\n" +
    "**负面**：每个改动需要多写一点文档，文档有与实现脱节的风险。\n\n" +
    "**缓解**：风险分级避免低风险改动走重流程；`npm run verify` 把文档存在性变成自动检查。\n\n" +
    "## 重新评估的触发条件\n\n" +
    "流程明显拖慢交付，或出现质量门长期无法覆盖的真实缺陷类型。\n",
});

/** 起始决策记录二：凭据不进工作区。 */
outputs.push({
  rel: "docs/adr/0002-credentials-out-of-workspace.md",
  content:
    "# ADR 0002：凭据不进工作区\n\n" +
    "- 状态：已接受\n" +
    "- 日期：" + new Date().toISOString().slice(0, 10) + "\n" +
    "- 风险级别：L3\n\n" +
    "## 背景\n\n" +
    "项目会用到第三方 API 密钥、平台令牌、Cookie 等凭据。\n" +
    "一旦写进源码或文档，就可能随 Git 历史外泄，且**撤销成本极高**：\n" +
    "即使事后删除文件，历史提交里仍然存在。\n\n" +
    "## 决策\n\n" +
    "1. 凭据只从**环境变量**或工作区外的凭据存储读取。\n" +
    "2. 源码中不得出现真实凭据值，包括注释、示例、测试夹具。\n" +
    "3. 读取失败时**明确报错退出**，不使用默认值兜底。\n" +
    "4. 发现疑似凭据文件，移出工作区并登记，不把值写进任何文档。\n" +
    "5. 用 `scripts/secret-scan.mjs` 作为自动闸门，扫描失败即阻断提交。\n\n" +
    "## 理由\n\n" +
    "- Git 历史不可真正删除，事后补救代价远高于事前拦截。\n" +
    "- 环境变量是唯一既能本地开发又能 CI 运行的通用方式。\n" +
    "- 默认值兜底会掩盖配置错误，让问题在更晚、更贵的时候才暴露。\n\n" +
    "## 代价与放弃的选项\n\n" +
    "| 方案 | 为什么不选 |\n" +
    "|---|---|\n" +
    "| 把密钥写在配置文件里，靠 .gitignore 保护 | 一次误提交就永久泄漏 |\n" +
    "| 用默认值兜底 | 掩盖配置错误 |\n" +
    "| 只靠人工检查 | 无法回归，迟早漏 |\n\n" +
    "**代价**：本地首次运行需要先配置环境变量，多一步。\n\n" +
    "## 重新评估的触发条件\n\n" +
    "出现比环境变量更安全且同样可移植的凭据管理方式。\n",
});

/**
 * 新项目的 ADR 索引必须与它**实际生成**的 ADR 文件一致。
 * 照抄本仓库的索引表会让新项目过不了自己的 adr-check 闸门——
 * 这正是闸门起作用的表现：生成器不能靠"看起来像"蒙过去。
 */
outputs.push({
  rel: "docs/adr/README.md",
  content:
    "# 架构决策记录（ADR）索引\n\n" +
    "每篇 ADR 记录一个**不可轻易推翻**的决定：当时面对什么约束、选了什么、放弃了什么、什么情况下需要重新评估。\n\n" +
    "## 什么时候必须写 ADR\n\n" +
    "- 改变了目录职责或依赖方向\n" +
    "- 引入或移除一项外部依赖、服务、付费渠道\n" +
    "- 改变了凭据、数据或发布相关的边界\n" +
    "- 任何\"以后有人会问为什么这么做\"的决定\n\n" +
    "## 什么时候不需要\n\n" +
    "- 修 bug、改文案、调参数\n" +
    "- 能被现有约束直接推导出来的实现细节\n\n" +
    "## 编号规则\n\n" +
    "`NNNN-短横线标题.md`，四位数字递增，不复用、不删除。决定被推翻时，新写一篇并在旧篇顶部标注\"已被 NNNN 取代\"。\n\n" +
    "索引表与文件必须一一对应，由 `scripts/adr-check.mjs` 自动校验（S-013）。\n\n" +
    "## 现有记录\n\n" +
    "| 编号 | 标题 | 状态 |\n" +
    "|---|---|---|\n" +
    "| 0001 | 采用可复制的工程骨架 | 生效 |\n" +
    "| 0002 | 凭据不进工作区 | 生效 |\n\n" +
    "## 模板\n\n" +
    "```markdown\n" +
    "# NNNN. 标题\n\n" +
    "- 状态：提议 / 生效 / 已被 NNNN 取代\n" +
    "- 日期：YYYY-MM-DD\n" +
    "- 风险等级：L0–L3\n\n" +
    "## 背景\n" +
    "面临什么约束，为什么现在要决定。\n\n" +
    "## 决定\n" +
    "一句话说清选了什么。\n\n" +
    "## 理由\n" +
    "为什么是这个而不是别的。\n\n" +
    "## 代价与放弃的选项\n" +
    "明确的坏处，以及被否掉的替代方案。\n\n" +
    "## 重新评估的触发条件\n" +
    "出现什么情况时这篇要重写。\n" +
    "```\n",
});

/** 新项目的 package.json 独立生成，不继承本仓库的业务依赖。 */
outputs.push({
  rel: "package.json",
  content:
    JSON.stringify(
      {
        name:
          PROJECT_NAME.replace(/[^A-Za-z0-9._-]/g, "-").toLowerCase() ||
          "new-project",
        version: "0.1.0",
        private: true,
        description: PROJECT_NAME,
        license: "UNLICENSED",
        type: "commonjs",
        engines: { node: ">=24" },
        scripts: {
          verify: "node scripts/verify.mjs",
          test: "node --test tests/*.test.mjs",
          "secret-scan": "node scripts/secret-scan.mjs",
          "structure-check": "node scripts/structure-check.mjs",
          "encoding-check": "node scripts/encoding-check.mjs",
          "index-check": "node scripts/index-check.mjs",
          "adr-check": "node scripts/adr-check.mjs",
          "doc-sync-check": "node scripts/doc-sync-check.mjs",
          "disk-audit": "node scripts/disk-credential-audit.mjs",
        },
      },
      null,
      2
    ) + "\n",
});

/** 新项目必须自带 .gitignore，否则第一次提交就可能把产物带上去。 */
outputs.push({
  rel: ".gitignore",
  content: [
    "node_modules/",
    "__pycache__/",
    "*.pyc",
    ".venv/",
    "venv/",
    "",
    "*.log",
    "logs/",
    ".DS_Store",
    "Thumbs.db",
    "",
    "dist/",
    "build/",
    ".next/",
    ".vercel/",
    "",
    "# 生产产物与临时区",
    "outputs/",
    "tmp/",
    "99_归档_临时/",
    "",
    "# 凭据：绝不进仓库（红线 S-010）",
    ".env",
    ".env.*",
    "!.env.example",
    "*.pem",
    "*.key",
    "*.p12",
    "*.pfx",
    "credentials.json",
    "*-credentials.json",
    "",
  ].join("\n"),
});

if (dryRun) {
  for (const o of outputs) process.stdout.write("[dry-run] 将写入 " + o.rel + "\n");
  process.stdout.write(
    "\n[new-project] 预演完成：" + outputs.length + " 个文件，未写入任何内容。\n"
  );
  process.exit(0);
}

let written = 0;
for (const o of outputs) {
  const dest = path.join(TARGET, o.rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, o.content, "utf8");
  written++;
}

process.stdout.write(
  "[new-project] 已生成 " + written + " 个文件 → " + TARGET + "\n\n" +
    "下一步：\n" +
    "  1. cd " + TARGET + "\n" +
    "  2. npm run verify           # 确认骨架完整，必须为绿\n" +
    "  3. git init -b main && git add -A && git commit -m \"chore: 初始化工程骨架\"\n" +
    "  4. 用 docs/prompts/01-新项目启动.md 做第一轮审计\n\n" +
    "注意：README.md 的「待改写清单」列出的文件目前仍是上一项目的描述，\n" +
    "必须按本项目真实情况改写，不要留着。\n"
);
process.exit(0);
