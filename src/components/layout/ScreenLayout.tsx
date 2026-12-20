import React from 'react';
import { ScreenNumber } from '../../data/vessels';
import { useSimulation } from '../../hooks/useSimulation';
import { Header } from './Header';

interface ScreenLayoutProps {
  screen: ScreenNumber;
  children: React.ReactNode;
}

export const ScreenLayout: React.FC<ScreenLayoutProps> = ({
  screen,
  children,
}) => {
  useSimulation();

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F2F5F7] text-[#263746] select-none pointer-events-none">
      <Header screen={screen} />
      <main className="flex-1 min-h-0 p-4 overflow-hidden">{children}</main>
    </div>
  );
};
