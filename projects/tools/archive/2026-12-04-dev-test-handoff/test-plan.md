# 2026-12-04 测试方案与详细案例

> 版本：1.0
> 创建日期：2026-12-04
> 对应 Phase 2 Spec：`canonical/specs/code/dev-test-handoff.yaml`、`canonical/specs/code/workflow-routing.yaml`、`canonical/specs/agent/dev-test-handoff.yaml`

## 一、测试策略

### 1.1 测试金字塔

本变更不修改生产运行时代码逻辑，聚焦 Tools Skill/Agent 正向交付约定与既有短链可运行性验证：
- **静态合同校验**：既有 `lint-prompts.mjs`、`check-agents-contract.mjs`、`check-skill-matrix.mjs`、`caller-contract.test.mjs`、`contract-scan.test.mjs`、`pipeline-structure.test.mjs`、`emit-registry.test.mjs`。
- **轻量 CLI 端到端短链**：在 `test-cr.test.mjs` 复用 `merge-fixture.mjs`（临时 bare remote + worktree），新增 `TCDTH001`（PASS 短链）与 `TCDTH002`（BLOCK 回修短链）。

### 1.2 测试原则

- 只验证核心短链：`task done → checkpoint → crctl test → checkpoint`，不重造重型 E2E 或重复演练全生命周期。
- 每个关键断言观测具体机器值：worktree `classification === 'healthy'`、`sourceRevision === appHead`、`workspace-freshness --gate review-start` 的 `route === 'continue'`、`crctl next` 的 `next === 'implement-code'`。

### 1.3 已有测试资产

| 测试文件 | 用例数 | 类型 | 覆盖范围 |
|----------|--------|------|----------|
| `skills/shared/crctl/scripts/test/test-cr.test.mjs` | 37 → 39 | 单元 + CLI 集成 | `crctl test`、`test-report.md`、Outbox；新增 2 条交接短链用例 |
| `skills/shared/crctl/scripts/test/merge-fixture.mjs` | — | fixture | 多仓 bare remote + worktree + `requirement/{CR}` 分支 |
| `pipeline-templates/emit-registry.test.mjs` 等 4 项静态/合同检查 | — | 静态校验 | Prompt、Agent 合同、Matrix、Pipeline 结构与 registry digest |

## 二、详细测试案例

### 功能 1：开发期 Skill/Agent 正向交接约定与静态合同

对应 `dev-test-handoff` → `REQ-DTH-001`。

#### 案例 1.1 — 提示词、Agent 合同与 Registry 校验通过

| 字段 | 内容 |
|------|------|
| **ID** | TC-DTH-001 |
| **对应 Spec** | `dev-test-handoff/spec.md` → Scenario: SC-DTH-001 |
| **优先级** | P0 |
| **预置条件** | 三份开发期 Skill（`write-dev-tasks`、`implement-code`、`write-test-report`）与 `agents/dev-agent.md` 已修订完成，未改动 Pipeline 模板。 |
| **输入** | 运行 `lint-prompts.mjs`、`check-agents-contract.mjs`、`check-skill-matrix.mjs`、`emit-registry.test.mjs`、`caller-contract.test.mjs`、`contract-scan.test.mjs`、`pipeline-structure.test.mjs`。 |
| **预期结果** | 全部命令退出码 0，`# fail 0`，`code-core-v1` digest 不变。 |
| **当前状态** | ✅ 既有校验待随改动回归 |

### 功能 2：PASS 主链 `task done → checkpoint → crctl test → checkpoint`

对应 `dev-test-handoff` → `REQ-DTH-002`。

#### 案例 2.1 — PASS 短链交付一致且下游可接续

| 字段 | 内容 |
|------|------|
| **ID** | TC-DTH-002 |
| **对应 Spec** | `dev-test-handoff/spec.md` → Scenario: SC-DTH-002 |
| **优先级** | P0 |
| **预置条件** | `merge-fixture.mjs` 建立含 `kb` 与代码仓的 `developing` CR worktree，存在 1 条 pending TASK 与 1 份通过的 `cr-test-plan/v1` 临时计划。 |
| **输入** | 执行 `crctl task done` → 修改代码并执行 `crctl checkpoint` → 模拟报告分析前置检查并执行 `crctl test` → 写入报告分析并执行 `crctl checkpoint` → 运行 `crctl workspace inspect` 与 `crctl workspace freshness --gate review-start`。 |
| **预期结果** | 实现 `checkpoint` 后各仓均为 `healthy`；`test-report.md` 与 Outbox 事件 `sourceRevision` 等于实现交付的代码仓 HEAD；报告 `checkpoint` 后各仓均为 `healthy`、代码仓 HEAD 不变，且 `workspace-freshness --gate review-start` 返回 `route=continue`。 |
| **当前状态** | ❌ 测试缺（`TCDTH001`） |

### 功能 3：BLOCK 回修链 `crctl test(block) → checkpoint → crctl next`

对应 `workflow-routing` → `REQ-WFR-002`。

#### 案例 3.1 — BLOCK 短链保存证据并回到 `implement-code`

| 字段 | 内容 |
|------|------|
| **ID** | TC-DTH-003 |
| **对应 Spec** | `workflow-routing/spec.md` → Scenario: SC-WFR-002 |
| **优先级** | P0 |
| **预置条件** | 同案例 2.1，实现节点已通过 `crctl task done` 与 `crctl checkpoint` 交付代码提交；本次 `cr-test-plan/v1` 含真实非零退出命令。 |
| **输入** | 执行 `crctl test`（`status=block`）→ 执行 `crctl checkpoint` → 运行 `crctl workspace inspect` 与 `crctl next`。 |
| **预期结果** | `crctl test` 退出码 0 且 `status=block`、Outbox 事件 `test-status=block`；`checkpoint` 后各仓均为 `healthy`；`crctl next` 返回 `next=implement-code`。 |
| **当前状态** | ❌ 测试缺（`TCDTH002`） |

#### 案例 3.2 — `test-cr.test.mjs` 既有全部用例不退化

| 字段 | 内容 |
|------|------|
| **ID** | TC-DTH-004 |
| **对应 Spec** | `dev-test-handoff/spec.md` → Scenario: SC-DTH-002 |
| **优先级** | P1 |
| **预置条件** | `test-cr.test.mjs` 包含既有 37 条用例与新增 2 条短链用例。 |
| **输入** | 运行 `node --test --test-reporter=tap skills/shared/crctl/scripts/test/test-cr.test.mjs`。 |
| **预期结果** | 退出码 0，`# fail 0`。 |
| **当前状态** | ✅ 既有测试待回归 |

## 三、测试执行矩阵

| 功能模块 | 单元测试 | 集成测试 | E2E | 状态 |
|----------|---------|----------|-----|------|
| 静态提示词/合同/Registry | — | `lint-prompts` + 合同测试 | — | 🟡 |
| PASS 交接短链 | — | `test-cr.test.mjs` `TCDTH001` | — | ❌ |
| BLOCK 回修短链 | — | `test-cr.test.mjs` `TCDTH002` | — | ❌ |
| 既有结构化测试回归 | `test-cr.test.mjs` | `test-cr.test.mjs` | — | ✅ |

## 四、回归风险矩阵

| 风险区域 | V1.0 改动 | 已有回归保护 | 风险等级 |
|----------|-----------|-------------|---------|
| 文案改动触发静态白名单告警 | 修改 3 份 Skill 与 `dev-agent.md` | `lint-prompts`、`caller-contract`、`contract-scan` | 🟡 |
| `write-test-report` checkpoint 污染代码仓 | 节点交接增加 checkpoint 步骤 | `TCDTH001` 断言代码仓 HEAD 与 `sourceRevision` 不变 | 🟢 |
| BLOCK 分支未保存导致脏树或错路由 | `write-test-report` BLOCK 分支也 checkpoint | `TCDTH002` 断言 `healthy` + `next=implement-code` | 🟢 |

## 五、建议补充顺序

1. **第一优先**：`TCDTH001`、`TCDTH002`（短链核心验证）。
2. **第二优先**：`lint-prompts` / `caller-contract` / `contract-scan` / `emit-registry` 与 `test-cr.test.mjs` 全量回归。

## 六、同次执行证据计划 / Same-Run Evidence Plan

```stdd-evidence-plan-v1
{
  "task": "dev-test-handoff",
  "inputs": [
    {"root": "project", "path": "skills/develop/write-dev-tasks/SKILL.md"},
    {"root": "project", "path": "skills/develop/implement-code/SKILL.md"},
    {"root": "project", "path": "skills/develop/write-test-report/SKILL.md"},
    {"root": "project", "path": "agents/dev-agent.md"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/test-cr.test.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/gate-registry.json"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/caller-contract.test.mjs"}
  ],
  "coverage": {"applicability": "not_applicable", "reason": "Node 栈与 Skill/Agent 文档变更，STDD 覆盖率检查支持 pytest-cov"},
  "checks": [
    {"tc": "TC-DTH-001", "case_id": "prompts-contracts-and-registry-pass", "requirement": "REQ-DTH-001", "scenarios": ["SC-DTH-001"], "cp": "CP-DTH-001", "kind": "command", "applicability": "required"},
    {"tc": "TC-DTH-002", "case_id": "pass-handoff-short-chain", "requirement": "REQ-DTH-002", "scenarios": ["SC-DTH-002"], "cp": "CP-DTH-002", "kind": "command", "applicability": "required"},
    {"tc": "TC-DTH-003", "case_id": "block-repair-short-chain", "requirement": "REQ-WFR-002", "scenarios": ["SC-WFR-002"], "cp": "CP-DTH-003", "kind": "command", "applicability": "required"},
    {"tc": "TC-DTH-004", "case_id": "existing-test-cr-suite-regression", "requirement": "REQ-DTH-002", "scenarios": ["SC-DTH-002"], "cp": "CP-DTH-004", "kind": "command", "applicability": "required"}
  ]
}
```

Gate 2 前预检：`stdd agent verify dev-test-handoff --change 2026-12-04-dev-test-handoff --dry-run`
