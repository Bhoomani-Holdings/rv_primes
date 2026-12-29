import React from 'react';
import { Outlet } from 'react-router-dom';
import FloatingContact from '../components/FloatingContact/FloatingContact';

export default function PublicLayout() {
  return (
    <div className="public-layout">
      <Outlet />
      <FloatingContact />
    </div>
  );
}
