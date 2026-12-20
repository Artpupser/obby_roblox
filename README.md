# Flamework Template

👋 Hey! This is a pre-configured template you can use for your projects that use [Flamework](https://fireboltofdeath.dev/docs/flamework/).

## Usage

First, create the folder on your computer where you want your project to be stored.

Then, open a terminal at that directory and run the following commands:

```console
npx degit rbxts-flamework/template
npm i
```

That's it! The template has been installed. For further information on how to use Flamework in your project, please see [here](https://fireboltofdeath.dev/docs/flamework).


## Commands


- Билд и отслеживание изменений
```sh
npm.cmd run build
npm.cmd run watch
```

- Запуск через visual studio code plugin
```sh
> Rojo: OpenMenu
```
## AI-агенты: общий контекст для команды

После получения изменений из Git выполните обычную установку зависимостей
из корня проекта (рекомендуется Node.js 22 или новее):

```sh
npm ci
```

Никаких глобальных npm-пакетов, MCP-серверов, ключей API или отдельных
учётных записей для этих инструментов не требуется. Они работают локально.
Новый сеанс Codex подхватит правила из `AGENTS.md` и навыки из `.agents/skills/`.
В других редакторах с агентами используйте те же npm-команды и правила проекта.

| Команда | Назначение |
|---|---|
| `npm run --silent ai:map` | Карта файлов и объявлений TypeScript с номерами строк |
| `npm run --silent ai:search -- "CurrencyService update"` | Поиск подходящих файлов и диапазонов строк |
| `npm run --silent ai:context -- "CurrencyService update" --scope server --budget 1200` | Релевантные исходные фрагменты с лимитом токенов |
| `npm run --silent ai:stats` | Количество файлов, строк и токенов исходников |
| `npm run --silent ai:bench` | Сравнение полного объёма исходников с выбранными фрагментами |
| `npm run ai:test` | Автоматические тесты инструментов |

Для поиска можно задать `--scope client`, `--scope server` или `--scope shared`
(по умолчанию весь `src/`). Параметр `--limit` ограничивает число результатов
поиска или фрагментов, а `--budget` — токены текстового результата карты,
поиска или контекста. По умолчанию бюджет поиска — 800, карты и контекста — 1600.
На Windows в PowerShell при необходимости используйте `npm.cmd` вместо `npm`.

### Что используется

- [MiniSearch](https://lucaong.github.io/minisearch/) — локальный текстовый
  поиск по исходникам, именам символов и путям с ранжированием.
- [gpt-tokenizer](https://github.com/niieani/gpt-tokenizer) — подсчёт токенов
  кодировки `o200k_base` и ограничение вывода.
- TypeScript Compiler API (уже установлен в проекте) — извлечение
  объявлений, методов и их номеров строк из AST.

Новые версии dev-зависимостей закреплены в `package.json` и
`package-lock.json`. Инструменты расположены вне `src/`, поэтому не
компилируются в Luau и не подключаются в Roblox. Индекс перестраивается
на каждом вызове непосредственно из актуальных исходников; кеш не нужен.
Поиск не отправляет исходный код сторонним службам и не читает
`node_modules/`, `out/`, `include/`, сгенерированные файлы и скрытые каталоги.

Результаты поиска и контекста — подсказки для навигации. Они не заменяют
чтение нужных исходных файлов, проверку зависимостей и сборку игры.
Бенчмарк измеряет только текст исходников/вывода инструмента, а **не**
фактический расход токенов всего сеанса агента: запросы, ответы, служебные
сообщения, рассуждения и разные модели могут менять результат.

После обновления проекта достаточно выполнить `npm ci` и открыть новый
сеанс агента. Не добавляйте `node_modules/`, `out/`, `include/` и
`flamework.build` в Git. Все общие настройки, навыки и скрипты хранятся
в репозитории.

### Проверка до миграции UI (предыдущая версия проекта)

На 13 TypeScript-файлах (967 строк) полный текст исходников с путями
содержит 9 429 токенов в кодировке `o200k_base`.

| Запрос (бюджет 1600) | Токены контекста | Меньше полного текста |
|---|---:|---:|
| CurrencyService save | 446 | 95,3% |
| LeaderboardService readRanks | 621 | 93,4% |
| attachFriendList | 1 438 | 84,7% |

Эти цифры относились к предыдущей версии до миграции UI. Текущий результат можно получить командой `npm run --silent ai:bench`.
При изменении исходников результаты будут отличаться. Проверки:
`npm ci --ignore-scripts`, `npm run ai:test` (7 тестов) и `npm run build`
в чистой копии завершились успешно.

## UI: React, готовые компоненты и оптимизация

Установите зависимости в корне проекта: `npm ci`. Затем `npm run build`
и синхронизируйте Rojo как обычно. Для Windows PowerShell при необходимости
используйте `npm.cmd`.

| Пакет | Назначение |
|---|---|
| `@rbxts/react` | Декларативные интерфейсы, состояние, memo-компоненты |
| `@rbxts/react-roblox` | React root и привязка UI к Roblox Instances |
| `@rbxts/pretty-react-hooks` | Готовые хуки для событий, интервалов и debounce |
| `@rbxts/janitor` | Очистка подключений, React roots и внешних ресурсов |

Версии закреплены в package.json и package-lock.json. В Rojo добавлен
путь `@rbxts-js` с зависимостями React Lua; вручную устанавливать
библиотеки в Studio не требуется. Версии roblox-ts и Flamework не менялись.

### Структура

- `src/client/ui/components.ts` — Label, Button, Avatar, Screen, ModalPanel,
  corner, stroke и короткий вызов `h = React.createElement`.
- `src/client/ui/theme.ts` — общие цвета текущего дизайна.
- `src/client/ui/layout.ts` — адаптивные размеры и пагинация.
- `src/client/ui/hooks.ts`, `mount.ts` — безопасные подписки и React roots.
- `src/client/ui/currency-hud.ts`, `profile.ts`, `leaderboard.ts`,
  `src/client/friend-list.ts` — переведённые на React игровые экраны.

Используйте обычный TypeScript и `h(Component, props, children)`, а не JSX:
roblox-ts 2.3 поддерживает только старый Roact JSX-трансформер. Например:

```ts
import { Button, h } from "./components";
import { colors } from "./theme";

export function ExampleButton() {
    return h(Button, {
        text: "Open",
        size: UDim2.fromOffset(160, 44),
        background: colors.slate,
        onActivated: () => print("Opened"),
    });
}
```

Список друзей и рейтинг используют стабильные ключи, memo-компоненты и
UIListLayout с автоматическим размером прокрутки вместо уничтожения всех
строк на каждом обновлении. Поиск друзей фильтруется после 150 мс паузы.
Рейтинг декодирует JSON при изменении снимка и обновляется по событиям.
Hover профиля проверяется раз в 100 мс, а закрытый профиль не обновляет
время. Данные и серверные сервисы не изменены.

### Проверки

```sh
npm run ui:test
npm run ai:test
npm run build
```

Тесты UI проверяют расчёты адаптивного масштаба для разных экранов,
пагинацию, состояния списка друзей и интеграцию React/Rojo. Они не
заменяют проверку интерфейса в Roblox Studio.

После синхронизации через Rojo проверьте в Studio:
- баланс и ошибки валюты, повторный вход/respawn, открытие списка друзей;
- поиск, загрузку, retry, Show more, открытие/закрытие системного invite prompt;
- клик/тап на персонажа, подсветку, профиль и закрытие;
- Weekly/Monthly, прокрутку рейтинга, обновление и пустой список;
- телефон, планшет, ПК, gamepad; safe area и отсутствие дублирующихся GUI.

В среде выполнения задачи Roblox Studio недоступен, поэтому визуальная и
live runtime-проверка этих сценариев остаётся обязательной перед merge.
