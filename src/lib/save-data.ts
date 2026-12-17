export const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
