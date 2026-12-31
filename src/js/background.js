if (typeof importScripts === 'function') {
    // SuperRepo 2.1.4 expects the extension API to be exposed through window.
    self.window = { chrome: globalThis.chrome };
    importScripts(
        '../lib/dayjs.min.js',
        '../lib/utc.js',
        '../lib/index.js',
        'storageMigration.js',
        'localeConfig.js',
        'cryptoTokens.js',
        'priceApi.js',
        'priceRepositoryFactory.js'
    );
} else if (globalThis.chrome) {
    // Gecko exposes a Promise-based browser namespace, but SuperRepo 2.1.4
    // uses callback-style storage calls. Prefer Firefox's compatible chrome API.
    globalThis.msBrowser = globalThis.chrome;
}

globalThis.dayjs.extend(globalThis.dayjs_plugin_utc);

const extensionApi = globalThis.browser || globalThis.chrome;
const callbackExtensionApi = globalThis.chrome || extensionApi;
const storageMigration = new globalThis.App.StorageMigration({
    storageArea: callbackExtensionApi.storage.local,
    runtime: callbackExtensionApi.runtime,
});
const storageMigrationPromise = storageMigration.migrate().catch((error) => {
    console.error('Storage migration failed:', error);
});
const repositoryFactory = new globalThis.App.PriceRepositoryFactory({
    storage: 'BROWSER_STORAGE',
});
let settingsWriteQueue = Promise.resolve();

function registerUninstallFeedback() {
    try {
        const url = new URL('https://crypto-tab.com/feedback/');
        // This identifies the distribution family, including other Chromium browsers.
        const store =
            typeof extensionApi.runtime.getBrowserInfo === 'function'
                ? 'firefox-addons'
                : 'chrome-web-store';

        // Keep context out of the initial HTTP request and website access logs.
        url.hash = new URLSearchParams({
            store,
            version: extensionApi.runtime.getManifest().version,
        }).toString();
        Promise.resolve(extensionApi.runtime.setUninstallURL(url.href)).catch((error) => {
            console.warn('Could not register uninstall feedback:', error);
        });
    } catch (error) {
        console.warn('Could not register uninstall feedback:', error);
    }
}

function handleSettingsUpdate(patch, sendResponse) {
    const validators = {
        theme: (value) => ['light', 'system', 'dark'].includes(value),
        clockFormat: (value) => ['system', '12h', '24h'].includes(value),
        language: (value) =>
            typeof value === 'string' &&
            globalThis.App.LocaleConfig.normalizePreference(value) === value,
        accentColor: (value) =>
            value === null || (typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)),
        fearGreedEnabled: (value) => typeof value === 'boolean',
        celebrationEnabled: (value) => typeof value === 'boolean',
        cryptoType: (value) => globalThis.App.CryptoTokens.isSupportedToken(value),
        period: (value) => globalThis.App.CryptoTokens.isChartPeriod(value),
        colorup: (value) => /^#[\da-f]{6}$/i.test(value),
        colordown: (value) => /^#[\da-f]{6}$/i.test(value),
    };

    const write = settingsWriteQueue.then(async () => {
        if (
            !patch ||
            typeof patch !== 'object' ||
            Array.isArray(patch) ||
            !Object.entries(patch).every(
                ([key, value]) => Object.hasOwn(validators, key) && validators[key](value)
            )
        ) {
            throw new Error('Invalid settings update');
        }

        const stored = await storageMigration.callStorage('get', 'settings');
        await storageMigration.callStorage('set', {
            settings: { ...stored.settings, ...patch },
        });
    });

    // A failed write must not block later updates from this or another tab.
    settingsWriteQueue = write.catch(() => {});
    write.then(
        () => sendResponse({ ok: true }),
        (error) => sendResponse({ ok: false, error: error.message })
    );
}

function serializeRepositoryResult(result) {
    return {
        data: result.data,
        error: result.error ? result.error.message || String(result.error) : null,
        isStale: result.isStale,
        lastFetched: result.lastFetched,
        ok: result.ok,
        repositoryKey: result.repositoryKey,
        source: result.source,
    };
}

function createFailureResult(cryptoType, period, error) {
    return {
        data: null,
        error: error instanceof Error ? error.message : String(error),
        isStale: false,
        lastFetched: null,
        ok: false,
        repositoryKey: `${cryptoType}:${period}`,
        source: 'none',
    };
}

function handleRepositoryRequest(period, cryptoType, sendResponse) {
    storageMigrationPromise
        .then(() => repositoryFactory.getData(cryptoType, period))
        .then((result) => sendResponse(serializeRepositoryResult(result)))
        .catch((error) => sendResponse(createFailureResult(cryptoType, period, error)));
}

function handleLegacyRequest(period, cryptoType, sendResponse) {
    globalThis.App.PriceApi.getPriceData(period, cryptoType)
        .then((data) => sendResponse({ data }))
        .catch((error) => sendResponse({ error: error.message }));
}

extensionApi.runtime.onInstalled.addListener(async ({ reason }) => {
    if (reason !== 'install') {
        return;
    }

    try {
        // Show Crypto Tab even if another extension controls the new-tab page.
        await extensionApi.tabs.create({
            active: true,
            url: extensionApi.runtime.getURL('index.html'),
        });
    } catch (error) {
        console.warn('Could not open Crypto Tab after installation:', error);
    }
});

extensionApi.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (!request || typeof request !== 'object') {
        return false;
    }

    if (request.type === 'updateSettings') {
        handleSettingsUpdate(request.settings, sendResponse);

        return true;
    }

    if (request.type === 'getCryptoPriceData') {
        const { period, cryptoType } = request;

        handleRepositoryRequest(period, cryptoType, sendResponse);

        return true;
    }

    // Keep already-open tabs from the previous extension version working while
    // Chrome replaces the background worker during an automatic update.
    if (request.type === 'getCryptoPrice') {
        const { period, cryptoType } = request;

        handleLegacyRequest(period, cryptoType, sendResponse);

        return true;
    }

    return false;
});

// Re-register on background startup so updates also cover existing installations.
registerUninstallFeedback();
