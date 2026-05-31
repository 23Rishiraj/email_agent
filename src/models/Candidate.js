import mongoose from 'mongoose';

const candidateSchema = new mongoose.Schema({
  campaignId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Campaign',
    required: false
  },
  recruiterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  email: {
    type: String,
    required: true
  },
  firstName: String,
  lastName: String,
  metadata: {
    type: mongoose.Schema.Types.Mixed
  },
  status: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'PENDING_REVIEW', 'EMAILING', 'EMAILED', 'REPLIED', 'ESCALATED', 'REJECTED'],
    default: 'PENDING'
  },
  confidenceScore: Number,
  draftEmail: String,
  draftSubject: String,
  skills: [String],
  role: String,
  experienceYears: Number,
  tags: [String],
  source: {
    type: String,
    default: 'Manual'
  }
}, { timestamps: true });

// Ensure unique email per campaign/recruiter (or unique in pool if campaignId is null)
candidateSchema.index({ campaignId: 1, email: 1, recruiterId: 1 }, { unique: true });

// Additional compound indexes for fast filtered queries
candidateSchema.index({ skills: 1 });
candidateSchema.index({ role: 1 });
candidateSchema.index({ confidenceScore: 1 });
candidateSchema.index({ status: 1, skills: 1 });

// Pre-save middleware to automatically parse/migrate metadata into structured fields
candidateSchema.pre('save', function(next) {
  if (this.metadata) {
    // Parse skills
    if ((!this.skills || this.skills.length === 0) && this.metadata.skills) {
      if (typeof this.metadata.skills === 'string') {
        this.skills = this.metadata.skills.split(',').map(s => s.trim()).filter(Boolean);
      } else if (Array.isArray(this.metadata.skills)) {
        this.skills = this.metadata.skills.map(s => String(s).trim()).filter(Boolean);
      }
    }
    
    // Parse role
    if (!this.role && this.metadata.role) {
      this.role = String(this.metadata.role).trim();
    }
    
    // Parse experienceYears
    if (this.experienceYears === undefined || this.experienceYears === null) {
      if (this.metadata.experienceYears !== undefined && this.metadata.experienceYears !== null) {
        this.experienceYears = Number(this.metadata.experienceYears);
      } else if (this.metadata.experience) {
        const expStr = String(this.metadata.experience);
        const match = expStr.match(/(\d+)/);
        if (match) {
          this.experienceYears = Number(match[1]);
        }
      }
    }
    
    // Parse tags
    if ((!this.tags || this.tags.length === 0) && this.metadata.tags) {
      if (typeof this.metadata.tags === 'string') {
        this.tags = this.metadata.tags.split(',').map(t => t.trim()).filter(Boolean);
      } else if (Array.isArray(this.metadata.tags)) {
        this.tags = this.metadata.tags.map(t => String(t).trim()).filter(Boolean);
      }
    }
    
    // Parse source
    if (!this.source && this.metadata.source) {
      this.source = String(this.metadata.source).trim();
    }
  }
  
  if (!this.source) {
    this.source = 'Manual';
  }
  
  next();
});

export const Candidate = mongoose.model('Candidate', candidateSchema);

