## v4.0.0

- Подняли минимальную версию Node.js для CLI до 22.20.0. Создаваемым проектам требуется Node.js `^20.19.0 || >=22.12.0` в соответствии с требованиями Vite.
- Добавили необязательную настройку скиллов VK Mini Apps и VKUI и двух MCP-серверов с единым выбором ИИ-клиентов при создании приложения.
- Добавили параметры `--ai`, `--ai=clients`, `--no-ai` и `--list-ai-agents`.

## v3.0.0

- Перевели шаблоны на `@vkontakte/vkui@8`, обновили `@vkontakte/vk-mini-apps-router`, `@vkontakte/icons`.
- Из зависимостей удален `@vkontakte/vk-tunnel`
- Удален шаблон `vkui-only`, актуальный шаблон есть в репозитории [vkui](https://github.com/VKCOM/VKUI/tree/master/examples)

## v2.1.1

- Технический релиз

## v2.1.0

- Перевели шаблоны на `@vkontakte/vkui@7`, обновили `@vkontakte/vk-mini-apps-router`, `@vkontakte/icons` и `@vkontakte/vk-tunnel`.

## v2.0.10

- Добавили настройки vite для hot-reload @vkontakte/vk-tunnel.

## v2.0.7

- Обновили версию и скрипт запуска утилиты @vkontakte/vk-tunnel.

## v2.0.6

- Добавили в devDependencies обновленный @vkontakte/vk-tunnel.

## v2.0.5

- Исправили ошибки сборки для архива odr.

## v2.0.4

- Обновили сборку, чтобы полученный при запуске [vk-miniapps-deploy](https://github.com/VKCOM/vk-miniapps-deploy) архив мог использоваться в odr.

## v2.0.3

- 26.02.2024 - Публикация. Описание можно найти в [документации](https://dev.vk.ru/ru/mini-apps/getting-started/create-vk-mini-app).
