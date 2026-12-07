// Currency Exchange & Remittance Calculator - Public service
// Calculates currency conversion with remittance fee breakdown.

const DEFAULT_RATES = {
  // Base: 1 USD = X BDT (approximate, fallback rates)
  USD: 1,
  BDT: 117.50,
  EUR: 0.92,
  GBP: 0.79,
  SAR: 3.75,
  AED: 3.67,
  INR: 83.50,
  JPY: 149.00,
  CAD: 1.36,
  AUD: 1.53,
};

const REMITTANCE_SERVICES = [
  {
    name: 'Bank Transfer',
    feeType: 'fixed',
    fee: 5.00,
    exchangeRateMargin: 0.02, // 2% below market rate
  },
  {
    name: 'Mobile Money (bKash/Nagad)',
    feeType: 'percentage',
    fee: 1.5, // 1.5%
    exchangeRateMargin: 0.01,
  },
  {
    name: 'Western Union',
    feeType: 'fixed',
    fee: 8.00,
    exchangeRateMargin: 0.03,
  },
  {
    name: 'MoneyGram',
    feeType: 'fixed',
    fee: 6.00,
    exchangeRateMargin: 0.025,
  },
];

export function getDefaultRates() {
  return { ...DEFAULT_RATES };
}

export function convertCurrency(amount, fromCurrency, toCurrency, rates = DEFAULT_RATES) {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();

  if (!rates[from] || !rates[to]) {
    throw new Error(`Unsupported currency: ${from} or ${to}`);
  }

  // Convert to USD first, then to target
  const inUSD = amount / rates[from];
  const converted = inUSD * rates[to];

  return {
    amount,
    fromCurrency: from,
    toCurrency: to,
    convertedAmount: Math.round(converted * 100) / 100,
    rate: Math.round((rates[to] / rates[from]) * 100000) / 100000,
  };
}

export function calculateRemittance(amountUSD, serviceName, rates = DEFAULT_RATES) {
  const service = REMITTANCE_SERVICES.find((s) => s.name === serviceName);
  if (!service) throw new Error('Unknown remittance service');

  let fee;
  if (service.feeType === 'fixed') {
    fee = service.fee;
  } else {
    fee = Math.round((amountUSD * (service.fee / 100)) * 100) / 100;
  }

  const rateWithMargin = rates.BDT * (1 - service.exchangeRateMargin);
  const recipientBDT = Math.round((amountUSD - fee) * rateWithMargin * 100) / 100;

  return {
    service: service.name,
    amountUSD,
    fee,
    exchangeRateMargin: service.exchangeRateMargin,
    effectiveRate: Math.round(rateWithMargin * 100) / 100,
    recipientBDT,
    totalCost: Math.round(fee * 100) / 100,
  };
}

export function calculateAllRemittanceOptions(amountUSD, rates = DEFAULT_RATES) {
  return REMITTANCE_SERVICES.map((s) => calculateRemittance(amountUSD, s.name, rates));
}
