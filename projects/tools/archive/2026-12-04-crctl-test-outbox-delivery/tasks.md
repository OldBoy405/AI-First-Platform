# 2026-12-04-crctl-test-outbox-delivery 任务清单

## 1. Slice 1 — crctl-test-outbox（P0）

- [x] 1.1 RED：在 `skills/shared/crctl/scripts/test/test-cr.test.mjs` 新增 `TCTOB001`–`TCTOB005` 测试案例并确认改造前失败
- [x] 1.2 GREEN：在 `skills/shared/crctl/scripts/lib/workspace-transactions.mjs` 的 `buildTestResponse` 及 `testCr` 4 处调用透传 `inputDigest`（保持 `testCr` 签名与尾部不变）
- [x] 1.3 GREEN：在 `skills/shared/crctl/scripts/crctl.mjs#cmdTest` 调用 `emitOutboxEventOnce(dataWs, ...)` 发射 `event_kind="review"` / `stage="test"` 事件并返回 `{ ...result, outbox }`
- [x] 1.4 REFACTOR & VERIFY：运行 `TCTOB001`–`TCTOB005` 与 `test-cr-read-memory.test.mjs` + `test-cr.test.mjs`（51/51），登记 Slice S1 完成证据

## 2. Slice 2 — controlled-shell-git-show-shapes（P0）

- [x] 2.1 RED：更新 `skills/shared/crctl/scripts/test/controlled-shell-rules.test.mjs`（`trace.tests*` 移入 `DENY`、断言 `shapes.length === 4` 与 `SKILL.md`/`CUSTOM.md` 同步）并确认修改前失败
- [x] 2.2 GREEN：从 `skills/shared/controlled-shell/rules.json` 移除 `trace.tests*` 规则（保留其余 4 条与 `callers: ["*"]`），同步更新 `skills/shared/controlled-shell/SKILL.md` 与 `CUSTOM.md#CUSTOM-TODO-017`
- [x] 2.3 VERIFY：运行 `controlled-shell-rules.test.mjs`、`cr-id-format.test.mjs`、`pipeline-structure.test.mjs`（43/43），登记 Slice S2 完成证据

## 3. Part C 质量验证与收口

- [x] 3.1 C1 三路并行评审（`code` / `test_config` / `docs_skills`）并处置审查意见
- [x] 3.2 C3 Diff 审查与前移 lint/typecheck（`lint-prompts.mjs`、`check-agents-contract.mjs`、`check-skill-matrix.mjs`）
- [x] 3.3 形成专用工作树 `1204-1` 本地业务候选提交，运行 `stdd agent verify --candidate <SHA> --run <run-id> --dry-run` 预检
- [x] 3.4 C2 执行 `quality.test` 一次正式全量及 `stdd agent verify` + `stdd ci check-failures` 同次 run 证据采集
- [x] 3.5 C4–C7 失败模式检查、经验库更新、`design-adjustments.md`、`test-report.md`、`phase-context.md` 与 Gate 3 预览
