import { useState } from 'react';
import { isEmailValid } from '../lib/validation';
import { inputCls } from '../lib/helpers';
import { Hint } from './Hint';
import { SuccessHint } from './SuccessHint';

export function EmailInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [touched, setTouched] =
    useState(false);

  const valid = isEmailValid(value);
  const error =
    touched && !!value && !valid;

  return (
    <>
      <input
        type="email"
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        onBlur={() => setTouched(true)}
        placeholder={
          placeholder ?? 'email@example.ru'
        }
        className={inputCls(error)}
      />

      {error && (
        <Hint>Введите корректный email</Hint>
      )}

      {touched && !!value && valid && (
        <SuccessHint>Email корректен</SuccessHint>
      )}
    </>
  );
}
