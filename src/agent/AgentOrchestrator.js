import OpenAI from 'openai';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { CandidateRepository } from '../repositories/CandidateRepository.js';
import { emailSendQueue } from '../queues/emailSendQueue.js';

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

export const AgentOrchestrator = {
  async draftInitialEmail(candidateEmail, campaignId, additionalContext = '') {
    logger.info(`Agent drafting email for ${candidateEmail} with additional context: "${additionalContext}"`);
    
    try {
      // Fetch the actual candidate from DB using our repository helper
      const candidate = await CandidateRepository.getCandidateByEmailAndCampaign(candidateEmail, campaignId);
      if (!candidate) {
        logger.error(`Candidate not found in DB: email=${candidateEmail}, campaignId=${campaignId}`);
        return;
      }

      // Update candidate status to PROCESSING
      await CandidateRepository.updateCandidate(candidate._id, { status: 'PROCESSING' });

      const candidateName = `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 'Candidate';
      const skills = candidate.metadata?.skills || 'React, Node.js';
      const experience = candidate.metadata?.experience || 'software development';
      const extraInfo = candidate.metadata?.customDetails || '';

      // Simulated prompt generation using candidate metadata
      const systemPrompt = `You are an expert technical recruiter. Draft a highly personalized outreach email for a candidate. Output ONLY a JSON object with 'subject', 'body', and a 'confidenceScore' (0-1) evaluating how well the email matches their profile.`;
      
      let userPrompt = `Candidate Name: ${candidateName}
Candidate Email: ${candidate.email}
Skills: ${skills}
Experience/Background: ${experience}
${extraInfo ? `Additional Details: ${extraInfo}` : ''}`;

      if (additionalContext) {
        userPrompt += `\nRecruiter Guidance/Custom Instruction: ${additionalContext}\nEnsure you incorporate this custom guidance into the email draft.`;
      }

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
        // Mock reply when OpenAI API Key is not set or using mock key
        // We set it to 0.65 so that it is guaranteed to land in the 'Needs Review' queue for local recruiter testing!
        // In mock mode, we want candidates to land in the manual review queue so that the user can test the 'Review and Approve' feature!
        // So we set the score to 0.65 (below the 0.8 threshold).
        const generatedScore = 0.65; 
        result = {
          subject: `Senior SWE opportunity - ACME Corp (Matched on ${skills.split(',')[0] || 'Node.js'})`,
          body: `Hi ${candidate.firstName || 'there'},\n\nI came across your background working with ${skills} and was extremely impressed by your ${experience} experience. We have a stellar opportunity at ACME Corp that matches your skills.\n\n${additionalContext ? `Note: ${additionalContext}\n\n` : ''}Are you open to a brief 10-minute call next week to discuss this further?\n\nBest,\nACME Recruiting Team`,
          confidenceScore: generatedScore
        };
      }

      const { subject, body, confidenceScore } = result;
      logger.info(`Drafted email with confidence ${confidenceScore}`);

      // Log the LLM draft interaction
      await CandidateRepository.logInteraction(candidate._id, 'LLM_DRAFT', body, { subject, confidenceScore, additionalContext });

      // Confidence threshold check
      if (confidenceScore > 0.8) {
        // High confidence, bypass human review
        await CandidateRepository.updateCandidate(candidate._id, { 
          status: 'EMAILING',
          confidenceScore,
          draftEmail: body,
          draftSubject: subject
        });
        
        await emailSendQueue.add('sendEmail', { 
          candidateId: candidate._id,
          email: candidate.email,
          subject, 
          body 
        });
        logger.info(`High confidence. Enqueued for sending.`);
      } else {
        // Low confidence, flag for human review
        await CandidateRepository.updateCandidate(candidate._id, { 
          status: 'PENDING_REVIEW', 
          confidenceScore, 
          draftEmail: body,
          draftSubject: subject
        });
        logger.warn(`Low confidence (${confidenceScore}). Flagged for human review.`);
      }

    } catch (error) {
      logger.error('Error generating email draft:', error);
    }
  }
};
