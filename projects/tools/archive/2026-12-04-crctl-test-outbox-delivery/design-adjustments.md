# 设计调整说明 — 2026-12-04-crctl-test-outbox-delivery

> 变更阶段：Phase 3 (BUILD)
> 结论：**无架构、接口或受审行为偏离**；以下均为 C1 三路评审与 C2 全量执行过程中发现并立即闭环的同步与文档/测试卫生调整，最终全部收敛于候选提交 `49d49b339d8326bed110ed2cd8f1c3d35238a24b`。

| # | 发现来源 | 调整文件与位置 | 原始记录/状态 | 实际调整 | 影响评估 |
|---|---|---|---|---|---|
| 1 | C1 (`code` + `test_config`) | `skills/shared/crctl/scripts/test/gate-registry.json:153` | `manifest.cases["test-cr.test.mjs"]` 为 `31` | 同步为 `37`（32 条既有 + 5 条 `TCTOB001`–`TCTOB005`） | 恢复 `suite-gate.mjs` 对新增测试的基线防回退保护；`design.md` §4 已规划 |
| 2 | C1 (`code` + `docs_skills`) | `skills/shared/controlled-shell/SKILL.md:9` | 头部仍为 `**版本**: v0.3.0` | 同步为 `**版本**: v0.3.1`，与历史记录表 `v0.3.1` 一致 | 纯文档头同步，无行为影响 |
| 3 | C1 (`docs_skills`) | `skills/shared/crctl/scripts/test/controlled-shell-rules.test.mjs:3-5` | 顶部背景注释仍提及 `trace.tests[.yml\|.yaml\|.json]` 读取背景 | 更新为 `2026-12-04-crctl-test-outbox-delivery` 清理死规则后的准确说明 | 纯注释同步 |
| 4 | C1 (`test_config`) | `test-plan.md` §6 `inputs` | 原 13 个 `project` 输入未含测试夹具/被切片辅助模块 | 在 Gate 2 允许的仅增补 `inputs` 范围内补齐 `durable-tx.mjs`、`merge-fixture.mjs`、`grant-fixture.mjs`、`assertion-sources.mjs`（共 17 个）；另记录 §1.3 叙述笔误（`cr-id-format.test.mjs` 实际 5 项非 6 项、`pipeline-structure.test.mjs` 实际 36 项非 35 项，以真实 `CP-CSS-001` 的 `# tests 43` 为准） | `stdd gate status` 保持 Gate 2 `confirmed` |
| 5 | C2 首次 `suite-gate` | `skills/shared/crctl/scripts/test/test-cr.test.mjs:810` | 注释含裸 `crctl test`（无 `--workspace`），触发 `caller-contract.test.mjs#caller-09` 报错 | 注释改写为 `testCr outbox 测试事实事件上报`，并沉淀为 `EXP-2026-0011` | `caller-contract.test.mjs` 17/17 恢复通过 |
