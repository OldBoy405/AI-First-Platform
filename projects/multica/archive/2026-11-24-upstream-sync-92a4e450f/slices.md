# 上游同步切片执行计划

目标 `b5e6204b00dd2a0896f73d1f458052910fc25c48`；旧 change ID 不变。先完成整体对齐和 Gate 重审，再以本计划的 SC→TC→CP 映射开展 BUILD。

## Dependency Graph Summary

CLI 的 capability 图包含 `upstream-sync`、`migration-compatibility`、`fork-behavior-preservation` 三个零入度节点，无边、无环。实际执行仍受共享候选树、迁移顺序、生成物和最终双父提交约束：

```text
固定 FORK 另建 b5e6204b0 worktree / branch，保留旧候选全部工作
  └─ merge 前最小补台账 #397（ru/squads.json toolbar）
      └─ no-commit merge → 1 迁移目录和注册
          ├─ 2 origin 约束、回退与既有库升级
          ├─ 3 授权、teardown、slot、retry、Trae 和 Hermes steer
          ├─ 4 terminal / #146 recovery、chat owner 隐私、撤销
          ├─ 5 autopilot 幂等
          └─ 6 Pi 双平台
              └─ 7 生成物和 244 路径核账预检
                  └─ 8 全量及 mobile 预跑
                      └─ 单独授权 merge commit
                          └─ 9 双父契约与同一提交 CP-1–CP-16
```

切片 2–6 的行为域可并行研究，但共用合并索引、源码和测试环境，默认串行写入与验证；不可把不同工作树或不同提交的结果拼成最终证据。新候选从 `fa5b28c38000a089e575b13cf1be83c6eb76b562` 创建 `../multica-sync-upstream-2026-11-24-b5e6204b0`、`sync/upstream-2026-11-24-b5e6204b0`；保留原 `92a4e450f` 工作树、分支和全部未提交工作，仅人工核对复用，不盲目套补丁。最终提交授权不是本计划授予的权限。

## Slice Execution Plan

| # | 优先级 | 风险 | 工作量 | 并行组 | TC 覆盖 | 实现目标 | 依赖 |
|---|---|---|---|---|---|---|---|
| 1 | P0 | 高 | L | — | TC-MIG-001 | merge 前最小补 #397：`ru/squads.json` 空 `toolbar` parity 源自 `d0a841ad0`；创建独立候选并核对 HEAD/MERGE_HEAD；fork 665–729 +89→754–818，保留上游 665–753，核对配对及注册 | 新目标 Gate 确认、无副作用前置检查 |
| 2 | P0 | 高 | L | — | TC-MIG-002、TC-MIG-003、TC-MIG-004 | 11 值 origin、整请求拒绝、空隔离库 818–754 回环、真实 fork 独立夹具升级及上游 668 superseded 回退；761/762 重放 | 1、可证明隔离的数据库 |
| 3 | P0 | 高 | L | — | TC-FBP-001、TC-FBP-002 | 上游 wakeup 与 fork admission 重接；事务 teardown、slot/retry 锁；Trae 仅无工具调用重试、Hermes issue/chat steer | 1 |
| 4 | P0 | 高 | L | — | TC-FBP-003、TC-FBP-004、TC-FBP-009 | terminal generation/claim 与 #146 recovery、health 并存；chat owner 和实时隐私、workspace revocation 与 guest demotion；附件草稿私有与 168h 清理收窄为访客上传（SC-FBP-012，用户 2026-11-25 裁定） | 1 |
| 5 | P0 | 高 | L | — | TC-FBP-005、TC-FBP-008 | autopilot request 重放、metering 与 project-chat reuse；讨论晋升的私有项目授权重检、幂等和事务零残留，不复活上游已移除的 Issue 数量限额 | 1 |
| 6 | P0 | 高 | L | — | TC-FBP-006 | 上游 Pi 清理与 fork Windows 输出预算，新增双平台真实执行检查 | 1、同候选 Linux/Windows Go |
| 7 | P0 | 高 | L | — | TC-USY-002 | 核对全部 244 路径与挂钩，特别是 95 条新增窗口改动和两条新交集、#146 测试归属；按合并后 sqlc 配置从 migration、开源/EE 查询真源生成并核对全部输出漂移 | 1–6、生成器可离线运行 |
| 8 | P0 | 高 | L | — | TC-USY-003、TC-FBP-007 | 先执行根与 mobile 预跑并对账，最终提交后执行独立质量门禁 | 7、完整锁定依赖、隔离库、另行授权提交 |
| 9 | P0 | 高 | M | — | TC-USY-001 | 双父、矩阵、NUL 和台账契约；同一最终提交完整重跑 CP-1–CP-16 | 7–8 预跑、另行授权提交 |

## Rationale

- 按 CLI 图能力均零入度；图未描述实际提交/测试资源依赖，故以上另列真实执行顺序。各切片 TC 为测试方案的唯一分配，共 16 项；CP-1–CP-16 均只在同一最终双父提交后作为最终证据。
- 评分基线 1；按场景数超过 5 和跨模块各加 1，`fork-behavior-preservation` 为 3，`migration-compatibility` 与 `upstream-sync` 各为 2；本次无匹配的 verified/settled Go 经验。表中的高风险另反映实际数据安全、授权隔离和大窗口合并影响，不伪称经验库评分。
- 迁移先行以固定版本和运行器契约；业务切片按链路划分，避免以文本冲突解决数量代替行为验收。生成及全量门禁依赖各链路完成。
- L 表示涉及三项以上测试或超过三个文件；M 表示多项协调但局部产物。时间估算不等于通过结果。
- 每个实现切片须先建立失败回归，再实现并验证新增测试和已有回归；诊断切片允许零新增测试但须有真实完整 TC 证据。每项完成时通过 `stdd state --complete-slice` 登记，不提前标记。
- 空库回环仅限隔离库 818–754，保留上游 665–753；任何回退期间不得有并发业务写入，现存业务库不参与。缺少隔离库、依赖或双平台时记录阻塞，不安装、不联网、不跳过。
- 提交前只报告 HEAD/MERGE_HEAD、矩阵、定向测试和门禁预跑；用户单独授权提交后，最终契约与 16 项 CP 才能在同一提交取得证据。Gate 3 仍需用户确认。不 push、不部署、不重启、不改生产账本、不动 NUL。
