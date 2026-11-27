# 待处理设计调整

## 迁移回退与数据保留契约

状态：用户选择不兼容数据时拒绝回退；相关 proposal、design、spec 和 test-plan 已同步，Gate 1/2 已于 2026-11-24 重签，随后进入 BUILD。以下保留当时发现和裁定的上下文。

- `SC-MIG-002` 要求插入 11 种合法 origin 后，down 链恢复迁移前约束形态且重新 up 不丢数据。
- fork `server/migrations/666_issue_origin_project_discussion.down.sql` 会删除 `project_discussion` issue；初始 schema 将相关 comment 的 `issue_id` 定义为 `ON DELETE CASCADE`。
- fork `server/migrations/672_issue_origin_type_restore.down.sql` 会恢复并验证不含 project、telegram、weixin origin 的七值约束。上游 `667/668` 的先前约束同样不包含两个 project origin。若仍在 issue 表中保留这些值，不能同时完成相应的已验证窄约束。
- 用户选择：存在不兼容记录时拒绝回退，不自动删除业务数据；空库执行限定范围的 down/up，另用含真实 origin 数据的隔离夹具验证拒绝与数据保留。该选择改变了原回退验收边界，须按 revision-rules 重审相关 Gate，选择本身不等于 Gate 重签。
- fork `700_project_chat_session.down.sql` 将删除 `project_chat_session`；顺延为 `782` 后，它在 `811–747` 回退中早于 origin 约束回退 `748`。因此整个请求应在任何 down SQL、hook、condition 和账本变更前预检所有目标约束；若任何现存 origin 不兼容则整个请求拒绝，并验证 issue、comment、project_chat_session 与完整账本（含 applied_at）不变。此保证不扩展为其他错误的全序列原子性；即使 origin 兼容，`782` 仍会删表，不能声称有业务数据的库执行整个 `811–747` 回环无损。
- 完整 `migrate down` 会遇到既有 forward-only `494`。回环测试还需明确只回退 `811–747`，并核对上游版本保持已应用；既有库负对照与修复路径应从独立的等价隔离夹具启动。
- 上游 `668` 标记为 applied/superseded 后跨该版本的 down 行为尚需单独验证；不得假设账本有独立 superseded 状态。advisory lock 不阻止业务写入，隔离测试及未来执行须保证回退期间无并发业务写入；本轮不操作运行中服务。
- 原验证计划将依赖双父 merge commit 的 CP-1 排在提交前，且 CP-12 的正则未选中所要求的 resume 测试；需区分提交前预检与提交后最终证据，并修正测试选择及平台条件。Pi cleanup 和 resume 测试为 Unix 专属，Windows 专用管道仍需原生 Windows 检查；CP-12 改为同一最终候选上的 Linux/Windows 联合检查，平台不可用即阻塞，不能单平台伪称全覆盖。
- teardown 的旧 CP 顺序先删 private session 再查 builder draft，但 draft 删除 SQL 依赖 session 查找；旧规格还要求失败时继续清理，与现有 fail-fast 事务语义冲突。修订为 draft restore → wakeup → builder draft → private session；失败立即停止并回滚，project_shared 保留。

上述裁定当时仅基于源码与规格检查，没有执行数据库操作或回退测试。此前 UNDERSTAND 游标导致长程登记被拒；重签后已通过受支持的 phase advance 进入 SPEC，登记长程并进入 BUILD。

## BUILD 安全与验证阻塞（2026-11-24）

- 已批准的不兼容来源全请求预检安全契约未变。此前 `server/cmd/migrate/origin_rollback.go` 遗漏更早的已应用来源约束回退；现已核对实际 down SQL 并补充 060–435 的相关约束映射，包括 435 不允许 telegram。11 组历史约束离线回归先失败后通过，原有预检模拟测试也通过；这些模拟不证明真实 runner 执行顺序和数据保留。
- `server/internal/migrations/weixin_origin_migration_test.go` 等迁移测试使用固定 schema 并在创建前执行 `DROP SCHEMA ... CASCADE`；此测试还先注册连接池关闭的 defer、再注册依赖该池的清理，清理时池可能已关闭。尚未逐项核实所有类似测试。禁止对已部署或共享数据库运行这些测试；只有确认数据库完全独立且可销毁后才能考虑运行，并需处理并发冲突和清理问题。
- `server/internal/handler/promotion.go` 在进入共享讨论会话前验证工作区成员，但未见项目可见性检查；上游普通 Issue 创建使用项目访问规则。已核对路由：guest 的晋升 POST 被中间件拒绝，但私有项目的非成员未见等效保护。已补充拒绝、授权和撤权重放及 issue/幂等记录数量的回归测试；离线编译因缺少 Go 依赖在 setup 阶段失败，测试尚未执行，入口行为尚未修改。
- 上游提交 `1ed474c97` 全局移除 Issue 数量配额及 `CheckIssueCreateCapacity`，普通创建和事务内限额均不再存在；原 CR-2026-061 晋升入口复用该检查，旧候选已删除其调用。拟按上游一致移除晋升专属的同一限额，而不复活整套配额；晋升的鉴权、幂等、事务和零残留仍须保留并验证。此为用户可见行为变化，须同步受审文档并重审 Gate 1/2，不能当作已单独批准。
- 修订 Gate 2 已预见 fork 旧库直接应用上游 668 的失败，不是新发现的审批矛盾；仍须用彼此独立的隔离夹具验证负对照与修复路径，并核查 667 已记账但 668 未记账的部分失败恢复。
- 触发安全降级后，曾登记普通模式；用户明确要求长程模式后，已通过 CLI 以用户原话重新登记 `full_auto`。晋升测试仍无法离线编译，不下载依赖、不运行数据库测试、不将任何切片标记为完成。

## 最新上游目标（2026-11-24）

- 用户要求拉取并合并最新上游；已执行 `git fetch --no-tags upstream main`，取得 `b5e6204b00dd2a0896f73d1f458052910fc25c48`，它包含已批准的 `92a4e450fb5c7d1de40cd5656772f47a22c62096` 且新增 32 个提交。
- 新增上游迁移 747–753，与旧候选中已顺延的 fork 747–753 冲突。旧候选和已完成的修改必须保留；更新 proposal、design、spec、test-plan 和矩阵并重审 Gate 1/2 前，不改目标候选的业务代码，不将旧候选当作最新上游的合并结果。
- 已核对原 Gate 2 证据输入：新增窗口 561 个路径中有 217 个不在清单，且都未在 fork 侧变更；补充后完整 BASE..新上游的 3,087 个新增/修改路径均被起始输入覆盖。主工作树 dry-run 提示的 334 个未列入文件均为 NUL 和单独的 stop-that-shit 工具包，均不得因该提示自动纳入提交。最终合并提交以第一父为基准，仍须在最终候选 dry-run 和 bind-commit 核对实际差异；不可把整个仓库或含 `node_modules` 的目录纳入递归输入。

## 候选树附件生命周期阻塞（2026-11-25）

- 上游独立 Docs 的 solo/live 编辑器均使用未携带 Doc 归属的上传；正文、历史版本和协作状态保存均不绑定 attachment。fork 将同样的无绑定行视为私有草稿，并在严格超过 168 小时后清理对象和记录。故已保存的文档附件在私有存储下可能对其他成员返回 404，之后可能被删除。工作区上下文的头像和 logo 保存原始 URL，也可能匹配清理条件。此结论来自候选代码链路和两侧基线对照，尚未执行端到端复现。
- 现有 attachment 没有 Doc 归属或用途字段，旧数据仅凭空绑定字段无法可靠区分草稿、文档附件和头像。只检查当前 Doc 正文不足以覆盖历史版本和二进制协作状态；单纯停用清理又会违反既有草稿 TTL 契约。不得在未确定兼顾旧数据、旧客户端、solo/live、读取权限和清理语义的方案前宣称该切片完成或交付候选。
- 隔离库 `multica_upstream_sync_disposable_roundtrip` 的可回滚事务构造了正文指向附件下载地址的 Doc 记录和 169 小时前的无绑定附件行；按候选 SQL 条件检查得到 `doc_saved=true, sweep_candidate=true`，随后事务已回滚。这验证了数据库分类冲突，不等于已运行上传、保存或实际清理服务。
- 若解决方案改变受审的 TTL、接口或兼容行为，按 revision-rules 更新相关受审文档并重审对应 Gate；目前没有修改此生命周期、暂停清理或对既有数据回填。继续其他互不依赖的合并工作。
- 对照 CR-2026-056 SDD §4.9–4.10，原契约将五类绑定全空定义为上传者私有草稿，并对符合条件的记录按严格超过 168 小时清理；目前未发现不调整该判定范围而同时兼顾上游持久附件的方案。建议重审草稿判定与 TTL 适用范围：真实聊天草稿仍私有并按原边界清理，无法可靠分类的旧行优先保留且不扩大读取权限；明确识别 Docs 和头像用途时还须覆盖旧客户端、历史版本、协作状态及与 sweeper 的行锁协调。该方向尚未批准，也未实现或验证。
- 新候选中的讨论晋升已移除失效的数量配额调用，在入口和事务内接入现有项目可见性规则，并补充私有项目无权、授权及撤权后重放的回归；所需的两个 Go 依赖已下载，但处理器测试在服务层编译失败，尚未执行，不能记为通过。失败包括 issue 创建残留已删除的限额参数、错误的返回类型，以及聊天任务同一字段被赋值两次；相关合并文件仍在未合并索引中，须在确认并行工作结束后修复并重新运行。Gate 1/2 对不恢复 Issue 限额的裁决已于 2026-11-25 重签。

## 头像发布与私有附件授权风险（2026-11-25）

- 静态检查发现：`server/internal/handler/avatar.go` 的头像写入校验允许发布未绑定的工作区图片，不核对上传者；私有存储中的头像读取则使用无需登录的签名 URL。`server/internal/handler/file.go` 同时将未绑定附件按上传者私有草稿处理。因此，已知他人草稿原始对象 URL 的认证用户可能将其设置为头像并获得可公开读取的签名 URL。对象 URL 已知是前提，不能据此声称 UUID 可被猜到，也未执行漏洞复现或发现已部署泄露。
- 头像发布的 `attachmentIsBound` 未检查 `source_context_id`；来源快照图片具有此绑定，但可能被头像校验视为未绑定。附件读取的草稿判定也未检查该字段，实际可达性与应有访问边界仍须结合来源快照权限验证，不能直接将其改为工作区公开。候选 `avatar.go` 与已冻结 fork 及本次上游版本相同，尚不能将问题归因于本次合并引入。
- 必须兼顾合法头像上传与已有头像复用，同时保护聊天草稿和来源快照；不得仅凭当前静态检查更改授权行为。该安全发现触发长程降级，已通过主工作树绑定的 STDD CLI 登记 `normal`。相关运行验证、方案及受审契约影响仍待处理；不因该登记视为批准修复或完成 Gate 3。

## 隔离运行验证与编译修复（2026-11-25 第二轮）

- 候选源码编译阻塞已修复：`server/internal/service/issue.go` 移除上游已删除的 `issueCountPolicy` 参数与调用参数，并修正 blocker 失败的返回类型；`server/internal/service/task.go` 由内层遮蔽改为单一 `chatContext`，先写入上游 `chat_input_actor_type` 再用现有 `mergeChatConfigContext` 合并 fork Private Ask 的 `chat_config`，删除重复 `Context` 字段；`server/internal/handler/issue.go` 删除两处已删除的 `writeIssueLimitReached` 调用，保留 `writeIssueBlockerError`；`server/internal/handler/daemon_test.go` 两处心跳测试改用 `protocol.DaemonHeartbeatRequestPayload{}`。这些是合并缺陷修复，不改变受审行为。
- 修复后 `go build`、`go vet` 对 `./internal/service ./internal/handler`（含测试文件）通过；真实候选源码（无产品源码覆盖）在隔离库 `multica_upstream_sync_disposable_attachment_diag` 上通过 7 项处理器测试（上传草稿、草稿上传者门、下载门、头像独立上传、私有代理读取、Doc 快照、私有项目晋升拒绝）与 11 项服务测试（晋升 8 项、草稿清理 3 项，含边界、存储失败重试与绑定竞态）。
- 101 个未合并索引路径经扫描均无冲突标记，已暂存为已解决；`git diff --diff-filter=U` 现为 0。仍未创建合并提交，未 push、未部署、未改已部署库账本。
- 头像是授权链已用真实处理器复现：另一成员直接读取他人未绑定草稿为 404；已知该对象的原始 URL 后，另一成员经 `PATCH /api/me` 将其设为头像返回 200 和签名路径；随后无需登录请求该签名路径返回 200 与原始对象字节。私有 mock 存储、proxy 模式、两个成员均为真实处理器。前提仍是已知原始对象 URL，不代表 UUID 可猜测或已部署泄露。
- 文档附件生命周期已用真实链路复现：无绑定上传返回 200；以响应 `markdown_url` 保存 Doc 返回 201；仅将本夹具回拨至 169 小时并确认无其他可清理行后运行真实清理服务，附件记录与存储对象均被删除，已保存 Doc 仍保留该附件链接。隔离库由 roundtrip 库克隆，夹具在清理前后均按 ID 断言。
- 上述两项运行证据注入的仅是临时测试文件，产品源码全部为候选现状；`multica_upstream_sync_disposable_attachment_diag` 及其他隔离库均非部署库。此前基于产品源码临时覆盖的结论已被本轮真实候选结果取代。
- 生命周期与授权修复方向仍未获批。候选契约（CR-2026-056 §4.9–4.10 将五类绑定全空视为上传者私有草稿并清理）与上游 Docs/头像上传没有归属信息直接冲突；任何修复都会改变受审的判定范围、可见性或客户端上传契约，须先同步受审文档并重审 Gate 1/2，本轮未修改该行为。

## 草稿范围收窄实现（2026-11-25）

- 用户确认“优先采用上游、最小上游入侵”并采纳建议：草稿私有与 168h 清理仅作用于访客未绑定上传；成员未绑定上传保持上游工作区可见且不清理；头像发布拒绝访客未绑定草稿。受审文档已同步：Canonical 新增 REQ-FBP-012/SC-FBP-012，agent spec 新增 CP-16，test-plan 新增 TC-FBP-009 与证据计划检查项，Human View 由工具渲染器重建。Gate 1 输入（proposal）未变化保持有效；Gate 2 已于 2026-11-25T14:42:13 以用户原话“采纳建议（推荐）”重签。
- 实现：`server/internal/handler/file.go` 新增 `unboundGuestDraft`（成员角色经 `getWorkspaceMember` 查询，未知上传者按草稿失败关闭）并替换读取、预览、删除、下载四处判定；`server/internal/handler/avatar.go` 的 `avatarKeyIsPublishable` 拒绝访客未绑定行；`server/pkg/db/queries/attachment.sql` 两个清理查询以 `member.role='guest'` 连接过滤并保留严格 168h、SKIP LOCKED 与行锁绑定语义；sqlc 已重生成。未改上游 Docs 代码、客户端与任何 schema。
- CP-16 在隔离库全部通过：`TestDraftAttachmentGuestScope`（日志 `draft_scope: member_unbound_other=200 guest_unbound_other=404 guest_delete_other=404`）、`TestDraftAttachmentDownloadGuestScope`、`TestAcceptAvatarURL_RejectsGuestDraft`、`TestSweepChatDraftAttachmentsAgeBoundary`、`TestSweepChatDraftAttachmentsGuestScope`（日志 `sweep_scope: member_retained=1 guest_swept=1 bound_untouched=true`）、`TestSweepChatDraftAttachmentsBindRaceDoesNotDeleteObject`。隔离端到端诊断（仅注入测试文件、产品源码为候选现状）：`avatar_scope: member_read=200 guest_read=404 member_avatar=200 guest_avatar=403`；`doc_lifecycle: aged_member_attachment_candidate=0 row_retained=1 object_retained=1 other_member_read=200`。
- 服务包全量通过；处理器包首次全量仅 `TestConnectedApps_TeamConnectRequestRecipients` 因隔离克隆库残留上一轮测试用户（`sharelink-test-152`）重复邮箱失败，清理该残留后单测通过，随后后台全量复验结果待记录。普通聊天两处二开断言已按上游 `chat_input_actor_type` 标记更新（`TestOrdinaryChatSendUnchanged`、`TestProjectClearRacingSendClearFirst` 均通过）。
- 仍待完成：处理器全量复验、生成物一致性（CP-2）、其余切片与 Gate 3 同次证据；不因本切片通过而视为整体完成。合并提交、push、部署、生产迁移与已部署账本仍分别授权。
- 迁移测试对账：`go test ./cmd/migrate ./internal/migrations` 中 `internal/migrations` 通过；`cmd/migrate` 的 `TestAgentTaskHistoryIndexMigrationAndPagePlans`、`TestTaskProcessCleanupIndexMigrationAndPlans` 为 Windows checkout 既有失败——两测试按 LF `\n` 截取查询标记，而本机 `core.autocrlf=true` 与无相关 `.gitattributes` 使工作树为 CRLF；已在 fork 侧基线 `fa5b28c38` 用同命令复现完全相同的失败，blob 本身为 LF。`TestTypingCleanupRepairsInterruptedIndexes` 在整包并行运行中因共享隔离库锁等待超时，单独复跑 13.5s 通过，属环境竞争而非回归。未为这些测试引入 CRLF 兼容改动。
- 范围收窄的语义对齐：草稿判定已补 `source_context_id`，与清理谓词一致——带来源快照上下文的附件（任何上传者）都不是草稿：按既有上下文可见性规则读取，永不进入 168h 清理，也不会因“访客草稿”被头像发布门拒绝。成员未绑定（无来源上下文）行对工作区成员可见且不清理。该字段的来源快照权限边界仍未经单独验证。
- 处理器包多次全量运行的唯一失败均为 `TestConnectedApps_*` 系列创建 `sharelink-test-<seq>` 用户时与隔离克隆库遗留邮箱冲突。根因是共享夹具库上的测试卫生：`sharelink-test-*` 用户依赖 `t.Cleanup` 回收，而 10 分钟包级超时终止进程会跳过清理，遗留行使下一次运行的序列号复用冲突；CI 每次使用全新库，不复现。第三次全量在默认 10 分钟超时被终止（当时正执行 `TestSeatCapacityWorkspaceLockWaitersDoNotPinPoolConnections`，与附件无关）；第四次以 `-timeout 25m` 在 286s 完成，唯一失败即该遗留冲突；清理遗留后的最终全量 **通过：`ok ./internal/handler 287.997s`，0 项失败**。`./internal/service` 全量此前 125s 通过。生成物：本地 `sqlc generate --no-remote` 已重跑并将 `server/pkg/db/generated`、`server/ee/projectfolder/folderdb` 与治理生成物按真源重新暂存；CP-2 原文的 `go run …sqlc@v1.31.1` 在 `GOPROXY=off` 下无法解析模块（网络受限），未宣称 CP-2 通过。`go build ./...` 全仓通过。
- 产品文档检索：`apps/docs/content/docs` 没有描述上传者私有草稿或 168h 清理的页面，本次行为调整无须同步产品文档；`chat.mdx` 的 “private drafts” 指聊天用途，不是附件判定。

## 长程模式剩余检查点（2026-11-25 第三轮）

- 用户指令 `$stop-that-shit change -- 授权，长程模式。避免重复校验和无意义兜底。`：已通过 CLI 重新登记 `full_auto`；Gate 1 输入未变保持有效，Gate 2 因证据计划校正重签（2026-11-25T15:49:58）。不重复已通过的 handler/service 全量。
- 证据计划对账：原 CP-7/8/9/10/11/12 引用了未创建的测试名和观测串（`TestRuntimeTeardownUpstreamSyncOrder`、`TestUpstreamSyncTaskSlotWaitReacquiresCapacity`、`TestUpstreamSyncTerminalRecoveryAndNoToolCallsStarted`、`TestUpstreamSyncAutopilotReplayIsIdempotent`、`TestPiSkillDeliveryIdentitySurvivesPreparation`、`claim_tuples=2`、`chat_count=1` 等）。已改为真实测试并在测试中补充可区分的观测行；test-plan 对应行同步更新。
- CP-7 通过：三组 admission 拒绝测试 + `TestRuntimeTeardownMergeCleanupOrder`/`RollbackAndSharedSession`；`wakeup_refused_before_side_effects=true`、`teardown_order=chat_draft_restore,chat_wakeup,builder_draft,private_session`、`teardown_stops_on_error=true failed_step=`、`teardown_shared_session_preserved=true private_rows=0`、`teardown_rollback_rows_kept=true shared_session_still_bound=true`。
- CP-8 通过：10 个测试（目录锁取消、slot 重取/取消容量、retry child、Trae、supplement）与 `slot_reacquired=true`、`retry_task_delta=1`。编译修复：daemon 测试的 `handleTask` slot 参数由旧 `0` 改为 `nil`。
- CP-9 通过：7 个测试；`TestUpstreamSyncRecoveryProofAndGeneration` 首次运行即暴露 `reflect.DeepEqual` 对持久化往返的 nil/空差异误判，改为 JSON 等价比较后通过；`recovery_replay: pending=1 delivered=0 sends=0 no_tool_calls_started=true`。
- CP-10 通过：`cmd/server` 实时隐私测试与 handler 撤销/降级测试；新增 `TestUpstreamSyncGuestDemotionCleansPresenterAndSocket`（降级经 revokeMember 清理 invocation target 并失去调用权）；`cross_session_events=0`、`guest_demotion_targets_cleaned=true cannot_invoke=true`、`foreign_workspace_targets_preserved=true`。socket 断连由同一 revokeMember 路径执行，本测试未建立真实 WS 连接单独断言。
- 集成环境：`cmd/server` 的 AIFI45 门要求 `aifi45_tmp_<nonce>` 库、`aifi45_role_<nonce>` 非特权角色与 `AIFI45_DISPOSABLE:<nonce>` 注释。已在隔离容器按契约创建，预建 pgcrypto/pg_trgm/vector 后以显式目录运行迁移至 `818_cr_execution_truncate_guard`（846 条账本记录），授权后测试通过。注意：`go -C server run ./cmd/migrate up` 会解析到主工作树的迁移目录（757 文件，止于 729），混入错误版本导致重复对象；该污染库已删除重建，迁移必须显式 `cd server` 后运行。
- CP-11 通过：`autopilot_run_reused=true metering_decisions=1`、`metering_settlements=1 replicas=2`，私有项目与 project_chat ensure 用例通过。已知缺口：canonical 要求的 chat/task 单次创建未直接计数，由 run 复用与 ensure 语义间接覆盖。
- CP-12：新增 `scripts/test-upstream-sync-pi-platform.mjs`（Windows 原生段、Linux 容器段、提交一致性），Windows 子集已实测（`TestPiOutputDrainBoundsContinuouslyWritingDescendant`、`TestPiMergeDrainPreservesRefusalWithInheritedStderrWindows` PASS，`TestPiMergeDrainHelper` SKIP）。Linux 段需 `MULTICA_PI_LINUX_IMAGE`，且 `platform_commit_match=true` 只能在合并提交存在后成立；因此 CP-12 在提交授权前不可能通过，未宣称完成。
- 待办：合并提交授权后运行 CP-12 与 CP-1/CP-2 同次证据；前端门禁仍被 `deps=ask` 守卫阻塞（需显式 `deps=allow` 才能安装候选依赖）；Gate 3 的 C1–C7 尚未开始。

## C1 评审处置与证据加固（2026-11-25 第四轮）

- C1 三路评审（代码/测试/文档）已派发并返回测试与文档两路结果。测试评审指出：`cross_session_events=0` 为硬编码、`bound_untouched` 无条件日志、168h 边界复制谓词而非调用生产查询、slot 重取使用 `Background` 会以 10 分钟超时代替失败、CP-11 缺 task 创建计数、CP-10 socket 半部未断言、CP-12 的提交一致性可自证。文档评审指出：来源快照行的私有/清理语义描述与代码不符、CP-16 缺 AgeBoundary 通过断言、CP-10 缺 workspace-scoped 通过断言、TC-FBP-001 的 pipeline 拒绝无用例、多处 CP-1–CP-15 引用过期、Gate 2 重签证据与清单漂移。均已处置。
- 证据加固：`cross_session_events` 改由 bystander 帧计算；`sweep_scope` 只声明实测的成员保留/访客清理，绑定对象安全留在 AgeBoundary；168h 边界改为在同一事务内调用生产候选查询（`ListUnboundDraftAttachmentCandidates`）；slot 重取加 5s 超时；CP-11 增加 handler `TestAutopilotQuotaRequestKeySharedAcrossMeteredAndUnmeteredRuns` 与 `autopilot_tasks_after_retry=1,1 runs=2`；降级测试更名 `TestUpstreamSyncGuestDemotionRevokesPresenter` 并在文档注明 socket 走同一 revokeMember 路径但无真实 WS 断言；CP-12 脚本要求外部 `MULTICA_EXPECTED_COMMIT`，不再以 HEAD 自证。
- 语义对齐：`isUnboundDraftAttachment` 补 `source_context_id`；头像拒绝文案改为“工作区内容或他人私有草稿”。S-FBP-012 增加来源快照行说明并按工具渲染器重建 Human View。
- 受审文档：CP-10/CP-11/CP-16 断言与 TC-FBP-001/004/005/009 预期同步；design/test-plan/slices/tasks 的 CP 上限改为 CP-16；phase-context 的 Gate 时间与证据来源更正。Gate 2 的 15:40:23 与 15:49:58 两次重签分别使用用户原话“采纳建议（推荐）”与长程授权“授权，长程模式。避免重复校验和无意义兜底。”，清单变化源于证据计划校正；Gate 1 的 proposal 哈希未变。
- 待复验：CP-8/10/11/16 与 handler 全量在语义对齐后重跑；CP-12 仍须合并提交与 Linux 镜像；CP-11 的 chat 创建计数与 CP-10 的真实 WS 断连断言为已知缺口。

## C1 代码评审处置（2026-11-25 第五轮）

- 角色变更边界（未消除，需决策）：草稿资格按“当前成员角色”判定，而 member 表没有角色变更时间。成员被降级为访客后，其降级前上传的无绑定文件会立即变为上传者私有并在 168h 后被清理（Docs/头像场景可能丢文件）。频率低、影响真实。无 schema 的冻结不可行；建议后续以“上传时写入用途标记”的迁移彻底消除，本次按已批准的“不加 schema”方向记录为已知限制，并在 SC-FBP-012/ledger 注明。
- 已移除上传者（2026-11-25 修正）：原“LEFT JOIN 回收孤儿草稿”会删除已移除成员此前上传的 Docs/头像等未绑定行——成员记录缺失时无法区分“移除的 guest”与“移除的普通成员”，与“成员未绑定上传不清理”的裁定冲突。清理与读取门改为只认执行时仍存在的 guest 成员记录；已移除上传者的未绑定行保留且保持工作区可读，与上游“从不清理未绑定行”一致。代价是已移除 guest 的旧草稿不再回收（行与对象保留），按上游语义接受。回归测试：`TestDraftAttachmentRemovedUploaderKeepsVisibility`、`TestSweepChatDraftAttachmentsGuestScope`（removed_retained=1）。
- 回退预检扩展：796 down 会重建 `issue(project_id)` 唯一索引，而 796 up 明确允许多个 project_chat 包含 issue；现存重复会让 down 在中途失败并留下部分回退。新增 `checkProjectChatRollback` 在首个 down SQL/hook/condition/账本变更前拒绝，并补 `TestProjectChatRollbackPreflight`（4 用例）与 CP-4 绑定。
- 其余代码评审项：`isUnboundDraftAttachment` 补 `source_context_id` 与脚本外部提交校验已在工作树并纳入本轮暂存；读/预览/下载/缩略图/删除均走同一门，未发现访客草稿泄露；`FOR UPDATE SKIP LOCKED` 与发送绑定顺序兼容。

## BUILD 收尾与验证器绑定问题（2026-11-25 第六轮）

- 同次 run `9c296a74-850e-4db8-9574-3dbba1cffd80`：`stdd ci check-failures` 结构检查 9/9 通过（含 5 个切片记录），`agent verify` 0/16。失败为验证器以主工作树为 project root 执行所致：候选新增测试/观测行在主树不存在，出现 exit_code=0 但 stdout 缺失的系统性结果；该 run 不作为候选证据。候选证据为 test-report.md 中逐项手工执行结果（CP-3 至 CP-16 可执行项全部 PASS；CP-1/2/12/13/14 因提交未授权、离线 sqlc 模块、双平台镜像、依赖守卫而未完成）。
- C1 三路评审完成并处置；C4 结构项通过、人工项结论写入 test-report；C5 记录 EXP-2026-0016（证据计划引用未创建测试/手写观测）、EXP-2026-0017（go -C 迁移目录错位）、EXP-2026-0018（共享库超时残留）；C6 写入 design-adjustments.md；C7 写入 test-report.md。
- 切片 1–5 已通过受支持命令登记；任务清单勾选对应实现项，3.4/4.1 记录未完成理由，4.3–4.5 待提交授权与 Gate 3。
- Gate 3 未展示：CP-1/CP-2/CP-12/CP-13/CP-14 与运行器候选绑定机制未解决前，不满足 Gate 3 前置。合并提交、push、部署与生产迁移仍分别授权；候选依赖安装需显式 `deps=allow`。

## 合并提交与提交后检查点（2026-11-25 第七轮）

- 用户“授权”后创建本地双父合并提交 `899fa338c6b0fd4ab46e3b544ae11909b70ce2c0`（第一父 `fa5b28c38`，第二父 `b5e6204b0`），候选工作树干净；未 push、未合入 main、未部署、未改生产账本。
- CP-1 通过（契约测试 `upstream-sync-contract.test.mjs` 为本轮补建，4/4）：双父、矩阵 244/0 gap、增量 32 提交/561 文件、fork∩upstream=244、mobile=85、NUL 未跟踪、#397 在账。CP-2 原文命令在联网模块缓存下通过（`generated-drift=0`）。CP-12 双平台通过：Windows 原生 + `multica-dqb-go-git240:1.27.4` 容器，`platform_commit_match=true`；Git Bash 下需 `MSYS_NO_PATHCONV=1`。
- 切片 6（TC-FBP-006，1/1，new_tests=1）与切片 7（TC-USY-002，1/1，new_tests=0）已登记；CP-13/CP-14 仍被 `deps=ask` 守卫阻塞，候选依赖未安装。Gate 3 未展示。
- 验证器绑定：`stdd agent verify` 仍以主工作树执行，无法对候选出具同次 run 证据；候选证据为提交后在该提交上手工执行的 CP-1/2/3/4/5/6/7/8/9/10/11/12/15/16（见 test-report.md）。修复该绑定需要 STDD 以候选为 project root 运行或提供等价机制。

## CP-13 前端/Go 对账与安全降级裁定（2026-11-25 第八轮）

- 用户裁定“采纳上游清理”：`packages/core/platform/session-cleanup.ts` 与其测试改用上游版本，AIFI-45 #308 的“无归属草稿不删除、报 incomplete”护栏退役；同时退役依赖该护栏的 fork 测试（auth-initializer 两例、provider-session 五组清理失败用例）。这是明确的安全语义降级，CUSTOM-LEDGER #403 已拟议但未进入候选提交；上游行为在共享设备上按会话结束清理草稿，而多窗口停写证明仍不存在（回到上游基线）。
- 其余 CP-13 对账：upload 401/403/500 的错误形状按上游 ApiError 更新（安全断言不变）；`paths` 清单补 `apps/docs`；`useIsGuest` 对空工作区成员查询在每个提交后清理（避免清理后的会话缓存被 `workspaces//members` 重新占位）；invitations 测试桩补可订阅 auth store；daemonws 心跳测试参数改为上游 payload 类型。
- Windows 本地 `pnpm test` 剩余 ui `reduced-motion` 失败为 CRLF 检出产物（blob 为 LF、`core.autocrlf=true`；同一提交在 LF 树/Linux 容器中 24/24 文件通过），不修改上游测试/样式；品牌同步、desktop-window 的同类 Windows 失败同样归因 EOL/平台（`window capture needs macOS`）。
- 权威 CP-13 在 `multica-dqb-fullci:1.27.4` 容器中以 LF 树 + 专用 Postgres 网络执行（JS 五阶段 + Go `-race`），结果待记录；候选最终提交为 `3139a2278`（双父不变）。

- 台账 #403（会话清理降级的 CUSTOM-LEDGER 行）内容已拟好但未进入最终提交：合并提交无法包含引用自身状态的后续台账变更，为保持候选树干净、CP-12 同提交有效，候选内 `CUSTOM-LEDGER.md` 保持提交版本；#403 将在 Gate 之后以独立的台账提交（另行授权）落库。本目录 pending 记录即其来源。

## 证据计划修订（2026-11-25 第七轮）

- CP-4/CP-6 冲突：`TestUpstreamSyncInstalledVersionMapping` 占用两个一次性空库并在结束后保留数据，一次 run 内重复执行必失败。修订：CP-4 只保留 `TestUpstreamSyncOriginMigrationSource`/`TestOriginRollbackPreflight`/`TestProjectChatRollbackPreflight` 并新增区分性观测 `origin_rollback_preflight_cases=14 rejected=7`；升级测试与全部数据库级断言归 CP-6（TC-MIG-002/TC-MIG-004 同步）。
- CP-13 平台限制：Windows 主机上原命令链不可通过，且与冻结基线同因——`pnpm test:scripts` 两例（CRLF 与 macOS 假设）在主仓基线复现；`@multica/ui` reduced-motion 测试仅因 CRLF 失败（LF 下子串存在，属上游新增测试）；Go 套件含 Windows 不支持的 Unix 权限断言（`TestCLIConfig_TaskRootOverridesOwnerHome` 基线同样失败）。CP-13 证据改为 Linux LF 环境执行原命令链（CI 等价：一次性 AIFI45 身份、Redis、固定 tools checkout 71d0587…）；test-plan 记录该执行环境与预置。
- 本次 Linux 链另需 `AIFI45_TOOLS_ROOT`/`CRCTL_MJS`/`MULTICA_CONTROLLED_SHELL_RULES` 指向 pin 匹配的 tools checkout（本机 `Downloads/AI/tools` 校验为 complete），否则治理测试按设计 Fatal。
