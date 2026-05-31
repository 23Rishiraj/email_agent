import { CandidateRepository } from '../repositories/CandidateRepository.js';
import { emailSendQueue } from '../queues/emailSendQueue.js';
import { logger } from '../utils/logger.js';
import { AgentOrchestrator } from '../agent/AgentOrchestrator.js';

export const ApprovalService = {
  async approveDraft(candidateId, newSubject) {
    logger.info(`Human approved draft for candidate ${candidateId}`);
    const candidate = await CandidateRepository.getCandidateById(candidateId);
    
    if (!candidate || candidate.status !== 'PENDING_REVIEW') {
      throw new Error('Candidate not found or not pending review');
    }

    // Use the edited subject if provided, else fall back to stored draftSubject
    const subject = newSubject || candidate.draftSubject || 'Exciting opportunity for you';

    if (newSubject) {
      await CandidateRepository.updateCandidate(candidateId, { status: 'EMAILING', draftSubject: newSubject });
    } else {
      await CandidateRepository.updateCandidate(candidateId, { status: 'EMAILING' });
    }
    await CandidateRepository.logInteraction(candidateId, 'HUMAN_EDIT', 'Approved draft without changes', { action: 'approve', subject });
    
    await emailSendQueue.add('sendEmail', {
      candidateId,
      email: candidate.email,
      subject,
      body: candidate.draftEmail
    });

    return { success: true, message: 'Approved and enqueued for sending' };
  },

  async editDraft(candidateId, newBody, newSubject) {
    logger.info(`Human edited draft for candidate ${candidateId}`);
    const candidate = await CandidateRepository.getCandidateById(candidateId);

    if (!candidate || candidate.status !== 'PENDING_REVIEW') {
      throw new Error('Candidate not found or not pending review');
    }

    const subject = newSubject || candidate.draftSubject || 'Exciting opportunity for you';

    await CandidateRepository.updateCandidate(candidateId, { 
      status: 'EMAILING',
      draftEmail: newBody,
      draftSubject: subject
    });
    await CandidateRepository.logInteraction(candidateId, 'HUMAN_EDIT', newBody, { action: 'edit', subject });

    await emailSendQueue.add('sendEmail', {
      candidateId,
      email: candidate.email,
      subject,
      body: newBody
    });

    return { success: true, message: 'Edited and enqueued for sending' };
  },

  async rejectDraft(candidateId) {
    logger.info(`Human rejected draft for candidate ${candidateId}`);
    await CandidateRepository.updateCandidate(candidateId, { status: 'REJECTED' });
    return { success: true, message: 'Candidate engagement rejected' };
  },

  async regenerateDraft(candidateId, additionalContext) {
    logger.info(`Human requested regeneration for candidate ${candidateId} with context: "${additionalContext}"`);
    const candidate = await CandidateRepository.getCandidateById(candidateId);
    
    if (!candidate) {
      throw new Error('Candidate not found');
    }

    // Reset status to PENDING so orchestrator can re-process
    await CandidateRepository.updateCandidate(candidateId, { status: 'PENDING' });
    
    // Pass additionalContext through to the AI orchestrator
    await AgentOrchestrator.draftInitialEmail(candidate.email, candidate.campaignId, additionalContext || '');
    
    return { success: true, message: 'Draft regeneration triggered with custom instructions' };
  }
};
