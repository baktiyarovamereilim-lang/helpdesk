import { prisma } from '../config/db.js';
import { ENV } from '../config/env.js';

export interface AIResponse {
  answer: string;
  sourceDocs?: string[];
  suggestedTicketDraft?: {
    title: string;
    category: string;
    priority: string;
    description: string;
  } | null;
  needsHumanSupport?: boolean;
}

// Built-in 1C knowledge base fallback when external API is offline or key not provided
const DEFAULT_1C_KNOWLEDGE = [
  {
    keywords: ['закрытие месяца', 'ошибка при закрытии', 'месяц не закрывается', '300.00'],
    category: 'ONEC_ERROR',
    title: 'Ошибка при выполнении регламентной операции «Закрытие месяца» в 1С',
    solution: `### Порядок решения ошибки «Закрытие месяца» в 1С:Бухгалтерия:

1. **Проверьте хронологию проведения документов:**
   - Перейдите: *Операции* → *Закрытие месяца* → *Перепроведение документов за период*.
   - Убедитесь, что нет документов, проведенных «задним числом» без восстановления последовательности.

2. **Проверьте отрицательные остатки на счетах 1300, 2010, 8110:**
   - Сформируйте отчёт *Оборотно-сальдовая ведомость по счёту*.
   - Если обнаружены красные (отрицательные) остатки — операция корректировки себестоимости не сможет распределить затраты.

3. **Проверьте установку порядка подразделений:**
   - Откройте регистр сведений *Порядок подразделений для закрытия счетов*.

Если ошибка сохраняется, нажмите **«Создать заявку»** ниже — специалист Alias-Soft подключится через удалённый доступ и проверит проводки.`,
  },
  {
    keywords: ['блокировка', 'транзакция', 'deadlock', 'ошибка блокировки', 'конфликт блокировок'],
    category: 'DATABASE_ISSUE',
    title: 'Конфликт блокировок транзакций в 1С / PostgreSQL',
    solution: `### Устранение конфликта блокировок:

1. **Причина:** Несколько пользователей одновременно пытаются изменить один и тот же объект (например, регистр накопления или документ реализации).
2. **Первоочередные действия:**
   - В консоли администрирования 1С проверьте список активных сеансов.
   - Завершите зависшие фоновые задания (например, автоматическую синхронизацию или полнотекстовый поиск).
3. **Для клиент-серверного варианта (PostgreSQL):**
   - Убедитесь, что параметр \`max_locks_per_transaction\` в postgresql.conf установлен не менее 256.
   - Проверьте таймаут блокировки в 1С: установите управляемый режим блокировок данных.

Если сбой повторяется у нескольких пользователей, создайте заявку для настройки блокировок на сервере Alias-Soft.`,
  },
  {
    keywords: ['обновление', 'обновить 1с', 'релиз', 'типовая', 'нетиповая'],
    category: 'UPDATES',
    title: 'Регламент обновления конфигурации 1С',
    solution: `### Рекомендации Alias-Soft перед обновлением 1С:

1. **Создайте резервную копию информационной базы (Архив):**
   - Запустите *1С:Предприятие* в режиме *Конфигуратор*.
   - Меню *Администрирование* → *Выгрузить информационную базу...* (файл .dt) или бэкап средствами PostgreSQL.
2. **Проверьте признак изменения:**
   - Если в конфигураторе возле объектов стоит замок — конфигурация типовая.
   - Если замок снят или есть доработки от Alias-Soft — прямое накатывание типового cfu может затереть персональные модули!
3. **Обновление через специалиста:**
   - Для нетиповых баз рекомендуется поручить обновление разработчику Alias-Soft.`,
  },
  {
    keywords: ['эсф', 'ис эсф', 'электронные счета-фактуры', 'сертификат', 'эцп', 'нцэс'],
    category: 'CONFIGURATION',
    title: 'Ошибки обмена с ИС ЭСФ в Казахстане',
    solution: `### Проверка соединения и подписи ИС ЭСФ:

1. **Срок действия сертификатов ЭЦП (ГОСТ / RSA):**
   - Проверьте срок действия ключей GOST/AUTH в *Администрирование* → *Настройки электронных счетов-фактур*.
2. **Модуль криптографии:**
   - Проверьте запуск приложения NCALayer на компьютере пользователя или сервере.
3. **Криптографическая библиотека:**
   - Убедитесь, что установлена актуальная версия модуля интеграции с ИС ЭСФ от КГД РК.`,
  },
];

export async function processAIChat(
  userMessage: string,
  _history: any[] = []
): Promise<AIResponse> {
  const clean = userMessage.toLowerCase();

  // 1. Search knowledge base in DB first
  try {
    const dbArticles = await prisma.aIKnowledgeBase.findMany({
      where: { isActive: true },
    });

    for (const art of dbArticles) {
      const match = art.keywords.some(kw => clean.includes(kw.toLowerCase()));
      if (match) {
        return {
          answer: art.answer,
          sourceDocs: art.sourceDoc ? [art.sourceDoc] : ['База знаний Alias-Soft'],
          suggestedTicketDraft: {
            title: art.question,
            category: art.category,
            priority: 'MEDIUM',
            description: `Обращение сформировано из диалога с ALIAS AI:\nВопрос: ${userMessage}\nРекомендации рассмотрены.`,
          },
        };
      }
    }
  } catch (err) {
    // If DB offline/empty, fallback to default
  }

  // 2. Search default 1C knowledge base
  for (const item of DEFAULT_1C_KNOWLEDGE) {
    const matched = item.keywords.some(kw => clean.includes(kw));
    if (matched) {
      return {
        answer: item.solution,
        sourceDocs: ['Регламент технической поддержки Alias-Soft 1C'],
        suggestedTicketDraft: {
          title: item.title,
          category: item.category,
          priority: 'HIGH',
          description: `Проблема: ${userMessage}\nКонтекст: Диагностика выполнена через ALIAS AI. Требуется вмешательство специалиста.`,
        },
      };
    }
  }

  // 3. If external LLM API key is configured (Gemini API)
  if (ENV.AI_API_KEY && ENV.AI_PROVIDER === 'gemini') {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${ENV.AI_MODEL}:generateContent?key=${ENV.AI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Ты — ALIAS AI, специализированный интеллектуальный ассистент технической поддержки компании Alias-Soft (Казахстан). 
Ты помогаешь бухгалтерам, экономистам и системным администраторам решать задачи по 1С (Бухгалтерия для Казахстана, ЗУП, УТ, ERP, сервер PostgreSQL, интеграция ИС ЭСФ).
Отвечай вежливо, профессионально и структурированно с пошаговыми инструкциями.
Если проблема связана с повреждением базы данных или требует программирования, четко порекомендуй создать тикет в поддержку Alias-Soft.
Вопрос пользователя: "${userMessage}"`,
                  },
                ],
              },
            ],
          }),
        }
      );

      if (response.ok) {
        const json: any = await response.json();
        const generatedText = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (generatedText) {
          return {
            answer: generatedText,
            sourceDocs: ['ALIAS AI 1C Engine'],
            suggestedTicketDraft: {
              title: userMessage.slice(0, 60),
              category: 'ONEC_ERROR',
              priority: 'MEDIUM',
              description: userMessage,
            },
          };
        }
      }
    } catch (e) {
      console.error('Gemini API fetch error, falling back to local reasoning:', e);
    }
  }

  // 4. Intelligent default response with ticket draft
  return {
    answer: `Здравствуйте! Я зафиксировал ваш вопрос по 1С:
> *«${userMessage}»*

Для решения этого вопроса:
1. Сохраните точный текст или снимок экрана с системной ошибкой (код ошибки или стек вызова конфигуратора).
2. Проверьте, повторяется ли ошибка под правами Администратора 1С.
3. Если ошибка возникла после ввода конкретного документа, проверьте заполнение всех обязательных реквизитов.

Хотите, чтобы я передал этот запрос дежурному инженеру Alias-Soft? Вы можете нажать кнопку **«Создать заявку на основе диалога»** прямо сейчас, и все данные автоматически подставятся в форму обращения.`,
    needsHumanSupport: true,
    suggestedTicketDraft: {
      title: userMessage.length > 50 ? `${userMessage.slice(0, 47)}...` : userMessage,
      category: 'ONEC_ERROR',
      priority: 'MEDIUM',
      description: `Вопрос клиента в ALIAS AI:\n${userMessage}\n\nТребуется консультация инженера поддержки 1С.`,
    },
  };
}
