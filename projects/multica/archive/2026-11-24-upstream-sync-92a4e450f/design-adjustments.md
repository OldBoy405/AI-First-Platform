# 设计调整汇总（BUILD）

Change: 2026-11-24-upstream-sync-92a4e450f

## AD-1 附件草稿范围收窄（用户批准）

- 原契约：CR-2026-056 §4.9/§4.10 将全部“未绑定”附件视为上传者私有草稿并 168h 清理。
- 调整：仅访客未绑定上传保留私有与 TTL；成员未绑定上传（Docs/头像/发送前聊天附件）回到上游工作区可见且不清理；头像发布拒绝访客草稿。草稿判定补齐 `source_context_id`，与清理谓词一致（来源快照行不是草稿、永不清理）。
- 追溯：用户 2026-11-25 “采纳建议（推荐）”；SC-FBP-012、TC-FBP-009、CP-16、CUSTOM-LEDGER #401。

## AD-2 证据计划校正（不改变产品行为）

- 6 个 CP 引用了未创建的测试名与手写观测串；已重绑真实测试，并以 t.Log 从被测值派生观测行；共享库测试删除全局计数断言。
- 追溯：pending-adjustments 第四/五轮；Gate 2 重签。

## AD-3 迁移回退预检扩展

- 796 down 重建 `issue(project_id)` 唯一索引，多 project_chat 包含会中途失败；新增 `checkProjectChatRollback` 在首个 down SQL/hook/condition/账本变更前拒绝，并绑定 CP-4。
- 追溯：SC-MIG-002 新 bullet；CUSTOM-LEDGER #402。

## AD-4 环境与运维事实

- `cmd/migrate` CLI 必须显式 `cd` 目标工作树运行；混用编号的临时库直接重建。
- `cmd/server` 集成套件需 AIFI45 标记库/角色与迁移；已在隔离容器按契约 provisioning 并验证。
- 共享夹具库全量前清理超时运行留下的 `sharelink-test-*` 用户。

## AD-5 已知缺口（未实现或未验证）

- CP-11：chat 创建数未直接计数（run 复用、task=1、结算=1 已证）。
- CP-10：socket 断连无真实 WS 断言（同一 revokeMember 路径）。
- 796 重复 project-chat 回退：预检判定逻辑经 stub querier 单测（`TestProjectChatRollbackPreflight`）；origin 类的真实库”首个 down 前拒绝且数据/账本不变”已由 CP-6 覆盖，但 project-chat 重复持有者的真实库整请求拒绝未单独演练。
- 角色变更边界：降级成员的降级前无绑定上传会按当前角色成为访客草稿并被私有化/清理；成员行缺失的上传者行会被保留，不会作为访客草稿清理。冻结需”上传时用途标记”迁移，本轮按”不加 schema”方向记录为限制。

## AD-6 CP-13 证据对账登记（不改产品行为）

- 现象：run5 常规 Go race 全通过（0 fail），但 `ci-evidence.mjs` 对账报 3 problem——三个合法条件跳过未登记 `allowed-skips`。
- 调整：在 fork 自有 `scripts/aifi45-disposable/test-ownership.json` 登记 `TestUpstreamSyncMigrationRoundTrip`（CP-5）、`TestUpstreamSyncInstalledVersionMapping`（CP-6）无一次性库 env 时跳过、`TestRewriteAttachmentLinksCaseInsensitiveOnWindows` 按 `runtime.GOOS` 在 Linux 跳过，并同步 `test-ownership.test.mjs` 的 TC-TOR-001 有序 tripwire。三者各有独立覆盖（CP-5/CP-6/Windows）。
- 验证：以 diag3 真实失败流重放 `ci-evidence.mjs --stream` 得 `ci evidence OK`；run6（`daf394e3`）CP-13 及 16/16 全过；增补冻结输入后 run `441d2c46` 复证 16/16 与 ci check 9/9。
- 追溯：CUSTOM-LEDGER #409；EXP-2026-0019。

## AD-7 测试稳定性配置（不改断言或产品行为）

- `packages/views/vitest.config.ts` 默认用例超时 5s→15s（CP-13 容器门禁下 4 个 UI 用例抖动超时；本机同提交 184/184）。CUSTOM-LEDGER #407。
- `server/internal/daemon/gc_test.go` 三处内部等待 5s→30s（`-race` 并行负载下 CreateWorktree 超 5s；200ms 序列化断言未变）。CUSTOM-LEDGER #408。
- 上游若显式设置相应超时/契约，以其为准。

## AD-8 已消除的旧阻塞（run6 证实，run 441d2c46 复证）

- CP-12 双平台：最终合并提交 `1471da4f` 上 Linux 清理/resume 与 Windows Pi 输出均通过（`platform_commit_match=true`）。原”提交前不可能通过”已失效。
- 前端/mobile 门禁：`deps=allow` 授权后，CP-13 容器前端全量与 CP-14 mobile typecheck/lint/test 均通过。原”deps=ask 阻塞”已失效。

## AD-9 交付绑定补证（不改产品行为）

- `bind-commit` 拒绝候选 `1471da4f`：冻结输入漏掉已提交的 `.gitattributes` 与 `packages/views/vitest.config.ts`。前者固定 Pi stub 的 LF 检出，后者将 views 测试超时设为 15s；两项均已被原验收实际消费。
- 按用户 2026-11-27「补证」授权恢复归档，仅向证据计划增补上述两个路径，保留旧 run 与业务提交不变；Gate 2 保持有效，Gate 3 按规则失效并重新取证。
- 复用 EXP-2026-0012：证据输入必须覆盖命令实际消费的选择、配置和本轮变更入口，不能只冻结测试代码。
- 2026-11-27 增补后 dry-run：`project 输入 9950 个，需注意 0 个`。旧 run `04ca63f2` 因误在主工作树执行作废；`5b3a4545` 因本地 runner 库名契约错误取得 14/16；最终 run `441d2c46-92fd-44d0-b1db-f017eacd50d8` 在候选 worktree 执行 16/16 与 ci check 9/9，作为当前签收证据。

## AD-10 CP-13 离线门禁环境校正（不改产品行为）

- 离线 Next.js 字体：mock 样式表仍会触发字体文件下载；私有 HTTPS fixture 被 Turbopack 拒绝，本地绝对 URL 触发 `request should be cloneable`。最终使用完整 `http://fonts.gstatic.com/...` mock URL、容器 `/etc/hosts` 与本地 HTTP fixture；聚焦 Web 构建 3/3 通过。
- Turbo strict env 会过滤未声明的字体 mock 与 Go 缓存变量：字体 mock 经 `NODE_OPTIONS` preload 注入，Go env 在 derived image 中固定；`GOMAXPROCS=2` 模拟 CI 两核。前端完整门禁 21/21 与后续 Turbo 9/9 已通过。
- 两核完整运行均在 `server/internal/daemon` 包达到 Go 默认 `10m0s` 包超时，失败输出为 `panic: test timed out after 10m0s`，不是业务断言失败。本地门禁镜像仅在 `go test` 入口注入 `-timeout=20m`，`go build`/`go vet`/`go list` 原样透传，不删测试、不跳测试、不改断言；wrapper 已在 Node 只读挂载形状下验证，真实 Go 为 `go1.27.4 linux/amd64`。
- 20m wrapper 生效后的完整运行无 Go fail 事件，但在常规 Go 流式输出末尾因 Podman 非阻塞 stdout 触发 `tee: 'standard output': Resource temporarily unavailable`，门禁以 1 退出。本地派生镜像仅替换 `tee`，对 EAGAIN/EWOULDBLOCK 重试并保留原文件追加语义；3 MiB 非阻塞管道自检中系统 `tee` 退出 1，包装器退出 0 且 stdout/文件字节一致。
- 环境镜像：`localhost/multica-dqb-go-git240:1.27.4-cp13-offline-fonts-https-go20m-blocking-tee`，image ID `7201106027c8f472e837e1a90d683c87ee6bc780393f408849544bc415f52d6c`。业务候选仍为 `1471da4f067312939bc1e18bab47ce518313b1bd`，未混入环境修复。
- 验证状态：独立 CP-13 已通过（`D:/cp13-https2.status=0`；日志含 `cp13_linux=passed`、`cp13_commit_match=true`，无 EAGAIN）；正式 run `441d2c46-92fd-44d0-b1db-f017eacd50d8` 内 CP-13 与全部 16 个 CP 已通过。

## AD-11 正式取证 runner 校正（不改产品行为）

- `stdd agent verify` 必须在候选 worktree 执行；runner 显式 `cd "$repo"` 并打印 `verification_root`。误在主工作树执行会触发 `no tests to run`、生成物漂移与冻结输入变化。
- STDD run 目录单次使用；失败 run 保留，不复用或续写。每次正式取证生成全新 run ID，并先 `--dry-run` 核对输入预览。
- CP-5/CP-6 一次性库名必须满足测试入口契约：以 `multica_upstream_sync_disposable_` 开头、总长不超过 PostgreSQL 63 字节、三个库名截断后仍唯一。本地 runner 使用 `multica_upstream_sync_disposable_<run前8位>_{roundtrip,upgrade_1,upgrade_2}`。
- 失败后只清理经确认属于本次 run 的数据库/角色；保留其它 `aifi45_tmp_*`/`aifi45_role_*` 对。业务候选 `1471da4f` 未因环境校正改变。
- 追溯：EXP-2026-0020；run `04ca63f2`（cwd 错误）、`5b3a4545`（库名截断/前缀错误，14/16）、`441d2c46`（16/16）。
