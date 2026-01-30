# Zustand Stores

两个主要的Zustand store用于管理应用状态和会话状态。

## useAppStore - 全局应用状态

管理全局应用级别的状态，包括选中的考试和语言模式。

### 状态

- `selectedExamId: string | null` - 当前选中的考试ID
- `languageMode: 'en' | 'zh' | 'both'` - 语言显示模式

### 使用示例

```typescript
import { useAppStore } from '@/core/store';

function MyComponent() {
  const { selectedExamId, languageMode, setSelectedExamId, setLanguageMode } = useAppStore();
  
  return (
    <div>
      <select value={selectedExamId || ''} onChange={(e) => setSelectedExamId(e.target.value)}>
        {/* options */}
      </select>
      
      <button onClick={() => setLanguageMode('en')}>English</button>
      <button onClick={() => setLanguageMode('zh')}>中文</button>
      <button onClick={() => setLanguageMode('both')}>Both</button>
    </div>
  );
}
```

### 持久化

状态自动保存到localStorage (`app_store`)，在页面刷新后保持。

---

## useSessionStore - 会话状态（每个考试）

管理每个考试的会话状态，包括练习和考试模式。

### 使用方式

```typescript
import { useSessionStore } from '@/core/store';

function PracticePage({ examId }: { examId: string }) {
  const sessionStore = useSessionStore(examId);
  
  const {
    sessionState,
    currentQuestion,
    startPractice,
    answer,
    next,
    prev,
    finish,
    reset,
  } = sessionStore;
  
  // 开始练习
  const handleStart = async () => {
    await startPractice(examId, {
      syllabusNodeId: 'ch1',
      languageMode: 'both',
    });
  };
  
  // 回答问题
  const handleAnswer = (selectedKeys: string[]) => {
    const isCorrect = answer(selectedKeys);
    console.log('Answer correct:', isCorrect);
  };
  
  // 完成考试
  const handleFinish = () => {
    const result = finish(65); // 65% 通过分数
    if (result) {
      console.log('Exam result:', result);
    }
  };
  
  return (
    <div>
      {currentQuestion && (
        <div>
          <h2>{currentQuestion.stem.en}</h2>
          {currentQuestion.options.map(opt => (
            <button key={opt.key} onClick={() => handleAnswer([opt.key])}>
              {opt.text.en}
            </button>
          ))}
        </div>
      )}
      
      <button onClick={handleStart}>Start Practice</button>
      <button onClick={() => next()}>Next</button>
      <button onClick={() => prev()}>Previous</button>
      <button onClick={handleFinish}>Finish</button>
    </div>
  );
}
```

### API

#### Actions

- `startPractice(examId, filters)` - 开始练习会话
- `startExam(examId, seed?)` - 开始考试会话
- `answer(selectedKeys)` - 回答当前问题，返回是否正确
- `next()` - 移动到下一题
- `prev()` - 移动到上一题
- `jumpTo(index)` - 跳转到指定题目
- `finish(passThreshold)` - 完成考试并返回结果
- `reset()` - 重置会话

#### 错题本 Actions

- `removeWrongQuestion(questionId)` - 从错题本移除
- `markMastered(questionId)` - 标记为已掌握
- `unmarkMastered(questionId)` - 取消已掌握标记
- `getWrongQuestions()` - 获取错题列表
- `getMasteredQuestions()` - 获取已掌握题目列表

#### Timer Actions (考试模式)

- `updateTimer(timeRemaining)` - 更新剩余时间（秒）

### 持久化

会话状态自动保存到localStorage：
- `lastSession:{examId}` - 最后会话状态
- `progress:{examId}` - 用户进度
- `wrong:{examId}` - 错题列表

---

## Next.js Hydration 处理

所有store都使用安全的localStorage访问，自动处理SSR/hydration问题：

```typescript
import { useHydratedStore } from '@/core/store/useHydratedStore';
import { useAppStore } from '@/core/store';

function MyComponent() {
  // 在客户端hydrated之前返回null
  const appStore = useHydratedStore(() => useAppStore());
  
  if (!appStore) {
    return <div>Loading...</div>;
  }
  
  return <div>{appStore.selectedExamId}</div>;
}
```

或者使用默认值：

```typescript
import { useSafeStore } from '@/core/store/useHydratedStore';
import { useAppStore } from '@/core/store';

function MyComponent() {
  const selectedExamId = useSafeStore(
    () => useAppStore(state => state.selectedExamId),
    null
  );
  
  return <div>{selectedExamId || 'No exam selected'}</div>;
}
```

---

## 错题本逻辑

### 自动添加错题

当用户答错问题时，题目ID会自动添加到错题本：

```typescript
const isCorrect = sessionStore.answer(['A']);
// 如果isCorrect为false，题目会自动添加到错题本
```

### 手动管理错题

```typescript
// 从错题本移除
sessionStore.removeWrongQuestion('question-id');

// 标记为已掌握（会从错题本移除）
sessionStore.markMastered('question-id');

// 取消已掌握标记
sessionStore.unmarkMastered('question-id');

// 获取错题列表
const wrongQuestions = sessionStore.getWrongQuestions();
```

---

## 存储键格式

所有数据按examId存储在localStorage中：

- `progress:{examId}` - 用户进度（统计、错题、已掌握）
- `wrong:{examId}` - 错题ID列表
- `lastSession:{examId}` - 最后会话状态
- `app_store` - 全局应用状态

---

## 注意事项

1. **客户端组件**: 所有使用store的组件必须是客户端组件（`'use client'`）
2. **Hydration**: 使用`useHydratedStore`或`useSafeStore`处理SSR
3. **ExamId**: `useSessionStore`需要examId参数，每个考试有独立的store实例
4. **持久化**: 所有状态自动持久化，无需手动保存
