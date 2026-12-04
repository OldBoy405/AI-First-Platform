# Spec: workflow-routing

> Change: 2026-12-04-dev-test-handoff | Auto-generated Human View

## Requirements

### Requirement: 当 `write-test-report` 产出真实测试 `status=block` 并经既有 `crctl checkpoint` 保存测试证据与报告后，各仓工作树保持干净，且 `crctl next` 沿原有回修路径路由回 `implement-code`。

#### Scenario: SC-WFR-002

- **GIVEN** 基于既有隔离 Git 夹具的 `developing` 状态多仓 CR，实现节点已完成 `crctl task done` 与 `crctl checkpoint` 交付代码提交，且本次 `cr-test-plan/v1` 包含真实非零退出命令。
- **WHEN** 报告节点执行 `crctl test`（产出 `status=block`）并随后执行 `crctl checkpoint`，再查询各仓工作树状态与 `crctl next`。
- **THEN** `crctl test` 进程 SHALL 正常退出并写入 `status=block` 证据与 `test-status=block` Outbox 事件；报告节点 `crctl checkpoint` 后全部工作树 SHALL 为 `healthy`，且 `crctl next` SHALL 返回下一节点 `implement-code`。
- **AND** BLOCK 回修路径不引入新的状态机转换或新路由字段，完全沿用既有 `developing` 态 `test-report.status=block` → `implement-code` 判定。
