# 实验流程与用户场景分析

## 1. 用户角色分析

### 1.1 学生用户

**职责**：进入实验、学习运输流程、完成实验任务、查看实验结果

**行为路径**：
1. 登录系统（email/password）
2. 进入学生首页，查看实验入口
3. 阅读任务说明，了解实验目标
4. 按六阶段顺序完成实验操作
5. 查看实验结果和评分
6. 可选择重新实验（创建新尝试）

**权限范围**：
- 访问 `/student/*` 路由（39 条）
- 只能查看自己的实验数据
- 不能访问教师端功能

**数据操作**：
- 创建实验尝试（attempt）
- 记录操作日志（operation_logs）
- 保存步骤状态（attempt_steps）
- 提交实验结果

### 1.2 教师用户

**职责**：管理实验教学、查看学生表现、分析实验结果

**行为路径**：
1. 登录系统（email/password）
2. 进入教师首页
3. 查看学生知识学习完成度
4. 进入实验分析页面
5. 查看成绩分布、错误分析、学生列表
6. 根据分析结果调整教学策略

**权限范围**：
- 访问 `/teacher/*` 路由（3 条）
- 可查看所有学生的实验数据
- 不能修改学生实验记录

**数据操作**：
- 读取所有学生的实验尝试
- 聚合计算成绩分布、错误统计
- 查看单个学生详情

### 1.3 系统角色

**认证管理**：
- AuthGuard：验证用户登录状态，未登录跳转 `/login`
- RoleGuard：验证用户角色权限，无权跳转 `/403`
- 会话管理：sessionStorage 持久化用户信息

**数据管理**：
- 实验数据存储：localStorage（模拟）→ Supabase（目标）
- 操作日志持久化：批量提交 + 幂等 + 重试
- 评分数据计算：实时计算，不持久化

**状态维护**：
- 实验状态：attempt 生命周期（draft → in_progress → submitted）
- 步骤状态：locked → available → in_progress → completed/failed
- 日志状态：pending → submitting → submitted/failed

## 2. 用户场景分析

### 场景1：学生首次实验

**前置条件**：学生已注册账号

**流程**：
```
学生登录 → 进入学生首页 → 点击"开始实验"
→ 进入任务介绍页 → 阅读运输任务说明
→ 查看货物参数（重量、尺寸、形状）
→ 了解实验目标和评价标准
→ 点击"开始实验"进入阶段2
```

**目标**：了解大件运输实验任务，明确实验目标

**系统响应**：
- 加载任务介绍页面
- 显示货物360°查看器
- 记录 ENTER_STEP 日志
- 更新步骤状态为 in_progress

### 场景2：运输方案设计

**前置条件**：学生已完成任务介绍

**流程**：
```
查看货物参数 → 浏览可选牵引车列表
→ 比较牵引车参数（马力、扭矩、轴数）
→ 选择牵引车 → 浏览可选挂车列表
→ 选择挂车（轴数、承载能力）
→ 系统检查配置规则 → 通过/不通过
→ 确认车辆组合方案
```

**目标**：选择合适的牵引车和挂车组合，形成运输方案

**系统响应**：
- 加载车辆组合数据
- 执行配置规则检查（configurationRules）
- 记录 SELECT/CHECK 日志
- 保存车辆配置到状态

### 场景3：路线勘测

**前置条件**：学生已完成车辆选择

**流程**：
```
查看可选路线列表 → 选择路线A/B
→ 进入3D路线场景 → 第一人称视角勘测
→ 使用测量工具检测高度 → 记录净空高度
→ 检测弯道半径 → 记录弯道参数
→ 检测坡度 → 记录坡度数据
→ 检测桥梁承载 → 记录桥梁信息
→ 系统综合评估路线安全性
→ 确认路线或调整选择
```

**目标**：保证运输路线安全，识别并规避障碍

**系统响应**：
- 加载路线3D模型
- 执行5项安全检测规则
- 记录 CHECK/FAIL 日志
- 保存测量数据到 routeSurveyStore
- 输出路线风险评估结果

### 场景4：车组配置

**前置条件**：学生已完成路线勘测

**流程**：
```
查看车辆组合方案 → 进行挂车轴组装
→ 选择轴列模块 → 确认组装顺序
→ 选择液压三点支撑 → 配置液压阀回路
→ 系统检查轴荷分布 → 通过/不通过
→ 确认车组配置
```

**目标**：完成车组技术配置，满足载荷要求

**系统响应**：
- 加载挂车组装场景
- 执行轴荷检查规则（axleLoadRule）
- 记录组装操作日志
- 保存车组配置数据

### 场景5：装车与绑扎

**前置条件**：学生已完成车组配置

**流程**：
```
进入装车场景 → 3D交互放置货物
→ 调整货物位置 → 查看重心偏移
→ 查看液压表载荷反馈 → 确认放置公差
→ 如有偏差，进行装载恢复
→ 系统计算装车评分
→ 选择绑扎工具（6种）
→ 按顺序执行绑扎准备
→ 选择绑扎点 → 连接钢丝绳
→ 检查绑扎规则 → 确认绑扎完成
```

**目标**：完成货物装载和绑扎加固，确保运输安全

**系统响应**：
- 加载装车3D场景
- 实时计算重心偏移
- 执行12项装车绑扎规则
- 记录装车评分
- 记录绑扎操作日志

### 场景6：运输模拟

**前置条件**：学生已完成装车绑扎

**流程**：
```
进入运输前复验 → 逐项检查6个复验项
→ 全部通过 → 查看运输总览
→ 确认开始运输 → 播放运输动画
→ 正确路线：成功到达目的地
→ 错误路线：碰撞障碍物，运输失败
→ 查看运输结果（成功/失败）
→ 如失败：查看失败原因，可重新实验
```

**目标**：验证运输方案的可行性，观察运输过程

**系统响应**：
- 执行运输前复验规则
- 播放3D运输动画
- 记录运输结果
- 生成实验完成记录

### 场景7：教学评价

**前置条件**：学生已完成实验

**流程**：
```
实验结束 → 系统自动计算评分
→ 学生查看成绩页面
→ 查看总分和等级（优秀/良好/中等/及格/不及格）
→ 查看评分明细（4个一级分类×17个指标）
→ 查看改进建议
→ 教师进入分析页面
→ 查看成绩分布、错误分析、学生列表
→ 根据分析结果调整教学
```

**目标**：形成教学闭环，评价学习效果

**系统响应**：
- 聚合实验数据（步骤、日志、运输结果）
- 计算17个指标得分
- 加权求和得到总分
- 生成改进建议
- 教师端聚合所有学生数据

## 3. 六阶段实验流程

### 阶段1：任务介绍

| 项目 | 内容 |
|------|------|
| 输入 | 系统预设的运输任务 |
| 操作 | 阅读任务说明、查看货物360°视图、学习相关知识 |
| 系统处理 | 加载任务数据、渲染货物模型、记录学习进度 |
| 输出 | 任务理解确认 |
| 涉及页面 | TaskIntroductionPage, Cargo360Viewer, LearningCenterPage |
| 涉及模块 | domain/learningContent |

### 阶段2：车辆选择与配车

| 项目 | 内容 |
|------|------|
| 输入 | 货物参数（重量、尺寸）、路线约束 |
| 操作 | 浏览牵引车列表、比较参数、选择牵引车；浏览挂车列表、选择挂车；查看配置规则 |
| 系统处理 | 执行配置规则检查、验证车辆组合可行性 |
| 输出 | 车辆组合方案 |
| 涉及页面 | VehicleCombinationPage, TractorComparisonPage, TrailerSelectionPage, ConfigurationRulePage |
| 涉及模块 | domain/vehicleCombinations, domain/tractors, domain/trailerSelection, domain/configurationRules |
| 涉及规则 | rules/configurationRules |

### 阶段3：路线勘测

| 项目 | 内容 |
|------|------|
| 输入 | 车辆参数、货物参数、路线数据 |
| 操作 | 选择路线、进入3D场景勘测、使用测量工具检测各项参数 |
| 系统处理 | 高度检测、圆曲线检测、直角弯检测、坡度检测、桥梁检测 |
| 输出 | 路线风险结果、调整建议 |
| 涉及页面 | RouteSurveyPage |
| 涉及模块 | domain/surveyRoutes, domain/measurements, domain/routeRecommendation |
| 涉及规则 | rules/heightClearance, rules/circularCurveClearance, rules/rightAngleCurveClearance, rules/slopeTraction, rules/bridgeBearing |

### 阶段4：车组配置

| 项目 | 内容 |
|------|------|
| 输入 | 车辆组合方案、路线结果 |
| 操作 | 挂车轴组装、选择液压三点支撑、配置液压阀回路 |
| 系统处理 | 轴荷分布检查、液压系统验证 |
| 输出 | 完整车组配置 |
| 涉及页面 | TrailerAxleColumnAssemblyPage, HydraulicThreePointSelectionPage, HydraulicValveCircuitPage, AxleLoadRulePage |
| 涉及模块 | domain/trailerAssembly, domain/hydraulicSupport, domain/hydraulicValveCircuit, domain/axleLoadRule |
| 涉及规则 | rules/axleLoadRule |

### 阶段5：装车与绑扎

| 项目 | 内容 |
|------|------|
| 输入 | 车组配置、货物参数 |
| 操作 | 3D交互放置货物、调整位置、选择绑扎工具、执行绑扎操作 |
| 系统处理 | 重心计算、载荷反馈、放置公差检查、绑扎规则检查 |
| 输出 | 装车评分、绑扎检查结果 |
| 涉及页面 | CargoPlacementPage, CenterOfGravityPage, LoadFeedbackPage, PlacementTolerancePage, LoadingRecoveryPage, LoadingScorePage, LashingToolPage, LashingPreparationSequencePage, LashingPointSelectionPage, WireRopeConnectionPage, LashingRuleCheckPage, LashingFinishPage |
| 涉及模块 | domain/cargoPlacement, domain/centerOfGravity, domain/loadFeedback, domain/placementTolerance, domain/loadingRecovery |
| 涉及规则 | rules/cargoPlacement, rules/centerOfGravity, rules/loadFeedback, rules/placementTolerance, rules/loadingRecovery, rules/loadingScore, rules/lashingTool, rules/lashingSequence, rules/lashingPoints, rules/wireRopeConnection, rules/lashingRules, rules/lashingFinish |

### 阶段6：运输模拟与评价

| 项目 | 内容 |
|------|------|
| 输入 | 完整运输方案（车辆+路线+装车+绑扎） |
| 操作 | 运输前复验、确认运输、观看运输动画 |
| 系统处理 | 复验检查、运输动画播放、结果判定 |
| 输出 | 运输结果（成功/失败）、失败原因、实验评分 |
| 涉及页面 | TransportPrecheckPage, TransportSummaryPage, TransportAnimationPage, TransportResultPage, WrongRouteFailureAnimationPage, TransportFailureResultPage, ExperimentCompletionPage, StudentResultPage |
| 涉及模块 | rules/transportPrecheck, rules/transportSummary, rules/transportAnimation, rules/transportFailure |
| 评价模块 | services/evaluation/score-calculator.ts, services/evaluation/resultService.ts |

## 4. 用户操作路径

### 4.1 完整学生操作路径

```
/login（登录）
  ↓
/student（学生首页）
  ↓
/student/task-introduction（任务介绍）
  ↓
/student/cargo（货物查看）→ /student/learning（知识学习）
  ↓
/student/vehicle-combinations（车辆组合）
  ↓
/student/tractors（牵引车比较）
  ↓
/student/trailer-selection（挂车选择）
  ↓
/student/configuration-rules（配置规则检查）
  ↓
/student/route-survey（路线勘测）
  ↓
/student/trailer-assembly（挂车轴组装）
  ↓
/student/hydraulic-support（液压支撑）
  ↓
/student/hydraulic-valves（液压阀回路）
  ↓
/student/axle-load-check（轴荷检查）
  ↓
/student/cargo-placement（货物放置）
  ↓
/student/center-of-gravity（重心计算）
  ↓
/student/load-feedback（载荷反馈）
  ↓
/student/placement-tolerance（放置公差）
  ↓
/student/loading-recovery（装载恢复）
  ↓
/student/loading-score（装车评分）
  ↓
/student/lashing-tools（绑扎工具）
  ↓
/student/lashing-sequence（绑扎顺序）
  ↓
/student/lashing-points（绑扎点选择）
  ↓
/student/wire-rope-connection（钢丝绳连接）
  ↓
/student/lashing-rules（绑扎规则检查）
  ↓
/student/lashing-finish（绑扎完成）
  ↓
/student/transport-precheck（运输前复验）
  ↓
/student/transport-summary（运输总览）
  ↓
/student/scene-preview（场景预览）
  ↓
/student/experiment（实验执行）
  ↓
/student/transport-animation（运输动画）
  ↓
/student/transport-result（运输成功）
  或 /student/transport-failure-animation（失败动画）
  → /student/transport-failure-result（失败结果）
  ↓
/student/experiments/:attemptId/completed（实验完成）
  ↓
/student/result/:attemptId（查看评分结果）
  ↓
/student/experiments/:attemptId/replay（查看回放）
  或 /student/experiments/:attemptId/new-attempt（重新实验）
```

### 4.2 教师操作路径

```
/login（登录）
  ↓
/teacher（教师首页）
  ↓
/teacher/analysis（实验分析）
  ├── 实验概览（总人数、完成率、平均分）
  ├── 成绩分布（5个分数段）
  ├── 分类平均分（4个一级指标）
  ├── 错误分析（6个步骤错误统计）
  └── 学生列表（每人成绩、状态）
  ↓
/teacher/configuration-timeline（配置时间线）
```

## 5. 系统响应流程

### 5.1 用户登录

| 步骤 | 用户行为 | 系统动作 | 数据变化 | 反馈结果 |
|------|----------|----------|----------|----------|
| 1 | 输入 email/password | 调用 Supabase Auth | — | 显示加载中 |
| 2 | — | 验证凭证 | 创建 session | — |
| 3 | — | 更新 useAuthStore | sessionStorage 持久化 | 跳转到对应首页 |
| 4 | — | AuthGuard 校验通过 | — | 渲染页面 |

### 5.2 选择路线

| 步骤 | 用户行为 | 系统动作 | 数据变化 | 反馈结果 |
|------|----------|----------|----------|----------|
| 1 | 点击路线A | 加载路线3D模型 | — | 显示路线场景 |
| 2 | 使用测量工具 | 执行检测规则 | 保存测量数据 | 显示检测结果 |
| 3 | — | 记录 CHECK 日志 | operation_logs 更新 | 显示通过/失败 |
| 4 | 确认路线 | 保存 routeId | 状态更新 | 进入下一阶段 |

### 5.3 货物放置

| 步骤 | 用户行为 | 系统动作 | 数据变化 | 反馈结果 |
|------|----------|----------|----------|----------|
| 1 | 拖拽货物到车辆 | 更新货物位置 | cargoPosition 更新 | 实时渲染 |
| 2 | — | 计算重心偏移 | — | 显示重心偏移量 |
| 3 | — | 计算载荷分布 | — | 显示液压表读数 |
| 4 | — | 检查放置公差 | — | 显示公差检查结果 |
| 5 | 确认放置 | 记录装车评分 | loading_score 更新 | 进入绑扎阶段 |

### 5.4 运输模拟

| 步骤 | 用户行为 | 系统动作 | 数据变化 | 反馈结果 |
|------|----------|----------|----------|----------|
| 1 | 点击"开始运输" | 执行运输前复验 | — | 显示复验结果 |
| 2 | 确认运输 | 播放运输动画 | — | 3D动画 |
| 3 | — | 判定运输结果 | transport_result 更新 | 显示成功/失败 |
| 4 | — | 计算实验评分 | score_result 计算 | 显示成绩 |

### 5.5 查看结果

| 步骤 | 用户行为 | 系统动作 | 数据变化 | 反馈结果 |
|------|----------|----------|----------|----------|
| 1 | 进入结果页面 | 调用 resultService | — | 显示加载中 |
| 2 | — | 聚合实验数据 | — | — |
| 3 | — | 计算评分 | — | 显示总分+等级 |
| 4 | — | 生成建议 | — | 显示评分明细+建议 |

## 6. 教学闭环

```
实验前：学生登录 → 了解任务
  ↓
实验中：六阶段操作 → 日志记录
  ↓
实验后：评分计算 → 结果展示
  ↓
教学反馈：教师分析 → 调整教学
  ↓
再次实验：学生重做 → 提高成绩
```
