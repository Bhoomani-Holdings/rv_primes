export const formatExpectedROI = (value) => {
  if (value === null || value === undefined || value === "") return "-";
  const roi = Number(value);
  return Number.isFinite(roi)
    ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 2, useGrouping: false }).format(roi)
    : "-";
};
