
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Building2, AlertOctagon } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { runVerificationEngine } from '../services/tokenRouterService';
import { ClaimVerificationResult } from '../types';
import { useApp } from '../contexts/AppContext';
import ReportActions from '../components/ReportActions';
import SdgBadge from '../components/SdgBadge';

// Type casting to bypass strict environment checks
const MotionDiv = motion.div as any;

const CsrDashboard: React.FC = () => {
  const { t, theme, dir, language } = useApp();
  const isLight = theme === 'light';
  const isAr = language === 'ar';
  
  const [claim, setClaim] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<ClaimVerificationResult | null>(null);
  
  const [chartData, setChartData] = useState<Array<{ month: string; emissions: number }>>([]);

  // Only months with reports the user actually saved are shown; there is no
  // placeholder series, so an empty browser shows an empty state.
  React.useEffect(() => {
    import('../services/SessionStore').then(({ SessionStore }) => {
      const byMonth = new Map<string, { date: Date; values: number[] }>();
      for (const session of SessionStore.getSessions()) {
        const co2 = session.previewMetrics?.co2Total || 0;
        if (co2 <= 0) continue;
        const saved = new Date(session.timestamp);
        const date = new Date(saved.getFullYear(), saved.getMonth(), 1);
        const entry = byMonth.get(date.toISOString()) ?? { date, values: [] };
        entry.values.push(co2);
        byMonth.set(date.toISOString(), entry);
      }
      setChartData(
        [...byMonth.values()]
          .sort((a, b) => a.date.getTime() - b.date.getTime())
          .slice(-6)
          .map(({ date, values }) => ({
            month: date.toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US', { month: 'short', year: '2-digit' }),
            emissions: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length),
          })),
      );
    });
  }, [language]);

  const handleVerify = async () => {
    if (!claim.trim()) return;
    setVerifying(true);
    try {
      const result = await runVerificationEngine(claim, language);
      setVerificationResult(result);
    } catch (e) {
      console.error(e);
    } finally {
      setVerifying(false);
    }
  };

  const getVerdictColor = (v: string) => {
    if (v === 'Scientifically Accurate' || v === 'دقيق علمياً') return 'text-green-500';
    if (v === 'Plausible' || v === 'معقول') return 'text-yellow-500';
    return 'text-red-500';
  };

  const bgSection = isLight ? 'bg-gray-50' : 'bg-black';
  const textMain = isLight ? 'text-gray-900' : 'text-white';
  const textSub = isLight ? 'text-gray-500' : 'text-gray-400';
  const cardBg = isLight ? 'bg-white border-gray-200' : 'bg-white/5 border-white/10';

  return (
    <div id="csr-dashboard-container" className={`min-h-screen pt-32 lg:pt-36 px-6 pb-20 ${bgSection} transition-colors duration-500`} dir={dir}>
      <div className="max-w-7xl mx-auto">
        <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
            <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-500/10 text-gray-500 text-xs font-bold uppercase tracking-wider mb-4 border border-gray-500/20">
                    <Building2 className="w-3 h-3" /> {t.csr.title}
                </div>
                <h1 className={`text-4xl md:text-5xl font-bold mb-2 ${textMain}`}>{t.csr.title}</h1>
                <p className={`${textSub} max-w-2xl`}>
                    {t.csr.desc}
                </p>
                <div className="mt-4">
                    <SdgBadge sdgs={[7, 11, 12, 13]} />
                </div>
            </div>
            <ReportActions
                targetId="csr-dashboard-container"
                filename="Kairo_Claim_Review"
                title={language === 'ar' ? 'مراجعة ادعاءات الاستدامة' : 'Sustainability claim review'}
                subtitle={language === 'ar' ? 'مراجعة أولية للادعاء وتقديرات من التقارير المحفوظة.' : 'First-pass claim review and estimates from saved reports.'}
                sdgs={[7, 11, 12, 13]}
            />
        </header>

        <div className="grid lg:grid-cols-3 gap-8 mb-12">
            
            {/* Chart Area */}
            <div className={`kairo-analysis-panel lg:col-span-2 border rounded-3xl p-5 sm:p-8 ${cardBg}`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center mb-8">
                    <h3 className={`text-xl font-bold ${textMain}`}>{t.csr.chartTitle}</h3>
                </div>
                {chartData.length === 0 ? (
                    <div className={`flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-2xl border border-dashed p-8 text-center ${isLight ? 'border-gray-300' : 'border-white/15'}`}>
                        <p className={`max-w-md text-sm leading-7 ${textSub}`}>
                            {isAr
                                ? 'لا توجد تقارير محفوظة بعد. احفظ تقرير الطاقة أو النقل أو الغذاء ليظهر تقدير الانبعاثات هنا.'
                                : 'No saved reports yet. Save an energy, transport or food report and its emissions estimate will appear here.'}
                        </p>
                        <Link to="/energy" className="kairo-secondary-button">
                            {isAr ? 'ابدأ بتحليل الطاقة' : 'Start with an energy analysis'}
                        </Link>
                    </div>
                ) : (
                <>
                <div className="kairo-chart kairo-chart-responsive h-[320px] w-full p-3" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="colorEmissions" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#26A17C" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#26A17C" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#eee" : "#333"} vertical={false} />
                            <XAxis dataKey="month" stroke="#888" tick={{fill: '#888'}} axisLine={false} tickLine={false} />
                            <YAxis stroke="#888" tick={{fill: '#888'}} axisLine={false} tickLine={false} />
                            <Tooltip 
                                contentStyle={{ backgroundColor: isLight ? '#fff' : '#000', border: '1px solid #333', borderRadius: '8px' }}
                                itemStyle={{ color: isLight ? '#000' : '#fff' }}
                            />
                            <Area type="monotone" dataKey="emissions" name={isAr ? 'كجم CO₂e / شهر' : 'kg CO₂e / month'} stroke="#26A17C" strokeWidth={3} fillOpacity={1} fill="url(#colorEmissions)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                <details className="mt-5 rounded-2xl border border-black/5 bg-black/[0.025] p-3 dark:border-white/5 dark:bg-white/[0.025]">
                    <summary className={`cursor-pointer px-2 py-1 text-sm font-bold ${textMain}`}>
                        {language === 'ar' ? 'عرض جدول البيانات' : 'View data table'}
                    </summary>
                    <div className="kairo-data-table-shell mt-3" role="region" aria-label={language === 'ar' ? 'جدول الانبعاثات التقديرية' : 'Estimated emissions table'} tabIndex={0}>
                        <table className="kairo-data-table">
                            <thead>
                                <tr>
                                    <th>{language === 'ar' ? 'الشهر' : 'Month'}</th>
                                    <th>{isAr ? 'متوسط التقدير (كجم CO₂e / شهر)' : 'Average estimate (kg CO₂e / month)'}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {chartData.map((row) => (
                                    <tr key={`csr-${row.month}`}>
                                        <td className="font-bold">{row.month}</td>
                                        <td>{row.emissions.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </details>
                <p className={`mt-4 text-xs leading-6 ${textSub}`}>
                    {isAr
                        ? 'تقديرات من التقارير المحفوظة على هذا الجهاز، وليست جردًا مؤسسيًا للنطاقين ١ و٢.'
                        : 'Estimates from reports saved on this device, not a corporate Scope 1 and 2 inventory.'}
                </p>
                </>
                )}
            </div>

            {/* Anti-Greenwashing Tool */}
            <div className={`kairo-analysis-panel border rounded-3xl p-5 sm:p-8 flex flex-col ${isLight ? 'bg-white border-gray-200' : 'bg-gradient-to-br from-gray-900 to-black border-white/10'}`}>
                <div className="mb-6">
                    <h3 className={`text-xl font-bold mb-2 flex items-center gap-2 ${textMain}`}>
                        <AlertOctagon className="w-5 h-5 text-red-500" /> {t.csr.greenwashing}
                    </h3>
                    <p className={`text-sm ${textSub}`}>
                        {isAr
                            ? 'مراجعة أولية بالذكاء الاصطناعي لنص الادعاء فقط. لا تطّلع على مستنداتك ولا تُعد تحققًا مستقلًا.'
                            : 'A first-pass AI review of the claim text only. It does not see your documents and is not independent verification.'}
                    </p>
                </div>

                <div className="flex-1 space-y-4">
                    <textarea 
                        className={`w-full h-32 border rounded-xl p-4 text-sm focus:outline-none focus:border-kairo-green/50 resize-none ${isLight ? 'bg-gray-50 border-gray-200 text-gray-800' : 'bg-white/5 border-white/10 text-white'}`}
                        placeholder={t.csr.gwPlaceholder}
                        value={claim}
                        onChange={(e) => setClaim(e.target.value)}
                    />
                    <button 
                        onClick={handleVerify}
                        disabled={verifying || !claim.trim()}
                        className={`w-full font-bold py-3 rounded-xl transition-colors disabled:opacity-50 ${isLight ? 'bg-black text-white hover:bg-gray-800' : 'bg-white text-black hover:bg-gray-200'}`}
                    >
                        {verifying ? t.common.loading : t.csr.verify}
                    </button>
                </div>

                {verificationResult && (
                    <MotionDiv 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`mt-6 pt-6 border-t ${isLight ? 'border-gray-200' : 'border-white/10'}`}
                    >
                        <div className="mb-4 flex items-center gap-4">
                            <div
                                className="kairo-score-ring !h-20 !w-20"
                                style={{ '--kairo-score': verificationResult.confidence_score } as React.CSSProperties}
                                role="img"
                                aria-label={`${t.csr.confidence}: ${verificationResult.confidence_score}%`}
                            >
                                <div className="kairo-score-ring-core"><strong className="!text-xl">{verificationResult.confidence_score}</strong><span>%</span></div>
                            </div>
                            <div>
                                <div className="text-[10px] font-black uppercase tracking-wider text-gray-500">{t.csr.confidence}</div>
                                <span className={`mt-1 block font-bold ${getVerdictColor(verificationResult.verdict)}`}>
                                    {verificationResult.verdict}
                                </span>
                            </div>
                        </div>
                        <p className={`text-xs mb-3 leading-relaxed ${textSub}`}>
                            {verificationResult.analysis}
                        </p>
                        
                        {verificationResult.red_flags.length > 0 && (
                            <div className="mb-3">
                                <span className="text-xs font-bold text-gray-500 uppercase">{t.csr.flags}</span>
                                <div className="flex flex-wrap gap-2 mt-1">
                                    {verificationResult.red_flags.map((flag, i) => (
                                        <span key={i} className="px-2 py-1 bg-red-500/10 text-red-400 text-[10px] rounded border border-red-500/20">{flag}</span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className={`p-3 rounded-lg ${isLight ? 'bg-gray-50' : 'bg-white/5'}`}>
                            <span className="text-xs font-bold text-gray-500 uppercase block mb-1">{t.csr.suggestion}</span>
                            <p className="text-xs text-kairo-green italic">"{verificationResult.improvement_suggestion}"</p>
                        </div>
                    </MotionDiv>
                )}
            </div>
        </div>

      </div>
    </div>
  );
};

export default CsrDashboard;
