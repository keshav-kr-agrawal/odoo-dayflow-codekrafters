// Payroll computation — pure, no I/O

export interface SalaryComponents {
  basic: number;           // in rupees
  hra?: number;
  special_allowance?: number;
  [key: string]: number | undefined;
}

export interface PayrollInput {
  salary: SalaryComponents;
  workingDays: number;
  paidDays: number;
  lopDays: number;
}

export interface PayrollResult {
  gross: number;
  deductions: number;
  net: number;
  breakdown: {
    earnings: Array<{ label: string; amount: number }>;
    deductions: Array<{ label: string; amount: number }>;
  };
}

export function computePayroll(input: PayrollInput): PayrollResult {
  const { salary, workingDays, paidDays, lopDays } = input;
  const ratio = workingDays > 0 ? paidDays / workingDays : 0;

  const earnings: Array<{ label: string; amount: number }> = [];

  for (const [key, amount] of Object.entries(salary)) {
    if (amount === undefined || amount <= 0) continue;
    const prorated = Math.round(amount * ratio * 100) / 100;
    const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
    earnings.push({ label, amount: prorated });
  }

  const gross = earnings.reduce((s, e) => s + e.amount, 0);

  // LOP deduction
  const deductionsList: Array<{ label: string; amount: number }> = [];
  if (lopDays > 0 && workingDays > 0) {
    const dailyRate = gross / workingDays;
    const lopAmount = Math.round(dailyRate * lopDays * 100) / 100;
    deductionsList.push({ label: `LOP (${lopDays} days)`, amount: lopAmount });
  }

  const deductions = deductionsList.reduce((s, d) => s + d.amount, 0);
  const net = Math.round((gross - deductions) * 100) / 100;

  return {
    gross: Math.round(gross * 100) / 100,
    deductions: Math.round(deductions * 100) / 100,
    net,
    breakdown: { earnings, deductions: deductionsList },
  };
}

export function workingDaysInMonth(year: number, month: number): number {
  let count = 0;
  const date = new Date(year, month - 1, 1);
  while (date.getMonth() === month - 1) {
    const day = date.getDay();
    if (day !== 0 && day !== 6) count++;
    date.setDate(date.getDate() + 1);
  }
  return count;
}
