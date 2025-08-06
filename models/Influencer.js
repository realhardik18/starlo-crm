import mongoose from 'mongoose';

const influencerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: false }, // Email is optional
  added_by: { type: String, required: true },
  added_by_email: { type: String, required: false },
  platforms: [String],
  contactMethods: {
    type: [{
      type: { type: String, required: true },
      value: { type: String, required: false } // Value is now optional
    }],
    default: []
  },
  estimatedViews: { type: String },
  promoLinks: {
    type: [{
      url: { type: String, required: true },
      viewCount: { type: Number, default: 0 },
      platform: { type: String },
      addedAt: { type: Date, default: Date.now },
      lastUpdated: { type: Date, default: Date.now },
      dealIndex: { type: Number },
      costPerThousandViews: { type: Number }, // Cost per 1000 views (CPV)
      savedViewCounts: [{ 
        count: { type: Number },
        date: { type: Date, default: Date.now }
      }] // History of view counts over time
    }],
    default: []
  },
  dealStructure: {
    type: [{
      dealType: { 
        type: String, 
        enum: ['fixed', 'per-view'], 
        default: 'fixed',
        required: true  // Make dealType required
      },
      amount: { type: Number, required: false },
      amountPerView: { type: Number, required: false }, // Payment per view
      viewThreshold: { type: Number, required: false }, // Minimum views required
      maxAmount: { type: Number, required: false }, // Maximum amount to pay (cap)
      totalVideos: { type: Number, required: false },
      clicksPerThousand: { type: Number, required: false },
      date: { type: Date, default: Date.now }
    }],
    default: []
  },
  history: [
    {
      stage: { type: String },
      date: { type: Date, default: Date.now },
      action_owner: { type: String }
    }
  ],
  current_stage: { 
    type: String, 
    enum: ['onboarding', 'negotiation', 'outreach', 'active-deals', 'completed', 'removed'], 
    required: true 
  }
}, { timestamps: true });

// Make sure virtual properties are included in JSON output
influencerSchema.set('toObject', { virtuals: true });
influencerSchema.set('toJSON', { virtuals: true });

// Add a pre-save validation to ensure dealType is set correctly
influencerSchema.pre('save', function(next) {
  if (this.dealStructure && this.dealStructure.length > 0) {
    this.dealStructure = this.dealStructure.map(deal => {
      // Ensure dealType is always one of the valid values
      if (!deal.dealType || !['fixed', 'per-view'].includes(deal.dealType)) {
        deal.dealType = 'fixed';
      }
      return deal;
    });
  }
  next();
});

export const Influencer = mongoose.models.Influencer || mongoose.model('Influencer', influencerSchema);
