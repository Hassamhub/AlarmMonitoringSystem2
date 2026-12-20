import React from 'react';
import { AlarmRecord } from '../data/alarms';
import { VesselData } from '../data/vessels';
import { VesselCard } from './vessels/VesselCard';

interface AreaSectionProps {
  title: string;
  subtitle: string;
  vessels: VesselData[];
  alarms: AlarmRecord[];
  layout: 'grid-2x2' | 'stack-2' | 'single-hero';
  expandedCards?: boolean;
}

export const AreaSection: React.FC<AreaSectionProps> = ({
  title,
  subtitle,
  vessels,
  alarms,
  layout,
  expandedCards = false,
}) => {
  const gridClass =
    layout === 'grid-2x2'
      ? 'grid-cols-2 grid-rows-2'
      : layout === 'stack-2'
        ? 'grid-cols-1 grid-rows-2'
        : 'grid-cols-1 grid-rows-1';

  return (
    <section className="flex flex-col bg-white/60 border border-[#DCE4E9] rounded-sm h-full min-h-0 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-[#DCE4E9] shrink-0">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#183B56]">
          {title}
        </h2>
        <span className="text-xs font-semibold text-[#687987]">{subtitle}</span>
      </div>

      <div className={`flex-1 min-h-0 grid gap-3 p-3 ${gridClass}`}>
        {vessels.map((vessel) => (
          <VesselCard
            key={vessel.id}
            vessel={vessel}
            activeAlarms={alarms.filter((a) => a.vesselId === vessel.id)}
            variant={expandedCards ? 'expanded' : 'standard'}
          />
        ))}
      </div>
    </section>
  );
};
