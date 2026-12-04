# Spec: crctl-test-outbox

> Change: 2026-12-04-crctl-test-outbox-delivery | Auto-generated Human View

## Requirements

### Requirement: crctl test 完成测试结果发布后（含 pass 与 block 两种业务结论），向 {installRoot}/.crctl/outbox/ 发射一条 event_kind="review"、确定性 pending:test:<attempt>:<inputDigest前16位> 去重键且载荷直接取自内存结果的 stage="test" 事件，不自动创建 git commit 或 trace.tests* 文件。

#### Scenario: SC-TOB-001

- **GIVEN** 处于 developing 状态、具备 owners.test 的 CR 工作区与合法可通过的 cr-test-plan/v1 临时测试计划
- **WHEN** 执行 crctl test <CR> --plan <plan> --workspace <crWs>
- **THEN** 命令 SHALL 以退出码 0 返回且在 {installRoot}/.crctl/outbox/ 新增恰好 1 条 event_kind="review" 事件，其 commit_sha 等于 pending:test:1:<inputDigest前16位>
- **AND** 事件 payload SHALL 包含 cr-id、stage="test"、attempt=1、test-status="pass"，且省略 verdict 字段以走 Multica applyReview 的 factsOnly 分支
- **AND** 事件 payload.commands SHALL 直接取自内存执行结果，每项包含 commandDigest（等于计划 commandDigest）、exitCode=0、timedOut=false、sourceRevision（等于测试仓 HEAD）
- **AND** CLI 返回 JSON SHALL 包含非空 outbox 文件名与 64 位十六进制 inputDigest
- **AND** CR 分支 HEAD SHALL 不新增任何 git commit，且 CR 目录下 SHALL 不生成任何 trace.tests* 文件

#### Scenario: SC-TOB-002

- **GIVEN** 同 SC-TOB-001 的 CR 工作区，以及包含非零退出命令与超时命令的 cr-test-plan/v1 临时测试计划
- **WHEN** 执行 crctl test <CR> --plan <plan> --workspace <crWs>
- **THEN** 命令 SHALL 保持业务失败退出码 0 并返回 status="block"，且在 {installRoot}/.crctl/outbox/ 产出 1 条 event_kind="review" 事件，其 commit_sha 为 pending:test:1:<inputDigest前16位> 且 payload["test-status"] 为 "block"
- **AND** payload.commands SHALL 如实记录非零命令的 exitCode（非零整数、timedOut=false）与超时命令的 timedOut=true（exitCode=null）以及各自的 commandDigest 与 sourceRevision
- **AND** payload SHALL 保持 cr-id 与 CR 一致、stage="test"、attempt=1 且省略 verdict 字段

### Requirement: 相同 inputDigest 的幂等重放复用已有 outbox 事件而不产生重复文件（缺失时自动补发）；第 2 轮及以上自修复生成与历史轮次不同的确定性 pending: 去重键与独立 outbox 事件。

#### Scenario: SC-TOB-003

- **GIVEN** 已对某 CR 成功完成一次 crctl test（attempt=1），且 {installRoot}/.crctl/outbox/ 中保留该次产出的 1 个事件文件
- **WHEN** 使用相同 plan、相同代码仓 HEAD 与相同命令输出再次执行 crctl test（触发同 inputDigest 幂等重放）
- **THEN** 第 2 次调用 SHALL 返回 changed=false、attempt=1 及相同的 inputDigest 与 outbox 文件名，且 {installRoot}/.crctl/outbox/ 仍恰好只有 1 个事件文件
- **AND** 原有 outbox 文件内容与 commit_sha（pending:test:1:<inputDigest前16位>）SHALL 保持不变
- **AND** 当原 outbox 文件不存在（如首次落盘失败后重试）时，同 inputDigest 幂等重放 SHALL 补发 1 个携带相同确定性 commit_sha 的事件文件

#### Scenario: SC-TOB-004

- **GIVEN** 第 1 轮 crctl test 已完成并产出 attempt=1、test-status="block" 及对应 outbox 事件（commit_sha 为 pending:test:1:<digest1>）
- **WHEN** 修改代码提交（更新代码仓 HEAD）或修复测试使命令通过后再次执行 crctl test，触发第 2 轮自修复
- **THEN** {installRoot}/.crctl/outbox/ SHALL 新增第 2 个独立事件文件（共 2 个），其 commit_sha 为 pending:test:2:<digest2> 且与第 1 轮 commit_sha 不同
- **AND** 第 2 轮事件 payload SHALL 包含 attempt=2、test-status="pass" 及更新后的 commands[].sourceRevision 与 exitCode=0
- **AND** 两轮事件 commit_sha SHALL 均以 pending: 为前缀，避免污染 cr.projected_commit

### Requirement: crctl test 前置/技术失败时零 outbox 发射；outbox 写失败只记审计而不阻断主命令结果；不破坏既有 testCr 与内存沙箱回归。

#### Scenario: SC-TOB-005

- **GIVEN** 分别构造前置参数拒绝（--cmd）、executable 启动失败（TEST_EXECUTABLE_INVALID）以及有效 plan 下设置 CRCTL_OUTBOX_FAIL=1 的测试场景
- **WHEN** 分别执行对应 crctl test 调用
- **THEN** 前置参数拒绝与 executable 启动失败 SHALL 返回非零退出码且 {installRoot}/.crctl/outbox/ 产出 0 个事件文件；CRCTL_OUTBOX_FAIL=1 场景 SHALL 保持主命令退出码 0、正常发布测试产物、返回 outbox=null 并在 {installRoot}/.crctl/audit.log 记录 EMIT_FAILED
- **AND** CRCTL_OUTBOX_FAIL=1 移除后以相同输入幂等重放 SHALL 能补发该条测试 outbox 事件

#### Scenario: SC-TOB-006

- **GIVEN** 已完成 crctl test outbox 改造与 testCr 透出 inputDigest 的 Tools 仓库
- **WHEN** 运行完整的 test-cr-read-memory.test.mjs（14 项）与 test-cr.test.mjs（含既有 32 项与新增用例）
- **THEN** 所有既有与新增测试 SHALL 全部通过且失败数为 0，testCr 签名与内存沙箱切片逻辑保持兼容
