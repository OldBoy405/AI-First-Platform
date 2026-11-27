# 合并上游 main 至 b5e6204b0 并保留二开行为契约 - 测试方案

> 日期：2026-11-24。对应 `upstream-sync`、`migration-compatibility`、`fork-behavior-preservation` 三项行为规格；change ID 保持旧目录名。下列 SC→TC→CP 须与全部规格和矩阵一致并重新确认 Gate，才能用于 BUILD 和验收，不得把旧批准或旧证据算作新目标通过。

## 一、测试策略

### 1.1 测试金字塔

- **契约/静态层**：校验双父 merge、244 路径决策矩阵、台账、迁移目录唯一性、up/down 配对、cleanup registry 和生成物漂移。
- **定向集成层**：用真实调用链和隔离 PostgreSQL 验证授权拒绝顺序、teardown、task slot、retry、terminal report、实时隐私、revocation、autopilot、Pi cleanup，以及不兼容 origin 的安全回退拒绝和真实 `BASE..FORK` 库的最小账本修复升级。
- **全量回归层**：在最终候选执行 `pnpm test:scripts`、`pnpm typecheck`、`pnpm lint`、`pnpm test`、Go race 测试，以及 mobile 独立 typecheck/lint/test 门禁。
- **失败归因层**：出现红项时在 fork 基线 `fa5b28c38000a089e575b13cf1be83c6eb76b562` 上运行同一最小命令；只区分新增回归、既有失败和环境失败，不扩大修复范围。

目标 `b5e6204b00dd2a0896f73d1f458052910fc25c48` 相对旧 `92a4e450fb5c7d1de40cd5656772f47a22c62096` 新增 32 commits、561 路径；共同祖先仍为 `ff41e7a77010fcac63f9d1e7244161fe99b6b69e`，交集由 242 增至 244，旧交集 95 路径在新增窗口改变、另有 2 条新交集；上游 mobile 全窗口由 82 增至 85 路径。

本次不运行真实 agent CLI smoke，不执行业务 E2E；上游窗口包含 UI 更新，但 E2E 不能证明本次高风险后端语义，未执行的 UI/native/cross-client 验证须如实记录。所有数据库验证使用本轮隔离库或隔离 schema，不触碰已部署业务库。

### 1.2 测试原则

- 新目标 Gate 2 确认后才从 `fa5b28c38000a089e575b13cf1be83c6eb76b562` 新建 `../multica-sync-upstream-2026-11-24-b5e6204b0` 和 `sync/upstream-2026-11-24-b5e6204b0` 并合并；在该树 merge 前最小补全 #397 的 `ru/squads.json` 空 `toolbar` 来源 `d0a841ad0`。旧 `92a4e450f` 候选及全部未提交工作保持不动，人工核对复用而不盲目套补丁；所有新候选验证在新 worktree 执行，主 checkout 保持不动。
- 每个 Scenario 至少映射一个 TC；每个 TC 恰好一条 check；required command check 绑定独立 CP。
- 断言必须包含可区分对错的观测值，例如父提交数量、迁移数量、枚举数量、清理顺序、事件计数和幂等创建数量。
- `go test -run` 必须同时断言具体测试名和测试输出的业务观测，避免“无匹配但退出 0”。
- 所有通过证据来自同一最终 merge commit；merge commit 前可在同树预跑，但 CP-1 至 CP-16 必须在提交后完整重跑，不得把基线结果、旧 run 或不同候选拼接成通过结论。
- 不通过跳过测试、调大超时、删除断言或修改选择规则消除红项。
- 生成物从真源重跑；不以手改 generated 文件通过检查。

### 1.3 已有测试资产

| 测试文件/设施 | 类型 | 本次保留覆盖 |
|---|---|---|
| change 目录内 `upstream-sync-contract.test.mjs`（BUILD 新增） | Node 契约 | 双父 merge、244 路径矩阵、NUL、台账冻结 SHA 与同次证据；不进入仓库常规脚本门禁 |
| `server/internal/migrations/migrations_lint_test.go` | Go 单元 | 迁移数值前缀唯一、up/down 文件配对 |
| `server/cmd/migrate/migrate_mul5999_index_retry_test.go` | Go 契约 | 并发索引 up/down cleanup registry 完整性 |
| `server/cmd/migrate/*_test.go` 的迁移 runner 与隔离设施 | Go 集成 | 独立数据库中 `818–754` 限定范围回环、保留上游 665–753，origin 不兼容时拒绝回退、真实 BASE..FORK 库的最小账本修复与完整升级；不得依赖默认业务库 |
| `server/internal/daemon/execution_preflight_test.go` | Go 定向 | 四条件 admission、缺收据、头不匹配、撤销拒绝 |
| `server/internal/daemon/shutdown_lock_wait_test.go`、`local_directory_test.go` | Go 定向 | 目录锁等待取消、父取消和容量回收 |
| `server/internal/service/runtime_retry_binding_test.go`、`server/internal/service/retry_deferred_test.go`、`server/pkg/taskfailure/trae_stream_test.go` | Go 定向 | retry 保持 child 身份；Trae 确认断流的无工具调用重试与缺失历史、已调用工具负例 |
| `server/pkg/agent/hermes_supplement_test.go`、`server/internal/handler/task_supplement_test.go` | Go 定向 | Hermes issue/chat steer 交付、能力协商及 turn 结束回退；不运行真实 agent |
| `server/internal/daemon/execution_terminal_generation_test.go`、`terminal_report_queue_test.go` | Go 定向 | claim tuple、generation 围栏和 #146 `TestMRecovery003/004` |
| `server/cmd/server/chat_realtime_privacy_test.go`、`listeners_scope_test.go`、`server/internal/handler/chat_task_access_test.go` | Go 定向 | 私有实时事件与 workspace/member scope；chat owner 人类及 task-token 访问边界 |
| `server/internal/handler/agent_permission_test.go` | Go 定向 | presenter invocation target 清理与 workspace 隔离 |
| `server/internal/service/autopilot_quota_test.go` | Go 定向 | metering 幂等与配额边界 |
| `server/pkg/agent/pi_cleanup_unix_test.go`、`pi_resume_refused_unix_test.go`、`server/internal/daemon/pi_skill_identity_test.go` | Go 定向 | Linux Pi cleanup、resume 诊断及双平台技能交付身份 |
| `server/pkg/agent/pi_output_test.go`、`scripts/test-upstream-sync-pi-platform.mjs`（BUILD 新增） | Go/Node 定向 | Windows 原生 named-pipe 与 shared budget、Linux/Windows 同候选测试串联 |
| `pnpm typecheck`、`pnpm lint`、`pnpm test`、`scripts/test-go.sh --race` | 全量门禁 | 前端共享包、Go 全包和 race 回归 |
| `pnpm --filter @multica/mobile typecheck/lint/test` | 全量门禁 | mobile 类型、lint 与 Vitest 回归；不替代 native/device 验证 |

## 二、详细测试案例

### 功能 1：上游同步与生成物

#### 案例 1.1：双父合并、决策矩阵与台账

| 字段 | 内容 |
|---|---|
| **ID** | TC-USY-001 |
| **对应 Spec** | REQ-USY-001/002/004；SC-USY-001/002/004 |
| **优先级** | P0 |
| **预置条件** | 新目标规格/Gate 已对齐；从固定 fork 新建候选且 merge 前已补 #397 的 ru/squads 空 toolbar 来源；最终 merge commit 已生成；冻结 BASE/FORK/UPSTREAM；更新后矩阵存在；NUL 未跟踪，旧候选及其未提交工作保留。 |
| **输入** | 从新同步 worktree 运行 `node --test "../AI First Platform/projects/multica/changes/2026-11-24-upstream-sync-92a4e450f/upstream-sync-contract.test.mjs"`，读取当前 worktree 的 Git 父提交、矩阵 244 行、允许决策、验证/台账列，核对 95 条旧交集被改与两条新交集的实际路径及 #397、#146 来源，并通过 `git worktree list` 定位主 checkout 核验 `NUL` 的 `git status --porcelain`。 |
| **预期结果** | 父提交分别为固定 fork 和 `b5e6204b00dd2a0896f73d1f458052910fc25c48`；矩阵 `rows=244`、`ledger_gaps=0` 且无空决策/验证/台账引用；两新交集分别归属 #397、#146；主 checkout 中 NUL 为 `?? NUL`；台账含冻结 SHA、迁移区间、实际预跑结果和预分配的最终 run ID（提交时标注待执行）；最终 run 的实际结果记录在 STDD 证据与测试报告，测试 `4 pass`。 |
| **当前状态** | 待 BUILD 在 change 目录新增契约测试并执行。 |

#### 案例 1.2：sqlc 生成物无漂移

| 字段 | 内容 |
|---|---|
| **ID** | TC-USY-002 |
| **对应 Spec** | REQ-USY-003；SC-USY-003 |
| **优先级** | P0 |
| **预置条件** | SQL 与迁移真源已合并；按合并后的 `server/sqlc.yaml`，`server/migrations/` 是 schema，`server/pkg/db/queries/` 与 `server/ee/projectfolder/queries.sql` 是查询真源。 |
| **输入** | 执行仓库 sqlc 版本生成与两个 governance 生成器，再检查 `git status --porcelain -- server/pkg/db/generated server/ee/projectfolder/folderdb server/internal/governance`。 |
| **预期结果** | 生成命令全部退出 0；两套 sqlc 输出和治理输出均 `generated-drift=0`；不存在手改或漏生成的 tracked/untracked 文件。 |
| **当前状态** | 待 BUILD 执行。 |

#### 案例 1.3：mobile 独立质量门禁

| 字段 | 内容 |
|---|---|
| **ID** | TC-USY-003 |
| **对应 Spec** | REQ-USY-005；SC-USY-005 |
| **优先级** | P0 |
| **预置条件** | 锁文件依赖已安装；最终 merge commit 已生成；mobile 保持独立 Expo/React Native 依赖栈。 |
| **输入** | 依次执行 `pnpm --filter @multica/mobile typecheck`、`pnpm --filter @multica/mobile lint`、`pnpm --filter @multica/mobile test`。 |
| **预期结果** | 三条命令全部退出 0；Vitest 输出包含实际 `Test Files` 与 `Tests` 通过观测；不得以根前端排除 mobile 的结果替代。 |
| **当前状态** | 待 BUILD 在最终候选执行；native/device 视觉与跨客户端验证不在本次范围，须在台账记录未执行。 |

### 功能 2：迁移兼容性

#### 案例 2.1：迁移整体顺延与清理注册

| 字段 | 内容 |
|---|---|
| **ID** | TC-MIG-001 |
| **对应 Spec** | REQ-MIG-001；SC-MIG-001 |
| **优先级** | P0 |
| **预置条件** | fork 665–729 已按 +89 映射到 754–818；上游 665–753 保留，包括新增 747–753。 |
| **输入** | 运行 `TestUpstreamSyncMigrationContract`，扫描迁移目录、版本引用和 `main.go` cleanup、hook 与 condition 注册。 |
| **预期结果** | `fork_range=665-729 merged_range=754-818 migration_count=65`；`direction_pairs=65 cleanup_registry=complete`；`hook_condition_registry=complete`；hook/condition 键为双方并集；无 665–729 fork 副本、无重复前缀。 |
| **当前状态** | 待 BUILD 新增目录/注册契约测试。 |

#### 案例 2.2：origin 约束枚举并集

| 字段 | 内容 |
|---|---|
| **ID** | TC-MIG-002 |
| **对应 Spec** | REQ-MIG-002；SC-MIG-002 |
| **优先级** | P0 |
| **预置条件** | 隔离数据库已应用 origin 约束迁移；分别准备含 `project_chat` 或 `project_discussion` issue、关联 comment 和 `project_chat_session` 的夹具及兼容夹具；回退期间无并发业务写入。 |
| **输入** | 运行 CP-4：`TestUpstreamSyncOriginMigrationSource`（迁移源码 origin 并集与校验）、`TestOriginRollbackPreflight`（14 个表驱动预检用例，其中 7 个非法/不兼容 origin 必须拒绝，且不产生内容读取）、`TestProjectChatRollbackPreflight`（796 down 遇到多 project_chat 包含 issue 时整请求拒绝）。真实 BASE..FORK 升级夹具与数据库级回退拒绝由 CP-6 单独执行。 |
| **预期结果** | `origin_rollback_preflight_cases=14 rejected=7`；三个测试 PASS；源码并集覆盖 11 个合法 origin。真实库账本/数据不变与 `superseded_668_rollback_rejected=true`、`weixin_667_rollback_rejected=true` 由 CP-6 断言（CP-4 的预检测试是 fake-query 单元级，不声称真实库 down 请求证据）。 |
| **当前状态** | 2026-11-25 修订：升级测试归属 CP-6，避免一次 run 内重复占用一次性空库；CP-4 定向执行见 test-report。 |

#### 案例 2.3：空库 up/down/up 回环

| 字段 | 内容 |
|---|---|
| **ID** | TC-MIG-003 |
| **对应 Spec** | REQ-MIG-003；SC-MIG-003 |
| **优先级** | P0 |
| **预置条件** | 本轮独立 PostgreSQL 数据库为空，不含与回退目标不兼容的 origin。 |
| **输入** | 运行 `TestUpstreamSyncMigrationRoundTrip`，依次 up 到 818、仅按逆序 down `818–754`、重新 up；使用真实迁移 hooks/conditions，不执行无范围的完整 down。 |
| **预期结果** | `head=818 roundtrip=up-down-up`；`down_range=818-754`；`upstream_versions_preserved=true`（含上游 665–753）；`duplicate_versions=0`；down 后无 754–818 记录，二次 up 后约束仍为 11 个合法值。 |
| **当前状态** | 待 BUILD 新增真实限定范围迁移回环测试；仅空隔离库执行，不声称有业务数据的库可无损执行整个回环。 |

#### 案例 2.4：既有 fork 库真实升级

| 字段 | 内容 |
|---|---|
| **ID** | TC-MIG-004 |
| **对应 Spec** | REQ-MIG-004；SC-MIG-004 |
| **优先级** | P0 |
| **预置条件** | 相互独立且等价的隔离数据库已应用真实 `BASE..FORK` 全链，含 `project_chat` / `project_discussion` 数据、关联 comment 与 fork 665–729 账本。 |
| **输入** | 运行 `TestUpstreamSyncInstalledVersionMapping`：在一个夹具以朴素全量 `+89` 映射证明上游 668 失败；在另一个夹具按 `665–666`、`667–671`、`674–729` 的 +89 映射，旧 `672/673` 加 `legacy_` 前缀并保留 `applied_at`，以 applied 记录跳过上游 668 并在修复说明中标识 superseded，真实重放 `761/762` 并用 hooks/conditions 执行合并后完整 up；独立验证含两种 project origin 的 superseded 668 down 在请求开始前拒绝，兼容夹具 668 down 与 667 down 的前驱约束；另验证含 weixin 的 667 down 被拒绝。 |
| **预期结果** | `fixture_isolation=true`；`naive_mapping_fails_at=668`；`renamed_rows=63 legacy_prefixed_rows=2`；`legacy_applied_at_preserved=true`；`origin_values=11 origin_validated=true`；`project_origin_rows_preserved=true`；`superseded_668_rollback_rejected=true`、`superseded_668_down_operations=0`、`superseded_668_data_and_ledger_unchanged=true`、`superseded_668_project_origins_tested=2`；`predecessor_668=9_not_valid 667=8_validated`、`weixin_667_rollback_rejected=true`；`head=818 second_up_noop=true`；不访问已部署库。 |
| **当前状态** | 待 BUILD 新增真实升级、独立负对照与 superseded 回退测试。 |

### 功能 3：二开行为保留

#### 案例 3.1：wakeup 授权与 teardown 顺序

| 字段 | 内容 |
|---|---|
| **ID** | TC-FBP-001 |
| **对应 Spec** | REQ-FBP-001/002；SC-FBP-001/002 |
| **优先级** | P0 |
| **预置条件** | admission 四条件夹具和含 chat draft restore/chat wakeup/builder draft/private session/project_shared session 的 runtime teardown 事务夹具。 |
| **输入** | 运行 execution admission 拒绝/允许用例与 `TestRuntimeTeardownMergeCleanupOrder`、`TestRuntimeTeardownMergeRollbackAndSharedSession`，依次在各清理步骤注入失败并观察事务回滚。 |
| **预期结果** | 缺收据、头不匹配、撤销均在 wakeup 写入、claim task 或启动 agent 前拒绝并保留可读诊断（`wakeup_refused_before_side_effects=true`）；已知缺口：pipeline 条件不满足的准入拒绝无用例单独覆盖；合法请求可 admission；`teardown_order=chat_draft_restore,chat_wakeup,builder_draft,private_session`；`teardown_shared_session_preserved=true private_rows=0`；失败时 `teardown_stops_on_error=true failed_step=<step>`、回滚后 `teardown_rollback_rows_kept=true shared_session_still_bound=true`。 |
| **当前状态** | 复用 admission 测试，新增 teardown 组合顺序测试。 |

#### 案例 3.2：task slot 与 retry 锁

| 字段 | 内容 |
|---|---|
| **ID** | TC-FBP-002 |
| **对应 Spec** | REQ-FBP-003/004；SC-FBP-003/004 |
| **优先级** | P0 |
| **预置条件** | 目录锁被占用；task slot 已获取；retry 场景存在 runtime binding 变化和并发 agent enqueue；准备 Trae 流断开与 Hermes 假会话夹具。 |
| **输入** | CP-8 运行目录锁取消、slot 重取和 retry child 保持用例、`TestTraePromptStreamDisconnect`、`TestFailTaskTraeDisconnectNeedsToolHistory` 及 issue/chat supplement handler 协商测试；CP-12 在 Linux 实际执行 POSIX 假进程测试 `TestTraecliDisconnectToolHistory` 与 `TestHermesSupplement.*`。追踪 runtime sweepers/`RecoverOrphanedTasks` → `HandleFailedTasks` → `MaybeRetryFailedTask` 的独立批量链，确认哪些 Trae 失败可达；若可达则定向验证无证明不重试且不抑制无关合法重试，不预断已存在漏洞。 |
| **预期结果** | `slot_reacquired=true`；等待期间释放 slot，获锁后重取；取消不永久消耗 token 且诊断包含 local directory wait 原因；`retry_task_delta=1`；child 身份不变；锁失败不留半创建任务。确认 Trae 断流且已证明无工具调用启动时 `retry_children=1`；历史缺失或工具调用已启动时 `retry_children=0`，不能将其他服务端/认证错误误判成确认断流。Hermes 仅已协商且主 turn 实际活动时可 steer，确认才算投递，turn 结束走既有排队回退，确认不污染 transcript、不覆盖主 turn 结果。 |
| **当前状态** | 复用上游 Trae/Hermes 与既有取消/retry 测试，必要时补组合负例及 slot 释放/重取观测；不运行真实 agent。 |

#### 案例 3.3：terminal report 围栏与 #146 recovery

| 字段 | 内容 |
|---|---|
| **ID** | TC-FBP-003 |
| **对应 Spec** | REQ-FBP-005；SC-FBP-005 |
| **优先级** | P0 |
| **预置条件** | 同一 task 两个 generation 的 claim tuple；health snapshot 注入失败；准备 #146 recovery 持久记录及可控假投递。 |
| **输入** | 运行 terminal report store/delivery 既有用例、上游 `TestTerminalReportReplaysAfterDaemonRestart` 与 `TestMRecovery003`、`TestMRecovery004`；核对新交集 `terminal_report_queue_test.go` 的台账归属为 #146，并验证上游 Trae 字段与 fork recovery 同时保存、重开及遵循 #146 的回放限制。 |
| **预期结果** | 两代报告均可投递且旧代不覆盖新代；recovery 描述重开不丢失、身份/根/双摘要不符被拒绝，记录保留且不直接执行磁盘描述；普通报告仍可投递，`no_tool_calls_started=true` 持久化及重启重放后保持（`recovery_replay: pending=1 delivered=0 sends=0 no_tool_calls_started=true`）；该字段与 #146 recovery 不互相覆盖，新增的终态恢复组合测试归因 #146。 |
| **当前状态** | 复用 #146 与上游测试，必要时补同记录组合回归并确认实际 PASS；恢复测试台账归属 #146。 |

#### 案例 3.4：实时隐私与 revocation

| 字段 | 内容 |
|---|---|
| **ID** | TC-FBP-004 |
| **对应 Spec** | REQ-FBP-006/007；SC-FBP-006/007 |
| **优先级** | P0 |
| **预置条件** | 两个 private session owner；owner 人类及 owner 发起、其他成员发起、无真人发起的 task-token 夹具；目标成员有 presenter target、socket，并走 guest demotion；另有其他 workspace target。 |
| **输入** | 运行实时隐私、`TestChatSessionTaskTokenOwnerAccess`、presenter 清理、workspace scope 和 guest demotion 组合用例；核对 task 自有 `/api/chat/history` 不受 owner 路由拦截。 |
| **预期结果** | `cross_session_events=0`；上游 wakeup/inbox/reference-filtered 事件仍按各自 scope 投递；owner 人类及 owner 发起有效任务可访问，其他成员或无真人发起的 task 不能列出/读取/写入/创建 owner chat、读取个人 wakeup 或 builder，也不能取消 owner chat task；拒绝后 task 状态不变，task 自有 history 可用。目标 presenter 授权被清理（`guest_demotion_targets_cleaned=true cannot_invoke=true`）；socket 断连走同一 revokeMember 路径，本用例未建立真实 WS 断言；目标 workspace 权限撤销；`foreign_workspace_targets_preserved=true`。 |
| **当前状态** | 复用上游 owner 隐私和现有实时/清理测试，新增 guest demotion 组合断言。 |

#### 案例 3.5：autopilot 幂等

| 字段 | 内容 |
|---|---|
| **ID** | TC-FBP-005 |
| **对应 Spec** | REQ-FBP-008；SC-FBP-008 |
| **优先级** | P0 |
| **预置条件** | 同一 canonical maturity request 重放两次；启用 local-directory gate 和 project-chat reuse。 |
| **输入** | 运行 `TestAutopilotQuotaUnmeteredRunIgnoresFullQuota`、`TestAutopilotQuotaReconcilerSettlesTerminalOnlyOnce`、`TestAutopilotDispatch_PrivateProjectNeedsTheRunsHuman`、`TestEnsureProjectChatSessionGreenFieldNoIssue`。 |
| **预期结果** | 同一 request 重试复用 run（`autopilot_run_reused=true metering_decisions=1`）；并发结算只落一次（`metering_settlements=1 replicas=2`）；每个 run 重试后 task 数为 1（`autopilot_tasks_after_retry=1,1 runs=2`）；project_chat 复用与不建 Issue 由 ensure 用例覆盖；private project 权限仍生效。已知缺口：chat 创建数未直接计数。 |
| **当前状态** | 待 BUILD 新增 autopilot 组合幂等回归。 |

#### 案例 3.6：Pi 清理与 Windows 输出

| 字段 | 内容 |
|---|---|
| **ID** | TC-FBP-006 |
| **对应 Spec** | REQ-FBP-009；SC-FBP-009 |
| **优先级** | P0 |
| **预置条件** | 同一最终候选树可由原生 Windows 与 Linux 环境访问，且两侧 Go 可运行；Pi 自然退出后 stderr 被持有、活动工具、成功后台服务和拒绝 resume 均用测试创建的假进程，不执行真实 agent CLI。若任一平台不可用则 CP 阻塞，不联网或自动安装。 |
| **输入** | BUILD 新增 `scripts/test-upstream-sync-pi-platform.mjs`，从 Windows 调用本机 Go 与可访问同一候选树的 Linux Go（例如现有 WSL，不自动配置）；两侧分别核验操作系统、候选 HEAD 和工作树身份，Linux 选择 `TestPiCleanup.*`、`TestPiExecuteReportsRefusedResume`、skill identity、`TestPiOutput.*`、`TestTraecliDisconnectToolHistory` 和 `TestHermesSupplement.*`，Windows 选择 skill identity 和 `TestPiOutput.*`，要求指定测试真实 PASS 且非 SKIP。脚本只在两侧真实测试通过后输出平台及候选一致标记；脚本随项目 `scripts/` 纳入最终证据输入。 |
| **预期结果** | Linux 的 detached-tool、background-service、resume、Trae 假进程与 Hermes steer 测试实际 PASS，Windows 的输出预算测试实际 PASS，skill identity 实际 PASS；`platform_linux_cleanup_and_resume=passed`、`platform_windows_pi_output=passed`、`platform_commit_match=true`；不以一侧结果冒充双平台通过。重复 fork cleanup 实现已退役。 |
| **当前状态** | 待 BUILD 新增双平台检查脚本并执行；Linux/Windows 环境可用性尚未验证。 |

#### 案例 3.7：最终候选全量门禁

| 字段 | 内容 |
|---|---|
| **ID** | TC-FBP-007 |
| **对应 Spec** | REQ-FBP-010；SC-FBP-010 |
| **优先级** | P0 |
| **预置条件** | 最终 merge commit 已生成；Linux 容器运行环境就绪：CP-13 镜像（Go+git）、Node 22 Linux 发行版、pin 匹配的 AIFIRST tools checkout、Go module cache、Redis 容器与一次性数据库容器共享 netns、已迁移的一次性 AIFI45 数据库、宿主经代理预取的 pnpm store 与 pnpm 包（容器无代理路由，安装以 `--offline --store-dir /store` 进行，平台可选依赖需预先入 store）；`TURBO_CONCURRENCY=1`（绑定挂载上并发 Vitest worker 启动超时）；`MULTICA_CP13_*` 与 `AIFI45_DISPOSABLE_NONCE` 已导出。Windows 检出不作为该门禁环境：其同链失败与冻结基线同因（CRLF/macOS 脚本断言、Unix 权限断言）。 |
| **输入** | `node scripts/test-upstream-sync-cp13-linux.mjs`：校验 `MULTICA_EXPECTED_COMMIT`，用 `git archive` 解出 LF 检出，在容器内依次执行 `pnpm test:scripts`、`pnpm typecheck`、`pnpm lint`、`pnpm test`、`bash scripts/test-go.sh --race`，并核对运行前后 HEAD。 |
| **预期结果** | 命令退出 0；输出含 `cp13_linux=passed`、`cp13_commit_match=true`、`# pass`、`Tasks:` 及 daemon/migrations 包观测；新增回归 0；既有失败只在 fork 基线同命令复现并记录（Windows 证据见 test-report）。 |
| **当前状态** | 2026-11-25 修订：改为 Linux LF 脚本化门禁；定向验证进行中。 |

#### 案例 3.8：讨论晋升权限与事务

| 字段 | 内容 |
|---|---|
| **ID** | TC-FBP-008 |
| **对应 Spec** | REQ-FBP-011；SC-FBP-011 |
| **优先级** | P0 |
| **预置条件** | 私有项目 Discussion、工作区成员和可撤销的项目访问权限；隔离数据库已迁移。 |
| **输入** | 运行 CP-15 所列 handler/service 测试；补私有项目先无权、授权后成功及撤权后同幂等键重放的回归；审查合并代码，对照上游移除 Issue 数量限额。 |
| **预期结果** | 无项目权限返回 `project_not_found`、不新增 Issue 或幂等记录；授权后成功且相同请求复用结果；撤权后重放重新检查并拒绝且零新增；事务失败或非法选择无 Issue、关联记录及幂等预留残留；保留成员、活动会话与来源检查。代码审查确认不恢复上游已移除的 Issue 数量限额；CP-15 的测试本身不证明该限额已移除。 |
| **当前状态** | 待 BUILD 执行权限变化回归及代码审查；CP-15 中观测标记为测试计划，尚未实际产生。 |

#### 案例 3.9：附件草稿范围收窄为访客上传

| 字段 | 内容 |
|---|---|
| **ID** | TC-FBP-009 |
| **对应 Spec** | REQ-FBP-012；SC-FBP-012 |
| **优先级** | P0 |
| **预置条件** | 工作区含 owner 成员与 guest 成员；隔离数据库已迁移；私有 mock 存储。 |
| **输入** | 运行 CP-16 所列 handler/service 测试：成员未绑定上传被他人读取、已移除上传者的未绑定行被他人读取、访客未绑定草稿被他人读取/预览/删除/下载、访客草稿设为头像、成员/已移除上传者/访客 169h 行清理、绑定竞态。 |
| **预期结果** | `draft_scope: member_unbound_other=200 guest_unbound_other=404 guest_delete_other=404`；`draft_scope: removed_uploader_unbound_other=200`；访客草稿头像发布 403；`sweep_scope: member_retained=1 guest_swept=1 removed_retained=1`；严格 168h 边界由生产候选查询判定；绑定对象在 AgeBoundary 用例中不被删除；来源快照行不属草稿且永不清理。清理只匹配执行时仍为 guest 的上传者；上传者角色被降级场景（无持久用途标记）为已知限制。 |
| **当前状态** | 2026-11-25 隔离库定向通过（见 test-report）；待最终提交同次重跑。 |

## 三、测试执行矩阵

| 功能模块 | 单元/契约 | 项目集成 | 浏览器/E2E | 状态 |
|---|---|---|---|---|
| 上游同步 | TC-USY-001/002 | Git 双父、矩阵、生成物 | 不适用 | 待执行 |
| Mobile | TC-USY-003 | typecheck/lint/Vitest | native/device 不适用 | 待执行 |
| 迁移兼容 | TC-MIG-001/002/004 | TC-MIG-002 不兼容回退拒绝 + TC-MIG-003 限定空库回环 + TC-MIG-004 独立既有库升级 | 不适用 | 待执行 |
| 授权与清理 | TC-FBP-001 | admission + teardown | 不适用 | 待执行 |
| 草稿范围 | TC-FBP-009 | CP-16 访客草稿门 + 清理范围 | 不适用 | 待执行 |
| 容量、重试与 steer | TC-FBP-002 | slot/retry 并发链、Trae 无工具调用限制、Hermes steer | 不适用 | 待执行 |
| 终态报告 | TC-FBP-003 | generation/claim、上游 Trae 与 #146 recovery | 不适用 | 待执行 |
| 隐私与撤销 | TC-FBP-004 | chat owner/task-token、realtime + revoke | 不适用 | 待执行 |
| autopilot 与讨论晋升 | TC-FBP-005/008 | request replay + metering；私有项目权限、晋升幂等和事务 | 不适用 | 待执行 |
| Pi | TC-FBP-006 | cleanup + output drain | 不适用 | 待执行 |
| 全量回归 | TC-FBP-007 | 前端 + Go race | 不适用 | 待执行 |

## 四、回归风险矩阵

| 风险区域 | 本次改动 | 已有/新增回归保护 | 风险等级 |
|---|---|---|---|
| 双父历史与用户文件 | merge、台账、NUL | CP-1 Git/矩阵契约 | 高 |
| 迁移版本与约束 | 65 个迁移 +89 顺延、枚举并集、不兼容数据整请求预检拒绝、上游 668 与 fork 761/762 修复链 | CP-3/4/5/6；核验无 down 操作及 issue/comment/project_chat_session 与完整账本保留 | 高 |
| wakeup 授权 | 上游 chat wakeup 接入 fork admission | CP-7 | 高 |
| runtime teardown | 新旧清理顺序合并 | CP-7 | 高 |
| task slot/retry/steer | lease 释放重取、enqueue 锁、Trae 无工具调用重试及 Hermes steer | CP-8 + CP-12 的 Linux 假进程测试 | 高 |
| terminal report | claim/generation、health、Trae 字段和 #146 recovery 并存 | CP-9 | 高 |
| chat owner/实时隐私/revocation | owner/task token、私有路由与共享撤销路径 | CP-10 | 高 |
| autopilot 与讨论晋升 | request-key 幂等、metering、project-chat reuse；项目权限重检、晋升事务与已移除的 Issue 数量限额 | CP-11/15 + 上游限额移除的代码审查 | 高 |
| Pi | 上游 cleanup 与 fork Windows output | CP-12 | 中 |
| 生成物 | sqlc/治理重跑 | CP-2 + CP-13 | 中 |
| Mobile | 85 个上游文件、独立依赖栈 | CP-14 | 高 |
| 全仓回归 | 上游大窗口合并 | CP-13 + CP-14 + fork 基线对账 | 高 |

## 五、建议补充顺序

1. **P0（合并提交前）**：对 fork HEAD、MERGE_HEAD、矩阵和 NUL 做可行预检；做定向测试、生成物一致性及根/mobile 门禁预跑。生成物预检对比候选内容，不把合并产生的暂存差异误当作最终 CP-2 的提交后漂移检查；此时没有双父 commit，不将预检算作最终 CP-1。
2. **P0（最终候选）**：另获用户授权创建 merge commit 后，在同一最终 merge commit 完整重跑 CP-1 至 CP-16，作为同次证据，不拼接提交前预跑结果。
3. **P1（仅出现红项时）**：在 fork 基线执行同命令归因；只有确认是本次新增回归才进入修复迭代。新提交须另获授权并重新取证。

## 六、同次执行证据计划

Go/TypeScript/Node 栈不使用 pytest-cov；本计划不宣称覆盖率保证。冻结业务根中的合并真源、迁移目录、执行链、测试选择、生成器配置和台账；STDD change 目录与运行产物不进入 `inputs`。`server/pkg` 和 `server/ee` 分别覆盖开源及 EE SQL 查询/生成物，`server/migrations` 覆盖 schema；新增窗口的 docs、core、views 与 EE 输入也纳入。BUILD 中若新增未覆盖的受影响路径，只增补 `inputs` 并重新取证。CP-1 至 CP-16 承载上文对应 TC 的观测；其中 CP-12 也执行 TC-FBP-002 的 POSIX 假进程测试，最终以更新后的 Canonical SC 和同一新 merge commit 验证；旧 candidate 的结果不混入。

```stdd-evidence-plan-v1
{
  "task": "2026-11-24-upstream-sync-92a4e450f",
  "inputs": [
    {"root": "project", "path": "AGENTS.md"},
    {"root": "project", "path": ".github/"},
    {"root": "project", "path": "CUSTOM.md"},
    {"root": "project", "path": "CUSTOM-LEDGER.md"},
    {"root": "project", "path": "package.json"},
    {"root": "project", "path": "pnpm-lock.yaml"},
    {"root": "project", "path": "pnpm-workspace.yaml"},
    {"root": "project", "path": "turbo.json"},
    {"root": "project", "path": "README.md"},
    {"root": "project", "path": "README.ja.md"},
    {"root": "project", "path": "README.zh.md"},
    {"root": "project", "path": "scripts/"},
    {"root": "project", "path": "server/cmd"},
    {"root": "project", "path": "server/ee", "optional": true},
    {"root": "project", "path": "server/internal"},
    {"root": "project", "path": "server/migrations"},
    {"root": "project", "path": "server/pkg"},
    {"root": "project", "path": "server/go.mod"},
    {"root": "project", "path": "server/go.sum"},
    {"root": "project", "path": "server/sqlc.yaml"},
    {"root": "project", "path": "packages/eslint-config/base.js"},
    {"root": "project", "path": "packages/eslint-config/control-shape.js"},
    {"root": "project", "path": "packages/eslint-config/full-page-navigation.js"},
    {"root": "project", "path": "packages/eslint-config/icon-button-name.js"},
    {"root": "project", "path": "packages/eslint-config/next.js"},
    {"root": "project", "path": "packages/eslint-config/react.js"},
    {"root": "project", "path": "packages/eslint-config/package.json"},
    {"root": "project", "path": "packages/core/api"},
    {"root": "project", "path": "packages/core/billing"},
    {"root": "project", "path": "packages/core/chat"},
    {"root": "project", "path": "packages/core/diagnostics"},
    {"root": "project", "path": "packages/core/docs", "optional": true},
    {"root": "project", "path": "packages/core/modals"},
    {"root": "project", "path": "packages/core/issues"},
    {"root": "project", "path": "packages/core/paths"},
    {"root": "project", "path": "packages/core/platform"},
    {"root": "project", "path": "packages/core/projects"},
    {"root": "project", "path": "packages/core/realtime"},
    {"root": "project", "path": "packages/core/types"},
    {"root": "project", "path": "packages/core/workspace"},
    {"root": "project", "path": "packages/core/package.json"},
    {"root": "project", "path": "packages/ee/project-folders", "optional": true},
    {"root": "project", "path": "packages/ui/icons"},
    {"root": "project", "path": "packages/ui/components/common"},
    {"root": "project", "path": "packages/ui/styles"},
    {"root": "project", "path": "packages/ui/package.json"},
    {"root": "project", "path": "packages/views/agents"},
    {"root": "project", "path": "packages/views/apps", "optional": true},
    {"root": "project", "path": "packages/views/auth"},
    {"root": "project", "path": "packages/views/chat"},
    {"root": "project", "path": "packages/views/common"},
    {"root": "project", "path": "packages/views/dashboard"},
    {"root": "project", "path": "packages/views/docs", "optional": true},
    {"root": "project", "path": "packages/views/editor"},
    {"root": "project", "path": "packages/views/inbox"},
    {"root": "project", "path": "packages/views/issues"},
    {"root": "project", "path": "packages/views/layout"},
    {"root": "project", "path": "packages/views/locales"},
    {"root": "project", "path": "packages/views/modals"},
    {"root": "project", "path": "packages/views/projects"},
    {"root": "project", "path": "packages/views/search"},
    {"root": "project", "path": "packages/views/settings"},
    {"root": "project", "path": "packages/views/skills"},
    {"root": "project", "path": "packages/views/squads"},
    {"root": "project", "path": "packages/views/package.json"},
    {"root": "project", "path": "apps/docs/app/global.css"},
    {"root": "project", "path": "apps/docs/components/demos"},
    {"root": "project", "path": "apps/docs/content/docs"},
    {"root": "project", "path": "apps/docs/lib"},
    {"root": "project", "path": "apps/docs/proxy.ts"},
    {"root": "project", "path": "apps/docs/proxy.test.ts"},
    {"root": "project", "path": "apps/docs/public/videos/demos", "optional": true},
    {"root": "project", "path": "apps/web/app"},
    {"root": "project", "path": "apps/web/platform"},
    {"root": "project", "path": "apps/web/package.json"},
    {"root": "project", "path": "apps/web/next.config.ts"},
    {"root": "project", "path": "apps/desktop/src"},
    {"root": "project", "path": "apps/desktop/scripts"},
    {"root": "project", "path": "apps/desktop/electron-builder.yml"},
    {"root": "project", "path": "apps/desktop/electron.vite.config.ts"},
    {"root": "project", "path": "apps/desktop/eslint.config.mjs"},
    {"root": "project", "path": "apps/desktop/package.json"},
    {"root": "project", "path": "apps/desktop/tsconfig.json"},
    {"root": "project", "path": "apps/desktop/tsconfig.node.json"},
    {"root": "project", "path": "apps/desktop/tsconfig.web.json"},
    {"root": "project", "path": "apps/desktop/vitest.config.ts"},
    {"root": "project", "path": "apps/mobile/AGENTS.md"},
    {"root": "project", "path": "apps/mobile/app"},
    {"root": "project", "path": "apps/mobile/assets"},
    {"root": "project", "path": "apps/mobile/components"},
    {"root": "project", "path": "apps/mobile/data"},
    {"root": "project", "path": "apps/mobile/lib"},
    {"root": "project", "path": "apps/mobile/locales"},
    {"root": "project", "path": "apps/mobile/patches"},
    {"root": "project", "path": "apps/mobile/scripts"},
    {"root": "project", "path": "apps/mobile/app.config.ts"},
    {"root": "project", "path": "apps/mobile/app.config.test.ts"},
    {"root": "project", "path": "apps/mobile/babel.config.js"},
    {"root": "project", "path": "apps/mobile/eslint.config.js"},
    {"root": "project", "path": "apps/mobile/global.css"},
    {"root": "project", "path": "apps/mobile/global.css.d.ts"},
    {"root": "project", "path": "apps/mobile/metro.config.js"},
    {"root": "project", "path": "apps/mobile/nativewind-env.d.ts"},
    {"root": "project", "path": "apps/mobile/package.json"},
    {"root": "project", "path": "apps/mobile/tailwind.config.js"},
    {"root": "project", "path": "apps/mobile/tsconfig.json"},
    {"root": "project", "path": "apps/mobile/vitest.config.ts"},
    {"root": "project", "path": "e2e/"},
    {"root": "project", "path": ".dockerignore"},
    {"root": "project", "path": ".gitattributes"},
    {"root": "project", "path": ".env.example"},
    {"root": "project", "path": ".gitignore"},
    {"root": "project", "path": ".goreleaser.yml"},
    {"root": "project", "path": ".vercelignore"},
    {"root": "project", "path": "CLI_AND_DAEMON.md"},
    {"root": "project", "path": "CLI_INSTALL.md"},
    {"root": "project", "path": "CONTRIBUTING.md"},
    {"root": "project", "path": "Dockerfile.collab", "optional": true},
    {"root": "project", "path": "Dockerfile.web"},
    {"root": "project", "path": "LICENSE"},
    {"root": "project", "path": "Makefile"},
    {"root": "project", "path": "SELF_HOSTING.md"},
    {"root": "project", "path": "SELF_HOSTING_ADVANCED.md"},
    {"root": "project", "path": "apps/collab/package.json", "optional": true},
    {"root": "project", "path": "apps/collab/src", "optional": true},
    {"root": "project", "path": "apps/collab/tsconfig.json", "optional": true},
    {"root": "project", "path": "apps/desktop/.gitignore"},
    {"root": "project", "path": "apps/docs/app"},
    {"root": "project", "path": "apps/docs/next.config.mjs"},
    {"root": "project", "path": "apps/docs/package.json"},
    {"root": "project", "path": "apps/docs/public"},
    {"root": "project", "path": "apps/docs/source.config.ts"},
    {"root": "project", "path": "apps/docs/turbo.json", "optional": true},
    {"root": "project", "path": "apps/storybook/.storybook"},
    {"root": "project", "path": "apps/storybook/src"},
    {"root": "project", "path": "apps/web/components"},
    {"root": "project", "path": "apps/web/config"},
    {"root": "project", "path": "apps/web/eslint.config.mjs"},
    {"root": "project", "path": "apps/web/features"},
    {"root": "project", "path": "apps/web/proxy.test.ts"},
    {"root": "project", "path": "apps/web/proxy.ts"},
    {"root": "project", "path": "apps/web/turbo.json", "optional": true},
    {"root": "project", "path": "deploy/helm/multica"},
    {"root": "project", "path": "docker-compose.selfhost.build.yml"},
    {"root": "project", "path": "docker-compose.selfhost.yml"},
    {"root": "project", "path": "docs/inbox-read-protection.md", "optional": true},
    {"root": "project", "path": "docs/theming.md"},
    {"root": "project", "path": "knip.jsonc"},
    {"root": "project", "path": "packages/core/agents"},
    {"root": "project", "path": "packages/core/ai-traffic", "optional": true},
    {"root": "project", "path": "packages/core/appearance"},
    {"root": "project", "path": "packages/core/config"},
    {"root": "project", "path": "packages/core/connected-apps"},
    {"root": "project", "path": "packages/core/dashboard"},
    {"root": "project", "path": "packages/core/drafts"},
    {"root": "project", "path": "packages/core/feature-flags"},
    {"root": "project", "path": "packages/core/github"},
    {"root": "project", "path": "packages/core/inbox"},
    {"root": "project", "path": "packages/core/issue-views"},
    {"root": "project", "path": "packages/core/issue-workflows"},
    {"root": "project", "path": "packages/core/navigation"},
    {"root": "project", "path": "packages/core/notification-preferences"},
    {"root": "project", "path": "packages/core/permissions"},
    {"root": "project", "path": "packages/core/properties"},
    {"root": "project", "path": "packages/core/query-client.ts"},
    {"root": "project", "path": "packages/core/runtimes"},
    {"root": "project", "path": "packages/core/search-index"},
    {"root": "project", "path": "packages/core/security"},
    {"root": "project", "path": "packages/core/session-prompt"},
    {"root": "project", "path": "packages/core/shortcuts"},
    {"root": "project", "path": "packages/core/turbo.json"},
    {"root": "project", "path": "packages/core/weixin", "optional": true},
    {"root": "project", "path": "packages/ee/LICENSE", "optional": true},
    {"root": "project", "path": "packages/ee/README.md", "optional": true},
    {"root": "project", "path": "packages/ee/eslint.config.mjs", "optional": true},
    {"root": "project", "path": "packages/ee/index.ts", "optional": true},
    {"root": "project", "path": "packages/ee/package.json", "optional": true},
    {"root": "project", "path": "packages/ee/test", "optional": true},
    {"root": "project", "path": "packages/ee/tsconfig.json", "optional": true},
    {"root": "project", "path": "packages/ee/vitest.config.ts", "optional": true},
    {"root": "project", "path": "packages/eslint-config/reduced-motion.js", "optional": true},
    {"root": "project", "path": "packages/eslint-config/reduced-motion.test.js", "optional": true},
    {"root": "project", "path": "packages/eslint-config/turbo.json", "optional": true},
    {"root": "project", "path": "packages/ui/components"},
    {"root": "project", "path": "packages/ui/docs"},
    {"root": "project", "path": "packages/ui/lib"},
    {"root": "project", "path": "packages/ui/markdown"},
    {"root": "project", "path": "packages/ui/test"},
    {"root": "project", "path": "packages/ui/turbo.json", "optional": true},
    {"root": "project", "path": "packages/views/attachments"},
    {"root": "project", "path": "packages/views/autopilots"},
    {"root": "project", "path": "packages/views/billing"},
    {"root": "project", "path": "packages/views/dev-toolbar"},
    {"root": "project", "path": "packages/views/eslint-i18n-guard.d.mts"},
    {"root": "project", "path": "packages/views/eslint-i18n-guard.mjs"},
    {"root": "project", "path": "packages/views/eslint-i18n-guard.test.ts"},
    {"root": "project", "path": "packages/views/eslint.config.mjs"},
    {"root": "project", "path": "packages/views/extensions", "optional": true},
    {"root": "project", "path": "packages/views/i18n"},
    {"root": "project", "path": "packages/views/invitations"},
    {"root": "project", "path": "packages/views/issue-views"},
    {"root": "project", "path": "packages/views/lark"},
    {"root": "project", "path": "packages/views/my-issues"},
    {"root": "project", "path": "packages/views/navigation"},
    {"root": "project", "path": "packages/views/onboarding"},
    {"root": "project", "path": "packages/views/platform"},
    {"root": "project", "path": "packages/views/plugins"},
    {"root": "project", "path": "packages/views/rich-content"},
    {"root": "project", "path": "packages/views/runtimes"},
    {"root": "project", "path": "packages/views/telegram"},
    {"root": "project", "path": "packages/views/test"},
    {"root": "project", "path": "packages/views/turbo.json", "optional": true},
    {"root": "project", "path": "packages/views/vitest.config.ts"},
    {"root": "project", "path": "packages/views/voice"},
    {"root": "project", "path": "packages/views/wecom"},
    {"root": "project", "path": "packages/views/whats-new"},
    {"root": "project", "path": "packages/views/workflows"},
    {"root": "project", "path": "patches/@tiptap__y-tiptap@3.3.1.patch", "optional": true}
  ],
  "coverage": {"applicability": "not_applicable", "reason": "本次为 Go、TypeScript 与 Node 契约验证，不使用 pytest-cov，不宣称覆盖率保证。"},
  "checks": [
    {"tc": "TC-USY-001", "case_id": "merge-ledger-contract", "requirement": "REQ-USY-001", "scenarios": ["SC-USY-001", "SC-USY-002", "SC-USY-004"], "cp": "CP-1", "kind": "command", "applicability": "required"},
    {"tc": "TC-USY-002", "case_id": "generated-drift", "requirement": "REQ-USY-003", "scenarios": ["SC-USY-003"], "cp": "CP-2", "kind": "command", "applicability": "required"},
    {"tc": "TC-USY-003", "case_id": "mobile-quality-gates", "requirement": "REQ-USY-005", "scenarios": ["SC-USY-005"], "cp": "CP-14", "kind": "command", "applicability": "required"},
    {"tc": "TC-MIG-001", "case_id": "migration-catalog", "requirement": "REQ-MIG-001", "scenarios": ["SC-MIG-001"], "cp": "CP-3", "kind": "command", "applicability": "required"},
    {"tc": "TC-MIG-002", "case_id": "origin-union", "requirement": "REQ-MIG-002", "scenarios": ["SC-MIG-002"], "cp": "CP-4", "kind": "command", "applicability": "required"},
    {"tc": "TC-MIG-003", "case_id": "empty-db-roundtrip", "requirement": "REQ-MIG-003", "scenarios": ["SC-MIG-003"], "cp": "CP-5", "kind": "command", "applicability": "required"},
    {"tc": "TC-MIG-004", "case_id": "installed-db-upgrade", "requirement": "REQ-MIG-004", "scenarios": ["SC-MIG-004"], "cp": "CP-6", "kind": "command", "applicability": "required"},
    {"tc": "TC-FBP-001", "case_id": "wakeup-teardown", "requirement": "REQ-FBP-001", "scenarios": ["SC-FBP-001", "SC-FBP-002"], "cp": "CP-7", "kind": "command", "applicability": "required"},
    {"tc": "TC-FBP-002", "case_id": "slot-retry", "requirement": "REQ-FBP-003", "scenarios": ["SC-FBP-003", "SC-FBP-004"], "cp": "CP-8", "kind": "command", "applicability": "required"},
    {"tc": "TC-FBP-003", "case_id": "terminal-generation", "requirement": "REQ-FBP-005", "scenarios": ["SC-FBP-005"], "cp": "CP-9", "kind": "command", "applicability": "required"},
    {"tc": "TC-FBP-004", "case_id": "privacy-revoke", "requirement": "REQ-FBP-006", "scenarios": ["SC-FBP-006", "SC-FBP-007"], "cp": "CP-10", "kind": "command", "applicability": "required"},
    {"tc": "TC-FBP-005", "case_id": "autopilot-replay", "requirement": "REQ-FBP-008", "scenarios": ["SC-FBP-008"], "cp": "CP-11", "kind": "command", "applicability": "required"},
    {"tc": "TC-FBP-006", "case_id": "pi-cleanup-output", "requirement": "REQ-FBP-009", "scenarios": ["SC-FBP-009"], "cp": "CP-12", "kind": "command", "applicability": "required"},
    {"tc": "TC-FBP-007", "case_id": "full-quality-gates", "requirement": "REQ-FBP-010", "scenarios": ["SC-FBP-010"], "cp": "CP-13", "kind": "command", "applicability": "required"},
    {"tc": "TC-FBP-008", "case_id": "promotion-private-access-and-transaction", "requirement": "REQ-FBP-011", "scenarios": ["SC-FBP-011"], "cp": "CP-15", "kind": "command", "applicability": "required"},
    {"tc": "TC-FBP-009", "case_id": "attachment-guest-draft-scope", "requirement": "REQ-FBP-012", "scenarios": ["SC-FBP-012"], "cp": "CP-16", "kind": "command", "applicability": "required"}
  ]
}
```
