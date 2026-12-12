import type { Budget, Transaction } from '../types/index.ts';
import { getCurrentMonthISO, parseLocalDate } from '../utils/formatters.ts';

export type RecommendationPriority = 'high' | 'medium' | 'tip';
export type RecommendationTopic =
  | 'savings'
  | 'budget'
  | 'anomaly'
  | 'recurring'
  | 'habit'
  | 'income';

export interface AdvisorRecommendation {
  id: string;
  priority: RecommendationPriority;
  topic: RecommendationTopic;
  title: string;
  detail: string;
  potentialMonthlySavings?: number;
}

export interface HealthScoreBreakdown {
  savingsScore: number; // max 35
  budgetScore: number; // max 25
  cashflowScore: number; // max 25
  stabilityScore: number; // max 15
}

export interface AdvisorReport {
  healthScore: number; // 0 - 100
  healthGrade: 'Excellent' | 'Healthy' | 'Needs Attention' | 'At Risk';
  breakdown: HealthScoreBreakdown;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlySavingsRate: number;
  topExpenseCategory: { name: string; amount: number; sharePct: number } | null;
  recurringEstimate: number;
  potentialTotalMonthlySavings: number;
  recommendations: AdvisorRecommendation[];
}

function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function analyzeFinancialHealth(
  transactions: Transaction[],
  budgets: Budget[],
  referenceDate: Date = new Date()
): AdvisorReport {
  if (!transactions.length) {
    return {
      healthScore: 50,
      healthGrade: 'Needs Attention',
      breakdown: { savingsScore: 0, budgetScore: 25, cashflowScore: 15, stabilityScore: 10 },
      monthlyIncome: 0,
      monthlyExpense: 0,
      monthlySavingsRate: 0,
      topExpenseCategory: null,
      recurringEstimate: 0,
      potentialTotalMonthlySavings: 0,
      recommendations: [
        {
          id: 'no-data',
          priority: 'tip',
          topic: 'savings',
          title: 'Add transactions to unlock personalized insights',
          detail: 'Record your income and expenses so the advisor can detect spending spikes, recurring costs, and savings opportunities.',
        },
      ],
    };
  }

  const refYear = referenceDate.getFullYear();
  const refMonthIndex = referenceDate.getMonth();
  const refMonthStr = String(refMonthIndex + 1).padStart(2, '0');
  const daysInMonth = new Date(refYear, refMonthIndex + 1, 0).getDate();
  const dayOfMonth = Math.max(1, referenceDate.getDate());
  const currentMonthRange = {
    start: `${refYear}-${refMonthStr}-01`,
    end: `${refYear}-${refMonthStr}-${String(daysInMonth).padStart(2, '0')}`,
  };
  const activeMonthRange = currentMonthRange ?? getCurrentMonthISO();

  const currentMonthTx = transactions.filter(
    (t) => t.date >= activeMonthRange.start && t.date <= activeMonthRange.end
  );
  const analysisTx = currentMonthTx.length > 0 ? currentMonthTx : transactions;

  const monthlyIncome = analysisTx
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthlyExpense = analysisTx
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlySavingsRate =
    monthlyIncome > 0 ? ((monthlyIncome - monthlyExpense) / monthlyIncome) * 100 : 0;

  // Group current-period expenses by category
  const catSpendMap = new Map<string, number>();
  for (const tx of analysisTx.filter((t) => t.type === 'expense')) {
    catSpendMap.set(tx.category, (catSpendMap.get(tx.category) || 0) + tx.amount);
  }
  const sortedCategories = Array.from(catSpendMap.entries()).sort((a, b) => b[1] - a[1]);
  const topCatEntry = sortedCategories[0] || null;
  const topExpenseCategory =
    topCatEntry && monthlyExpense > 0
      ? {
          name: topCatEntry[0],
          amount: topCatEntry[1],
          sharePct: Math.round((topCatEntry[1] / monthlyExpense) * 100),
        }
      : null;

  const recommendations: AdvisorRecommendation[] = [];

  // 1. Savings Rate & Cashflow Analysis
  if (monthlyIncome === 0 && monthlyExpense > 0) {
    recommendations.push({
      id: 'missing-income',
      priority: 'high',
      topic: 'income',
      title: 'No income recorded for this period',
      detail: `You have ${formatINR(monthlyExpense)} in expenses with ₹0 income logged this month. Add salary or freelance income entries to track your true savings rate.`,
    });
  } else if (monthlyExpense > monthlyIncome) {
    const deficit = monthlyExpense - monthlyIncome;
    recommendations.push({
      id: 'cashflow-deficit',
      priority: 'high',
      topic: 'savings',
      title: `Monthly spending exceeds income by ${formatINR(deficit)}`,
      detail: `Trimming expenses by ${formatINR(deficit)} brings you back to break-even, and cutting ${formatINR(deficit + monthlyIncome * 0.15)} unlocks a 15% savings buffer.`,
      potentialMonthlySavings: Math.round(deficit),
    });
  } else if (monthlyIncome > 0 && monthlySavingsRate < 20) {
    const targetSavings = monthlyIncome * 0.2;
    const currentSavings = monthlyIncome - monthlyExpense;
    const gap = Math.max(0, targetSavings - currentSavings);
    recommendations.push({
      id: 'savings-below-20',
      priority: 'medium',
      topic: 'savings',
      title: `Boost savings rate from ${monthlySavingsRate.toFixed(1)}% to 20%+`,
      detail: `You're saving ${formatINR(currentSavings)}/mo. Trimming ${formatINR(gap)} across discretionary categories hits the 20% savings benchmark (${formatINR(targetSavings * 12)}/yr).`,
      potentialMonthlySavings: Math.round(gap),
    });
  } else if (monthlyIncome > 0 && monthlySavingsRate >= 25) {
    recommendations.push({
      id: 'strong-savings',
      priority: 'tip',
      topic: 'savings',
      title: `Strong ${monthlySavingsRate.toFixed(1)}% savings rate`,
      detail: `You're retaining ${formatINR(monthlyIncome - monthlyExpense)} this period. Consider channeling surplus into SIPs, index funds, or an emergency reserve.`,
    });
  }

  // 2. Budget Adherence & End-of-Month Pace Projection
  let budgetIssuesCount = 0;
  const activeBudgets = budgets.filter((b) => b.monthlyLimit > 0);
  const progressRatio = currentMonthTx.length > 0 ? dayOfMonth / daysInMonth : 1;

  for (const budget of activeBudgets) {
    const spent = catSpendMap.get(budget.categoryName) || 0;
    const pct = (spent / budget.monthlyLimit) * 100;

    if (spent > budget.monthlyLimit) {
      budgetIssuesCount += 1;
      const overage = spent - budget.monthlyLimit;
      recommendations.push({
        id: `budget-over-${budget.categoryId}`,
        priority: 'high',
        topic: 'budget',
        title: `${budget.categoryName} is over budget by ${formatINR(overage)}`,
        detail: `Spent ${formatINR(spent)} vs your ${formatINR(budget.monthlyLimit)} limit (${pct.toFixed(0)}%). Pause non-essential purchases in this category for the rest of the month.`,
        potentialMonthlySavings: Math.round(overage),
      });
    } else if (pct >= 80) {
      budgetIssuesCount += 0.5;
      recommendations.push({
        id: `budget-warn-${budget.categoryId}`,
        priority: 'medium',
        topic: 'budget',
        title: `${budget.categoryName} reached ${pct.toFixed(0)}% of budget`,
        detail: `Only ${formatINR(budget.monthlyLimit - spent)} remains of your ${formatINR(budget.monthlyLimit)} limit.`,
      });
    } else if (currentMonthTx.length > 0 && dayOfMonth >= 5 && dayOfMonth < daysInMonth) {
      const projected = spent / progressRatio;
      if (projected > budget.monthlyLimit * 1.15 && spent > 0) {
        const projectedOverage = projected - budget.monthlyLimit;
        recommendations.push({
          id: `budget-pace-${budget.categoryId}`,
          priority: 'medium',
          topic: 'budget',
          title: `${budget.categoryName} is pacing ${formatINR(projectedOverage)} over limit`,
          detail: `At ${formatINR(spent / dayOfMonth)}/day, month-end spend projects to ${formatINR(projected)} vs your ${formatINR(budget.monthlyLimit)} target.`,
          potentialMonthlySavings: Math.round(projectedOverage * 0.5),
        });
      }
    }
  }

  // Suggest setting a budget for top unbudgeted expense category
  if (topExpenseCategory && !activeBudgets.some((b) => b.categoryName === topExpenseCategory.name)) {
    const suggestedCap = Math.round((topExpenseCategory.amount * 0.85) / 100) * 100;
    const estSave = Math.max(0, topExpenseCategory.amount - suggestedCap);
    recommendations.push({
      id: `unbudgeted-top-${topExpenseCategory.name}`,
      priority: 'tip',
      topic: 'budget',
      title: `Set a monthly cap for ${topExpenseCategory.name}`,
      detail: `${topExpenseCategory.name} is your #1 expense (${topExpenseCategory.sharePct}% of spend at ${formatINR(topExpenseCategory.amount)}) with no budget limit yet. A ${formatINR(suggestedCap)} cap could save ~${formatINR(estSave)}/mo.`,
      potentialMonthlySavings: estSave > 0 ? estSave : undefined,
    });
  }

  // 3. Month-over-Month Category Spike / Anomaly Detection
  const historicalCatMonthly = new Map<string, Map<string, number>>();
  for (const tx of transactions.filter((t) => t.type === 'expense')) {
    const d = parseLocalDate(tx.date);
    if (isNaN(d.getTime())) continue;
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (ym === `${refYear}-${refMonthStr}`) continue; // exclude current month for baseline

    let mMap = historicalCatMonthly.get(tx.category);
    if (!mMap) {
      mMap = new Map<string, number>();
      historicalCatMonthly.set(tx.category, mMap);
    }
    mMap.set(ym, (mMap.get(ym) || 0) + tx.amount);
  }

  for (const [catName, currentAmount] of sortedCategories) {
    const pastMonths = historicalCatMonthly.get(catName);
    if (!pastMonths || pastMonths.size === 0) continue;
    const pastAvg =
      Array.from(pastMonths.values()).reduce((sum, v) => sum + v, 0) / pastMonths.size;
    if (pastAvg > 0 && currentAmount > pastAvg * 1.25 && currentAmount - pastAvg >= 500) {
      const surgePct = ((currentAmount - pastAvg) / pastAvg) * 100;
      const excess = currentAmount - pastAvg;
      recommendations.push({
        id: `spike-${catName}`,
        priority: surgePct >= 50 ? 'high' : 'medium',
        topic: 'anomaly',
        title: `${catName} spiked +${surgePct.toFixed(0)}% vs prior average`,
        detail: `Current spend is ${formatINR(currentAmount)} compared to your ${formatINR(pastAvg)} historical average (+${formatINR(excess)}).`,
        potentialMonthlySavings: Math.round(excess * 0.5),
      });
    }
  }

  // 4. Recurring / Subscription Cost Detection
  const titleMonthMap = new Map<string, { amounts: number[]; months: Set<string>; category: string }>();
  for (const tx of transactions.filter((t) => t.type === 'expense')) {
    const key = tx.title.trim().toLowerCase();
    const d = parseLocalDate(tx.date);
    const ym = isNaN(d.getTime()) ? 'unknown' : `${d.getFullYear()}-${d.getMonth() + 1}`;
    const entry = titleMonthMap.get(key) || { amounts: [], months: new Set<string>(), category: tx.category };
    entry.amounts.push(tx.amount);
    entry.months.add(ym);
    titleMonthMap.set(key, entry);
  }

  let recurringEstimate = 0;
  for (const tx of analysisTx.filter((t) => t.type === 'expense')) {
    if (tx.category === 'Subscriptions & Software') {
      recurringEstimate += tx.amount;
    } else {
      const rec = titleMonthMap.get(tx.title.trim().toLowerCase());
      if (rec && rec.months.size >= 2 && tx.category !== 'Housing & Rent') {
        recurringEstimate += tx.amount;
      }
    }
  }

  if (recurringEstimate > 0) {
    const shareOfIncome = monthlyIncome > 0 ? (recurringEstimate / monthlyIncome) * 100 : 0;
    recommendations.push({
      id: 'recurring-audit',
      priority: shareOfIncome > 10 ? 'medium' : 'tip',
      topic: 'recurring',
      title: `Recurring & subscription spend: ${formatINR(recurringEstimate)}/mo`,
      detail: `That adds up to ~${formatINR(recurringEstimate * 12)}/year. Auditing unused plans or switching to annual tiers typically saves 15–20%.`,
      potentialMonthlySavings: Math.round(recurringEstimate * 0.15),
    });
  }

  // 5. Weekend vs. Weekday Spending Habit Pattern
  let weekdayTotal = 0;
  let weekendTotal = 0;
  const weekdayDates = new Set<string>();
  const weekendDates = new Set<string>();

  for (const tx of analysisTx.filter((t) => t.type === 'expense' && t.category !== 'Housing & Rent')) {
    const d = parseLocalDate(tx.date);
    if (isNaN(d.getTime())) continue;
    const day = d.getDay();
    if (day === 0 || day === 6) {
      weekendTotal += tx.amount;
      weekendDates.add(tx.date);
    } else {
      weekdayTotal += tx.amount;
      weekdayDates.add(tx.date);
    }
  }

  const avgWeekday = weekdayDates.size > 0 ? weekdayTotal / weekdayDates.size : 0;
  const avgWeekend = weekendDates.size > 0 ? weekendTotal / weekendDates.size : 0;
  if (avgWeekday > 0 && avgWeekend > avgWeekday * 1.4 && weekendTotal >= 1000) {
    const ratio = avgWeekend / avgWeekday;
    const trimTarget = Math.round((avgWeekend - avgWeekday) * weekendDates.size * 0.4);
    recommendations.push({
      id: 'weekend-habit',
      priority: 'tip',
      topic: 'habit',
      title: `Weekend spending is ${ratio.toFixed(1)}× higher than weekdays`,
      detail: `You average ${formatINR(avgWeekend)}/day on weekends vs ${formatINR(avgWeekday)}/day on weekdays (excluding rent). Setting a weekend cap could save ~${formatINR(trimTarget)}/mo.`,
      potentialMonthlySavings: trimTarget > 0 ? trimTarget : undefined,
    });
  }

  // 6. Actionable Discretionary Cut Simulation (What-If)
  const discretionaryTop = sortedCategories.find(([name]) => name !== 'Housing & Rent' && name !== 'Utilities & Bills');
  if (discretionaryTop && discretionaryTop[1] >= 1500) {
    const [catName, catAmount] = discretionaryTop;
    const cut15 = Math.round(catAmount * 0.15);
    const newSavingsRate =
      monthlyIncome > 0
        ? Math.max(0, ((monthlyIncome - (monthlyExpense - cut15)) / monthlyIncome) * 100)
        : 0;
    recommendations.push({
      id: 'whatif-top-cut',
      priority: 'tip',
      topic: 'savings',
      title: `15% trim on ${catName} saves ${formatINR(cut15 * 12)}/yr`,
      detail:
        monthlyIncome > 0
          ? `Reducing ${catName} from ${formatINR(catAmount)} to ${formatINR(catAmount - cut15)} lifts your savings rate to ${newSavingsRate.toFixed(1)}%.`
          : `Reducing ${catName} by 15% frees ${formatINR(cut15)} every month.`,
      potentialMonthlySavings: cut15,
    });
  }

  // Compute Financial Health Score (0-100)
  const savingsScore =
    monthlyIncome > 0
      ? Math.round(Math.min(35, Math.max(0, (monthlySavingsRate / 30) * 35)))
      : 0;

  const budgetScore =
    activeBudgets.length > 0
      ? Math.round(Math.max(0, 25 - (budgetIssuesCount / activeBudgets.length) * 25))
      : 15;

  const cashflowScore =
    monthlyIncome > monthlyExpense
      ? 25
      : monthlyIncome === monthlyExpense && monthlyIncome > 0
      ? 15
      : 5;

  const incomeSources = new Set(
    transactions.filter((t) => t.type === 'income').map((t) => t.category)
  ).size;
  const topConcentrationPenalty =
    topExpenseCategory && topExpenseCategory.sharePct > 65 ? 5 : 0;
  const stabilityScore = Math.max(
    0,
    Math.min(15, 8 + Math.min(4, incomeSources * 2) + (activeBudgets.length >= 3 ? 3 : 1) - topConcentrationPenalty)
  );

  const healthScore = Math.min(100, Math.max(0, savingsScore + budgetScore + cashflowScore + stabilityScore));
  const healthGrade: AdvisorReport['healthGrade'] =
    healthScore >= 80
      ? 'Excellent'
      : healthScore >= 60
      ? 'Healthy'
      : healthScore >= 40
      ? 'Needs Attention'
      : 'At Risk';

  // Sort recommendations: high -> medium -> tip, then by savings impact
  const priorityRank: Record<RecommendationPriority, number> = { high: 0, medium: 1, tip: 2 };
  const sortedRecommendations = [...recommendations].sort((a, b) => {
    const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
    if (pDiff !== 0) return pDiff;
    return (b.potentialMonthlySavings || 0) - (a.potentialMonthlySavings || 0);
  });

  // De-duplicate overlapping savings estimates conservatively (max of top 3 distinct topics)
  const topSavingsByTopic = new Map<string, number>();
  for (const r of sortedRecommendations) {
    if (r.potentialMonthlySavings && r.potentialMonthlySavings > 0) {
      const prev = topSavingsByTopic.get(r.topic) || 0;
      topSavingsByTopic.set(r.topic, Math.max(prev, r.potentialMonthlySavings));
    }
  }
  const potentialTotalMonthlySavings = Math.round(
    Array.from(topSavingsByTopic.values()).reduce((sum, v) => sum + v, 0)
  );

  return {
    healthScore,
    healthGrade,
    breakdown: {
      savingsScore,
      budgetScore,
      cashflowScore,
      stabilityScore,
    },
    monthlyIncome,
    monthlyExpense,
    monthlySavingsRate: Math.max(0, monthlySavingsRate),
    topExpenseCategory,
    recurringEstimate,
    potentialTotalMonthlySavings,
    recommendations: sortedRecommendations,
  };
}
