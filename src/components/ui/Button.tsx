import { ButtonHTMLAttributes, forwardRef } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0C0E14] disabled:opacity-50 disabled:cursor-not-allowed';
    
    const variants = {
      primary: 'bg-[#6366F1] hover:bg-[#818CF8] text-white focus:ring-[#6366F1]',
      secondary: 'bg-[#1A1D2E] hover:bg-[#21253A] text-[#E2E8F0] border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.12)] focus:ring-[#6366F1]',
      ghost: 'bg-transparent hover:bg-[#1A1D2E] text-[#94A3B8] hover:text-[#E2E8F0] focus:ring-[#6366F1]',
      danger: 'bg-[#F87171] hover:bg-[#FCA5A5] text-white focus:ring-[#F87171]'
    };
    
    const sizes = {
      sm: 'px-3 py-1.5 text-sm gap-1.5',
      md: 'px-4 py-2 text-[15px] gap-2',
      lg: 'px-6 py-3 text-base gap-2'
    };
    
    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';