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

### Requirement: 放宽不得放宽到近似形状：简写 sha、rev 或分支名、路径穿越、非批准文件、后缀松弛、大小写或长度不合法的 KEY 一律拒绝。

#### Scenario: SC-002

- **GIVEN** 同 SC-CSS-001 的匹配方式与真实 `rules.json`
- **WHEN** 对拒绝表中每个参数组合做匹配
- **THEN** SHALL 每个都不被任何 show 形状放行
- **AND** 拒绝表为 11 种：`HEAD:…/_backlog.yml`；7 位简写 sha；`_backlog.yml/../_history.yml` 路径穿越；`CR-2026-002/prd.md`；`trace.tests.exe`；`test-report.md/../cr.md` 路径穿越；`approval.yml`；`package.json`；`_backlog.yml_extra`；小写 KEY `CR-fs-2026-003`；9 位 KEY `CR-ABCDEFGHI-2026-003`

### Requirement: 本 change 对 `rules.json` 的修改范围只有 `git[sub=show].shapes`，不改 callers、其他子命令、 forbiddenFlags、protectedPaths。

#### Scenario: SC-003

- **GIVEN** 改前（HEAD）与改后的 `rules.json`
- **WHEN** 对两个版本做逐字段比较（把 `git[sub=show].shapes` 排除在外）
- **THEN** SHALL 其余全部相同
- **AND** `git[sub=show].shapes` 相对改前只移除 trace.tests* 放行项，其他四条逐字保留

### Requirement: 文档与规则一致：`controlled-shell/SKILL.md` 的 `show` 说明列出 4 种形状；CUSTOM-TODO-017 的描述与 rules.json 相符， 并说明 Multica gitguard 强制检查 `callers`，此条目保持 `["*"]`。

#### Scenario: SC-005

- **GIVEN** 改后的 SKILL.md、CUSTOM.md 与 rules.json
- **WHEN** 人工逐条对照 `show` 的形状清单与 TODO-017 的描述
- **THEN** SHALL 清单与描述和 rules.json 逐条一致，且不含相互矛盾的说法

## 历史验收

旧六项 Multica 测试（REQ-CSS-004 / SC-004）仅适用于 2026-11-15 归档。配套使用含 `416a3d9b9` 的 Multica 版本；本次未重跑双仓联验。
