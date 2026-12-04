# 2026-12-04-crctl-test-outbox-delivery 测试方案与详细案例

> 版本：v1.0
> 创建日期：2026-12-04
> 对应 Phase 2 Spec：`specs/crctl-test-outbox/spec.md`、`specs/controlled-shell-git-show-shapes/spec.md`

## 一、测试策略

### 1.1 测试金字塔

- **单元测试（约 25%）**：真实 `skills/shared/controlled-shell/rules.json` 的 `git[sub="show"]` 放行/拒绝表正则匹配及文档同步检查（`controlled-shell-rules.test.mjs`），以及 `testCr` 内存沙箱恢复/读取边界测试（`test-cr-read-memory.test.mjs`）。
- **CLI 端到端集成测试（约 75%）**：通过真实 `node skills/shared/crctl/scripts/crctl.mjs test ...` 子进程在临时 Git 仓库与 CR worktree 夹具中运行 `crctl test`，端到端核验 `{installRoot}/.crctl/outbox/*.json` 的完整事件 JSON、确定性 `commit_sha`、去重行为、自修复轮次推进、错误零发射与审计降级（`test-cr.test.mjs`）。
- **全量回归**：执行 `node skills/shared/crctl/scripts/test/suite-gate.mjs --run` 确认无跨模块回归及 `gate-registry.json` 无漂移。

### 1.2 测试原则

- 全部测试在独立临时目录构造 Git 仓与 CR worktree 夹具并在 `finally` 中清理，不依赖外部网络、不污染工作区。
- 所有断言必须校验可区分对错的具体观测值（outbox 文件数量、完整 JSON 字段与值、`commit_sha` 精确格式、`exitCode`/`timedOut`/`sourceRevision`、Git HEAD 不变、audit 日志条目、规则数量与正则匹配结果），绝不只断言退出码 0 或 PASS 标签。
- 命令型 CP 使用显式文件路径与 ASCII 令牌过滤（`--test-name-pattern=TCTOB001` 等），不依赖通配符展开，跨 Windows `cmd.exe` 与 POSIX shell 一致。
- 验证边界聚焦正常使用场景下的漏发、幂等重放、自修复轮次与死规则清理，不编写对抗性防篡改测试。

### 1.3 已有测试资产

| 测试文件 | 用例数 | 类型 | 覆盖范围 |
|----------|--------|------|----------|
| `skills/shared/crctl/scripts/test/test-cr.test.mjs` | 32 | 单元 + CLI E2E | `parseTestPlan`、`testCr` 原子落盘、pass/block、幂等重放、轮次推进、溢出与日志 |
| `skills/shared/crctl/scripts/test/test-cr-read-memory.test.mjs` | 14 | 内存沙箱单元 | `testCr` 源码切片恢复与读取边界 |
| `skills/shared/crctl/scripts/test/controlled-shell-rules.test.mjs` | 2 | 单元 | `rules.json` `git[sub="show"]` 放行表与拒绝表 |
| `skills/shared/crctl/scripts/test/cr-id-format.test.mjs` | 6 | 单元 | CR-ID 正则与 `rules.json` show 形状一致性 |
| `skills/shared/crctl/scripts/test/pipeline-structure.test.mjs` | 35 | 结构单元 | Pipeline / Skill / `rules.json` `show.callers=["*"]` 契约 |

---

## 二、详细测试案例

### 功能 1：`crctl test` outbox 测试事实事件上报（`crctl-test-outbox`）

对应 `REQ-TOB-001`、`REQ-TOB-002`、`REQ-TOB-003`

#### 案例 1.1 — pass 场景产出完整 outbox 事件且无 git commit / trace.tests*

| 字段 | 内容 |
|------|------|
| **ID** | TC-TOB-001 |
| **对应 Spec** | `crctl-test-outbox/spec.md` → Scenario: `SC-TOB-001` |
| **优先级** | P0 |
| **预置条件** | 临时 KB 仓库 + CR worktree（`CR-TEST-1`，`status: developing`，含 `owners.test`），记录 CR 分支初始 HEAD；准备 2 条成功命令的 `cr-test-plan/v1` 临时计划 |
| **输入** | 运行 `crctl test CR-TEST-1 --plan <plan> --workspace <crWs>` |
| **预期结果** | 退出码 0；返回 `status="pass"`、`attempt=1`、64 位 hex `inputDigest`、非空 `outbox` 文件名；`{installRoot}/.crctl/outbox/` 恰好 1 个 `.json` 文件，内容为 `event_kind="review"`、`cr_id="CR-TEST-1"`、`commit_sha="pending:test:1:"+inputDigest.slice(0,16)`、`actor` 非空、`payload` 精确包含 `cr-id`、`stage="test"`、`attempt=1`、`test-status="pass"`、无 `verdict` 字段、`commands` 逐条匹配内存结果的 `commandDigest`/`exitCode=0`/`timedOut=false`/`sourceRevision=HEAD`；CR 分支 HEAD 未变；CR 目录下无 `trace.tests*` |
| **当前状态** | ❌ 测试缺（待 BUILD 新增 `TCTOB001`） |

#### 案例 1.2 — block 场景（非零退出与超时）产出 block outbox 事件

| 字段 | 内容 |
|------|------|
| **ID** | TC-TOB-002 |
| **对应 Spec** | `crctl-test-outbox/spec.md` → Scenario: `SC-TOB-002` |
| **优先级** | P0 |
| **预置条件** | 同 TC-TOB-001 的 CR worktree；准备 2 条命令的计划：命令 1 `process.exit(2)`，命令 2 `setTimeout` 超时（`timeoutSeconds: 1`） |
| **输入** | 运行 `crctl test CR-TEST-1 --plan <plan> --workspace <crWs>` |
| **预期结果** | 退出码 0；返回 `status="block"`、`attempt=1`；`{installRoot}/.crctl/outbox/` 恰好 1 个 `.json` 文件，`event_kind="review"`、`commit_sha="pending:test:1:"+inputDigest.slice(0,16)`、`payload["test-status"]="block"`、`payload.stage="test"`、`payload.attempt=1`、无 `verdict`；`payload.commands[0]` 为 `exitCode=2, timedOut=false`，`payload.commands[1]` 为 `exitCode=null, timedOut=true`，两者均携带 `commandDigest` 与 `sourceRevision` |
| **当前状态** | ❌ 测试缺（待 BUILD 新增 `TCTOB002`） |

#### 案例 1.3 — 相同 `inputDigest` 幂等重放不重复发且缺文件时可补发

| 字段 | 内容 |
|------|------|
| **ID** | TC-TOB-003 |
| **对应 Spec** | `crctl-test-outbox/spec.md` → Scenario: `SC-TOB-003` |
| **优先级** | P0 |
| **预置条件** | 同 TC-TOB-001 的 CR worktree；先运行 1 次确定性输出 plan 产出 `attempt=1` 与 1 个 outbox 文件 |
| **输入** | 1) 保留 outbox 文件，以完全相同的 plan 与仓状态再次运行 `crctl test`；2) 删除该 outbox 文件模拟首次缺失后，再以相同 plan 重放 `crctl test` |
| **预期结果** | 第 2 次返回 `changed=false`、`attempt=1`、与第 1 次相同的 `inputDigest` 与 `outbox` 文件名，outbox 目录仍仅有 1 个文件且内容未变；第 3 次（删除后重放）返回 `changed=false` 并补发 1 个文件，其 `commit_sha` 与第 1 次完全一致（`pending:test:1:<inputDigest前16位>`） |
| **当前状态** | ❌ 测试缺（待 BUILD 新增 `TCTOB003`） |

#### 案例 1.4 — 第 2 轮自修复产出独立事件与不同确定性去重键

| 字段 | 内容 |
|------|------|
| **ID** | TC-TOB-004 |
| **对应 Spec** | `crctl-test-outbox/spec.md` → Scenario: `SC-TOB-004` |
| **优先级** | P0 |
| **预置条件** | 同 TC-TOB-001 的 CR worktree；第 1 轮运行失败测试脚本产生 `attempt=1`、`block` 与第 1 条 outbox 事件 |
| **输入** | 在 CR worktree 提交修复代码（更新 HEAD 并使测试通过），再次运行 `crctl test` |
| **预期结果** | 第 2 轮返回 `changed=true`、`attempt=2`、`status="pass"`；`{installRoot}/.crctl/outbox/` 共存在 2 个 `.json` 事件文件且文件名不同；第 2 条事件 `commit_sha="pending:test:2:"+r2.inputDigest.slice(0,16)` 与第 1 条 `commit_sha` 不同且均以 `pending:` 开头；第 2 条 `payload.attempt=2`、`payload["test-status"]="pass"`、`payload.commands[0].exitCode=0`、`sourceRevision` 等于修复后的新 HEAD |
| **当前状态** | ❌ 测试缺（待 BUILD 新增 `TCTOB004`） |

#### 案例 1.5 — 前置/启动失败零发射及 `CRCTL_OUTBOX_FAIL` 审计降级

| 字段 | 内容 |
|------|------|
| **ID** | TC-TOB-005 |
| **对应 Spec** | `crctl-test-outbox/spec.md` → Scenario: `SC-TOB-005` |
| **优先级** | P1 |
| **预置条件** | 同 TC-TOB-001 的 CR worktree |
| **输入** | 1) 以 `--cmd "echo hi"` 运行；2) 以不存在的 executable 计划运行；3) 以有效计划并在环境变量设置 `CRCTL_OUTBOX_FAIL=1` 运行；4) 取消 `CRCTL_OUTBOX_FAIL` 后原计划重放 |
| **预期结果** | 场景 1、2 均退出码 1 且 `{installRoot}/.crctl/outbox/` 为 0 个事件文件；场景 3 退出码 0、四类 authority 正常发布、返回 `outbox=null`、outbox 目录 0 文件、`{installRoot}/.crctl/audit.log` 包含 `kind="outbox"` 与 `result="EMIT_FAILED"`；场景 4 重放成功补发 1 个 outbox 文件且 `changed=false` |
| **当前状态** | ❌ 测试缺（待 BUILD 新增 `TCTOB005`） |

#### 案例 1.6 — 既有 `testCr` 与内存沙箱全量回归

| 字段 | 内容 |
|------|------|
| **ID** | TC-TOB-006 |
| **对应 Spec** | `crctl-test-outbox/spec.md` → Scenario: `SC-TOB-006` |
| **优先级** | P0 |
| **预置条件** | 已完成 `workspace-transactions.mjs` 与 `crctl.mjs` 改动及 `TCTOB001`–`TCTOB005` 新增用例 |
| **输入** | 运行 `node --test --test-reporter=tap --test-concurrency=1 skills/shared/crctl/scripts/test/test-cr-read-memory.test.mjs skills/shared/crctl/scripts/test/test-cr.test.mjs` |
| **预期结果** | 退出码 0，`# tests 51`、`# pass 51`、`# fail 0`（内存沙箱 14 项 + `test-cr` 既有 32 项 + 新增 5 项全绿） |
| **当前状态** | ❌ 待 BUILD 后验证 |

### 功能 2：`controlled-shell` 清理死白名单规则（`controlled-shell-git-show-shapes`）

对应 `REQ-CSS-001`

#### 案例 2.1 — `rules.json` 保留 4 种有效 show 形状且跨文件规则测试通过

| 字段 | 内容 |
|------|------|
| **ID** | TC-CSS-001 |
| **对应 Spec** | `controlled-shell-git-show-shapes/spec.md` → Scenario: `SC-CSS-001` |
| **优先级** | P0 |
| **预置条件** | 已从 `skills/shared/controlled-shell/rules.json` 删除 `trace.tests*` 形状 |
| **输入** | 运行 `controlled-shell-rules.test.mjs`（`TCCSS001`）及 `cr-id-format.test.mjs`、`pipeline-structure.test.mjs` |
| **预期结果** | `show.shapes.length === 4`、`show.callers` 为 `["*"]`；保留的 `--name-only --format= <40hex>`、`test-report.md`、`review-annotations/*.yml`、`_backlog.yml`/`_history.yml`/`cr.md`（含账本式 KEY）全部放行；3 个测试文件共 43 项全通过（`# fail 0`） |
| **当前状态** | ❌ 需更新 `controlled-shell-rules.test.mjs` 放行表并断言 `shapes.length === 4` |

#### 案例 2.2 — `rules.json` 拒绝全部 `trace.tests*` 变体且文档同步

| 字段 | 内容 |
|------|------|
| **ID** | TC-CSS-002 |
| **对应 Spec** | `controlled-shell-git-show-shapes/spec.md` → Scenario: `SC-CSS-002` |
| **优先级** | P0 |
| **预置条件** | 已更新 `rules.json`、`skills/shared/controlled-shell/SKILL.md`、`CUSTOM.md` 与 `controlled-shell-rules.test.mjs` |
| **输入** | 运行 `controlled-shell-rules.test.mjs`（`TCCSS002`） |
| **预期结果** | 既有 11 种近似形状及新增的 5 种 `trace.tests*` 样本（`trace.tests`、`.yml`、`.yaml`、`.json` 及 `CR-AFP-2026-1000/trace.tests.yml`）全部被拒绝；`SKILL.md` `show` 表格行与 `CUSTOM.md#CUSTOM-TODO-017` 均声明 4 种形状且不再将 `trace.tests` 列为放行规则 |
| **当前状态** | ❌ 需更新 `controlled-shell-rules.test.mjs` 拒绝表与文档一致性断言 |

---

## 三、测试执行矩阵

| 功能模块 | 单元测试 | CLI 集成 / E2E | 回归套件 | 状态 |
|----------|---------|----------------|---------|------|
| `crctl test` outbox 事件发射（`pass`/`block`/幂等/第 2 轮/失败降级） | `test-cr-read-memory.test.mjs`（14） | `test-cr.test.mjs`（`TCTOB001`–`TCTOB005` + 既有 32） | `suite-gate.mjs --run` | 🔴 待实现 |
| `controlled-shell` `git show` 白名单清理与文档同步 | `controlled-shell-rules.test.mjs`（`TCCSS001`–`TCCSS002`） | `cr-id-format.test.mjs` + `pipeline-structure.test.mjs` | `suite-gate.mjs --run` | 🔴 待实现 |

---

## 四、回归风险矩阵

| 风险区域 | 本次改动 | 已有回归保护 | 风险等级 |
|----------|----------|-------------|---------|
| `workspace-transactions.mjs#testCr` | `buildTestResponse` 增加 `inputDigest`，4 处返回透传 | `test-cr.test.mjs`（32）、`test-cr-read-memory.test.mjs`（14） | 🟡 中 |
| `crctl.mjs#cmdTest` | 新增 `emitOutboxEventOnce(dataWs, ...)` 并返回 `outbox` | `test-cr.test.mjs`、`outbox-emit-memory.test.mjs` | 🟡 中 |
| `controlled-shell/rules.json` | 仅删除 `git[sub="show"].shapes` 第 5 条 `trace.tests*` | `controlled-shell-rules.test.mjs`、`cr-id-format.test.mjs`、`pipeline-structure.test.mjs` | 🟡 中 |
| `controlled-shell/SKILL.md` & `CUSTOM.md` | 更新 `show` 形状说明（5 → 4 种）与版本历史 | `controlled-shell-rules.test.mjs`（`TCCSS002` 文档同步断言）、`pipeline-structure.test.mjs` | 🟢 低 |
| `gate-registry.json` | 同步 `test-cr.test.mjs` 顶层用例基线计数 | `suite-gate.mjs --run` | 🟢 低 |

---

## 五、建议补充顺序

1. **第一优先（P0，Slice 1）**：实现 `buildTestResponse` 透出 `inputDigest` 与 `cmdTest` 调用 `emitOutboxEventOnce`，按 TDD 补齐 `TC-TOB-001`、`TC-TOB-002`、`TC-TOB-003`、`TC-TOB-004` 与 `TC-TOB-006`。
2. **第二优先（P0/P1，Slice 2）**：清理 `rules.json` 的 `trace.tests*` 规则并同步 `SKILL.md`、`CUSTOM.md`、`controlled-shell-rules.test.mjs`，补齐 `TC-TOB-005`、`TC-CSS-001`、`TC-CSS-002` 并更新 `gate-registry.json`。
3. **第三优先（验证收口）**：运行受影响单测、`stdd agent verify`（含 `thorough` 要求的多次确认/全量 `suite-gate.mjs --run`）与三路评审。

---

## 六、同次执行证据计划 / Same-Run Evidence Plan

```stdd-evidence-plan-v1
{
  "task": "crctl-test-outbox-delivery",
  "inputs": [
    {"root": "project", "path": "skills/shared/crctl/scripts/crctl.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/lib/workspace-transactions.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/lib/outbox-contract.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/lib/durable-tx.mjs"},
    {"root": "project", "path": "skills/shared/controlled-shell/rules.json"},
    {"root": "project", "path": "skills/shared/controlled-shell/SKILL.md"},
    {"root": "project", "path": "CUSTOM.md"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/test-cr.test.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/test-cr-read-memory.test.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/controlled-shell-rules.test.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/cr-id-format.test.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/pipeline-structure.test.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/merge-fixture.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/grant-fixture.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/assertion-sources.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/gate-registry.json"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/suite-gate.mjs"}
  ],
  "coverage": {
    "applicability": "not_applicable",
    "reason": "Tools 为 Node.js 栈，STDD 覆盖率采集当前仅支持 pytest-cov"
  },
  "checks": [
    {"tc": "TC-TOB-001", "case_id": "test-outbox-pass-event", "requirement": "REQ-TOB-001", "scenarios": ["SC-TOB-001"], "cp": "CP-TOB-001", "kind": "command", "applicability": "required"},
    {"tc": "TC-TOB-002", "case_id": "test-outbox-block-nonzero-and-timeout", "requirement": "REQ-TOB-001", "scenarios": ["SC-TOB-002"], "cp": "CP-TOB-002", "kind": "command", "applicability": "required"},
    {"tc": "TC-TOB-003", "case_id": "test-outbox-idempotent-replay-and-backfill", "requirement": "REQ-TOB-002", "scenarios": ["SC-TOB-003"], "cp": "CP-TOB-003", "kind": "command", "applicability": "required"},
    {"tc": "TC-TOB-004", "case_id": "test-outbox-round2-repair-distinct-key", "requirement": "REQ-TOB-002", "scenarios": ["SC-TOB-004"], "cp": "CP-TOB-004", "kind": "command", "applicability": "required"},
    {"tc": "TC-TOB-005", "case_id": "test-outbox-failure-zero-emit-and-audit-degrade", "requirement": "REQ-TOB-003", "scenarios": ["SC-TOB-005"], "cp": "CP-TOB-005", "kind": "command", "applicability": "required"},
    {"tc": "TC-TOB-006", "case_id": "test-cr-and-read-memory-full-regression", "requirement": "REQ-TOB-003", "scenarios": ["SC-TOB-006"], "cp": "CP-TOB-006", "kind": "command", "applicability": "required"},
    {"tc": "TC-CSS-001", "case_id": "controlled-shell-show-allow-4-shapes", "requirement": "REQ-CSS-001", "scenarios": ["SC-CSS-001"], "cp": "CP-CSS-001", "kind": "command", "applicability": "required"},
    {"tc": "TC-CSS-002", "case_id": "controlled-shell-show-deny-trace-tests-and-docs-sync", "requirement": "REQ-CSS-001", "scenarios": ["SC-CSS-002"], "cp": "CP-CSS-002", "kind": "command", "applicability": "required"}
  ]
}
```

Gate 2 前预检：`stdd agent verify crctl-test-outbox-delivery --change 2026-12-04-crctl-test-outbox-delivery --dry-run`
