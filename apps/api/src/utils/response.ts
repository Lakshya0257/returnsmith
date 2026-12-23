import type { Response } from 'express';

const sendResponse = (res: Response, data: unknown, error: string | null, status: number) => {
  const ok = status < 400;
  res.status(status).json({ status: ok ? 'success' : 'error', data: ok ? data : { message: error } });
};

export default { sendResponse };
