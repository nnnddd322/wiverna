import { Alert, AlertDescription } from '../ui/alert';
import { CheckCircle } from 'lucide-react';

interface SuccessAlertProps {
  message: string;
}

export function SuccessAlert({ message }: SuccessAlertProps) {
  if (!message) return null;

  return (
    <Alert className="mb-6 bg-green-50 border-green-200">
      <CheckCircle className="h-4 w-4 text-green-600" />
      <AlertDescription className="text-green-800">{message}</AlertDescription>
    </Alert>
  );
}
