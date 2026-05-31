import OpenAI from 'openai';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { Candidate } from '../models/Candidate.js';
import { CandidateRepository } from '../repositories/CandidateRepository.js';

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

export const ReplyService = {
  async processReplyJob(jobData) {
    const { candidateId, email, replyText } = jobData;
    logger.info(`Processing candidate reply job. candidateId=${candidateId || 'N/A'}, email=${email || 'N/A'}`);

    try {
      let candidate;
      if (candidateId) {
        candidate = await CandidateRepository.getCandidateById(candidateId);
      } else if (email) {
        // Find the most recent candidate matching email
        candidate = await Candidate.findOne({ email }).sort({ createdAt: -1 });
      }

      if (!candidate) {
        logger.error(`Candidate not found for reply processing: candidateId=${candidateId}, email=${email}`);
        return;
      }

      logger.info(`Found candidate ${candidate._id} (${candidate.firstName} ${candidate.lastName}) for reply`);

      // 1. Log the inbound reply interaction
      await CandidateRepository.logInteraction(candidate._id, 'INBOUND_REPLY', replyText);

      // 2. Perform AI classification
      const systemPrompt = `You are an AI recruiting assistant. Analyze the candidate's email response and classify it into one of these three categories:
1. INTERESTED: Candidate is interested in the opportunity, wants to chat, schedules a call, asks for more info, or is positive.
2. NOT_INTERESTED: Candidate declines the opportunity, says they are not interested, asks to be removed, or is negative.
3. ESCALATED: Candidate has custom questions, is unsure, or requires human attention.
Output ONLY a JSON object with 'classification' ('INTERESTED', 'NOT_INTERESTED', or 'ESCALATED') and a short 'reason' explanation.`;

      const userPrompt = `Candidate Reply: "${replyText}"`;

      let result;
      if (env.OPENAI_API_KEY && !env.OPENAI_API_KEY.includes('mock')) {
        const completion = await openai.chat.completions.create({
          model: "gpt-4",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          response_format: { type: "json_object" }
        });
        result = JSON.parse(completion.choices[0].message.content);
      } else {
        // Local keyword heuristic mock
        const text = replyText.toLowerCase();
        let classification = 'ESCALATED';
        let reason = 'The reply is custom or ambiguous and requires human review.';

        if (text.includes('interested') || text.includes('yes') || text.includes('chat') || text.includes('sure') || text.includes('call') || text.includes('talk') || text.includes('sounds good')) {
          classification = 'INTERESTED';
          reason = 'The candidate expressed interest in connecting or having a chat.';
        } else if (text.includes('no') || text.includes('not interested') || text.includes('unsubscribe') || text.includes('stop') || text.includes('decline') || text.includes('busy')) {
          classification = 'NOT_INTERESTED';
          reason = 'The candidate declined the outreach or requested no further contact.';
        }

        result = { classification, reason };
      }

      const { classification, reason } = result;
      logger.info(`AI classified reply as ${classification}. Reason: "${reason}"`);

      // 3. Update candidate status
      let newStatus = 'ESCALATED';
      if (classification === 'INTERESTED') {
        newStatus = 'REPLIED';
      } else if (classification === 'NOT_INTERESTED') {
        newStatus = 'REJECTED';
      }

      await CandidateRepository.updateCandidate(candidate._id, { status: newStatus });
      
      // 4. Log AI classification details under the interaction logs or candidate metadata
      await CandidateRepository.logInteraction(candidate._id, 'LLM_DRAFT', `AI Reply Classification: ${classification}\nReason: ${reason}`, {
        analysis: true,
        classification,
        reason
      });

      logger.info(`Successfully processed reply for ${candidate.email}. New candidate status: ${newStatus}`);
    } catch (error) {
      logger.error('Error processing candidate reply job:', error);
    }
  }
};
