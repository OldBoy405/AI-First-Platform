# 上游同步阶段上下文

## 已确认范围

- Gate 1 于 2026-11-25T07:35:13 确认且 proposal 未再变化；Gate 2 于 2026-11-25T15:40:23 与 15:49:58 两次重签（用户原话“采纳建议（推荐）”与长程授权“授权，长程模式。避免重复校验和无意义兜底。”），覆盖附件草稿范围收窄与证据计划校正。长程模式已于 2026-11-25 通过 CLI 重新登记为 full_auto。Gate 3 未确认。
- BASE `ff41e7a77010fcac63f9d1e7244161fe99b6b69e`；FORK `fa5b28c38000a089e575b13cf1be83c6eb76b562`；批准的 UPSTREAM 为 `92a4e450fb5c7d1de40cd5656772f47a22c62096`。用户现明确要求合并刚拉取的最新 `b5e6204b00dd2a0896f73d1f458052910fc25c48`，该版本在批准目标之后有 32 个提交；候选 MERGE_HEAD 未改变，新目标须同步受审文档并重审 Gate 1/2。
- 不 push、不部署、不重启运行中服务、不修改已部署数据库账本；主工作树未跟踪 `NUL` 保持不动。上游引用已按用户要求拉取；未授权安装依赖，提交须另行授权。
- 不兼容 origin 回退在首个 down SQL、hook、condition 或账本变更前拒绝整个请求；整个回退期间不得有并发业务写入。数据验证只在独立隔离数据库执行。

## Phase 3：BUILD

- 旧目标方案当时生成 `tasks.md`、`slices.md`，包含 14 项 TC；新目标草案增加晋升 TC-FBP-008 / CP-15，待 Gate 1/2 重审。CLI capability 图无环。
- 已在 `C:\Users\GOBAO\Downloads\AI\multica-sync-upstream-2026-11-24-92a4e450f` 创建同步分支，并对冻结 UPSTREAM 执行 no-ff/no-commit merge。HEAD 与 MERGE_HEAD 分别为冻结 FORK 与 UPSTREAM，初始有 101 个未解决文件；主工作树仍为 `?? NUL`。
- 切片 1 进行中：`TestUpstreamSyncMigrationContract` 在仅编译该测试文件时先因未顺延的路径和重复数字前缀失败；将 fork 65 对迁移从 665–729 移至 747–811 后，同一文件级测试通过。此结果只证明路径、配对与数字前缀，不证明 cleanup/hook/condition、业务行为或完整切片通过；常规包测试因未解决的 generated 冲突无法编译。
- 迁移测试的 fork 文件引用已按 +82 更新；promotion 的选择器通过隔离的文件选择回归，但完整迁移包仍受生成文件冲突阻塞。`TestMigrationWindowContiguous`、前缀唯一与 up/down 配对的文件级检查通过。
- `748/754/755` 的来源枚举和回退 SQL 已调整，`748` 的删业务记录语句已移除；五个 SQL 真源静态断言先失败后通过。迁移 runner 已在 down 循环之前接入已应用版本的来源预检，针对兼容、不兼容、未应用版本与查询失败的离线模拟测试通过；没有执行 PostgreSQL 集成测试，不能据此宣称业务数据或账本保留已验证。
- `TestUpstreamSyncMigrationContract` 现调用真实的迁移注册检查，仅在这些检查全部通过时输出 CP-3 观测值；当前运行因 `server/pkg/db/generated/agent.sql.go` 尚有冲突而编译失败，不是完整 TC-MIG-001 通过。
- attachment 与 skill SQL 真源已保留双方查询与字段；chat SQL 的文本冲突已处理，`task.go` 仍有其他冲突。其余 SQL 与生成物尚待完整审查、生成和编译。
- 主工作树 mobile Vitest shim 的目标缺失；仅 podman WSL 分发处于运行状态，Linux Go、隔离数据库和候选 worktree 依赖尚未证实可用。未为排查启动服务或连接数据库。
- teardown 冲突已按 draft restore → wakeup → builder draft → private session 顺序保留 fail-fast；新增逐步失败测试，但执行时因本机离线 Go 模块缺少 `github.com/gorilla/websocket` 和 `golang.org/x/image` 在 setup 阶段失败，没有运行任何断言。事务回滚及保留共享会话尚无数据库证据。
- 已发现回退预检遗漏更早约束、固定 schema 测试可能删除已有数据，以及晋升入口可能缺少私有项目成员可见性检查；路由中间件已拒绝 guest 晋升 POST。详见 `pending-adjustments.md`；这些是静态审查发现，尚未执行数据库测试或复现权限绕过。
- 安全触发长程模式强制降级，`stdd phase execution-mode 2026-11-24-upstream-sync-92a4e450f normal` 曾成功登记。用户继续要求长程模式后，已用用户原话重新登记 `full_auto`。历史来源约束映射的 11 组离线回归先失败后通过，并于继续时复验通过；新增晋升访问回归仍因离线缺少 websocket 和 x/image 无法编译，未运行断言，入口行为尚未修改。没有连接数据库。`stdd state --resume` 显示 `Phase: ?`、`Last Action: unknown`，不能据此当作阶段验证结果。
- `server/pkg/taskfailure/classify_test.go` 保留二开恢复决策测试和上游 token quota 测试；`GOPROXY=off GOTOOLCHAIN=local go test ./pkg/taskfailure -count=1` 在消除冲突前报语法错误，合并后通过并登记该文件的冲突解决。
- 对旧候选五个 SQL 真源的指定合并契约完成只读核对，生成物尚未重跑；最新上游另有变更，旧候选核对不能替代新目标验证。入队事务冲突的静态分析要求在 `OriginNamed` 路径保留调用者 `qtx`，普通路径继续通过 blocker release helper；尚未实现或运行对应测试。
- 尚无切片完成登记、最终 merge commit、最终 CP 证据或 Gate 3 结论；后续测试须记录实际命令、平台和结果。
