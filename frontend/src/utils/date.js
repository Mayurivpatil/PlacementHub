export const getDateKey = (value) => {
  if (!value) return "";
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
};

export const getTodayKey = () => getDateKey(new Date());

export const formatDate = (value) => {
  const dateKey = getDateKey(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return "N/A";

  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleDateString("en-IN");
};
