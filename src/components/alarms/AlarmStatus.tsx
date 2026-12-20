import React from 'react';
import { AlarmLifecycleState } from '../../data/alarms';

interface AlarmStatusProps {
  lifecycleState: AlarmLifecycleState;
}

export const AlarmStatus: React.FC<AlarmStatusProps> = ({ lifecycleState }) => {
  switch (lifecycleState) {
    case 'active_unack':
    case 'active_ack':
      return (
        <span className="font-mono-tabular text-[0.7rem] font-extrabold tracking-wider uppercase text-[#A62222]">
          ACTIVE
        </span>
      );
    case 'recovered_unack':
      return (
        <span className="font-mono-tabular text-[0.7rem] font-bold tracking-wider uppercase text-[#284E68]">
          RECOVERED
        </span>
      );
    case 'cleared':
      return (
        <span className="font-mono-tabular text-[0.7rem] font-bold tracking-wider uppercase text-[#1B6855]">
          CLEARED
        </span>
      );
  }
};
