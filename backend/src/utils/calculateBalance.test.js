const calculateBalances = require('./calculateBalance');

describe('calculateBalances', () => {
  test('returns empty object for no expenses or settlements', () => {
    expect(calculateBalances([], [])).toEqual({});
  });

  test('equal split: payer gets credit, others get debit', () => {
    const expenses = [
      {
        amount: 90,
        currency: 'INR',
        paidBy: 'user1',
        splitAmong: ['user1', 'user2', 'user3'],
        splitType: 'equal',
        splitDetails: [],
      },
    ];
    const result = calculateBalances(expenses, []);
    expect(result['user1'].INR).toBeCloseTo(60);
    expect(result['user2'].INR).toBeCloseTo(-30);
    expect(result['user3'].INR).toBeCloseTo(-30);
  });

  test('unequal split: splitDetails amounts are used correctly', () => {
    const expenses = [
      {
        amount: 100,
        currency: 'USD',
        paidBy: 'user1',
        splitAmong: ['user1', 'user2', 'user3'],
        splitType: 'unequal',
        splitDetails: [
          { user: 'user1', amount: 50 },
          { user: 'user2', amount: 30 },
          { user: 'user3', amount: 20 },
        ],
      },
    ];
    const result = calculateBalances(expenses, []);
    expect(result['user1'].USD).toBeCloseTo(50);
    expect(result['user2'].USD).toBeCloseTo(-30);
    expect(result['user3'].USD).toBeCloseTo(-20);
  });

  test('multiple expenses accumulate correctly', () => {
    const expenses = [
      {
        amount: 60,
        currency: 'INR',
        paidBy: 'user1',
        splitAmong: ['user1', 'user2'],
        splitType: 'equal',
        splitDetails: [],
      },
      {
        amount: 30,
        currency: 'INR',
        paidBy: 'user2',
        splitAmong: ['user1', 'user2'],
        splitType: 'equal',
        splitDetails: [],
      },
    ];
    const result = calculateBalances(expenses, []);
    // Expense 1: user1 paid 60, split 30 each → user1 +30, user2 -30
    // Expense 2: user2 paid 30, split 15 each → user1 -15, user2 +15
    // Net: user1 +15, user2 -15
    expect(result['user1'].INR).toBeCloseTo(15);
    expect(result['user2'].INR).toBeCloseTo(-15);
  });

  test('settlements adjust balances correctly', () => {
    const expenses = [
      {
        amount: 90,
        currency: 'INR',
        paidBy: 'user1',
        splitAmong: ['user1', 'user2', 'user3'],
        splitType: 'equal',
        splitDetails: [],
      },
    ];
    const settlements = [
      {
        paidBy: 'user2',
        paidTo: 'user1',
        amount: 30,
        currency: 'INR',
      },
    ];
    const result = calculateBalances(expenses, settlements);
    // After expense: user1 +60, user2 -30, user3 -30
    // Settlement: paidBy (user2) debt decreases by +30 → user2 = 0
    //            paidTo (user1) credit decreases by -30 → user1 = +30
    // Net: user1 +30, user2 0, user3 -30
    expect(result['user1'].INR).toBeCloseTo(30);
    expect(result['user2'].INR).toBeCloseTo(0);
    expect(result['user3'].INR).toBeCloseTo(-30);
  });

  test('handles multiple currencies independently', () => {
    const expenses = [
      {
        amount: 100,
        currency: 'USD',
        paidBy: 'user1',
        splitAmong: ['user1', 'user2'],
        splitType: 'equal',
        splitDetails: [],
      },
      {
        amount: 500,
        currency: 'INR',
        paidBy: 'user2',
        splitAmong: ['user1', 'user2'],
        splitType: 'equal',
        splitDetails: [],
      },
    ];
    const result = calculateBalances(expenses, []);
    // USD: user1 +50, user2 -50
    expect(result['user1'].USD).toBeCloseTo(50);
    expect(result['user2'].USD).toBeCloseTo(-50);
    // INR: user1 -250, user2 +250
    expect(result['user1'].INR).toBeCloseTo(-250);
    expect(result['user2'].INR).toBeCloseTo(250);
  });

  test('handles expense with no split participants gracefully', () => {
    const expenses = [
      {
        amount: 100,
        currency: 'INR',
        paidBy: 'user1',
        splitAmong: [],
        splitType: 'equal',
        splitDetails: [],
      },
    ];
    const result = calculateBalances(expenses, []);
    expect(result['user1'].INR).toBeCloseTo(100);
  });

  test('defaults to INR when currency is missing on expense', () => {
    const expenses = [
      {
        amount: 100,
        paidBy: 'user1',
        splitAmong: ['user1', 'user2'],
        splitType: 'equal',
        splitDetails: [],
      },
    ];
    const result = calculateBalances(expenses, []);
    expect(result['user1'].INR).toBeCloseTo(50);
    expect(result['user2'].INR).toBeCloseTo(-50);
  });

  test('multiple settlements stack correctly', () => {
    const expenses = [
      {
        amount: 90,
        currency: 'INR',
        paidBy: 'user1',
        splitAmong: ['user1', 'user2', 'user3'],
        splitType: 'equal',
        splitDetails: [],
      },
    ];
    const settlements = [
      { paidBy: 'user2', paidTo: 'user1', amount: 15, currency: 'INR' },
      { paidBy: 'user3', paidTo: 'user1', amount: 15, currency: 'INR' },
    ];
    const result = calculateBalances(expenses, settlements);
    // After expense: user1 +60, user2 -30, user3 -30
    // Settlement 1 (user2→user1): user2 +15 → -15, user1 -15 → +45
    // Settlement 2 (user3→user1): user3 +15 → -15, user1 -15 → +30
    // Net: user1 +30, user2 -15, user3 -15
    expect(result['user1'].INR).toBeCloseTo(30);
    expect(result['user2'].INR).toBeCloseTo(-15);
    expect(result['user3'].INR).toBeCloseTo(-15);
  });
});
