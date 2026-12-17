
import { Button } from "@/components/ui/button";
import { Save, X as XIcon } from "lucide-react";

interface JobDetailsActionsProps {
  isEditMode: boolean;
  isLoading: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function JobDetailsActions({ isEditMode, isLoading, onClose, onSave }: JobDetailsActionsProps) {
  if (!isEditMode) return null;

  return (
    <div className="grid grid-cols-2 gap-2 border-t border-border pt-4 sm:flex sm:justify-end">
      <Button
        variant="outline"
        onClick={onClose}
        disabled={isLoading}
        className="w-full whitespace-nowrap sm:w-auto"
      >
        <XIcon className="w-4 h-4 me-2" />
        Cancel
      </Button>
      <Button
        onClick={onSave}
        disabled={isLoading}
        className="w-full whitespace-nowrap bg-primary text-primary-foreground hover:bg-primary/90 sm:w-auto"
      >
        <Save className="w-4 h-4 me-2" />
        {isLoading ? 'Saving...' : 'Save Changes'}
      </Button>
    </div>
  );
}
