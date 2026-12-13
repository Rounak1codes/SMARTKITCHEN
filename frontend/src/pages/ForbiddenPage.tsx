import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, KitchenIQLogo } from '../components/ui';

export const ForbiddenPage: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useAuth();

  const handleReturnHome = () => {
    if (role === 'store_operator') {
      navigate('/app/station');
    } else {
      navigate('/app/dashboard');
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 text-neutral-900 font-sans">
      <div className="max-w-md w-full bg-white rounded-xl border border-neutral-200 shadow-sm p-8 text-center space-y-5">
        <div className="flex justify-center">
          <KitchenIQLogo markSize={32} wordmarkClassName="text-[20px]" />
        </div>
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8 stroke-[1.75]" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <Lock className="w-3 h-3" />
            <span>403 Forbidden</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900">
            Access Restricted
          </h1>
          <p className="text-xs text-neutral-500 leading-relaxed max-w-sm mx-auto">
            Your current assigned role (
            <span className="font-semibold text-neutral-800 capitalize">
              {role ? role.replace('_', ' ') : 'Guest'}
            </span>
            ) does not have authorization to view or execute operations on this resource.
          </p>
        </div>

        <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200/80 text-[11px] text-neutral-600 text-left space-y-1">
          <div className="font-medium text-neutral-700">Need elevated privileges?</div>
          <p>
            Contact your Dining Complex Administrator to request a role elevation to Kitchen Manager or Administrator.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
          >
            Go Back
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleReturnHome}
            icon={<Home className="w-3.5 h-3.5" />}
          >
            Return to Authorized Home
          </Button>
        </div>
      </div>
    </div>
  );
};
