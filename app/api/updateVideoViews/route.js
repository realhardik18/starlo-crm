import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Influencer } from '@/models/Influencer';
import { getPlatformFromUrl, getApiRouteForPlatform } from '@/utils/platformUtils';

// Helper function to wait for a specified number of milliseconds
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export async function GET(request) {
  try {
    await connectDB();
    
    const url = new URL(request.url);
    const forceUpdate = url.searchParams.get('forceUpdate') === 'true';
    
    // Get all influencers with promo links
    const influencers = await Influencer.find({
      promoLinks: { $exists: true, $ne: [] }
    });
    
    const results = [];
    let totalLinks = 0;
    let processedLinks = 0;
    let updatedLinks = 0; // Count of links successfully updated
    
    // Count total links first for progress tracking
    for (const influencer of influencers) {
      if (Array.isArray(influencer.promoLinks)) {
        totalLinks += influencer.promoLinks.length;
      }
    }
    
    // Create a response object to stream updates
    const responseData = {
      success: true,
      data: {
        influencers: results,
        updated: new Date(),
        progress: {
          total: totalLinks,
          processed: processedLinks,
          updated: updatedLinks,
          percentage: 0
        }
      }
    };
    
    // Process each influencer
    for (const influencer of influencers) {
      if (!Array.isArray(influencer.promoLinks) || influencer.promoLinks.length === 0) {
        continue;
      }
      
      const influencerData = {
        influencerId: influencer._id,
        name: influencer.name,
        totalViews: 0,
        videos: []
      };
      
      // Process each video link
      for (let i = 0; i < influencer.promoLinks.length; i++) {
        const link = influencer.promoLinks[i];
        
        // Skip if no URL
        if (!link.url) {
          processedLinks++;
          responseData.data.progress.processed = processedLinks;
          responseData.data.progress.percentage = Math.round((processedLinks / totalLinks) * 100);
          continue;
        }
        
        // Check if we should update this link
        const shouldUpdate = forceUpdate || 
                            !link.lastUpdated || 
                            (new Date() - new Date(link.lastUpdated)) > 12 * 60 * 60 * 1000; // 12 hours
        
        if (shouldUpdate) {
          try {
            const platform = link.platform || getPlatformFromUrl(link.url);
            const apiRoute = getApiRouteForPlatform(platform);
            
            if (apiRoute) {
              const apiUrl = new URL(apiRoute, process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000');
              apiUrl.searchParams.append('url', link.url);
              
              console.log(`Fetching views for ${platform} content: ${link.url} (${processedLinks+1}/${totalLinks})`);
              const response = await fetch(apiUrl.toString());
              
              if (response.ok) {
                const data = await response.json();
                
                if (data.success) {
                  console.log(`Successfully fetched ${data.data.views} views for ${link.url}`);
                  
                  const newViewCount = data.data.views;
                  
                  // Update the link in the database
                  influencer.promoLinks[i].viewCount = newViewCount;
                  influencer.promoLinks[i].lastUpdated = new Date();
                  
                  // Add to saved view history
                  if (!influencer.promoLinks[i].savedViewCounts) {
                    influencer.promoLinks[i].savedViewCounts = [];
                  }
                  
                  // Add the current view count to history
                  influencer.promoLinks[i].savedViewCounts.push({
                    count: newViewCount,
                    date: new Date()
                  });
                  
                  // Calculate cost per thousand views if deal structure exists
                  if (influencer.dealStructure && influencer.dealStructure.length > 0) {
                    const dealIndex = link.dealIndex || 0;
                    if (dealIndex < influencer.dealStructure.length) {
                      const deal = influencer.dealStructure[dealIndex];
                      if (deal && deal.amount && newViewCount > 0) {
                        // Calculate cost per thousand views (CPM/CPV)
                        const cpv = (deal.amount / newViewCount) * 1000;
                        influencer.promoLinks[i].costPerThousandViews = cpv;
                      }
                    }
                  }
                  
                  // Add to the result for this influencer
                  influencerData.videos.push({
                    url: link.url,
                    platform,
                    viewCount: newViewCount,
                    lastUpdated: new Date(),
                    costPerThousandViews: influencer.promoLinks[i].costPerThousandViews,
                    viewHistory: influencer.promoLinks[i].savedViewCounts || []
                  });
                  
                  influencerData.totalViews += newViewCount;
                  updatedLinks++; // Only increment if actually updated
                }
              }
              
              // Add a cool-down period between API requests to prevent rate limiting
              // Different delay for different platforms to respect API limits
              if (platform.toLowerCase() === 'tiktok') {
                await sleep(2000); // 2 second delay for TikTok API
              } else {
                await sleep(1000); // 1 second delay for other APIs
              }
            }
          } catch (error) {
            console.error(`Error updating views for ${link.url}:`, error);
          }
        } else {
          // Use existing data for this link
          const viewCount = link.viewCount || 0;
          
          influencerData.videos.push({
            url: link.url,
            platform: link.platform || getPlatformFromUrl(link.url),
            viewCount,
            lastUpdated: link.lastUpdated || new Date(),
            costPerThousandViews: link.costPerThousandViews,
            viewHistory: link.savedViewCounts || []
          });
          
          influencerData.totalViews += viewCount;
        }
        
        // Update progress counter and percentage after each link
        processedLinks++;
        responseData.data.progress.processed = processedLinks;
        responseData.data.progress.updated = updatedLinks;
        responseData.data.progress.percentage = totalLinks > 0
          ? Math.round((processedLinks / totalLinks) * 100)
          : 100;
      }
      
      // Save the updated influencer with new view counts
      await influencer.save();
      
      // Add to results
      results.push(influencerData);
    }
    
    responseData.data.progress.updated = updatedLinks;
    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Error updating video views:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}