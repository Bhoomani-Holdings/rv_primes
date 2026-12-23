// Remembers the project a visitor clicked "Invest Now" on, so it survives
// registration / login and can be added to the investor's cart afterwards.
const PENDING_KEY = 'rvp.pendingInvestProject';
const POPUP_KEY = 'rvp.pendingInvestPopup';

const read = (storage, key) => {
  try {
    return JSON.parse(storage.getItem(key) || 'null');
  } catch {
    return null;
  }
};

export const setPendingProject = (project) =>
  window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(project));

export const getPendingProject = () => read(window.sessionStorage, PENDING_KEY);
export const clearPendingProject = () => window.sessionStorage.removeItem(PENDING_KEY);

// Set at login; the dashboard popup reads it once and then clears it.
export const setPopupProject = (project) =>
  window.sessionStorage.setItem(POPUP_KEY, JSON.stringify(project));
export const getPopupProject = () => read(window.sessionStorage, POPUP_KEY);
export const clearPopupProject = () => window.sessionStorage.removeItem(POPUP_KEY);

export const buildCartItemFromProject = (project) => {
  const unitPrice = Number(project.totalUnits) > 0 && Number(project.currentValue) > 0
    ? Math.round(Number(project.currentValue) / Number(project.totalUnits))
    : 0;
  return {
    projectId: project.id,
    name: project.name || 'Untitled project',
    category: project.category || '',
    location: project.city || project.location || '',
    source: 'dashboard',
    unitKey: 'unit',
    quantity: 1,
    unitPrice,
    amount: unitPrice,
    expectedROI: project.expectedROI ?? null,
    tenure: project.tenure ?? null,
  };
};
