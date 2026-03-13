'use client';

import React from 'react';
import Sidebar from '@/components/Sidebar/Sidebar';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Sidebar />
      <main className="page-content">
        {children}
      </main>
    </>
  );
}
