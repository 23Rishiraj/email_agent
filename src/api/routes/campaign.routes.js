import { Router } from 'express';
import { CampaignService } from '../../services/CampaignService.js';
import { Campaign } from '../../models/Campaign.js';
import { Candidate } from '../../models/Candidate.js';
import { Interaction } from '../../models/Interaction.js';
import { replyQueue } from '../../queues/replyQueue.js';
import { CandidateRepository } from '../../repositories/CandidateRepository.js';
import { z } from 'zod';

export const campaignRouter = Router();

const startCampaignSchema = z.object({
  name: z.string(),
  candidates: z.array(z.object({
    email: z.string().email(),
    firstName: z.string(),
    lastName: z.string(),
    metadata: z.record(z.any()).optional()
  }))
});

const bulkLaunchSchema = z.object({
  name: z.string(),
  role: z.string(),
  candidateIds: z.array(z.string()),
  aiInstructions: z.string().optional()
});

const bulkLaunchFilteredSchema = z.object({
  name: z.string(),
  role: z.string(),
  filters: z.object({
    skills: z.string().optional(),
    minScore: z.union([z.number(), z.string()]).optional(),
    maxScore: z.union([z.number(), z.string()]).optional(),
    minExperience: z.union([z.number(), z.string()]).optional(),
    maxExperience: z.union([z.number(), z.string()]).optional(),
    status: z.string().optional(),
    search: z.string().optional()
  }).optional(),
  aiInstructions: z.string().optional()
});

const importCandidatesSchema = z.object({
  candidates: z.array(z.object({
    email: z.string().email(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    skills: z.union([z.array(z.string()), z.string()]).optional(),
    role: z.string().optional(),
    experienceYears: z.union([z.number(), z.string()]).optional(),
    tags: z.union([z.array(z.string()), z.string()]).optional(),
    source: z.string().optional(),
    metadata: z.record(z.any()).optional()
  }))
});


// List all campaigns
campaignRouter.get('/', async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { recruiterId: req.user._id };
    const campaigns = await Campaign.find(filter).sort({ createdAt: -1 });

    // Enrich with candidate counts
    const enriched = await Promise.all(campaigns.map(async (c) => {
      const total = await Candidate.countDocuments({ campaignId: c._id });
      const pending = await Candidate.countDocuments({ campaignId: c._id, status: 'PENDING_REVIEW' });
      const emailed = await Candidate.countDocuments({ campaignId: c._id, status: { $in: ['EMAILING', 'EMAILED'] } });
      const replied = await Candidate.countDocuments({ campaignId: c._id, status: { $in: ['REPLIED', 'ESCALATED'] } });
      const rejected = await Candidate.countDocuments({ campaignId: c._id, status: 'REJECTED' });

      return {
        ...c.toObject(),
        stats: { total, pending, emailed, replied, rejected }
      };
    }));

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
});

// Get candidates pending human review
campaignRouter.get('/pending-review', async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? { status: 'PENDING_REVIEW' } : { status: 'PENDING_REVIEW', recruiterId: req.user._id };
    const candidates = await Candidate.find(filter).populate('recruiterId', 'email').populate('campaignId', 'name').sort({ createdAt: -1 });
    res.json(candidates);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch pending review candidates' });
  }
});

// Get candidates who have replied or have been escalated
campaignRouter.get('/replied-inbox', async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? { status: { $in: ['REPLIED', 'ESCALATED'] } } : { status: { $in: ['REPLIED', 'ESCALATED'] }, recruiterId: req.user._id };
    const candidates = await Candidate.find(filter).populate('recruiterId', 'email').populate('campaignId', 'name').sort({ updatedAt: -1 });
    res.json(candidates);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch replied inbox candidates' });
  }
});


// Get a specific campaign with all its candidates
campaignRouter.get('/:id', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

    if (req.user.role !== 'admin' && campaign.recruiterId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You do not own this campaign.' });
    }

    const candidates = await Candidate.find({ campaignId: campaign._id }).sort({ createdAt: -1 });
    res.json({ campaign, candidates });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch campaign details' });
  }
});

// Get interaction history for a specific candidate
campaignRouter.get('/candidate/:candidateId/interactions', async (req, res) => {
  try {
    const interactions = await Interaction.find({ candidateId: req.params.candidateId }).sort({ createdAt: 1 });
    res.json(interactions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch interactions' });
  }
});

// Start a new campaign
campaignRouter.post('/', async (req, res) => {
  try {
    const validatedData = startCampaignSchema.parse(req.body);
    const campaign = await CampaignService.startCampaign(validatedData.name, validatedData.candidates);
    
    res.status(202).json({
      message: 'Campaign accepted and ingestion started',
      campaignId: campaign.id
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Purge unlaunched candidate pool (candidates not assigned to a campaign)
campaignRouter.delete('/candidates/purge-pool', async (req, res) => {
  try {
    const filter = req.user.role === 'admin' 
      ? { campaignId: null }
      : { campaignId: null, recruiterId: req.user._id };
    
    await Candidate.deleteMany(filter);
    res.json({ success: true, message: 'Unlaunched candidate pool successfully purged.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to purge candidate pool records' });
  }
});

// Global search candidates across pool and launched campaigns
campaignRouter.get('/candidates/search-global', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.json([]);
    }

    const searchRegex = new RegExp(q, 'i');
    const filter = {
      $or: [
        { firstName: { $regex: searchRegex } },
        { lastName: { $regex: searchRegex } },
        { email: { $regex: searchRegex } },
        { role: { $regex: searchRegex } }
      ]
    };

    // Recruiter segregation: regular recruiters only search their own candidates
    if (req.user.role !== 'admin') {
      filter.recruiterId = req.user._id;
    }

    const candidates = await Candidate.find(filter)
      .populate('campaignId', 'name')
      .sort({ updatedAt: -1 })
      .limit(50);

    res.json(candidates);
  } catch (error) {
    res.status(500).json({ error: 'Failed to search candidates globally' });
  }
});

// Candidate Pool Route
campaignRouter.get('/candidates/pool', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    
    const filters = {
      skills: req.query.skills,
      role: req.query.role,
      status: req.query.status,
      minScore: req.query.minScore,
      maxScore: req.query.maxScore,
      minExperience: req.query.minExperience,
      maxExperience: req.query.maxExperience,
      search: req.query.search
    };
    
    if (req.user.role !== 'admin') {
      filters.recruiterId = req.user._id;
    }
    
    const candidates = await CandidateRepository.queryPool(filters, page, limit);
    const total = await CandidateRepository.countPool(filters);
    
    res.json({
      candidates,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch candidate pool' });
  }
});

// Bulk Launch Campaign
campaignRouter.post('/bulk-launch', async (req, res) => {
  try {
    const validatedData = bulkLaunchSchema.parse(req.body);
    const campaign = await CampaignService.startBulkCampaign(
      validatedData.name,
      validatedData.role,
      validatedData.candidateIds,
      validatedData.aiInstructions,
      req.user._id
    );
    
    res.status(202).json({
      message: 'Bulk campaign accepted and ingestion started',
      campaignId: campaign.id
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: 'Failed to start bulk campaign' });
  }
});

// Bulk Launch Campaign using Filter Criteria
campaignRouter.post('/bulk-launch-filtered', async (req, res) => {
  try {
    const validatedData = bulkLaunchFilteredSchema.parse(req.body);
    const campaign = await CampaignService.startFilteredCampaign(
      validatedData.name,
      validatedData.role,
      validatedData.filters || {},
      validatedData.aiInstructions,
      req.user._id
    );
    
    res.status(202).json({
      message: 'Filtered bulk campaign accepted and ingestion started',
      campaignId: campaign.id
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: 'Failed to start filtered bulk campaign' });
  }
});

// Import candidates to the pool
campaignRouter.post('/candidates/import', async (req, res) => {
  try {
    const validatedData = importCandidatesSchema.parse(req.body);
    const result = await CampaignService.importCandidates(validatedData.candidates, req.user._id);
    
    res.status(201).json({
      message: 'Candidates imported successfully',
      count: validatedData.candidates.length,
      result
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    res.status(500).json({ error: 'Failed to import candidates' });
  }
});


// Webhook endpoint for inbound email replies
campaignRouter.post('/webhook/inbound-reply', async (req, res) => {
  try {
    const { email, replyText, candidateId } = req.body;
    
    if (!replyText || (!email && !candidateId)) {
      return res.status(400).json({ error: 'replyText and either email or candidateId are required' });
    }

    await replyQueue.add('processReply', { candidateId, email, replyText });
    
    res.status(202).json({ message: 'Reply accepted for processing' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to queue reply' });
  }
});
