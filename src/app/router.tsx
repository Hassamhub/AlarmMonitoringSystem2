import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Screen1 } from '../pages/Screen1';
import { Screen2 } from '../pages/Screen2';
import { Screen3 } from '../pages/Screen3';
import { Screen4 } from '../pages/Screen4';

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/screen/1" replace />} />
        <Route path="/screen/1" element={<Screen1 />} />
        <Route path="/screen/2" element={<Screen2 />} />
        <Route path="/screen/3" element={<Screen3 />} />
        <Route path="/screen/4" element={<Screen4 />} />
        <Route path="*" element={<Navigate to="/screen/1" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
