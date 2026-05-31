import mongoose from 'mongoose';
import { CampaignService } from '../src/services/CampaignService.js';
import { ApprovalService } from '../src/services/ApprovalService.js';
import { ReplyService } from '../src/services/ReplyService.js';
import { Campaign } from '../src/models/Campaign.js';
import { Candidate } from '../src/models/Candidate.js';
import { Interaction } from '../src/models/Interaction.js';
import { AgentOrchestrator } from '../src/agent/AgentOrchestrator.js';
import { emailSendQueue } from '../src/queues/emailSendQueue.js';
import { jest } from '@jest/globals';

describe('End-to-End Recruitment Workflow', () => {
  let campaign;
  let candidate;

  beforeEach(async () => {
    // Clear the DB collections before each test run
    await Campaign.deleteMany({});
    await Candidate.deleteMany({});
    await Interaction.deleteMany({});
    
    // Spy on emailSendQueue.add to support toHaveBeenCalled assertions
    jest.spyOn(emailSendQueue, 'add');
    
    // Clear mocks
    jest.clearAllMocks();
  });

  it('should run campaign ingestion, AI drafting, and human-in-the-loop review', async () => {
    // 1. Start a Campaign
    const candidates = [{
      email: 'john.doe@example.com',
      firstName: 'John',
      lastName: 'Doe',
      metadata: {
        skills: 'React, Node.js, TypeScript',
        experience: '5 years as Senior Software Engineer'
      }
    }];

    campaign = await CampaignService.startCampaign('Engineering Scalability', candidates);
    
    expect(campaign.name).toBe('Engineering Scalability');
    expect(campaign.status).toBe('RUNNING');

    // Verify candidate is created in DB with status PENDING
    candidate = await Candidate.findOne({ email: 'john.doe@example.com', campaignId: campaign._id });
    expect(candidate).toBeTruthy();
    expect(candidate.status).toBe('PENDING');
    expect(candidate.firstName).toBe('John');

    // 2. Process Ingestion / Trigger AgentOrchestrator
    // Force a low-confidence or high-confidence run. Let's trigger the orchestrator directly.
    await AgentOrchestrator.draftInitialEmail('john.doe@example.com', campaign._id);

    // Fetch candidate again to see updated status after AI drafting
    candidate = await Candidate.findOne({ email: 'john.doe@example.com', campaignId: campaign._id });
    expect(candidate.status).toBeOneOf(['PENDING_REVIEW', 'EMAILING']);
    expect(candidate.draftEmail).toBeTruthy();
    expect(candidate.confidenceScore).toBeGreaterThanOrEqual(0);

    // Verify an interaction of type LLM_DRAFT was recorded in the database
    const draftInteraction = await Interaction.findOne({ candidateId: candidate._id, type: 'LLM_DRAFT' });
    expect(draftInteraction).toBeTruthy();
    expect(draftInteraction.content).toBe(candidate.draftEmail);

    // 3. Human Override - Approve & Send
    // If the candidate was flagged for PENDING_REVIEW, let's manually trigger approve draft
    if (candidate.status === 'PENDING_REVIEW') {
      const res = await ApprovalService.approveDraft(candidate._id);
      expect(res.success).toBe(true);

      // Verify status is updated to EMAILING
      candidate = await Candidate.findById(candidate._id);
      expect(candidate.status).toBe('EMAILING');

      // Verify email send job was added to the queue
      expect(emailSendQueue.add).toHaveBeenCalledWith('sendEmail', expect.any(Object));
    }
  });

  it('should classify inbound candidate replies autonomously', async () => {
    // Setup a candidate that has already been EMAILED
    const campaignObj = await Campaign.create({ name: 'Design Ops', status: 'RUNNING' });
    const candidateObj = await Candidate.create({
      campaignId: campaignObj._id,
      email: 'interested.designer@example.com',
      firstName: 'Jane',
      lastName: 'UX',
      status: 'EMAILED'
    });

    // 1. Simulate an Interested Reply
    await ReplyService.processReplyJob({
      candidateId: candidateObj._id,
      replyText: "Hi, thanks for reaching out! Yes, I would love to hop on a quick call next week to learn more about this role."
    });

    // Verify candidate state updated to REPLIED
    let updatedCandidate = await Candidate.findById(candidateObj._id);
    expect(updatedCandidate.status).toBe('REPLIED');

    // Verify inbound reply and AI analysis interactions are logged
    const replyInteraction = await Interaction.findOne({ candidateId: candidateObj._id, type: 'INBOUND_REPLY' });
    expect(replyInteraction).toBeTruthy();
    expect(replyInteraction.content).toContain("Yes, I would love to hop on a quick call");

    const analysisInteraction = await Interaction.findOne({ candidateId: candidateObj._id, type: 'LLM_DRAFT', content: /AI Reply Classification: INTERESTED/ });
    expect(analysisInteraction).toBeTruthy();

    // 2. Simulate a Decline Reply
    const declineCandidate = await Candidate.create({
      campaignId: campaignObj._id,
      email: 'busy.dev@example.com',
      firstName: 'Busy',
      lastName: 'Developer',
      status: 'EMAILED'
    });

    await ReplyService.processReplyJob({
      candidateId: declineCandidate._id,
      replyText: "No thanks, I am very happy at my current company. Please unsubscribe me from your emails."
    });

    // Verify candidate state updated to REJECTED
    let updatedDeclineCandidate = await Candidate.findById(declineCandidate._id);
    expect(updatedDeclineCandidate.status).toBe('REJECTED');
  });
});

// Custom matcher helper for Jest
expect.extend({
  toBeOneOf(received, argumentArray) {
    const pass = argumentArray.includes(received);
    if (pass) {
      return {
        message: () => `expected ${received} not to be one of [${argumentArray.join(', ')}]`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be one of [${argumentArray.join(', ')}]`,
        pass: false,
      };
    }
  },
});
