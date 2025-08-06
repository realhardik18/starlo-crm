"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { 
  ChevronLeft, Mail, Calendar, User, Users, 
  ExternalLink, DollarSign, BarChart, Clock,
  Link as LinkIcon, Award, Info
} from 'lucide-react';

export default function InfluencerPage({ params }) {
  const { id } = params;
  const [influencer, setInfluencer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const fetchInfluencer = async () => {
      if (!id) return;
      
      try {
        const response = await fetch(`/api/influencers/${id}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch influencer data');
        }
        
        const data = await response.json();
        setInfluencer(data.data);
      } catch (err) {
        console.error('Error fetching influencer:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchInfluencer();
  }, [id]);

  if (loading) return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-primary"></div>
    </div>
  );

  if (error) return (
    <div className="p-8 max-w-4xl mx-auto min-h-screen flex flex-col justify-center">
      <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-6 mb-6 rounded-md shadow-sm">
        <h3 className="text-lg font-medium mb-2">Error Occurred</h3>
        <p>{error}</p>
      </div>
      <Button 
        onClick={() => router.push('/dashboard')}
        className="flex items-center gap-2 w-fit"
      >
        <ChevronLeft size={16} />
        Back to Dashboard
      </Button>
    </div>
  );

  if (!influencer) return (
    <div className="p-8 max-w-4xl mx-auto min-h-screen flex flex-col justify-center">
      <div className="bg-amber-50 border-l-4 border-amber-500 text-amber-700 p-6 mb-6 rounded-md shadow-sm">
        <h3 className="text-lg font-medium mb-2">Influencer Not Found</h3>
        <p>The requested influencer could not be located.</p>
      </div>
      <Button 
        onClick={() => router.push('/dashboard')}
        className="flex items-center gap-2 w-fit"
      >
        <ChevronLeft size={16} />
        Back to Dashboard
      </Button>
    </div>
  );
  
  // Function to get stage color
  const getStageColor = (stage) => {
    const stageColors = {
      'lead': 'bg-purple-100 text-purple-800',
      'contacted': 'bg-blue-100 text-blue-800',
      'negotiating': 'bg-amber-100 text-amber-800',
      'deal-signed': 'bg-emerald-100 text-emerald-800',
      'active': 'bg-green-100 text-green-800',
      'completed': 'bg-gray-100 text-gray-800',
      'lost': 'bg-red-100 text-red-800'
    };
    
    return stageColors[stage] || 'bg-blue-100 text-blue-800';
  };

  // Add a utility function to calculate payments based on deal type
  const calculatePayment = (deal, views) => {
    if (!deal) return 0;
    
    if (deal.dealType === 'per-view') {
      const amountPerView = parseFloat(deal.amountPerView) || 0;
      const viewThreshold = parseInt(deal.viewThreshold) || 0;
      const maxAmount = parseFloat(deal.maxAmount) || 0;
      const eligibleViews = Math.max(0, views - viewThreshold);
      
      let payment = eligibleViews * amountPerView;
      if (maxAmount > 0 && payment > maxAmount) {
        payment = maxAmount;
      }
      return payment;
    }
    
    // For fixed deals, return the amount
    return parseFloat(deal.amount) || 0;
  };

  return (
    <div className="flex min-h-screen bg-gray-50">      
      <div className="flex-1 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                <span>Influencer Profile</span>
              </div>
              <h1 className="text-3xl font-bold text-gray-800 flex flex-wrap items-center gap-3">
                {influencer.name}
                <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium capitalize ${getStageColor(influencer.current_stage)}`}>
                  {influencer.current_stage.replace('-', ' ')}
                </span>
              </h1>
            </div>
            
            <div>
              <Button 
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => router.back()}
              >
                <ChevronLeft size={16} />
                Back
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Basic Information Card */}
            <div className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-100">
              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-16 flex items-end px-6 py-2">
                <h2 className="text-lg font-semibold text-white">Basic Information</h2>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Mail className="text-blue-500 mt-0.5" size={18} />
                    <div>
                      <p className="text-sm text-gray-500">Email</p>
                      <p className="font-medium">{influencer.email || 'Not provided'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <User className="text-blue-500 mt-0.5" size={18} />
                    <div>
                      <p className="text-sm text-gray-500">Added By</p>
                      <p className="font-medium">{influencer.added_by}</p>
                      <p className="text-xs text-gray-500">{influencer.added_by_email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <BarChart className="text-blue-500 mt-0.5" size={18} />
                    <div>
                      <p className="text-sm text-gray-500">Estimated Views</p>
                      <p className="font-medium">{new Intl.NumberFormat().format(influencer.estimatedViews || 0)}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <Calendar className="text-blue-500 mt-0.5" size={18} />
                    <div>
                      <p className="text-sm text-gray-500">Added On</p>
                      <p className="font-medium">{new Date(influencer.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Platforms Card */}
            <div className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-100">
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-16 flex items-end px-6 py-2">
                <h2 className="text-lg font-semibold text-white">Platforms</h2>
              </div>
              <div className="p-6">
                <div className="flex flex-wrap gap-2 mb-6">
                  {influencer.platforms && influencer.platforms.map((platform, index) => {
                    const getIcon = (platform) => {
                      switch (platform.toLowerCase()) {
                        case 'youtube': return '🎬';
                        case 'instagram': return '📸';
                        case 'tiktok': return '🎵';
                        case 'twitter': return '🐦';
                        case 'facebook': return '👍';
                        case 'twitch': return '🎮';
                        default: return '🌐';
                      }
                    };

                    return (
                      <span key={index} className="px-3 py-2 bg-purple-50 text-purple-800 rounded-lg flex items-center gap-2 border border-purple-100">
                        <span className="text-lg">{getIcon(platform)}</span>
                        <span className="capitalize">{platform}</span>
                      </span>
                    );
                  })}
                  {(!influencer.platforms || influencer.platforms.length === 0) && (
                    <p className="text-gray-500">No platforms specified</p>
                  )}
                </div>

                {/* Platform Links */}
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <ExternalLink size={16} />
                  Platform Links
                </h3>
                {influencer.platformLinks && influencer.platformLinks.length > 0 ? (
                  <div className="space-y-3 mb-6">
                    {influencer.platformLinks.map((link, index) => {
                      const getPlatformIcon = (platform) => {
                        switch (platform?.toLowerCase()) {
                          case 'youtube': return '🎬';
                          case 'instagram': return '📸';
                          case 'tiktok': return '🎵';
                          case 'twitter': return '🐦';
                          case 'facebook': return '👍';
                          case 'twitch': return '🎮';
                          default: return '🌐';
                        }
                      };
                      
                      return (
                        <div key={index} className="flex items-center p-2.5 bg-gray-50 rounded-lg border border-gray-100 hover:bg-gray-100 transition-colors">
                          <div className="bg-white p-1.5 rounded-md shadow-sm mr-3">
                            <span className="text-lg">{getPlatformIcon(link.platform)}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-500 capitalize">{link.platform || 'Website'}</p>
                            <a href={link.url} 
                               target="_blank" 
                               rel="noopener noreferrer" 
                               className="text-blue-600 hover:underline text-sm truncate block">
                              {link.url}
                            </a>
                          </div>
                          <div className="ml-2">
                            <a href={link.url} 
                               target="_blank" 
                               rel="noopener noreferrer" 
                               className="p-1.5 rounded-full hover:bg-gray-200 transition-colors inline-flex">
                              <ExternalLink size={16} className="text-gray-500" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mb-6 p-4 bg-gray-50 text-center rounded-lg text-gray-500 border border-dashed border-gray-200">
                    <p>No platform links available</p>
                  </div>
                )}

                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <Users size={16} />
                  Contact Methods
                </h3>
                {influencer.contactMethods && influencer.contactMethods.length > 0 ? (
                  <div className="space-y-3">
                    {influencer.contactMethods.map((contact, index) => (
                      <div key={index} className="flex items-center p-2 bg-gray-50 rounded-lg">
                        <div className="bg-white p-1.5 rounded-md shadow-sm mr-3">
                          {contact.type === 'email' && <Mail size={14} className="text-blue-500" />}
                          {contact.type === 'phone' && <span>📱</span>}
                          {contact.type === 'instagram' && <span>📸</span>}
                          {contact.type === 'twitter' && <span>🐦</span>}
                          {(!contact.type || ['email', 'phone', 'instagram', 'twitter'].indexOf(contact.type) === -1) && <span>💬</span>}
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 capitalize">{contact.type}</p>
                          <p className="text-sm">{contact.value || 'Not provided'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 bg-gray-50 p-3 rounded-lg text-center">No contact methods added</p>
                )}
              </div>
            </div>

            {/* Deal Summary Card */}
            <div className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-100">
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 h-16 flex items-end px-6 py-2">
                <h2 className="text-lg font-semibold text-white">Deal Summary</h2>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                    <p className="text-xs text-green-700 mb-1">Total Videos</p>
                    <p className="text-2xl font-bold text-green-800">
                      {influencer.dealStructure?.reduce((sum, deal) => sum + (parseInt(deal.totalVideos) || 0), 0) || 0}
                    </p>
                  </div>
                  
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                    <p className="text-xs text-blue-700 mb-1">Total Amount</p>
                    <p className="text-2xl font-bold text-blue-800">
                      ${influencer.dealStructure?.reduce((sum, deal) => sum + (parseInt(deal.amount) || 0), 0) || 0}
                    </p>
                  </div>
                </div>
                
                {/* Cost Per Thousand Views (CPTV) Card */}
                {(() => {
                  // Calculate total spent
                  const totalSpent = influencer.dealStructure?.reduce((sum, deal) => sum + (parseInt(deal.amount) || 0), 0) || 0;
                  
                  // Calculate total views from all promo links
                  const totalViews = influencer.promoLinks?.reduce((sum, link) => sum + (parseInt(link.viewCount) || 0), 0) || 0;
                  
                  // Calculate CPTV only if we have both views and spent amount
                  const cptv = totalViews > 0 ? (totalSpent / totalViews) * 1000 : 0;
                  
                  // Determine color based on CPTV value
                  let cptvColorClass = "text-green-600";
                  if (cptv >= 10) {
                    cptvColorClass = "text-orange-600";
                  } else if (cptv >= 5) {
                    cptvColorClass = "text-blue-600";
                  }
                  
                  return totalViews > 0 ? (
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 mb-6">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-700 mb-1">Cost Per Thousand Views</p>
                        <span className="text-xs bg-gray-200 px-2 py-1 rounded text-gray-800">CPTV</span>
                      </div>
                      <p className={`text-2xl font-bold ${cptvColorClass}`}>
                        ${cptv.toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Based on {new Intl.NumberFormat().format(totalViews)} total views
                      </p>
                    </div>
                  ) : null;
                })()}
                
                <h3 className="text-base font-semibold flex items-center gap-2 mb-3">
                  <Clock size={16} />
                  Latest Activity
                </h3>
                
                {influencer.history && influencer.history.length > 0 ? (
                  <div className="space-y-2">
                    {influencer.history.slice(0, 3).map((item, index) => (
                      <div key={index} className="p-2 bg-gray-50 rounded-lg border border-gray-100 text-sm">
                        <div className="flex justify-between items-center">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${getStageColor(item.stage)}`}>
                            {item.stage}
                          </span>
                          <span className="text-xs text-gray-500">{new Date(item.date).toLocaleDateString()}</span>
                        </div>
                        <div className="mt-1 text-xs text-gray-500">
                          By: {item.action_owner}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 bg-gray-50 p-3 rounded-lg text-center">No history available</p>
                )}
              </div>
            </div>
          </div>

          {/* Promotional Links Section */}
          <div className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-100 mb-6">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <LinkIcon size={18} /> 
                Promotional Links
              </h2>
            </div>
            
            {influencer.promoLinks && influencer.promoLinks.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Platform</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">URL</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">View Count</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Added Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CPV</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {influencer.promoLinks.map((link, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap capitalize">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{link.platform === 'youtube' ? '🎬' : link.platform === 'instagram' ? '📸' : '🌐'}</span>
                            {link.platform || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline flex items-center gap-1">
                            {link.url.substring(0, 30)}{link.url.length > 30 ? '...' : ''}
                            <ExternalLink size={14} />
                          </a>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap font-medium">{new Intl.NumberFormat().format(link.viewCount)}</td>
                        <td className="px-6 py-4 whitespace-nowrap">{new Date(link.addedAt).toLocaleDateString()}</td>
                        <td className="px-6 py-4 whitespace-nowrap font-medium text-green-700">${link.costPerThousandViews || '0'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500">
                <div className="inline-block p-3 rounded-full bg-gray-100 mb-3">
                  <LinkIcon size={24} className="text-gray-400" />
                </div>
                <p>No promotional links available</p>
              </div>
            )}
          </div>

          {/* Deal Structure Section */}
          <div className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-100 mb-6">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <DollarSign size={18} />
                Deal Structure
              </h2>
            </div>
            
            {influencer.dealStructure && influencer.dealStructure.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Videos</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {influencer.dealStructure.map((deal, index) => {
                      // Calculate actual views for this deal
                      const dealViews = (influencer.promoLinks || [])
                        .filter(link => link.dealIndex === index)
                        .reduce((sum, link) => sum + (link.viewCount || 0), 0);
                      
                      // Calculate payment based on deal type
                      const payment = deal.dealType === 'per-view' 
                        ? calculatePayment(deal, dealViews)
                        : (parseFloat(deal.amount) || 0);
                        
                      return (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap capitalize">
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              deal.dealType === 'per-view' 
                                ? 'bg-purple-100 text-purple-800' 
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {deal.dealType || 'fixed'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap font-medium text-green-700">
                            {deal.dealType === 'per-view' ? (
                              <div className="flex flex-col">
                                <span>${payment.toFixed(2)}</span>
                                <span className="text-xs text-gray-500">
                                  ${deal.amountPerView || '0'}/view 
                                  {deal.viewThreshold ? ` (${deal.viewThreshold}+ views)` : ''}
                                  {deal.maxAmount ? ` (max $${deal.maxAmount})` : ''}
                                </span>
                              </div>
                            ) : (
                              `$${deal.amount || '0'}`
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap font-medium">{deal.totalVideos || '0'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">{new Date(deal.date).toLocaleDateString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500">
                <div className="inline-block p-3 rounded-full bg-gray-100 mb-3">
                  <DollarSign size={24} className="text-gray-400" />
                </div>
                <p>No deal structure available</p>
              </div>
            )}
          </div>

          {/* History Section */}
          <div id="history-section" className="bg-white shadow-sm rounded-xl overflow-hidden border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Clock size={18} />
                History
              </h2>
            </div>
            
            <div className="relative">
              {influencer.history && influencer.history.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stage</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action Owner</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {influencer.history.map((item, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStageColor(item.stage)}`}>
                              {item.stage}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">{new Date(item.date).toLocaleString()}</td>
                          <td className="px-6 py-4 whitespace-nowrap">{item.action_owner}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500">
                  <div className="inline-block p-3 rounded-full bg-gray-100 mb-3">
                    <Clock size={24} className="text-gray-400" />
                  </div>
                  <p>No history available</p>
                </div>
              )}
              
              {influencer.history && influencer.history.length > 5 && (
                <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white pointer-events-none"></div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
