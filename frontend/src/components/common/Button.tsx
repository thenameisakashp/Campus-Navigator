import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  primary?: boolean;
  outline?: boolean;
  asChild?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  children,
  primary = false,
  outline = false,
  asChild = false,
  size = 'md',
  className = '',
  ...props
}) => {
  const Component = asChild ? (React as any).Fragment : 'button';

  const base =
    'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none';

  const variants = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  const styles = primary
    ? `bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 focus:outline-none focus:ring-2 focus:ring-blue-500/50`
    : outline
    ? `border border-white/10 text-white hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-cyan-400/30`
    : `bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:border-white/20 focus:outline-none focus:ring-2 focus:ring-gray-500/30`;

  return (
    <Component
      className={`${base} ${variants[size]} ${styles} ${className}`.trim()}
      {...(asChild ? {} : { type: 'button', ...props })}
    >
      {children}
    </Component>
  );
};
