globalThis.App = globalThis.App || {};

globalThis.App.PriceApi = (function () {
    const API_BASE_URL = 'https://api.crypto-tab.com/v1';
    // SuperRepo 2.1.4 reuses a pending request, so a stalled one would block every refresh.
    const REQUEST_TIMEOUT = 15 * 1000;

    function validateRequest(period, cryptoType) {
        const endpointPath = App.CryptoTokens.getEndpointPath(cryptoType, period);

        if (!endpointPath) {
            throw new Error(`Unsupported price request: ${cryptoType}/${period}`);
        }

        return endpointPath;
    }

    function normalizeNumber(value) {
        if (
            (typeof value !== 'number' && typeof value !== 'string') ||
            (typeof value === 'string' && value.trim() === '')
        ) {
            return null;
        }

        const normalizedValue = Number(value);

        return Number.isFinite(normalizedValue) ? normalizedValue : null;
    }

    function normalizeResponse(data, period) {
        if (!Array.isArray(data) || data.length === 0) {
            throw new Error('The price API returned no data');
        }

        if (period === 'NOW') {
            const currentPrice = data[0];
            const value = normalizeNumber(currentPrice?.value);
            const changePercent = currentPrice?.changePercent;
            const normalizedChange = changePercent && {
                dayAgo: normalizeNumber(changePercent.dayAgo),
                weekAgo: normalizeNumber(changePercent.weekAgo),
                monthAgo: normalizeNumber(changePercent.monthAgo),
            };
            const isValidChange =
                normalizedChange &&
                // A null percentage means there is not enough history for that comparison.
                Object.entries(normalizedChange).every(
                    ([key, value]) => value !== null || changePercent[key] === null
                );

            if (value === null || !isValidChange) {
                throw new Error('The price API returned an invalid current-price payload');
            }

            return [{ value, changePercent: normalizedChange }];
        } else {
            return data.map((record) => {
                const timestamp = normalizeNumber(record?.timestamp ?? record?.time);
                const value = normalizeNumber(record?.value ?? record?.average);

                if (timestamp === null || value === null) {
                    throw new Error('The price API returned an invalid chart payload');
                }

                return { timestamp, value };
            });
        }
    }

    async function fetchJson(url, options = {}) {
        const signal =
            typeof AbortSignal.timeout === 'function'
                ? AbortSignal.timeout(REQUEST_TIMEOUT)
                : undefined;
        // The signal also bounds reading the response body.
        const response = await fetch(url, { ...options, signal });

        if (!response.ok) {
            throw new Error(`The price API responded with HTTP ${response.status}`);
        }

        return response.json();
    }

    const sentiments = {
        extreme_fear: 'extremeFear',
        fear: 'fear',
        neutral: 'neutral',
        greed: 'greed',
        extreme_greed: 'extremeGreed',
    };

    function isValidFearGreed(data) {
        return (
            Number.isInteger(data?.value) &&
            data.value >= 0 &&
            data.value <= 100 &&
            Object.values(sentiments).includes(data.band)
        );
    }

    async function getFearGreed() {
        const response = await fetchJson('https://api.coingecko.com/api/v3/global', {
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
        });
        const index = response?.data?.fear_and_greed_index;
        const reading = {
            value: normalizeNumber(index?.value),
            band: typeof index?.sentiment === 'string' ? sentiments[index.sentiment] : null,
        };
        if (!isValidFearGreed(reading)) {
            throw new Error('Invalid CoinGecko Fear & Greed Index');
        }

        // The global updated_at field is not a publication time for this daily index.
        return reading;
    }

    async function getPriceData(period, cryptoType) {
        if (period === 'FEAR_GREED' && cryptoType === 'market') {
            return getFearGreed();
        }
        const endpointPath = validateRequest(period, cryptoType);
        return normalizeResponse(await fetchJson(`${API_BASE_URL}/${endpointPath}`), period);
    }

    return {
        getPriceData,
        isValidFearGreed,
    };
})();
