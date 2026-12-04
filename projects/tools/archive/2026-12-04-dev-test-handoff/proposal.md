# 修订 CR 开发阶段 implement-code → write-test-report 测试交接约定与轻量短链验证

<!-- source_hash: 3b8143d05ed6d904 -->
<!-- generated_at: 2026-12-04T23:50:00.246174 -->
<!-- canonical: canonical/proposals/2026-12-04-dev-test-handoff.yaml -->

## Why

在隔离 CR `CR-XRC-2026-001`（Multica `8cf853670` × Tools `49d49b3`，证据见 `%LOCALAPPDATA%\Temp\xroll-1204\joint-test-outbox-terminal-observation.json`）的开发阶段实测中，`write-dev-tasks` 拆出的 `TASK-04` 将本属 `write-test-report` 的正式 `crctl test` 交给实现者执行；同时 `implement-code` 在完成代码、`crctl task done` 与测试后未通过既有 `crctl checkpoint` 收尾，导致 KB CR 工作树遗留未提交变更（`review-loop.yml`、`tasks/_index.yml`、`traceability.yml`、`test-evidence/`、`test-report.md`）。Runner 准备下一节点 `write-test-report` 时因 `PIPELINE_CRCTL_UNAVAILABLE: workspace resource is dirty` 失败。同样，若 `write-test-report` 生成测试报告与证据后未通过 `crctl checkpoint` 保存，下一节点（PASS 进 `workspace-freshness`/`review-code` 或 BLOCK 回 `implement-code`）也会遭遇脏工作树阻塞。


## What Changes

- 修订 `skills/develop/write-dev-tasks/SKILL.md`：以正向交付约定明确 `plan.md` 定义验收命令、TASK 描述待交付的行为/测试/验收条件，正式测试执行与测试报告由 `write-test-report` 节点产出，不拆出执行 `crctl test`/产出正式测试报告的 TASK。
- 修订 `skills/develop/implement-code/SKILL.md`：以正向交付约定明确实现者完成代码、测试、`crctl task done` 登记与按需本地验证后，在最后一次改动（含回修轮次）完成时通过既有 `crctl checkpoint` 保存代码与任务索引，将确定的已提交代码版本与干净工作树交给报告节点。
- 修订 `skills/develop/write-test-report/SKILL.md`：以正向交付约定明确报告节点对交接版本按 `plan.md` 执行一次 `crctl test`、补齐报告分析段后通过既有 `crctl checkpoint` 保存测试证据；PASS 进入独立评审，BLOCK 带着已保存证据与干净工作树回修。
- 同步对齐 `agents/dev-agent.md` 中关于 `write-test-report` 与作者 run 发布职责的表述，消除与节点交接 `crctl checkpoint` 的语义冲突；按需同步现有合同测试白名单（如 `caller-contract.test.mjs`）。
- 复用现有隔离 Git 夹具（`merge-fixture.mjs`）新增 1 个轻量短链测试，验证 `task done → checkpoint → crctl test → checkpoint` 的 PASS 主链与 BLOCK 回修链。

### New Capabilities

- **dev-test-handoff**：CR 开发阶段拆任务、实现交付与正式测试报告之间的正向交接约定，以及基于既有隔离 Git 夹具的 PASS/BLOCK 短链验证。

### Modified Capabilities

- **workflow-routing**：明确 `implement-code` 与 `write-test-report` 节点结束时经既有 `crctl checkpoint` 保持工作树干净，使 Runner 与 `workspace-freshness`/`crctl next` 无阻断衔接。

## Success Criteria

- [ ] `skills/develop/write-dev-tasks/SKILL.md` 明确 `plan.md` 定义验收命令、TASK 描述待交付行为/测试与验收条件，且正式测试报告归属 `write-test-report` 节点。
- [ ] `skills/develop/implement-code/SKILL.md` 明确实现完成代码、测试、`crctl task done` 与按需本地验证后，在最后一次改动结束时调用既有 `crctl checkpoint` 交付确定的代码版本与任务索引。
- [ ] `skills/develop/write-test-report/SKILL.md` 明确对交接版本按 `plan.md` 执行一次 `crctl test`、补齐报告分析后调用既有 `crctl checkpoint` 保存证据（PASS 进评审，BLOCK 携带已保存证据回修）。
- [ ] `agents/dev-agent.md` 与上述节点交接约定一致，无相互冲突表述。
- [ ] 复用现有隔离 Git 夹具的轻量短链测试全部通过，实证：(1) `task done → checkpoint` 后各 worktree 均 `healthy`（报告节点可接手）；(2) `crctl test` 产出的 `test-report.md` 与 Outbox 事件 `sourceRevision` 等于实现交付的应用提交 SHA；(3) 报告节点 `checkpoint` 后各 worktree 均 `healthy` 且 `workspace-freshness --gate review-start` 返回 `continue`（下一节点可启动）；(4) 真实测试 `status=block` 经 `checkpoint` 保存后各 worktree `healthy` 且 `crctl next` 路由回 `implement-code`（走原有回修路径）。
- [ ] 既有检查全部通过且零退化：`lint-prompts.mjs`、`check-agents-contract.mjs`、`check-skill-matrix.mjs`、`caller-contract.test.mjs`、`contract-scan.test.mjs`、`pipeline-structure.test.mjs`、`pipeline-templates/emit-registry.test.mjs`（`code-core-v1` digest 未变）。

## Constraints

- 三份开发期 Skill 文案采用正向交付约定（谁负责、交付什么、何时完成），共用操作沿用已有技能说明，不复述 `crctl` 内部实现或重复兜底规则。
- 不修改 Multica 业务代码；若验证中发现确需改动 Multica 业务代码的断点，立即停止并向用户说明具体断点待确认。
- 不修改 `pipeline-templates/code-implementation.pipeline.json` 及其 `code-core-v1` registry digest，保持与 Multica 候选 `75e992c02` 兼容。
- 不改动 `crctl` 既有命令契约、状态机、门禁或测试证据 schema；除非短链验证暴露真实缺陷，否则不改 `crctl` 运行时代码。
- 验证保持轻量：复用现有隔离 Git 夹具覆盖核心 PASS/BLOCK 短链，不构建新的重型集成框架或重复演练整条 CR 生命周期。

## Non-Goals

- 不修改 Multica 服务端/daemon/Runner 业务代码。
- 不修改 `pipeline-templates/*.pipeline.json`、不新增或删除 Pipeline 节点、不改变 registry digest。
- 不重跑隔离 live CR 环境 `xroll-1204` 或修改其已有现场文件。
- 不设计重型多阶段 E2E 集成测试套件。

## Risks

- **dev-test-handoff**：Skill 文案新增 `crctl checkpoint` 引用可能触发既有静态扫描（`lint-prompts.mjs`、`caller-contract.test.mjs`、`contract-scan.test.mjs`、`check-agents-contract.mjs`）报错。（修改后直接运行既有静态检查与合同测试，按其白名单/契约要求精准对齐。）
- **workflow-routing**：`write-test-report` 保存证据的 `crctl checkpoint` 仅改动 KB 仓，若误触发非 KB 授权校验或改变代码仓 HEAD，会破坏 `sourceRevision` 一致性或导致 `workspace-freshness` 重放。（在短链测试中直接断言：报告节点 checkpoint 后全部 worktree 干净、代码仓 HEAD 与 `test-report.md`/Outbox 的 `sourceRevision` 一致，且 `workspace-freshness --gate review-start` 路由为 `continue`。）
