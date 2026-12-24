import React from 'react';
import { useApp } from '../contexts/AppContext';

/** Shown next to every action that calls recordAnalysisRunSafe. */
const TelemetryNotice: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { language, theme } = useApp();
  return (
    <p className={`text-[11px] leading-5 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'} ${className}`}>
      {language === 'ar'
        ? 'عند تشغيل التحليل تُسجَّل قيم مجهولة الهوية (أرقام واختيارات، بدون أسماء أو صور أو رقم عدّاد) لمراجعة دقة النماذج وتحسينها.'
        : 'Running an analysis records anonymous values (numbers and selected options, never names, images or meter numbers) so the models can be reviewed and improved.'}
    </p>
  );
};

export default TelemetryNotice;
