# 测试报告（BUILD）

Change: `2026-11-24-upstream-sync-92a4e450f`

## 候选与最终同次证据

- 最终候选提交：`1471da4f067312939bc1e18bab47ce518313b1bd`；第一父 `fa5b28c38000a089e575b13cf1be83c6eb76b562`（fork），第二父 `b5e6204b00dd2a0896f73d1f458052910fc25c48`（upstream）。双父合并树，工作树干净；CP-13 修复（台账 #409）已折进该合并树，非堆叠提交。
- 正式同次 run：`441d2c46-92fd-44d0-b1db-f017eacd50d8`，`stdd agent verify` 结果 **16 passed, 0 failed（exit 0）**。报告：`validation/runs/441d2c46-92fd-44d0-b1db-f017eacd50d8/agent-verification-report.md`；执行日志：`D:/full-run-441d2c46-92fd-44d0-b1db-f017eacd50d8.log`。
- 同 run `stdd ci check-failures`：**9 通过 / 0 警告 / 0 错误 / 0 跳过**；TC 当前执行覆盖 16/16（100%）；锚定 L3≥L3；7 个切片均有验证证据。
- 本报告所有 CP 结论均引用 run `441d2c46`。旧 run `daf394e3` 在证据计划增补输入后已过期；`04ca63f2`（误在主工作树执行，1/16）、`5b3a4545`（本地 runner 库名契约错误，14/16）与作废 run `9c296a74` 不作为通过证据。
- 覆盖率计划为 `not_applicable`：Go、TypeScript、Node 契约验证，不使用 pytest-cov；**不宣称覆盖率保证**。

## 每 CP 结果（run 441d2c46，全部 PASS）

| CP | 结果 | 关键观测（能区分对错的值） |
|---|---|---|
| CP-1 | 通过 | 双父 `fa5b28c3`/`b5e6204b0`；矩阵 244 行、`ledger_gaps=0`；`upstream_increment_commits=32 changed_files=561`；`upstream_intersection=244 mobile_files=85`；`NUL untracked=true`；`ru_squads_empty_parity_ledger=397`。 |
| CP-2 | 通过 | sqlc + 治理生成器重跑，`generated-drift=0`。 |
| CP-3 | 通过 | `fork_range=665-729 offset=89 merged_range=754-818 migration_count=65`；`old_fork_mapped_versions=748:755,754:761,755:762,782:789`；`direction_pairs=65 cleanup_registry=complete`；`hook_condition_registry=complete`。 |
| CP-4 | 通过 | origin/project-chat 回退预检；`origin_rollback_preflight_cases=14 rejected=7`。预检判定为 stub querier 单测（见已知缺口）。 |
| CP-5 | 通过 | 隔离空库 `head=818 roundtrip=up-down-up`；`down_range=818-754`；`upstream_versions_preserved=true`；`duplicate_versions=0`。 |
| CP-6 | 通过 | 真实 BASE..FORK 夹具 `fixture_isolation=true`；`naive_mapping_fails_at=668`；`renamed_rows=63 offset=89 legacy_prefixed_rows=2`；`legacy_applied_at_preserved=true`；`superseded_668_rollback_rejected=true`、`down_operations=0`、`data_and_ledger_unchanged=true`；`origin_values=11 origin_validated=true`；`head=818 second_up_noop=true`。 |
| CP-7 | 通过 | `wakeup_refused_before_side_effects=true`；`teardown_order=chat_draft_restore,chat_wakeup,builder_draft,private_session`；`teardown_stops_on_error=true`；`teardown_shared_session_preserved=true private_rows=0`。 |
| CP-8 | 通过 | 目录锁取消/slot 重取/retry/supplement 所选测试全过；`slot_reacquired=true`；`retry_task_delta=1`。 |
| CP-9 | 通过 | terminal report 围栏/health/#146 恢复；`recovery_replay: pending=1 delivered=0 sends=0 no_tool_calls_started=true`。 |
| CP-10 | 通过 | `cross_session_events=0`；`guest_demotion_targets_cleaned=true cannot_invoke=true`；`foreign_workspace_targets_preserved=true`。真实 WS 断连无断言（见缺口）。 |
| CP-11 | 通过 | `autopilot_run_reused=true metering_decisions=1`；`metering_settlements=1 replicas=2`；`autopilot_tasks_after_retry=1,1 runs=2`。chat 创建数未直接计数（见缺口）。 |
| CP-12 | 通过 | `platform_linux_cleanup_and_resume=passed`；`platform_windows_pi_output=passed`；`platform_commit_match=true`。 |
| CP-13 | 通过 | 对 `1471da4f` 的 Linux LF 容器门禁 `cp13_linux=passed`、`cp13_commit_match=true`；前端/脚本/UI/knip、Go build/vet/race、一次性 fixtures、regular/admin/agent 分相取证全过（含修复后的 `ci-evidence` 对账）。 |
| CP-14 | 通过 | mobile typecheck/lint/test；`Test Files`、`Tests` 断言匹配。 |
| CP-15 | 通过 | `private_promotion_nonmember=404 authorized=201 revoked_replay=404`；`private_promotion_issue_and_reservation_counts=0:0,1:1,1:1`；`promotion_replay_reused=true`；`failure_residue=0`。 |
| CP-16 | 通过 | `draft_scope: member_unbound_other=200 guest_unbound_other=404 guest_delete_other=404`；`removed_uploader_unbound_other=200`；`sweep_scope: member_retained=1 guest_swept=1 removed_retained=1`。 |

## C1 三路评审与处置

2026-11-26 已完成对同一候选 `1471da4f` 的三路增量复评，处置已入候选：脚本目录清理加符号链接/仓库包含防护；tar 改 bash stdin 抽取；CP-4 计数改 `len(cases)` 动态；CP-16 直接断言清理候选查询本身；gitguard 真实 rules 测试补齐 runtime-config 三条放行与 agent 拒绝形状；迁移映射硬编码期望断言；清理并发测试删除跨工作区总数断言、保留本夹具 deletedKeys/行计数（台账 #406）。本轮未改业务候选，仅修正本地取证 runner；run `441d2c46` 逐项复证 SC→TC→CP→实际结果。残余：`TestSweepChatDraftAttachmentsBindRaceDoesNotDeleteObject` 的全局计数依赖新鲜一次性库（run `441d2c46` 用一次性库）；Git 清理仅经只读 `git archive` 取证。

## C3 Diff 审查

逐文件复核 fork 调整，均在声明范围内、无调试残留/死代码：`gc_test.go`（仅 `settle=30s` 与三处等待放宽，200ms 序列化断言未变）、`migrations_lint_test.go`、`chat_draft_attachment_cleanup_test.go`（共享库按本夹具计数）、`packages/views/vitest.config.ts`（仅 `testTimeout:15_000`）、`test-ownership.json/.test.mjs`（仅登记 3 条 allowed-skips + tripwire）与 `CUSTOM-LEDGER.md`（#409）。未改上游产品代码。本地 runner 与派生门禁镜像不进入业务候选。

## C4 失败模式检查（同一 run 441d2c46）

CLI 确定性子集 9 项全过：(a) 文件存在、(d) TC-ID 唯一 16、(f) THEN 含 SHALL、(g) AND 数量、(j) 覆盖义务已声明 not_applicable、(k) 契约一致 3 capabilities、TC 执行覆盖 16/16、(l) 锚定 L3≥L3、7 切片证据。

人工项：
- (b) 范围蔓延：合并增量 + fork 调整均在受审范围，C3 逐文件核对，无蔓延。
- (c) 级联错误：run `5b3a4545` 的 CP-5/6 失败孤立于本地 runner 库名契约，未波及其它 CP（14/16 过）；修正局部化，run `441d2c46` 全过。
- (e) 工具误用：`04ca63f2` 误在主工作树执行、复用 run 目录被拒、库名截断/缺少 disposable 前缀均已定位；runner 现显式候选 cwd、打印 `verification_root`、每次全新 run ID、合规短库名；`--dry-run` 输入预检 9950 输入 0 需注意。
- (h) 内容质量：本报告、design-adjustments、tasks 已按 run `441d2c46` 修订。
- (i) 指令衰减：NUL 仍未跟踪；未 push/部署/重启/改已部署库账本；合入 main 与 push 已获授权但尚未执行；Gate 3 待用户确认，持久约束未稀释。
- (m) Agent CP 失败：各 CP 断言含具体观测值（非仅 PASS 标签）；CP-13 以 `cp13_linux=passed`+commit 匹配+对账绿证明门禁。
- (n) 跨系统不一致：run `441d2c46` 报告 16/16 = ci check 9/9 = 日志；候选 HEAD 与 `MULTICA_EXPECTED_COMMIT`、`cp13_commit_match` 一致。

## C5 经验

- `EXP-2026-0019`（contract_gap）：整包测试全绿不等于证据门禁绿；合法条件跳过须登记 `allowed-skips` 与有序 tripwire。
- 新增 `EXP-2026-0020`（tool_misuse）：正式取证 runner 必须满足候选 cwd、run 单次性、PostgreSQL 标识符长度与测试强制 disposable 前缀；环境契约错误不得误读为产品失败或续写旧 run。

## C6 设计调整

见 `design-adjustments.md`：AD-1 草稿范围收窄（用户批准）、AD-2 证据计划校正、AD-3 迁移回退预检扩展、AD-4 环境事实、AD-5 已知缺口、AD-6 allowed-skips 登记（#409）、AD-7 测试稳定性配置（#407/#408）、AD-8 已消除的旧阻塞、AD-9 交付绑定补证、AD-10 CP-13 离线门禁环境校正、AD-11 正式取证 runner 校正。

## 已知缺口与未完成项（逐项）

1. 角色变更边界：成员被降级为访客后，其降级前的无绑定上传按当前角色成为访客草稿并被私有化/TTL 清理；无 schema"上传时用途标记"无法从当前角色推断上传时用途。按用户"不加 schema"裁定记录为限制，未实现用途标记迁移。
2. CP-10：访客降级测试无真实 WebSocket 断连断言（走同一 revokeMember 路径）。影响：断连时序未端到端证明；补完需真实 WS 夹具。
3. CP-11：同一 canonical 请求的 chat 创建数未直接计数（run 复用、task=1、结算=1 已证）。影响：创建计数缺直接观测；补完需创建侧计数断言。
4. 796 重复 project-chat 回退：预检判定经 stub querier 单测；origin 类真实库"首个 down 前拒绝且数据/账本不变"已由 CP-6 覆盖，project-chat 重复持有者的真实库整请求拒绝未单独演练。补完需真实库重复持有者夹具。

## 限制与披露

- **STDD 版本差**：资源与已装技能为 3.0.8，项目 `config.d/project.yaml` 为 3.0.7；`stdd upgrade --check` 因外部模式需维护窗口而拒绝，本轮未升级/未重初始化。按 3.0.8 规则推进，版本差作为已知限制披露。
- **测试稳定性配置**：views testTimeout 5s→15s（#407）、gc_test 等待 5s→30s（#408），仅放宽等待上限、不改断言/产品行为；上游若显式设置以其为准。
- **CP-13 门禁环境**：Linux LF 容器为验收环境；Windows 检出的同链失败（CRLF/macOS 脚本断言、Unix 权限断言）与冻结基线同因，不作该门禁环境。本地派生镜像仅校正离线字体、Go test 超时与非阻塞 tee，不进入业务候选。
- **CP-5/CP-6 一次性库**：各自占用独立空库，一次 run 内不可重复执行；run `441d2c46` 前为空，run 后已精确清理。

## 持久约束

未 push、未部署、未重启服务、未合入 main、未修改已部署库 `schema_migrations`；仅使用本轮一次性隔离库。主工作树未跟踪 NUL 保持不动。合并到 main、push 已获用户授权但须在 Gate 3 与记录交付后执行；部署、生产迁移、重启服务仍各需单独授权；Gate 3 须用户明确确认。

## Gate 3 前置状态

C1–C7 已按 run `441d2c46` 完成；16/16 CP 通过、ci check 9/9。等待用户 Gate 3 确认（`stdd gate approve … --gate 3 --run 441d2c46-92fd-44d0-b1db-f017eacd50d8 --confirmed-by dialog --evidence "<用户确认原文>"`）。AI 不静默自跑 approve。
