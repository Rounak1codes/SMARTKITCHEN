import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, KitchenIQLogo } from '../components/ui';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();

  useEffect(() => {
    document.title = '404 Not Found — KitchenIQ';
  }, []);

  const handleHome = () => {
    if (!isAuthenticated) {
      navigate('/login');
    } else if (role === 'store_operator') {
      navigate('/app/station');
    } else {
      navigate('/app/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-[#1F1A17] font-sans">
      <div className="max-w-md w-full bg-white/85 backdrop-blur-xl rounded-2xl border border-[rgba(194,100,50,0.16)] shadow-[0_12px_36px_rgba(59,36,21,0.10)] p-8 text-center space-y-6">
        <div className="flex justify-center">
          <KitchenIQLogo markSize={40} wordmarkClassName="text-[24px]" />
        </div>

        <div className="w-14 h-14 rounded-2xl bg-[#FAF5F1] text-[#7c4d2e] border border-[#E0C8B8] flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7 stroke-[1.75]" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FAF5F1] text-[#5C3A28] border border-[#E0C8B8]">
            <span>404 — Page Not Found</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1F1A17]">
            Station route not found
          </h1>
          <p className="text-xs text-[#6B5F57] leading-relaxed max-w-sm mx-auto">
            The page you requested does not exist or may have moved during system maintenance.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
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
            onClick={handleHome}
            icon={<Home className="w-3.5 h-3.5" />}
          >
            {isAuthenticated ? 'Return to KitchenIQ' : 'Go to Sign In'}
          </Button>
        </div>
      </div>
    </div>
  );
};
