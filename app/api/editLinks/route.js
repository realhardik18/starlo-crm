import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import mongoose from "mongoose";
import { getPlatformFromUrl } from "@/utils/platformUtils";

// Define schemas only once at the module level
let Video;
let Influencer;

// Initialize models function to ensure schemas are registered only once
const initializeModels = () => {
  // Only define models if they don't exist
  if (!mongoose.models.Influencer) {
    const InfluencerSchema = new mongoose.Schema({
      name: String,
      email: String,
      platforms: [String],
      promoLinks: [{
        url: String,
        viewCount: Number,
        platform: String,
        lastUpdated: Date,
        addedAt: Date,
        dealIndex: Number
      }]
    }, { strict: false }); // Use strict: false to allow other fields
    
    Influencer = mongoose.model("Influencer", InfluencerSchema);
  } else {
    Influencer = mongoose.models.Influencer;
  }

  if (!mongoose.models.Video) {
    const VideoSchema = new mongoose.Schema({
      url: String,
      platform: String,
      viewCount: Number,
      lastUpdated: Date,
      influencerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Influencer' }
    });
    
    Video = mongoose.model("Video", VideoSchema);
  } else {
    Video = mongoose.models.Video;
  }

  return { Influencer, Video };
};

export async function PUT(req) {
  try {
    await connectDB();
    const body = await req.json();
    const { influencerId, promoLinks, updateVideosCollection } = body;

    if (!influencerId) {
      return NextResponse.json({ success: false, error: "Influencer ID is required" }, { status: 400 });
    }

    // Initialize models before usage
    const { Influencer, Video } = initializeModels();

    // Process promo links to ensure they have all required fields
    const processedLinks = Array.isArray(promoLinks) ? promoLinks.map(link => ({
      url: link.url,
      viewCount: link.viewCount || 0,
      platform: link.platform || getPlatformFromUrl(link.url),
      lastUpdated: link.lastUpdated || new Date(),
      addedAt: link.addedAt || new Date(),
      dealIndex: link.dealIndex !== undefined ? link.dealIndex : 0
    })) : [];

    // Update the influencer document
    const updatedInfluencer = await Influencer.findByIdAndUpdate(
      influencerId,
      { promoLinks: processedLinks },
      { new: true }
    );

    if (!updatedInfluencer) {
      return NextResponse.json({ success: false, error: "Influencer not found" }, { status: 404 });
    }

    // If requested, also update entries in the videos collection
    if (updateVideosCollection) {
      try {
        // Get existing videos for this influencer
        const existingVideos = await Video.find({ influencerId: new mongoose.Types.ObjectId(influencerId) });
        const existingUrls = existingVideos.map(video => video.url);
        
        // Determine which videos to add, update, or delete
        const currentUrls = processedLinks.map(link => link.url);
        const urlsToDelete = existingUrls.filter(url => !currentUrls.includes(url));

        // Process each promo link one by one to avoid race conditions
        for (const link of processedLinks) {
          await Video.findOneAndUpdate(
            { url: link.url, influencerId: new mongoose.Types.ObjectId(influencerId) },
            { 
              url: link.url,
              platform: link.platform,
              viewCount: link.viewCount,
              lastUpdated: link.lastUpdated,
              influencerId: new mongoose.Types.ObjectId(influencerId)
            },
            { upsert: true, new: true }
          );
        }

        // Remove videos that are no longer in the promo links
        if (urlsToDelete.length > 0) {
          await Video.deleteMany({ 
            url: { $in: urlsToDelete }, 
            influencerId: new mongoose.Types.ObjectId(influencerId)
          });
        }
      } catch (videoError) {
        console.error("Error updating videos collection:", videoError);
        // Continue with the response even if video updates fail
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        promoLinks: updatedInfluencer.promoLinks
      }
    });
  } catch (error) {
    console.error("Error updating promo links:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update promo links" },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const influencerId = searchParams.get('id');

    if (!influencerId) {
      return NextResponse.json({ success: false, error: 'Invalid influencer ID' }, { status: 400 });
    }

    // Initialize models before usage
    const { Influencer } = initializeModels();

    const influencer = await Influencer.findById(new mongoose.Types.ObjectId(influencerId));
    
    if (!influencer) {
      return NextResponse.json({ success: false, error: 'Influencer not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        _id: influencer._id,
        name: influencer.name,
        promoLinks: influencer.promoLinks || []
      }
    });
  } catch (error) {
    console.error('Error fetching promo links:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
