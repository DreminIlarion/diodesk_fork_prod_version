import { useState } from 'react';
import { formatPhoneInput, getPhoneDigits, isPhoneComplete } from '../lib/phone';
import { inputCls } from '../lib/helpers';
import { Hint } from './Hint';

export function ContactPhoneInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (raw: string) => void;
}) {
  const [display, setDisplay] = useState(
    () => formatPhoneInput(value),
  );

  const change = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const formatted = formatPhoneInput(
      event.target.value,
    );

    setDisplay(formatted);

    const digits =
      getPhoneDigits(formatted);

    onChange(
      digits.length > 1 ? '+' + digits : '',
    );
  };

  const valid = isPhoneComplete(display);
  const hasValue =
    getPhoneDigits(display).length > 1;

  return (
    <>
      <input
        type="tel"
        value={display}
        onChange={change}
        placeholder="+7 (___) ___-__-__"
        className={inputCls(
          hasValue && !valid,
        )}
      />

      {hasValue && !valid && (
        <Hint>Введите полный номер</Hint>
      )}
    </>
  );
}
