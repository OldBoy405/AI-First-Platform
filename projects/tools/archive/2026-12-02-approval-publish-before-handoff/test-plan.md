# 审批收尾先发布再交接 测试方案与详细案例

> 版本：2026-12-02-approval-publish-before-handoff
> 创建日期：2026-12-03
> 对应 Phase 2 Spec：`canonical/specs/code/crctl-approval-grant-consumption.yaml`（`specs/crctl-approval-grant-consumption/spec.md` 由 Gate 2 渲染）

## 一、测试策略

### 1.1 测试金字塔

以集成测试为主：在真实 Git 仓（图布局的 KB CR worktree + bare origin）上跑 `crctl approve --grant`，直接观测远端 ref、提交数、status 事件与 recovery。文字合同用既有 `contract-scan.test.mjs` 的静态断言锁边界；实机（Multica 联验）只验需求审批到设计启动一条。不做 mock Git：mock 证明不了 refspec、非快进拒绝与远端精确状态。

### 1.2 测试原则

- 集中在共享收尾（`approveAndAdvance` 末尾与 `grant-already-applied` 分支）；四阶段共用同一函数，故障与重放三态只在 requirement 阶段做一遍，不按阶段重复。
- 注入失败用真实不可达 origin（`remote set-url` 指向不存在路径，再恢复），不新增生产 fault 点。
- 每个测试自带能区分对错的观测值：远端 SHA 与本地 HEAD 相等、提交数、`approval.yml` 与 grant 字节、事件文件数、`changed` 字段、错误码；不得只匹配 PASS 标签。
- 单仓布局夹具保持原样，其既有断言就是「无仓库图不发布」的回归保护；不为此再复制检查。
- 实机不替代故障用例：它无法高效注入失败。

### 1.3 已有测试资产

| 测试文件 | 用例数 | 类型 | 覆盖范围 |
|----------|--------|------|----------|
| `skills/shared/crctl/scripts/test/crctl.test.mjs` | 313 | 集成 | approve/grant 四阶段成功、驳回、重放、恢复；图布局夹具（`makeBoundLayout`、code 审批 release-subjects 夹具）；本变更新增 TCAP001–TCAP005 并补图布局夹具的 bare origin |
| `skills/shared/crctl/scripts/test/contract-scan.test.mjs` | 42 | 静态文本 | 三份 Prompt 与四个 approve Skill 的合同文字（含 TC-T-APP-001 的幂等重放断言）；本变更新增 TCAP006 并同步旧断言 |
| `skills/shared/crctl/scripts/test/approve-snapshot-memory.test.mjs` | 10 | 单元 | approve 候选与 CAS 快照；回归保护，不新增顺序 stub 测试 |
| `skills/shared/crctl/scripts/test/checkpoint-tx.test.mjs` | 32 | 集成 | checkpoint 批次、no-op、metadata parent；回归保护，证明 checkpoint 语义未变 |
| `skills/shared/crctl/scripts/test/suite-gate.mjs` | — | 全量门禁 | crctl-ci 同款全套件；`--run` verdict=pass 作为全量回归证据 |

## 二、详细测试案例

### 功能 1：grant 审批先发布再交接（REQ-AP-001）

#### 案例 1.1 — 成功路径远端精确等于本地审批提交

| 字段 | 内容 |
|------|------|
| **ID** | TC-AP-001 |
| **对应 Spec** | crctl-approval-grant-consumption/spec.md → Scenario: SC-AP-001 |
| **优先级** | P0 |
| **预置条件** | 图布局夹具：KB CR worktree 位于 `requirement/{CR}`，bare origin 的该分支位于审批前基线；CR 在 requirement-reviewing，requirement 评审 PASS，grant 有效 |
| **输入** | `crctl approve CR --stage requirement --grant --workspace <install root>` |
| **预期结果** | exit 0；相对审批前新增恰好 1 个提交且只含 `approval.yml`、`cr.md`；origin 的 `requirement/{CR}` 等于本地 HEAD；outbox 恰有一条 status 事件且 `commit_sha` 等于该 SHA |
| **当前状态** | ❌ 测试缺 |

#### 案例 1.2 — 发布失败：不交接、不回滚、带 recovery

| 字段 | 内容 |
|------|------|
| **ID** | TC-AP-002 |
| **对应 Spec** | crctl-approval-grant-consumption/spec.md → Scenario: SC-AP-002 |
| **优先级** | P0 |
| **预置条件** | 同 TC-AP-001，但 origin URL 指向不存在路径 |
| **输入** | 同上 |
| **预期结果** | exit 非 0；无 status 事件；`approval.yml`、`cr.md` 已按审批结果提交（HEAD 为审批提交、状态为 requirement-approved）；grant 文件字节不变；错误输出含 recovery，其 argv 即同一条 approve 命令 |
| **当前状态** | ❌ 测试缺 |

### 功能 2：重放补发布且幂等（REQ-AP-002）

#### 案例 2.1 — 失败后重跑 recovery 补发布，再重放无副作用

| 字段 | 内容 |
|------|------|
| **ID** | TC-AP-003 |
| **对应 Spec** | crctl-approval-grant-consumption/spec.md → Scenario: SC-AP-003、SC-AP-004 |
| **优先级** | P0 |
| **预置条件** | 经 TC-AP-002 同款方式形成「本地审批提交领先远端」的状态；恢复 origin URL |
| **输入** | 执行 TC-AP-002 返回的 recovery argv；随后再重放一次同一命令 |
| **预期结果** | 第一次：exit 0、`changed=false`、提交数与 `approval.yml` 字节不变、远端等于原 HEAD、事件恰增一条；第二次：`changed=false`、无 push（远端 SHA 不变）、提交数与事件数均不增 |
| **当前状态** | ❌ 测试缺 |

#### 案例 2.2 — 远端领先/分叉时保守失败

| 字段 | 内容 |
|------|------|
| **ID** | TC-AP-004 |
| **对应 Spec** | crctl-approval-grant-consumption/spec.md → Scenario: SC-AP-005 |
| **优先级** | P1 |
| **预置条件** | 形成本地领先状态后，另一 clone 向远端 `requirement/{CR}` 推送不相关提交 |
| **输入** | 重放同一 grant 命令 |
| **预期结果** | exit 非 0 且错误码为既有远端冲突码（advanced 或 diverged）；本地提交数不变；无新事件；远端 SHA 仍为另一 clone 的提交（未被覆盖） |
| **当前状态** | ❌ 测试缺 |

### 功能 3：适用边界（REQ-AP-003）

#### 案例 3.1 — 单仓布局、TTY、驳回不发布

| 字段 | 内容 |
|------|------|
| **ID** | TC-AP-005 |
| **对应 Spec** | crctl-approval-grant-consumption/spec.md → Scenario: SC-AP-006 |
| **优先级** | P1 |
| **预置条件** | (a) 无 repositories 声明、无 origin 的单仓夹具；(b) 带 origin 的图布局夹具 |
| **输入** | (a) grant 审批；(b) TTY 审批与 grant 驳回，各用独立夹具 |
| **预期结果** | (a) exit 0 且仓内无 remote；(b) 两次操作后 origin 的 `requirement/{CR}` SHA 均仍为审批前基线 |
| **当前状态** | ❌ 测试缺 |

### 功能 4：文字与既有测试（REQ-AP-004）

#### 案例 4.1 — 文字合同

| 字段 | 内容 |
|------|------|
| **ID** | TC-AP-006 |
| **对应 Spec** | crctl-approval-grant-consumption/spec.md → Scenario: SC-AP-007 |
| **优先级** | P1 |
| **预置条件** | README、push-progress Skill、ARCHITECTURE、dev/coordinator/delivery Agent 与四个 approve Skill 已同步 |
| **输入** | 读取上述文件做静态断言（`contract-scan.test.mjs`） |
| **预期结果** | 无「审批提交搭车」类表述；approve Skill 的重放行含补发布，错误表含发布未确认的重跑；delivery 的 `MERGE_SOURCE_MISSING / RELEASE_REMOTE_NOT_PUSHED` 同 run recovery 与评审 checkpoint 恢复文字仍在；不为保留旧句子而保留旧断言 |
| **当前状态** | ❌ 测试缺 |

#### 案例 4.2 — 全量回归

| 字段 | 内容 |
|------|------|
| **ID** | TC-AP-007 |
| **对应 Spec** | crctl-approval-grant-consumption/spec.md → Scenario: SC-AP-008 |
| **优先级** | P0 |
| **预置条件** | 全部改动完成 |
| **输入** | `node skills/shared/crctl/scripts/test/suite-gate.mjs --run` |
| **预期结果** | `suite-gate: verdict=pass`，exit 0 |
| **当前状态** | ✅ 既有门禁，需在改动后重跑 |

### 功能 5：真实链路（REQ-AP-005）

#### 案例 5.1 — 需求审批到设计启动（实机）

| 字段 | 内容 |
|------|------|
| **ID** | TC-AP-008 |
| **对应 Spec** | crctl-approval-grant-consumption/spec.md → Scenario: SC-AP-009 |
| **优先级** | P0 |
| **预置条件** | 与本变更匹配的 Multica 候选和 Tools 候选的隔离联验环境，CR 处于 requirement-reviewing |
| **输入** | 用户批准一次需求审批；等待超过一个对账周期（约 5 分钟）；经正式 `multica cr pipeline start` 入口启动设计期 |
| **预期结果** | 远端 CR 分支出现审批提交；平台持续显示 requirement-approved；设计期启动成功 |
| **当前状态** | ⏸ 延期（用户 2026-12-03 批准；待匹配 Multica 候选后找回补验） |

## 三、测试执行矩阵

| 功能模块 | 单元测试 | 集成测试 | E2E | 状态 |
|----------|---------|----------|-----|------|
| fresh 发布与事件时序 | 既有 approve-snapshot 回归 | TC-AP-001 / TC-AP-002 | TC-AP-008 | 🟡 |
| 重放补发布与幂等 | — | TC-AP-003 / TC-AP-004 | — | 🟡 |
| 适用边界 | — | TC-AP-005 | — | 🟡 |
| 文字与既有测试 | — | TC-AP-006（静态）/ TC-AP-007 | — | 🟡 |

## 四、回归风险矩阵

| 风险区域 | 改动 | 已有回归保护 | 风险等级 |
|----------|------|-------------|---------|
| 审批账本与 outbox 时序 | 事件移到发布之后 | crctl.test.mjs 既有 approve/outbox 用例（单仓布局不变）、TC-AP-001/002 | 🟡 |
| 图布局既有 approve 用例 | 现需 bare origin | 夹具 helper 统一接入；TC-AP-001 起观测远端 | 🟡 |
| checkpoint no-op 判定 | 审批提交发布后 `parent(A)=M≠S` | checkpoint-tx.test.mjs 的 no-op / metadata parent 断言；语义未改 | 🟢 |
| 受控 Git 白名单 | 使用既有 `fetch/push origin <ref>` 形状 | controlled-shell-rules.test.mjs；不扩白名单 | 🟢 |
| 三份 Prompt / approve Skill 文字 | 只改失真句 | TC-T-APP-001 同步、TC-AP-006 | 🟡 |

## 五、建议补充顺序

1. **第一优先**（实现前先红）：TC-AP-001、TC-AP-002、TC-AP-003、TC-AP-007。
2. **第二优先**：TC-AP-004、TC-AP-005、TC-AP-006。
3. **延期**：TC-AP-008（需匹配 Multica 候选的实机联验，已批准延期，待找回补验）。

## 六、同次执行证据计划 / Same-Run Evidence Plan

覆盖率义务：Node 栈，STDD 覆盖率检查仅支持 pytest-cov，故声明 not_applicable。

```stdd-evidence-plan-v1
{
  "task": "approval-publish-before-handoff",
  "inputs": [
    {"root": "project", "path": "skills/shared/crctl/scripts/crctl.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/lib/workspace-transactions.mjs"},
    {"root": "project", "path": "skills/shared/controlled-shell/rules.json"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/crctl.test.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/contract-scan.test.mjs"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/gate-registry.json"},
    {"root": "project", "path": "skills/shared/crctl/scripts/test/suite-gate.mjs"},
    {"root": "project", "path": "README.md"},
    {"root": "project", "path": "ARCHITECTURE.md"},
    {"root": "project", "path": "skills/sync/push-progress/SKILL.md"},
    {"root": "project", "path": "skills/requirement/approve-requirement/SKILL.md"},
    {"root": "project", "path": "skills/develop/approve-tech-design/SKILL.md"},
    {"root": "project", "path": "skills/develop/approve-dev-start/SKILL.md"},
    {"root": "project", "path": "skills/develop/approve-code/SKILL.md"},
    {"root": "project", "path": "agents/dev-agent.md"},
    {"root": "project", "path": "agents/cr-coordinator-agent.md"},
    {"root": "project", "path": "agents/delivery-agent.md"},
    {"root": "data", "path": "config.d/quality.yaml"}
  ],
  "coverage": {"applicability": "not_applicable", "reason": "Node 栈，STDD 覆盖率检查支持 pytest-cov"},
  "checks": [
    {"tc": "TC-AP-001", "case_id": "fresh-publish-before-event", "requirement": "REQ-AP-001", "scenarios": ["SC-AP-001"], "cp": "CP-AP-001", "kind": "command", "applicability": "required"},
    {"tc": "TC-AP-002", "case_id": "publish-failure-keeps-grant-and-commit", "requirement": "REQ-AP-001", "scenarios": ["SC-AP-002"], "cp": "CP-AP-002", "kind": "command", "applicability": "required"},
    {"tc": "TC-AP-003", "case_id": "replay-publishes-then-idempotent", "requirement": "REQ-AP-002", "scenarios": ["SC-AP-003", "SC-AP-004"], "cp": "CP-AP-003", "kind": "command", "applicability": "required"},
    {"tc": "TC-AP-004", "case_id": "replay-remote-advanced-or-diverged", "requirement": "REQ-AP-002", "scenarios": ["SC-AP-005"], "cp": "CP-AP-004", "kind": "command", "applicability": "required"},
    {"tc": "TC-AP-005", "case_id": "single-repo-tty-reject-unchanged", "requirement": "REQ-AP-003", "scenarios": ["SC-AP-006"], "cp": "CP-AP-005", "kind": "command", "applicability": "required"},
    {"tc": "TC-AP-006", "case_id": "docs-contract-synced", "requirement": "REQ-AP-004", "scenarios": ["SC-AP-007"], "cp": "CP-AP-006", "kind": "command", "applicability": "required"},
    {"tc": "TC-AP-007", "case_id": "tools-suite-gate-pass", "requirement": "REQ-AP-004", "scenarios": ["SC-AP-008"], "cp": "CP-AP-007", "kind": "command", "applicability": "required"},
    {"tc": "TC-AP-008", "case_id": "requirement-approval-to-design-start", "requirement": "REQ-AP-005", "scenarios": ["SC-AP-009"], "kind": "manual", "applicability": "not_applicable", "reason": "延期（用户 2026-12-03 批准）：需匹配的 Multica 候选与隔离联验环境，本变更未改动平台对账代码；crctl 侧由 TC-AP-001..005 以真实 bare origin 覆盖。待有 Multica 候选时找回补验并修订本计划。"}
  ]
}
```

Gate 2 前预检 / Preflight before Gate 2: `stdd agent verify approval-publish-before-handoff --change 2026-12-02-approval-publish-before-handoff --dry-run`
