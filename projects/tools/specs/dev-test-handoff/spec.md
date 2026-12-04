# Spec: dev-test-handoff

> Change: 2026-12-04-dev-test-handoff | Auto-generated Human View

## Requirements

### Requirement: CR 开发期拆任务、实现与测试报告三份 Skill 采用正向交付约定：拆任务节点由 plan 定义验收命令、TASK 描述待交付行为与测试；实现节点交付经 checkpoint 保存的确定代码版本与任务索引；测试报告节点对该交接版本执行一次 crctl test、补齐分析后经 checkpoint 保存证据。

#### Scenario: SC-DTH-001

- **GIVEN** `skills/develop/write-dev-tasks/SKILL.md`、`skills/develop/implement-code/SKILL.md`、`skills/develop/write-test-report/SKILL.md` 与 `agents/dev-agent.md` 已按正向交付约定更新。
- **WHEN** 执行静态提示词与合同校验脚本（`lint-prompts.mjs`、`check-agents-contract.mjs`、`check-skill-matrix.mjs`、`caller-contract.test.mjs`、`contract-scan.test.mjs`、`pipeline-structure.test.mjs`、`emit-registry.test.mjs`）。
- **THEN** 三份 Skill 与 `dev-agent.md` 的正向职责边界一致，且所有静态/合同/registry 校验 SHALL 全部通过且 `code-core-v1` digest 保持不变。
- **AND** `write-dev-tasks` 明确 `plan.md` 定义验收命令、TASK 描述行为/测试与验收条件，正式测试报告归属 `write-test-report`。
- **AND** `implement-code` 明确完成代码、测试、`crctl task done` 与按需本地验证后，在最后一次改动结束时通过既有 `crctl checkpoint` 交付代码与任务索引。
- **AND** `write-test-report` 明确对交接版本按 `plan.md` 执行一次 `crctl test`、补齐分析后通过既有 `crctl checkpoint` 保存证据（PASS 进评审，BLOCK 携带已保存证据回修）。

### Requirement: 隔离 Git 夹具上运行短链 `task done → checkpoint → crctl test → checkpoint`（PASS 主链）时，实现交付的应用提交 SHA 必须与正式测试 `sourceRevision` 严格一致，且测试报告与证据经 checkpoint 保存后下游独立评审前闸门可无阻断衔接。

#### Scenario: SC-DTH-002

- **GIVEN** 基于既有隔离 Git 夹具初始化 `developing` 状态的多仓 CR（knowledge-base + code 仓），并创建 1 条 pending TASK 与 1 份通过的 `cr-test-plan/v1` 临时计划。
- **WHEN** 依次执行 `crctl task done` → 实现节点 `crctl checkpoint` → 报告节点 `crctl test` → 报告节点 `crctl checkpoint`，随后检查 `crctl workspace inspect` 与 `crctl workspace freshness --gate review-start`。
- **THEN** 实现节点 `checkpoint` 后全部工作树 SHALL 为 `healthy`；`test-report.md` 与 Outbox 事件的 `sourceRevision` SHALL 等于实现节点交付的代码仓 HEAD；报告节点 `checkpoint` 后全部工作树 SHALL 为 `healthy` 且 `workspace-freshness --gate review-start` SHALL 返回 `route=continue`。
- **AND** 报告节点的 `crctl checkpoint` 仅发布 KB 变更，代码仓 HEAD 与代码仓远端 ref SHALL 保持与实现交接提交一致。
- **AND** Outbox 中 SHALL 产出 `stage=test`、`test-status=pass` 的事件，且包含匹配的 `sourceRevision`。
