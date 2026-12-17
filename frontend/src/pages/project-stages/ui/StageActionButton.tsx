import { ActionButton } from '@/shared/ui/ActionButton';
import { Loader2 } from 'lucide-react';

export const StageActionButton: React.FC<{
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
  Icon: React.ElementType;
  label: string;
}> = ({ primary, disabled, onClick, Icon, label }) => {
  const Button = primary ? ActionButton : 'button';
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={primary ? 'w-full' : 'btn-secondary w-full justify-center gap-2 text-sm'}
    >
      {disabled ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
      <span>{label}</span>
    </Button>
  );
};
