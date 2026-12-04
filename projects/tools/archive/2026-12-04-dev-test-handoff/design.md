# 修订 CR 开发阶段测试交接 - 技术设计

## Context

在隔离 CR `CR-XRC-2026-001`（Multica `8cf853670` × Tools `49d49b3`）中，`write-dev-tasks` 拆出的 `TASK-04` 将本属 `write-test-report` 的正式 `crctl test` 交给了实现者执行，且 `implement-code` 未通过 `crctl checkpoint` 保存工作树改动，导致 KB CR 工作树残留未提交产物，Runner 准备 `write-test-report` 节点时因 `PIPELINE_CRCTL_UNAVAILABLE: workspace resource is dirty` 中止。

经核查 `crctl.mjs`、`workspace-transactions.mjs`（`checkpointCr`、`testCr`、`compareTree(g06)`、`routeWorkspaceFreshness`）与 `emit-registry.mjs`：
- 既有 `crctl checkpoint` 已支持增量/幂等保存全部 active repo 变更，且仅修改 KB 仓时不触发非 KB 授权校验、也不移动代码仓 HEAD；
- 既有 `compareTree(purpose='g06')` 在计算 tree 等价时已显式排除 KB 账本仓，只比对代码仓 HEAD 与 `test-report.md` 记录的 `sourceRevision`；
- 既有 `code-implementation.pipeline.json` 的节点编排与 `reviewLoop`（`write-test-report` BLOCK 回 `implement-code`，`review-code` 前经 `workspace-freshness`）无需修改，且保持不变可避免 `code-core-v1` registry digest 漂移、直接兼容 Multica 候选 `75e992c02`。

## Decisions

### 1. 用 Skill 正向交付约定与既有 `crctl checkpoint` 闭合节点交接，不改 Pipeline 与 Multica

**方案**：
1. `skills/develop/write-dev-tasks/SKILL.md`：明确 `plan.md` 定义验收命令，TASK 描述待交付的行为、测试与验收条件；正式 `crctl test` 与测试报告归属 `write-test-report` 节点，不拆出运行 `crctl test` 或产出正式测试报告的 TASK。
2. `skills/develop/implement-code/SKILL.md`：明确实现者完成代码、测试、`crctl task done` 登记与按需本地验证后，在最后一次改动（含回修轮次）完成时通过既有 `push-progress` / `crctl checkpoint` 保存代码与任务索引，将确定的代码版本和干净工作树交付给 `write-test-report`。
3. `skills/develop/write-test-report/SKILL.md`：去掉对 `implement-code` 验证命令的阻塞依赖，改为对交接版本按 `plan.md` 执行一次 `crctl test`、在 `<!-- crctl:analysis-below -->` 下补齐报告分析后，通过既有 `push-progress` / `crctl checkpoint` 保存证据与报告（PASS 进入 `workspace-freshness` → `review-code`，BLOCK 带着已保存的证据与干净工作树回 `implement-code`）。
4. `agents/dev-agent.md`：微调「路由」与「独立评审合同」两处表述，明确作者在 `implement-code` 与 `write-test-report` 按 Skill 完成节点交接 checkpoint，而阶段终点（评审 PASS 后请求人类审批前）发布仍由独立 reviewer 完成一次，消除字面冲突。

**为什么**：最小完整修复，问题根因完全在 Tools 开发期 Skill 边界与节点交接缺少 checkpoint；无需改 `crctl` 深原语、无需改 `code-implementation.pipeline.json`（不破坏 `code-core-v1` digest），也无需改动 Multica 业务代码。

**备选方案及排除原因**：
- 在 `code-implementation.pipeline.json` 中重新加回独立 `push-progress` 节点：会改变 `code-core-v1` registry digest，破坏与 Multica 候选 `75e992c02` 的编译内嵌一致，且违反 CR-2026-066 收敛原则。
- 在 Multica Runner 放宽 `workspace resource is dirty` 校验：会掩盖跨节点未保存产物与多仓工作树漂移风险，且超出本轮 Tools 边界。

### 2. 复用既有隔离 Git 夹具验证 PASS/BLOCK 短链，不新建重型集成套件

**方案**：在 `skills/shared/crctl/scripts/test/test-cr.test.mjs` 末尾新增 2 个轻量端到端测试（`TCDTH001`、`TCDTH002`），复用 `merge-fixture.mjs` 构建两仓（KB + code）`developing` CR，同步更新 `gate-registry.json` 中 `test-cr.test.mjs` 的 `cases` 计数。

**为什么**：直接覆盖用户指定的短链 `task done → checkpoint → crctl test → checkpoint` 的三个核心观测点（工作树 `healthy`、代码仓 HEAD ≡ `sourceRevision`、`workspace-freshness --gate review-start` 返回 `continue`）以及 `status=block` 经 checkpoint 后 `crctl next` 回 `implement-code` 的原有回修路径，且天然纳入 `suite-gate`。

## Architecture

```text
write-dev-tasks (plan.md 定义 cmd-NN；TASK 描述行为/测试/验收条件)
   │
   ▼
implement-code (代码 + 测试 + crctl task done + 按需本地验证 → crctl checkpoint 保存代码与任务索引)
   │  [全部工作树 healthy；代码仓确定提交 SHA = H1]
   ▼
write-test-report (对交接版本执行一次 crctl test → 补齐分析 → crctl checkpoint 保存证据)
   │  [全部工作树 healthy；test-report.md 与 Outbox sourceRevision == H1]
   ├── status=pass  ──▶ workspace-freshness(review-start) == continue ──▶ review-code
   └── status=block ──▶ crctl next == implement-code (带着已保存证据回修)
```

## Risks / Trade-offs

| 风险 | 缓解措施 |
|------|----------|
| Skill/Agent 文案调整触发 `lint-prompts.mjs`、`caller-contract.test.mjs`、`contract-scan.test.mjs` 或 `check-agents-contract.mjs` 失败 | 改完即运行全部静态检查与合同测试，有冲突仅作精准对齐 |
| `write-test-report` 执行 `crctl checkpoint` 时误改代码仓或受限于非 KB 授权 | 短链测试同时校验：代码仓未变更时 `sourceSha`/HEAD 保持与实现交付提交一致，且 KB-only checkpoint 正常完成 |
