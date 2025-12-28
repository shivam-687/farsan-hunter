/**
 * Performance monitoring admin page
 * Provides access to the performance monitoring dashboard and LLM provider management
 */

import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import PerformanceMonitor from '@/components/admin/PerformanceMonitor';
import LLMProviderManager from '@/components/admin/LLMProviderManager';

export default async function PerformanceAdminPage() {
  // Check authentication
  const { userId } = await auth();
  
  if (!userId) {
    redirect('/sign-in');
  }

  // In a real app, you'd check if user is admin
  // For now, we'll allow any authenticated user to access performance monitoring

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">System monitoring and configuration</p>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6 border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button className="py-2 px-1 border-b-2 border-blue-500 text-blue-600 font-medium text-sm">
              Performance Monitor
            </button>
            <button className="py-2 px-1 border-b-2 border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 font-medium text-sm">
              LLM Providers
            </button>
          </nav>
        </div>

        {/* Performance Monitor */}
        <div className="mb-12">
          <PerformanceMonitor />
        </div>

        {/* LLM Provider Manager */}
        <div>
          <LLMProviderManager />
        </div>
      </div>
    </div>
  );
}

export const metadata = {
  title: 'Admin Dashboard - Farsan Hunter',
  description: 'System monitoring, performance analytics, and LLM provider management',
};