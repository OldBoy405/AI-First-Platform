# 2026.12.04 测试方案与详细案例

> 版本：1.0
> 创建日期：2026-12-04
> 对应 Phase 2 Spec：`canonical/specs/code/crctl-checkpoint.yaml`、`canonical/specs/agent/checkpoint-push-authorization.yaml`

## 一、测试策略

### 1.1 测试金字塔

本次改动是 CLI 深原语边界，主要用集成测试覆盖：真实临时 bare remote + worktree + 签名 trust root，走 `crctl checkpoint` 的完整入口，用例加进既有 `checkpoint-tx.test.mjs`。冻结身份判定 `identityMismatch` 复用 `authorization-scope` 已测函数，不重复造单元测试。无 E2E、无真实 Multica 联验。

### 1.2 测试原则

- 断言必须能区分“零推送”和“先推合法仓、后失败”：同时断言合法仓与越界仓的远端 ref。
- 断言错误码和具体不匹配仓库，不只断言进程失败。
- 复用既有 fixture，不为本 change 新建 checklist、证据文件或审查代理循环。
- 授权预检失败要求零副作用：各仓远端 ref 与本地 HEAD 均不变；不把跨仓回滚纳入断言。

### 1.3 已有测试资产

| 测试文件 | 用例数 | 类型 | 覆盖范围 |
|----------|--------|------|----------|
| `skills/shared/crctl/scripts/test/checkpoint-tx.test.mjs` | 32 → 37 | 集成 | 既有 checkpoint happy path、no-op、敏感路径、恢复、lease 竞争；本 change 新增 5 个授权用例 |
| `skills/shared/crctl/scripts/test/tac-control-fixture.mjs` | — | fixture | 签名 grant、trust root、仓库绑定 |
| `skills/shared/crctl/scripts/test/merge-fixture.mjs` | — | fixture | 三 bare remote、三仓 worktree、CR 账本 |

## 二、详细测试案例

### 功能 1：合同 CR 的非 KB 发布授权边界

对应 `canonical/specs/code/crctl-checkpoint.yaml` → `REQ-CPA-001`。

#### 案例 1.1 — 同批合法与越界目标：零副作用失败

| 字段 | 内容 |
|------|------|
| **ID** | TC-CPA-001 |
| **对应 Spec** | `crctl-checkpoint/spec.md` → Scenario: SC-CPA-001 |
| **优先级** | P0 |
| **预置条件** | 合同 CR；签名 grant 的 `allowed_repositories` 含 `kb`、`multica`；图含 `kb`、`multica`、`tools`；三仓 `requirement/CR` 远端分支都存在；`multica`、`tools` 有未提交改动。 |
| **输入** | `crctl checkpoint <CR> --workspace <kb> --trust-root <trust>` |
| **预期结果** | 退出码非 0；`AUTH_SCOPE_VIOLATION`；`error.repositories` 为 `['tools']`；`kb`、`multica`、`tools` 的远端 ref 与本地 HEAD 均等于调用前值。 |
| **当前状态** | ❌ 测试缺 |

#### 案例 1.2 — 越界仓新建远端分支：创建前停止

| 字段 | 内容 |
|------|------|
| **ID** | TC-CPA-002 |
| **对应 Spec** | `crctl-checkpoint/spec.md` → Scenario: SC-CPA-002 |
| **优先级** | P0 |
| **预置条件** | 合同 CR；grant 含 `kb`、`multica`；三仓都没有远端 `requirement/CR` 分支（fixture `pushRemote: false`）。 |
| **输入** | `crctl checkpoint <CR> --workspace <kb> --trust-root <trust>` |
| **预期结果** | 退出码非 0；`AUTH_SCOPE_VIOLATION`；`error.repositories` 为 `['tools']`；`tools`、`multica` 远端都没有 `requirement/CR` 分支。 |
| **当前状态** | ❌ 测试缺 |

#### 案例 1.3 — 合同 CR 有非 KB 目标而无可用授权：失败

| 字段 | 内容 |
|------|------|
| **ID** | TC-CPA-003 |
| **对应 Spec** | `crctl-checkpoint/spec.md` → Scenario: SC-CPA-004 |
| **优先级** | P0 |
| **预置条件** | 合同 CR；未提供 trust root，安装根下也没有可用 grant；`multica` 有未提交改动。 |
| **输入** | `crctl checkpoint <CR> --workspace <kb>` |
| **预期结果** | 退出码非 0；`EXECUTION_CONSUMPTION_REQUIRED`；`kb`、`multica`、`tools` 的远端 ref 与本地 HEAD 均不变；不得按图发布。 |
| **当前状态** | ❌ 测试缺 |

#### 案例 1.4 — env trust root 与未更新的未授权仓

| 字段 | 内容 |
|------|------|
| **ID** | TC-CPA-004 |
| **对应 Spec** | `crctl-checkpoint/spec.md` → Scenario: SC-CPA-003、SC-CPA-006 |
| **优先级** | P0 |
| **预置条件** | 合同 CR；grant 含 `kb`、`multica`，安装在临时信任根；仅设置 `CRCTL_EXECUTION_TRUST_ROOT`、不传 `--trust-root`；`tools` 干净且 HEAD 等于远端；`multica` 有未提交改动。 |
| **输入** | `CRCTL_EXECUTION_TRUST_ROOT=<trust> crctl checkpoint <CR> --workspace <kb>` |
| **预期结果** | 退出码 0；`changed === true`；`multica` 远端 ref 前进到本次 source；`tools` 远端 ref 不变；不因 `tools` 在图中但未更新而失败。 |
| **当前状态** | ❌ 测试缺 |

### 功能 2：legacy checkpoint 兼容

对应 `canonical/specs/code/crctl-checkpoint.yaml` → `REQ-CPA-002`。

#### 案例 2.1 — legacy 既有用例保持通过

| 字段 | 内容 |
|------|------|
| **ID** | TC-CPA-005 |
| **对应 Spec** | `crctl-checkpoint/spec.md` → Scenario: SC-CPA-005 |
| **优先级** | P0 |
| **预置条件** | 既有 `checkpoint-tx.test.mjs` fixture：CR 不含 `execution-contract`，没有 grant。 |
| **输入** | `node --test --test-reporter=tap skills/shared/crctl/scripts/test/checkpoint-tx.test.mjs` |
| **预期结果** | 退出码 0；`# fail 0`；`ok 1 - checkpoint happy path` 出现；happy path、no-op、敏感路径和恢复用例全部通过。 |
| **当前状态** | ✅ 已覆盖 |

### 功能 3：KB 是 CR 账本根

对应 `canonical/specs/code/crctl-checkpoint.yaml` → `REQ-CPA-003`。

#### 案例 3.1 — 合同 CR 无授权，只更新 KB：照常发布

| 字段 | 内容 |
|------|------|
| **ID** | TC-CPA-006 |
| **对应 Spec** | `crctl-checkpoint/spec.md` → Scenario: SC-CPA-007 |
| **优先级** | P0 |
| **预置条件** | 合同 CR；未提供 trust root，也没有可用 grant；`multica`、`tools` 干净且 HEAD 等于远端；`kb` 有未提交改动。 |
| **输入** | `crctl checkpoint <CR> --workspace <kb>` |
| **预期结果** | 退出码 0；`changed === true`；`kb` 远端 ref 前进；`multica`、`tools` 远端 ref 不变。 |
| **当前状态** | ❌ 测试缺 |

## 三、测试执行矩阵

| 功能模块 | 单元测试 | 集成测试 | E2E | 状态 |
|----------|---------|----------|-----|------|
| 非 KB 目标授权判定 | — | `checkpoint-tx.test.mjs` TC-001/002 | — | ❌ |
| 合同无授权 fail-closed | — | `checkpoint-tx.test.mjs` TC-003 | — | ❌ |
| env trust root + 未更新仓 | — | `checkpoint-tx.test.mjs` TC-004 | — | ❌ |
| KB-only 批次免授权 | — | `checkpoint-tx.test.mjs` TC-006 | — | ❌ |
| legacy checkpoint | — | `checkpoint-tx.test.mjs` 既有 32 例 | — | ✅ |

## 四、回归风险矩阵

| 风险区域 | V1.0 改动 | 已有回归保护 | 风险等级 |
|----------|-----------|-------------|---------|
| 合法 checkpoint 被误拒 | journal 前新增非 KB 目标预检 | TC-004、TC-006、既有 `checkpoint-tx.test.mjs` | 🟡 |
| 越界仓先被推送或留下副作用 | 预检在 journal 与本地提交之前 | TC-001 断言远端 ref 与本地 HEAD 均不变 | 🟡 |
| 新建远端分支漏检 | 目标含「远端分支不存在」 | TC-002 | 🟡 |
| 合同 CR 无授权回落 legacy | 合同选择复用 `advance` 的函数 | TC-003 | 🟢 |
| KB-only 流程被误拒 | 目标为空时不读授权 | TC-006 | 🟢 |
| legacy 行为改变 | legacy 闭包直接放行 | TC-005、既有 32 例 | 🟢 |

## 五、建议补充顺序

1. **第一优先**（实现前先 RED）：TC-CPA-001、TC-CPA-002、TC-CPA-003、TC-CPA-004、TC-CPA-006。
2. **第二优先**（随实现回归）：TC-CPA-005 既有用例全量。
3. **第三优先**（提 PR 前）：`suite-gate` 的 Windows/Linux 既有口径。

## 六、同次执行证据计划 / Same-Run Evidence Plan

```stdd-evidence-plan-v1
{
  "task": "checkpoint-push-authorization",
  "inputs": [
    {"root": "project", "path": "skills/shared/crctl/scripts/crctl.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/lib/workspace-transactions.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/lib/change-scope.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/checkpoint-tx.test.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/merge-fixture.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/tac-control-fixture.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/gate-registry.json"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/suite-gate.mjs"},
    {"root": "project", "path": "skills/sync/push-progress/SKILL.md"}
  ],
  "coverage": {"applicability": "not_applicable", "reason": "Node 栈，STDD 覆盖率检查支持 pytest-cov"},
  "checks": [
    {"tc": "TC-CPA-001", "case_id": "mixed-batch-fails-without-side-effects", "requirement": "REQ-CPA-001", "scenarios": ["SC-CPA-001"], "cp": "CP-CPA-001", "kind": "command", "applicability": "required"},
    {"tc": "TC-CPA-002", "case_id": "unauthorized-new-branch-not-created", "requirement": "REQ-CPA-001", "scenarios": ["SC-CPA-002"], "cp": "CP-CPA-002", "kind": "command", "applicability": "required"},
    {"tc": "TC-CPA-003", "case_id": "contract-non-kb-target-without-grant-fails-closed", "requirement": "REQ-CPA-001", "scenarios": ["SC-CPA-004"], "cp": "CP-CPA-003", "kind": "command", "applicability": "required"},
    {"tc": "TC-CPA-004", "case_id": "env-trust-root-and-unupdated-repo", "requirement": "REQ-CPA-001", "scenarios": ["SC-CPA-003", "SC-CPA-006"], "cp": "CP-CPA-004", "kind": "command", "applicability": "required"},
    {"tc": "TC-CPA-005", "case_id": "legacy-checkpoint-unchanged", "requirement": "REQ-CPA-002", "scenarios": ["SC-CPA-005"], "cp": "CP-CPA-005", "kind": "command", "applicability": "required"},
    {"tc": "TC-CPA-006", "case_id": "kb-only-batch-needs-no-grant", "requirement": "REQ-CPA-003", "scenarios": ["SC-CPA-007"], "cp": "CP-CPA-006", "kind": "command", "applicability": "required"}
  ]
}
```

Gate 2 前预检：`stdd agent verify checkpoint-push-authorization --change 2026-12-04-checkpoint-push-authorization --dry-run`
