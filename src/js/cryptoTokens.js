globalThis.App = globalThis.App || {};

globalThis.App.CryptoTokens = {
    TOKENS: {
        bitcoin: {
            id: 'bitcoin',
            displayName: 'Bitcoin',
            symbol: 'BTC',
            priceFractionDigits: 0,
            logoPath: 'img/tokens/bitcoin.svg',
            textColor: '#b85e00',
            darkTextColor: '#f7931a',
            description: 'The digital currency on the Bitcoin network.',
            coinGeckoUrl: 'https://www.coingecko.com/en/coins/bitcoin',
        },
        ethereum: {
            id: 'ethereum',
            displayName: 'Ether',
            symbol: 'ETH',
            priceFractionDigits: 0,
            logoPath: 'img/tokens/ethereum.svg',
            textColor: '#62688f',
            darkTextColor: '#a3aed0',
            description: 'The native coin of the Ethereum network.',
            coinGeckoUrl: 'https://www.coingecko.com/en/coins/ethereum',
        },
        bnb: {
            id: 'bnb',
            displayName: 'BNB',
            symbol: 'BNB',
            priceFractionDigits: 2,
            logoPath: 'img/tokens/bnb.svg',
            textColor: '#8a6800',
            darkTextColor: '#f0b90b',
            description: 'The native coin of BNB Chain.',
            coinGeckoUrl: 'https://www.coingecko.com/en/coins/bnb',
        },
        xrp: {
            id: 'xrp',
            displayName: 'XRP',
            symbol: 'XRP',
            priceFractionDigits: 4,
            logoPath: 'img/tokens/xrp.svg',
            textColor: '#222222',
            darkTextColor: '#f5f5f5',
            description: 'The native coin of the XRP Ledger.',
            coinGeckoUrl: 'https://www.coingecko.com/en/coins/xrp',
        },
        solana: {
            id: 'solana',
            displayName: 'Solana',
            symbol: 'SOL',
            priceFractionDigits: 2,
            logoPath: 'img/tokens/solana.svg',
            textColor: '#7832cc',
            darkTextColor: '#b580ff',
            description: 'The native coin of the Solana network.',
            coinGeckoUrl: 'https://www.coingecko.com/en/coins/solana',
        },
        doge: {
            id: 'doge',
            displayName: 'Dogecoin',
            symbol: 'DOGE',
            priceFractionDigits: 4,
            logoPath: 'img/tokens/doge.svg',
            textColor: '#80651b',
            darkTextColor: '#c2a633',
            description: 'The digital currency on the Dogecoin network.',
            coinGeckoUrl: 'https://www.coingecko.com/en/coins/dogecoin',
        },
        hedera: {
            id: 'hedera',
            displayName: 'HBAR',
            selectionName: 'Hedera',
            symbol: 'HBAR',
            priceFractionDigits: 4,
            logoPath: 'img/tokens/hedera.svg',
            textColor: '#222222',
            darkTextColor: '#f5f5f5',
            description: 'The native coin of the Hedera network.',
            coinGeckoUrl: 'https://www.coingecko.com/en/coins/hedera',
        },
        wallet: {
            id: 'wallet',
            displayName: 'WALLET',
            selectionName: 'Ambire Wallet',
            symbol: 'WALLET',
            priceFractionDigits: 5,
            logoPath: 'img/tokens/wallet.svg',
            textColor: '#6000ff',
            darkTextColor: '#ad80ff',
            description: 'The governance token of Ambire wallet.',
            coinGeckoUrl: 'https://www.coingecko.com/en/coins/ambire-wallet',
        },
    },

    PERIODS: {
        ONE_HOUR: 'ONE_HOUR',
        ONE_DAY: 'ONE_DAY',
        ONE_WEEK: 'ONE_WEEK',
        ONE_MONTH: 'ONE_MONTH',
        ONE_YEAR: 'ONE_YEAR',
        ALL: 'ALL',
    },

    PERIOD_PATHS: {
        ONE_HOUR: 'hour',
        ONE_DAY: 'day',
        ONE_WEEK: 'week',
        ONE_MONTH: 'month',
        ONE_YEAR: 'year',
        ALL: 'all',
        NOW: 'now',
    },

    REFRESH_POLICIES: {
        FEAR_GREED: {
            // CoinGecko publishes the previous UTC day's reading around 03:00 UTC.
            interval: 24 * 60 * 60 * 1000,
            alignToClock: true,
            offset: (3 * 60 + 15) * 60 * 1000,
            retryInterval: 15 * 60 * 1000,
        },
        NOW: {
            interval: 3 * 60 * 1000,
            alignToClock: false,
            description: 'Current price. Refreshes every 3 minutes.',
        },
        ONE_HOUR: {
            interval: 5 * 60 * 1000,
            alignToClock: true,
            description: '5-minute price samples. Refreshes on each 5-minute mark.',
        },
        ONE_DAY: {
            interval: 5 * 60 * 1000,
            alignToClock: true,
            description:
                'Hourly averages. The current hour is still changing, so data refreshes every 5 minutes.',
        },
        ONE_WEEK: {
            interval: 15 * 60 * 1000,
            alignToClock: true,
            description:
                "Daily averages. Today's average is still changing, so data refreshes every 15 minutes.",
        },
        ONE_MONTH: {
            interval: 15 * 60 * 1000,
            alignToClock: true,
            description:
                "Daily averages. Today's average is still changing, so data refreshes every 15 minutes.",
        },
        ONE_YEAR: {
            interval: 15 * 60 * 1000,
            alignToClock: true,
            description:
                "Monthly averages. This month's average is still changing, so data refreshes every 15 minutes.",
        },
        ALL: {
            interval: 15 * 60 * 1000,
            alignToClock: true,
            description:
                "Monthly averages. This month's average is still changing, so data refreshes every 15 minutes.",
        },
    },

    getRefreshPolicy(period) {
        return this.REFRESH_POLICIES[period] || null;
    },

    getNextRefreshAt(period, lastFetched) {
        const policy = this.getRefreshPolicy(period);

        if (!policy || !Number.isFinite(lastFetched) || lastFetched <= 0) {
            return null;
        }

        const offset = policy.offset ?? 0;
        return policy.alignToClock
            ? (Math.floor((lastFetched - offset) / policy.interval) + 1) * policy.interval + offset
            : lastFetched + policy.interval;
    },

    getAllTokens() {
        return Object.values(this.TOKENS);
    },

    getToken(tokenId) {
        return this.TOKENS[tokenId] || null;
    },

    getDisplayName(tokenId) {
        const token = this.getToken(tokenId);
        return token ? token.displayName : tokenId;
    },

    getDefaultToken() {
        return 'bitcoin';
    },

    getDefaultPeriod() {
        return this.PERIODS.ONE_DAY;
    },

    isSupportedToken(tokenId) {
        return Boolean(this.getToken(tokenId));
    },

    isSupportedPeriod(period) {
        return Object.prototype.hasOwnProperty.call(this.PERIOD_PATHS, period);
    },

    isChartPeriod(period) {
        return Object.prototype.hasOwnProperty.call(this.PERIODS, period);
    },

    isRepositoryRequest(tokenId, period) {
        // The global index is neither a selectable token nor a chart period.
        return period === 'FEAR_GREED'
            ? tokenId === 'market'
            : Boolean(this.getEndpointPath(tokenId, period));
    },

    getEndpointPath(tokenId, period) {
        if (!this.isSupportedToken(tokenId) || !this.isSupportedPeriod(period)) {
            return null;
        }

        return `${tokenId}/${this.PERIOD_PATHS[period]}`;
    },
};
