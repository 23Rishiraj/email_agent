import { Router } from 'express';
import { ApprovalService } from '../../services/ApprovalService.js';
import { z } from 'zod';

export const humanOverrideRouter = Router();

// Middleware to parse candidateId
humanOverrideRouter.use('/:candidateId', (req, res, next) => {
  req.candidateId = req.params.candidateId;
  next();
});

humanOverrideRouter.post('/:candidateId/approve', async (req, res) => {
  try {
    const { newSubject } = req.body || {};
    const result = await ApprovalService.approveDraft(req.candidateId, newSubject);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

humanOverrideRouter.post('/:candidateId/edit', async (req, res) => {
  try {
    const schema = z.object({ newBody: z.string(), newSubject: z.string().optional() });
    const { newBody, newSubject } = schema.parse(req.body);
    
    const result = await ApprovalService.editDraft(req.candidateId, newBody, newSubject);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

humanOverrideRouter.post('/:candidateId/reject', async (req, res) => {
  try {
    const result = await ApprovalService.rejectDraft(req.candidateId);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

humanOverrideRouter.post('/:candidateId/regenerate', async (req, res) => {
  try {
    const schema = z.object({ additionalContext: z.string().optional() });
    const { additionalContext } = schema.parse(req.body);
    
    const result = await ApprovalService.regenerateDraft(req.candidateId, additionalContext);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});
