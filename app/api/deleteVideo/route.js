import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Influencer } from '@/models/Influencer';
import { ObjectId } from 'mongodb';
import { normalizeUrl } from '@/utils/platformUtils';

export async function DELETE(request) {
  try {
    await connectDB();
    
    // Get the video details from the request body
    const body = await request.json();
    const { influencerId, url } = body;
    
    if (!url) {
      return NextResponse.json({ 
        success: false, 
        error: "URL is required" 
      }, { status: 400 });
    }
    
    if (!influencerId || !ObjectId.isValid(influencerId)) {
      return NextResponse.json({ 
        success: false, 
        error: "Valid influencer ID is required" 
      }, { status: 400 });
    }
    
    // Normalize the URL for consistent matching
    const normalizedUrl = normalizeUrl(url);
    
    // Find the influencer
    const influencer = await Influencer.findById(new ObjectId(influencerId));
    
    if (!influencer) {
      return NextResponse.json({ 
        success: false, 
        error: "Influencer not found" 
      }, { status: 404 });
    }
    
    // Make sure promoLinks is an array
    if (!Array.isArray(influencer.promoLinks)) {
      influencer.promoLinks = [];
      return NextResponse.json({ 
        success: false, 
        error: "No promo links found for this influencer" 
      }, { status: 404 });
    }
    
    // Find the index of the link to remove
    const linkIndex = influencer.promoLinks.findIndex(link => 
      normalizeUrl(link.url) === normalizedUrl || link.url === url
    );
    
    if (linkIndex === -1) {
      return NextResponse.json({ 
        success: false, 
        error: "Video link not found" 
      }, { status: 404 });
    }
    
    // Remove the link from the array
    const removedLink = influencer.promoLinks[linkIndex];
    console.log(`Removing video link: ${removedLink.url} with ${removedLink.viewCount || 0} views`);
    influencer.promoLinks.splice(linkIndex, 1);
    
    // Save the updated influencer document
    await influencer.save();
    
    // Calculate total views after removal
    const totalViews = influencer.promoLinks.reduce((sum, link) => sum + (link.viewCount || 0), 0);
    
    return NextResponse.json({
      success: true,
      message: "Video link removed successfully",
      data: {
        influencerId: influencer._id,
        influencerName: influencer.name,
        totalLinks: influencer.promoLinks.length,
        totalViews: totalViews
      }
    });
    
  } catch (error) {
    console.error('Error deleting video link:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}
