function calculateBalances(expenses, settlements) {
    const balances = {};

    function ensureUserCurrencyBalance(userId, currency) {
        if (!balances[userId]) {
            balances[userId] = {};
        }

        if (!balances[userId][currency]) {
            balances[userId][currency] = 0;
        }
    }

    function applyBalanceChange(userId, currency, amountDelta) {
        ensureUserCurrencyBalance(userId, currency);
        balances[userId][currency] = Math.round((balances[userId][currency] + amountDelta) * 100) / 100;
    }

    expenses.forEach(exp => {
        const currency = exp.currency || 'INR';
        if (exp.splitType === 'unequal' && exp.splitDetails && exp.splitDetails.length > 0) {
            exp.splitDetails.forEach(sd => {
                applyBalanceChange(sd.user.toString(), currency, -(sd.amount || 0));
            });
        } else {
            const splitAmount = exp.splitAmong.length > 0 ? exp.amount / exp.splitAmong.length : 0;
            exp.splitAmong.forEach(uid => {
                applyBalanceChange(uid.toString(), currency, -splitAmount);
            });
        }
        applyBalanceChange(exp.paidBy.toString(), currency, exp.amount);
    });

    settlements.forEach(settle => {
        const currency = settle.currency || 'INR';
        applyBalanceChange(settle.paidBy.toString(), currency, settle.amount);
        applyBalanceChange(settle.paidTo.toString(), currency, -settle.amount);
    });

    return balances;
}

module.exports = calculateBalances;