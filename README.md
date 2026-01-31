# Exam Practice Web App

一个可扩展的考试练习Web应用，支持多个考试和多种语言。专为认证考试准备设计，提供练习、模拟考试和错题复习功能。

## ✨ 功能特性

### 🎯 核心功能

1. **多考试支持**
   - 支持多个考试同时存在
   - 每个考试独立配置和管理
   - 通过考试ID动态路由

2. **三种学习模式**
   - **练习模式**: 
     - 按章节/主题选择题目
     - 无限练习，即时显示答案和解释
     - 支持前后导航
     - 实时查看正确答案和详细解释
   - **考试模式**: 
     - 模拟真实考试环境
     - 可配置题目数量和时长（默认40题，60分钟）
     - 倒计时功能
     - 完成后显示成绩和通过状态
     - 答题过程中不显示答案
   - **复习模式**: 
     - 自动收集错题
     - 错题列表浏览
     - 标记题目为"已掌握"
     - 已掌握题目自动从错题列表中移除

3. **双语支持**
   - 三种语言模式：
     - **仅英文** (EN_ONLY)
     - **仅中文** (ZH_ONLY)
     - **双语对照** (BOTH) - 同时显示中英文
   - 语言偏好自动保存
   - 所有内容（题目、选项、解释）均支持双语

4. **进度跟踪**
   - 自动记录答题进度
   - 统计总答题数、正确数、错误数
   - 按教学大纲节点统计
   - 错题自动收集
   - 已掌握题目管理

5. **统计功能**
   - 答题统计概览
   - 准确率可视化
   - 错题数量统计
   - 已掌握题目统计

6. **数据驱动架构**
   - 考试内容从 JSON 文件加载
   - 无需修改代码即可添加新考试
   - 支持层次化教学大纲结构

## 🛠 技术栈

- **Next.js 14** (App Router) + TypeScript - 现代化 React 框架
- **Tailwind CSS** - 实用优先的 CSS 框架
- **Zustand** - 轻量级状态管理
- **localStorage** - 客户端数据持久化
  - 用户进度
  - 错题记录
  - 已掌握题目
  - 最后会话状态
  - 语言偏好

## 项目结构

```
├── src/
│   ├── app/                    # Next.js App Router 页面
│   │   ├── exams/
│   │   │   ├── [examId]/
│   │   │   │   ├── page.tsx          # 考试主页
│   │   │   │   ├── practice/         # 练习模式
│   │   │   │   ├── exam/             # 考试模式
│   │   │   │   ├── review/           # 复习模式
│   │   │   │   └── stats/            # 统计页面
│   │   │   └── page.tsx              # 考试列表
│   │   ├── layout.tsx
│   │   ├── page.tsx                 # 重定向到 /exams
│   │   └── globals.css
│   ├── core/
│   │   ├── types/                   # TypeScript 类型定义
│   │   │   ├── exam.ts
│   │   │   ├── question.ts
│   │   │   └── session.ts
│   │   ├── content/                 # 内容加载器
│   │   │   └── loader.ts
│   │   ├── storage/                 # localStorage 适配器
│   │   │   └── localStorage.ts
│   │   └── store/                   # Zustand store
│   │       └── useExamStore.ts
├── public/
│   └── content/
│       └── exams/
│           ├── index.json           # 考试注册表
│           └── istqb-ctfl-v4/       # ISTQB CTFL v4 示例
│               ├── exam.json
│               ├── syllabus.json
│               ├── questions.en.json
│               └── questions.zh.json
└── package.json
```

## 📁 路由结构

- `/` → 自动重定向到 `/exams`
- `/exams` → 显示所有可用考试列表
- `/exams/[examId]` → 考试主页
  - 显示考试信息（名称、描述、版本）
  - 显示考试规则和参数（题目数、时长、通过分数）
  - 提供三种模式的入口按钮
- `/exams/[examId]/practice` → 练习模式
  - 选择章节/主题
  - 开始练习
  - 答题界面（支持语言切换）
- `/exams/[examId]/exam` → 考试模式
  - 考试说明页面
  - 开始考试
  - 答题界面（倒计时、题目导航）
  - 考试结果页面
- `/exams/[examId]/review` → 复习模式
  - 错题列表浏览
  - 标记为已掌握功能
- `/exams/[examId]/stats` → 统计页面
  - 答题统计概览
  - 准确率可视化
  - 错题和已掌握题目统计

## 📊 数据模型

### Exam (考试)
- `id`: 考试唯一标识符
- `name`: 双语名称 (en, zh)
- `description`: 双语描述
- `version`: 版本号
- `totalQuestions`: 总题目数
- `examQuestionCount`: 考试题目数
- `examDuration`: 考试时长（分钟）
- `passingScore`: 通过分数（百分比）
- `rules`: 考试规则（双语）

### SyllabusNode (教学大纲节点)
- `id`: 节点唯一标识符
- `title`: 双语标题
- `questionIds`: 关联的问题ID列表
- `children`: 子节点（支持层次结构）

### Question (问题)
- `id`: 问题唯一标识符
- `question`: 双语问题文本
- `options`: 选项列表（每个选项包含双语文本）
- `correctAnswers`: 正确答案ID列表（支持单选和多选）
- `explanation`: 双语解释
- `difficulty`: 难度等级
- `tags`: 标签列表
- `syllabusNodeIds`: 关联的教学大纲节点ID

### Session (会话)
- `mode`: 会话模式（练习/考试/复习）
- `examId`: 考试ID
- `currentQuestionIndex`: 当前题目索引
- `questions`: 题目列表
- `answers`: 用户答案列表
- `startedAt`: 开始时间戳
- `completedAt`: 完成时间戳（可选）
- `duration`: 时长（分钟）
- `languageMode`: 语言模式

### UserProgress (用户进度)
- `examId`: 考试ID
- `wrongQuestionIds`: 错题ID列表
- `masteredQuestionIds`: 已掌握题目ID列表
- `stats`: 统计信息
  - `totalAnswered`: 总答题数
  - `totalCorrect`: 总正确数
  - `totalIncorrect`: 总错误数
  - `bySyllabusNode`: 按教学大纲节点的统计

## 🚀 开始使用

### 环境要求

- Node.js 18+ 
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

开发服务器支持热重载，修改代码后自动刷新。

### 构建生产版本

```bash
npm run build
npm start
```

构建完成后，生产服务器将在 `http://localhost:3000` 启动。

### 代码检查

```bash
npm run lint
```

## 📝 添加新考试

### 步骤

1. **创建考试目录**
   在 `public/content/exams/` 下创建新文件夹，文件夹名即为 `examId`（例如：`my-exam`）

2. **创建必需文件**
   在新文件夹中创建以下文件：
   
   - **`exam.json`** - 考试元数据和配置
     ```json
     {
       "id": "my-exam",
       "name": { "en": "My Exam", "zh": "我的考试" },
       "description": { "en": "...", "zh": "..." },
       "version": "1.0",
       "totalQuestions": 100,
       "examQuestionCount": 40,
       "examDuration": 60,
       "passingScore": 65,
       "rules": {
         "en": ["Rule 1", "Rule 2"],
         "zh": ["规则1", "规则2"]
       }
     }
     ```
   
   - **`syllabus.json`** - 教学大纲（层次结构）
     ```json
     {
       "id": "root",
       "title": { "en": "Root", "zh": "根节点" },
       "questionIds": [],
       "children": [
         {
           "id": "chapter-1",
           "title": { "en": "Chapter 1", "zh": "第一章" },
           "questionIds": ["q1", "q2"],
           "children": []
         }
       ]
     }
     ```
   
   - **`questions.en.json`** - 英文问题列表
     ```json
     [
       {
         "id": "q1",
         "question": { "en": "Question text?", "zh": "" },
         "options": [
           { "id": "opt1", "text": { "en": "Option A", "zh": "" } }
         ],
         "correctAnswers": ["opt1"],
         "explanation": { "en": "Explanation", "zh": "" },
         "syllabusNodeIds": ["chapter-1"]
       }
     ]
     ```
   
   - **`questions.zh.json`** - 中文问题列表（结构与英文相同，填充中文内容）

3. **注册考试**
   在 `public/content/exams/index.json` 中添加考试注册条目：
   ```json
   [
     {
       "id": "my-exam",
       "name": { "en": "My Exam", "zh": "我的考试" },
       "version": "1.0",
       "description": { "en": "...", "zh": "..." }
     }
   ]
   ```

### 注意事项

- `examId` 必须唯一
- 英文和中文问题文件中的问题ID必须一一对应
- 问题ID必须在教学大纲的 `questionIds` 中引用
- 确保所有双语字段都正确填写

## 部署到 Vercel

1. 将代码推送到 Git 仓库
2. 在 Vercel 中导入项目
3. Vercel 会自动检测 Next.js 并配置构建设置

## 📚 示例考试

项目包含 **ISTQB CTFL v4** 的示例内容，包含6个示例问题，涵盖以下主题：

- **测试基础** (Fundamentals of Testing)
- **软件开发生命周期中的测试** (Testing Throughout the Software Development Lifecycle)
- **静态测试** (Static Testing)

示例考试位于 `public/content/exams/istqb-ctfl-v4/`，可以作为添加新考试的参考模板。

## 📊 当前题目状态

### ISTQB CTFL v4 题目库
- **总题目数**: 399题（目标）
- **已解析**: 389题（97.5%）
- **完整题目**: 313题（英文选项完整）
- **状态**: ✅ 大部分题目已可用，剩余10题因PDF格式特殊需要手动处理

### 题目文件位置
- `public/content/exams/istqb-ctfl-v4/questions.en.json` - 英文题目（1.1MB）
- `public/content/exams/istqb-ctfl-v4/questions.zh.json` - 中文题目（1.1MB）

### PDF解析脚本
- **脚本**: `scripts/parse-istqb-pdf-v3.ts`
- **运行**: `npm run parse:istqb:v3`
- **解析报告**: `parse-report-v3.txt`（包含解析失败的题目详情）

### 使用说明
1. 题目文件已自动生成在 `public/content/exams/istqb-ctfl-v4/` 目录
2. 启动应用后即可使用这389题进行练习和考试
3. 如需补充剩余10题，可查看 `parse-report-v3.txt` 了解失败原因，然后手动添加

## 🔧 项目特性

### 架构设计

- **模块化设计**: 核心功能与UI分离
- **类型安全**: 完整的 TypeScript 类型定义
- **可扩展性**: 易于添加新考试和新功能
- **数据驱动**: 考试内容完全由 JSON 配置

### 存储机制

所有用户数据存储在浏览器 localStorage 中：
- 每个考试的进度独立存储
- 数据键格式：`exam_progress_{examId}`
- 支持清除浏览器数据来重置进度

### 题型支持

- ✅ **单选题** - 已完全支持
- 🔄 **多选题** - 数据模型已支持，UI待完善

## 📦 项目结构说明

```
src/
├── app/                    # Next.js 页面路由
│   ├── exams/             # 考试相关页面
│   └── globals.css        # 全局样式
├── components/            # 可复用组件
│   └── LanguageSwitcher.tsx
└── core/                 # 核心功能模块
    ├── types/            # TypeScript 类型定义
    ├── content/          # 内容加载逻辑
    ├── storage/          # 本地存储适配器
    └── store/            # Zustand 状态管理

public/
└── content/
    └── exams/            # 考试内容数据
```

## 🎨 UI/UX 特性

- 响应式设计，支持移动端和桌面端
- 清晰的视觉反馈（正确/错误答案高亮）
- 直观的导航和操作流程
- 实时进度显示
- 倒计时提醒

## 🔮 未来计划

- [ ] 支持多选题UI
- [ ] 添加题目收藏功能
- [ ] 支持导出学习报告
- [ ] 添加题目搜索功能
- [ ] 支持自定义考试参数
- [ ] 添加学习路径推荐
- [ ] 支持题目难度筛选

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📧 联系方式

如有问题或建议，请通过 Issue 反馈。
