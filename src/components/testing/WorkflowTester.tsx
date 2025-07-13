import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const WorkflowTester = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Workflow Tester</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-gray-600">
          Testing components will be implemented after core functionality is complete.
        </p>
      </CardContent>
    </Card>
  );
};