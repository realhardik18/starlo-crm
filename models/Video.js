import mongoose from 'mongoose';

const VideoSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
    unique: true,
  },
  platform: {
    type: String,
    enum: ['YouTube', 'Instagram', 'TikTok', 'Unknown'],
    required: true,
  },
  influencerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Influencer',
    required: true,
  },
  influencerName: {
    type: String,
    required: true,
  },
  viewCount: {
    type: Number,
    default: 0,
  },
  lastUpdated: {
    type: Date,
    default: Date.now,
  },
  addedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Check if the model already exists before creating it (for Next.js hot reload)
export const Video = mongoose.models.Video || mongoose.model('Video', VideoSchema); 