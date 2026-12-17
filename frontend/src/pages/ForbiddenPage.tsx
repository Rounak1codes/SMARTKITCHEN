import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EmptyTray } from '../components/brand/EmptyTray';

const ROLE_LABEL: Record<string, string> = {
  administrator: 'Administrator',
  kitchen_manager: 'Kitchen manager',
  store_operator: 'Store staff',
};

export const ForbiddenPage: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useAuth();

  useEffect(() => {
    document.title = 'No access · Forkcast';
  }, []);

  const home = role === 'store_operator' ? '/app/station' : '/app/dashboard';

  return (
    <div className="min-h-[70vh] grid place-items-center p-6">
      <div className="max-w-md w-full text-center card-entrance">
        <EmptyTray locked className="w-56 mx-auto" />
        <p className="mt-6 text-sm font-semibold text-cream-500 tabular-nums">Error 403</p>
        <h1 className="mt-1 font-display text-[30px] font-bold tracking-[-0.03em] text-cream-900">This shelf isn’t open to your role</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-cream-600">
          You’re signed in as <strong className="text-cream-900">{role ? ROLE_LABEL[role] ?? role : 'a guest'}</strong>. Ask your organization’s
          administrator if you need access to this page.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row gap-2.5 justify-center">
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Go back
          </button>
          <button type="button" className="btn-primary" onClick={() => navigate(home)}>
            Take me to my home page
          </button>
        </div>
      </div>
    </div>
  );
};
