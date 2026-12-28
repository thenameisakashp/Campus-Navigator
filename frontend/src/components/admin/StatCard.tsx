import React from 'react';
import { motion } from 'framer-motion';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  color?: string;
  sub?: string;
  delay?: number;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  color = 'text-cyan-400',
  sub,
  delay = 0,
  onClick,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      onClick={onClick}
      className={`bg-navy-950/80 backdrop-blur-sm border border-white/10 rounded-2xl p-5 shadow-xl shadow-blue-500/5 hover:shadow-blue-500/10 transition-all cursor-pointer ${
        onClick ? 'hover:border-cyan-500/30' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center ${color}`}>
          {icon}
        </div>
        <div className="text-right">
          <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">
            {label}
          </div>
          <div className="text-2xl font-bold text-white">{value}</div>
        </div>
      </div>
      {sub && (
        <div className="text-xs font-medium text-gray-400 border-t border-white/5 pt-2 mt-2">
          {sub}
        </div>
      )}
    </motion.div>
  );
};
