# 系统架构设计

## 1. 项目概述

本系统是一个面向大件运输实验教学的虚拟仿真平台，学生通过六阶段实验流程（任务介绍→车辆选择→路线勘测→车组配置→装车绑扎→货物运输）完成仿真实验，系统自动记录操作日志、计算评分并展示结果，教师端提供数据分析辅助教学。

### 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| UI 框架 | React | 18.3 |
| 类型系统 | TypeScript | 5.6 |
| 构建工具 | Vite | 6.0 |
| 路由 | React Router | 6.30 |
| 状态管理 | Zustand | 5.0 |
| 数据验证 | Zod | 4.4 |
| 3D 引擎 | Three.js + R3F + Drei | 0.185 |
| 物理引擎 | Rapier (R3F) | 1.5 |
| 后端 | Supabase (Auth + DB) | 2.10 |
| 单元测试 | Vitest + Testing Library | 4.1 |
| E2E 测试 | Playwright | 1.61 |
| 代码规范 | ESLint + Prettier | 9.x / 3.x |

## 2. 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                        用户层                                │
│   学生浏览器  │  教师浏览器  │  管理员浏览器                    │
└───────┬───────┴──────┬───────┴──────┬────────────────────────┘
        │              │              │
┌───────▼──────────────▼──────────────▼────────────────────────┐
│                     页面交互层                                │
│   44 个页面组件 + 42 条路由 + AuthGuard + RoleGuard           │
└───────┬──────────────┬──────────────┬────────────────────────┘
        │              │              │
┌───────▼──────────────▼──────────────▼────────────────────────┐
│                   业务模块层                                  │
│  实验教学模块     评价分析模块     系统支撑模块                  │
│  (domain + rules) (evaluation)   (auth + config + scene)     │
└───────┬──────────────┬──────────────┬────────────────────────┘
        │              │              │
┌───────▼──────────────▼──────────────▼────────────────────────┐
│                     服务层                                    │
│  operation-log  evaluation  experiment-completion  supabase  │
└───────┬──────────────┬──────────────┬────────────────────────┘
        │              │              │
┌───────▼──────────────▼──────────────▼────────────────────────┐
│                     数据层                                    │
│   Supabase (PostgreSQL + Auth)  │  localStorage (模拟层)      │
└─────────────────────────────────────────────────────────────┘
```

## 3. 技术架构

### 3.1 目录结构

```
src/
├── app/              路由定义 + 认证守卫 + 角色守卫
├── pages/            44 个页面组件（学生 39 + 教师 3 + 系统 3）
├── features/         跨页面功能（认证会话 authSession、实验会话 experimentSession）
├── layouts/          AppLayout 根布局
├── stores/           Zustand 全局状态（5 个 store）
├── domain/           纯业务逻辑层（26 个领域模块，无 UI 依赖）
├── rules/            16 个业务规则引擎（每步骤独立规则集）
├── schemas/          Zod 验证 Schema（21 个，与 types 对应）
├── types/            TypeScript 类型定义（25 个）
├── services/         外部服务层（5 个服务模块）
├── config/           AHP 矩阵权重 + 评估权重配置
├── data/             12 个模块的种子/默认数据
├── scene/            3D 场景系统（物理、控制、模型、触发器）
├── assets/           静态资源
└── test/             测试配置
```

### 3.2 路由架构

42 条路由，三层守卫模式：

```
AppLayout
└── AuthGuard（登录校验 → 未登录跳转 /login）
    └── RoleGuard（角色权限 → 无权跳转 /403）
        └── 页面组件
```

路由分组：
- `/student/*` — 学生实验流程（39 条）
- `/teacher/*` — 教师管理（3 条）
- `/login`, `/403`, `/session-expired` — 系统页面（3 条）

### 3.3 状态管理

使用 Zustand 管理全局状态，共 5 个 store：

| Store | 文件 | 职责 | 生命周期 |
|-------|------|------|----------|
| useAuthStore | stores/auth/ | 用户认证、角色、登录/登出 | 会话级（sessionStorage 持久化） |
| configurationLogStore | stores/configuration/ | 配置变更日志 | 实验级 |
| useOperationLogStore | stores/operation-log/ | 操作日志事件收集 | 实验级 |
| useLogQueueStore | stores/operation-log/ | 日志批量提交队列 | 实验级 |
| routeSurveyStore | stores/route-survey/ | 路线勘测测量数据 | 实验级 |

### 3.4 数据验证

使用 Zod 进行运行时类型验证：
- 21 个 Schema 文件与 types/ 一一对应
- 在服务层边界（Supabase 返回值、用户输入）进行验证
- 验证失败统一抛出 ZodError

## 4. 业务模块划分

### 4.1 实验教学模块

六阶段实验流程，每阶段独立页面 + 规则引擎 + 领域逻辑：

| 阶段 | 页面 | 规则 | 领域逻辑 |
|------|------|------|----------|
| Stage 1: 任务介绍 | TaskIntroductionPage | — | learningContent |
| Stage 2: 车辆选择 | VehicleCombinationPage, TractorComparisonPage, TrailerSelectionPage, ConfigurationRulePage | configurationRules | vehicleCombinations, tractors, trailerSelection, configurationRules |
| Stage 3: 路线勘测 | RouteSurveyPage | heightClearance, circularCurveClearance, rightAngleCurveClearance, slopeTraction, bridgeBearing | surveyRoutes, measurements, routeRecommendation |
| Stage 4: 车组配置 | TrailerAxleColumnAssemblyPage, HydraulicThreePointSelectionPage, HydraulicValveCircuitPage, AxleLoadRulePage | axleLoadRule | trailerAssembly, hydraulicSupport, hydraulicValveCircuit, axleLoadRule |
| Stage 5: 装车绑扎 | CargoPlacementPage, CenterOfGravityPage, LoadFeedbackPage, PlacementTolerancePage, LoadingRecoveryPage, LoadingScorePage, LashingToolPage, LashingPreparationSequencePage, LashingPointSelectionPage, WireRopeConnectionPage, LashingRuleCheckPage, LashingFinishPage | cargoPlacement, centerOfGravity, loadFeedback, placementTolerance, loadingRecovery, loadingScore, lashingTool, lashingSequence, lashingPoints, wireRopeConnection, lashingRules, lashingFinish | — |
| Stage 6: 运输 | TransportPrecheckPage, TransportSummaryPage, TransportAnimationPage, TransportResultPage, WrongRouteFailureAnimationPage, TransportFailureResultPage | transportPrecheck, transportSummary, transportAnimation, transportFailure | transportData |

### 4.2 评价分析模块

| 子模块 | 文件 | 职责 |
|--------|------|------|
| 指标体系 | types/evaluation.ts, config/evaluation-weight.ts | 三级评价指标定义 + 权重配置 |
| AHP 计算 | types/ahp.ts, config/ahp-matrix.ts, services/evaluation/ahp/ | 判断矩阵 → 权重计算 → 一致性检验 |
| 评分规则 | services/evaluation/score-rule.ts | 17 个指标评分函数 |
| 评分计算 | services/evaluation/score-calculator.ts | 整合规则 + 权重 → 总分 |
| 学生结果 | services/evaluation/resultService.ts, pages/student-result/ | 学生查看自己的评分结果 |
| 教师分析 | services/evaluation/teacherAnalysisService.ts, pages/teacher-analysis/ | 教师查看全部学生分析数据 |

### 4.3 日志系统模块

| 子模块 | 文件 | 职责 |
|--------|------|------|
| 日志模型 | types/operation-log.ts | 统一事件模型（10 步骤 × 16 动作 × 7 结果） |
| 日志服务 | services/operation-log/operationLogService.ts | 日志记录 |
| 日志队列 | stores/operation-log/logQueueStore.ts | 幂等去重 + 批量队列 |
| 批量提交 | services/operation-log/batchSubmitService.ts | 批量发送到后端 |
| 重试服务 | services/operation-log/retryService.ts | 指数退避重试（最多 3 次） |

### 4.4 3D 场景模块

| 子模块 | 文件数 | 职责 |
|--------|--------|------|
| 场景渲染 | SceneCanvas, SceneLighting, Ground | Three.js 场景基础 |
| 物理引擎 | Physics, colliders, triggers | Rapier 刚体碰撞 |
| 第一人称控制 | firstPersonConfig, keyboardControlGuard | WASD + 鼠标控制 |
| 相机系统 | cameraDefaults, useSceneViewMode | 视角切换（观察/第一人称） |
| 模型加载 | 各场景组件 | GLTF 模型加载与管理 |
| 触发器系统 | trigger zones | 障碍检测、区域触发 |

## 5. 模块职责

### 5.1 路线勘测模块

- **职责**: 路线选择、障碍检测、安全约束检查
- **输入**: 车辆信息、货物参数、路线数据
- **输出**: 路线结果（正确/错误）、风险评估、规则检查结果
- **依赖**: domain/surveyRoutes, domain/measurements, rules/*
- **不负责**: 评分计算、日志存储、运输动画

### 5.2 车辆配置模块

- **职责**: 牵引车选择、挂车选择、轴组装、液压配置
- **输入**: 货物参数（重量、尺寸）、路线约束
- **输出**: 车辆组合方案、轴荷检查结果
- **依赖**: domain/vehicleCombinations, domain/tractors, domain/trailerSelection
- **不负责**: 路线检查、装车操作、评分

### 5.3 装车绑扎模块

- **职责**: 货物放置、重心计算、载荷反馈、绑扎操作
- **输入**: 车辆方案、货物参数
- **输出**: 装车评分、绑扎检查结果
- **依赖**: domain/cargoPlacement, domain/centerOfGravity, rules/*
- **不负责**: 车辆选择、路线检查、运输执行

### 5.4 运输模块

- **职责**: 运输前复验、运输动画、成功/失败结果
- **输入**: 车辆方案、路线结果、装车结果
- **输出**: 运输结果（成功/失败）、失败原因
- **依赖**: rules/transportPrecheck, rules/transportAnimation
- **不负责**: 车辆配置、装车操作、评分计算

### 5.5 评分模块

- **职责**: 指标定义、权重管理、评分计算、结果输出
- **输入**: 实验过程数据（步骤、日志、运输结果）
- **输出**: ScoreResult（总分 + 分类得分 + 指标明细）
- **依赖**: config/evaluation-weight, config/ahp-matrix
- **不负责**: 数据采集、页面展示、日志记录

### 5.6 日志模块

- **职责**: 操作事件记录、批量提交、重试、幂等
- **输入**: 用户操作事件（CreateOperationLogInput）
- **输出**: 持久化日志记录
- **依赖**: Supabase (远程存储)
- **不负责**: 评分计算、页面展示、业务逻辑

### 5.7 认证模块

- **职责**: 用户登录/登出、会话管理、角色权限
- **输入**: 用户凭证（email/password）
- **输出**: 用户信息、认证状态
- **依赖**: Supabase Auth
- **不负责**: 业务逻辑、数据存储

## 6. 数据流设计

### 6.1 实验操作流

```
用户操作（点击/拖拽/输入）
    ↓
页面组件（UI 事件处理）
    ↓
domain 层（纯业务逻辑计算）
    ↓
rules 层（规则检查：通过/失败/警告）
    ↓
stores 层（状态更新 + 日志事件）
    ↓
services 层（日志批量提交 → Supabase）
```

### 6.2 评分数据流

```
实验完成（6 个阶段全部通过）
    ↓
resultService 聚合数据
  ├── attempt_steps（步骤状态 + 耗时）
  ├── operation_logs（错误/提示/重试/修改）
  ├── transport_results（成功/失败）
  └── rule_check_results（规则通过率）
    ↓
calculateStudentScore()
  ├── 获取权重配置（evaluation-weight.ts）
  ├── 计算 17 个指标得分（score-rule.ts）
  ├── 加权求和（指标×二级权重×一级权重）
  └── 输出 ScoreResult
    ↓
页面展示（StudentResultPage / TeacherAnalysisPage）
```

### 6.3 日志数据流

```
用户行为触发
    ↓
createOperationLog(input)
    ↓
logQueueStore（内存队列 + eventId 幂等去重）
    ↓
batchSubmitService（批量提交，每 5 秒或满 10 条）
    ↓
retryService（失败重试，指数退避，最多 3 次）
    ↓
Supabase operation_logs 表
```

### 6.4 认证数据流

```
用户输入 email/password
    ↓
useAuthStore.login()
    ↓
Supabase Auth（signInWithPassword）
    ↓
获取 session + user
    ↓
useAuthStore 状态更新
    ↓
sessionStorage 持久化
    ↓
AuthGuard/RoleGuard 校验通过 → 渲染页面
```

## 7. 状态管理

### 7.1 状态分类

| 状态类型 | 存储位置 | 生命周期 | 示例 |
|----------|----------|----------|------|
| 认证状态 | Zustand + sessionStorage | 会话级 | user, isAuthenticated, role |
| 实验状态 | Zustand (内存) | 实验级 | attempt, currentStage, steps |
| 配置状态 | Zustand (内存) | 实验级 | vehicleConfig, routeResult |
| 日志状态 | Zustand (内存) | 实验级 | operationLogs, logQueue |
| 3D 场景状态 | React state + R3F | 组件级 | camera, objects, physics |
| 评分结果 | 计算得出（无状态） | 一次性 | ScoreResult |

### 7.2 状态持久化

| 状态 | 持久化方式 | 说明 |
|------|-----------|------|
| 用户信息 | sessionStorage | 登录后保存，关闭标签页清除 |
| 实验尝试 | localStorage (模拟) | 后续迁移至 Supabase |
| 操作日志 | localStorage (模拟) + Supabase | 双写过渡期 |
| 3D 场景 | 不持久化 | 每次进入重新加载 |

## 8. 核心技术点

### 8.1 三维仿真

- Three.js + React Three Fiber 实现 3D 场景渲染
- Rapier 物理引擎处理刚体碰撞和触发器
- 第一人称控制器实现沉浸式操作体验
- GLTF 模型加载场景（车辆、货物、路线、障碍物）

### 8.2 规则引擎

- 每个实验步骤有独立的规则集（rules/ 目录下 16 个规则模块）
- 规则函数接收输入参数，返回 `{ passed, message, details }`
- 规则与 UI 解耦，可在服务端复用

### 8.3 评价体系

- 三级指标结构：一级(4) → 二级(13) → 三级(17)
- AHP 层次分析法计算权重（几何平均法 + 一致性检验）
- 评分规则与权重配置分离，支持多版本

### 8.4 日志系统

- 统一事件模型（OperationLogEvent）
- 10 个步骤 × 16 个动作 × 7 个结果的组合
- 幂等提交（eventId 去重）
- 批量提交 + 指数退避重试

### 8.5 权限控制

- 前端三层守卫：AuthGuard → RoleGuard → 页面级校验
- 角色：student（学生）、teacher（教师）、admin（管理员）
- 数据权限：学生只能查看自己的数据，教师可查看所有学生数据

## 9. 论文映射

| 系统模块 | 论文章节 | 核心内容 |
|----------|----------|----------|
| 三维仿真场景 | 第三章 虚拟仿真实验环境 | Three.js + Rapier 物理引擎构建沉浸式实验环境 |
| 六阶段实验流程 | 第四章 实验教学设计 | 任务驱动的渐进式实验流程设计 |
| 车辆配置 | 4.2 运输方案设计 | 牵引车/挂车选型与组合优化 |
| 路线勘测 | 4.3 运输路径规划 | 高度/弯道/坡度/桥梁安全约束检测 |
| 装车绑扎 | 4.4 货物装载与加固 | 重心计算、载荷分布、绑扎规则 |
| 运输动画 | 4.5 运输过程仿真 | 正确路线运输动画 + 错误路线失败动画 |
| 规则引擎 | 第五章 安全约束分析 | 16 个规则模块的约束检测算法 |
| 操作日志 | 5.2 实验过程记录 | 统一事件模型 + 批量提交 + 幂等 |
| 评价指标体系 | 第六章 教学评价体系 | 三级指标结构 + AHP 权重计算 |
| 评分规则 | 6.2 评分计算模型 | 17 个指标的评分函数 + 加权求和 |
| 学生结果 | 6.3 学生成绩展示 | 总分 + 等级 + 明细 + 改进建议 |
| 教师分析 | 第七章 教学效果分析 | 成绩分布 + 错误分析 + 学生列表 |

## 10. 模块边界检查结果

### 10.1 耦合情况

| 检查项 | 结果 | 说明 |
|--------|------|------|
| 页面直接调用数据库 | ✅ 无 | 页面仅通过 services 访问数据 |
| 模块循环依赖 | ✅ 无 | 依赖方向：pages → services → domain → types |
| 业务逻辑写在组件 | ⚠️ 少量 | 部分早期页面内联了简单逻辑，不影响核心流程 |
| services 访问 localStorage | ⚠️ 存在 | resultService/teacherAnalysisService 使用 localStorage 模拟，后续迁移 Supabase |

### 10.2 依赖方向

```
pages/ ──→ services/ ──→ domain/ ──→ types/
  │            │            │
  ├──→ stores/ ├──→ config/ ├──→ schemas/
  │            │
  ├──→ features/ ├──→ supabase/
```

单向依赖，无循环。
