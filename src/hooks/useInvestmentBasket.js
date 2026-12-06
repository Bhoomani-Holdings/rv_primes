import { useCallback, useEffect, useState } from 'react';

// Investment basket kept in localStorage so the investor can add properties from several projects.
const STORAGE_KEY = 'rvp.investmentBasket';
const CHANGE_EVENT = 'rvp-basket-change';

const readBasket = () => {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const writeBasket = (items) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

export function useInvestmentBasket() {
  const [items, setItems] = useState(readBasket);

  useEffect(() => {
    const sync = () => setItems(readBasket());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // One line per project: adding the same project again replaces its quantity and mode.
  const addItem = useCallback((item) => {
    writeBasket([...readBasket().filter((entry) => entry.projectId !== item.projectId), item]);
  }, []);

  const removeItem = useCallback((projectId) => {
    writeBasket(readBasket().filter((entry) => entry.projectId !== projectId));
  }, []);

  const clearBasket = useCallback(() => writeBasket([]), []);

  return { items, addItem, removeItem, clearBasket };
}
