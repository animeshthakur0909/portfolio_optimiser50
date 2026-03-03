'use client';

import { useState } from 'react';
import { fetchTiingoData } from '@/lib/tiingo';
import { calculateReturns, calculateExpectedReturns, calculateCovarianceMatrix, simulatePortfolios, calculateVaR } from '@/lib/portfolio';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Loader2, AlertCircle, TrendingUp, Activity, BarChart3, Settings2, Briefcase, ShieldAlert, LineChart as LineChartIcon } from 'lucide-react';

const PIE_COLORS = ['#0f172a', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316'];

export default function QuantPortfolioOptimizer() {
  const [apiKey, setApiKey] = useState('');
  const [tickers, setTickers] = useState('AAPL, MSFT, GOOGL, AMZN');
  const [startDate, setStartDate] = useState('2020-01-01');
  const [endDate, setEndDate] = useState('2024-01-01');
  const [riskFreeRate, setRiskFreeRate] = useState(0.02);
  const [subjectiveViews, setSubjectiveViews] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<any>(null);

  const handleOptimize = async () => {
    if (!apiKey) {
      setError('Please enter a Tiingo API Key');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const tickerList = tickers.split(',').map(t => t.trim().toUpperCase()).filter(t => t);
      
      if (tickerList.length < 2) {
        throw new Error('Please enter at least 2 tickers for optimization.');
      }
      
      const { dates, priceMatrix } = await fetchTiingoData(tickerList, startDate, endDate, apiKey);
      
      const returns = calculateReturns(priceMatrix);
      let expectedReturns = calculateExpectedReturns(returns);
      const covMatrix = calculateCovarianceMatrix(returns);
      
      // Apply subjective views (simplified Black-Litterman approach)
      if (subjectiveViews) {
        const views = subjectiveViews.split(',').map(v => v.trim());
        views.forEach(view => {
          const [ticker, ret] = view.split(':');
          if (ticker && ret) {
            const index = tickerList.indexOf(ticker.trim().toUpperCase());
            if (index !== -1) {
              expectedReturns[index] = parseFloat(ret.trim());
            }
          }
        });
      }

      const optimal = simulatePortfolios(expectedReturns, covMatrix, 10000, riskFreeRate);
      const var95 = calculateVaR(returns, optimal.weights, 0.95);
      
      // Prepare chart data
      const pieData = optimal.weights.map((w, i) => ({
        name: tickerList[i],
        value: w * 100
      })).filter(d => d.value > 0.1);

      // Calculate cumulative returns for line chart
      const cumulativeReturns = [];
      let optCumReturn = 1;
      let eqCumReturn = 1;
      const eqWeight = 1 / tickerList.length;
      
      for (let i = 0; i < dates.length - 1; i++) {
        let optDaily = 0;
        let eqDaily = 0;
        for (let j = 0; j < tickerList.length; j++) {
          optDaily += optimal.weights[j] * returns[j][i];
          eqDaily += eqWeight * returns[j][i];
        }
        optCumReturn *= (1 + optDaily);
        eqCumReturn *= (1 + eqDaily);
        
        cumulativeReturns.push({
          date: dates[i + 1],
          'Optimized': (optCumReturn - 1) * 100,
          'Equal Weight': (eqCumReturn - 1) * 100
        });
      }

      setResults({
        optimal,
        var95,
        pieData,
        cumulativeReturns,
        tickerList
      });
    } catch (err: any) {
      setError(err.message || 'An error occurred during optimization');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans flex flex-col lg:flex-row">
      {/* Sidebar */}
      <div className="w-full lg:w-[380px] bg-white border-r border-slate-200 flex flex-col h-screen lg:sticky lg:top-0 z-10 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center shadow-sm">
              <LineChartIcon className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Quant Optimizer</h1>
          </div>
          <p className="text-sm text-slate-500 ml-11">Modern Portfolio Theory Engine</p>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* API Key Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <Settings2 className="w-4 h-4 text-slate-400" />
              <h2>Connection</h2>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Tiingo API Key</label>
              <input 
                type="password" 
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="Enter your API key"
              />
            </div>
          </div>

          <div className="h-px bg-slate-100 w-full"></div>

          {/* Parameters Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <Briefcase className="w-4 h-4 text-slate-400" />
              <h2>Portfolio Parameters</h2>
            </div>
            
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Assets (Comma-separated tickers)</label>
              <input 
                type="text" 
                value={tickers}
                onChange={(e) => setTickers(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                placeholder="AAPL, MSFT, GOOGL"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Start Date</label>
                <input 
                  type="date" 
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">End Date</label>
                <input 
                  type="date" 
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-medium text-slate-500">Risk-Free Rate</label>
                <span className="text-xs font-semibold text-slate-700">{(riskFreeRate * 100).toFixed(1)}%</span>
              </div>
              <input 
                type="range" 
                min="0" max="0.1" step="0.001"
                value={riskFreeRate}
                onChange={(e) => setRiskFreeRate(parseFloat(e.target.value))}
                className="w-full accent-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Subjective Views (Black-Litterman)</label>
              <input 
                type="text" 
                value={subjectiveViews}
                onChange={(e) => setSubjectiveViews(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                placeholder="AAPL: 0.12, MSFT: 0.10"
              />
              <p className="text-[11px] text-slate-400 mt-1.5">Format: TICKER: EXPECTED_RETURN</p>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50/50">
          <button 
            onClick={handleOptimize}
            disabled={loading}
            className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-all flex items-center justify-center text-sm shadow-sm active:scale-[0.98]"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <BarChart3 className="w-4 h-4 mr-2" />}
            {loading ? 'Running Simulation...' : 'Optimize Portfolio'}
          </button>

          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-lg flex items-start text-red-600 text-sm animate-in slide-in-from-bottom-2">
              <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
              <span className="leading-tight">{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Dashboard */}
      <div className="flex-1 p-6 lg:p-10 overflow-y-auto h-screen bg-[#f8fafc]">
        {!results && !loading && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 max-w-md mx-auto text-center">
            <div className="w-20 h-20 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center mb-6">
              <BarChart3 className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-xl font-semibold text-slate-700 mb-2">Ready to Optimize</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Enter your Tiingo API key and select your assets in the sidebar. The engine will run a Monte Carlo simulation to find the maximum Sharpe ratio portfolio.
            </p>
          </div>
        )}

        {loading && (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-10 h-10 mb-6 animate-spin text-blue-500" />
            <p className="text-slate-600 font-medium animate-pulse">Fetching historical data & running simulations...</p>
            <p className="text-slate-400 text-sm mt-2">This may take a few moments depending on the date range.</p>
          </div>
        )}

        {results && (
          <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Optimization Results</h2>
              <p className="text-slate-500 text-sm mt-1">Based on {results.tickerList.length} assets from {startDate} to {endDate}</p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center text-slate-500 mb-3">
                  <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center mr-3">
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider">Expected Return</span>
                </div>
                <div className="text-3xl font-bold text-slate-900 tracking-tight">
                  {(results.optimal.expectedReturn * 100).toFixed(2)}<span className="text-xl text-slate-400 font-medium">%</span>
                </div>
              </div>
              
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center text-slate-500 mb-3">
                  <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center mr-3">
                    <Activity className="w-4 h-4 text-amber-600" />
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider">Volatility (Risk)</span>
                </div>
                <div className="text-3xl font-bold text-slate-900 tracking-tight">
                  {(results.optimal.volatility * 100).toFixed(2)}<span className="text-xl text-slate-400 font-medium">%</span>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center text-slate-500 mb-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center mr-3">
                    <BarChart3 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider">Sharpe Ratio</span>
                </div>
                <div className="text-3xl font-bold text-slate-900 tracking-tight">
                  {results.optimal.sharpeRatio.toFixed(2)}
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center text-slate-500 mb-3">
                  <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center mr-3">
                    <ShieldAlert className="w-4 h-4 text-red-600" />
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider">95% Daily VaR</span>
                </div>
                <div className="text-3xl font-bold text-slate-900 tracking-tight">
                  {(results.var95 * 100).toFixed(2)}<span className="text-xl text-slate-400 font-medium">%</span>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
                <h3 className="text-base font-semibold text-slate-900 mb-1">Optimal Allocation</h3>
                <p className="text-xs text-slate-500 mb-6">Tangency portfolio weights</p>
                <div className="flex-1 min-h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={results.pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                        label={({ name, value }: any) => `${name} ${Number(value).toFixed(1)}%`}
                        labelLine={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                      >
                        {results.pieData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any) => `${Number(value).toFixed(2)}%`}
                        contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}}
                      />
                      <Legend 
                        verticalAlign="bottom" 
                        height={36}
                        iconType="circle"
                        wrapperStyle={{fontSize: '12px', color: '#475569'}}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
                <h3 className="text-base font-semibold text-slate-900 mb-1">Cumulative Returns</h3>
                <p className="text-xs text-slate-500 mb-6">Optimized vs Equal Weight Backtest</p>
                <div className="flex-1 min-h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={results.cumulativeReturns} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis 
                        dataKey="date" 
                        tick={{fontSize: 11, fill: '#94a3b8'}} 
                        tickMargin={12}
                        minTickGap={40}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis 
                        tick={{fontSize: 11, fill: '#94a3b8'}} 
                        tickFormatter={(val) => `${val.toFixed(0)}%`}
                        width={45}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip 
                        formatter={(value: any) => [`${Number(value).toFixed(2)}%`]}
                        labelStyle={{color: '#64748b', marginBottom: '4px', fontSize: 12}}
                        contentStyle={{borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', padding: '12px'}}
                      />
                      <Legend 
                        verticalAlign="top" 
                        align="right"
                        iconType="circle"
                        wrapperStyle={{fontSize: '12px', paddingBottom: '20px'}} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="Optimized" 
                        stroke="#0f172a" 
                        strokeWidth={2.5} 
                        dot={false} 
                        activeDot={{r: 6, strokeWidth: 0}} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="Equal Weight" 
                        stroke="#94a3b8" 
                        strokeWidth={2} 
                        strokeDasharray="5 5"
                        dot={false} 
                        activeDot={{r: 6, strokeWidth: 0}} 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            
          </div>
        )}
      </div>
    </div>
  );
}
