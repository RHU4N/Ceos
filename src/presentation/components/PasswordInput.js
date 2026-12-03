import React, { forwardRef, useState } from 'react';
import { FaEye, FaEyeSlash, FaLock } from 'react-icons/fa';

// Campo de senha com botão mostrar/ocultar. Compatível com gerenciadores de senha
// (autoComplete "current-password" ou "new-password") e com leitores de tela.
const PasswordInput = forwardRef(function PasswordInput(
  { id, value, onChange, autoComplete, invalid, describedBy, disabled, onSpeak, placeholder, ...rest },
  ref,
) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="input-group mb-1">
      <span className="input-group-text bg-light" aria-hidden="true"><FaLock /></span>
      <input
        ref={ref}
        type={visible ? 'text' : 'password'}
        id={id}
        name={id}
        value={value}
        onChange={onChange}
        className={`form-control${invalid ? ' is-invalid' : ''}`}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck="false"
        placeholder={placeholder}
        aria-invalid={invalid ? 'true' : undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        onMouseEnter={onSpeak}
        onFocus={onSpeak}
        {...rest}
      />
      <button
        type="button"
        className="btn btn-outline-secondary password-toggle"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        aria-controls={id}
        disabled={disabled}
      >
        {visible ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
        <span className="visually-hidden">{visible ? 'Ocultar senha' : 'Mostrar senha'}</span>
      </button>
    </div>
  );
});

export default PasswordInput;
