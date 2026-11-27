# Spec: upstream-sync

> Change: 2026-11-24-upstream-sync-92a4e450f | Auto-generated Human View

## Requirements

### Requirement: 以固定三向基线和双父 merge 整合上游，保留 fork 历史、用户未跟踪文件和授权边界。

#### Scenario: SC-USY-001

- **GIVEN** BASE=ff41e7a77010fcac63f9d1e7244161fe99b6b69e、FORK=fa5b28c38000a089e575b13cf1be83c6eb76b562、UPSTREAM=b5e6204b00dd2a0896f73d1f458052910fc25c48 已冻结；主 checkout 有未跟踪 NUL，旧 worktree C:/Users/GOBAO/Downloads/AI/multica-sync-upstream-2026-11-24-92a4e450f 保留未提交候选，其历史 HEAD 为 FORK、MERGE_HEAD 为已批准的旧目标 92a4e450fb5c7d1de40cd5656772f47a22c62096
- **WHEN** Gate 1/2 重审批准后在不同的独立 worktree 与同步分支执行 no-ff/no-commit merge，并在另获授权后完成单个 merge commit
- **THEN** 合并提交 SHALL 以 FORK 为第一父、UPSTREAM 为第二父，且 BASE SHALL 为二者共同祖先
- **AND** 旧目标 worktree 的未提交候选及其合并状态 SHALL 原样保留，不作为新目标候选；新候选开始前后 SHALL 比对旧候选的 HEAD、MERGE_HEAD、索引及未提交文件内容
- **AND** NUL SHALL 保持未跟踪且不入提交
- **AND** 本次变更 SHALL NOT push、部署、重启服务或修改已部署库的 schema_migrations

### Requirement: 共同修改路径和全部二开挂钩点必须按行为契约完成决策与验证。

#### Scenario: SC-USY-002

- **GIVEN** 旧批准目标后新增 32 个上游提交、561 个变更文件；完整窗口双方共同修改路径由 242 个增至 244 个，fork 侧 AIFIRST 挂钩点和准备提交 fa5b28c 的 CUSTOM-LEDGER.md 已冻结
- **WHEN** 更新并核对 gate2-decision-matrix.csv/.md，逐项重接合并后的调用链
- **THEN** 矩阵 SHALL 覆盖全部 244 个共同修改路径，每行 SHALL 含区域、风险、允许决策、验证方式和台账引用
- **AND** 每个 fork 独有挂钩点 SHALL 映射到合并后的真实行为或明确的退役理由
- **AND** 合并前 SHALL 在新候选 CUSTOM-LEDGER.md 的 #397 补记 packages/views/locales/ru/squads.json：它与原登记路径同属 d0a841ad0 的空 toolbar parity，非俄语翻译完成
- **AND** 功能重叠部分 SHALL 采用上游实现，不得以文件或标记数量替代行为验收

### Requirement: 生成物必须从合并后的真源重跑且不产生未提交漂移。

#### Scenario: SC-USY-003

- **GIVEN** SQL、schema 和治理真源已完成合并，仓库 sqlc 配置指向 server/pkg/db/generated
- **WHEN** 执行仓库现有 sqlc 生成命令并检查 generated 目录差异
- **THEN** 生成命令 SHALL 退出 0，且 server/pkg/db/generated SHALL 无生成后漂移
- **AND** 生成文件 SHALL NOT 被手工编辑来掩盖真源不一致
- **AND** 其他治理生成物 SHALL 从其既有生成器重跑并通过仓库检查

### Requirement: 同一最终候选必须形成可追溯的台账和同次验证证据。

#### Scenario: SC-USY-004

- **GIVEN** 候选工作树已完成定向回归与全量预跑，CUSTOM-LEDGER.md 已记录预跑结果，且 merge commit 已生成
- **WHEN** 在同一 merge commit 完整重跑 CP-1 至 CP-15 并归档 STDD 证据
- **THEN** 台账 SHALL 记录 BASE/FORK/UPSTREAM、迁移映射、挂钩决策、验证 run 和已知失败归因
- **AND** 所有检查 SHALL 引用同一最终候选，不得跨 run 拼接通过证据
- **AND** 新增回归 SHALL 为 0；既有失败 SHALL 按 fork 基线或环境原因逐项归因

### Requirement: 上游窗口涉及的 mobile 源码必须通过 mobile 独立质量门禁。

#### Scenario: SC-USY-005

- **GIVEN** 完整上游窗口修改 apps/mobile 的 85 个文件，旧目标为 82 个；mobile 依赖已按锁文件安装
- **WHEN** 在最终候选执行 mobile typecheck、lint 和 test
- **THEN** 三条命令 SHALL 全部退出 0，且输出 SHALL 包含实际任务或测试通过观测
- **AND** 不得用根前端排除 mobile 的结果替代 mobile 门禁
- **AND** native/device 视觉验证不在本次范围，未执行项 SHALL 在台账明确记录
