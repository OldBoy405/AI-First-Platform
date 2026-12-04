# 实现任务清单 — 2026-12-04-dev-test-handoff

## 切片与任务

- **S1（开发期 Skill / Agent 正向交付约定修订）**
  - [x] `write-dev-tasks/SKILL.md`: 明确 `plan.md` 负责验收命令、TASK 只描述待交付行为与测试、不拆出 `crctl test`/正式测试报告 TASK
  - [x] `implement-code/SKILL.md`: 本地按需验证 + 末次改动经既有 `crctl checkpoint` 交付确定版本（TC: `TC-DTH-001`）
  - [x] `write-test-report/SKILL.md`: 对交接版本执行一次 `crctl test`、补齐分析并经 `crctl checkpoint` 保存证据（PASS 进评审，BLOCK 回 `implement-code`）
  - [x] `agents/dev-agent.md` + `caller-contract.test.mjs`: 区分节点交接 `checkpoint` 与阶段终点发布，登记非可执行散文白名单
- **S2（轻量隔离 Git 夹具短链测试）**
  - [x] `test-cr.test.mjs` + `gate-registry.json`: 复用 `merge-fixture.mjs` 新增 `TCDTH001`（PASS 短链）与 `TCDTH002`（BLOCK 回修短链），更新注册基线 `37 → 39`（TC: `TC-DTH-002`, `TC-DTH-003`, `TC-DTH-004`）
