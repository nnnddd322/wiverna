import { type LucideIcon } from 'lucide-react';
import { Button } from '../ui/button';

interface EmptyStateAction {
  label: string;
  onClick: () => void;
}

interface EmptyStateProps {
  icon?: LucideIcon;
  message: string;
  actions?: EmptyStateAction[];
  className?: string;
}

export function EmptyState({ icon: Icon, message, actions, className = '' }: EmptyStateProps) {
  return (
    <div className={`text-center py-12 bg-white rounded-xl shadow-sm ${className}`}>
      {Icon && <Icon className="w-16 h-16 mx-auto text-gray-300 mb-4" />}
      <p className="text-gray-500">{message}</p>
      {actions && actions.length > 0 && (
        <div className="mt-4 space-x-2">
          {actions.map((action, index) => (
            <Button key={index} variant="outline" onClick={action.onClick}>
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
