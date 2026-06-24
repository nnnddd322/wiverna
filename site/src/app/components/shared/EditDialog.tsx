import { Button } from '../ui/button';

interface EditField {
  name: string;
  label: string;
  type: 'text' | 'textarea';
  defaultValue: string;
  required?: boolean;
}

interface EditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  fields: EditField[];
  onSubmit: (values: Record<string, string>) => void;
}

export function EditDialog({ open, onOpenChange, title, fields, onSubmit }: EditDialogProps) {
  if (!open) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const values: Record<string, string> = {};
    for (const field of fields) {
      values[field.name] = formData.get(field.name) as string;
    }
    onSubmit(values);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 className="text-lg font-bold mb-4">{title}</h3>
        <form onSubmit={handleSubmit}>
          {fields.map((field) => (
            <div key={field.name} className="mb-4">
              <label className="block text-sm font-medium mb-2">{field.label}</label>
              {field.type === 'textarea' ? (
                <textarea
                  name={field.name}
                  defaultValue={field.defaultValue}
                  className="w-full border rounded px-3 py-2 h-32"
                  required={field.required}
                />
              ) : (
                <input
                  name={field.name}
                  type="text"
                  defaultValue={field.defaultValue}
                  className="w-full border rounded px-3 py-2"
                  required={field.required}
                />
              )}
            </div>
          ))}
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button type="submit">
              Сохранить
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
