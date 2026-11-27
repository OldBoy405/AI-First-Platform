# 合并上游 main 至 b5e6204b0 并保留二开行为契约 - 技术设计

> 变更目录 ID 保留 `2026-11-24-upstream-sync-92a4e450f`，不代表上游目标。全部规格、矩阵与证据计划须按 STDD 流程重新确认，旧 Gate 不能视为新目标的批准；计划中的 TC/CP 均不是实际通过证据。

## Context

本次拟把 Multica fork 的 `main` 与已 fetch 的上游 `main@b5e6204b00dd2a0896f73d1f458052910fc25c48` 做一次可审计的双父合并。三向合并基线不变，为 `ff41e7a77010fcac63f9d1e7244161fe99b6b69e`，fork 准备提交固定为 `fa5b28c38000a089e575b13cf1be83c6eb76b562`。相对旧目标 `92a4e450fb5c7d1de40cd5656772f47a22c62096` 新增 32 commits、561 条变更路径；双方交集由 242 增至 244，其中旧交集 95 条在新增窗口被改，另有 2 条新交集：`packages/views/locales/ru/squads.json` 和 `server/internal/daemon/terminal_report_queue_test.go`。fork 侧 `665–729` 与上游 `665–753` 的迁移全部撞号；Git 无冲突的文件仍可能包含顺序、授权、状态机或生命周期语义冲突。上游窗口修改 `apps/mobile` 85 个文件，根前端门禁不覆盖该客户端，必须单独执行其 typecheck、lint 和 test。

仓库约束以 `CUSTOM.md`、`CUSTOM-LEDGER.md` 和 `AGENTS.md` 为准：台账是二开事实源；行为重叠时以上游实现为准；二开独有行为按原契约重接；生成物必须从真源重跑；迁移整体顺延，兼容数据可回退，不兼容数据拒绝回退且不删除业务记录。Gate 1 已明确不 push、不部署、不重启服务、不修改已部署库的 `schema_migrations`，未跟踪文件 `NUL` 原样保留。

## Decisions

### 1. 使用双父 merge，禁止 rebase 或覆盖式同步

**方案**：新目标的规格对齐并经 Gate 2 确认后，从准备提交 `fa5b28c38000a089e575b13cf1be83c6eb76b562` 另建 sibling worktree `../multica-sync-upstream-2026-11-24-b5e6204b0` 与同步分支 `sync/upstream-2026-11-24-b5e6204b0`。原 `../multica-sync-upstream-2026-11-24-92a4e450f`、原分支及其全部未提交工作原样保留；只人工逐项核对并复用旧候选成果，不盲目套补丁。新候选 Git merge 前，在工作树中未暂存地最小补全其 `CUSTOM-LEDGER.md` 的 #397（上游窗口未改此文件，保持固定 fork 为第一父提交）：`packages/views/locales/ru/squads.json` 空 `toolbar` parity 对象源自 `d0a841ad0ffc5eb1d301a422849306ee55b57e7d`，不声称完成翻译，既有 #397 条目不删。再在新 worktree 执行 `git merge --no-ff --no-commit b5e6204b00dd2a0896f73d1f458052910fc25c48`。冲突解决、生成物、测试和台账更新完成后，经用户单独授权再创建一个 merge commit，使两个父提交都可追踪。worktree 只用 `make worktree-env` 生成 `.env.worktree`，不复制主 checkout 的 `.env`；数据库验证使用隔离库或隔离 schema。新目标 Gate 2 确认前不创建新 worktree、不执行 merge。

**为什么**：双父 merge 保留 fork 与上游各自历史，便于按 `CUSTOM-LEDGER.md` 对账，也避免改写已经存在的 557 个 fork 提交。`--no-commit` 让迁移顺延、生成物和验证都在提交前完成。

**备选方案及排除原因**：
- rebase：会改写 fork 历史并重复处理 244 个共同修改文件，不符合仓库合并台账和可回退要求。
- 快进或以上游覆盖 fork：会丢失二开提交或使二开行为无法审计。
- cherry-pick 上游区间：需要重建大量跨提交依赖，且不能自然表达双方共同历史。

### 2. 以行为契约和台账逐项重接，不以“Git 无冲突”作为完成条件

**方案**：对 244 个共同修改路径更新 `gate2-decision-matrix.csv` / `.md`，每行记录区域、风险、处理决策、验证方式和台账引用；重新核对旧交集中在新增窗口变更的 95 条，以及两条新交集。`ru/squads.json` 在 merge 前按 #397 补来源；`terminal_report_queue_test.go` 的 recovery 测试归属 #146，合并后保留相应测试与台账引用。决策限定为 `regenerate`、`renumber-migration`、`union`、`reattach-hook`、`preserve-upstream`、`semantic-review`。所有 fork 侧 `AIFIRST` 挂钩点都必须映射到合并后的真实调用链；功能重叠部分采用上游实现，fork 独有部分保留原行为并接入上游新流程。矩阵进入 BUILD 前不得保留 `none-located`，确实未登记的 fork 增量先补台账再合并。

**为什么**：大量高风险差异不会产生文本冲突。按文件数量或冲突标记数量验收会把授权绕过、清理顺序错误、容量泄漏等回归误判为成功。

**备选方案及排除原因**：
- 只解决 Git 冲突：无法发现无冲突的语义丢失。
- 整文件选择 ours/theirs：会抹掉同文件内互不重叠的二开或上游行为。
- 以 `AIFIRST` 标记数量验收：标记可能移动、删除或被上游替代，数量不能证明行为存在。

### 3. 迁移整体顺延 89，约束取双方并集

**方案**：fork 侧 `665–729` 的 65 个迁移整体映射为 `754–818`，文件名、版本号、内部版本引用、down 文件和清理注册同步更新。上游 `665–753` 保持不变，新增 `747–753` 原号保留。`issue_origin_type_check` 在顺延后的 fork `755/761` 重建为双方枚举并集，包含且仅包含 `autopilot`、`quick_create`、`lark_chat`、`slack_chat`、`agent_create`、`dingtalk_chat`、`wecom_chat`、`telegram_chat`、`project_chat`、`project_discussion`、`weixin_chat`。`server/cmd/migrate/main.go` 的 `concurrentIndexCleanups`、`concurrentDownIndexCleanups`、hook 与 condition 键取双方并集，fork 键按 `+89` 更新。上游 `748` 是 app tool call quota 迁移，不能误当旧候选顺延后的 fork `748`。

约束 SQL 真源是 fork `666_issue_origin_project_discussion`、`672_issue_origin_type_restore`、`673_issue_origin_type_restore_validate`（分别顺延为 `755/761/762`），以及上游 `667_issue_origin_weixin_chat`、`668_issue_origin_weixin_chat_validate`（原号保留）；fork `700_project_chat_session` 顺延为 `789`。

既有 fork 库不能只做全量 `+89` 账本改名。隔离测试在相互独立且等价的真实 `BASE..FORK` 全链夹具中分别证明朴素映射会在上游 `668` 失败，以及执行最小修复：`665–666`、`667–671`、`674–729` 按 `+89` 映射；旧 `672/673` 加 `legacy_` 前缀并保留 `applied_at`；上游 `668` 以 applied 记录跳过并在修复说明中标识为 superseded，使合并后的 `761/762` 重放并验证并集。账本没有独立的 superseded 状态。该修复只形成后续部署手册与隔离测试，不在本轮修改已部署库。

origin 约束回退以数据保留优先：迁移 runner 取得既有 advisory lock 后，先检查整个请求中实际已应用、将执行的 down 对应的每个 origin 前驱约束；只要任何目标不允许现存 origin，就在首个 down SQL、hook、condition 和版本账本变更前拒绝整个请求，issue、关联 comment、`project_chat_session` 和完整 `schema_migrations`（含 `applied_at`）保持不变。不沿用 fork 旧 `666` down 的删除语句；不能将 condition 的 SQL 跳过当作成功回退。advisory lock 只串行化迁移器，不阻止业务写入：执行回退的隔离夹具或未来运维窗口必须保证从预检到整个请求结束没有并发业务写入，否则不启动回退；本轮不操作运行中服务。仅在 origin 不兼容拒绝时承诺零变更，不宣称其他执行错误的全序列原子性，因 runner 为并发索引不使用整体事务。

兼容数据时，顺延后的 fork `762` down 恢复 11 值 `NOT VALID`，`761` down 恢复 11 值 validated，`755` down 恢复不含 `project_chat` / `project_discussion` 的上游 9 值 validated；重新 up 保留数据。上游 `668` 在既有库修复中被标记 applied 但未执行其 up，单独验证其 down 恢复不含两个 project 值的 9 值 `NOT VALID`，且有 project origin 时在请求开始前拒绝；上游 `667` down 恢复不含 `weixin_chat` 的 8 值 validated，存在 weixin 数据时同样拒绝。`818–754` 回退中顺延后的 fork `789` 会删除项目会话表，若等到 `755` 才检查，拒绝时已经丢数据，故必须在整个请求开始前预检。

空库回环限定为真实 runner 的 `818–754` down 和重新 up，保留上游 `665–753` 的已应用记录，并运行相应 hooks/conditions；不调用无目标版本的完整 `migrate down`，因为既有 `494` 是 forward-only。含 project origin 的拒绝回退与既有库升级使用独立隔离夹具。origin 兼容不等于其他表的数据安全：fork `789` 仍会删除项目会话表，因此不声称含业务数据的库执行整个 `818–754` 回环无损；未来任何此类操作须另作数据风险评估和授权。

**为什么**：迁移器按完整版本名逐文件执行，低于当前最高版本的缺失版本也会重跑。撞号会破坏版本唯一性；全量改名会跳过 fork 的 origin 修复，而上游 `668` 又会先验证一个不含 project origin 的约束。单独补一个 `weixin_chat` 同样会丢掉 fork 的 `project_chat` / `project_discussion`，因此必须重建并集约束并真跑既有库升级路径。

**备选方案及排除原因**：
- fork 迁移使用另一前缀：破坏现有按版本顺序执行的迁移模型。
- 只改文件名不改版本引用：会让 up/down 链和中断恢复错位。
- 既有库只做全量 `+89` 改名：会跳过 `761/762` 的并集修复，并让上游 `668` 提前验证错误约束。
- 删除或改写不兼容的 origin 业务记录以强行回退：会丢失讨论及其关联记录，与用户选择的数据保留契约冲突。
- 将完整 `migrate down` 用作回环：会跨越本次迁移范围并触发既有 forward-only `494`。
- 修改已部署库 `schema_migrations`：超出授权且会把代码合并与生产数据变更耦合。

### 4. 生成物从真源重跑

**方案**：SQL 变更后按合并后的 `server/sqlc.yaml` 执行仓库现有 sqlc 生成命令：从 `server/migrations/`、`server/pkg/db/queries/` 和 `server/ee/projectfolder/queries.sql` 真源生成 `server/pkg/db/generated/` 与 `server/ee/projectfolder/folderdb/`；合并配置时保留 fork 的 `chat_idempotency.created_at` override、上游的 `chat_wakeup.condition` override 和两套生成配置。治理或派生文件从其现有生成器重跑。禁止手改生成的 Go 文件或 `*_gen.go` 来“适配”合并结果。生成前后检查两套输出及治理生成物差异，确保重跑是确定性的。

**为什么**：生成物是迁移、查询和 schema 的下游投影。手改会制造下一次生成即丢失的假修复，也可能掩盖 SQL 与 Go 类型之间的真实不一致。

**备选方案及排除原因**：
- 保留任一侧旧生成物：无法保证与合并后的 SQL 和模型一致。
- 只修复编译错误：会把生成漂移带入后续变更。

### 5. 顺序敏感链路按“授权优先、清理完整、容量可回收”重接

**方案**：合并时逐条核对以下链路，并为缺失的组合行为补最小定向测试：
- daemon issue/chat wakeup 授权与 pipeline 校验、取消的先后关系；
- runtime teardown 依序清理 chat draft restore、chat wakeup、builder draft 和 private session，保留 project_shared session；任一步失败立即停止并回滚事务；
- task slot lease 在目录锁等待期间的释放/重取，以及 retry child 与 agent enqueue 锁；
- terminal report 的 claim tuple / generation 围栏、非阻塞 health snapshot 与 #146 的 recovery 描述、双摘要校验和拒绝时保留记录共存；`terminal_report_queue_test.go` 中 `TestMRecovery003/004` 的台账归属恢复为 #146；
- 上游确认的 Trae 流断开仅在证明该 turn 没有启动工具调用时重试；工具调用已启动或历史缺失不得重试，同时保持 retry child 身份。独立批量恢复链 `RecoverOrphanedTasks` / sweepers → `HandleFailedTasks` → `MaybeRetryFailedTask` 静态追踪只证实恢复活跃任务并写入 `runtime_recovery`，尚未证明已失败的 `provider_network` 行可由生产入口到达；最终候选中继续确认可达性，仅对已证实的适用路径验证同样限制，不预断存在漏洞。Hermes issue/chat steer 沿用上游能力协商、活动 turn、确认投递及 turn 已结束的排队回退；
- 私有 transcript/progress 路由与 workspace/member/reference-filtered 实时事件隔离；chat owner 的人类凭证及 owner 发起的有效 task 可访问，其他成员发起或无真人发起的 task 不能假冒 owner，agent 自己的 task-scoped chat history 不受影响；
- workspace revocation 对 presenter 清理、socket disconnect 和 guest demotion 的覆盖；
- autopilot canonical request 幂等、metering、local-directory gate 与 project-chat reuse；讨论晋升保留 #79/#80 事务、去重及授权重检，遵循上游移除 Issue 数量配额，不复活旧限额；
- Pi 自然退出 stderr 期限沿用上游实现，fork 重复实现退役，同时保留 Windows named-pipe/shared-budget 输出逻辑；Unix 专属 cleanup/resume 测试和 Windows 原生管道测试在可访问同一候选树的 Linux 与 Windows 环境分别执行，平台不可用则阻塞而非跳过。

**为什么**：这些链路跨越多个文件，任一侧单独测试通过不能证明组合后的顺序和权限正确。授权检查必须先于任何唤醒副作用；清理必须覆盖新旧资源；等待外部锁时不得长期占用稀缺 task slot；终态报告必须同时满足旧围栏和新快照语义。

**备选方案及排除原因**：
- 以单文件编译通过代替行为验证：无法观测调用顺序、授权拒绝和资源回收。
- 保留双方重复实现：可能双重清理、重复计数或采用不同取消语义。

### 6. 用同一最终候选收集证据，失败按 fork 基线归因

**方案**：Gate 2 的每个 TC 恰好绑定一个 command check 和独立 CP。BUILD 中先在候选工作树跑定向回归与全量门禁，把实际结果写入台账；提交前通过 fork HEAD 与 MERGE_HEAD 及矩阵等预检合并状态，不将其当作依赖双父 commit 的 CP-1。提交前预分配最终 run ID，台账只记录已实际完成的预跑结果并将该 ID 标为待执行；创建 merge commit 必须另获用户授权。CP-1 至 CP-16 随后在同一 merge commit 上以该 ID 完整重跑，最终实际结果留在 STDD run 和测试报告中，不在运行前预写通过结论或为回填结果改动已取证提交。若出现失败，在冻结 fork 基线和当前候选上运行同一最小命令，区分为新增回归、既有基线失败或环境失败；修复后重新准备候选和台账，再次提交仍须另获授权，并对新最终提交重新取证。不得通过跳过、调大超时、删除断言或改测试选择来消除红项。mobile 的 native/device 视觉与跨客户端验证不在本次范围，须在台账记录未执行。

**为什么**：跨运行拼接证据无法证明最终候选；没有 A/B 对照会把既有平台失败误记成合并回归，也会掩盖真正新增的回归。

**备选方案及排除原因**：
- 只跑受影响包：不足以覆盖前端类型、共享包和全仓组合回归。
- 遇到失败直接修复所有上游红项：扩大范围且可能改变上游行为。
- 用测试退出码替代观测断言：`go test -run` 无匹配也可能退出 0。

### 7. 回退只作用于本次 merge 工作区，不触碰运行中系统

**方案**：新候选 merge commit 前若无法继续，先保存冲突矩阵和日志，经用户确认后才在新工作区使用 `git merge --abort`；因 merge 前有 #397 台账补全，应检查其保留情况，不假定工作树回到完全干净的准备提交，并确认 `NUL` 仍未跟踪、未被改写。旧候选及全部未提交工作始终不动。merge commit 后若验证失败，保留失败候选用于取证，不自动 reset、revert、push 或部署；由用户决定后续回退提交。迁移验证只使用本轮独立数据库或仓库既有隔离测试设施。

**为什么**：本次授权允许本地可逆合并，但不包括修改共享运行环境、生产数据或远端历史。

**备选方案及排除原因**：
- `git reset --hard`：会丢失冲突解决和未提交证据，并可能危及用户工作。
- 自动 revert 或 push：超出 Gate 1 授权。
- 在现有业务库演练迁移：可能改变共享数据且无法保证隔离。

## Architecture

```text
Gate 2 批准
     |
     v
fork main@fa5b28c38 -- 新 sibling worktree / sync branch
                                |
                         merge 前补 #397
                                \
                                 \-- no-ff/no-commit merge -- upstream main@b5e6204b0
                                                              |
                                                              v
                                         共同修改路径行为决策矩阵（244）
                                      |
                 +--------------------+---------------------+
                 |                    |                     |
         迁移 665–729          源码语义重接           生成物重跑
         -> 754–818           授权/取消/清理/锁/隐私      sqlc / governance
         既有库账本修复       668 superseded         761/762 重放
                 |                    |                     |
                 +--------------------+---------------------+
                                      v
                       定向回归 + A/B 失败归因
                                      v
        根前端 + mobile 独立 typecheck/lint/test + Go race/组合检查
                                      v
                    CUSTOM-LEDGER.md 对账与 merge commit
                                      v
                 CP-1 至 CP-16 在同一 merge commit 最终重跑
```

迁移真源关系如下（各版本明确区分 fork 与上游）：

```text
fork 666/672/673   -- +89 --> 755/761/762
                    \                    /
                     +---- enum union ----+
                                          |
upstream 667/668 增加并验证 weixin_chat -+  （上游原号不变）
                                          v
                         合并后的一个可逆约束链
```

证据链要求 `Scenario -> TC -> CP -> 实际命令与观测值` 一一对应。`gate2-decision-matrix.csv` 是共同修改路径的处理清单；`CUSTOM-LEDGER.md` 是合并后二开行为的事实源；两者不能互相替代。

## Risks / Trade-offs

| 风险 | 缓解措施 |
|------|----------|
| 244 个共同修改文件中存在无文本冲突的语义丢失 | 逐路径决策矩阵，复核 95 条旧交集的新改动及两条新交集 + 全部 `AIFIRST` 挂钩点映射 + 高风险组合测试 |
| 65 个 fork 迁移整体撞号，已有库升级或 down 链断裂 | 固定 `+89` 映射；校验唯一前缀、up/down 配对、cleanup/hook/condition；隔离空库限定 `818–754` 回环并保留上游 665–753，既有库负对照与修复使用独立等价夹具 |
| `issue_origin_type_check` 采用单侧枚举或既有库被上游 668 提前验证 | fork `755/761` 重建 11 值并集；既有库采用 `672/673` legacy 前缀与 `668` superseded 修复，重放 `761/762`，真跑数据保留、validated 与二次 up 无变更 |
| 旧约束与现存 origin 不兼容，回退先删除项目会话或 issue 及关联记录 | 整个请求首个 down 操作前预检并拒绝，完整保留数据及账本；无并发业务写入，兼容夹具验证各前驱约束和再 up，单独验证 superseded `668` |
| 授权检查被新 wakeup 路径绕过 | 在 wakeup 副作用前验证授权/取消/pipeline 条件，保留拒绝时零写入断言 |
| 目录锁等待占用 task slot、retry 重复入队或 Trae 错误重试 | 验证等待取消、容量释放/重取、agent enqueue 锁和 retry child 保持；验证确认断流且无工具调用才重试 |
| 终态 #146 recovery 被新队列语义覆盖 | 同时验证 claim/generation、health 与 `TestMRecovery003/004` 的记录保留和校验，恢复测试归属 #146 |
| 私有数据跨 session 泄露或 task token 假冒 chat owner | 保留私有实时路由，验证 owner/session/workspace 和 owner 发起任务边界 |
| Hermes steer 丢失或覆盖主 turn | 保留上游能力协商、投递确认和 turn 结束排队回退，复用上游定向测试 |
| revocation 未覆盖 guest demotion 或 presenter/socket 资源 | 在共享 revoke 路径接回 fork 清理，补组合断言 |
| 上游与 fork 的 Pi 清理重复或期限语义丢失 | 采用上游自然退出清理，保留 Windows 输出预算实现并定向验证 |
| 生成物与 SQL/schema 漂移 | 从真源重跑，禁止手改生成文件，检查重跑差异 |
| mobile 上游更新被根前端门禁漏验 | CP-14 独立执行 typecheck/lint/test；native/device 未执行项写入台账 |
| 既有平台失败被误判为合并回归 | 同命令 A/B 基线对账；记录环境失败，不扩大修复范围 |
| 本地演练影响运行中服务、数据库或旧候选 | 只操作新独立 worktree 的同步分支和隔离数据库；保留旧 `92a4e450f` 候选及全部未提交工作；不 push、不部署、不重启、不改已部署库 |
| `NUL` 等用户未跟踪文件被清理或提交 | 所有 Git 写操作前检查状态，只暂存明确路径，保持 `NUL` 未跟踪 |
