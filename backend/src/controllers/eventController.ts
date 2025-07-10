import { Request, Response } from 'express';
import { database } from '../database/connection';

const getAllEvents = async function (
  req: Request,
  res: Response,
  getDeletions: boolean,
) {
  try {
    const { candidateId = null, orderBy = 'date', order = 'DESC' } = req.query;
    let sql = `
      SELECT e.*, c.firstName, c.lastName 
      FROM events e
      JOIN candidates c 
      ON e.candidateId = c.id
      WHERE ${getDeletions ? 'not ' : ''}e.deletedAt is null
    `;
    const params: any[] = [];

    if (candidateId) {
      sql += ' AND e.candidateId = ?';
      params.push(candidateId);
    }

    sql += ` ORDER BY e.${orderBy} ${order}`;

    const events = await database.all(sql, params);
    res.json(events);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch events' });
  }
}

export class EventController {
  getAll(req: Request, res: Response) {
    return getAllEvents(req, res, false);
  }

  getAllDeletions(req: Request, res: Response) {
    return getAllEvents(req, res, true);
  }

  async getById(req: Request, res: Response) {
    try {
      const event = await database.get(
        'SELECT * FROM events WHERE id = ? AND deletedAt is null',
        [req.params.id]
      );
      if (!event) {
        return res.status(404).json({ error: 'Event not found' });
      }
      res.json(event);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch event' });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const { candidateId, name, date, startTime, endTime } = req.body;
      const result = await database.run(
        'INSERT INTO events (candidateId, name, date, startTime, endTime, moneyRaised) VALUES (?, ?, ?, ?, ?, 0)',
        [candidateId, name, date, startTime, endTime]
      );
      res.status(201).json({ id: result.id, ...req.body });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create event' });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const { candidateId, name, date, startTime, endTime, moneyRaised } = req.body;
      await database.run(
        'UPDATE events SET candidateId = ?, name = ?, date = ?, startTime = ?, endTime = ?, moneyRaised = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?',
        [candidateId, name, date, startTime, endTime, moneyRaised || 0, req.params.id]
      );
      res.json({ id: req.params.id, ...req.body });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update event' });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      await database.run(
        'UPDATE events SET deletedAt = CURRENT_TIMESTAMP WHERE id = ?',
        [req.params.id],
      );
      res.json({ id: req.params.id });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete event' });
    }
  }

  async revertDeletion(req: Request, res: Response) {
    try {
      await database.run(
        'UPDATE events SET deletedAt = NULL WHERE id = ?',
        [req.params.id],
      );
      res.json({ id: req.params.id });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete event' });
    }
  }
}