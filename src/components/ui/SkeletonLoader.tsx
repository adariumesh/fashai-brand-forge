import React from 'react';
import { cn } from '@/lib/utils';

interface SkeletonLoaderProps {
  className?: string;
  count?: number;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({ 
  className,
  count = 1 
}) => {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={cn(
            'animate-pulse bg-gray-200 rounded',
            className
          )}
        />
      ))}
    </>
  );
};

export const SkeletonCard: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={cn('p-4 border rounded-lg', className)}>
      <SkeletonLoader className="h-4 w-3/4 mb-2" />
      <SkeletonLoader className="h-3 w-full mb-1" />
      <SkeletonLoader className="h-3 w-2/3" />
    </div>
  );
};

export const SkeletonGrid: React.FC<{ 
  count?: number;
  cols?: number;
  className?: string;
}> = ({ 
  count = 6, 
  cols = 3,
  className 
}) => {
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
    5: 'grid-cols-5',
    6: 'grid-cols-6'
  };

  return (
    <div className={cn('grid gap-4', gridCols[cols as keyof typeof gridCols], className)}>
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
};

export const SkeletonTemplate: React.FC = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="border rounded-lg overflow-hidden">
          <SkeletonLoader className="h-48 w-full" />
          <div className="p-4">
            <SkeletonLoader className="h-4 w-3/4 mb-2" />
            <SkeletonLoader className="h-3 w-full mb-1" />
            <SkeletonLoader className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
};