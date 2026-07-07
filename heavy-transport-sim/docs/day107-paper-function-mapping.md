# 论文功能映射整理

## 1. 功能模块总览

本系统包含以下核心功能模块，每个模块对应论文中的具体章节和研究内容。

### 1.1 功能映射表

| 系统功能 | 实现模块 | 论文章节 | 关键技术 | 核心文件 |
|----------|----------|----------|----------|----------|
| 三维仿真场景 | scene/ | 第三章 虚拟仿真实验环境 | Three.js + Rapier 物理引擎 | SceneCanvas, Physics, firstPersonConfig |
| 车辆选择与配置 | domain/vehicleCombinations, domain/tractors, domain/trailerSelection | 4.2 运输方案设计 | 组合优化算法 | VehicleCombinationPage, TractorComparisonPage |
| 路线勘测与检测 | domain/surveyRoutes, domain/measurements, rules/height* | 4.3 运输路径安全分析 | 多维安全约束检测 | RouteSurveyPage, 5个规则模块 |
| 车组配置 | domain/trailerAssembly, domain/hydraulicSupport | 4.2 运输方案设计 | 轴荷计算、液压配置 | TrailerAxleColumnAssemblyPage |
| 装车与绑扎 | domain/cargoPlacement, rules/lashing* | 4.4 货物装载与加固 | 重心计算、绑扎规则 | CargoPlacementPage, 12个规则模块 |
| 运输仿真 | rules/transportAnimation, rules/transportPrecheck | 4.5 运输过程仿真 | 动画控制、复验规则 | TransportAnimationPage |
| 操作日志系统 | services/operation-log/, stores/operation-log/ | 5.2 实验过程记录 | 统一事件模型、批量提交、幂等 | operationLogService, logQueueStore |
| 评价指标体系 | types/evaluation.ts, config/evaluation-weight.ts | 6.1 评价指标设计 | 三级指标结构 | evaluation.ts, evaluation-weight.ts |
| AHP权重计算 | services/evaluation/ahp/, config/ahp-matrix.ts | 6.1 评价指标设计 | 层次分析法 | ahpCalculator.ts, ahp-matrix.ts |
| 评分规则 | services/evaluation/score-rule.ts | 6.2 评分计算模型 | 17指标评分函数 | score-rule.ts |
| 评分计算 | services/evaluation/score-calculator.ts | 6.2 评分计算模型 | 加权求和 | score-calculator.ts |
| 学生结果展示 | pages/student-result/, services/evaluation/resultService.ts | 6.3 学生成绩展示 | 成绩等级、明细、建议 | StudentResultPage |
| 教师分析 | pages/teacher-analysis/, services/evaluation/teacherAnalysisService.ts | 第七章 教学效果分析 | 成绩分布、错误分析 | TeacherAnalysisPage |
| 认证与权限 | features/auth/, stores/auth/, app/AuthGuard, RoleGuard | 3.4 系统安全设计 | Supabase Auth、角色守卫 | authSession.ts, useAuthStore.ts |
| 规则引擎 | rules/ (16个模块) | 第五章 安全约束分析 | 约束检测算法 | rules/*.ts |

## 2. 论文章节映射

### 第一章 绪论

| 研究内容 | 系统功能支撑 | 说明 |
|----------|-------------|------|
| 项目背景 | 全系统 | 大件运输行业对专业人才的需求 |
| 研究意义 | 六阶段实验流程 | 虚拟仿真替代真实实验的教学价值 |
| 国内外现状 | 三维仿真 + 规则引擎 | 虚拟仿真教学的发展现状 |
| 论文结构 | 系统模块划分 | 各章节与系统功能的对应关系 |

### 第二章 相关技术

| 技术 | 系统中的应用 | 具体实现 |
|------|-------------|----------|
| React 18 | UI 框架 | 函数式组件 + Hooks |
| TypeScript 5.6 | 类型系统 | 25 个类型文件、21 个 Schema |
| Zustand 5 | 状态管理 | 5 个 store（认证、配置、日志、队列、路线） |
| React Router 6 | 路由管理 | 42 条路由 + 三层守卫 |
| Three.js + R3F | 3D 渲染 | 场景渲染、模型加载、动画控制 |
| Rapier | 物理引擎 | 刚体碰撞、触发器检测 |
| Zod | 数据验证 | 21 个 Schema 文件 |
| Supabase | 后端服务 | Auth + PostgreSQL + RLS |

### 第三章 系统设计

| 设计内容 | 系统实现 | 文件位置 |
|----------|----------|----------|
| 系统架构 | 五层架构（用户→页面→业务→服务→数据） | docs/day106-system-architecture.md |
| 功能模块划分 | 实验教学 + 评价分析 + 系统支撑 | src/pages/, src/services/ |
| 数据库设计 | Supabase 7 张表 | supabase/migrations/ |
| 接口设计 | 服务层接口 | src/services/ |
| 权限设计 | AuthGuard + RoleGuard | src/app/ |

### 第四章 系统实现

#### 4.1 虚拟仿真实验环境

| 功能 | 实现 | 关键文件 |
|------|------|----------|
| 3D 场景渲染 | Three.js + React Three Fiber | scene/SceneCanvas.tsx |
| 物理碰撞 | Rapier 刚体引擎 | scene/Physics, colliders |
| 第一人称控制 | WASD + 鼠标 | scene/firstPersonConfig.ts |
| 模型加载 | GLTF 加载器 | 各场景组件 |
| 视角切换 | 观察/第一人称 | scene/useSceneViewMode.ts |

#### 4.2 运输方案设计

| 功能 | 实现 | 关键文件 |
|------|------|----------|
| 牵引车选择 | 参数比较 + 组合规则 | domain/tractors.ts, domain/vehicleCombinations.ts |
| 挂车选择 | 轴数/承载能力匹配 | domain/trailerSelection.ts |
| 轴组装 | 轴列模块拼装 | domain/trailerAssembly.ts |
| 液压配置 | 三点支撑 + 阀回路 | domain/hydraulicSupport.ts, domain/hydraulicValveCircuit.ts |
| 轴荷检查 | 载荷分布验证 | domain/axleLoadRule.ts |

#### 4.3 运输路径安全分析

| 检测项 | 规则模块 | 检测内容 |
|--------|----------|----------|
| 高度检测 | rules/heightClearance | 净空高度 vs 货物高度 |
| 圆曲线检测 | rules/circularCurveClearance | 弯道半径 vs 车辆转弯能力 |
| 直角弯检测 | rules/rightAngleCurveClearance | 直角弯通过性 |
| 坡度检测 | rules/slopeTraction | 坡度 vs 车辆牵引力 |
| 桥梁检测 | rules/bridgeBearing | 桥梁承载能力 vs 车货总重 |
| 路线推荐 | domain/routeRecommendation | 综合评估最优路线 |

#### 4.4 货物装载与加固

| 功能 | 实现 | 关键文件 |
|------|------|----------|
| 货物放置 | 3D 场景交互拖放 | domain/cargoPlacement.ts |
| 重心计算 | 货物+车辆重心分析 | domain/centerOfGravity.ts |
| 载荷反馈 | 液压表读数模拟 | domain/loadFeedback.ts |
| 放置公差 | 位置偏差检查 | domain/placementTolerance.ts |
| 绑扎工具 | 6种工具选择 | domain/lashingTool.ts |
| 绑扎顺序 | 准备→选点→连接→检查 | domain/lashingSequence.ts, lashingPoints.ts |
| 钢丝绳连接 | 角度+对称规则 | domain/wireRopeConnection.ts |
| 绑扎检查 | 规则综合校验 | domain/lashingRules.ts, lashingFinish.ts |

#### 4.5 运输过程仿真

| 功能 | 实现 | 关键文件 |
|------|------|----------|
| 运输前复验 | 6项检查清单 | rules/transportPrecheck |
| 正确路线动画 | 3D 运输动画 | rules/transportAnimation |
| 错误路线动画 | 障碍碰撞失败 | rules/transportFailure |
| 运输结果 | 成功/失败展示 | TransportResultPage, TransportFailureResultPage |

#### 4.6 实验过程记录

| 功能 | 实现 | 关键文件 |
|------|------|----------|
| 统一事件模型 | OperationLogEvent | types/operation-log.ts |
| 事件收集 | Zustand store | stores/operation-log/useOperationLogStore.ts |
| 幂等去重 | eventId 去重 | stores/operation-log/logQueueStore.ts |
| 批量提交 | 5秒/10条触发 | services/operation-log/batchSubmitService.ts |
| 失败重试 | 指数退避，最多3次 | services/operation-log/retryService.ts |

### 第五章 系统测试

| 测试类型 | 测试内容 | 工具/方法 |
|----------|----------|----------|
| 单元测试 | 领域逻辑、规则引擎、评分计算 | Vitest + Testing Library |
| 组件测试 | 页面渲染、用户交互 | @testing-library/react |
| E2E 测试 | 六阶段完整流程 | Playwright |
| 权限测试 | 学生/教师角色隔离 | Vitest |
| 评分测试 | 17指标计算正确性 | Vitest |

### 第六章 教学评价体系

| 评价内容 | 系统实现 | 关键文件 |
|----------|----------|----------|
| 评价指标 | 三级结构：4一级→13二级→17三级 | types/evaluation.ts |
| 权重计算 | AHP 层次分析法 | services/evaluation/ahp/ |
| 一致性检验 | CR < 0.1 阈值 | ahpCalculator.ts |
| 评分规则 | 17个指标评分函数 | score-rule.ts |
| 评分计算 | 加权求和 | score-calculator.ts |
| 学生成绩 | 总分+等级+明细+建议 | StudentResultPage |
| 教师分析 | 成绩分布+错误分析+学生列表 | TeacherAnalysisPage |

### 第七章 教学效果分析

| 分析内容 | 系统实现 | 关键文件 |
|----------|----------|----------|
| 实验概览 | 总人数、完成率、成功率 | teacherAnalysisService.ts |
| 成绩分布 | 5个分数段统计 | TeacherAnalysisPage (ScoreDistributionView) |
| 分类平均分 | 4个一级指标平均 | TeacherAnalysisPage (CategoryAveragesView) |
| 错误分析 | 6个步骤错误统计 | TeacherAnalysisPage (ErrorAnalysisView) |
| 学生列表 | 每人成绩、状态 | TeacherAnalysisPage (StudentListView) |

## 3. 核心技术点

### 3.1 前端技术

| 技术 | 应用场景 | 优势 |
|------|----------|------|
| React 18 + Hooks | UI 组件开发 | 声明式、组件化、可复用 |
| TypeScript 5.6 | 类型安全 | 编译时检查、IDE 支持 |
| Zustand 5 | 全局状态 | 轻量、无 Provider、支持中间件 |
| React Router 6 | 路由管理 | 嵌套路由、守卫模式 |

### 3.2 三维技术

| 技术 | 应用场景 | 优势 |
|------|----------|------|
| Three.js | 3D 渲染引擎 | 成熟稳定、生态丰富 |
| React Three Fiber | React 3D 集成 | 声明式 3D、组件化 |
| Rapier | 物理引擎 | 高性能、WASM 实现 |
| GLTF | 模型格式 | 标准化、支持动画 |

### 3.3 业务技术

| 技术 | 应用场景 | 优势 |
|------|----------|------|
| 规则引擎 | 安全约束检测 | 模块化、可扩展、与UI解耦 |
| 统一日志模型 | 操作记录 | 标准化、支持批量/幂等/重试 |
| AHP 评价 | 权重计算 | 科学、客观、可验证 |
| 三级指标 | 评分体系 | 层次清晰、权重可配置 |

### 3.4 工程技术

| 技术 | 应用场景 | 优势 |
|------|----------|------|
| 模块化设计 | 目录结构 | 职责清晰、低耦合 |
| 单元测试 | 2437 个测试 | 质量保障、回归检测 |
| E2E 测试 | 核心流程 | 端到端验证 |
| Git 分支 | 功能分支 | 隔离开发、独立提交 |

## 4. 创新点

### 创新点1：大件运输全流程虚拟仿真实验

将大件运输的六个关键环节（任务分析→方案设计→路径勘测→装载加固→运输执行→结果评价）完整数字化，构建沉浸式虚拟仿真实验环境。学生通过3D场景交互完成实验操作，系统自动记录全过程数据。

**对应代码**：六阶段实验流程（44个页面 + 16个规则模块 + 26个领域逻辑）

### 创新点2：多维运输安全约束融合检测

针对大件运输的特殊安全要求，实现高度、弯道、坡度、桥梁四维安全约束的综合检测。每个维度独立规则模块，支持组合校验，确保运输方案的安全性。

**对应代码**：rules/ 目录下 5 个路线检测规则（heightClearance, circularCurveClearance, rightAngleCurveClearance, slopeTraction, bridgeBearing）

### 创新点3：基于AHP的实验教学评价体系

建立三级评价指标体系（4一级→13二级→17三级），采用层次分析法（AHP）计算指标权重，实现从操作日志到最终成绩的自动化评价。支持多权重版本、评分规则与权重配置分离。

**对应代码**：services/evaluation/（score-rule.ts, score-calculator.ts, ahpCalculator.ts）+ config/evaluation-weight.ts + config/ahp-matrix.ts

### 创新点4：统一操作日志与过程评价

设计统一的操作日志事件模型（10步骤×16动作×7结果），实现批量提交、幂等去重、指数退避重试，为过程评价提供完整的数据基础。

**对应代码**：types/operation-log.ts + services/operation-log/ + stores/operation-log/

## 5. 数据支撑

### 5.1 代码规模

| 指标 | 数量 |
|------|------|
| 页面组件 | 44 个 |
| 领域逻辑模块 | 26 个 |
| 规则引擎模块 | 16 个 |
| 类型定义文件 | 25 个 |
| Schema 验证文件 | 21 个 |
| 服务模块 | 5 个 |
| 状态管理 Store | 5 个 |
| 单元测试 | 2437 个 |
| 3D 场景文件 | 48 个 |

### 5.2 测试覆盖

| 测试类型 | 数量 |
|----------|------|
| 单元测试文件 | 113 个 |
| 单元测试用例 | 2437 个 |
| E2E 测试 | 5 个核心流程 |
