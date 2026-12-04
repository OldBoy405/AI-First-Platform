# 2026-12-04-crctl-test-outbox-delivery 测试报告

> 测试日期：2026-12-04
> 测试环境：Windows 11 (`win32`)，Node.js `v24.15.0`，STDD `3.0.8`（`project.yaml` 声明 `stdd_version: 3.0.7`）
> 被测版本：`49d49b339d8326bed110ed2cd8f1c3d35238a24b`（branch `1204-1`）
> 选定 run：`8786e7ee-f205-481b-9646-6e9921191d76`（`validation/runs/8786e7ee-f205-481b-9646-6e9921191d76/tc-evidence.json`）

## 一、总体概况

| 指标 | 数值 |
|------|------|
| Agent Verify Checkpoints (`crctl-test-outbox-delivery`) | 8/8 通过（0 失败，8/8 TC 自动通过） |
| 全量测试文件数 | 105（`crctl` 101 + `output-guard` 3 + `pipeline-templates` 1） |
| 全量测试顶层用例总数 | 2390（`crctl` 2284 + `output-guard`/`pipeline-templates` 106） |
| 并发全量实际通过 / 失败 / 跳过 | 2387 / 3 / 0（99.87%，`suite-gate.mjs` 耗时 `764s`，`exit_code: 1`，`skipped_file_level: 0`） |
| 失败复核 | 隔离测试缺受限身份配置；另外两项并发失败独立重跑通过（`fault-harness` `9/9`、`crctl.test.mjs` `318/318`），根因未确定；原全量结果仍为 block |
| Lint / 契约 / 结构检查 | 全部通过（0 findings / 0 errors） |

### 1.1 覆盖率义务（计划声明）

> 覆盖率义务由证据计划 `test-plan.md` §6 的 `coverage` 声明：`not_applicable`（原因：`Tools 为 Node.js 栈，STDD 覆盖率采集当前仅支持 pytest-cov`）。**本次运行无代码行/分支覆盖率测量保证（no coverage guarantee）**；所有行为契约由 8 个 TC/CP 与 2390 个全量测试用例验证。

## 二、按模块统计（候选 `49d49b339d8326bed110ed2cd8f1c3d35238a24b`）

| 测试模块 / 检查命令 | 文件数 | 用例数 | 通过 | 失败 | 跳过 | 说明 |
|---|---|---|---|---|---|---|
| `stdd agent verify crctl-test-outbox-delivery` | 5 | 8 CP | 8 | 0 | 0 | 8/8 TC 全部自动通过（run `8786e7ee-f205-481b-9646-6e9921191d76`） |
| `test-cr.test.mjs` + `test-cr-read-memory.test.mjs` | 2 | 51 | 51 | 0 | 0 | 含新增 `TCTOB001`–`TCTOB005`（5 项）与既有 46 项 |
| `controlled-shell-rules.test.mjs` + `cr-id-format.test.mjs` + `pipeline-structure.test.mjs` | 3 | 43 | 43 | 0 | 0 | `TCCSS001`–`002` 验证 4 形状放行、`trace.tests*` 拒绝与文档同步 |
| `output-guard/test/*.test.mjs` + `pipeline-templates/*.test.mjs` | 4 | 106 | 106 | 0 | 0 | 全部通过，耗时约 2s |
| `suite-gate.mjs --run`（`skills/shared/crctl/scripts/test/*.test.mjs`） | 101 | 2284 | 2281 | 3 | 0 | 98/101 文件通过，耗时 `764s`，`exit_code=1`，详见 §四 |
| `fault-harness.test.mjs`（独立复核） | 1 | 9 | 9 | 0 | 0 | 并发跑报 `TX_LOCK_HELD`；独立跑 `9/9` 通过，根因未确定 |
| `crctl.test.mjs`（独立复核） | 1 | 318 | 318 | 0 | 0 | 并发跑一项报 `INTERNAL_ERROR`；独立跑 `318/318` 通过，根因未确定，耗时 `268s` |
| `lint-prompts.mjs` / `check-agents-contract.mjs` / `check-skill-matrix.mjs` / pipeline JSON | — | — | 4 | 0 | 0 | 0 findings，10 agents / 56 active skills / JSON 全校验通过 |

## 三、E2E 测试结果

`quality.yaml` 未启用独立 `quality.e2e`（`N/A`）；本次 CLI E2E 行为已通过 `TCTOB001`–`TCTOB005` 在真实 git 临时工作树与真实 `crctl.mjs` 子进程下验证。

## 四、失败项详细分析（`suite-gate.mjs --run` 并发 run）

### 4.1 `execution-control-isolation.test.mjs:76` — 宿主隔离凭据未配置

- **现象**：`AIFI45_ISOLATION_PROFILE / AIFI45_ISOLATION_AGENT 未设置：隔离证明不能空跑`（同时触发 `SUITE_COUNT_BELOW_BASELINE_WARN: 1 < 3`）。
- **根因**：当前 Windows 宿主环境未配置受限隔离账号，属既有宿主环境前置项，与本 change 无关。
- **影响**：受限身份隔离保证未验证，全量套件因此未通过。

### 4.2 `fault-harness.test.mjs:159` — 并发运行锁冲突

- **现象**：`TX_LOCK_HELD: 锁 ledger-review-CR-T1-tech-design 被同机活进程持有（pid=27500）`；独立执行 `fault-harness.test.mjs` 9/9 通过（exit 0）。
- **根因**：未确定。日志提及 PID 复用的防护，但不能据此断定实际发生 PID 复用；单独重跑通过不能排除回归。

### 4.3 `crctl.test.mjs:2732` — 并发运行 `owner-set` 返回 `INTERNAL_ERROR`

- **现象**：并发跑中第 97 条实际返回 `INTERNAL_ERROR`，期望 `ILLEGAL_LEDGER_STATE`；独立执行 `crctl.test.mjs` 318/318 通过（exit 0，268s），单用例重跑也通过。
- **根因**：未确定。日志未给出内部错误详情，不能断言是目录争用或排除回归。

## 五、功能/测试覆盖对照

| 能力 / 需求 | 涉及文件 | 已验证 TC / CP | 缺口 |
|---|---|---|---|
| `crctl-test-outbox` (`REQ-TOB-001..003` / `SC-TOB-001..006`) | `crctl.mjs`, `workspace-transactions.mjs`, `test-cr.test.mjs` | `TC-TOB-001..006` / `CP-TOB-001..006` | 无（注：Multica 侧端到端消费需随用户发布流程在隔离栈实机验证） |
| `controlled-shell-git-show-shapes` (`REQ-CSS-001` / `SC-CSS-001..002`) | `rules.json`, `SKILL.md`, `CUSTOM.md`, `controlled-shell-rules.test.mjs`, `gate-registry.json` | `TC-CSS-001..002` / `CP-CSS-001..002` | 无（Multica `crevents_test.go` 见已知跨仓说明） |

## 五-B、多路并行 Review 结果

### Review 迭代历史

| 轮次 | C | H | M | L | 状态 |
|---|---|---|---|---|---|
| 1 | 0 | 0 | 4 | 4 | 已处置全部 Tools 侧意见并重新取证 |

### 最终 Review 汇总

| 维度 | Critical | High | Medium | Low | 总计 | 模型配置 |
|---|---|---|---|---|---|---|
| 代码质量 (`code`) | 0 | 0 | 2 | 1 | 3 | `GBGemini/gemini-4-neon:xhigh` |
| 测试/配置 (`test_config`) | 0 | 0 | 1 | 2 | 3 | `GBGemini/gemini-4-hydrogen:high` |
| 文档/Skills (`docs_skills`) | 0 | 0 | 1 | 1 | 2 | `GBGemini/gemini-4-hydrogen:high` |

### Review 已修复问题

| # | 严重性 | 文件 | 问题 | 状态 |
|---|---|---|---|---|
| 1 | M | `skills/shared/crctl/scripts/test/gate-registry.json:153` | `test-cr.test.mjs` 基线用例数仍为 `31`，未同步为 `37` | ✅ 已修复 |
| 2 | M | `skills/shared/controlled-shell/SKILL.md:9` | 头部版本号 `v0.3.0` 与历史记录表 `v0.3.1` 不一致 | ✅ 已修复 |
| 3 | L | `skills/shared/crctl/scripts/test/controlled-shell-rules.test.mjs:3-5` | 顶部背景注释仍保留已清理的 `trace.tests*` 说明 | ✅ 已修复 |
| 4 | L | `test-plan.md` §6 `inputs` | 未列出 4 个测试辅助/门禁依赖文件（`durable-tx.mjs`、`merge-fixture.mjs`、`grant-fixture.mjs`、`assertion-sources.mjs`） | ✅ 已增补 |

### Review 已知跨仓说明（Tools-only 范围外，不修改）

1. **Multica `crevents_test.go:983-986` (`TestProposedSnapshotReadShapes`)**：当设置 `MULTICA_CONTROLLED_SHELL_RULES` 指向 Tools 仓真实 `rules.json` 时，该测试仍断言 `trace.tests*` 放行；需在 Multica 侧另行同步删除该过时断言（用户指示本 change 仅改 Tools 仓）。
2. **Multica `runner_code.go:234` (`validCodeTestFacts`)**：当前 `codeRunCommit` 恒返回 `""`；若后续 Multica 启用 `execution_context.commit_sha` 校验顶层 `facts.SourceRevision`，需注意多仓测试计划不存在单一顶层仓库修订号。

## 六、设计调整说明

详见 [design-adjustments.md](design-adjustments.md)（无架构或行为偏离，仅同步项与注释/基线修补）。

## 七、修复确认记录

| 问题 | 修复文件 | 状态 |
|---|---|---|
| `test-cr.test.mjs:810` 注释含裸 `crctl test` 触发 `caller-09` | `skills/shared/crctl/scripts/test/test-cr.test.mjs` | ✅ 已修复并重跑 `caller-contract.test.mjs` 17/17 通过 |
| `gate-registry.json` 基线计数、SKILL.md 版本号与注释同步 | `gate-registry.json` / `SKILL.md` / `controlled-shell-rules.test.mjs` | ✅ 已修复并重新提交至 `49d49b33` |

## 七-B、经验库更新

### 本次新增经验

| 经验ID | 类别 | 模式 | 严重程度 | 发现阶段 |
|---|---|---|---|---|
| `EXP-2026-0011` | `(k) 契约断层` | 测试文件注释中的裸 `crctl <subcmd>` 提及被 `caller-contract.test.mjs#caller-09` 扫描为缺显式 `--workspace` | medium | BUILD |

### 本次命中已有经验（复用）

| 经验ID | 类别 | 模式 | 命中阶段 |
|---|---|---|---|
| `EXP-2026-0002` | `(k) 契约断层` | `design` 文件范围与 `spec` 一致（含 `gate-registry.json`） | SPEC / BUILD |
| `EXP-2026-0003` | `(m) Agent CP 失败` | 命令型 CP 锚定具体 TAP 用例数与输出 | SPEC / BUILD |
| `EXP-2026-0004` | `(j) 覆盖真空` | Windows 下不使用带引号 glob 交 `node --test` | SPEC / BUILD |
| `EXP-2026-0008` | `(d) 上下文丢失` | 硬约束直接保留于设计「方案」段（`testCr` 切片签名与 EOF 不变） | SPEC / BUILD |
| `EXP-2026-0010` | `(j) 覆盖真空` | 4 Requirement / 8 Scenario 与 8 TC/CP 全覆盖 | SPEC / BUILD |

### 经验统计

| 指标 | 数值 |
|---|---|
| 本次新增 | 1 条 |
| 本次复用 | 5 条 |
| 经验库总计 | 11 条 |

## 八、结论

候选提交 `49d49b339d8326bed110ed2cd8f1c3d35238a24b` 已满足全部受审 Specs 与验收标准：
- `stdd agent verify` 8/8 CPs / 8/8 TCs 全通过；
- `stdd ci check-failures` 9/9 通过（0 错误、0 警告）；
- `output-guard` + `pipeline-templates`（106/106）、`lint-prompts`（0 findings）、`check-agents-contract`、`check-skill-matrix` 全部通过；
- `suite-gate.mjs --run` 2281/2284 通过、结论为 block；隔离测试缺少宿主配置，其余两项独立重跑通过但根因未确定。不能将单跑结果替代全量套件通过。

### 8.1 质量信号汇总

| 信号源 | 状态 | 备注 |
|---|---|---|
| 单元/集成测试 | ❌ 全量门禁 block | `agent verify` 8/8；`output-guard`+`pipeline` 106/106；`suite-gate` 2281/2284，两项单跑通过但根因未确定，隔离测试未完成 |
| E2E 测试 | ✅（CLI E2E 集成在 `TCTOB001`–`TCTOB005`） | `quality.e2e` 未独立启用（N/A） |
| Lint | ✅ | `lint-prompts.mjs` 0 findings |
| 契约/结构检查 | ✅ | `check-agents-contract.mjs`、`check-skill-matrix.mjs`、pipeline JSON 解析全部通过 |
| 覆盖率 / Coverage | 豁免（`not_applicable`） | Tools 为 Node.js 栈，STDD 覆盖率采集当前仅支持 pytest-cov — **无覆盖保证** |
| build.md C4 失败模式检查 | ✅（9/9 CLI 项 + 人工复核） | 证据：`validation/runs/8786e7ee-f205-481b-9646-6e9921191d76/`；缺口：1) `coverage` 按计划豁免无行级覆盖率；2) `execution-control-isolation` 缺宿主环境变量未验证；3) Multica `crevents_test.go` 需在 Multica 侧另行同步 |
