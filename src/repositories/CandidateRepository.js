import { Candidate } from '../models/Candidate.js';
import { Interaction } from '../models/Interaction.js';

export const CandidateRepository = {
  async batchCreate(candidatesData) {
    // using unordered insert to continue if some duplicates exist
    try {
      return await Candidate.insertMany(candidatesData, { ordered: false });
    } catch (err) {
      if (err.code === 11000) {
        // ignore duplicate key errors for batch insert
        return err.insertedDocs;
      }
      throw err;
    }
  },

  async getCandidateById(id) {
    return Candidate.findById(id);
  },

  async getCandidateByEmailAndCampaign(email, campaignId) {
    return Candidate.findOne({ email, campaignId });
  },

  async updateCandidate(id, data) {
    return Candidate.findByIdAndUpdate(id, data, { new: true });
  },

  async logInteraction(candidateId, type, content, metadata = {}) {
    return Interaction.create({
      candidateId,
      type,
      content,
      metadata
    });
  },

  _buildQuery(filters = {}) {
    const query = { campaignId: null };

    if (filters.skills) {
      const skillList = Array.isArray(filters.skills) 
        ? filters.skills 
        : filters.skills.split(',').map(s => s.trim()).filter(Boolean);
      if (skillList.length > 0) {
        query.skills = { $all: skillList };
      }
    }

    if (filters.role) {
      query.role = { $regex: new RegExp(filters.role, 'i') };
    }

    if (filters.status) {
      const statusList = Array.isArray(filters.status)
        ? filters.status
        : filters.status.split(',').map(s => s.trim()).filter(Boolean);
      if (statusList.length > 0) {
        query.status = { $in: statusList };
      }
    }

    if (filters.minScore !== undefined && filters.minScore !== null && filters.minScore !== '') {
      query.confidenceScore = query.confidenceScore || {};
      query.confidenceScore.$gte = parseFloat(filters.minScore);
    }
    if (filters.maxScore !== undefined && filters.maxScore !== null && filters.maxScore !== '') {
      query.confidenceScore = query.confidenceScore || {};
      query.confidenceScore.$lte = parseFloat(filters.maxScore);
    }

    if (filters.minExperience !== undefined && filters.minExperience !== null && filters.minExperience !== '') {
      query.experienceYears = query.experienceYears || {};
      query.experienceYears.$gte = parseInt(filters.minExperience);
    }
    if (filters.maxExperience !== undefined && filters.maxExperience !== null && filters.maxExperience !== '') {
      query.experienceYears = query.experienceYears || {};
      query.experienceYears.$lte = parseInt(filters.maxExperience);
    }

    if (filters.search) {
      const searchRegex = new RegExp(filters.search, 'i');
      query.$or = [
        { firstName: { $regex: searchRegex } },
        { lastName: { $regex: searchRegex } },
        { email: { $regex: searchRegex } }
      ];
    }

    if (filters.recruiterId) {
      query.recruiterId = filters.recruiterId;
    }

    return query;
  },

  async queryPool(filters = {}, page = 1, limit = 50) {
    const query = this._buildQuery(filters);
    const skip = (page - 1) * limit;
    return Candidate.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));
  },

  async countPool(filters = {}) {
    const query = this._buildQuery(filters);
    return Candidate.countDocuments(query);
  },

  async assignToCampaign(candidateIds, campaignId) {
    return Candidate.updateMany(
      { _id: { $in: candidateIds } },
      { $set: { campaignId } }
    );
  },

  async bulkUpsert(candidates, recruiterId) {
    const operations = candidates.map(c => {
      // Parse skills from metadata if they are not explicitly provided
      let skills = c.skills;
      if (!skills && c.metadata && c.metadata.skills) {
        if (typeof c.metadata.skills === 'string') {
          skills = c.metadata.skills.split(',').map(s => s.trim()).filter(Boolean);
        } else if (Array.isArray(c.metadata.skills)) {
          skills = c.metadata.skills.map(s => String(s).trim()).filter(Boolean);
        }
      }
      
      let role = c.role;
      if (!role && c.metadata && c.metadata.role) {
        role = String(c.metadata.role).trim();
      }

      let experienceYears = c.experienceYears;
      if (experienceYears === undefined || experienceYears === null) {
        if (c.metadata && c.metadata.experienceYears !== undefined && c.metadata.experienceYears !== null) {
          experienceYears = Number(c.metadata.experienceYears);
        } else if (c.metadata && c.metadata.experience) {
          const expStr = String(c.metadata.experience);
          const match = expStr.match(/(\d+)/);
          if (match) {
            experienceYears = Number(match[1]);
          }
        }
      }

      let tags = c.tags;
      if (!tags && c.metadata && c.metadata.tags) {
        if (typeof c.metadata.tags === 'string') {
          tags = c.metadata.tags.split(',').map(t => t.trim()).filter(Boolean);
        } else if (Array.isArray(c.metadata.tags)) {
          tags = c.metadata.tags.map(t => String(t).trim()).filter(Boolean);
        }
      }

      return {
        updateOne: {
          filter: { email: c.email, campaignId: null, recruiterId },
          update: {
            $set: {
              firstName: c.firstName,
              lastName: c.lastName,
              skills: skills || [],
              role: role || '',
              experienceYears: experienceYears || 0,
              tags: tags || [],
              source: c.source || 'Import',
              metadata: c.metadata || {},
              recruiterId
            }
          },
          upsert: true
        }
      };
    });

    if (operations.length === 0) return [];
    return Candidate.bulkWrite(operations);
  }
};

