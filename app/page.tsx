'use client';

import dynamic from 'next/dynamic';

// Dynamically import the map — it uses browser APIs and React Flow
const SystemMap = dynamic(
  () => import('@/components/SystemMap/SystemMap'),
  { ssr: false }
);

export default function Home() {
  return <SystemMap />;
}
