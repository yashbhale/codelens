import { Request, Response } from 'express';
import { redisClient } from '../config/redis';

export const getCacheStats = async (req: Request, res: Response) => {
  try {
    if (!redisClient.isOpen) {
      return res.status(503).json({ error: 'Redis is not connected' });
    }
    const dbSize = await redisClient.dbSize();
    const info = await redisClient.info();
    res.json({
      keys: dbSize,
      info: info.split('\r\n').filter((line: string) => line.length > 0 && !line.startsWith('#'))
    });
  } catch (error) {
    res.status(500).json({ error: 'Error fetching cache stats' });
  }
};
