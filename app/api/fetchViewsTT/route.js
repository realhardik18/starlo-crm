import { NextResponse } from 'next/server';

// Extract TikTok video ID from URL
async function extractTikTokId(url) {
  try {
    console.log('Attempting to extract TikTok ID from URL:', url);
    // Clean the URL if needed
    const cleanedUrl = url.trim().split('?')[0];
    
    // Handle various TikTok URL formats - specifically looking for 19-digit IDs
    const regExps = [
      /tiktok\.com\/.*\/video\/(\d{19})/,
      /tiktok\.com\/@[\w.]+\/video\/(\d{19})/,
      /m\.tiktok\.com\/v\/(\d{19})/,
    ];
    
    // First try to extract direct 19-digit IDs
    for (const regExp of regExps) {
      const match = cleanedUrl.match(regExp);
      if (match && match[1]) {
        console.log('Found direct 19-digit TikTok ID:', match[1]);
        return match[1];
      }
    }
    
    // If we haven't found a direct match for 19 digits, try other URL patterns
    const otherRegExps = [
      /tiktok\.com\/.*\/video\/(\d+)/,
      /vm\.tiktok\.com\/(\w+)/,
      /vt\.tiktok\.com\/(\w+)/,
      /tiktok\.com\/@[\w.]+\/video\/(\d+)/,
      /m\.tiktok\.com\/v\/(\d+)/,
      /tiktok\.com\/t\/(\w+)/,
      /snaptik\.app\/(\w+)/,
      /tiktok\.com\/embed\/(\d+)/
    ];
    
    for (const regExp of otherRegExps) {
      const match = cleanedUrl.match(regExp);
      if (match && match[1]) {
        console.log('Found potential TikTok ID or shortcode:', match[1]);
        // Check if it's 19 digits
        if (/^\d{19}$/.test(match[1])) {
          console.log('Confirmed 19-digit TikTok ID:', match[1]);
          return match[1];
        } else {
          // Otherwise it's a short code or non-standard ID, so resolve it
          return await resolveShortLink(url);
        }
      }
    }
    
    // For any TikTok URL that didn't match the patterns
    if (cleanedUrl.includes('tiktok.com')) {
      return await resolveShortLink(url);
    }
  } catch (error) {
    console.error('Error extracting TikTok ID:', error);
  }
  
  return null;
}

// Async function to resolve short TikTok links
async function resolveShortLink(shortUrl) {
  try {
    console.log('Attempting to resolve TikTok short URL:', shortUrl);
    
    // Make a HEAD request with proper headers to avoid blocks
    const response = await fetch(shortUrl, { 
      method: 'HEAD',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml',
      },
      redirect: 'follow'
    });
    
    // Get the final URL after redirects
    const finalUrl = response.url;
    console.log('Resolved to:', finalUrl);
    
    // Extract ID from the final URL using our regular expressions
    const regExps = [
      /tiktok\.com\/.*\/video\/(\d+)/,
      /tiktok\.com\/@[\w.]+\/video\/(\d+)/,
      /m\.tiktok\.com\/v\/(\d+)/
    ];
    
    for (const regExp of regExps) {
      const match = finalUrl.match(regExp);
      if (match && match[1]) {
        return match[1];
      }
    }
    
    // If still can't find the ID, try a full GET request to parse video ID from HTML
    if (finalUrl.includes('tiktok.com')) {
      return await extractIdFromHtml(finalUrl);
    }
  } catch (error) {
    console.error('Error resolving short TikTok link:', error);
  }
  
  return null;
}

// Extract video ID from HTML content as a last resort
async function extractIdFromHtml(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      }
    });
    const html = await response.text();
    
    // Try various patterns to extract the video ID
    const patterns = [
      /"id":"(\d{19})"/,
      /videoId=(\d{19})/,
      /video\/(\d{19})/
    ];
    
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }
  } catch (error) {
    console.error('Error extracting TikTok ID from HTML:', error);
  }
  
  return null;
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const videoUrl = url.searchParams.get('url');
    
    if (!videoUrl) {
      return NextResponse.json({ success: false, error: 'Missing TikTok video URL' }, { status: 400 });
    }
    
    // Extract the TikTok video ID
    const videoId = await extractTikTokId(videoUrl);
    
    if (!videoId) {
      return NextResponse.json({ success: false, error: 'Invalid TikTok URL' }, { status: 400 });
    }
    
    // Use RapidAPI to get TikTok video data with retries
    const videoData = await fetchTikTokDataWithRetries(videoId);
    
    return NextResponse.json({ 
      success: true, 
      data: { 
        views: videoData.views,
        platform: 'TikTok',
        url: videoUrl
      }
    });

  } catch (error) {
    console.error('Error fetching TikTok views:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Helper function to wait for a specified number of milliseconds
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Function to fetch TikTok data with retries and cool down on 429
async function fetchTikTokDataWithRetries(videoId, maxRetries = 5) {
  let lastError;
  let baseCooldown = 2000; // 2 seconds initial cooldown

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // Add cooldown between retries
      if (attempt > 1) {
        const cooldownTime = baseCooldown * Math.pow(2, attempt - 2); // exponential backoff
        console.log(`Cooldown for ${cooldownTime}ms before retry attempt ${attempt}`);
        await sleep(cooldownTime);
      }
      return await fetchTikTokDataFromRapidAPI(videoId);
    } catch (error) {
      lastError = error;
      // Special handling for 429 errors
      if (error.message && error.message.includes('status: 429')) {
        const cooldownTime = baseCooldown * Math.pow(2, attempt - 1);
        console.warn(`Received 429 Too Many Requests. Cooling down for ${cooldownTime}ms...`);
        await sleep(cooldownTime);
      }
      // If we're out of retries, throw the error
      if (attempt === maxRetries) {
        throw new Error(`Failed to fetch TikTok data after ${maxRetries} attempts: ${error.message}`);
      }
    }
  }
  throw lastError;
}

// Function to fetch TikTok data using RapidAPI
async function fetchTikTokDataFromRapidAPI(videoId) {
  try {
    console.log(`Fetching TikTok data for video ID: ${videoId} via RapidAPI`);
    
    // Ensure we have a proper 19-digit video ID
    if (!videoId || !/^\d{19}$/.test(videoId)) {
      console.error('Invalid TikTok video ID format:', videoId);
      throw new Error('Invalid TikTok video ID format - must be 19 digits');
    }
    
    // Get API credentials from environment variables
    const apiKey = process.env.RAPIDAPI_TIKTOK_KEY;
    const apiHost = process.env.RAPIDAPI_TIKTOK_HOST || 'tiktok-api23.p.rapidapi.com';
    
    if (!apiKey) {
      throw new Error('RapidAPI key for TikTok is not configured');
    }
    
    console.log(`Sending request to RapidAPI for video ID: ${videoId}`);
    const response = await fetch(`https://${apiHost}/api/post/detail?videoId=${videoId}`, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': apiHost,
        'x-rapidapi-key': apiKey
      }
    });
    
    if (!response.ok) {
      throw new Error(`RapidAPI request failed with status: ${response.status}`);
    }
    
    const responseText = await response.text();
    console.log('Response length:', responseText.length);
    
    // Try to parse the JSON response, with better error handling
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error('Error parsing JSON response:', parseError);
      console.log('Response preview:', responseText.substring(0, 200) + '...');
      throw new Error(`Failed to parse API response: ${parseError.message}`);
    }
    
    // Extract view count from the response
    let viewCount = 0;
    
    if (data.itemInfo && 
        data.itemInfo.itemStruct && 
        data.itemInfo.itemStruct.stats && 
        data.itemInfo.itemStruct.stats.playCount) {
      
      viewCount = parseInt(data.itemInfo.itemStruct.stats.playCount) || 0;
      console.log('Found viewCount in stats.playCount:', viewCount);
      
      // Update MongoDB with the new view count
      try {
        const mongoose = (await import('mongoose')).default;
        await mongoose.connect(process.env.MONGO_URI);
        
        // Update or create video document
        const Video = mongoose.models.Video || mongoose.model("Video", new mongoose.Schema({
          url: String,
          platform: String,
          viewCount: Number,
          lastUpdated: Date
        }));
        
        await Video.findOneAndUpdate(
          { url: `https://www.tiktok.com/video/${videoId}` },
          { 
            viewCount,
            platform: 'TikTok',
            lastUpdated: new Date()
          },
          { upsert: true }
        );
        
        console.log(`Updated MongoDB with ${viewCount} views for TikTok video ${videoId}`);
      } catch (dbError) {
        console.error('Error updating MongoDB:', dbError);
        // Continue with the response even if DB update fails
      }
    }
    
    // If we couldn't find views in the primary location, try statsV2
    if (viewCount === 0 && 
        data.itemInfo && 
        data.itemInfo.itemStruct && 
        data.itemInfo.itemStruct.statsV2 && 
        data.itemInfo.itemStruct.statsV2.playCount) {
      
      viewCount = parseNumericValue(data.itemInfo.itemStruct.statsV2.playCount);
      console.log('Found viewCount in statsV2.playCount:', viewCount);
      
      // Update MongoDB with the new view count from statsV2
      try {
        const mongoose = (await import('mongoose')).default;
        await mongoose.connect(process.env.MONGO_URI);
        
        const Video = mongoose.models.Video || mongoose.model("Video", new mongoose.Schema({
          url: String,
          platform: String,
          viewCount: Number,
          lastUpdated: Date
        }));
        
        await Video.findOneAndUpdate(
          { url: `https://www.tiktok.com/video/${videoId}` },
          { 
            viewCount,
            platform: 'TikTok',
            lastUpdated: new Date()
          },
          { upsert: true }
        );
        
        console.log(`Updated MongoDB with ${viewCount} views from statsV2 for TikTok video ${videoId}`);
      } catch (dbError) {
        console.error('Error updating MongoDB:', dbError);
      }
    }

    console.log(`Found ${viewCount} views for TikTok video ID: ${videoId}`);
    
    return {
      views: viewCount,
      rawData: data
    };
    
  } catch (error) {
    console.error('Error fetching TikTok data from RapidAPI:', error);
    throw new Error(`Failed to fetch TikTok data: ${error.message}`);
  }
}

// Helper function to parse numeric values from various formats
function parseNumericValue(value) {
  if (value === undefined || value === null) return 0;
  
  if (typeof value === 'number') return Math.round(value);
  
  if (typeof value === 'string') {
    // Remove commas and spaces
    const cleanedValue = value.replace(/[,\s]/g, '');
    
    if (cleanedValue.includes('M') || cleanedValue.includes('m')) {
      // Convert millions (3.4M → 3400000)
      return Math.round(parseFloat(cleanedValue.replace(/[Mm]/g, '')) * 1000000);
    } else if (cleanedValue.includes('K') || cleanedValue.includes('k')) {
      // Convert thousands (4.2K → 4200)
      return Math.round(parseFloat(cleanedValue.replace(/[Kk]/g, '')) * 1000);
    } else {
      return parseInt(cleanedValue) || 0;
    }
  }
  
  return 0;
}