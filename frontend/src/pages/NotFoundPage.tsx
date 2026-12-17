import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ForkcastLogo } from '../components/ui/Logo';
import { EmptyTray } from '../components/brand/EmptyTray';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();

  useEffect(() => {
    document.title = 'Page not found · Forkcast';
  }, []);

  const home = !isAuthenticated ? '/login' : role === 'store_operator' ? '/app/station' : '/app/dashboard';

  return (
    <div className="min-h-screen flex flex-col p-6 sm:p-10">
      <Link to={home} className="self-start rounded-lg" aria-label="Forkcast home">
        <ForkcastLogo markSize={32} wordmarkClassName="text-[19px]" />
      </Link>
      <main className="flex-1 grid place-items-center">
        <div className="max-w-md w-full text-center card-entrance">
          <EmptyTray className="w-64 mx-auto" />
          <p className="mt-6 text-sm font-semibold text-cream-500 tabular-nums">Error 404</p>
          <h1 className="mt-1 font-display text-[32px] font-bold tracking-[-0.03em] text-cream-900">Nothing on this shelf</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-cream-600">
            The page you asked for doesn’t exist or has moved. Check the address, or head back to where you were.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-2.5 justify-center">
            <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Go back
            </button>
            <button type="button" className="btn-primary" onClick={() => navigate(home)}>
              {isAuthenticated ? 'Go to my home page' : 'Go to sign in'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
