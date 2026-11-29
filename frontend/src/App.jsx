import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import FamilyForm from './pages/FamilyForm';
import Success from './pages/Success';
import MemberLogin from './pages/MemberLogin';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MemberLogin />} />
        <Route path="/member/login" element={<MemberLogin />} />
        <Route path="/form" element={<FamilyForm />} />
        <Route path="/success" element={<Success />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
