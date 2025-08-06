import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Influencer } from '@/models/Influencer';
import { ObjectId } from 'mongodb';

const VALID_PLATFORMS = ['youtube', 'tiktok', 'instagram'];
const VALID_STAGES = [
  'onboarding',
  'negotiation',
  'outreach',
  'active-deals',
  'completed',
  'removed'
];

export async function POST(request) {
  try {
    await connectDB();    
        
    const data = await request.json();
    console.log("Received data:", data);

    // Destructure and validate required fields
    const { name, email, current_stage, platforms, added_by, added_by_email, estimatedViews, type } = data;

    if (!name || typeof name !== "string") {
      console.error('Validation failed: Invalid or missing "name"');
      return NextResponse.json({ success: false, error: 'Invalid or missing "name"' }, { status: 400 });
    }

    // Email is now optional
    if (email && typeof email !== "string") {
      console.error('Validation failed: Invalid "email"');
      return NextResponse.json({ success: false, error: 'Invalid email format' }, { status: 400 });
    }

    if (!current_stage || !VALID_STAGES.includes(current_stage)) {
      console.error('Validation failed: Invalid or missing "current_stage"');
      return NextResponse.json(
        { success: false, error: `Invalid or missing "current_stage". Allowed values: ${VALID_STAGES.join(", ")}` },
        { status: 400 }
      );
    }

    if (!Array.isArray(platforms) || platforms.some((p) => !VALID_PLATFORMS.includes(p))) {
      console.error('Validation failed: Invalid or missing "platforms"');
      return NextResponse.json(
        { success: false, error: `Invalid or missing "platforms". Allowed values: ${VALID_PLATFORMS.join(", ")}` },
        { status: 400 }
      );
    }

    if (!added_by || typeof added_by !== "string") {
      console.error('Validation failed: Invalid or missing "added_by"');
      return NextResponse.json({ success: false, error: 'Invalid or missing "added_by"' }, { status: 400 });
    }

    if (!added_by_email || typeof added_by_email !== "string") {
      console.error('Validation failed: Invalid or missing "added_by_email"');
      return NextResponse.json({ success: false, error: 'Invalid or missing "added_by_email"' }, { status: 400 });
    }

    // Check if an influencer with the same email already exists (only if email is provided)
    if (email) {
      const existingInfluencer = await Influencer.findOne({ email });
      if (existingInfluencer) {
        console.error('Validation failed: Influencer with this email already exists');
        return NextResponse.json({ success: false, error: 'Influencer with this email already exists' }, { status: 400 });
      }
    }

    // Log current_stage to confirm
    console.log("Current stage:", current_stage);

    // Log added_by and added_by_email to confirm
    console.log("Added by:", added_by);
    console.log("Added by email:", added_by_email);

    // Add date_created, Clerk user info, and history
    const influencerData = {
      name,
      email: email || "", // Use empty string if email is not provided
      added_by,
      added_by_email,
      current_stage,
      platforms,
      type: type || "micro", // Default to micro if not provided
      estimatedViews,
      promoLinks: [],
      dealStructure: data.dealStructure || { amount: 0, totalVideos: 0 }, // Add this line
      date_created: new Date(),
      history: [
        {
          stage: current_stage,
          date: new Date(),
          action_owner: added_by_email,
        },
      ],
    };

    console.log("Creating influencer with data:", influencerData);
    
    // Create a new Influencer document
    const influencer = new Influencer(influencerData);
    
    // Explicitly set promoLinks to ensure it's saved
    influencer.promoLinks = [];
    
    // Save to database
    await influencer.save();
    
    console.log("Created influencer:", influencer);
    console.log("PromoLinks field:", influencer.promoLinks);
    
    return NextResponse.json({ success: true, data: influencer });
  } catch (error) {
    console.error("Error in POST /api/influencers:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    await connectDB();
    const influencers = await Influencer.find({}).sort({ date_created: -1 });
    
    // Log some debug info about the promoLinks field
    if (influencers.length > 0) {
      console.log(`First influencer promoLinks: ${JSON.stringify(influencers[0].promoLinks)}`);
    }
    
    return NextResponse.json({ success: true, data: influencers });
  } catch (error) {
    console.error('Error fetching influencers:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await connectDB();
    
    const data = await request.json();
    const { _id, ...updatedFields } = data;
    
    // Ensure dealStructure has the correct format if it's being updated
    if (updatedFields.dealStructure) {
      updatedFields.dealStructure = updatedFields.dealStructure.map(deal => {
        const processedDeal = { ...deal };
        
        // Force dealType to be one of the valid types
        if (!processedDeal.dealType || !['fixed', 'per-view'].includes(processedDeal.dealType)) {
          processedDeal.dealType = 'fixed';
        }
        
        // Convert any numeric string values to actual numbers
        if (processedDeal.dealType === 'per-view') {
          if (processedDeal.amountPerView) processedDeal.amountPerView = Number(processedDeal.amountPerView);
          if (processedDeal.viewThreshold) processedDeal.viewThreshold = Number(processedDeal.viewThreshold);
          if (processedDeal.maxAmount) processedDeal.maxAmount = Number(processedDeal.maxAmount);
        } else {
          if (processedDeal.amount) processedDeal.amount = Number(processedDeal.amount);
        }
        
        // Common fields for both deal types
        if (processedDeal.totalVideos) processedDeal.totalVideos = Number(processedDeal.totalVideos);
        if (processedDeal.clicksPerThousand) processedDeal.clicksPerThousand = Number(processedDeal.clicksPerThousand);
        
        return processedDeal;
      });
    }
    
    console.log("Updating influencer with data:", JSON.stringify(updatedFields.dealStructure, null, 2));
    
    const updatedInfluencer = await Influencer.findByIdAndUpdate(
      _id,
      { $set: updatedFields },
      { new: true, runValidators: true }
    );
    
    if (!updatedInfluencer) {
      return NextResponse.json(
        { success: false, error: 'Influencer not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ success: true, data: updatedInfluencer });
  } catch (error) {
    console.error('Error updating influencer:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    await connectDB();
    
    // Extract the influencer ID from the URL
    const url = new URL(request.url);
    const idParam = url.searchParams.get('id');
    
    // Validate the ID
    if (!idParam || !ObjectId.isValid(idParam)) {
      console.error('Invalid influencer ID:', idParam);
      return NextResponse.json({ success: false, error: 'Invalid influencer ID' }, { status: 400 });
    }
    
    const id = new ObjectId(idParam);
    
    // Check if the influencer exists
    const influencer = await Influencer.findById(id);
    if (!influencer) {
      console.error('Influencer not found with ID:', idParam);
      return NextResponse.json({ success: false, error: 'Influencer not found' }, { status: 404 });
    }
    
    // Delete the influencer
    const result = await Influencer.findByIdAndDelete(id);
    
    console.log('Deleted influencer:', result._id);
    
    return NextResponse.json({ 
      success: true, 
      message: 'Influencer deleted successfully',
      data: { id: result._id }
    });
  } catch (error) {
    console.error('Error deleting influencer:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

