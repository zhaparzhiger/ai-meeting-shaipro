# AI Meeting Agent Backend

Агентная архитектура для автоматической обработки записей встреч и создания задач в Jira.

## Архитектура

### Агенты

1. **Speech Agent (ASR)** - Расшифровка аудио с помощью Whisper
2. **OCR Agent** - Извлечение текста с экрана через PaddleOCR  
3. **Task Extractor Agent** - Выделение задач с помощью LLaMA + RAG
4. **Jira Agent** - Создание задач в Jira через REST API
5. **Coordinator Agent** - Оркестрация всего пайплайна
6. **ChatBot Agent** - Интерфейс для общения с командой

### MCP (Model Context Protocol)

Универсальный слой для интеграции с внешними сервисами:
- Zoom API
- Jira API  
- Shai Pro API
- Slack API

## Запуск

\`\`\`bash
cd express
npm install
npm start
\`\`\`

Сервер запустится на порту 3001.

## API Endpoints

- `POST /api/process-meeting` - Обработка записи встречи
- `GET /api/agents/status` - Статус всех агентов
- `POST /api/chat` - Общение с ChatBot агентом
- `GET /api/mcp/connectors` - Статус MCP коннекторов

## Технологии

- **ASR**: Whisper (OpenAI)
- **OCR**: PaddleOCR (Baidu)  
- **NLP**: LLaMA-2-13B
- **Integration**: MCP + REST APIs
- **Queue**: Redis (для отказоустойчивости)

## Особенности

- Горизонтальное масштабирование агентов
- Отказоустойчивость через очереди
- Модульная архитектура
- Open-source стек
- Поддержка русского языка
