# crctl test 补齐 outbox 测试事实事件并清理死白名单规则

<!-- source_hash: 686f715ee5415c1b -->
<!-- generated_at: 2026-12-04T18:49:24.942961 -->
<!-- canonical: canonical/proposals/2026-12-04-crctl-test-outbox-delivery.yaml -->

## Why

在 Multica ce3aa7885 × Tools 8c07e834 的干净双仓隔离联验中，CR 在 code-implementation
阶段正常完成了测试执行与 test-report.md / traceability.yml / review-loop.yml / 日志的原子发布，
但流水线随后卡在 write-test-report 等待 review_evidence / test_facts（服务端 stage=test 事件为 0）。

核实后的 Tools 侧根因有两点：
1. 多仓模式下 CR 分支工作区事件统一通过 {installRoot}/.crctl/outbox/*.json 投递；
   crctl 除 test 外均发送 outbox 事件，唯独 crctl test 完成写入后未发送测试事实事件。
2. Multica 侧已就绪消费 event_kind="review"、stage="test" 的 outbox 事件（gate_projection
   的 factsOnly 合并与 runner_code 的 codeTestFacts 校验），并将移除历史 commit-scan 查找
   不存在文件 trace.tests* 的假契约兜底；Tools 侧 controlled-shell/rules.json 及文档测试中
   对应 trace.tests* 的死白名单规则需同步清理。


## What Changes

- crctl test 完成测试结果发布后，向 {installRoot}/.crctl/outbox/ 发送一条 event_kind="review"、stage="test" 的测试事实事件，携带确定性 pending: 前缀去重键及与现有 Multica 消费端对齐的测试结论与命令结果（直接取内存结果，不二次解析产物文件，不自动 git commit，不引入 trace.tests* 文件）。
- 保证同一输入的幂等重放复用已有 outbox 事件而不重复落盘，且第 2 轮及以上自修复生成互不冲突的确定性去重键；outbox 写失败保持不阻塞主命令结果、只记审计。
- 从 controlled-shell/rules.json 移除不存在的 trace.tests* show 放行形状，并同步更新 controlled-shell/SKILL.md、CUSTOM.md（CUSTOM-TODO-017）与 controlled-shell-rules.test.mjs（将 trace.tests* 移入拒绝表）；保留 --name-only --format= <40hex>（Multica pkg/gitguard 真实规则测试直接依赖）与 test-report.md（真实 CR 产物且兼容 Multica crevents_test.go 白名单断言）。
- 补充自动化测试覆盖 crctl test 的 pass、block、同输入幂等重放、第 2 轮自修复 4 种场景的 outbox 事件内容、去重键与去重行为，以及 trace.tests* 白名单拒绝断言。

### New Capabilities

- **crctl-test-outbox**：crctl test 完成后经既定 outbox 单通道投递 stage=test 测试事实事件，具备跨轮次区分、同输入幂等及不污染 projected_commit 的确定性键。

### Modified Capabilities

- **controlled-shell-git-show-shapes**：移除从未由 Tools 产出的 trace.tests* 死白名单规则并同步文档与正反例测试。

## Success Criteria

- [ ] crctl test 执行 pass 场景后，在 {installRoot}/.crctl/outbox/ 产出 1 条 event_kind="review" 事件：commit_sha 为 pending:test:1:<inputDigest前16位>，payload 包含 cr-id、stage="test"、attempt=1、test-status="pass" 及与内存执行结果一致的 commands[]（commandDigest、exitCode、timedOut、sourceRevision），且未创建 git commit 或 trace.tests* 文件。
- [ ] crctl test 执行 block 场景（非零退出或超时）后，命令退出码仍为 0，在 outbox 产出 1 条 event_kind="review" 事件且 payload 中 test-status="block"，commands[] 如实记录各命令 exitCode 与 timedOut。
- [ ] 相同 inputDigest 幂等重放 crctl test（changed=false）时，outbox 中不新增第二条重复事件文件，事件内容与去重键保持不变。
- [ ] 第 1 轮 block 后代码或结果变化触发第 2 轮自修复（attempt=2）时，outbox 新增 1 条独立事件文件，其 commit_sha（pending:test:2:<新inputDigest前16位>）与第 1 轮不同且 payload.attempt=2、test-status 反映第 2 轮结果。
- [ ] crctl test 前置失败或启动失败（零 authority 写入）时，不产生任何测试 outbox 事件；outbox 写失败（如故障注入）只记审计、不阻断 crctl test 主结果。
- [ ] skills/shared/controlled-shell/rules.json 不再包含 trace.tests* 放行规则，同时保留 --name-only --format= <40hex> 及既有有效 show 形状；controlled-shell/SKILL.md、CUSTOM.md（CUSTOM-TODO-017）与 controlled-shell-rules.test.mjs 全部同步，且 trace.tests* 四种后缀均被 rules.json 拒绝。
- [ ] 受影响单测（test-cr.test.mjs、test-cr-read-memory.test.mjs、controlled-shell-rules.test.mjs 及全量套件）全部通过，且产出干净的 Tools 候选变更。

## Constraints

- 仅修改 Tools 仓库（独立 STDD change，不并入 2026-11-30-cr-controlled-registration 或 2026-12-04-run-ownership-boundary），不修改 Multica 仓库及既有隔离现场。
- 复用既有 outbox 投递通道、pending: 占位 SHA 跨语言约定及 event_kind="review" 契约；不新增事件类型、账本文件或自动 git commit 行为。
- 事件载荷必须直接来自本次测试的内存结果，不二次解析已落盘的 test-report.md 或 traceability.yml；载荷字段与既有 Multica 服务端消费契约保持一致。
- 测试命令执行失败（业务 block）仍按既有语义退出码为 0 并上报 test-status="block"；前置校验或技术故障（无结果落盘）不得发出测试 outbox 事件。
- 同一输入幂等重放不得产生重复 outbox 文件；新一轮自修复（attempt 递增或输入变化）必须产生可与历史轮次区分的新去重键，且不得被唯一键吞掉，也不得写入可投影的普通 commit SHA。
- 白名单清理不得破坏其他仍在使用的调用方或跨仓测试：--name-only --format= <40hex> 已核实被 Multica pkg/gitguard 真实规则测试依赖，必须保留。
- 以正常使用下的遗漏与重放为边界，不增加对抗性防篡改机制或冗余校验。

## Non-Goals

- 修改 Multica 仓库代码或测试（包括 daemon commit-scan 清理与 governance 跨边界契约测试，已在 Multica 侧独立实施）。
- 改动原隔离现场（xrow-1204、multica-cr-joint-ce3aa7885.7hK40vpx）或 multica-run-ownership worktree。
- 让 crctl test 自动执行 git commit、新增 trace.tests* 副本文件或新增事件类型。
- 修改 crctl 的 outbox 通用投递协议、多仓提交扫描机制或任何门禁/授权模型。
- 在本 change 内执行跨仓联验重跑或修改已归档 STDD 产物。

## Risks

- **crctl-test-outbox**：outbox 载荷字段名或类型与 Multica 现有 applyReview / codeTestFacts 消费契约存在细微偏差（例如 stage、test-status、commands[] 字段），导致联验仍无法解除 test_facts 等待。（逐字段对照 Multica 消费结构体（reviewEventPayload、codeTestFacts、codeTestFactCommand）固化字段名与值域，并在单测中断言完整 JSON 形状。）
- **crctl-test-outbox**：同一输入重放产生重复 outbox 文件，或第 2 轮自修复复用相同去重键导致服务端 ON CONFLICT 静默吞掉新轮次结果。（使用包含 attempt 与 inputDigest 前缀的确定性 pending: 键，并复用既有等价事件去重发射语义；用单测覆盖幂等重放与第 2 轮自修复。）
- **crctl-test-outbox**：改动测试事务函数签名或响应结构破坏既有内存沙箱单测（如 test-cr-read-memory.test.mjs）。（保持既有测试事务公共接口与内存单测兼容，并运行受影响及全量套件验证。）
- **controlled-shell-git-show-shapes**：误删仍被 Multica 测试依赖的 show 形状（如 --name-only --format= 或仍在断言中的 test-report.md），导致跨仓回归失败。（核实调用方后保留 --name-only --format= 与 test-report.md，仅删除确认无调用方且从未产出的 trace.tests*。）
