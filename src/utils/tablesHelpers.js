import { minutesAgo } from './format';
import { qrSvgPath } from './qr';

export { minutesAgo };

export const qrSvgPathSafe = (text) => {
  try { return qrSvgPath(text, 4, 3); }
  catch { return null; }
};
