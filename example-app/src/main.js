import './style.css';
import { Capacitor } from '@capacitor/core';
import {
  CapgoAppIntents,
  isAwaitingResult,
  useAppIntentsListener,
  withInvocationCompletion,
} from '@capgo/capacitor-app-intents';

// @capgo/capacitor-updater has no Capacitor 9 release yet. No-op stand-in for the example app until it does.
const CapacitorUpdater = {
  notifyAppReady: async () => undefined,
};

const statusEl = document.getElementById('plugin-status');
const siriChainEl = document.getElementById('siri-chain-status');
const logEl = document.getElementById('invocation-log');

const invocations = [];

function renderLog() {
  logEl.replaceChildren();
  if (invocations.length === 0) {
    logEl.classList.add('empty');
    logEl.textContent = 'No invocations yet.';
    return;
  }
  logEl.classList.remove('empty');
  for (const item of invocations) {
    const row = document.createElement('div');
    row.className = 'log-item';

    const title = document.createElement('strong');
    title.textContent = item.name;

    const source = document.createElement('span');
    source.className = 'muted';
    source.textContent = item.source;

    const pre = document.createElement('pre');
    pre.textContent = JSON.stringify(item.params, null, 2);

    row.append(title, document.createTextNode(' '), source, pre);
    logEl.append(row);
  }
}

function pushInvocation(invocation) {
  invocations.unshift(invocation);
  renderLog();
}

const handleInvocation = withInvocationCompletion(async (invocation) => {
  pushInvocation(invocation);
  if (!isAwaitingResult(invocation)) {
    return;
  }

  if (invocation.name === 'orderDish') {
    const dish = invocation.params.dishTitle ?? invocation.params.entityTitle ?? 'dish';
    return { value: `Ordered ${dish}`, message: `Your ${dish} order is in.` };
  }

  return { value: `Done ${invocation.name}` };
});

async function init() {
  try {
    if (!Capacitor.isNativePlatform()) {
      statusEl.textContent =
        'Web platform: native APIs are unimplemented. Build the iOS example app to test Siri, Shortcuts, and Spotlight.';
      statusEl.className = 'warn';
      return;
    }

    const { version } = await CapgoAppIntents.getPluginVersion();
    statusEl.textContent = `Plugin ready (v${version}). Use Siri, Shortcuts, Spotlight, or the buttons below.`;
    statusEl.className = 'success';

    await useAppIntentsListener(handleInvocation);
    if (siriChainEl) {
      siriChainEl.textContent =
        'Tool intents with awaitJavaScriptResult call completeInvocation automatically via withInvocationCompletion.';
    }
  } catch (error) {
    statusEl.textContent = `Plugin error: ${error.message}`;
    statusEl.className = 'error';
  }
}

document.getElementById('clear-log')?.addEventListener('click', () => {
  invocations.length = 0;
  renderLog();
});

document.getElementById('seed-catalog')?.addEventListener('click', async () => {
  await CapgoAppIntents.setEntityCatalog({
    type: 'dish',
    entries: [
      { id: 'pasta', title: 'Pasta', subtitle: 'Fresh today' },
      { id: 'salad', title: 'Salad', subtitle: 'Vegan' },
    ],
  });
  pushInvocation({
    name: 'debug',
    source: 'app_intent',
    params: { message: 'Catalog seeded for type dish' },
  });
});

document.getElementById('index-spotlight')?.addEventListener('click', async () => {
  await CapgoAppIntents.indexSpotlightEntities({
    entities: [
      {
        id: 'dish-pasta',
        title: 'Pasta',
        description: 'House special',
        keywords: ['food', 'pasta'],
        actionName: 'openDish',
        params: { dishId: 'pasta' },
      },
    ],
  });
});

document.getElementById('remove-spotlight')?.addEventListener('click', async () => {
  await CapgoAppIntents.removeSpotlightEntities({ ids: ['dish-pasta'] });
});

document.getElementById('set-onscreen-context')?.addEventListener('click', async () => {
  await CapgoAppIntents.setOnscreenEntityContext({
    entities: [{ catalogType: 'dish', entityId: 'pasta', title: 'Pasta' }],
  });
  pushInvocation({
    id: 'debug-onscreen',
    name: 'debug',
    source: 'app_intent',
    createdAt: Date.now(),
    params: { message: 'On-screen context set for dish pasta' },
  });
});

document.getElementById('set-quick-actions')?.addEventListener('click', async () => {
  await CapgoAppIntents.setHomeScreenShortcutItems({
    items: [
      {
        type: 'lastOrder',
        title: 'Last order',
        subtitle: 'Open your last order',
        iconName: 'clock',
        params: { screen: 'orders' },
      },
    ],
  });
});

document.getElementById('mail-schema')?.addEventListener('click', async () => {
  try {
    await CapgoAppIntents.performAppleSchemaTemplate({
      template: 'mail_create_draft',
      params: { to: 'hello@example.com', subject: 'Hello' },
    });
  } catch (error) {
    pushInvocation({
      name: 'appleSchemaMailCreateDraft',
      source: 'apple_schema',
      params: { error: error.message },
    });
  }
});

init();

if (Capacitor.isNativePlatform()) {
  CapacitorUpdater.notifyAppReady().catch((error) => {
    console.error('Capgo notifyAppReady failed', error);
  });
}
