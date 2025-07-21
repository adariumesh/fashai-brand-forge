/**
 * Shared UI Components
 * 
 * This module contains the design system and shared UI components:
 * - Base UI components (buttons, inputs, etc.)
 * - Layout components
 * - Loading states and error boundaries
 * - Toast notifications
 * 
 * These components are used across multiple features.
 */

// Export base UI components
export { Button } from '../../components/ui/button';
export { Input } from '../../components/ui/input';
export { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
export { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
export { Badge } from '../../components/ui/badge';
export { Checkbox } from '../../components/ui/checkbox';
export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
export { Slider } from '../../components/ui/slider';
export { Switch } from '../../components/ui/switch';
export { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
export { Textarea } from '../../components/ui/textarea';
export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../components/ui/tooltip';
export { Progress } from '../../components/ui/progress';
export { Separator } from '../../components/ui/separator';
export { Skeleton } from '../../components/ui/skeleton';

// Export layout components
export { Header } from './components/Header';

// Export loading and error components
export { LoadingSpinner } from '../../components/ui/LoadingSpinner';
export { LoadingFallback } from '../../components/ui/LoadingFallback';
export { SkeletonLoader } from '../../components/ui/SkeletonLoader';
export { ErrorBoundary } from '../../components/ui/ErrorBoundary';

// Export toast system
export { Toaster } from '../../components/ui/toaster';
export { useToast } from '../../hooks/use-toast';

// Export mobile components
export { useMobile } from '../../hooks/use-mobile';