# Session Engine

通用的会话引擎，提供纯函数式的API来管理练习和考试会话。不包含UI逻辑，可以轻松集成到任何前端框架中。

## 核心特性

- ✅ **纯函数设计** - 所有核心功能都是纯函数，易于测试和组合
- ✅ **类型安全** - 完整的TypeScript类型定义
- ✅ **可扩展** - 支持未来问题类型扩展（single/multi choice）
- ✅ **持久化** - 支持localStorage持久化会话状态
- ✅ **计时器支持** - 考试模式倒计时功能

## 文件结构

```
src/core/engine/
├── sessionEngine.ts    # 核心会话引擎（纯函数）
├── scoring.ts          # 评分逻辑
├── sessionStore.ts     # 会话状态管理包装器
├── timer.ts            # 计时器工具
├── demo.ts             # 使用示例
├── index.ts            # 统一导出
└── __tests__/
    └── scoring.test.ts # 单元测试
```

## 核心API

### 创建会话

```typescript
import { createPracticeSession, createExamSession } from '@/core/engine';

// 创建练习会话
const practiceSession = await createPracticeSession('istqb-ctfl-v4', {
  syllabusNodeId: 'ch1',
  languageMode: 'both', // 'en' | 'zh' | 'both'
});

// 创建考试会话
const examSession = await createExamSession('istqb-ctfl-v4', seed);
```

### 回答问题

```typescript
import { getCurrentQuestion, answerCurrentQuestion } from '@/core/engine';

// 获取当前问题
const question = getCurrentQuestion(session);

// 回答问题
const result = answerCurrentQuestion(session, ['A']); // 返回 { isCorrect: boolean, updatedState: SessionState }
```

### 导航

```typescript
import { nextQuestion, previousQuestion, jumpToQuestion } from '@/core/engine';

// 下一题
const nextSession = nextQuestion(session);

// 上一题
const prevSession = previousQuestion(session);

// 跳转到指定题目
const jumpedSession = jumpToQuestion(session, 5);
```

### 完成考试

```typescript
import { finishExam } from '@/core/engine';

const result = finishExam(examSession, 65); // 65% 通过分数
// 返回: { total, correct, incorrect, percentage, passed, passThreshold, timeSpent, completedAt }
```

## 使用 SessionStore 包装器

`SessionStore` 提供了更简单的API，并自动处理localStorage持久化：

```typescript
import { SessionStore } from '@/core/engine';

const store = new SessionStore('istqb-ctfl-v4');

// 创建练习会话
await store.createPractice({
  syllabusNodeId: 'ch1',
  languageMode: 'both',
});

// 获取当前问题
const question = store.getCurrentQuestion();

// 回答问题
const isCorrect = store.answerQuestion(['A']);

// 导航
store.next();
store.previous();
store.jumpTo(5);

// 完成考试
const result = store.finish(65);
```

## 评分系统

评分模块支持单选择题和多选择题：

```typescript
import { scoreQuestion } from '@/core/engine';

// 单选择题
const isCorrect = scoreQuestion(question, ['A']);

// 多选择题
const isCorrect = scoreQuestion(multiQuestion, ['A', 'C']);
```

## 计时器功能

```typescript
import { createTimer, getRemainingTime, formatTime } from '@/core/engine';

// 创建计时器（60分钟）
const timer = createTimer(60);

// 获取剩余时间（秒）
const remaining = getRemainingTime(timer);

// 格式化时间显示
const formatted = formatTime(remaining); // "59:30"

// 保存到localStorage
saveTimerToStorage('istqb-ctfl-v4', timer);

// 从localStorage加载
const savedTimer = loadTimerFromStorage('istqb-ctfl-v4');
```

## 设计原则

1. **纯函数优先** - 核心逻辑都是纯函数，无副作用
2. **不可变状态** - 所有状态更新都返回新对象
3. **类型安全** - 完整的TypeScript类型定义
4. **可扩展性** - 支持未来问题类型扩展
5. **持久化** - 自动保存到localStorage

## 测试

运行评分测试：

```typescript
import { runAllScoringTests } from '@/core/engine/__tests__/scoring.test';

runAllScoringTests(); // 返回 true/false
```

## 示例

查看 `demo.ts` 文件了解完整的使用示例。
