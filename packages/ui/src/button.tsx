import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
}

const styles: Record<ButtonVariant, string> = {
  primary: 'zf-btn zf-btn-primary',
  secondary: 'zf-btn zf-btn-secondary',
  danger: 'zf-btn zf-btn-danger',
  ghost: 'zf-btn zf-btn-ghost',
};

export function Button({ children, variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button className={`${styles[variant]} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}
