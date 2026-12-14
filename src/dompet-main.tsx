import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { PublicViewPage } from './components/PublicViewPage';
import {
  SHARED_STORAGE_KEYS,
  loadInitialTheme,
  loadStoredFinanceData,
} from './utils/storageReader';

function DompetStandaloneApp() {
  const [data, setData] = useState(() => loadStoredFinanceData());
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => loadInitialTheme());
  const [isAuthenticated] = useState<boolean>(
    () => localStorage.getItem('kupit_auth_v1') === 'true'
  );

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem(SHARED_STORAGE_KEYS.THEME, 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem(SHARED_STORAGE_KEYS.THEME, 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const handleStorageChange = () => {
      setData(loadStoredFinanceData());
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <PublicViewPage
      transactions={data.transactions}
      loans={data.loans}
      squads={data.squads}
      members={data.members}
      categories={data.categories}
      isDarkMode={isDarkMode}
      toggleDarkMode={() => setIsDarkMode((prev) => !prev)}
      isAuthenticated={isAuthenticated}
      onExitPublicMode={() => {
        window.location.href = '/';
      }}
    />
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DompetStandaloneApp />
  </StrictMode>
);
