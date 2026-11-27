# Spec: fork-behavior-preservation

> Change: 2026-11-24-upstream-sync-92a4e450f | Auto-generated Human View

## Requirements

### Requirement: wakeup 授权、pipeline 校验和取消优先级必须在任何副作用前完成。

#### Scenario: SC-FBP-001

- **GIVEN** issue/chat wakeup 请求缺少消费收据、授权头不匹配、已撤销或 pipeline 条件不满足
- **WHEN** daemon 处理 wakeup 并尝试创建运行
- **THEN** 请求 SHALL 在写入 wakeup、claim task 或启动 agent 前被拒绝
- **AND** 拒绝响应和诊断 SHALL 保持 fork 既有可读语义
- **AND** 合法令牌与完整四条件请求 SHALL 仍可进入既有 admission 流程

### Requirement: runtime teardown 必须按依赖顺序清理新旧会话资源。

#### Scenario: SC-FBP-002

- **GIVEN** 同一 runtime 同时存在 chat draft restore、chat wakeup、private session、builder draft 和 project_shared session
- **WHEN** 在事务中执行 teardown，并分别注入各步骤清理失败
- **THEN** 清理顺序 SHALL 为 chat draft restore、chat wakeup、builder draft、private session；project_shared session SHALL 按既有共享语义保留
- **AND** 成功时 SHALL 显示 draft_restore=0、wakeup=0、builder_draft=0、private_session=0
- **AND** 任一清理失败 SHALL 立即停止后续步骤并回滚该事务，不得提交部分清理

### Requirement: 目录锁等待不得长期占用 task slot，取消必须释放容量。

#### Scenario: SC-FBP-003

- **GIVEN** task slot 已获取，local directory lock 被其他任务持有
- **WHEN** 当前任务等待目录锁期间取消或父任务取消
- **THEN** 等待 SHALL 可取消，task slot lease SHALL 在等待期间释放并在获锁后重新获取
- **AND** 取消后 SHALL NOT 消耗一个永久 slot token
- **AND** 取消诊断 SHALL 包含 local directory wait 原因

### Requirement: retry 必须保持 child 身份并正确串行化 agent enqueue。

#### Scenario: SC-FBP-004

- **GIVEN** 任务在 runtime binding 变化后重试，且同一 agent 有并发入队请求
- **WHEN** 创建 retry child 并执行 agent enqueue
- **THEN** retry SHALL 保持原 child 身份，agent enqueue SHALL 通过既有锁串行化且不重复创建 task
- **AND** 重试前后 task 数量增量 SHALL 为 1
- **AND** 锁失败或取消 SHALL NOT 留下半创建 child

### Requirement: terminal report 必须保留 claim/generation 围栏、非阻塞 health snapshot、#146 结构化恢复与上游 no_tool_calls_started 语义。

#### Scenario: SC-FBP-005

- **GIVEN** 同一 task 存在两个 generation 的 terminal report，health snapshot 暂不可用；另有含 #146 结构化 recovery 的失败报告和上游 no_tool_calls_started=true 的失败报告
- **WHEN** 队列投递两个终态、读取 health，并持久化后重新打开及重放恢复记录
- **THEN** 两个 generation SHALL 都能凭各自 claim tuple 投递，旧 generation SHALL NOT 覆盖新 generation
- **AND** health 读取失败 SHALL NOT 阻塞 terminal report 投递，store 中 SHALL 保留两个不同 claim tuple
- **AND** #146 结构化 recovery SHALL 在重启后保留，并经既有身份及双摘要校验；不得作为仅 HTTP 的报告重放，未完成恢复时记录 SHALL 保留
- **AND** 上游 no_tool_calls_started=true SHALL 经持久化和重启重放保持；新终态恢复组合测试归因 #146，并同时验证该字段与 recovery 不互相覆盖

### Requirement: 私有实时路由必须继续按 owner/session 隔离。

#### Scenario: SC-FBP-006

- **GIVEN** 两个用户拥有不同 private chat session，且监听 workspace/member 事件
- **WHEN** 一路发送 transcript/progress，另一路尝试订阅或接收
- **THEN** 私有事件 SHALL 只到达对应 session owner
- **AND** 跨 session 接收计数 SHALL 为 0
- **AND** 上游 wakeup/inbox/reference-filtered 事件 SHALL 仍按各自 scope 投递

### Requirement: workspace revocation 必须覆盖 presenter、socket 和 guest demotion。

#### Scenario: SC-FBP-007

- **GIVEN** 成员拥有 presenter invocation target、活跃 socket，且正在从 guest  demotion 路径撤销
- **WHEN** 执行共享 revokeMember
- **THEN** presenter target SHALL 被清理，socket SHALL 被断开，后续请求 SHALL 失去 workspace 权限
- **AND** 清理 SHALL 仅影响目标 workspace
- **AND** 其他 workspace 的 invocation target SHALL 保持不变

### Requirement: autopilot 同一 canonical maturity request 重放必须幂等并保留配额与项目聊天语义。

#### Scenario: SC-FBP-008

- **GIVEN** 同一 canonical maturity request 连续到达两次，项目启用 local-directory gate 和 project-chat reuse
- **WHEN** 执行 autopilot dispatch
- **THEN** 两次请求 SHALL 只创建一个 chat 和一个 task，metering SHALL 只结算一次
- **AND** 第二次请求 SHALL 复用首次 request-key 结果
- **AND** local-directory gate 与 private project 权限检查 SHALL 仍生效

### Requirement: Pi 清理采用上游自然退出期限，同时保留 fork Windows 输出隔离与预算。

#### Scenario: SC-FBP-009

- **GIVEN** Pi 自然退出后 stderr 仍被持有，存在活动工具、成功后台服务和 Windows named-pipe 输出
- **WHEN** 执行 Pi 结果收束与 cleanup
- **THEN** 活动工具 SHALL 在 stderr 期限后被回收，成功后台服务 SHALL 留存，拒绝 resume SHALL 返回可读诊断
- **AND** fork 重复的自然退出清理实现 SHALL 退役
- **AND** Linux SHALL 实际通过 cleanup 与 resume 测试，原生 Windows SHALL 实际通过 named-pipe 与 shared output budget 测试，两个环境 SHALL 验证同一最终候选；任一平台不可用时不得声称通过

### Requirement: 最终候选必须通过仓库既有前端与后端质量门，且不新增回归。

#### Scenario: SC-FBP-010

- **GIVEN** 依赖已按锁文件安装，隔离测试数据库已迁移，最终 merge commit 已生成
- **WHEN** 执行 pnpm test:scripts、pnpm typecheck、pnpm lint、pnpm test 和 Go race 测试
- **THEN** 全部命令 SHALL 退出 0，定向高风险测试 SHALL 有实际 pass 观测
- **AND** 新增回归 SHALL 为 0
- **AND** 任何既有失败 SHALL 在 fork 基线以同命令复现并记录，不得通过放宽断言消除

### Requirement: 讨论晋升必须遵循上游项目可见性和 Issue 数量配额变更，同时保留二开晋升事务契约。

#### Scenario: SC-FBP-011

- **GIVEN** 工作区成员请求晋升私有项目 Discussion；成员先无项目访问权，获得访问权成功晋升后再被撤销；上游已全局移除 Issue 数量配额
- **WHEN** 分别请求首次晋升、授权后的晋升及撤权后的同幂等键重放，并验证事务失败和无效选择
- **THEN** 无项目访问权时 SHALL 返回 project_not_found 且不产生新增 Issue 或幂等记录，获得访问权后 SHALL 可正常晋升
- **AND** 撤权后的重放 SHALL 再次检查项目可见性，拒绝访问且不新增 Issue 或幂等记录
- **AND** 晋升 SHALL 不复活上游已移除的 Issue 数量限额；工作区成员、活动会话和所选来源检查 SHALL 仍生效
- **AND** 相同请求重放 SHALL 复用结果，事务失败或非法选择 SHALL 不留下 Issue、关联记录或幂等预留

### Requirement: 附件草稿的私有可见性与 168h 清理仅作用于访客未绑定上传，成员未绑定上传保持上游工作区可见且不清理。

#### Scenario: SC-FBP-012

- **GIVEN** 工作区同时存在成员未绑定上传、访客未绑定草稿、携带来源快照上下文的附件、超过 168h 的成员未绑定行与访客未绑定行
- **WHEN** 另一成员读取上述行、执行草稿清理，并尝试将访客草稿设为头像
- **THEN** 成员未绑定行 SHALL 对工作区成员可读且 SHALL NOT 被 168h 清理；上传者成员记录已不存在的未绑定行 SHALL 保留并对工作区成员可读
- **AND** 访客未绑定草稿 SHALL 仍仅其上传者可见，并在严格超过 168h 后被删除记录与对象
- **AND** 访客草稿判定 SHALL 以执行时仍存在的访客成员记录为准；成员记录已不存在的行 SHALL NOT 被视为访客草稿
- **AND** 带来源快照上下文（source_context_id）的附件 SHALL NOT 被视为草稿，按既有上下文规则可见且永不清理
- **AND** 头像发布校验 SHALL 拒绝未绑定的访客草稿
- **AND** 清理的锁定与绑定竞态语义 SHALL 保持不变
