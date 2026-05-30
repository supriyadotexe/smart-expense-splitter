const supportedCurrencies = {
    INR: 'INR',
    USD: 'USD',
    EUR: 'EUR',
    GBP: 'GBP',
    '₹': 'INR',
    '$': 'USD',
    '€': 'EUR',
    '£': 'GBP',
};

function normalizeCurrency(value) {
    if (typeof value !== 'string') {
        return null;
    }

    const trimmedValue = value.trim();
    return supportedCurrencies[trimmedValue] || supportedCurrencies[trimmedValue.toUpperCase()] || null;
}

module.exports = { supportedCurrencies, normalizeCurrency };