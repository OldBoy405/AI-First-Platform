# 2026-12-04-crctl-test-outbox-delivery 切片执行计划

## Dependency Graph Summary

```text
  [Slice 1: crctl-test-outbox (零依赖)]
  [Slice 2: controlled-shell-git-show-shapes (零依赖)]
```

**并行化说明**：
- 并行组 1：Slice 1 与 Slice 2 相互独立（`stdd dependency-graph` 无边、无环），本会话按 P0 顺序逐一执行 TDD（RED → GREEN → REFACTOR → 切片验证）。

## Slice Execution Plan

| # | 优先级 | 风险 | 预估工时 | 并行组 | TC 覆盖 | 实现目标 | 依赖 |
|---|--------|------|---------|--------|---------|---------|------|
| S1 | P0 | 🟡 Med | M | 组 1 | TC-TOB-001..006 (6/6) | `workspace-transactions.mjs#buildTestResponse`/`testCr` + `crctl.mjs#cmdTest` + `test-cr.test.mjs` | 无 |
| S2 | P0 | 🟢 Low | S | 组 1 | TC-CSS-001..002 (2/2) | `rules.json` + `controlled-shell/SKILL.md` + `CUSTOM.md` + `controlled-shell-rules.test.mjs` | 无 |

## Rationale

### Slice 1 (`S1`): `crctl-test-outbox`（P0，先行）
- **依赖关系**：无前置依赖；是解决 `code-implementation` 卡死的核心链路。
- **风险分析**：涉及 `testCr` 4 条返回路径与既有 VM 切片单测（`test-cr-read-memory.test.mjs`）兼容性，以及多轮去重与 `EMIT_FAILED` 审计行为，风险中等。
- **工作量估算**：2 个代码文件微调 + 5 个 CLI E2E 案例（`TCTOB001`–`TCTOB005`）+ 51 项回归验证，属于 M 粒度。

### Slice 2 (`S2`): `controlled-shell-git-show-shapes`（P0，独立）
- **依赖关系**：与 Slice 1 无依赖。
- **风险分析**：仅删除死规则 `trace.tests*`，保留 `--name-only --format=` 与 `test-report.md` 及 `callers: ["*"]`，跨仓与跨文件测试保护充分，风险低。
- **工作量估算**：1 条 JSON 规则删除 + 2 处文档同步 + 1 个单测文件更新，属于 S 粒度。
