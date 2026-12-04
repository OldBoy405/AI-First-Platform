# Spec: controlled-shell-git-show-shapes

> Change: 2026-12-04-crctl-test-outbox-delivery | Auto-generated Human View

## Requirements

### Requirement: skills/shared/controlled-shell/rules.json 的 git[sub="show"].shapes 移除从未产出的 trace.tests* 放行规则，保留其余 4 种有效只读形状（review-annotations/*.yml、_backlog.yml/_history.yml/cr.md、--name-only --format= <40hex>、test-report.md）且 callers 与其余规则保持不变；同步更新 SKILL.md、CUSTOM.md 与 controlled-shell-rules.test.mjs。

#### Scenario: SC-CSS-001

- **GIVEN** 真实 skills/shared/controlled-shell/rules.json 的 git[sub="show"] 规则，按 crctl.mjs 与 gitguard 相同语义（args.join(' ') 整体正则匹配）求值
- **WHEN** 对保留的 4 种有效只读形状放行表（含账本式 KEY）执行匹配，并检查 show 条目结构与跨文件规则断言
- **THEN** 放行表中所有有效样本（--name-only --format= <40hex>、test-report.md、review-annotations/*.yml、_backlog.yml/_history.yml/cr.md）SHALL 全部放行，且 git[sub="show"].shapes 长度等于 4、callers 保持 ["*"]
- **AND** rules.json 中除 git[sub="show"].shapes 外的其余子命令、forbiddenFlags 与 protectedPaths SHALL 保持不变
- **AND** cr-id-format.test.mjs 与 pipeline-structure.test.mjs 中依赖 rules.json 的既有断言 SHALL 全部通过

#### Scenario: SC-CSS-002

- **GIVEN** 同 SC-CSS-001 的真实 rules.json，以及更新后的 skills/shared/controlled-shell/SKILL.md 与 CUSTOM.md
- **WHEN** 对包含全部 trace.tests* 变体（trace.tests、trace.tests.yml、trace.tests.yaml、trace.tests.json 及账本式 KEY 变体）与既有 11 种近似形状的拒绝表执行匹配，并核对文档说明
- **THEN** 拒绝表中的所有样本（含全部 trace.tests* 变体）SHALL 全部被拒绝
- **AND** skills/shared/controlled-shell/SKILL.md 的 show 表格行与 CUSTOM.md 的 CUSTOM-TODO-017 SHALL 同步声明为 4 种形状且不再将 trace.tests* 列为放行规则
