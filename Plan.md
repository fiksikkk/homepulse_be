# HomePulse MVP Plan

## Summary

Собрать простой `NestJS + TypeScript` backend для HomePulse, который делает только мониторинг и отдаёт текущее состояние в dashboard.

Для `MVP` убираем всё, что усложняет запуск:

- без `PostgreSQL`
- без `Redis`
- без очередей
- без истории
- без алертов и уведомлений
- без интеграций с внешними системами

Основная цель `v1 MVP`: периодически проверять устройства и сервисы, держать их текущее состояние в памяти процесса и отдавать эти данные через REST + `SSE`.

## Scope

Что входит в `MVP`:

- мониторинг устройств по `ping`
- мониторинг сервисов по `HTTP` и `TCP`
- ручное описание конфигурации в локальном файле
- API для просмотра текущего статуса
- live-обновления через `SSE`
- запуск на `Raspberry Pi 3B+` без Docker

Что не входит:

- база данных
- user auth
- CRUD через UI
- история проверок
- retention
- алерты
- Telegram/webhook
- тяжёлые интеграции

## Target Architecture

### Runtime topology

На устройстве запускается один процесс:

- `homepulse-api.service` — HTTP API + scheduler + monitoring engine + SSE

Дополнительно:

- конфигурация мониторов хранится в `SQLite`
- логи идут в `journald`
- текущее состояние хранится только в памяти

### Why single process

Для `MVP` один процесс лучше, потому что:

- меньше памяти
- проще деплой
- меньше точек отказа
- не нужна синхронизация между `api` и `worker`

Если процесс перезапустится:

- конфиг перечитается с диска
- мониторинг стартует заново
- текущее состояние восстановится после первого цикла проверок

## Project Structure

```txt
homepulse-backend/
  src/
    main.ts
    app.module.ts

    common/
      config/
      dto/
      enums/
      logger/
      utils/

    modules/
      monitoring/
        monitoring.module.ts
        monitoring.service.ts
        monitoring.scheduler.ts
        monitoring.state.ts

      devices/
        devices.controller.ts
        devices.service.ts

      services/
        services.controller.ts
        services.service.ts

      realtime/
        realtime.module.ts
        realtime.controller.ts
        realtime.service.ts

      health/
        health.controller.ts

    integrations/
      ping/
      http/
      tcp/

    config/
      monitoring.config.ts

  config/

  scripts/
    deploy/
      install.sh
      setup-systemd.sh

  infra/
    systemd/
      homepulse-api.service

  test/
    unit/
    integration/
```

## Monitoring Model

Конфигурация мониторов хранится в `SQLite` и управляется через API.

Пример сущностей:

- `devices`
  - `id`
  - `name`
  - `host`
  - `type`
  - `checkIntervalSec`
- `services`
  - `id`
  - `name`
  - `host`
  - `port`
  - `protocol`
  - `path`
  - `timeoutMs`
  - `checkIntervalSec`

### Supported checks for MVP

- `ping`
- `http`
- `tcp`

### In-memory state

Для каждого объекта храним только актуальный snapshot:

- `status`: `up` | `down` | `unknown`
- `lastCheckedAt`
- `lastSuccessAt`
- `responseTimeMs`
- `statusCode` для `http`
- `errorMessage`, если проверка упала
- `consecutiveFailures`

Этого достаточно для первой версии dashboard без исторических графиков.

## API and Realtime

### REST API

Нужны только простые read-only endpoints:

- `GET /health`
- `GET /api/overview`
- `GET /api/devices`
- `GET /api/devices/:id`
- `GET /api/services`
- `GET /api/services/:id`

`GET /api/overview` возвращает:

- общее количество объектов
- сколько `up/down/unknown`
- список последних актуальных состояний

### SSE

Оставляем `SSE`, потому что:

- проще `WebSocket`
- легче для Pi
- достаточно для live dashboard

События:

- `snapshot` — полный текущий state при подключении
- `status_changed` — когда статус изменился
- `check_completed` — когда завершилась очередная проверка

## Scheduling

Без очередей и без `BullMQ`.

Планировщик внутри приложения:

- поднимает таймеры по `checkIntervalSec`
- ограничивает параллелизм
- не запускает повторную проверку того же объекта, если предыдущая ещё не завершилась

Рекомендуемые лимиты для `Raspberry Pi 3B+`:

- общая concurrency: `3-5`
- `ping`: до `5-8`
- `http/tcp`: до `2-3`

## Deployment Model

### Native install flow

1. Установить системные пакеты:
   - `nodejs`
   - `pnpm`
2. Собрать проект:
   - `pnpm install`
   - `pnpm build`
3. Подготовить конфиг:
   - `/opt/homepulse/current/data/homepulse.db`
4. Создать env:
   - `/etc/homepulse/homepulse.env`
5. Установить `systemd` unit:
   - `homepulse-api.service`
6. Включить автозапуск:
   - `systemctl enable --now homepulse-api`

### systemd unit

`homepulse-api.service`

- `ExecStart=/usr/bin/node /opt/homepulse/current/dist/main.js`
- `Restart=always`
- `RestartSec=5`
- `WorkingDirectory=/opt/homepulse/current`
- `EnvironmentFile=/etc/homepulse/homepulse.env`

## Configuration

Через env и локальный конфиг-файл.

Примеры env:

- `PORT=3000`
- `LOG_LEVEL=info`
- `DATABASE_PATH=/opt/homepulse/current/data/homepulse.db`
- `DEFAULT_TIMEOUT_MS=3000`
- `MAX_CONCURRENCY=4`

Важно:

- конфигурация валидируется на старте
- при невалидном конфиге приложение не должно запускаться молча

## MVP Delivery Plan

### Phase 1

- поднять `NestJS` проект
- добавить config/env validation
- добавить `health` endpoint
- настроить `systemd` deployment

### Phase 2

- описать структуру таблиц `monitor_groups` и `monitors`
- реализовать загрузку и валидацию конфигурации
- подготовить in-memory store для current state

### Phase 3

- реализовать `ping/http/tcp` checker-ы
- добавить scheduler
- добавить ограничение concurrency

### Phase 4

- сделать REST endpoints для overview/devices/services
- добавить mapping current state в API DTO

### Phase 5

- добавить `SSE`
- отправлять `snapshot`, `status_changed`, `check_completed`
- проверить обновление dashboard в реальном времени

### Phase 6

- провести оптимизацию под `Raspberry Pi`
- улучшить логирование и обработку ошибок
- подготовить стартовый production config

## Test Plan

Покрыть:

- валидацию конфига
- выполнение `ping/http/tcp` checks
- переходы статусов `unknown -> up/down`
- защиту от параллельного повторного запуска одной и той же проверки
- SSE event emission
- старт приложения с пустым и невалидным конфигом
- graceful shutdown

## Assumptions

- `MVP` живёт без БД и не хранит историю.
- После рестарта состояние считается временно потерянным, это допустимо для первой версии.
- Конфигурация меняется вручную через файл, а не через UI.
- Если `MVP` подтвердит ценность, следующий этап — добавить persistence и alerts поверх уже готового monitoring core.
