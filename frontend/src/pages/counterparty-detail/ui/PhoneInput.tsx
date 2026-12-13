import { formatPhone } from '../lib/helpers';

export function PhoneInput({
  value,
  onChange,
  placeholder = '+7 (999) 123-45-67',
  className = '',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <input
      type="tel"
      value={value}
      onChange={e => {
        const digits = e.target.value.replace(/\D/g, '');
        onChange(formatPhone(digits));
      }}
      onKeyDown={e => {
        if (e.key === 'Backspace') {
          const digits = value.replace(/\D/g, '');

          if (digits.length > 0) {
            onChange(
              digits.length <= 1
                ? ''
                : formatPhone(digits.slice(0, -1)),
            );
            e.preventDefault();
          }
        }
      }}
      placeholder={placeholder}
      className={className}
    />
  );
}
