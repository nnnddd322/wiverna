import { ArrowLeft } from 'lucide-react';
import { Button } from '../ui/button';

interface EditorPageHeaderProps {
  title: string;
  subtitle: string;
  onBack: () => void;
  actions?: React.ReactNode;
}

export function EditorPageHeader({ title, subtitle, onBack, actions }: EditorPageHeaderProps) {
  return (
    <div className="bg-white border-b shadow-sm sticky top-0 z-10">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={onBack}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Назад
            </Button>
            <div>
              <h2 className="font-semibold text-gray-900">{title}</h2>
              <p className="text-sm text-gray-500">{subtitle}</p>
            </div>
          </div>
          {actions && <div className="flex gap-2">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
