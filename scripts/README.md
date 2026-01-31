# PDF Parser Scripts

## ISTQB PDF Parser

解析ISTQB PDF文件并转换为JSON格式的脚本。

### 安装依赖

首先安装必要的依赖：

```bash
npm install
```

这会安装 `pdf-parse` 和 `tsx` 等必要的依赖。

### 使用方法

#### 方法1: 调试PDF内容（推荐先运行）

在解析之前，先查看PDF的原始文本格式：

```bash
npm run debug:pdf
```

这会生成两个调试文件：
- `debug-english-pdf.txt` - 英文PDF的完整文本
- `debug-chinese-pdf.txt` - 中文PDF的完整文本

查看这些文件可以帮助理解PDF的实际格式，便于调整解析逻辑。

#### 方法2: 运行原始解析脚本

```bash
npm run parse:istqb
```

#### 方法3: 运行改进版解析脚本（V2）

改进版本有更好的题目识别和选项提取逻辑：

```bash
npm run parse:istqb:v2
```

### 输入文件

脚本期望以下PDF文件存在于指定位置：

- **中文PDF**: `/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 399题 中文.pdf`
- **英文PDF**: `/Users/swj_795/Desktop/ISTQB-ISTQB-CTFL 英文.pdf`

### 输出文件

解析完成后，会在以下位置生成文件：

- `src/content/exams/istqb-ctfl-v4/questions.en.json` - 英文问题（包含双语内容）
- `src/content/exams/istqb-ctfl-v4/questions.zh.json` - 中文问题（包含双语内容）
- `parse-report.txt` 或 `parse-report-v2.txt` - 解析错误报告
- `debug-english-pdf.txt` - 英文PDF原始文本（调试用）
- `debug-chinese-pdf.txt` - 中文PDF原始文本（调试用）

### 解析逻辑

脚本会：

1. **提取文本**: 从PDF中提取所有文本内容
2. **识别题目**: 通过题号模式（Q1, Question 1, 1.等）识别题目
3. **解析结构**: 提取题干、选项（A-D）、答案、解释
4. **匹配题目**: 通过题号匹配中英文题目，确保questionId一致
5. **生成JSON**: 转换为符合schema的JSON格式

### 题目ID格式

题目ID格式为：`istqb-ctfl-v4-q0001`（题号补零到4位）

例如：
- Q1 → `istqb-ctfl-v4-q0001`
- Q10 → `istqb-ctfl-v4-q0010`
- Q100 → `istqb-ctfl-v4-q0100`

### 错误处理

如果解析失败，错误信息会记录到 `parse-report.txt`，包括：

- 页码（估算）
- 题号（如果识别到）
- 错误原因
- 原始文本片段

### 自定义配置

如需修改配置，编辑 `scripts/parse-istqb-pdf.ts` 中的常量：

```typescript
const EXAM_ID = 'istqb-ctfl-v4';
const CHINESE_PDF_PATH = '/path/to/chinese.pdf';
const ENGLISH_PDF_PATH = '/path/to/english.pdf';
const OUTPUT_DIR = path.join(__dirname, '../src/content/exams/istqb-ctfl-v4');
```

### 注意事项

1. **PDF格式**: 脚本使用启发式方法解析，如果PDF格式特殊，可能需要调整正则表达式
2. **题号匹配**: 确保中英文PDF的题号格式一致，否则可能无法正确匹配
3. **选项格式**: 脚本期望选项格式为 `A.`, `B.`, `C.`, `D.` 或 `A)`, `B)`, `C)`, `D)`
4. **答案格式**: 答案应为单个字母 A, B, C, 或 D

### 故障排除

如果解析结果不理想：

1. **运行调试脚本**: 先运行 `npm run debug:pdf` 查看PDF的原始文本格式
2. **检查错误报告**: 查看 `parse-report.txt` 或 `parse-report-v2.txt` 了解哪些题目解析失败
3. **查看原始文本**: 检查 `debug-english-pdf.txt` 和 `debug-chinese-pdf.txt` 了解PDF的实际格式
4. **调整解析逻辑**: 根据实际格式修改脚本中的正则表达式
5. **手动修正**: 可以手动编辑生成的JSON文件进行修正

### V2改进版本特性

V2版本包含以下改进：

- ✅ 更智能的题目块识别（通过题号位置定位）
- ✅ 更灵活的选项识别（支持多种格式）
- ✅ 更好的中英文题目匹配
- ✅ 更详细的错误报告
- ✅ 更健壮的文本清理逻辑

### 脚本文件说明

- `parse-istqb-pdf.ts` - 原始解析脚本
- `parse-istqb-pdf-v2.ts` - 改进版解析脚本（推荐使用）
- `debug-pdf.ts` - PDF调试工具，用于查看原始文本格式
