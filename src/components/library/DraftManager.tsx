
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const DraftManager = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Draft Manager</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-gray-600">
          Draft management will be implemented after core functionality is complete.
        </p>
      </CardContent>
    </Card>
  );
};
