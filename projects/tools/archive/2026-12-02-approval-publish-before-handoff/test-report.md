# 测试报告：2026-12-02-approval-publish-before-handoff

## 结论
- 切片：1/1 完成。验收项处置 8/8：7 项自动通过，1 项批准延期，0 项失败。
- 固定候选 `8c07e834770630a672a6f12d518547fac98016b8` 的正式取证 run：`08f2408e-919b-4cb2-8989-276d8d4b1950`。候选预检通过，17 个项目输入均由该提交承载；`stdd agent verify` 与同 run 的 `stdd ci check-failures` 均成功。
- 历史 run `207e23d1-06d5-42ee-b605-29b99e19d074` 未声明候选，两份测试文件的混合行尾使原始摘要不能由 Git 存储或检出结果复现，故无法绑定。保留历史证据，待 Gate 3 重签后用新 run 绑定原业务提交；更早的 run `b6b661eb-e6f0-4f29-934c-ed74d708ec6e` 亦不用于本次验收。

## 红绿
| 用例 | 旧实现 | 新实现 |
|------|--------|--------|
| TCAP001（TC-AP-001）发布先于事件 | 失败 | 通过 |
| TCAP002（TC-AP-002）origin 不可达保留审批与 grant、recovery 同命令 | 失败 | 通过 |
| TCAP003（TC-AP-003）recovery 补发布并补一条事件；再重放无副作用 | 失败 | 通过 |
| TCAP004（TC-AP-004）远端分叉/领先拒绝，不覆盖 | 失败 | 通过 |
| TCAP005（TC-AP-005）单仓/TTY/驳回不发布 | 通过（无变化守卫） | 通过 |
| TCAP006（TC-AP-006）文字合同 | — | 通过 |

## 回归
- `crctl.test.mjs` 318 通过；`contract-scan.test.mjs` 通过；`checkpoint-tx.test.mjs` 32、`approve-snapshot-memory.test.mjs` 10 通过。
- 既有用例受影响 1 处：AIFI-69 B3（图布局 grant 审批，现需 origin），接入既有 `attachBareOrigin`，其余图布局 approve 用例未受影响。
- 全量 suite-gate（TC-AP-007）：设置 `AIFI45_ISOLATION_PROFILE=1500:1500`、`AIFI45_ISOLATION_AGENT=1501:1501`（WSL 真实受限身份，同 CI）后 verdict=pass。未设置时 `isolation 需要真实受限身份` 失败（环境前置，与本改动无关）。
- 中途一次 suite-gate 的 `caller-09` 失败（README/push-progress 文字里的字面 `crctl approve` 缺 `--workspace`），已改文字，复跑通过。

## 失败模式检查（C4）
- (a)(d)(f)(g)(j)(l) 通过；(k) 少于 2 个 capability 跳过。
- TC-AP-008 已批准延期，未执行、未记为通过。待有匹配的 Multica 候选与隔离环境时，补验审批提交已发布、跨一个对账周期后仍为 `requirement-approved`、设计期可由正式入口启动。

## 过程偏差与未做项
1. **C1 三路并行技术评审未执行**：本次调用约束 agents=0，主会话做了 diff 自审；用户采纳不补独立评审的建议。
2. 代码结构 delta 已生成；经验库仅浏览，无匹配项落地。
3. 已知边界（design 已记录）：reject 回退与 TTY 审批不发布；发布后、事件前进程崩溃时，重放因远端已持有该提交而不补事件。
