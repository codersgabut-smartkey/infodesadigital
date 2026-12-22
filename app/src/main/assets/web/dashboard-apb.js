function calculateApb(apb) {
  apb.incomes = apb.incomes || [];
  apb.expenses = apb.expenses || [];
  const totalIncome = apb.incomes.reduce((sum, item) => sum + numVal(item.amount), 0);
  const totalExpense = apb.expenses.reduce((sum, item) => sum + numVal(item.amount), 0);
  let used = 0;
  apb.expenses.forEach((item, index) => {
    if (totalExpense <= 0) {
      item.percent = 0;
      return;
    }
    const remaining = Math.max(0, 100 - used);
    const raw = Math.round(numVal(item.amount) / totalExpense * 100);
    const percent = index === apb.expenses.length - 1 ? remaining : Math.min(remaining, Math.max(0, raw));
    item.percent = percent;
    used += percent;
  });
  apb.calculated = { totalIncome, totalExpense, surplusDeficit: totalIncome - totalExpense, percentTotal: totalExpense > 0 && apb.expenses.length ? 100 : 0 };
  return apb.calculated;
}

function bindApbAutoCalc() {
  document.querySelectorAll('#incomeRows [data-key="amount"], #expenseRows [data-key="amount"]').forEach(input => {
    input.value = formatMoneyInputValue(input.value);
    input.addEventListener('input', () => {
      input.value = formatMoneyInputValue(input.value);
      input.setSelectionRange(input.value.length, input.value.length);
      updateApbPreview();
    });
  });
  updateApbPreview();
}

function updateApbPreview() {
  if (!$('incomeRows') || !$('expenseRows')) return;
  const apb = {
    ...(state.apbdesa || {}),
    year: val('apbYearInput'),
    source: val('apbSourceInput'),
    incomes: collectRows('incomeRows').map(x => ({ label: x.label, amount: numVal(x.amount) })),
    expenses: collectRows('expenseRows').map(x => ({ category: x.category, amount: numVal(x.amount) }))
  };
  const calc = calculateApb(apb);
  state.apbdesa = apb;
  if ($('apbCalcIncome')) $('apbCalcIncome').textContent = formatRp(calc.totalIncome);
  if ($('apbCalcExpense')) $('apbCalcExpense').textContent = formatRp(calc.totalExpense);
  if ($('apbCalcSurplus')) $('apbCalcSurplus').textContent = formatRp(calc.surplusDeficit);
  if ($('apbCalcPercent')) $('apbCalcPercent').textContent = `${calc.percentTotal}%`;
  const percentInputs = [...$('expenseRows').querySelectorAll('[data-key="percent"]')];
  apb.expenses.forEach((item, index) => {
    if (percentInputs[index]) percentInputs[index].value = item.percent;
  });
  if (typeof enhanceApbDeficitWarning === 'function') enhanceApbDeficitWarning();
}

