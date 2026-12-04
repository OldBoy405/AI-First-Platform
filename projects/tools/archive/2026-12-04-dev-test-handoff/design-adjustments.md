# 设计调整汇总 — 2026-12-04-dev-test-handoff

- 本次变更无结构性设计偏离（`pending-adjustments.md` 无未决偏离）。
- **实现阶段确认事项**：`merge-fixture.mjs` 的 `dir-graph.yaml` 声明了两个 `role=code` 仓库（`tools`、`multica`），`compareTreeWith(purpose='g06')` 要求测试计划覆盖全部活跃代码仓才判定 `review-start=continue`。因此 `TCDTH001` 在测试计划中同时包含 `tools` 与 `multica` 两条命令，分别断言各自 `sourceRevision === HEAD` 且报告 `checkpoint` 后双仓提交均未改变。该细节与 `design.md` 及 `REQ-DTH-002` 一致，无需修订 Phase 2 规格。
- **范围确认**：`crctl` 运行时、`pipeline-templates/*.pipeline.json`（含 `code-core-v1` registry digest）与 Multica 业务代码均零改动。
