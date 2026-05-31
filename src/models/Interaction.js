import mongoose from 'mongoose';

const interactionSchema = new mongoose.Schema({
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
    required: true
  },
  type: {
    type: String,
    enum: ['OUTBOUND_EMAIL', 'INBOUND_REPLY', 'LLM_DRAFT', 'HUMAN_EDIT'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, { timestamps: true });

export const Interaction = mongoose.model('Interaction', interactionSchema);
