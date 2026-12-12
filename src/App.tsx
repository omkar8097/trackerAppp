import { Suspense, lazy, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ExpenseProvider } from './context/ExpenseContext';
import { SecurityProvider } from './context/SecurityContext';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { PasscodeLockModal } from './components/auth/PasscodeLockModal';
import { SummaryCards } from './components/dashboard/SummaryCards';
import { FinancialCoachCard } from './components/dashboard/FinancialCoachCard';
import { ExpenseCharts } from './components/dashboard/ExpenseCharts';
import { BudgetProgress } from './components/dashboard/BudgetProgress';
import { TransactionList } from './components/transactions/TransactionList';

const AnalyticsPage = lazy(() =>
  import('./components/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);

export function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics'>('dashboard');

  return (
    <AuthProvider>
      <ExpenseProvider>
        <SecurityProvider>
          <div className="min-h-screen bg-[#0a0b0e] bg-[radial-gradient(ellipse_80%_40%_at_50%_-10%,rgba(91,185,152,0.05),transparent)] text-zinc-100 flex flex-col font-sans selection:bg-emerald-300/25 selection:text-emerald-200">
            <PWAInstallPrompt />
            <PasscodeLockModal />

            {/* Top Header Navbar */}
            <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

            {/* Main Content Container */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 md:py-8 space-y-6 md:space-y-8 pb-28 md:pb-12">
              {activeTab === 'dashboard' ? (
                <>
                  {/* Top Stat Summary Cards */}
                  <section id="summary-section">
                    <SummaryCards />
                  </section>

                  {/* On-Device AI Financial Coach */}
                  <section id="coach-section">
                    <FinancialCoachCard compact />
                  </section>

                  {/* Financial Visual Charts */}
                  <section id="charts-section">
                    <ExpenseCharts />
                  </section>

                  {/* Category Budget Limits */}
                  <section id="budgets-section">
                    <BudgetProgress />
                  </section>

                  {/* Detailed Transaction History Table */}
                  <section id="transactions-section" className="pt-2">
                    <TransactionList />
                  </section>
                </>
              ) : (
                /* Dedicated Standalone Analytics View */
                <Suspense
                  fallback={
                    <div className="p-10 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] text-center text-xs text-zinc-400">
                      Loading analytics...
                    </div>
                  }
                >
                  <AnalyticsPage />
                </Suspense>
              )}
            </main>

            {/* Floating Mobile Bottom Navigation Bar */}
            <MobileBottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

            {/* Footer */}
            <footer className="border-t border-white/[0.06] bg-[#0a0b0e] py-6 mb-16 md:mb-0 text-center text-xs text-zinc-500">
              <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
                <p>ExpenseFlow • Firebase Auth & Realtime Cloud Firestore Tracker</p>
                <p className="text-zinc-600">Built with React, Vite, TypeScript & Tailwind CSS</p>
              </div>
            </footer>
          </div>
        </SecurityProvider>
      </ExpenseProvider>
    </AuthProvider>
  );
}

export default App;
