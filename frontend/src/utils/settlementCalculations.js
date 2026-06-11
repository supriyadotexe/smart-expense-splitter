export function computeSettlementAdjustedExpenses(expenses, settlements, userId) {
  if (!userId) return [];

  const userSettlements = settlements.filter((s) => {
    const payerId = typeof s.paidBy === 'object' ? s.paidBy?._id : s.paidBy;
    const payeeId = typeof s.paidTo === 'object' ? s.paidTo?._id : s.paidTo;
    return payerId === userId || payeeId === userId;
  });

  const settlementEffect = {};
  const settledPayers = new Set();
  userSettlements.forEach((s) => {
    const payerId = typeof s.paidBy === 'object' ? s.paidBy?._id : s.paidBy;
    const payeeId = typeof s.paidTo === 'object' ? s.paidTo?._id : s.paidTo;
    const currency = s.currency || 'INR';
    if (!settlementEffect[currency]) settlementEffect[currency] = 0;
    if (payerId === userId) settlementEffect[currency] -= Number(s.amount) || 0;
    if (payeeId === userId) settlementEffect[currency] += Number(s.amount) || 0;
    if (payeeId === userId) settledPayers.add(payerId);
  });

  const expNets = expenses.map((exp) => {
    const paidById = typeof exp.paidBy === 'object' ? exp.paidBy?._id : exp.paidBy;
    const splitIds = (exp.splitAmong || []).map((s) => typeof s === 'object' ? s?._id : s);
    const userIsPayer = paidById === userId;
    const userIsSplit = splitIds.includes(userId);
    let share = 0;
    if (userIsSplit) {
      if (exp.splitType === 'unequal' && exp.splitDetails?.length > 0) {
        const detail = exp.splitDetails.find(sd => {
          const sdId = typeof sd.user === 'object' ? sd.user?._id : sd.user;
          return sdId === userId;
        });
        share = detail ? Number(detail.amount) || 0 : 0;
      } else {
        share = splitIds.length > 0 ? (Number(exp.amount) || 0) / splitIds.length : 0;
      }
    }
    let net = 0;
    if (userIsPayer && userIsSplit) net = (Number(exp.amount) || 0) - share;
    else if (userIsPayer) net = Number(exp.amount) || 0;
    else if (userIsSplit) net = -share;
    return { exp, net, currency: exp.currency || 'INR', paidById, splitIds };
  });

  const posTotalByCurr = {};
  const negTotalByCurr = {};
  expNets.forEach(({ net, currency }) => {
    if (net > 0) posTotalByCurr[currency] = (posTotalByCurr[currency] || 0) + net;
    if (net < 0) negTotalByCurr[currency] = (negTotalByCurr[currency] || 0) + Math.abs(net);
  });

  return expNets.map((item) => {
    let adjustedNet = item.net;
    const se = settlementEffect[item.currency] || 0;
    if (se > 0 && item.net > 0 && posTotalByCurr[item.currency] > 0) {
      const reduction = Math.min(se, posTotalByCurr[item.currency]);
      const ratio = reduction / posTotalByCurr[item.currency];
      adjustedNet = item.net - (item.net * ratio);
    } else if (se < 0 && item.net < 0 && negTotalByCurr[item.currency] > 0) {
      const reduction = Math.min(Math.abs(se), negTotalByCurr[item.currency]);
      const ratio = reduction / negTotalByCurr[item.currency];
      adjustedNet = item.net + (Math.abs(item.net) * ratio);
    }

    let isBalanced = !isFinite(adjustedNet) || Math.abs(adjustedNet) < 0.01;
    if (!isBalanced && adjustedNet < 0) {
      const paidToPayer = userSettlements.filter((s) => {
        const sp = typeof s.paidBy === 'object' ? s.paidBy?._id : s.paidBy;
        const st = typeof s.paidTo === 'object' ? s.paidTo?._id : s.paidTo;
        return sp === userId && st === item.paidById;
      });
      const totalPaid = paidToPayer.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
      if (totalPaid >= Math.abs(adjustedNet)) isBalanced = true;
    }

    return { ...item, adjustedNet, isBalanced, settlementEffect, settledPayers };
  });
}

function extractId(obj) {
  return typeof obj === 'object' && obj !== null ? (obj._id || obj.id) : obj;
}

export function computePerPersonBalances(expenses, settlements) {
  const balances = {};

  function apply(uid, currency, delta) {
    const id = typeof uid === 'object' ? (uid._id || uid.id) : uid;
    if (!id) return;
    if (!balances[id]) balances[id] = {};
    if (!balances[id][currency]) balances[id][currency] = 0;
    balances[id][currency] = Math.round((balances[id][currency] + delta) * 100) / 100;
  }

  (expenses || []).forEach(exp => {
    const currency = exp.currency || 'INR';
    const amount = Number(exp.amount) || 0;
    const paidBy = extractId(exp.paidBy);
    const splitAmong = (exp.splitAmong || []).map(extractId).filter(Boolean);

    if (exp.splitType === 'unequal' && exp.splitDetails?.length > 0) {
      exp.splitDetails.forEach(sd => {
        apply(sd.user, currency, -(sd.amount || 0));
      });
    } else {
      const cnt = splitAmong.length;
      const share = cnt > 0 ? amount / cnt : 0;
      splitAmong.forEach(uid => apply(uid, currency, -share));
    }
    apply(paidBy, currency, amount);
  });

  (settlements || []).forEach(settle => {
    const currency = settle.currency || 'INR';
    const amount = Number(settle.amount) || 0;
    const paidBy = extractId(settle.paidBy);
    const paidTo = extractId(settle.paidTo);
    apply(paidBy, currency, amount);
    apply(paidTo, currency, -amount);
  });

  return balances;
}

export function computeSimplifiedSettlements(expenses, settlements) {
  const balances = computePerPersonBalances(expenses, settlements);

  const currencies = new Set();
  Object.values(balances).forEach(b => Object.keys(b).forEach(c => currencies.add(c)));

  const result = [];
  currencies.forEach(currency => {
    const entries = Object.entries(balances)
      .map(([uid, curBal]) => ({ uid, amount: curBal[currency] || 0 }))
      .filter(e => Math.abs(e.amount) > 0.01);

    const creditors = entries.filter(e => e.amount > 0).sort((a, b) => b.amount - a.amount);
    const debtors = entries.filter(e => e.amount < 0).sort((a, b) => a.amount - b.amount);

    let ci = 0, di = 0;
    while (ci < creditors.length && di < debtors.length) {
      const payment = Math.min(creditors[ci].amount, -debtors[di].amount);
      if (payment > 0.01) {
        result.push({
          fromId: debtors[di].uid,
          toId: creditors[ci].uid,
          amount: Math.round(payment * 100) / 100,
          currency,
        });
      }
      creditors[ci].amount = Math.round((creditors[ci].amount - payment) * 100) / 100;
      debtors[di].amount = Math.round((debtors[di].amount + payment) * 100) / 100;
      if (creditors[ci].amount < 0.01) ci++;
      if (debtors[di].amount > -0.01) di++;
    }
  });

  return result;
}

export function buildUserNameMap(group, expenses, settlements) {
  const map = {};

  (group.members || []).forEach(m => {
    if (typeof m === 'object' && m._id) map[m._id] = m.name || 'Unknown';
  });

  (expenses || []).forEach(exp => {
    if (typeof exp.paidBy === 'object' && exp.paidBy._id) {
      map[exp.paidBy._id] = exp.paidBy.name || map[exp.paidBy._id] || 'Unknown';
    }
    (exp.splitAmong || []).forEach(s => {
      if (typeof s === 'object' && s._id) {
        map[s._id] = s.name || map[s._id] || 'Unknown';
      }
    });
  });

  (settlements || []).forEach(s => {
    if (typeof s.paidBy === 'object' && s.paidBy._id) {
      map[s.paidBy._id] = s.paidBy.name || map[s.paidBy._id] || 'Unknown';
    }
    if (typeof s.paidTo === 'object' && s.paidTo._id) {
      map[s.paidTo._id] = s.paidTo.name || map[s.paidTo._id] || 'Unknown';
    }
  });

  return map;
}