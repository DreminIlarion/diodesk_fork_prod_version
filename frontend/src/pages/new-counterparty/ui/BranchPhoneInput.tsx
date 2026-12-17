import { ContactPhoneInput } from './ContactPhoneInput';

export function BranchPhoneInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (raw: string) => void;
}) {
  return (
    <ContactPhoneInput
      value={value}
      onChange={onChange}
    />
  );
}
