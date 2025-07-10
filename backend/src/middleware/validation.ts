import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';

export const validateRequest = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: `Validation failed. ${errors.array()[0].type}: ${errors.array()[0].msg}`,
      details: errors.array()
    });
  }
  next();
};