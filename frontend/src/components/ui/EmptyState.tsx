import React from 'react';
import { PackageOpen } from 'lucide-react';
import { Button } from './Button';
import { ForkcastLogoMark } from './Logo';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div className={`p-12 text-center flex flex-col items-center justify-center space-y-3 ${className}`}>
      <div className="relative">
        <div className="w-11 h-11 rounded-xl bg-[rgba(134, 179, 152,0.20)] border border-[rgba(31, 90, 64,0.20)] flex items-center justify-center text-[#2F7352]">
          {icon || <PackageOpen className="w-5 h-5" />}
        </div>
        <div className="absolute -bottom-1.5 -right-1.5 rounded-md shadow-xs ring-2 ring-[#EEF1EA]">
          <ForkcastLogoMark size={16} />
        </div>
      </div>
      <div className="space-y-1 max-w-sm">
        <h4 className="text-sm font-semibold text-[#17201B]">
          {title}
        </h4>
        {description && (
          <p className="text-xs text-[#515B52] leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && (
        <div className="pt-2">
          <Button size="sm" onClick={action.onClick}>
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
};
