import { Metadata } from 'next';
import { GamificationDashboard } from '@/components/gamification/GamificationDashboard';

export const metadata: Metadata = {
  title: 'Gamification Hub - Farsan Hunter',
  description: 'Track your progress, unlock achievements, compete with friends, and share your food exploration journey.',
};

export default function GamificationPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <GamificationDashboard />
      </div>
    </div>
  );
}