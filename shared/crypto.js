// artllex – Arkadiusz Pajda
'use strict';

globalThis.MoneyLensCrypto = {
  BTC: {
    name: 'Bitcoin',
    symbol: '₿',
    aliases: ['₿', 'bitcoin', 'bitcoins']
  },
  ETH: {
    name: 'Ethereum',
    symbol: 'Ξ',
    aliases: ['Ξ', 'ether', 'ethers', 'ethereum']
  },
  SOL: {
    name: 'Solana',
    symbol: 'SOL',
    aliases: ['solana']
  },
  DOGE: {
    name: 'Dogecoin',
    symbol: 'Ð',
    aliases: ['Ð', 'dogecoin', 'dogecoins']
  },
  LTC: {
    name: 'Litecoin',
    symbol: 'Ł',
    aliases: ['Ł', 'litecoin', 'litecoins']
  },
  BCH: {
    name: 'Bitcoin Cash',
    symbol: 'BCH',
    aliases: ['bitcoin cash']
  },
  XRP: {
    name: 'XRP',
    symbol: 'XRP',
    aliases: ['ripple']
  },
  ADA: {
    name: 'Cardano',
    symbol: 'ADA',
    aliases: ['cardano']
  },
  BNB: {
    name: 'BNB',
    symbol: 'BNB',
    aliases: ['binance coin', 'bnb']
  },
  USDT: {
    name: 'Tether',
    symbol: 'USDT',
    aliases: ['tether']
  },
  USDC: {
    name: 'USD Coin',
    symbol: 'USDC',
    aliases: ['usd coin']
  },
  XMR: {
    name: 'Monero',
    symbol: 'XMR',
    aliases: ['monero']
  },
  DOT: {
    name: 'Polkadot',
    symbol: 'DOT',
    aliases: ['polkadot']
  },
  AVAX: {
    name: 'Avalanche',
    symbol: 'AVAX',
    aliases: ['avalanche']
  },
  LINK: {
    name: 'Chainlink',
    symbol: 'LINK',
    aliases: ['chainlink']
  }
};

globalThis.MoneyLensCryptoCodes =
  new Set(Object.keys(globalThis.MoneyLensCrypto));
