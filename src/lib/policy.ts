// Pure policy evaluator — no I/O, fully testable
// Interprets the `rules` JSONB stored on leave_policies rows.

export interface PolicyRules {
  accrual?: {
    method: 'fixed' | 'prorated';
    days_per_year: number;
    credit_on: 'join_anniversary' | 'jan_1' | 'monthly';
  };
  carry_forward?: {
    allowed: boolean;
    max_days?: number;
    expires_on?: string; // ISO date or 'never'
  };
  constraints?: {
    min_days?: number;
    max_consecutive?: number;
    notice_days?: number;
    half_day_allowed?: boolean;
    sandwich_rule?: boolean; // weekends/holidays between leave count as leave
  };
  negative_balance?: {
    allowed: boolean;
    max_deficit?: number;
    convert_to_lop?: boolean;
  };
}

export interface VerdictInput {
  balance: string;          // current balance as string (e.g. "5.00")
  requested_days: number;
  from_date: string;        // ISO date
  to_date: string;
  policy: PolicyRules;
}

export interface Verdict {
  eligible: boolean;
  shortfall: number;        // 0 if eligible
  warnings: string[];
  will_go_negative: boolean;
  convert_to_lop: boolean;
}

export function evaluateLeaveRequest(input: VerdictInput): Verdict {
  const { balance, requested_days, policy } = input;
  const balanceNum = parseFloat(balance);
  const warnings: string[] = [];

  const { constraints, negative_balance } = policy;

  // Min days check
  if (constraints?.min_days && requested_days < constraints.min_days) {
    warnings.push(`Minimum ${constraints.min_days} day(s) required per request.`);
  }

  // Max consecutive check
  if (constraints?.max_consecutive && requested_days > constraints.max_consecutive) {
    warnings.push(`Maximum ${constraints.max_consecutive} consecutive days allowed.`);
  }

  const shortfall = Math.max(0, requested_days - balanceNum);
  const will_go_negative = shortfall > 0;

  let eligible = shortfall === 0;
  let convert_to_lop = false;

  if (will_go_negative) {
    if (negative_balance?.allowed) {
      const maxDeficit = negative_balance.max_deficit ?? 0;
      if (shortfall <= maxDeficit) {
        eligible = true;
        warnings.push(`Balance insufficient. ${shortfall} day(s) will reduce balance below zero.`);
      } else {
        eligible = false;
        if (negative_balance.convert_to_lop) {
          convert_to_lop = true;
          eligible = true;
          warnings.push(`${shortfall} day(s) will be treated as Loss of Pay.`);
        }
      }
    } else {
      eligible = false;
    }
  }

  // Half-day check
  if (requested_days === 0.5 && constraints?.half_day_allowed === false) {
    eligible = false;
    warnings.push('Half-day leave not permitted under this policy.');
  }

  return { eligible, shortfall, warnings, will_go_negative, convert_to_lop };
}

// Compute prorated accrual for a mid-month joiner/exiter
export function computeProratedAccrual(
  daysPerYear: number,
  joinDate: string,
  periodYear: number,
  periodMonth: number,
): number {
  const daysInMonth = new Date(periodYear, periodMonth, 0).getDate();
  const join = new Date(joinDate);

  if (join.getFullYear() > periodYear || (join.getFullYear() === periodYear && join.getMonth() + 1 > periodMonth)) {
    return 0; // not yet joined
  }

  let workingDays = daysInMonth;
  if (join.getFullYear() === periodYear && join.getMonth() + 1 === periodMonth) {
    workingDays = daysInMonth - join.getDate() + 1;
  }

  const monthlyRate = daysPerYear / 12;
  return Math.round((monthlyRate * workingDays / daysInMonth) * 100) / 100;
}
