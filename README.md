# @capgo/capacitor-app-intents

Ship Siri phrases, Shortcuts, Spotlight search, Home Screen quick actions, and App Intents entity parameters in Capacitor apps without rebuilding your web layer for every action.

<a href="https://capgo.app/?ref=plugin_app_intents"><img src="https://capgo.app/readme-banner.svg?repo=Cap-go/capacitor-app-intents" alt="Capgo" /></a>

## Siri app skills for Capacitor (iOS 27.3 Developer Preview)

Apple's [app skills](https://developer.apple.com/documentation/appintents/orchestrating-complex-actions-with-app-skills/) preview lets Siri run multi-step workflows in your app. `@capgo/capacitor-app-intents` connects that stack to the Capacitor JavaScript layer you already ship:

- **App skills in `Skills.skillsbundle`**: describe how Siri should orchestrate your tools (generated from config as `SKILL.md`).
- **Typed tool intents**: build-time codegen with parameters, entities, and string results instead of a single generic dispatch intent.
- **Real results back to Siri**: when `awaitJavaScriptResult` is enabled, `completeInvocation()` / `withInvocationCompletion()` suspends the native `perform()` until JavaScript returns a value Siri can speak and chain into the next step (iOS 17+ string results; see `docs/app-skills.md`).

**Honest SDK guards:** `@AppIntent(.tool)` / `ToolIntent` need the **iOS 27.3 SDK (Xcode 27.3 beta)**. This package does not declare those APIs so CI keeps building on current Xcode. Generated Swift includes a comment; you add the tool trait in app-owned files when your SDK is ready. App skills validation on a real device needs **iOS 27.3 beta** and Apple Intelligence (not Simulator). The generic `CapgoDispatchAppIntent` path remains for **iOS 16+** apps that do not adopt skills yet.

### Minimal setup (config, skill, JavaScript)

`app-intents.codegen.json` (excerpt):

```json
{
  "intents": [
    {
      "name": "OrderDishToolIntent",
      "actionName": "orderDish",
      "title": "Order dish",
      "tool": true,
      "awaitJavaScriptResult": true,
      "execution": "javascript",
      "parameters": [
        { "name": "dish", "type": "entity", "entityType": "CapgoCatalogEntity" }
      ],
      "result": { "type": "string", "title": "Order summary" }
    }
  ],
  "skills": [
    {
      "name": "order-meal",
      "description": "Guides Siri through choosing a dish and placing an order.",
      "body": "Use the order dish tool after the person picks an item. Confirm the summary before finishing."
    }
  ]
}
```

Generate native artifacts and add them to your **iOS app target** (not the plugin package):

```bash
node node_modules/@capgo/capacitor-app-intents/scripts/generate-typed-intents.mjs \
  --config app-intents.codegen.json \
  --output-dir ios/App/App/GeneratedAppIntents

node node_modules/@capgo/capacitor-app-intents/scripts/generate-skills-bundle.mjs \
  --config app-intents.codegen.json \
  --output ios/App/App/Skills.skillsbundle
```

`generate-skills-bundle.mjs` writes `Skills/order-meal/SKILL.md` like:

```markdown
---
name: order-meal
description: "Guides Siri through choosing a dish and placing an order."
---
Use the order dish tool after the person picks an item. Confirm the summary before finishing.
```

Return a tool result from JavaScript:

```ts
import { useAppIntentsListener, withInvocationCompletion } from '@capgo/capacitor-app-intents';

await useAppIntentsListener(
  withInvocationCompletion(async (invocation) => {
    if (invocation.name === 'orderDish') {
      return { value: 'Ordered pasta', message: 'Your pasta order is in.' };
    }
  }),
);
```

Handlers can also call `completeInvocation({ id, result, dialog })` directly when you manage the listener yourself.

### Why Capgo

- **Capacitor-first**: same TypeScript handlers you use for Shortcuts, Spotlight, and the pending queue now power Siri tool results.
- **Backward compatible**: keep `CapgoDispatchAppIntent` for existing shortcuts; adopt typed intents and skills when you are ready.
- **Live handler updates**: business logic in your web bundle can ship through [Capgo live updates](https://capgo.app/) without an App Store submission for every tweak. Siri phrases, shortcut literals, generated Swift, and `Skills.skillsbundle` still require an iOS rebuild when you change them.

Full steps: `docs/app-skills.md`.

## Built and maintained with AI

We build, improve and fix our plugins with heavy use of AI, so issues usually get fixed in under a day and pull requests get feedback the same day. A human still reviews, tests and merges 50+ pull requests daily.

- Most plugin issues get a fix pull request the same day, often within a couple of hours, and are usually resolved in one to two days.
- Every pull request goes through our AI review system, usually within minutes.
- Our AI pre-checks tests, code review, conventions and security, then a human reviews, tests and merges.
- A human, Martin, reviews, tests and merges 50+ pull requests every day.
- In the last 90 days, 95% of plugin issues were resolved.

[Learn more about how we build with AI](https://capgo.app/docs/plugins/ai-engineering/)

## Key features

- **JavaScript dispatch bridge**: `CapgoDispatchAppIntent` plus `CapgoAppIntentsBridge` for custom Swift intents.
- **Pending queue**: cold start safe storage with `getPendingInvocations()`, `removePendingInvocation()`, `appIntentInvoked`, cap 100.
- **Entity catalogs**: `setEntityCatalog()` powers `CapgoCatalogEntity` and `EntityQuery` for Siri parameters.
- **Spotlight**: `indexSpotlightEntities()` uses `CSSearchableItem` on iOS 16+. On iOS 18+ also donates `IndexedEntity` through `indexAppEntities`.
- **Quick actions**: `setHomeScreenShortcutItems()` maps to `UIApplicationShortcutItem`.
- **Siri phrases**: compile time literals only. Use the included codegen script (not JavaScript).
- **Siri chaining (iOS 17+)**: `completeInvocation()` / `failInvocation()` return real tool results to Siri when intents await JavaScript.
- **App skills (iOS 27.3 preview)**: generate `Skills.skillsbundle` from `SKILL.md` via `generate-skills-bundle.mjs`. See `docs/app-skills.md`.
- **Platforms**: iOS 16 and later. Android and web reject with a clear error.

## Compatibility

| Plugin version | Capacitor | Maintained |
| -------------- | --------- | ---------- |
| v9.x | v9.x | Yes |
| v8.x | v8.x | On demand |

## Migrating from v8 to v9

v9 of `@capgo/capacitor-app-intents` targets Capacitor 9. Update Capacitor and this plugin together, then sync the native projects:

```bash
npm install @capacitor/core@^9.0.0 @capacitor/cli@^9.0.0 @capacitor/ios@^9.0.0 @capacitor/android@^9.0.0 @capgo/capacitor-app-intents@^9.0.0
npx cap sync
```

Capacitor 9 needs Node.js 24+, iOS 16+ (Xcode 27) and Android minSdk 26 / compileSdk 37. Follow the official [Capacitor 9 update guide](https://capacitorjs.com/docs/updating/9-0) for the app side changes.

No plugin API was removed: the JavaScript API of v9 is the same as v8.

## Install

```bash
bun add @capgo/capacitor-app-intents
bunx cap sync
```

## Configuration

```ts
// capacitor.config.ts
plugins: {
  CapgoAppIntents: {
    appGroupId: 'group.your.app', // optional
    spotlightDomainIdentifier: 'your.app.bundle', // optional
  },
},
```

## Handle invocations

```ts
import {
  CapgoAppIntents,
  drainPendingInvocations,
  useAppIntentsListener,
} from '@capgo/capacitor-app-intents';

import { withInvocationCompletion } from '@capgo/capacitor-app-intents';

const handleInvocation = withInvocationCompletion(async (invocation) => {
  console.log(invocation.name, invocation.params);
  return { value: `Handled ${invocation.name}` };
});

await useAppIntentsListener(handleInvocation);

// Or manually: register the listener before draining pending items.
const listener = await CapgoAppIntents.addListener('appIntentInvoked', async (event) => {
  await handleInvocation(event.invocation);
});

await drainPendingInvocations(handleInvocation);
```

## Siri phrases and shortcut icons (codegen)

`AppShortcut` phrases and `systemImageName` values must be **compile time literals** in Swift. JavaScript cannot change them at runtime.

1. Copy `app-shortcuts.config.example.json` to `app-shortcuts.config.json` in your app repo.
2. Edit `actionName`, `shortTitle`, `systemImageName`, and `phrases` (`{{applicationName}}` maps to `\(.applicationName)`).
3. Generate Swift and add it to your iOS app target:

```bash
node node_modules/@capgo/capacitor-app-intents/scripts/generate-app-shortcuts.mjs \
  --config app-shortcuts.config.json \
  --output ios/App/App/CapgoGeneratedAppShortcuts.swift
```

Add the generated file to your iOS **App** target (not the plugin package). Link the plugin SPM package to the app so `CapgoDispatchAppIntent` resolves.

On Capacitor 8.5 and later, forward SceneDelegate quick actions and continued Spotlight activities using `CapgoAppIntentsLifecycle`. See `docs/ios-scene-integration.md`.

4. Rebuild the iOS app. Siri and Shortcuts read the generated `AppShortcutsProvider`.

### Typed tool intents and app skills

Use `app-intents.codegen.example.json` for typed parameters, results, and `SKILL.md` skills.

```bash
node node_modules/@capgo/capacitor-app-intents/scripts/generate-typed-intents.mjs \
  --config app-intents.codegen.json \
  --output-dir ios/App/App/GeneratedAppIntents

node node_modules/@capgo/capacitor-app-intents/scripts/generate-skills-bundle.mjs \
  --config app-intents.codegen.json \
  --output ios/App/App/Skills.skillsbundle
```

The generic `CapgoDispatchAppIntent(actionName:)` shortcut path remains available. Typed intents call `CapgoIntentPerformExecutor` and can await JavaScript.

**iOS 16 vs iOS 17 shortcuts (mixed config):** Dispatch shortcuts (`CapgoDispatchAppIntent`) work on iOS 16+. Shortcuts that target typed intents with `awaitJavaScriptResult: true` need iOS 17+ at runtime. Apple allows only one `AppShortcutsProvider` per app, and Xcode 26 rejects `if #available` inside `@AppShortcutsBuilder`. By default (`minimumIOSVersion` omitted or `16`), a mixed codegen JSON gets a single `@available(iOS 16.0, *)` provider with **only** dispatch shortcuts. Tool shortcut Siri phrases are omitted (CLI warning plus `#warning` in generated Swift). Typed `AppIntent` types are still generated for the Shortcuts app. To emit **all** shortcuts on one `@available(iOS 17.0, *)` provider, set `"minimumIOSVersion": 17` in `app-intents.codegen.json` (the generator does not read the Xcode deployment target). Your app must still target iOS 17+ at build time for that layout. Or keep the default and add a `CapgoDispatchAppIntent` shortcut entry for the Siri phrase you need on iOS 16+.

Custom intents can still call `CapgoAppIntentsBridge.shared.enqueue(...)` from Swift. See `docs/ExampleCustomIntent.swift`. See `docs/app-skills.md` for Siri AI preview evaluation on a real device.

## Entity catalog

```ts
await CapgoAppIntents.setEntityCatalog({
  type: 'dish',
  entries: [{ id: 'pasta', title: 'Pasta' }],
});
```

## Spotlight

```ts
await CapgoAppIntents.indexSpotlightEntities({
  entities: [
    {
      id: 'dish-pasta',
      title: 'Pasta',
      actionName: 'openDish',
      params: { dishId: 'pasta' },
    },
  ],
});
```

On iOS 18 and later the plugin also indexes `CapgoSpotlightIndexedEntity` for semantic search.

## Home Screen quick actions

```ts
await CapgoAppIntents.setHomeScreenShortcutItems({
  items: [
    {
      type: 'lastOrder',
      title: 'Last order',
      iconName: 'clock',
      params: { screen: 'orders' },
    },
  ],
});
```

## Apple schema (alpha, JavaScript queue only)

`performAppleSchemaTemplate({ template: 'mail_create_draft', params })` **does not** open Mail or call Apple Mail schema APIs. Third party apps do not get a supported native Mail draft App Intent API.

The plugin only enqueues a pending invocation named `appleSchemaMailCreateDraft` so your JavaScript can implement compose UI or deep links.

## Example app

```bash
npm run example:build
cd example-app
bunx cap sync ios
```

See `example-app/README.md` for a committed iOS project with generated shortcuts, typed intents, and `Skills.skillsbundle` already in the App target.

## Docs

- `docs/app-intents.md`
- `docs/ExampleCustomIntent.swift`

## API

<docgen-index>

* [`getPendingInvocations()`](#getpendinginvocations)
* [`removePendingInvocation(...)`](#removependinginvocation)
* [`completeInvocation(...)`](#completeinvocation)
* [`failInvocation(...)`](#failinvocation)
* [`setOnscreenEntityContext(...)`](#setonscreenentitycontext)
* [`clearOnscreenEntityContext()`](#clearonscreenentitycontext)
* [`setEntityCatalog(...)`](#setentitycatalog)
* [`setHomeScreenShortcutItems(...)`](#sethomescreenshortcutitems)
* [`indexSpotlightEntities(...)`](#indexspotlightentities)
* [`removeSpotlightEntities(...)`](#removespotlightentities)
* [`performAppleSchemaTemplate(...)`](#performappleschematemplate)
* [`addListener('appIntentInvoked', ...)`](#addlistenerappintentinvoked-)
* [`removeAllListeners()`](#removealllisteners)
* [`getPluginVersion()`](#getpluginversion)
* [Interfaces](#interfaces)
* [Type Aliases](#type-aliases)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

Capgo App Intents plugin interface.

Bridges Swift App Intents, Siri, Shortcuts, Spotlight, and Home Screen quick actions
to JavaScript with a durable pending queue for cold starts.

iOS 16 and later. Android and web reject calls with a clear unimplemented error.

### getPendingInvocations()

```typescript
getPendingInvocations() => Promise<{ invocations: AppIntentInvocation[]; }>
```

Return invocations queued before JavaScript was ready.

**Returns:** <code>Promise&lt;{ invocations: AppIntentInvocation[]; }&gt;</code>

**Since:** 0.1.0

--------------------


### removePendingInvocation(...)

```typescript
removePendingInvocation(options: { id: string; }) => Promise<void>
```

Remove one pending invocation after your handler processes it.

| Param         | Type                         |
| ------------- | ---------------------------- |
| **`options`** | <code>{ id: string; }</code> |

**Since:** 0.1.0

--------------------


### completeInvocation(...)

```typescript
completeInvocation(options: { id: string; result: AppIntentInvocationResult; dialog?: string; }) => Promise<void>
```

Resolve an invocation that is awaiting a JavaScript result for Siri.

| Param         | Type                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **`options`** | <code>{ id: string; result: <a href="#appintentinvocationresult">AppIntentInvocationResult</a>; dialog?: string; }</code> |

**Since:** 8.2.0

--------------------


### failInvocation(...)

```typescript
failInvocation(options: { id: string; error: string; }) => Promise<void>
```

Fail an invocation that is awaiting a JavaScript result.

| Param         | Type                                        |
| ------------- | ------------------------------------------- |
| **`options`** | <code>{ id: string; error: string; }</code> |

**Since:** 8.2.0

--------------------


### setOnscreenEntityContext(...)

```typescript
setOnscreenEntityContext(options: { entities: OnscreenEntityReference[]; }) => Promise<void>
```

Publish optional on-screen entity context for catalog queries.

| Param         | Type                                                  |
| ------------- | ----------------------------------------------------- |
| **`options`** | <code>{ entities: OnscreenEntityReference[]; }</code> |

**Since:** 8.2.0

--------------------


### clearOnscreenEntityContext()

```typescript
clearOnscreenEntityContext() => Promise<void>
```

Clear on-screen entity hints when your UI no longer shows those rows.

**Since:** 8.2.0

--------------------


### setEntityCatalog(...)

```typescript
setEntityCatalog(options: { type: string; entries: EntityCatalogEntry[]; }) => Promise<void>
```

Persist an entity catalog for a given type string.

Powers Siri and Shortcuts entity parameters without new Swift per row.

| Param         | Type                                                          |
| ------------- | ------------------------------------------------------------- |
| **`options`** | <code>{ type: string; entries: EntityCatalogEntry[]; }</code> |

**Since:** 0.1.0

--------------------


### setHomeScreenShortcutItems(...)

```typescript
setHomeScreenShortcutItems(options: { items: HomeScreenShortcutItem[]; }) => Promise<void>
```

Replace Home Screen quick actions (UIApplicationShortcutItems).

| Param         | Type                                              |
| ------------- | ------------------------------------------------- |
| **`options`** | <code>{ items: HomeScreenShortcutItem[]; }</code> |

**Since:** 0.1.0

--------------------


### indexSpotlightEntities(...)

```typescript
indexSpotlightEntities(options: { entities: SpotlightEntity[]; }) => Promise<void>
```

Index Spotlight items for your app domain.

Uses `CSSearchableItem` on iOS 16 and later. On iOS 18 and later also donates
`IndexedEntity` values through `indexAppEntities` and `associateAppEntity`.

| Param         | Type                                          |
| ------------- | --------------------------------------------- |
| **`options`** | <code>{ entities: SpotlightEntity[]; }</code> |

**Since:** 0.1.0

--------------------


### removeSpotlightEntities(...)

```typescript
removeSpotlightEntities(options: { ids: string[]; }) => Promise<void>
```

Remove Spotlight items by id.

| Param         | Type                            |
| ------------- | ------------------------------- |
| **`options`** | <code>{ ids: string[]; }</code> |

**Since:** 0.1.0

--------------------


### performAppleSchemaTemplate(...)

```typescript
performAppleSchemaTemplate(options: { template: AppleSchemaTemplate; params: Record<string, unknown>; }) => Promise<{ queuedInvocationId?: string; }>
```

Queue a JavaScript handler for an alpha Apple schema template.

This does not call private Mail or system schema APIs. It only enqueues an
invocation (for example `appleSchemaMailCreateDraft`) for your app code to handle.

| Param         | Type                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| **`options`** | <code>{ template: 'mail_create_draft'; params: <a href="#record">Record</a>&lt;string, unknown&gt;; }</code> |

**Returns:** <code>Promise&lt;{ queuedInvocationId?: string; }&gt;</code>

**Since:** 0.1.0

--------------------


### addListener('appIntentInvoked', ...)

```typescript
addListener(eventName: 'appIntentInvoked', listenerFunc: (event: AppIntentInvokedEvent) => void) => Promise<PluginListenerHandle>
```

Listen for `appIntentInvoked` when a new invocation is queued.

| Param              | Type                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code>'appIntentInvoked'</code>                                                             |
| **`listenerFunc`** | <code>(event: <a href="#appintentinvokedevent">AppIntentInvokedEvent</a>) =&gt; void</code> |

**Returns:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Since:** 0.1.0

--------------------


### removeAllListeners()

```typescript
removeAllListeners() => Promise<void>
```

Remove all listeners for this plugin.

**Since:** 0.1.0

--------------------


### getPluginVersion()

```typescript
getPluginVersion() => Promise<{ version: string; }>
```

Native plugin version string.

**Returns:** <code>Promise&lt;{ version: string; }&gt;</code>

**Since:** 0.1.0

--------------------


### Interfaces


#### AppIntentInvocation

| Prop                 | Type                                                                            | Description                                                                         | Since |
| -------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----- |
| **`id`**             | <code>string</code>                                                             | Stable id for this queued invocation.                                               | 0.1.0 |
| **`name`**           | <code>string</code>                                                             | Handler name your JavaScript listens for.                                           | 0.1.0 |
| **`params`**         | <code><a href="#record">Record</a>&lt;string, unknown&gt;</code>                | Parameters passed from Siri, Shortcuts, Spotlight, or quick actions.                | 0.1.0 |
| **`source`**         | <code><a href="#appintentinvocationsource">AppIntentInvocationSource</a></code> | Origin of the invocation.                                                           | 0.1.0 |
| **`createdAt`**      | <code>number</code>                                                             | Unix timestamp in milliseconds when the invocation was queued.                      | 0.1.0 |
| **`awaitingResult`** | <code>boolean</code>                                                            | When true, the native side is waiting for `completeInvocation` or `failInvocation`. | 8.2.0 |


#### AppIntentInvocationResult

Result payload returned to Siri after JavaScript completes an awaiting invocation.

Typed codegen intents on iOS 17+ surface `value` and optional `message`/`summary` as a
`ReturnsValue&lt;String&gt;` string to Siri. The generic `CapgoDispatchAppIntent` path still
completes JavaScript but does not return that string to Siri on iOS 16.

| Prop          | Type                | Description                                    | Since |
| ------------- | ------------------- | ---------------------------------------------- | ----- |
| **`value`**   | <code>string</code> | Primary string Siri can speak or chain on.     | 8.2.0 |
| **`message`** | <code>string</code> | Optional dialog Siri speaks to the user.       | 8.2.0 |
| **`summary`** | <code>string</code> | Optional summary used when `value` is omitted. | 8.2.0 |


#### OnscreenEntityReference

Optional on-screen entity hint for Siri disambiguation.

This complements native SwiftUI entity annotations. Use it from JavaScript when
your web UI shows catalog items Siri should prefer.

| Prop              | Type                |
| ----------------- | ------------------- |
| **`catalogType`** | <code>string</code> |
| **`entityId`**    | <code>string</code> |
| **`title`**       | <code>string</code> |


#### EntityCatalogEntry

One row in a runtime entity catalog used by Siri and Shortcuts parameters.

| Prop           | Type                                                             | Description                                                                | Since |
| -------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------- | ----- |
| **`id`**       | <code>string</code>                                              | Unique id within the catalog type.                                         | 0.1.0 |
| **`title`**    | <code>string</code>                                              | Primary label shown in Shortcuts and Siri.                                 | 0.1.0 |
| **`subtitle`** | <code>string</code>                                              | Optional subtitle.                                                         | 0.1.0 |
| **`metadata`** | <code><a href="#record">Record</a>&lt;string, unknown&gt;</code> | Optional extra metadata forwarded to JavaScript when the entity is chosen. | 0.1.0 |


#### HomeScreenShortcutItem

Home Screen quick action item.

| Prop           | Type                                                             | Description                                 | Since |
| -------------- | ---------------------------------------------------------------- | ------------------------------------------- | ----- |
| **`type`**     | <code>string</code>                                              | Stable type string delivered to JavaScript. | 0.1.0 |
| **`title`**    | <code>string</code>                                              | Visible title under the icon.               | 0.1.0 |
| **`subtitle`** | <code>string</code>                                              | Optional subtitle.                          | 0.1.0 |
| **`iconName`** | <code>string</code>                                              | Optional SF Symbol name.                    | 0.1.0 |
| **`params`**   | <code><a href="#record">Record</a>&lt;string, unknown&gt;</code> | Optional params merged into the invocation. | 0.1.0 |


#### SpotlightEntity

Spotlight searchable entity.

Indexed on iOS 16 with Core Spotlight. On iOS 18 and later the plugin also
donates an `IndexedEntity` for semantic Spotlight search.

| Prop              | Type                                                             | Description                                      | Since |
| ----------------- | ---------------------------------------------------------------- | ------------------------------------------------ | ----- |
| **`id`**          | <code>string</code>                                              | Unique id within your app domain.                | 0.1.0 |
| **`title`**       | <code>string</code>                                              | Title shown in Spotlight.                        | 0.1.0 |
| **`description`** | <code>string</code>                                              | Optional description.                            | 0.1.0 |
| **`keywords`**    | <code>string[]</code>                                            | Optional keywords.                               | 0.1.0 |
| **`actionName`**  | <code>string</code>                                              | Action name delivered when the result is opened. | 0.1.0 |
| **`params`**      | <code><a href="#record">Record</a>&lt;string, unknown&gt;</code> | Optional params merged into the invocation.      | 0.1.0 |


#### PluginListenerHandle

| Prop         | Type                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |


#### AppIntentInvokedEvent

| Prop             | Type                                                                | Description                                                   | Since |
| ---------------- | ------------------------------------------------------------------- | ------------------------------------------------------------- | ----- |
| **`invocation`** | <code><a href="#appintentinvocation">AppIntentInvocation</a></code> | The invocation that was just queued or replayed to listeners. | 0.1.0 |


### Type Aliases


#### Record

Construct a type with a set of properties K of type T

<code>{ [P in K]: T; }</code>


#### AppIntentInvocationSource

Where an invocation originated.

<code>'app_intent' | 'spotlight' | 'quick_action' | 'apple_schema'</code>


#### AppleSchemaTemplate

Alpha Apple schema template identifiers shipped by the plugin.

<code>'mail_create_draft'</code>

</docgen-api>

## License

MPL-2.0
