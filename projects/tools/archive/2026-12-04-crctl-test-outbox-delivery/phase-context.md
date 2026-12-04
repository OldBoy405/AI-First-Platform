# Phase Context — 2026-12-04-crctl-test-outbox-delivery

---

## Phase 1: UNDERSTAND (completed 2026-12-04T18:50:24)

### 关键决策
- **需求边界确定**：仅改 Tools 仓修复 `crctl test` 未发射 outbox 测试事实事件的问题，并清理 `rules.json` 中死规则 `trace.tests*`；Multica 侧已另行完成，本 change 不碰 Multica 仓或原隔离现场（详见 `canonical/proposals/2026-12-04-crctl-test-outbox-delivery.yaml`）。
- **白名单范围裁定**：删除 `trace.tests[.yml|.yaml|.json]`；保留 `--name-only --format= <40hex>`（Multica `pkg/gitguard/gitguard_test.go:422` 强依赖）与 `test-report.md`（真实产物且兼容 `crevents_test.go:997`）。
- **执行模式定级**：用户选择 `thorough`（复杂度评分 7/17）。

### 用户关注点
- 最小完整、优先复用既有能力、减少冗余、不过度防御；不新增事件类型/表/新模块/自动 `git commit`/`trace.tests*` 副本，payload 直接从内存结果构造，不二次解析 markdown/yaml。

### 被否决的方向
- 并入既有 active change（`2026-11-30-cr-controlled-registration`）或 `2026-12-04-run-ownership-boundary` — 原因：保持独立 STDD change，避免混改。
- 一并删除 `--name-only --format=` 与 `test-report.md` — 原因：破坏跨仓真实单测依赖。

### 产出物清单
- `canonical/proposals/2026-12-04-crctl-test-outbox-delivery.yaml`
- `proposal.md` — Gate 1 已确认（`2026-12-04T18:50:24`，`580671d8996b934a8e541edb51cc54b916b07491a169b8dc72b6b1e54c8d6ecb`）

---

## Phase 2: SPEC (completed 2026-12-04T19:09:27)

### 关键技术决策
- **决策 1（发射接缝）**：保持 `workspace-transactions.mjs#testCr` 签名及 EOF 位置不变，仅在 `buildTestResponse` 及 4 处返回点透出已有 `inputDigest`；在 `crctl.mjs#cmdTest` 成功后统一调用 `emitOutboxEventOnce(dataWs, ...)` 并返回 `{ ...result, outbox }`。排除直接改动 `testCr` 签名注入回调（会破坏 `test-cr-read-memory.test.mjs` 的精确字面量源码切片）及仅在 `changed: true` 时发射（会阻断首次落盘失败后的幂等补发）。
- **决策 2（Outbox 载荷与去重）**：`event_kind="review"`、`commit_sha="pending:test:<attempt>:<inputDigest前16位>"`、不设 `dedup_name`（保持 ISO 时间戳文件序），`payload` 省略 `verdict` 以走 Multica `applyReview` 的 `factsOnly = true` 路径，`commands[]` 直接从内存映射。排除随机 SHA、固定 `dedup_name` 及二次解析 `test-report.md`。
- **决策 3（白名单清理）**：仅删 `rules.json` 中 `git[sub="show"].shapes` 第 5 条 `trace.tests*`，保持 `callers: ["*"]` 与其余 4 种形状；同步 `controlled-shell/SKILL.md`、`CUSTOM.md#CUSTOM-TODO-017` 与 `controlled-shell-rules.test.mjs`。

### 经验触发记录
- `EXP-2026-0002`：8 文件完整变更范围已写入 `design.md` 与 `test-plan.md#inputs`。
- `EXP-2026-0003` / `EXP-2026-0004`：8 个命令型 CP 全用显式路径 + ASCII 用例令牌 + 具体观测断言（`--test-concurrency=1` + 精确 `# tests` / `# pass` / `# fail 0`）。
- `EXP-2026-0008`：全部硬约束直接写在 `design.md` 各决策「方案」段。
- `EXP-2026-0010`：4 个 Requirement 共 8 个 Scenario 与 8 个 TC/CP 一一对应全覆盖。

### 已知坑点 / 注意事项
- `test-cr-read-memory.test.mjs` 按精确字符串 `'export async function testCr(ctx, { cr, workspace, planPath }) {'` 到 EOF 切片 `workspace-transactions.mjs`，不可改动 `testCr` 签名或其内部结构，也不可在 `testCr` 内部引用 `emitOutboxEventOnce` 等外部符号。
- `test-cr.test.mjs` 当时顶层 32 个测试，新增 `TCTOB001`–`TCTOB005`（5 项）后与 `test-cr-read-memory.test.mjs`（14 项）合计 51 项；BUILD 核实 `gate-registry.json` 的 `manifest.cases` 含测试计数，已同步 31 → 37。

### 产出物清单
- `design.md` — Gate 2 已确认（`2026-12-04T19:09:27`）
- `canonical/specs/code/crctl-test-outbox.yaml` → `specs/crctl-test-outbox/spec.md`（3 REQ / 6 SC）
- `canonical/specs/code/controlled-shell-git-show-shapes.yaml` → `specs/controlled-shell-git-show-shapes/spec.md`（1 REQ / 2 SC）
- `canonical/specs/agent/crctl-test-outbox-delivery.yaml`（8 CP）
- `test-plan.md`（8 TC，13 个 project inputs，已通过 `agent verify --dry-run`）

---

## Phase 3: BUILD (completed verification — pending Gate 3)

### 实施与验证摘要
- **候选提交**：`49d49b339d8326bed110ed2cd8f1c3d35238a24b`（branch `1204-1`，8 个受审文件：`crctl.mjs`、`workspace-transactions.mjs`、`rules.json`、`controlled-shell/SKILL.md`、`CUSTOM.md`、`controlled-shell-rules.test.mjs`、`test-cr.test.mjs`、`gate-registry.json`）。
- **切片完成**：S1 (`crctl-test-outbox`: 6/6 TC, 5 new tests) 与 S2 (`controlled-shell-git-show-shapes`: 2/2 TC, 0 new tests) 均按 RED → GREEN → VERIFY 完成并登记。
- **C1 三路并行评审**：`code` (`GBGemini/gemini-4-neon:xhigh`)、`test_config` (`GBGemini/gemini-4-hydrogen:high`)、`docs_skills` (`GBGemini/gemini-4-hydrogen:high`)；发现的 `gate-registry.json` (`31 -> 37`)、`SKILL.md:9` (`v0.3.0 -> v0.3.1`)、`controlled-shell-rules.test.mjs` 顶部注释及 `test-plan.md#inputs` (+4 辅助文件) 均已闭环。
- **C2 正式取证**：
  - `stdd agent verify` (run `8786e7ee-f205-481b-9646-6e9921191d76`): **8/8 CPs / 8/8 TCs 通过**，`stdd ci check-failures` **9/9 通过**。
  - `lint-prompts.mjs` (0 findings)、`check-agents-contract.mjs`、`check-skill-matrix.mjs`、pipeline JSON 解析全部通过。
  - `output-guard` + `pipeline-templates`: **106/106 通过**；`suite-gate.mjs --run` (`101` 文件 `2284` 用例，`764s`): `2281/2284`、门禁 block。隔离测试缺受限身份配置；另两项在并发中失败、独立执行分别 `9/9` 与 `318/318` 通过，但根因未确定，不能据此认定全量通过。
- **新增经验**：`EXP-2026-0011`（测试文件注释中裸 `crctl <subcmd>` 触发 `caller-contract.test.mjs#caller-09`）。

### 下一步
- 修正全量失败分析后重新预览 Gate 3，等待用户对最新指纹的显式确认；通过后进入 Phase 4: DELIVER。
