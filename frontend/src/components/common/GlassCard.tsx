import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

interface GlassCardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  delay = 0,
  className = '',
  ...props
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={`bg-navy-950/80 backdrop-blur-sm border border-white/10 rounded-2xl p-6 shadow-xl shadow-blue-500/5 transition-all hover:shadow-blue-500/10 ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
};
