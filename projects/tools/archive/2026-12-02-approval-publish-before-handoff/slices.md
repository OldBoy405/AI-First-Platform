# 2026-12-02-approval-publish-before-handoff 切片执行计划

## Dependency Graph Summary

```
S1（发布 helper + 两个汇合点 + 文字同步 + 测试）  ← 唯一切片，无外部依赖
```

**并行化说明**：
- 无并行组：改动集中在 `crctl.mjs` 的 `approveAndAdvance` / `approveWithGrant` 与同一批测试、文字，拆开会让红绿证据互相依赖。

## Slice Execution Plan

| # | 优先级 | 风险 | 预估工时 | 并行组 | TC 覆盖 | 实现目标 | 依赖 |
|---|--------|------|---------|--------|---------|---------|------|
| 1 | P0 | 🟡 Med | M | — | TC-AP-001, TC-AP-002, TC-AP-003, TC-AP-004, TC-AP-005, TC-AP-006, TC-AP-007 | `publishApprovalCommit()` + `approveAndAdvance` 末尾发布后发事件 + `approveWithGrant` 重放补发布 + README/push-progress/ARCHITECTURE/四个 approve Skill 文字 + `contract-scan` 断言 | 无 |

TC-AP-008（需求→设计实机联验）为 manual，依赖匹配的 Multica 候选，不在本切片内，留给 Gate 3 前的人工确认项。

## Rationale

### Slice 1: grant 审批先发布再交接（P0）
- **依赖关系**：fresh 与重放共用同一发布 helper，必须同切片落地，否则重放与 fresh 对「已发布」的判定会不一致。
- **风险分析**：改动位于审批提交之后、事件之前，不碰审批账本事务本身；风险来自既有图布局夹具现在需要 bare origin（已核对，仅 AIFI-69 B3 一处受影响并接入既有 `attachBareOrigin`）。
- **工作量估算**：M——约 60 行实现、1 个 helper 复用、6 个新增用例、7 处文字。
- **红绿**：TCAP001–004 在旧实现上失败、新实现上通过；TCAP005 是「无变化」守卫（旧/新实现均通过，防止误发布）。
