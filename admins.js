export const ADMIN_EMAILS = [
  "mrketrlabs@gmail.com",
  "hrdk.biz@gmail.com",
  "realhardik18@gmail.com"
];

// Define cutoff dates for admins with time restrictions
const TIME_RESTRICTED_ADMINS = {
  'contactappwave@gmail.com': new Date('2025-05-12T18:00:00')
};

// Check if an admin has access to a specific influencer
export const hasInfluencerAccess = (email, influencerCreatedAt) => {
  // Regular admins always have access
  if (ADMIN_EMAILS.includes(email)) {
    return true;
  }

  // Time restricted admin check
  if (email === 'contactappwave@gmail.com') {
    const influencerDate = new Date(influencerCreatedAt);
    const cutoffDate = TIME_RESTRICTED_ADMINS[email];
    
    // Allow access only to influencers created before cutoff date
    return influencerDate <= cutoffDate;
  }

  return false;
};

// Keep existing isAdmin function for general permissions
export const isAdmin = (email) => {
  return ADMIN_EMAILS.includes(email) || email === 'contactappwave@gmail.com';
};
