# 记忆系统升级计划

## 目标
1. 超长期记忆：持久化、时间衰减曲线、重要记忆永不遗忘、低频归档
2. 回复超级拟人：记住用户偏好、关系亲密度语气调整、主动回忆
3. 情感系统：情感标签 + 强度、情绪感知回应、热度与情感关联

## 当前问题
- `MemoryItem` 只有 `title, heat, emotion`，缺少内容、重要性、频率、情感强度
- 热度衰减是简单的线性 `0.5/hour`，没有曲线
- 记忆提取靠正则，覆盖面极窄
- 搜索只有关键词匹配，无语义理解
- `updateMemories` 对每条消息都建记忆，噪音大
- 没有归档机制，没有跨会话整合

## 改进方案

### 1. MemoryItem 类型扩展 (types.ts)
新增字段：
- `content: string` — 记忆详细内容（不只截断标题）
- `importance: number` (0-100) — 重要性评分
- `frequency: number` — 被提及/引用次数
- `emotionIntensity: number` (0-100) — 情感强度
- `archived: boolean` — 是否归档
- `tags: string[]` — 分类标签
- `createdAt: number` — 创建时间
- `sourceMessageIds: string[]` — 来源消息ID

### 2. 热度衰减曲线 (memoryClient.ts)
- 使用指数衰减：`heat = baseHeat * exp(-λ * hours)`
- 重要性越高，衰减越慢（λ 越小）
- 高频记忆衰减更慢
- `importance > 80` 的记忆设最低热度下限 20

### 3. 智能记忆提取 (memoryClient.ts)
- 扩展正则模式（更多个人信息、经历、偏好）
- 基于 AI 的关键信息提取（通过 system prompt）
- 情感强度计算（基于关键词和感叹号等）
- 重要性评估（个人信息 > 情感表达 > 日常描述）

### 4. 记忆搜索增强 (memoryClient.ts)
- 支持跨会话搜索
- 相关性评分 = 关键词匹配 * 0.4 + 热度 * 0.3 + 重要性 * 0.3
- 自动回忆机制：高频记忆定期注入上下文

### 5. 归档机制 (memoryClient.ts + memory.rs)
- `heat < 10` 且 `frequency < 2` 的记忆标记归档
- 归档记忆不参与日常搜索，但可被唤醒
- 归档记忆被引用时自动解除归档

### 6. AI 上下文优化 (aiClient.ts)
- system prompt 增加记忆回忆指导
- 根据记忆情感标签调整 AI 回复语气
- 注入关系亲密度信息
- 指导 AI 主动引用过去记忆

### 7. updateMemories 重写 (App.tsx)
- 不再对每条消息都建记忆
- 用户消息：提取有意义的信息点
- AI 回复：只在回复涉及重要话题时建记忆
- 去重：相似内容合并而非新建
- 频率更新：已有记忆被提到时更新频率

## 修改文件清单
1. `src/types.ts` — MemoryItem 类型扩展
2. `src/memoryClient.ts` — 热度曲线、智能提取、搜索增强、归档
3. `src-tauri/src/memory.rs` — SQLite schema 升级
4. `src/aiClient.ts` — system prompt 优化
5. `src/App.tsx` — updateMemories 重写
