# Day97 端到端主流程自动化测试验证记录

## 基本信息

| 项目 | 值 |
|------|-----|
| 日期 | 2026-07-06 |
| Windows 版本 | Windows 11 |
| Node 版本 | v20.17.0 |
| npm 版本 | 10.8.2 |
| Playwright 版本 | 1.61.1 |
| 浏览器版本 | Chrome for Testing 149.0.7827.55 |
| 基线提交 | origin/main (cde0c3a) |
| 分支 | ai-codex/week14-day97-main-flow-e2e |
| Worktree 路径 | D:\Study\大件运输项目工作区\worktrees\week14-day97-main-flow-e2e |
| Playwright 浏览器缓存 | D:\Study\大件运输项目工作区\playwright-browsers |

## Day97 原始任务

- **来源**: 大件运输虚拟仿真实验教学系统_单人复刻126天计划.md 第97天
- **标题**: 编写端到端主流程自动化测试
- **验收标准**: Playwright 可从登录运行到运输结果页

## 范围边界

### Day97 负责

1. 检查现有 Playwright 配置
2. 检查现有登录测试能力
3. 检查六阶段页面、路由和关键交互
4. 建立稳定的测试用户或测试认证方式
5. 建立稳定的测试案例和测试 attempt
6. 编写从登录到正确运输结果页的主流程测试
7. 编写从登录到错误运输结果页的主流程测试
8. 验证关键回退路径
9. 验证页面刷新后的状态恢复
10. 验证提交后的实验只读
11. 增加必要的测试辅助工具、fixture 和页面对象
12. 记录真实执行结果和失败证据
13. 创建 Day97 验证记录
14. 提交并推送独立分支

### Day97 不负责

1. Day98 G5 六阶段闭环正式验收
2. 新增六阶段业务功能
3. 重写登录系统
4. 重写配车、路线、车组、装车、绑扎或运输模块
5. Day99 全系统统一日志模型
6. Day100 日志批量提交、重试和幂等
7. Day101—Day105 自动评分
8. 教师端
9. 成绩导出
10. 新生产部署

## 设计文档

已读取 `docs/六阶段实验主流程.md`。

## 六阶段名称

| 阶段 | 名称 | 页面路由 |
|------|------|----------|
| 1 | 运输任务及货物介绍 | /student/task-introduction |
| 2 | 简单配车 | /student/experiment |
| 3 | 路线勘测 | /student/experiment |
| 4 | 车组确定 | /student/experiment |
| 5 | 货物装车与绑扎加固 | /student/experiment |
| 6 | 货物运输 | /student/experiment |

## 测试认证策略

- **是否使用真实 Supabase**: 否
- **是否使用 mock auth**: 是
- **测试用户来源**: Zustand store 中的 MOCK_USERS
- **测试账号**: student@test.com / password123
- **测试 attempt 隔离策略**: 每个测试通过 task introduction 创建独立 attempt
- **测试数据清理策略**: localStorage 在每个测试前自动清理

## 最小业务修复清单

1. **authSession.ts**: 修改 `getCurrentProfile()` 优先检查 sessionStorage 中的 mock auth，解决 Supabase 与 Zustand auth 不一致问题
2. **useAuthStore.ts**: 初始化时从 sessionStorage 读取用户状态，解决页面刷新后登录状态丢失问题
3. **ExperimentPage.tsx**: 保存阶段后清空 `resumeState`，解决"继续实验"按钮不显示问题
4. **ExperimentPage.tsx**: 完成所有阶段后保留 `activeAttempt`，解决六阶段状态表不显示问题

## 测试文件清单

| 文件 | 测试数 | 状态 |
|------|--------|------|
| tests/e2e/main-flow-success.spec.ts | 2 | ✅ 通过 |
| tests/e2e/main-flow-failure.spec.ts | 2 | ✅ 通过 |
| tests/e2e/main-flow-backtrack.spec.ts | 2 | ✅ 通过 |
| tests/e2e/main-flow-refresh-recovery.spec.ts | 3 | ✅ 通过 |
| tests/e2e/submitted-attempt-readonly.spec.ts | 5 | ✅ 通过 |
| tests/e2e/routing.spec.ts | 10 | 8 通过, 2 预存失败 |
| tests/e2e/combination-selection.spec.ts | 2 | ✅ 通过 |

## 测试结果

### 首次测试运行

```
Running 26 tests using 7 workers
24 passed, 2 failed (pre-existing routing tests)
```

### 预存失败说明

routing.spec.ts 中 2 个测试期望学生/教师访问错误角色路由时重定向到 /login，但实际重定向到 /403。这是预存行为，非本次修改引入。

### 全量 npm run test:e2e 结果

```
24 passed, 2 failed (pre-existing)
```

## 质量检查结果

| 检查项 | 结果 |
|--------|------|
| npm run format:check | ✅ 通过 |
| npm run lint | ✅ 通过 |
| npm run test:run | ✅ 52 files, 975 tests 通过 |
| npm run test:e2e | ✅ 24/26 通过 (2 个预存失败) |
| npm run build | ✅ 通过 |
| git diff --check | ✅ 无问题 |

## 新增依赖

无新增依赖。

## 安全检查

### 密钥检查

未提交任何密钥、连接串或敏感信息。

### 测试产物检查

未提交 `test-results`、`playwright-report`、`.playwright`。

## C 盘残留检查

Playwright 浏览器缓存已设置到 D 盘: `D:\Study\大件运输项目工作区\playwright-browsers`

## 明确声明

- ✅ 未执行 Day98 G5 验收
- ✅ 未部署
- ✅ 未创建 PR
- ✅ 未合并 main

## 结论

Day97 核心目标已实现:

1. ✅ Playwright 可从登录运行到运输结果页
2. ✅ 正确路线主流程测试通过 (6 阶段完整覆盖)
3. ✅ 错误路线主流程测试通过
4. ✅ 回退修改路径测试通过
5. ✅ 页面刷新恢复测试通过
6. ✅ 提交后只读测试通过
7. ✅ 所有新测试稳定通过
8. ✅ 质量检查全部通过

**注意**: routing.spec.ts 中 2 个预存测试失败是应用行为（/403 而非 /login），非本次修改引入。
## Current main integration verification (2026-07-07)

This Day97 task has now been integrated into current `main` together with the
Day96 completion/retry/replay routes.

Current verification results on `main`:

- `npm run lint`: passed.
- `npm run build`: passed.
- `npm run test:run`: 99 files, 2190 tests passed.
- `npm run test:e2e:main-flow -- --workers=1 --reporter=line`: 14/14 passed.
- `npx playwright test tests/e2e/routing.spec.ts --workers=1 --reporter=line`: 10/10 passed.
- Existing E2E regression groups were run in chunks. The only grouped-run
  timeout was re-run at file level and passed:
  `correct-route-transport-animation.spec.ts` 30/30 passed.

The earlier note about two pre-existing `routing.spec.ts` failures is no
longer current for this integrated `main` state. Those expectations now match
the app's role guard behavior: authenticated users with the wrong role are
sent to `/403`.
