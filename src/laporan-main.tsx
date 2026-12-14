import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { LaporanTablePage } from './components/LaporanTablePage';
import {
  SHARED_STORAGE_KEYS,
  loadInitialTheme,
  loadStoredFinanceData,
} from './utils/storageReader';

function LaporanStandaloneApp() {
  const [data, setData] = useState(() => loadStoredFinanceData());
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => loadInitialTheme());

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
    <LaporanTablePage
      transactions={data.transactions}
      categories={data.categories}
      squads={data.squads}
      members={data.members}
      isDarkMode={isDarkMode}
      toggleDarkMode={() => setIsDarkMode((prev) => !prev)}
    />
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LaporanStandaloneApp />
  </StrictMode>
);
