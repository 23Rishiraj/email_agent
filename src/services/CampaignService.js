import { CampaignRepository } from '../repositories/CampaignRepository.js';
import { CandidateRepository } from '../repositories/CandidateRepository.js';
import { ingestionQueue } from '../queues/ingestionQueue.js';
import { logger } from '../utils/logger.js';
import { AgentOrchestrator } from '../agent/AgentOrchestrator.js';
import { Candidate } from '../models/Candidate.js';

export const CampaignService = {
  async startCampaign(name, candidates, recruiterId) {
    const campaign = await CampaignRepository.createCampaign(name, recruiterId);
    
    const candidatesData = candidates.map(c => ({
      campaignId: campaign.id,
      recruiterId,
      email: c.email,
      firstName: c.firstName,
      lastName: c.lastName,
      metadata: c.metadata || {}
    }));

    // In a real scenario, you'd batch this (e.g. 1000 at a time) for 100k candidates
    await CandidateRepository.batchCreate(candidatesData);
    const updatedCampaign = await CampaignRepository.updateStatus(campaign.id, 'RUNNING');

    // Add candidates to the ingestion queue
    const jobs = candidatesData.map(c => ({
      name: 'processCandidate',
      data: { candidateEmail: c.email, campaignId: campaign.id }
    }));
    
    await ingestionQueue.addBulk(jobs);
    logger.info(`Campaign ${campaign.id} started. Enqueued ${jobs.length} candidates.`);

    return updatedCampaign;
  },

  async startBulkCampaign(name, role, candidateIds, aiInstructions, recruiterId) {
    const campaign = await CampaignRepository.createCampaign(name, recruiterId);
    
    // Assign selected candidate records to the new campaign
    await CandidateRepository.assignToCampaign(candidateIds, campaign.id);
    
    const updatedCampaign = await CampaignRepository.updateStatus(campaign.id, 'RUNNING');
    
    const candidates = await Candidate.find({ _id: { $in: candidateIds } });
    
    // Ingest the candidates with AI instructions
    const jobs = candidates.map(c => ({
      name: 'processCandidate',
      data: { 
        candidateEmail: c.email, 
        campaignId: campaign.id,
        additionalContext: aiInstructions
      }
    }));
    
    await ingestionQueue.addBulk(jobs);
    logger.info(`Bulk Campaign ${campaign.id} started with ${jobs.length} candidates.`);
    
    return updatedCampaign;
  },

  async startFilteredCampaign(name, role, filters, aiInstructions, recruiterId) {
    // Query pool with high limit to capture all matches for the campaign
    const matchingCandidates = await CandidateRepository.queryPool({ ...filters, recruiterId }, 1, 10000);
    const candidateIds = matchingCandidates.map(c => c._id);
    
    return this.startBulkCampaign(name, role, candidateIds, aiInstructions, recruiterId);
  },

  async importCandidates(candidates, recruiterId) {
    return CandidateRepository.bulkUpsert(candidates, recruiterId);
  },

  async processIngestionJob(jobData) {
    // This is called by the ingestion worker
    const { candidateEmail, campaignId, additionalContext } = jobData;
    logger.info(`Processing ingestion for ${candidateEmail}`);
    
    // Fetch candidate and run drafting orchestrator
    await AgentOrchestrator.draftInitialEmail(candidateEmail, campaignId, additionalContext);
  }
};

