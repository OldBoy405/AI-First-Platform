# L3 模式锚定索引：2026-11-24-upstream-sync-92a4e450f

目录 ID 沿用旧目标；当前计划目标为 `b5e6204b00dd2a0896f73d1f458052910fc25c48`。须核对整体一致并重新确认 Gate；以下 SC→TC→CP 不冒充已批准或通过。

## 可复用变更模式

| 参考变更 | 可复用模式 | 本次落点 |
|---|---|---|
| `2026-10-20-upstream-sync-4efd5062c9` | 冻结 BASE/FORK/UPSTREAM；共同修改路径矩阵；按行为契约重接；迁移整体顺延；A/B 失败集对账 | `design.md` 决策 1–7；CP-1–15 |
| `2026-10-20-upstream-sync-4efd5062c9` | 生成物从真源重跑；不手改 generated；同一最终候选收集证据 | CP-2/13 |
| `CUSTOM.md` | 台账唯一事实源；功能重叠以上游实现为准；fork 独有行为按契约重接 | SC-USY-002；TC-USY-001 |
| `CUSTOM-LEDGER.md` | 二开 `#N`、迁移沿革、合并记录、已知失败基线逐项对账 | SC-USY-004；TC-USY-001 |
| fork `d0a841ad0ffc5eb1d301a422849306ee55b57e7d` | `packages/views/locales/ru/squads.json` 的 `toolbar: {}` 是 parity 空对象，不是已完成翻译 | 新候选 merge 前最小补全台账 #397；CP-1 核账 |
| fork #146 | terminal recovery 持久描述、回放前校验和测试归属与上游终态重试共存 | SC-FBP-005 → TC-FBP-003 → CP-9 |

## 关键顺序与状态模式

| 模式 | 参考实现/测试 | 必须保持的不变量 |
|---|---|---|
| 授权先于副作用 | `server/internal/daemon/execution_preflight_test.go`；fork `daemon.go` admission 链 | 缺收据、头不匹配、撤销、pipeline 不满足时零 wakeup/claim/agent 启动 |
| 清理按依赖顺序 | `server/internal/service/runtime_teardown.go` | chat draft restore → chat wakeup → builder draft → private session；保留 project_shared，失败立即停止并回滚事务 |
| 等待外部锁时释放稀缺容量 | `server/internal/daemon/shutdown_lock_wait_test.go`、`local_directory_test.go` | 目录锁等待可取消；slot lease 释放/重取；取消不留永久 token |
| retry 身份与 enqueue 串行化 | `server/internal/service/runtime_retry_binding_test.go`、`task.go` | retry 保持 child；同一 agent enqueue 不重复创建 task |
| Trae 受限重试 | 上游 `56aab1c8e`；`server/pkg/taskfailure/trae_stream_test.go`、`server/internal/service/retry_deferred_test.go` | 仅确认的流断开且已证明该 turn 无工具调用启动时允许重试；历史缺失或已启动工具调用不重试；批量恢复链可达输入尚待核实，适用时同样受限且不抑制其他合法重试 |
| Hermes steer | 上游 `40cbc0df8`；`server/pkg/agent/hermes_supplement_test.go` | issue/chat 已协商能力且主 turn 有实际活动后才 steer；确认才算投递，turn 已结束走既有排队回退，不覆盖主响应 |
| 终态围栏、recovery 与健康解耦 | `server/internal/daemon/execution_terminal_generation_test.go`、`terminal_report_queue_test.go`，台账 #146 | claim tuple/generation 不互相覆盖；health 失败不阻塞；`TestMRecovery003/004` 归属 #146，校验 recovery，拒绝时保留记录且不得直接执行磁盘描述 |
| 实时数据和 chat owner 隔离 | `server/cmd/server/chat_realtime_privacy_test.go`、`listeners_scope_test.go`；上游 `chat_task_access_test.go` | 私有 transcript/progress 不跨 session；owner 人类及 owner 发起的有效 task 保持访问，其他成员或无真人发起的 task 不得假冒 owner，task 自己的 `/api/chat/history` 保持可用 |
| 撤销清理集中于共享路径 | `server/internal/handler/agent_permission_test.go`、`workspace_revoke.go` | presenter/socket/guest demotion 均走共享 revoke；清理仅限目标 workspace |
| canonical request 幂等 | `server/internal/service/autopilot_quota_test.go`、`autopilot.go` | 同 request-key 只创建一次 chat/task，metering 只结算一次 |
| 讨论晋升授权与事务幂等 | `server/internal/service/promotion_test.go`；#79/#80；SC-FBP-011 → TC-FBP-008 → CP-15 | 私有项目无权与撤权后重放拒绝且零新增，授权后成功，同请求复用；失败/非法选择零残留，不复活上游移除的 Issue 数量限额 |
| 自然退出清理与输出预算分离 | `server/pkg/agent/pi_cleanup_unix_test.go`、`server/pkg/agent/pi_output_test.go` | Linux 实测活动工具回收、成功后台服务保留和 resume 拒绝；Windows 原生实测输出共享预算；须为同一候选 |
| 独立客户端质量门禁 | `apps/mobile/AGENTS.md`；mobile typecheck/lint/test | 上游窗口 85 文件，根前端排除 mobile，不能替代 mobile 独立门禁；native/device 未执行项明确记录 |

## 迁移模式

- **整体顺延**：fork `665–729` 作为连续 65 个迁移按 `+89` 映射到 `754–818`，保留上游 `665–753`（含新 `747–753`）；cleanup、hook 与 condition 键取双方并集。上游 `748` 是 app quota 迁移，不是旧候选顺延后的 origin `748`。
- **约束并集**：真源为 fork `666_issue_origin_project_discussion`、`672_issue_origin_type_restore`、`673_issue_origin_type_restore_validate` 和上游 `667_issue_origin_weixin_chat`、`668_issue_origin_weixin_chat_validate`；顺延后 `755/761` 的 `issue_origin_type_check` 必须显式包含包括 `project_chat`、`project_discussion`、`telegram_chat`、`weixin_chat` 的全部 11 值。
- **既有库修复**：真实 `BASE..FORK` 库不能只做全量 `+89` 改名；旧 `665–666`、`667–671`、`674–729` 按 +89，旧 `672/673` 加 `legacy_` 前缀并保留 `applied_at`，上游 `668` 以 applied 跳过并在修复说明标记 superseded，让 `761/762` 重放并验证并集。
- **回退数据保护**：整个请求范围内任一旧约束不允许现存 origin 时，首个 down SQL、hook、condition 或账本变更前拒绝，保留 issue、comment、project_chat_session 和完整账本及时间戳；避免顺延后的 fork `789` 先于 `755` 删除项目会话。兼容数据下 `762` down 恢复 11 值 NOT VALID、`761` down 恢复 11 值 validated、`755` down 恢复不含 project 值的 9 值 validated；superseded 上游 `668` 单独验证 9 值 NOT VALID 和不兼容拒绝，上游 `667` 恢复不含 weixin 的 8 值 validated 并拒绝含 weixin 数据。仅对此类拒绝保证零变更，不承诺其他错误全序列原子性。
- **三层验证**：目录/cleanup/hook registry 契约、空库限定 `818–754` up-down-up 并保留上游 `665–753`、不兼容数据拒绝回退、真实既有库最小修复升级分别证明，不能互相替代。`789` 会删除会话表，不宣称含业务数据的全范围回环无损。
- **运行边界**：迁移演练只使用隔离库；整个回退请求期间须确保无并发业务写入，因为迁移 advisory lock 不阻止业务写入；已部署库 `schema_migrations` 不在本变更写入范围。

## 锚定判定

Canonical Scenario 和投影 `proposal.md` 已出现新目标 244 路径与 `+89`，仍须完成产物一致性和 Gate 对齐。双父历史、11 个 origin、授权拒绝零副作用、清理顺序、slot 重取、claim tuple 数量、跨 session 事件为 0、autopilot 创建计数和 Pi cleanup 等原有严格可观测保证不退化。新候选须逐项核对 95 条新增窗口被改的旧交集与 `ru/squads.json`、`terminal_report_queue_test.go` 两条新交集。
