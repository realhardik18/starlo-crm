/**
 * Utility functions for handling platforms and URLs
 */

/**
 * Determine the platform based on a URL
 * @param {string} url - The URL to analyze
 * @returns {string} - The platform name (YouTube, Instagram, TikTok) or Unknown
 */
export function getPlatformFromUrl(url) {
  if (!url) return 'Unknown';
  
  const lowerCaseUrl = url.toLowerCase();
  
  if (lowerCaseUrl.includes('tiktok.com') || lowerCaseUrl.includes('vm.tiktok')) {
    return 'TikTok';
  } else if (lowerCaseUrl.includes('instagram.com') || lowerCaseUrl.includes('ig.me')) {
    return 'Instagram';
  } else if (lowerCaseUrl.includes('youtube.com') || lowerCaseUrl.includes('youtu.be')) {
    return 'YouTube';
  }
  
  return 'Unknown';
}

/**
 * Get the API route for fetching views based on the platform
 * @param {string} platform - The platform name
 * @returns {string} - The API route path
 */
export function getApiRouteForPlatform(platform) {
  if (!platform) return null;
  
  const platformLower = platform.toLowerCase();
  
  if (platformLower === 'tiktok') {
    return '/api/fetchViewsTT';
  } else if (platformLower === 'instagram') {
    return '/api/fetchViewsIG';
  } else if (platformLower === 'youtube') {
    return '/api/fetchViewsYT';
  }
  
  return null;
}

/**
 * Refresh view count for a specific URL
 * @param {string} url - The URL to refresh views for
 * @param {string} influencerId - Optional ID of the influencer who owns the video
 * @returns {Promise<Object>} - Response containing view count data or error
 */
export async function refreshViewCount(url, influencerId) {
  if (!url || !influencerId) {
    console.error('Both URL and influencerId are required for refreshViewCount');
    return null;
  }
  
  try {
    const platform = getPlatformFromUrl(url);
    const apiRoute = getApiRouteForPlatform(platform);
    
    if (!apiRoute) {
      console.warn(`Unknown platform ${platform} for URL: ${url}`);
      return null;
    }
    
    // First, get the view count from the platform-specific API
    const fetchUrl = `${apiRoute}?url=${encodeURIComponent(url)}`;
    const response = await fetch(fetchUrl);
    
    if (!response.ok) {
      console.error(`Error fetching view count: ${response.status} ${response.statusText}`);
      return null;
    }
    
    const data = await response.json();
    
    if (!data.success) {
      console.error(`API returned error for ${url}: ${data.error}`);
      return null;
    }
    
    const viewCount = data.data.views;
    console.log(`Fetched ${viewCount} views for ${url}`);
    
    // Now update the influencer's video with the new view count
    const updateResponse = await fetch('/api/editLinks', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        influencerId: influencerId,
        url: url,
        viewCount: viewCount
      }),
    });
    
    if (!updateResponse.ok) {
      console.error(`Error updating view count: ${updateResponse.status} ${updateResponse.statusText}`);
      return null;
    }
    
    const updateData = await updateResponse.json();
    
    if (!updateData.success) {
      console.error(`API returned error when updating view count: ${updateData.error}`);
      return null;
    }
    
    return {
      url,
      viewCount,
      platform
    };
  } catch (error) {
    console.error(`Error in refreshViewCount for ${url}:`, error);
    return null;
  }
}

/**
 * Check if a URL matches valid platform patterns
 * @param {string} url - The URL to validate
 * @returns {boolean} - Whether the URL is valid for any supported platform
 */
export const isValidPlatformUrl = (url) => {
  if (!url) return false;
  
  const VALID_URL_PATTERNS = [
    // TikTok patterns
    /^https:\/\/www\.tiktok\.com\/.+/i,
    /^https:\/\/vm\.tiktok\.com\/.+/i,
    /^https:\/\/m\.tiktok\.com\/.+/i,
    
    // Instagram patterns
    /^https:\/\/www\.instagram\.com\/.+/i,
    /^https:\/\/instagram\.com\/.+/i,
    /^https:\/\/www\.instagram\.com\/reel\/.+/i,
    /^https:\/\/www\.instagram\.com\/p\/.+/i,
    
    // YouTube patterns
    /^https:\/\/www\.youtube\.com\/.+/i,
    /^https:\/\/youtu\.be\/.+/i,
    /^https:\/\/youtube\.com\/.+/i
  ];
  
  return VALID_URL_PATTERNS.some(pattern => pattern.test(url));
}

/**
 * Normalize URL to ensure consistency
 * @param {string} url - The URL to normalize
 * @returns {string} - The normalized URL
 */
export function normalizeUrl(url) {
  if (!url) return '';
  
  // Remove query parameters and trailing slashes
  let normalizedUrl = url.split('?')[0].replace(/\/+$/, '');
  
  // Ensure URL has protocol
  if (!normalizedUrl.startsWith('http')) {
    normalizedUrl = 'https://' + normalizedUrl;
  }
  
  return normalizedUrl;
}
