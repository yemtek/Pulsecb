import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const TopVerificationMarquee: React.FC = () => {
  const { db } = useApp();
  const { appName, officialDomain, marqueeText } = db.settings;

  const domainDisplay = officialDomain?.trim() || `www.${appName.toLowerCase().replace(/\s+/g, '')}.com`;

  const segment = (
    <div className="inline-flex items-center gap-6 px-4 text-xs font-medium whitespace-nowrap">
      <span className="inline-flex items-center gap-1.5 text-[#A8B8B0]">
        <span>Only valid on</span>
        <span className="text-[#00D084] font-semibold underline underline-offset-2 decoration-[#00D084]/70">
          {domainDisplay}
        </span>
        <ShieldCheck className="w-3.5 h-3.5 text-[#00D084] shrink-0" />
      </span>

      <span className="inline-flex items-center gap-1.5 text-[#00D084] font-semibold">
        <ShieldCheck className="w-3.5 h-3.5 text-[#00D084] shrink-0" />
        <span>{appName}</span>
      </span>

      {marqueeText && (
        <span className="text-[#94A69E]">{marqueeText}</span>
      )}
    </div>
  );

  return (
    <div className="w-full bg-[#0C1411] border-b border-[#1F2925] overflow-hidden py-2 select-none">
      <div className="animate-marquee">
        {segment}
        <div aria-hidden="true" className="inline-flex">
          {segment}
        </div>
      </div>
    </div>
  );
};
