import { Campaign } from '../models/Campaign.js';

export const CampaignRepository = {
  async createCampaign(name, recruiterId) {
    return Campaign.create({ name, recruiterId });
  },

  async getCampaignById(id) {
    return Campaign.findById(id);
  },

  async updateStatus(id, status) {
    return Campaign.findByIdAndUpdate(id, { status }, { new: true });
  }
};
