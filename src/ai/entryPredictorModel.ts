import type { Category, Transaction, TransactionType } from '../types/index.ts';

export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'digital_wallet';

export interface CategoryPrediction {
  name: string;
  confidence: number;
}

export interface EntryPrediction {
  predictedType: TransactionType;
  typeConfidence: number;
  predictedCategory: string;
  categoryConfidence: number;
  alternateCategories: CategoryPrediction[];
  suggestedTags: string[];
  suggestedAmount: number | null;
  suggestedPaymentMethod: PaymentMethod | null;
  reason: string;
}

interface DomainPrior {
  category: string;
  type: TransactionType;
  keywords: string[];
  defaultTags: string[];
  preferredMethod?: PaymentMethod;
}

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'at', 'by', 'with', 'from', 'via', 'my', 'new',
]);

const DOMAIN_PRIORS: DomainPrior[] = [
  {
    category: 'Salary & Wages',
    type: 'income',
    keywords: ['salary', 'payroll', 'paycheck', 'wages', 'stipend', 'bonus', 'appraisal', 'ctc', 'monthly pay'],
    defaultTags: ['salary', 'income'],
    preferredMethod: 'bank_transfer',
  },
  {
    category: 'Freelance & Projects',
    type: 'income',
    keywords: ['freelance', 'client', 'project', 'invoice', 'consulting', 'contract', 'upwork', 'fiverr', 'design', 'retainer'],
    defaultTags: ['freelance', 'client'],
    preferredMethod: 'bank_transfer',
  },
  {
    category: 'Investments & Dividends',
    type: 'income',
    keywords: ['dividend', 'interest', 'stock', 'mutual fund', 'sip', 'fd', 'return', 'profit', 'nifty', 'zerodha', 'groww', 'crypto'],
    defaultTags: ['investment', 'passive'],
    preferredMethod: 'bank_transfer',
  },
  {
    category: 'Side Business',
    type: 'income',
    keywords: ['sales', 'store', 'shop', 'commission', 'business', 'side hustle', 'resell', 'affiliate'],
    defaultTags: ['business'],
    preferredMethod: 'digital_wallet',
  },
  {
    category: 'Other Income',
    type: 'income',
    keywords: ['refund', 'cashback', 'gift', 'reimbursement', 'bonus', 'reward', 'settlement'],
    defaultTags: ['refund'],
    preferredMethod: 'digital_wallet',
  },
  {
    category: 'Housing & Rent',
    type: 'expense',
    keywords: ['rent', 'apartment', 'flat', 'house', 'lease', 'maintenance', 'society', 'brokerage', 'mortgage', 'emi', 'deposit'],
    defaultTags: ['housing', 'fixed'],
    preferredMethod: 'bank_transfer',
  },
  {
    category: 'Food & Groceries',
    type: 'expense',
    keywords: [
      'food', 'grocery', 'groceries', 'swiggy', 'zomato', 'blinkit', 'zepto', 'instamart', 'bigbasket',
      'dinner', 'lunch', 'breakfast', 'coffee', 'cafe', 'tea', 'restaurant', 'pizza', 'burger', 'milk',
      'vegetables', 'fruits', 'bakery', 'snack', 'biryani', 'dmart',
    ],
    defaultTags: ['food', 'essential'],
    preferredMethod: 'digital_wallet',
  },
  {
    category: 'Transportation & Gas',
    type: 'expense',
    keywords: [
      'uber', 'ola', 'rapido', 'cab', 'taxi', 'auto', 'metro', 'bus', 'train', 'irctc', 'flight',
      'petrol', 'diesel', 'fuel', 'gas', 'parking', 'toll', 'fastag', 'servicing', 'bike', 'car',
    ],
    defaultTags: ['commute', 'travel'],
    preferredMethod: 'digital_wallet',
  },
  {
    category: 'Utilities & Bills',
    type: 'expense',
    keywords: [
      'electricity', 'power', 'water', 'wifi', 'broadband', 'fiber', 'internet', 'airtel', 'jio',
      'vi', 'bsnl', 'recharge', 'mobile', 'postpaid', 'cylinder', 'lpg', 'gas bill', 'utility', 'bill',
    ],
    defaultTags: ['bills', 'essential'],
    preferredMethod: 'bank_transfer',
  },
  {
    category: 'Entertainment & Leisure',
    type: 'expense',
    keywords: ['movie', 'cinema', 'pvr', 'inox', 'bookmyshow', 'game', 'gaming', 'concert', 'party', 'outing', 'trip', 'travel', 'hotel', 'vacation'],
    defaultTags: ['leisure', 'weekend'],
    preferredMethod: 'card',
  },
  {
    category: 'Healthcare & Medical',
    type: 'expense',
    keywords: ['doctor', 'hospital', 'clinic', 'medical', 'medicine', 'pharmacy', 'apollo', 'pharmeasy', '1mg', 'lab', 'test', 'dental', 'health', 'checkup'],
    defaultTags: ['health', 'essential'],
    preferredMethod: 'card',
  },
  {
    category: 'Shopping & Apparel',
    type: 'expense',
    keywords: ['amazon', 'flipkart', 'myntra', 'ajio', 'nykaa', 'shopping', 'shoes', 'clothes', 'shirt', 'jeans', 'dress', 'electronics', 'gadget', 'mall'],
    defaultTags: ['shopping'],
    preferredMethod: 'card',
  },
  {
    category: 'Education & Courses',
    type: 'expense',
    keywords: ['course', 'udemy', 'coursera', 'book', 'books', 'tuition', 'college', 'school', 'exam', 'workshop', 'certification', 'study'],
    defaultTags: ['learning'],
    preferredMethod: 'card',
  },
  {
    category: 'Subscriptions & Software',
    type: 'expense',
    keywords: ['netflix', 'spotify', 'youtube', 'prime', 'hotstar', 'subscription', 'icloud', 'google one', 'chatgpt', 'claude', 'software', 'saas', 'domain', 'hosting'],
    defaultTags: ['subscription', 'recurring'],
    preferredMethod: 'card',
  },
];

export function tokenizeText(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return [];

  const words = normalized.split(' ').filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  const tokens = [...words];

  // Include bigrams for stronger multi-word matching (e.g. "monthly salary", "gas bill")
  for (let i = 0; i < words.length - 1; i++) {
    tokens.push(`${words[i]}_${words[i + 1]}`);
  }

  return tokens;
}

function computeMedian(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 100) / 100;
  }
  return sorted[mid];
}

export class EntryPredictorModel {
  private categoryTokenCounts = new Map<string, Map<string, number>>();
  private categoryTotals = new Map<string, number>();
  private categoryDocCounts = new Map<string, number>();
  private categoryTypeMap = new Map<string, TransactionType>();
  private categoryTagsMap = new Map<string, Map<string, number>>();
  private vocabulary = new Set<string>();
  private transactions: Transaction[] = [];

  constructor(transactions: Transaction[], categories: Category[]) {
    this.train(transactions, categories);
  }

  private addSample(
    category: string,
    type: TransactionType,
    tokens: string[],
    weight: number,
    tags: string[] = []
  ) {
    if (!category || !tokens.length) return;

    this.categoryTypeMap.set(category, type);
    this.categoryDocCounts.set(category, (this.categoryDocCounts.get(category) || 0) + weight);

    let tokenMap = this.categoryTokenCounts.get(category);
    if (!tokenMap) {
      tokenMap = new Map<string, number>();
      this.categoryTokenCounts.set(category, tokenMap);
    }

    let totalTokens = this.categoryTotals.get(category) || 0;
    for (const token of tokens) {
      this.vocabulary.add(token);
      tokenMap.set(token, (tokenMap.get(token) || 0) + weight);
      totalTokens += weight;
    }
    this.categoryTotals.set(category, totalTokens);

    if (tags.length > 0) {
      let tagMap = this.categoryTagsMap.get(category);
      if (!tagMap) {
        tagMap = new Map<string, number>();
        this.categoryTagsMap.set(category, tagMap);
      }
      for (const tag of tags) {
        const clean = tag.trim().toLowerCase();
        if (clean) {
          tagMap.set(clean, (tagMap.get(clean) || 0) + weight);
        }
      }
    }
  }

  private train(transactions: Transaction[], categories: Category[]) {
    this.transactions = transactions;

    // 1. Seed domain priors (weight = 1)
    for (const prior of DOMAIN_PRIORS) {
      const tokens = prior.keywords.flatMap((kw) => tokenizeText(kw));
      this.addSample(prior.category, prior.type, tokens, 1, prior.defaultTags);
    }

    // 2. Seed user's custom/existing category names (weight = 1.5)
    for (const cat of categories) {
      const catTokens = tokenizeText(cat.name);
      if (catTokens.length > 0) {
        this.addSample(cat.name, cat.type, catTokens, 1.5);
      }
    }

    // 3. Train incrementally on user's actual historical ledger (weight = 3)
    for (const tx of transactions) {
      const text = `${tx.title} ${tx.notes || ''}`;
      const tokens = tokenizeText(text);
      this.addSample(tx.category, tx.type, tokens, 3, tx.tags || []);
    }
  }

  public predict(title: string, notes: string = ''): EntryPrediction | null {
    const rawInput = `${title} ${notes}`.trim();
    if (rawInput.length < 2) return null;

    const inputTokens = tokenizeText(rawInput);
    const normalizedInput = title.trim().toLowerCase();

    if (inputTokens.length === 0) return null;

    const vocabSize = Math.max(1, this.vocabulary.size);
    const totalDocs = Array.from(this.categoryDocCounts.values()).reduce((sum, v) => sum + v, 0) || 1;

    // Multinomial Naive Bayes log-posterior scoring
    const logScores: Array<{ category: string; logScore: number }> = [];

    for (const [category, docWeight] of this.categoryDocCounts.entries()) {
      const priorProb = Math.log(docWeight / totalDocs);
      const tokenMap = this.categoryTokenCounts.get(category) || new Map<string, number>();
      const totalCatTokens = this.categoryTotals.get(category) || 0;

      let likelihood = 0;
      let directMatches = 0;

      for (const token of inputTokens) {
        const count = tokenMap.get(token) || 0;
        if (count > 0) directMatches += 1;
        // Also check partial prefix match for in-progress typing (e.g. "swig" -> "swiggy")
        let partialBoost = 0;
        if (count === 0 && token.length >= 3) {
          for (const [knownToken, knownCount] of tokenMap.entries()) {
            if (knownToken.startsWith(token)) {
              partialBoost = Math.max(partialBoost, Math.min(knownCount, 2) * 0.65);
            }
          }
        }

        const smoothed = (count + partialBoost + 0.5) / (totalCatTokens + 0.5 * vocabSize);
        likelihood += Math.log(smoothed);
      }

      // Slight bonus when input tokens actually overlap with category evidence
      const matchBonus = directMatches > 0 ? directMatches * 0.6 : 0;
      logScores.push({
        category,
        logScore: priorProb + likelihood + matchBonus,
      });
    }

    if (logScores.length === 0) return null;

    // Softmax over log-scores for calibrated probability distribution
    const maxLog = Math.max(...logScores.map((s) => s.logScore));
    const expScores = logScores.map((s) => ({
      category: s.category,
      weight: Math.exp(s.logScore - maxLog),
    }));
    const sumExp = expScores.reduce((sum, s) => sum + s.weight, 0) || 1;

    const ranked = expScores
      .map((s) => ({
        name: s.category,
        confidence: Math.round((s.weight / sumExp) * 100) / 100,
      }))
      .sort((a, b) => b.confidence - a.confidence);

    const topCategory = ranked[0];
    if (!topCategory || topCategory.confidence < 0.12) {
      return null;
    }

    const predictedType = this.categoryTypeMap.get(topCategory.name) || 'expense';

    // Aggregate type confidence across all categories of the predicted type
    const typeConfidence =
      Math.round(
        ranked
          .filter((r) => (this.categoryTypeMap.get(r.name) || 'expense') === predictedType)
          .reduce((sum, r) => sum + r.confidence, 0) * 100
      ) / 100;

    // Find matching historical transactions for amount, payment method, and personalized tags
    const historyMatches = this.transactions.filter((tx) => {
      const txTitle = tx.title.toLowerCase();
      if (normalizedInput.length >= 2 && (txTitle.includes(normalizedInput) || normalizedInput.includes(txTitle))) {
        return true;
      }
      const txTokens = new Set(tokenizeText(`${tx.title} ${tx.notes || ''}`));
      const overlap = inputTokens.filter((t) => txTokens.has(t)).length;
      return overlap >= 1 && tx.category === topCategory.name;
    });

    const suggestedAmount = computeMedian(historyMatches.map((m) => m.amount));

    // Most frequent payment method from history matches, falling back to domain prior
    let suggestedPaymentMethod: PaymentMethod | null = null;
    if (historyMatches.length > 0) {
      const methodCounts = new Map<PaymentMethod, number>();
      for (const m of historyMatches) {
        if (m.paymentMethod) {
          methodCounts.set(m.paymentMethod, (methodCounts.get(m.paymentMethod) || 0) + 1);
        }
      }
      const topMethod = Array.from(methodCounts.entries()).sort((a, b) => b[1] - a[1])[0];
      if (topMethod) suggestedPaymentMethod = topMethod[0];
    } else {
      const prior = DOMAIN_PRIORS.find((p) => p.category === topCategory.name);
      suggestedPaymentMethod = prior?.preferredMethod || null;
    }

    // Collect top suggested tags from history matches + category tag frequencies
    const tagScoreMap = new Map<string, number>();
    for (const m of historyMatches) {
      for (const tag of m.tags || []) {
        const clean = tag.trim().toLowerCase();
        if (clean) tagScoreMap.set(clean, (tagScoreMap.get(clean) || 0) + 4);
      }
    }
    const catTagMap = this.categoryTagsMap.get(topCategory.name);
    if (catTagMap) {
      for (const [tag, score] of catTagMap.entries()) {
        tagScoreMap.set(tag, (tagScoreMap.get(tag) || 0) + score);
      }
    }
    const suggestedTags = Array.from(tagScoreMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([tag]) => tag);

    const reason =
      historyMatches.length > 0
        ? `Learned from ${historyMatches.length} past ${historyMatches.length === 1 ? 'entry' : 'entries'}`
        : 'Predicted from spending keyword patterns';

    return {
      predictedType,
      typeConfidence,
      predictedCategory: topCategory.name,
      categoryConfidence: topCategory.confidence,
      alternateCategories: ranked.slice(1, 3),
      suggestedTags,
      suggestedAmount,
      suggestedPaymentMethod,
      reason,
    };
  }
}
