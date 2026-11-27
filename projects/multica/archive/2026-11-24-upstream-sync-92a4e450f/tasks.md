# 上游同步 BUILD 任务清单

目标为 `b5e6204b00dd2a0896f73d1f458052910fc25c48`，change 目录 ID 不变。先完成文档一致性核对和 Gate 重审才能执行下列 BUILD，旧候选和旧批准不等于新候选授权。

## 1. 隔离候选与迁移目录（P0，TC-MIG-001）

- [x] 1.1 核对 BASE=`ff41e7a77010fcac63f9d1e7244161fe99b6b69e`、FORK=`fa5b28c38000a089e575b13cf1be83c6eb76b562`、UPSTREAM、审批、主工作树 NUL，以及 worktree、分支和离线执行前置条件。
- [x] 1.2 批准后从固定 FORK 另建 `../multica-sync-upstream-2026-11-24-b5e6204b0` 和 `sync/upstream-2026-11-24-b5e6204b0`；保留原 `92a4e450f` 工作树、分支及全部未提交工作。旧候选只作人工核对和有选择复用，不盲目套补丁。
- [x] 1.3 在新候选 Git merge 前未暂存地最小补全 `CUSTOM-LEDGER.md` #397（上游窗口未改此文件，保留固定 fork 为第一父提交）：`packages/views/locales/ru/squads.json` 的空 `toolbar` parity 对象源自 `d0a841ad0ffc5eb1d301a422849306ee55b57e7d`，属于翻译债而非已翻译；保留既有 #397 内容。再执行固定上游 `--no-ff --no-commit` merge，保留冲突现场，不创建提交。
- [x] 1.4 TC-MIG-001：先编写迁移目录、up/down 配对和 cleanup/hook/condition 注册回归，再将 fork 665–729 按 +89 顺延至 754–818，保留上游 665–753 并验证。

## 2. 迁移兼容（P0，TC-MIG-002/003/004）

- [x] 2.1 在可证明独立的隔离数据库中建立 11 值及非法值、两个 project origin、关联 comment、project_chat_session 与完整账本及 applied_at 回归。
- [x] 2.2 合并 origin 约束，实现在任何 down SQL、hook、condition 或账本操作前检查整个请求的兼容性；分别验证顺延后 762/761/755 与上游 668/667 的前驱约束及拒绝行为。
- [x] 2.3 仅在空隔离库执行 818–754 up/down/up，保留上游 665–753；分别以独立等价真实 BASE..FORK 夹具验证朴素 +89 映射在上游 668 失败、最小修复升级、完整数据/账本与时间戳、重复 up 无变化。最小修复为旧 665–666、667–671、674–729 +89，旧 672/673 加 legacy 前缀并保留 applied_at，上游 668 以 applied 跳过并注明 superseded，重放 761/762。

## 3. 二开行为链（P0）

- [x] 3.1 TC-FBP-001/002：先建立 teardown 事务顺序与 slot 重取回归，再合并 wakeup admission、teardown、slot 和 retry 锁；验证 Trae 确认流断开仅在已证明未启动工具调用时重试，历史缺失或已启动工具调用不得重试；追踪独立批量恢复链哪些 Trae 失败可达，若适用则验证相同限制且不抑制其他合法重试。
- [x] 3.2 TC-FBP-003/004：核对 terminal generation、非阻塞 health、重启重放的 `no_tool_calls_started` 和 #146 recovery 并存，保留并运行 `TestMRecovery003/004` 与上游重启重放测试；验证 chat owner 的 human/task-token 访问边界、私有实时事件、workspace 撤销与 guest demotion。
- [x] 3.3 TC-FBP-005/008：先建立 canonical request 重放回归，再核对 autopilot、metering、project-chat reuse 和权限；复用讨论晋升测试，验证私有项目首次无权、授权后成功、撤权后重放拒绝零新增、事务失败零残留及上游 Issue 数量限额不复活。
- [x] 3.4 TC-FBP-006：CP-12 在最终候选 `1471da4f` 上通过；Linux cleanup/resume、Windows 输出预算、技能身份与 `platform_commit_match=true` 均已实测。
- [x] 3.5 TC-FBP-002：核对上游 Hermes issue/chat steer 的能力协商、实际 turn 活动和 turn 结束回退，复用上游测试，不扩展无关功能。

## 4. 生成、核账及最终质量（P0）

- [x] 4.1 TC-USY-001/002：244 条交集中的代码/测试/台账项已复核；#397 已在台账；正式 run `441d2c46` 已用本地模块缓存重跑 sqlc 与治理生成器，`generated-drift=0`。
- [x] 4.2 TC-USY-003/TC-FBP-007：正式 run `441d2c46` 的 CP-13 Linux LF 全量门禁与 CP-14 mobile typecheck/lint/test 均通过；Windows 检出同链失败按冻结基线归因，不作为该门禁环境。
- [x] 4.3 TC-USY-001：新增双父/矩阵/NUL/台账契约测试并做提交前可行预检；只在用户单独授权后创建双父 merge commit。
- [x] 4.4 对同一最终 merge commit `1471da4f` 在 run `441d2c46-92fd-44d0-b1db-f017eacd50d8` 完整重跑 CP-1–CP-16：16/16 通过、同 run ci check 9/9；三路评审沿用同一候选增量复评，全量质量、diff、失败模式检查与测试报告已更新。
- [ ] 4.5 展示真实结果并等待 Gate 3 明确确认；提交、合入 main、push、部署和生产迁移各自保持独立授权边界。

每个实现切片先 RED 后 GREEN，再执行切片覆盖、产物和真实测试检查；通过后才登记状态。禁止 push、部署、重启运行中服务、修改已部署库 `schema_migrations` 或触碰主工作树未跟踪 NUL。所有数据库验证限本轮隔离环境；整个回退请求期间不允许业务并发写入。
