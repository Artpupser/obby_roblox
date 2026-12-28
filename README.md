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
## AI-агенты: Graphify и общий контекст для команды

Graphify — основной инструмент навигации по архитектуре и зависимостям.
Старые карта исходников, поиск и выдача фрагментов удалены: для структурных
запросов используется Graphify, для точного текста и свежего кода — обычный
поиск по файлам (например, `rg` или поиск VS Code). Всегда проверяйте связи
по оригинальным TypeScript-файлам перед изменениями.

### Установка

Обычная установка проекта не требует Graphify:

```sh
npm ci
npm run build
npm run ui:test
```

Разработчики, использующие Codex с Graphify, один раз устанавливают uv
(на Windows: `winget install --id=astral-sh.uv -e`, затем перезапускают терминал)
и выполняют из корня проекта:

```sh
npm run graph:setup
npm run graph:build
npm run graph:hooks
```

Версия CLI закреплена на 0.9.133, соответствующей скиллу в репозитории.
Скилл и правила уже включены в проект; повторно регистрировать их не нужно.
Локальный граф `graphify-out/` не коммитится. Git-хуки локальны для каждой
рабочей копии. При изменении кода или после обновления ветки, если граф
ещё не актуален, запустите `npm run graph:update`. Без Graphify обычная
сборка, тесты, поиск по коду и работа Codex остаются доступны. На Windows
в PowerShell при необходимости используйте `npm.cmd` вместо `npm`.

### Команды

| Команда | Назначение |
|---|---|
| `npm run graph:setup` | Установка закреплённой версии Graphify через uv |
| `npm run graph:build` | Локальный анализ кода и создание графа |
| `npm run graph:update` | Обновление графа |
| `npm run graph:hooks` | Установка локальных Git-хуков |
| `npm run graph:status` | Проверка состояния Git-хуков |
| `npm run graph:bench` | Встроенный бенчмарк Graphify (требуется граф) |
| `npm run --silent ai:stats` | Подсчёт файлов, строк и токенов исходников |
| `npm run ai:test` | Проверка статистики и необязательного хука Codex |

Для точечных запросов:

```sh
graphify def CurrencyService
graphify query "CurrencyService update" --budget 1500
graphify explain CurrencyService
```

`ai:stats` сохраняет полезную отдельную функцию: точный подсчёт токенов
текущего текста исходников с путями в кодировке `o200k_base` через
`gpt-tokenizer`. Для аналитики отдельной части проекта можно указать
`npm run --silent ai:stats -- --scope server` (также client, shared или all).
Это не индексатор и не второй поисковый движок. Встроенный бенчмарк
Graphify и счётчик исходников измеряют текст/контекст, а не полный расход
токенов Codex за сеанс. Старые бенчмарки MiniSearch больше не применимы.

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

## RTK — оптимизация AI-агентов

RTK используется для уменьшения расхода токенов при работе AI-агентов с терминалом.

Установка и настройка:

```bash
npm run setup:rtk
```

После установки необходимо перезапустить терминал и Codex.

Просмотр статистики:

```bash
npm run rtk:stats
```

RTK является необязательным инструментом разработки и не требуется для сборки игры.
