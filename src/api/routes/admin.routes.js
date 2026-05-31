import { Router } from 'express';
import { User } from '../../models/User.js';
import { Campaign } from '../../models/Campaign.js';
import { Candidate } from '../../models/Candidate.js';
import { Interaction } from '../../models/Interaction.js';

export const adminRouter = Router();

adminRouter.get('/stats', async (req, res) => {
  try {
    const [userCount, campaignCount, candidateCount, pendingReviewCount] = await Promise.all([
      User.countDocuments(),
      Campaign.countDocuments(),
      Candidate.countDocuments(),
      Candidate.countDocuments({ status: 'PENDING_REVIEW' })
    ]);

    res.json({
      userCount,
      campaignCount,
      candidateCount,
      pendingReviewCount
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

adminRouter.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

adminRouter.get('/campaigns', async (req, res) => {
  try {
    const campaigns = await Campaign.find().sort({ createdAt: -1 });
    res.json(campaigns);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
});

// Delete a recruiter user
adminRouter.delete('/users/:id', async (req, res) => {
  try {
    // Prevent self-deletion
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({ error: 'Self-deletion is prohibited.' });
    }

    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser) {
      return res.status(404).json({ error: 'Recruiter not found.' });
    }

    res.json({ message: 'Recruiter successfully deleted from directory.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete recruiter.' });
  }
});

// Delete a campaign, its candidates, and their interactions
adminRouter.delete('/campaigns/:id', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found.' });
    }

    // Get all candidate IDs linked to this campaign
    const candidateIds = await Candidate.find({ campaignId: campaign._id }).distinct('_id');

    // 1. Delete all associated interactions
    await Interaction.deleteMany({ candidateId: { $in: candidateIds } });

    // 2. Delete all associated candidates
    await Candidate.deleteMany({ campaignId: campaign._id });

    // 3. Delete the campaign record itself
    await Campaign.findByIdAndDelete(campaign._id);

    res.json({ message: 'Campaign and all its associated records successfully purged.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete campaign.' });
  }
});

