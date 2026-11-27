# Spec: migration-compatibility

> Change: 2026-11-24-upstream-sync-92a4e450f | Auto-generated Human View

## Requirements

### Requirement: fork 侧撞号迁移必须整体顺延并保持唯一版本、up/down 配对和并发索引清理注册。

#### Scenario: SC-MIG-001

- **GIVEN** fork 665–729 与上游 665–753 全部撞号，fork 该段共 65 个迁移；上游 747–753 是旧目标之后新增的原始版本
- **WHEN** 将 fork 该段整体顺延 +89 映射为 754–818，并更新文件名、版本引用、down 文件和 main.go cleanup map
- **THEN** 迁移目录 SHALL 保持数值前缀唯一，665–729 SHALL 不再存在 fork 副本，754–818 SHALL 与上游 665–753 连续且无空洞
- **AND** 每个 up 文件 SHALL 有同名同版本 down 文件
- **AND** 每个并发索引 up/down SHALL 在对应 cleanup map 注册
- **AND** main.go SHALL 同时保留上游新增 hook/condition 键和 fork 顺延后的键
- **AND** 旧目标 fork 映射 748/754/755、782、811–747 SHALL 分别重映射为 755/761/762、789、818–754；原上游版本包括 668 SHALL 不改号

### Requirement: issue_origin_type_check 必须保留双方全部合法枚举并拒绝非法值。

#### Scenario: SC-MIG-002

- **GIVEN** 合并后的 fork 755/761 约束为 11 值并集；隔离夹具分别含 project_chat 或 project_discussion issue、关联 comment 和 project_chat_session，另有兼容夹具；整个回退请求期间无并发业务写入
- **WHEN** 逐一写入 11 个合法 origin 和一个非法值；分别请求 818–754 全范围及 762、761、755 单版本回退，并在兼容夹具重新 up
- **THEN** 11 个合法值 SHALL 全部写入成功，非法值 SHALL 触发约束违反
- **AND** 约束 SHALL 包含且仅包含 autopilot、quick_create、lark_chat、slack_chat、agent_create、dingtalk_chat、wecom_chat、telegram_chat、project_chat、project_discussion、weixin_chat
- **AND** 请求范围内任何将恢复的旧约束不允许现存 origin 时，整个请求 SHALL 在首个 down SQL、hook、condition 或版本账本变更前拒绝；issue、comment、project_chat_session 和完整 schema_migrations 内容及 applied_at SHALL 保持不变
- **AND** 兼容数据下 fork 762 down SHALL 恢复 11 值 NOT VALID；761 down SHALL 恢复 11 值 validated；755 down SHALL 恢复不含 project_chat/project_discussion 的 9 值 validated；相应重新 up SHALL 不丢数据
- **AND** 818–754 请求遇 project_chat 或 project_discussion SHALL 分别拒绝，且顺延的 fork 789 项目会话表删除 SHALL NOT 执行
- **AND** 请求范围含 796 down 且任一项目存在多个 project_chat 包含 issue 时，整个请求 SHALL 在首个 down SQL、hook、condition 或版本账本变更前拒绝

### Requirement: 空隔离库必须能完成合并后全部迁移并支持 818–754 限定范围的 down/up 回环。

#### Scenario: SC-MIG-003

- **GIVEN** 本轮独立 PostgreSQL 数据库为空且不含与回退目标不兼容的 origin，未连接运行中业务库；整个回退请求期间无并发业务写入
- **WHEN** 执行合并后 migrate up 到 818，再仅按逆序执行 818–754 的 down 并重新 up
- **THEN** up 后 SHALL 记录最高版本 818 且 issue_origin_type_check 包含 11 个合法值
- **AND** 限定范围 down 后 SHALL 无 fork 754–818 的已应用记录，且上游 665–753 的已应用记录 SHALL 保留
- **AND** 二次 up SHALL 恢复最高版本 818 且无重复版本或约束丢失
- **AND** 该隔离库回环 SHALL NOT 被解释为多条 down 原子执行或实际业务库全范围回环安全

### Requirement: 已经安装 fork 665–729 的数据库必须通过隔离验证的账本修复升级，保留历史语义且不重跑非幂等 DDL；已部署库本轮不修改。

#### Scenario: SC-MIG-004

- **GIVEN** 隔离测试库已应用真实 BASE..FORK 全链并包含 project_chat/project_discussion 数据，账本含 fork 665–729；回退期间无并发业务写入
- **WHEN** 在相互独立且等价的 fork 夹具中分别证明朴素全量 +89 映射在原上游 668 失败，并按最小修复映射旧版本、标记原上游 668 superseded 后运行合并后完整 migrate up
- **THEN** 升级 SHALL 成功，旧 fork 对象和 project origin 数据 SHALL 保留，issue_origin_type_check SHALL 为 11 值且 convalidated=true
- **AND** 旧 fork 665–666、667–671、674–729 SHALL 按 +89 映射；旧 fork 672/673 SHALL 保留 applied_at 并加 legacy 前缀
- **AND** 原上游 668 SHALL 在修复账本中以 applied 记录跳过并标识为 superseded，新 fork 761/762 SHALL 重放并验证并集
- **AND** 对标记为 superseded 的 668 单独执行 down 时，project_chat 与 project_discussion SHALL 分别在首个 down 操作前被拒绝且完整数据、账本及 applied_at 不变；兼容数据 SHALL 恢复 9 值 NOT VALID；667 down SHALL 恢复不含 weixin_chat 的 8 值 validated，有 weixin_chat 时 SHALL 在请求开始前拒绝
- **AND** 第二次 up SHALL 无变更；验证 SHALL NOT 连接或修改已部署业务库的 schema_migrations
