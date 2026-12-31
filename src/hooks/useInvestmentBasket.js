import { useCallback, useEffect, useState } from 'react';

// Investment basket is stored separately for each investor on this browser.
const STORAGE_KEY = 'rvp.investmentBasket';
const CHANGE_EVENT = 'rvp-basket-change';

const getStorageKey = () => {
  let investor = null;
  try {
    investor = JSON.parse(window.sessionStorage.getItem('investorSession') || 'null');
  } catch {
    investor = null;
  }

  const identity = investor?.id ?? investor?.investorId ?? investor?.email;
  const owner = identity == null || String(identity).trim() === ''
    ? 'guest'
    : encodeURIComponent(String(identity).trim().toLowerCase());
  return `${STORAGE_KEY}.${owner}`;
};

const readBasket = () => {
  try {
    const value = JSON.parse(window.localStorage.getItem(getStorageKey()) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const writeBasket = (items) => {
  window.localStorage.setItem(getStorageKey(), JSON.stringify(items));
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
