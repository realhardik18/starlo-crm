'use client';
import { useState, useEffect } from "react";
import Link from "next/link";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Sidenav from "@/components/Sidenav";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2 } from "lucide-react";
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useUser } from "@clerk/nextjs"; // Add this import
import { ADMIN_EMAILS, isAdmin as isAdminFn } from "../../../admins";

// Fix the calculateViewBasedPayment function to properly return number values
const calculateViewBasedPayment = (deal, views) => {
    if (!deal || deal.dealType !== 'per-view' || !deal.amountPerView) {
        return 0;
    }
    
    // Ensure amountPerView is a number
    const amountPerView = parseFloat(deal.amountPerView) || 0;
    const viewThreshold = parseInt(deal.viewThreshold) || 0;
    const maxAmount = parseFloat(deal.maxAmount) || 0;
    
    // Get views that count toward payment
    const eligibleViews = Math.max(0, views - viewThreshold);
    
    // Calculate the payment
    let payment = eligibleViews * amountPerView;
    
    // Apply maximum cap if specified and greater than zero
    if (maxAmount > 0 && payment > maxAmount) {
        payment = maxAmount;
    }
    
    return payment;
};

export default function Completed() {
    const { user } = useUser(); // Add this
    const [isAdmin, setIsAdmin] = useState(null); // Change initial value to null
    const [completedInfluencers, setCompletedInfluencers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasFetched, setHasFetched] = useState(false); // Add this state
    const [sortBy, setSortBy] = useState("oldest");
    const [selectedInfluencer, setSelectedInfluencer] = useState(null);
    const [editedData, setEditedData] = useState({});
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDealsAndLinksDialogOpen, setIsDealsAndLinksDialogOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [viewsFilter, setViewsFilter] = useState("");
    const [dateFilter, setDateFilter] = useState("");
    const [showRemoveDialog, setShowRemoveDialog] = useState(false);
    const [newLink, setNewLink] = useState("");
    const [linkError, setLinkError] = useState("");
    const [viewsData, setViewsData] = useState({});
    const [lastViewUpdate, setLastViewUpdate] = useState(null);
    const [isUpdatingViews, setIsUpdatingViews] = useState(false);
    const [selectedDealIndex, setSelectedDealIndex] = useState(0);

    const VALID_STAGES = [
        'active-deals',
        'completed',
        'negotiation',
        'outreach',
        'onboarding',
    ];

    const VALID_PLATFORMS = ['youtube', 'tiktok', 'instagram'];

    useEffect(() => {
        if (user) {
            setIsAdmin(isAdminFn(user.primaryEmailAddress?.emailAddress));
        }
    }, [user]);

    useEffect(() => {
        if (user && (isAdmin !== null)) {
            setLoading(true); // ensure loading is true before fetching
            fetchCompletedInfluencers();
        }
        // eslint-disable-next-line
    }, [isAdmin, user]);

    useEffect(() => {
        if (completedInfluencers.length > 0 && !loading) {
            // Sort by oldest by default
            sortInfluencers("oldest");
        }
    }, [loading]);

    // Fetch influencers and their promoLinks (with viewCount) from MongoDB
    const fetchCompletedInfluencers = async () => {
        setLoading(true); // always set loading true at start
        try {
            const response = await fetch('/api/influencers');
            const result = await response.json();
            if (result.success) {
                let filteredInfluencers = result.data.filter(
                    (influencer) => influencer.current_stage === "completed"
                );
                // Only filter for non-admins
                if (!isAdmin && user) {
                    filteredInfluencers = filteredInfluencers.filter(
                        (influencer) =>
                            influencer.added_by_email === user.primaryEmailAddress?.emailAddress
                    );
                }
                setCompletedInfluencers(filteredInfluencers);

                // Build viewsData from promoLinks in MongoDB
                const viewsMap = {};
                filteredInfluencers.forEach(influencer => {
                    let totalViews = 0;
                    const videos = [];
                    (influencer.promoLinks || []).forEach(link => {
                        totalViews += link.viewCount || 0;
                        videos.push({
                            url: link.url,
                            viewCount: link.viewCount || 0,
                            platform: link.platform || getPlatformFromUrl(link.url),
                            lastUpdated: link.lastUpdated || new Date()
                        });
                    });
                    viewsMap[influencer._id] = { totalViews, videos };
                });
                setViewsData(viewsMap);
                setLastViewUpdate(new Date());
            }
        } catch (error) {
            toast.error("Failed to fetch influencers");
        } finally {
            setLoading(false); // only set loading false after data is set
            setHasFetched(true); // Mark that we've completed fetching
        }
    };

    // Add this helper function to find most recent update
    const getMostRecentUpdate = (viewsMap) => {
        let mostRecent = null;
        
        Object.values(viewsMap).forEach(data => {
            if (data.videos && data.videos.length > 0) {
                data.videos.forEach(video => {
                    if (video.lastUpdated) {
                        const updateDate = new Date(video.lastUpdated);
                        if (!mostRecent || updateDate > mostRecent) {
                            mostRecent = updateDate;
                        }
                    }
                });
            }
        });
        
        return mostRecent;
    };

    const sortInfluencers = (key) => {
        let sorted = [...completedInfluencers];
        
        if (key === "name") {
            sorted.sort((a, b) => a.name.localeCompare(b.name));
        } else if (key === "oldest") {
            sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        } else if (key === "newest") {
            sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        } else if (key === "views") {
            // Sort by view count (highest first)
            sorted.sort((a, b) => {
                const aViews = viewsData[a._id]?.totalViews || 0;
                const bViews = viewsData[b._id]?.totalViews || 0;
                return bViews - aViews;
            });
        } else if (key === "cpm") {
            // Sort by CPM (lowest first, better CPM)
            sorted.sort((a, b) => {
                // Calculate CPM for each influencer
                const aViews = viewsData[a._id]?.totalViews || 0;
                const bViews = viewsData[b._id]?.totalViews || 0;
                
                // Calculate total spent for each influencer
                let aTotalSpent = 0;
                if (a.dealStructure) {
                    if (Array.isArray(a.dealStructure)) {
                        aTotalSpent = a.dealStructure.reduce(
                            (sum, deal) => sum + (parseInt(deal.amount) || 0), 0
                        );
                    } else {
                        aTotalSpent = parseInt(a.dealStructure.amount) || 0;
                    }
                }
                
                let bTotalSpent = 0;
                if (b.dealStructure) {
                    if (Array.isArray(b.dealStructure)) {
                        bTotalSpent = b.dealStructure.reduce(
                            (sum, deal) => sum + (parseInt(deal.amount) || 0), 0
                        );
                    } else {
                        bTotalSpent = parseInt(b.dealStructure.amount) || 0;
                    }
                }
                
                // Calculate CPM (avoid division by zero)
                const aCPM = aViews > 0 ? (aTotalSpent / aViews) * 1000 : Infinity;
                const bCPM = bViews > 0 ? (bTotalSpent / bViews) * 1000 : Infinity;
                
                return aCPM - bCPM; // Sort by lowest CPM first (better performance)
            });
        }
        
        setCompletedInfluencers(sorted);
        setSortBy(key);
    };

    const handleEditClick = (influencer) => {
        setSelectedInfluencer(influencer);
        setEditedData({ ...influencer });
        setIsDialogOpen(true);
    };

    const handleEditDealsAndLinksClick = (influencer) => {
        setSelectedInfluencer(influencer);
        setEditedData({
            ...influencer,
            dealStructure: Array.isArray(influencer.dealStructure) 
                ? influencer.dealStructure 
                : influencer.dealStructure ? [influencer.dealStructure] : [],
            promoLinks: Array.isArray(influencer.promoLinks) 
                ? influencer.promoLinks 
                : []
        });
        
        // Default to first deal if it exists
        setSelectedDealIndex(0);
        setIsDealsAndLinksDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setSelectedInfluencer(null);
        setEditedData({});
        setIsDialogOpen(false);
        setNewLink("");
        setLinkError("");
    };

    const handleCloseDealsAndLinksDialog = () => {
        setSelectedInfluencer(null);
        setEditedData({});
        setIsDealsAndLinksDialogOpen(false);
        setNewLink("");
        setLinkError("");
    };

    const handleSaveChanges = async () => {
        try {
            // Make sure we have a valid current_stage
            if (!editedData.current_stage) {
                toast.error("Please select a valid stage");
                return;
            }

            console.log("Saving changes with stage:", editedData.current_stage);

            const response = await fetch(`/api/influencers`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    _id: editedData._id,
                    current_stage: editedData.current_stage, // Explicitly include current_stage
                    added_by_email: editedData.added_by_email,
                    ...editedData
                }),
            });

            const result = await response.json();

            if (result.success) {
                if (editedData.current_stage !== "completed") {
                    // If stage changed to something else, remove from this list
                    setCompletedInfluencers(prevInfluencers => 
                        prevInfluencers.filter(inf => inf._id !== editedData._id)
                    );
                    toast.success(`Influencer moved to ${editedData.current_stage} stage`);
                } else {
                    // Just update the influencer in the list
                    setCompletedInfluencers(prevInfluencers => 
                        prevInfluencers.map(inf => inf._id === editedData._id ? result.data : inf)
                    );
                    toast.success("Influencer updated successfully");
                }
                handleCloseDialog();
            } else {
                throw new Error(result.error || 'Failed to update');
            }
        } catch (error) {
            console.error('Error updating influencer:', error);
            toast.error(error.message);
        }
    };

    const handleSaveDealsAndLinks = async () => {
        setIsUpdatingViews(true);
        try {
            // Format the deal structure with proper type handling
            const formattedDealStructure = (editedData.dealStructure || []).map(deal => {
                // Create a properly formatted deal object based on deal type
                const dealData = {
                    dealType: deal.dealType || 'fixed',
                    date: deal.date || new Date()
                };

                // Add appropriate fields based on deal type
                if (deal.dealType === 'per-view') {
                    if (deal.amountPerView) dealData.amountPerView = Number(deal.amountPerView);
                    if (deal.viewThreshold) dealData.viewThreshold = Number(deal.viewThreshold);
                    if (deal.maxAmount) dealData.maxAmount = Number(deal.maxAmount);
                    if (deal.totalVideos) dealData.totalVideos = Number(deal.totalVideos);
                    if (deal.clicksPerThousand) dealData.clicksPerThousand = Number(deal.clicksPerThousand);
                } else {
                    // Fixed deal
                    if (deal.amount) dealData.amount = Number(deal.amount);
                    if (deal.totalVideos) dealData.totalVideos = Number(deal.totalVideos);
                    if (deal.clicksPerThousand) dealData.clicksPerThousand = Number(deal.clicksPerThousand);
                }

                return dealData;
            }).filter(deal => deal.dealType === 'fixed' ? 
                      (deal.amount || deal.totalVideos) : 
                      (deal.amountPerView || deal.viewThreshold || deal.maxAmount)); // Filter out empty deals

            // Prepare promo links
            const promoLinksToSave = Array.isArray(editedData.promoLinks) ? editedData.promoLinks.map(link => ({
                url: link.url,
                viewCount: link.viewCount || 0,
                platform: link.platform || getPlatformFromUrl(link.url),
                addedAt: link.addedAt || new Date(),
                lastUpdated: link.lastUpdated || new Date(),
                dealIndex: link.dealIndex !== undefined ? link.dealIndex : 0
            })) : [];

            const response = await fetch('/api/editLinks', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    influencerId: editedData._id,
                    dealStructure: formattedDealStructure,
                    promoLinks: promoLinksToSave,
                }),
            });

            const result = await response.json();
            
            if (result.success) {
                // Update local state
                setCompletedInfluencers(prevInfluencers => 
                    prevInfluencers.map(inf => 
                        inf._id === editedData._id ? {
                            ...inf,
                            dealStructure: formattedDealStructure,
                            promoLinks: result.data.promoLinks
                        } : inf
                    )
                );

                // Update views data
                setViewsData(prev => {
                    const totalViews = result.data.promoLinks.reduce(
                        (sum, link) => sum + (link.viewCount || 0), 0
                    );
                    
                    return {
                        ...prev,
                        [editedData._id]: {
                            totalViews,
                            videos: result.data.promoLinks.map(link => ({
                                url: link.url,
                                viewCount: link.viewCount || 0,
                                platform: link.platform || getPlatformFromUrl(link.url),
                                lastUpdated: link.lastUpdated || new Date()
                            }))
                        }
                    };
                });

                setIsDealsAndLinksDialogOpen(false);
                toast.success("Deals and links updated successfully");
            } else {
                throw new Error(result.error || 'Failed to update');
            }
        } catch (error) {
            console.error('Error updating deals and links:', error);
            toast.error(error.message);
        } finally {
            setIsUpdatingViews(false);
        }
    };

    // Function to check if the URL is valid
    const isValidUrl = (string) => {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    };

    // Function to determine platform from URL - keep for categorization
    const getPlatformFromUrl = (url) => {
        if (url.includes('tiktok.com')) return 'TikTok';
        if (url.includes('instagram.com')) return 'Instagram';
        if (url.includes('youtube.com') || url.includes('youtu.be')) return 'YouTube';
        if (url.includes('facebook.com')) return 'Facebook';
        if (url.includes('twitter.com')) return 'Twitter';
        if (url.includes('twitch.tv')) return 'Twitch';
        return 'Other';
    };

    const handleAddPromoLink = () => {
        // Basic URL validation
        if (!newLink || !newLink.trim()) {
            setLinkError("Please enter a URL");
            return;
        }

        let url = newLink.trim();
        // Add https:// if missing
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'https://' + url;
        }

        try {
            // Validate URL format
            if (!isValidUrl(url)) {
                setLinkError("Please enter a valid URL");
                return;
            }
            
            // Check for duplicates
            if (editedData.promoLinks && editedData.promoLinks.some(link => link.url === url)) {
                setLinkError("This link has already been added to this influencer");
                return;
            }
            
            // Determine platform from URL for categorization
            const platform = getPlatformFromUrl(url);
            const now = new Date();
            
            const updatedLinks = [...(editedData.promoLinks || []), {
                url,
                platform,
                viewCount: 0,
                addedAt: now,
                lastUpdated: now
            }];
            
            setEditedData({
                ...editedData,
                promoLinks: updatedLinks
            });
            
            setNewLink("");
            setLinkError("");
        } catch (e) {
            setLinkError("Please enter a valid URL");
            console.error("Error adding link:", e);
        }
    };

    const handleRemovePromoLink = (index) => {
        const updatedLinks = [...(editedData.promoLinks || [])];
        updatedLinks.splice(index, 1);
        
        setEditedData({
            ...editedData,
            promoLinks: updatedLinks
        });
    };

    const handleRemoveInfluencer = async () => {
        try {
            const response = await fetch(`/api/influencers`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    _id: editedData._id,
                    ...editedData,
                    current_stage: "removed",
                }),
            });

            const result = await response.json();
            if (result.success) {
                const updatedInfluencers = completedInfluencers.map(inf =>
                    inf._id === editedData._id ? result.data : inf
                );
                setCompletedInfluencers(updatedInfluencers);
                handleCloseDialog();
                setShowRemoveDialog(false);
                toast.success("Influencer removed successfully");
            }
        } catch (error) {
            console.error('Error removing influencer:', error);
            toast.error(error.message);
        }
    };

    // Add getDateFilterRange function
    const getDateFilterRange = () => {
        const today = new Date();
        const ranges = {
            "last7days": new Date(today.setDate(today.getDate() - 7)),
            "last30days": new Date(today.setDate(today.getDate() - 23)), // 7 + 23 = 30
            "last90days": new Date(today.setDate(today.getDate() - 60))  // 30 + 60 = 90
        };
        return ranges[dateFilter] || null;
    };

    // Add formatDate function if it doesn't exist
    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    // Function to fetch video views
    const fetchVideoViews = async (forceUpdate = false) => {
        try {
            const response = await fetch(`/api/updateVideoViews${forceUpdate ? '?forceUpdate=true' : ''}`);
            const result = await response.json();
            
            if (result.success) {
                // Create a map of influencer ID to view data for quick lookup
                const viewsMap = {};
                
                result.data.influencers.forEach(influencer => {
                    viewsMap[influencer.influencerId] = {
                        totalViews: influencer.totalViews,
                        videos: influencer.videos
                    };
                });
                
                setViewsData(viewsMap);
                setLastViewUpdate(new Date());
            }
        } catch (error) {
            console.error('Error fetching video views:', error);
        }
    };

    // When updating views, always re-fetch from MongoDB after update
    const handleRefreshViews = async () => {
        setIsUpdatingViews(true);
        try {
            const response = await fetch('/api/updateVideoViews?forceUpdate=true');
            const result = await response.json();
            
            if (result.success) {
                await fetchCompletedInfluencers();
                toast.success("View counts updated successfully");
            } else {
                throw new Error(result.error || "Failed to update view counts");
            }
        } catch (error) {
            toast.error("Failed to update view counts");
        } finally {
            setIsUpdatingViews(false);
        }
    };

    // Add formatLastUpdated function
    const formatLastUpdated = (date) => {
        if (!date) return "never";
        
        const now = new Date();
        const diffMs = now - new Date(date);
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        
        if (diffMins < 1) return "just now";
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        
        return new Date(date).toLocaleDateString();
    };

    const filteredInfluencers = completedInfluencers.filter(influencer => {
        const searchLower = searchQuery.toLowerCase();
        const matchesSearch = influencer.name?.toLowerCase().includes(searchLower) ||
            influencer.email?.toLowerCase().includes(searchLower) ||
            influencer.platforms?.some(platform => 
                platform.toLowerCase().includes(searchLower)
            );
            
        // Get actual view count from viewsData
        const viewData = viewsData[influencer._id] || { totalViews: 0 };
        const actualViews = viewData.totalViews || 0;
        
        const matchesViews = !viewsFilter || 
            (viewsFilter === "lt10k" && actualViews < 10000) ||
            (viewsFilter === "10k-100k" && actualViews >= 10000 && actualViews < 100000) ||
            (viewsFilter === "gt100k" && actualViews >= 100000);
        
        let matchesDate = true;
        if (dateFilter) {
            const dateRange = getDateFilterRange();
            if (dateRange) {
                const createdAt = new Date(influencer.createdAt);
                matchesDate = createdAt >= dateRange;
            }
        }
            
        return matchesSearch && matchesViews && matchesDate;
    });

    const renderInfluencerRow = (influencer) => {
        // Get view count and promo links for this influencer
        const promoLinks = influencer.promoLinks || [];
        // Calculate the actual view count from the promoLinks
        const totalViews = viewsData[influencer._id]?.totalViews || 0;

        // Calculate total views per deal if using view-based payment
        const viewsByDeal = {};
        if (influencer.promoLinks && influencer.promoLinks.length > 0) {
            influencer.promoLinks.forEach(link => {
                const dealIndex = link.dealIndex || 0;
                viewsByDeal[dealIndex] = (viewsByDeal[dealIndex] || 0) + (link.viewCount || 0);
            });
        }

        // Calculate total payment/spent across all deals
        let totalSpent = 0;
        if (influencer.dealStructure) {
            if (Array.isArray(influencer.dealStructure)) {
                totalSpent = influencer.dealStructure.reduce((sum, deal, index) => {
                    if (deal.dealType === 'per-view') {
                        return sum + calculateViewBasedPayment(deal, viewsByDeal[index] || 0);
                    } else {
                        return sum + (parseInt(deal.amount) || 0);
                    }
                }, 0);
            } else {
                // Legacy support for single deal structure
                if (influencer.dealStructure.dealType === 'per-view') {
                    totalSpent = calculateViewBasedPayment(
                        influencer.dealStructure, 
                        viewsData[influencer._id]?.totalViews || 0
                    );
                } else {
                    totalSpent = parseInt(influencer.dealStructure.amount) || 0;
                }
            }
        }

        // Calculate cost per thousand views (CPM)
        const costPerThousandViews = totalViews > 0 ? (totalSpent / totalViews) * 1000 : 0;

        return (
            <tr key={influencer._id} className="border-b last:border-b-0 hover:bg-blue-50 transition-colors">
                <td className="p-3 sm:p-4 text-gray-800">
                    <div className="font-medium">
                        <Link 
                            href={`/influencer/${influencer._id}`}
                            className="text-blue-600 hover:text-blue-800 hover:underline"
                        >
                            {influencer.name}
                        </Link>
                    </div>
                    <div className="text-xs text-gray-500">{influencer.email || "No email"}</div>
                </td>
                <td className="p-3 sm:p-4">
                    <div className="flex flex-wrap gap-1.5">
                        {influencer.platforms && influencer.platforms.length > 0 ? (
                            influencer.platforms.map((platform, index) => (
                                <span
                                    key={index}
                                    className="inline-block bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-medium"
                                >
                                    {platform}
                                </span>
                            ))
                        ) : (
                            <span className="text-gray-500 text-xs">-</span>
                        )}
                    </div>
                </td>
                <td className="p-3 sm:p-4">
                    <div className="flex flex-col">
                        <div className="flex items-center space-x-1">
                            <span className="text-sm font-medium text-gray-900">
                                {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(totalViews)}
                            </span>
                        </div>
                        {costPerThousandViews > 0 && (
                            <div className="text-xs mt-1 font-medium">
                                <span className={costPerThousandViews < 5 ? "text-green-600" : costPerThousandViews < 10 ? "text-blue-600" : "text-orange-600"}>
                                    ${costPerThousandViews.toFixed(6)} Cost per 1000 views
                                </span>
                            </div>
                        )}
                    </div>
                </td>
                <td className="p-3 sm:p-4">
                    <div className="space-y-2">
                        {influencer.contactMethods && influencer.contactMethods.length > 0 ? (
                            influencer.contactMethods.slice(0, 2).map((method, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-800 rounded-md font-medium">
                                        {method.type}
                                    </span>
                                    <span className="text-sm text-gray-700 truncate max-w-[120px]">
                                        {method.value || <span className="italic text-gray-400">Not provided</span>}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <span className="text-xs text-gray-500">No contact methods</span>
                        )}
                        {influencer.contactMethods && influencer.contactMethods.length > 2 && (
                            <div className="text-xs text-gray-500">+ {influencer.contactMethods.length - 2} more</div>
                        )}
                    </div>
                </td>
                <td className="p-3 sm:p-4">
                    <div className="flex flex-col space-y-3">
                        {influencer.dealStructure && (
                            Array.isArray(influencer.dealStructure) 
                                ? influencer.dealStructure
                                : [influencer.dealStructure]
                        ).filter(Boolean).slice(0, 2).map((deal, index) => {
                            // Calculate progress
                            const totalVideos = deal.totalVideos || 0;
                            const completedVideos = (influencer.promoLinks || [])
                                .filter(link => link.dealIndex === index).length;
                            
                            // Calculate progress percentage
                            const progress = totalVideos > 0 
                                ? Math.min(Math.round((completedVideos / totalVideos) * 100), 100)
                                : 0;
                            
                            // Determine color based on progress
                            let progressColor = "bg-red-500";
                            if (progress >= 80) progressColor = "bg-green-500";
                            else if (progress >= 50) progressColor = "bg-yellow-500";
                            else if (progress >= 25) progressColor = "bg-orange-500";
                            
                            // Get views for this deal
                            const dealViews = viewsByDeal[index] || 0;
                            
                            // Calculate payment if this is a view-based deal
                            let viewBasedPayment = 0;
                            if (deal.dealType === 'per-view') {
                                viewBasedPayment = calculateViewBasedPayment(deal, dealViews);
                            }
                            
                            return (
                                <div key={index} className="p-2 bg-gray-50 rounded-md">
                                    <div className="flex justify-between mb-1.5">
                                        <div className="flex items-center space-x-2">
                                            {deal.dealType === 'per-view' ? (
                                                <span className="font-semibold text-sm">${viewBasedPayment.toFixed(2)}</span>
                                            ) : (
                                                <span className="font-semibold text-sm">${deal.amount || 'N/A'}</span>
                                            )}
                                            <span className="text-xs text-gray-500">for {deal.totalVideos || 'N/A'} videos</span>
                                        </div>
                                        <span className="text-xs bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-medium">
                                            {deal.dealType === 'per-view' ? `$${deal.amountPerView} per view` : (deal.clicksPerThousand ? `${deal.clicksPerThousand} CPTV` : 'Fixed')}
                                        </span>
                                    </div>
                                    
                                    {/* Progress bar */}
                                    <div className="flex items-center space-x-1">
                                        <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
                                            <div 
                                                className={`${progressColor} h-2 rounded-full transition-all duration-300`}
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                        <span className="text-xs font-medium whitespace-nowrap">
                                            {completedVideos}/{totalVideos}
                                        </span>
                                    </div>
                                    
                                    {/* View count for view-based deals */}
                                    {deal.dealType === 'per-view' && (
                                        <div className="mt-1 text-xs">
                                            <span className="text-gray-600">{new Intl.NumberFormat().format(dealViews)} views</span>
                                            {deal.viewThreshold > 0 && (
                                                <span className="text-gray-500 ml-1">
                                                    (threshold: {new Intl.NumberFormat().format(deal.viewThreshold)})
                                                </span>
                                            )}
                                            {deal.maxAmount > 0 && (
                                                <span className="text-gray-500 ml-1">
                                                    (max: ${deal.maxAmount})
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                        {!influencer.dealStructure || 
                          (Array.isArray(influencer.dealStructure) && influencer.dealStructure.length === 0) ? (
                            <span className="text-xs text-gray-500">No deal structure</span>
                        ) : null}
                        
                        {influencer.dealStructure && Array.isArray(influencer.dealStructure) && 
                          influencer.dealStructure.length > 2 && (
                            <div className="text-xs text-gray-500">+ {influencer.dealStructure.length - 2} more</div>
                        )}
                    </div>
                </td>
                <td className="p-3 sm:p-4">
                    <span className="text-sm px-2.5 py-1 rounded-full font-medium bg-green-100 text-green-800">
                        {influencer.current_stage.replace(/-/g, ' ')}
                    </span>
                </td>
                <td className="p-3 sm:p-4">
                    {(() => {
                        // Calculate views per dollar (avoid division by zero)
                        const viewsPerDollar = totalSpent > 0 ? totalViews / totalSpent : 0;
                        
                        // Color code for CPM (lower is better)
                        let cpmColorClass = "text-gray-700";
                        if (costPerThousandViews < 5) cpmColorClass = "text-green-600 font-medium";
                        else if (costPerThousandViews < 10) cpmColorClass = "text-blue-600";
                        else if (costPerThousandViews > 0) cpmColorClass = "text-orange-600";
                        
                        // Color-code based on value (higher is better)
                        let textColorClass = "text-gray-700";
                        if (viewsPerDollar >= 1000) textColorClass = "text-green-600 font-medium";
                        else if (viewsPerDollar >= 500) textColorClass = "text-blue-600";
                        else if (viewsPerDollar > 0) textColorClass = "text-orange-600";
                        
                        return (
                            <div className="flex flex-col space-y-2">
                                <div>
                                    <span className={`text-sm font-medium ${textColorClass}`}>
                                        {viewsPerDollar > 0 
                                            ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(viewsPerDollar)
                                            : "-"}
                                    </span>
                                    <span className="text-xs text-gray-500 ml-1">Views/$</span>
                                </div>
                                
                                <div className={`bg-gray-50 rounded-md px-2 py-1 ${costPerThousandViews > 0 ? "" : "hidden"}`}>
                                    <span className={`text-sm font-medium ${cpmColorClass}`}>
                                        ${costPerThousandViews > 0 
                                            ? costPerThousandViews.toFixed(6)
                                            : "-"}
                                    </span>
                                    <span className="text-xs text-gray-500 ml-1">CPTV</span>
                                </div>
                            </div>
                        );
                    })()}
                </td>
                <td className="p-3 sm:p-4">
                    <div className="flex flex-col space-y-2">
                        <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(influencer)}
                            className="text-xs"
                        >
                            Edit
                        </Button>
                        <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditDealsAndLinksClick(influencer)}
                            className="text-xs"
                        >
                            Deals & Links
                        </Button>
                    </div>
                </td>
            </tr>
        );
    };

    const handleAddContract = () => {
        const newDeal = {
            dealType: 'fixed',
            amount: '',
            totalVideos: '',
            date: new Date().toISOString().split('T')[0]
        };
        
        setEditedData({
            ...editedData,
            dealStructure: [
                ...(Array.isArray(editedData.dealStructure) ? editedData.dealStructure : []),
                newDeal
            ]
        });
    };
    
    const handleRemoveContract = (index) => {
        const updated = [...(editedData.dealStructure || [])];
        updated.splice(index, 1);
        setEditedData({ ...editedData, dealStructure: updated });
    };

    return (
        <div className="flex min-h-screen bg-gray-50">
            <Sidenav />
            <div className="flex-1 p-4 md:p-8 overflow-auto">
                <div className="max-w-7xl mx-auto">
                    <h1 className="text-2xl font-bold mb-6 text-gray-800">Completed Deals</h1>
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex-1"></div>
                        <div>
                            <Button
                                onClick={handleRefreshViews}
                                disabled={isUpdatingViews}
                                variant="outline"
                                size="sm"
                                className="text-xs"
                            >
                                {isUpdatingViews ? (
                                    <div className="flex items-center">
                                        <span className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600 mr-2"></span>
                                        Updating...
                                    </div>
                                ) : (
                                    <div className="flex items-center">
                                        <span className="mr-1">↻</span> 
                                        Refresh View Counts
                                    </div>
                                )}
                            </Button>
                        </div>
                    </div>
                    <div className="bg-white p-4 md:p-6 rounded-lg shadow-lg border border-gray-100">
                        <div className="flex flex-col lg:flex-row justify-between gap-4 mb-6">
                            <div className="flex flex-col sm:flex-row gap-4 flex-1 w-full">
                                <Input
                                    type="text"
                                    placeholder="Filter influencers..."
                                    className="w-full sm:max-w-xs shadow-sm"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                <div className="flex flex-wrap sm:flex-nowrap gap-3">
                                    <Select
                                        value={viewsFilter || "all"}
                                        onValueChange={setViewsFilter}
                                    >
                                        <SelectTrigger className="w-full sm:w-[160px] shadow-sm">
                                            <SelectValue placeholder="Filter by views" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Views</SelectItem>
                                            <SelectItem value="lt10k">&lt; 10K</SelectItem>
                                            <SelectItem value="10k-100k">10K - 100K</SelectItem>
                                            <SelectItem value="gt100k">&gt; 100K</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Select
                                        value={dateFilter || "all"}
                                        onValueChange={setDateFilter}
                                    >
                                        <SelectTrigger className="w-full sm:w-[160px] shadow-sm">
                                            <SelectValue placeholder="Filter by date" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Time</SelectItem>
                                            <SelectItem value="last7days">Last 7 Days</SelectItem>
                                            <SelectItem value="last30days">Last 30 Days</SelectItem>
                                            <SelectItem value="last90days">Last 90 Days</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2 mt-2 lg:mt-0">
                                <Button
                                    variant={sortBy === "name" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("name")}
                                    className="flex-1 sm:flex-none shadow-sm whitespace-nowrap text-sm"
                                    size="sm"
                                >
                                    Sort by Name
                                </Button>
                                <Button
                                    variant={sortBy === "oldest" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("oldest")}
                                    className="flex-1 sm:flex-none shadow-sm whitespace-nowrap text-sm"
                                    size="sm"
                                >
                                    Oldest First
                                </Button>
                                <Button
                                    variant={sortBy === "newest" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("newest")}
                                    className="flex-1 sm:flex-none shadow-sm whitespace-nowrap text-sm"
                                    size="sm"
                                >
                                    Newest First
                                </Button>
                                <Button
                                    variant={sortBy === "views" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("views")}
                                    className="flex-1 sm:flex-none shadow-sm whitespace-nowrap text-sm"
                                    size="sm"
                                >
                                    Views (Highest First)
                                </Button>
                                <Button
                                    variant={sortBy === "cpm" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("cpm")}
                                    className="flex-1 sm:flex-none shadow-sm whitespace-nowrap text-sm"
                                    size="sm"
                                >
                                    CPTV (Lowest First)
                                </Button>
                            </div>
                        </div>
                        {loading || !hasFetched ? (
                            <div className="flex justify-center items-center h-40">
                                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                            </div>
                        ) : (
                            <div className="relative">
                                <div className="overflow-x-auto">
                                    <div className="max-h-[calc(100vh-260px)] md:max-h-[calc(100vh-280px)] overflow-y-auto rounded-md border shadow-sm">
                                        <table className="w-full table-auto border-collapse bg-white text-sm">
                                            <thead className="sticky top-0 bg-gray-100 border-b z-10">
                                                {/* ...existing code... */}
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {filteredInfluencers.length > 0 ? (
                                                    filteredInfluencers.map((influencer, index) => 
                                                        <tr 
                                                            key={influencer._id} 
                                                            className={`hover:bg-blue-50 transition-colors ${
                                                                index % 2 === 0 ? "bg-white" : "bg-gray-50"
                                                            } ${
                                                                influencer.current_stage === "removed" ? "bg-red-50 hover:bg-red-100" : ""
                                                            }`}
                                                        >
                                                            {renderInfluencerRow(influencer).props.children}
                                                        </tr>
                                                    )
                                                ) : (
                                                    <tr>
                                                        <td 
                                                            colSpan="9" 
                                                            className="text-center p-8 text-gray-500"
                                                        >
                                                            <div className="flex flex-col items-center justify-center">
                                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                </svg>
                                                                <p className="text-gray-700 font-medium text-sm">No influencers found</p>
                                                                <p className="text-gray-500 text-xs mt-1">Try adjusting your filters</p>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    {filteredInfluencers.length > 0 && (
                                        <div className="mt-3 text-xs text-gray-500">
                                            Showing {filteredInfluencers.length} of {completedInfluencers.length} influencers
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent className="w-[95vw] max-w-lg mx-auto">
                        <DialogHeader>
                            <DialogTitle>Edit Influencer Information</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="grid grid-cols-1 gap-4">
                                <div className="col-span-1">
                                    <label className="text-sm font-medium">Name</label>
                                    <Input
                                        value={editedData.name || ''}
                                        onChange={(e) => setEditedData({
                                            ...editedData,
                                            name: e.target.value
                                        })}
                                    />
                                </div>
                                <div className="col-span-1">
                                    <label className="text-sm font-medium mb-2 block">Current Stage</label>
                                    <Select
                                        value={editedData.current_stage || ""}
                                        onValueChange={(value) => setEditedData({
                                            ...editedData,
                                            current_stage: value
                                        })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select stage" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {VALID_STAGES.map((stage) => (
                                                <SelectItem key={stage} value={stage}>
                                                    {stage.charAt(0).toUpperCase() + stage.slice(1).replace(/-/g, ' ')}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex flex-col sm:flex-row justify-between gap-3">
                                <Button 
                                    variant="destructive" 
                                    onClick={() => setShowRemoveDialog(true)}
                                    className="w-full sm:w-auto"
                                >
                                    Remove Influencer
                                </Button>
                                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                                    <Button variant="outline" onClick={handleCloseDialog} className="w-full sm:w-auto">
                                        Cancel
                                    </Button>
                                    <Button onClick={handleSaveChanges} className="w-full sm:w-auto">
                                        Save Changes
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>

                <Dialog 
                    open={isDealsAndLinksDialogOpen} 
                    onOpenChange={setIsDealsAndLinksDialogOpen}
                    className="overflow-hidden"
                >
                    <DialogContent className="max-w-3xl mx-auto max-h-[90vh] overflow-hidden flex flex-col">
                        <DialogHeader>
                            <DialogTitle className="text-xl">
                                Manage Deals & Promo Links
                                <span className="text-base font-normal text-gray-500 ml-2">
                                    {editedData.name}
                                </span>
                            </DialogTitle>
                        </DialogHeader>
                        
                        <div className="flex-1 overflow-hidden flex flex-col">
                            <Tabs defaultValue="deals" className="w-full overflow-hidden flex flex-col flex-1">
                                <TabsList className="w-full grid grid-cols-2">
                                    <TabsTrigger value="deals">Deal Structure</TabsTrigger>
                                    <TabsTrigger value="links">Promo Links</TabsTrigger>
                                </TabsList>
                                
                                <TabsContent value="deals" className="flex-1 overflow-auto p-1">
                                    <div className="space-y-4 py-2">
                                        {(editedData.dealStructure || []).map((deal, index) => (
                                            <div key={index} className="p-4 border rounded-md space-y-3 bg-gray-50">
                                                <div className="flex justify-between items-center">
                                                    <h4 className="text-sm font-medium">Deal #{index + 1}</h4>
                                                    <Button 
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleRemoveContract(index)}
                                                        className="h-6 w-6 p-0 text-red-500"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                                
                                                {/* Deal type selector */}
                                                <div>
                                                    <label className="text-xs font-medium mb-1 block">Deal Type</label>
                                                    <Select
                                                        value={deal.dealType || 'fixed'}
                                                        onValueChange={(value) => {
                                                            const updated = [...(editedData.dealStructure || [])];
                                                            updated[index] = { 
                                                                ...updated[index], 
                                                                dealType: value 
                                                            };
                                                            setEditedData({ ...editedData, dealStructure: updated });
                                                        }}
                                                    >
                                                        <SelectTrigger className="text-sm">
                                                            <SelectValue placeholder="Select Deal Type" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="fixed">Fixed Amount</SelectItem>
                                                            <SelectItem value="per-view">Pay Per View</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                
                                                {(deal.dealType === 'fixed' || !deal.dealType) ? (
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div>
                                                            <label className="text-xs font-medium mb-1 block">Amount ($)</label>
                                                            <Input
                                                                type="number"
                                                                value={deal.amount || ''}
                                                                onChange={(e) => {
                                                                    const updated = [...(editedData.dealStructure || [])];
                                                                    updated[index] = { ...updated[index], amount: e.target.value };
                                                                    setEditedData({ ...editedData, dealStructure: updated });
                                                                }}
                                                                className="text-sm"
                                                                placeholder="Deal amount"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs font-medium mb-1 block">Total Videos</label>
                                                            <Input
                                                                type="number"
                                                                value={deal.totalVideos || ''}
                                                                onChange={(e) => {
                                                                    const updated = [...(editedData.dealStructure || [])];
                                                                    updated[index] = { ...updated[index], totalVideos: e.target.value };
                                                                    setEditedData({ ...editedData, dealStructure: updated });
                                                                }}
                                                                className="text-sm"
                                                                placeholder="Number of videos"
                                                            />
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-3">
                                                        <div className="grid grid-cols-2 gap-3">
                                                            <div>
                                                                <label className="text-xs font-medium mb-1 block">Amount Per View ($)</label>
                                                                <Input
                                                                    type="number"
                                                                    value={deal.amountPerView || ''}
                                                                    onChange={(e) => {
                                                                        const updated = [...(editedData.dealStructure || [])];
                                                                        updated[index] = { ...updated[index], amountPerView: e.target.value };
                                                                        setEditedData({ ...editedData, dealStructure: updated });
                                                                    }}
                                                                    className="text-sm"
                                                                    placeholder="0.001"
                                                                    step="0.001"
                                                                />
                                                                <p className="text-xs text-gray-500 mt-1">$ per view</p>
                                                            </div>
                                                            <div>
                                                                <label className="text-xs font-medium mb-1 block">View Threshold</label>
                                                                <Input
                                                                    type="number"
                                                                    value={deal.viewThreshold || ''}
                                                                    onChange={(e) => {
                                                                        const updated = [...(editedData.dealStructure || [])];
                                                                        updated[index] = { ...updated[index], viewThreshold: e.target.value };
                                                                        setEditedData({ ...editedData, dealStructure: updated });
                                                                    }}
                                                                    className="text-sm"
                                                                    placeholder="1000"
                                                                />
                                                                <p className="text-xs text-gray-500 mt-1">Min. views for payment</p>
                                                            </div>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-3">
                                                            <div>
                                                                <label className="text-xs font-medium mb-1 block">Max Amount Cap ($)</label>
                                                                <Input
                                                                    type="number"
                                                                    value={deal.maxAmount || ''}
                                                                    onChange={(e) => {
                                                                        const updated = [...(editedData.dealStructure || [])];
                                                                        updated[index] = { ...updated[index], maxAmount: e.target.value };
                                                                        setEditedData({ ...editedData, dealStructure: updated });
                                                                    }}
                                                                    className="text-sm"
                                                                    placeholder="Maximum payment"
                                                                />
                                                                <p className="text-xs text-gray-500 mt-1">Payment cap</p>
                                                            </div>
                                                            <div>
                                                                <label className="text-xs font-medium mb-1 block">Total Videos</label>
                                                                <Input
                                                                    type="number"
                                                                    value={deal.totalVideos || ''}
                                                                    onChange={(e) => {
                                                                        const updated = [...(editedData.dealStructure || [])];
                                                                        updated[index] = { ...updated[index], totalVideos: e.target.value };
                                                                        setEditedData({ ...editedData, dealStructure: updated });
                                                                    }}
                                                                    className="text-sm"
                                                                    placeholder="Number of videos"
                                                                />
                                                            </div>
                                                        </div>
                                                        
                                                        {/* Payment preview for view-based deals */}
                                                        {deal.amountPerView && (
                                                            <div className="bg-blue-50 p-3 rounded-md border border-blue-100">
                                                                <h5 className="text-xs font-medium mb-2">Payment Preview</h5>
                                                                <div className="grid grid-cols-2 gap-2 text-xs">
                                                                    {[1000, 10000, 100000, 1000000].map(views => {
                                                                        // Ensure amountPerView is properly parsed to number
                                                                        const amountPerView = parseFloat(deal.amountPerView) || 0;
                                                                        const viewThreshold = parseInt(deal.viewThreshold) || 0;
                                                                        const maxAmount = parseFloat(deal.maxAmount) || 0;
                                                                        
                                                                        // Use the function to calculate payment
                                                                        const payment = calculateViewBasedPayment({
                                                                            dealType: 'per-view',
                                                                            amountPerView,
                                                                            viewThreshold,
                                                                            maxAmount
                                                                        }, views);
                                                                        
                                                                        return (
                                                                            <div key={views} className="flex justify-between">
                                                                                <span>{new Intl.NumberFormat().format(views)} views:</span>
                                                                                <span className="font-medium">${payment.toFixed(2)}</span>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                
                                                <div className="col-span-2">
                                                    <label className="text-xs font-medium mb-1 block">Cost per Thousand Views (CPTV)</label>
                                                    <Input
                                                        type="number"
                                                        value={deal.clicksPerThousand || ''}
                                                        onChange={(e) => {
                                                            const updated = [...(editedData.dealStructure || [])];
                                                            updated[index] = { ...updated[index], clicksPerThousand: e.target.value };
                                                            setEditedData({ ...editedData, dealStructure: updated });
                                                        }}
                                                        className="text-sm"
                                                        placeholder="Estimated cost per thousand views"
                                                    />
                                                    <p className="text-xs text-gray-500 mt-1">Helps calculate engagement metrics</p>
                                                </div>
                                                <div className="col-span-2">
                                                    <label className="text-xs font-medium mb-1 block">Date</label>
                                                    <Input
                                                        type="date"
                                                        value={deal.date ? new Date(deal.date).toISOString().split('T')[0] : ''}
                                                        onChange={(e) => {
                                                            const updated = [...(editedData.dealStructure || [])];
                                                            updated[index] = { ...updated[index], date: e.target.value };
                                                            setEditedData({ ...editedData, dealStructure: updated });
                                                        }}
                                                        className="text-sm"
                                                    />
                                                </div>
                                                
                                                {/* Show associated promo links for this deal */}
                                                <div className="mt-3 pt-2 border-t border-gray-200">
                                                    <div className="flex justify-between items-center mb-2">
                                                        <h5 className="text-xs font-medium text-gray-600">Related Promo Links</h5>
                                                        <Button 
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                setSelectedDealIndex(index);
                                                                document.querySelector('[data-tab="links"]')?.click();
                                                            }}
                                                            className="text-xs h-6 py-0 px-2 text-blue-600"
                                                        >
                                                            Add Links
                                                        </Button>
                                                    </div>
                                                    {editedData.promoLinks?.filter(link => link.dealIndex === index).length > 0 ? (
                                                        <div className="space-y-2">
                                                            {editedData.promoLinks
                                                                .filter(link => link.dealIndex === index)
                                                                .map((link, linkIndex) => (
                                                                    <div key={linkIndex} className="flex items-center justify-between py-1 px-2 bg-white rounded text-xs">
                                                                        <a 
                                                                            href={link.url} 
                                                                            target="_blank" 
                                                                            rel="noopener noreferrer"
                                                                            className="text-blue-600 truncate hover:underline max-w-[180px]"
                                                                        >
                                                                            {link.url}
                                                                        </a>
                                                                        <span className="text-gray-500">{new Intl.NumberFormat().format(link.viewCount || 0)} views</span>
                                                                        <Button 
                                                                            size="sm"
                                                                            variant="ghost"
                                                                            onClick={() => handleRemovePromoLink(linkIndex)}
                                                                            className="h-6 w-6 p-0"
                                                                        >
                                                                            <Trash2 className="h-3 w-3 text-red-500" />
                                                                        </Button>
                                                                    </div>
                                                                ))}
                                                        </div>
                                                    ) : (
                                                        <div className="text-xs text-gray-500 italic py-1">No promo links for this deal</div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                        {(!editedData.dealStructure || editedData.dealStructure.length === 0) && (
                                            <div className="text-center p-6 border border-dashed rounded-md text-gray-500 bg-gray-50">
                                                <p className="mb-2">No deals added yet</p>
                                                <p className="text-xs">Deals are optional. Click "Add New Deal" to create one.</p>
                                            </div>
                                        )}
                                        <Button 
                                            type="button"
                                            variant="outline"
                                            onClick={handleAddContract}
                                            className="w-full mt-2"
                                        >
                                            Add New Deal
                                        </Button>
                                    </div>
                                </TabsContent>
                                
                                <TabsContent value="links" className="flex-1 overflow-auto p-1" data-tab="links">
                                    <div className="space-y-4 py-2">
                                        <div className="flex justify-between items-center mb-2">
                                            <h3 className="text-sm font-medium">Select Deal:</h3>
                                            <Select
                                                value={selectedDealIndex.toString()}
                                                onValueChange={(value) => setSelectedDealIndex(parseInt(value))}
                                            >
                                                <SelectTrigger className="w-[150px]">
                                                    <SelectValue placeholder="Select Deal" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {(editedData.dealStructure || []).map((deal, index) => (
                                                        <SelectItem key={index} value={index.toString()}>
                                                            Deal #{index+1} (${deal.amount || '0'})
                                                        </SelectItem>
                                                    ))}
                                                    {(!editedData.dealStructure || editedData.dealStructure.length === 0) && (
                                                        <SelectItem value="0">Default Deal</SelectItem>
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="mt-4">
                                            <h4 className="text-sm font-medium mb-2">Promo Links for Selected Deal</h4>
                                            <div className="border rounded-md overflow-hidden">
                                                {editedData.promoLinks?.filter(link => link.dealIndex === selectedDealIndex).length > 0 ? (
                                                    <div className="max-h-48 overflow-y-auto">
                                                        <div className="divide-y divide-gray-100">
                                                            {editedData.promoLinks
                                                                .filter(link => link.dealIndex === selectedDealIndex)
                                                                .map((link, index) => (
                                                                    <div key={index} className="flex items-center justify-between p-3 hover:bg-gray-50">
                                                                        <div className="flex flex-col flex-1 mr-2">
                                                                            <a 
                                                                                href={link.url} 
                                                                                target="_blank" 
                                                                                rel="noopener noreferrer"
                                                                                className="text-sm text-blue-600 truncate hover:underline"
                                                                            >
                                                                                {link.url}
                                                                            </a>
                                                                            <div className="flex items-center text-xs text-gray-500 mt-1">
                                                                                <span className="mr-3">Added: {new Date(link.addedAt).toLocaleDateString()}</span>
                                                                                <span>Updated: {new Date(link.lastUpdated).toLocaleDateString()}</span>
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex items-center text-xs text-gray-500 px-2 py-1 bg-gray-100 rounded-md mr-2">
                                                                            <span>{link.viewCount || 0} views</span>
                                                                        </div>
                                                                        <Button 
                                                                            size="sm"
                                                                            variant="ghost"
                                                                            onClick={() => {
                                                                                const actualIndex = editedData.promoLinks.findIndex(
                                                                                    l => l.url === link.url && l.dealIndex === selectedDealIndex
                                                                                );
                                                                                if (actualIndex >= 0) {
                                                                                    handleRemovePromoLink(actualIndex);
                                                                                }
                                                                            }}
                                                                            className="h-6 w-6 p-0"
                                                                        >
                                                                            <Trash2 className="h-4 w-4 text-red-500" />
                                                                        </Button>
                                                                    </div>
                                                                ))}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="p-4 text-center text-sm text-gray-500">
                                                        No promo links for this deal yet
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="mt-4">
                                            <h4 className="text-sm font-medium mb-2">All Promo Links</h4>
                                            <div className="border rounded-md overflow-hidden">
                                                {editedData.promoLinks && editedData.promoLinks.length > 0 ? (
                                                    <div className="max-h-48 overflow-y-auto">
                                                        <table className="min-w-full divide-y divide-gray-200">
                                                            <thead className="bg-gray-50 sticky top-0">
                                                                <tr>
                                                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">URL</th>
                                                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Deal</th>
                                                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Views</th>
                                                                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Added</th>
                                                                    <th className="px-3 py-2 text-right text-xs font-medium text-gray-500"></th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="bg-white divide-y divide-gray-200">
                                                                {editedData.promoLinks.map((link, index) => {
                                                                    const dealNum = link.dealIndex !== undefined ? link.dealIndex + 1 : 1;
                                                                    const dealAmount = editedData.dealStructure && editedData.dealStructure[link.dealIndex] ? 
                                                                        editedData.dealStructure[link.dealIndex].amount : '';
                                                                    return (
                                                                        <tr key={index} className="hover:bg-gray-50">
                                                                            <td className="px-3 py-2 whitespace-nowrap text-sm">
                                                                                <a 
                                                                                    href={link.url} 
                                                                                    target="_blank" 
                                                                                    rel="noopener noreferrer"
                                                                                    className="text-blue-600 hover:underline truncate block max-w-[200px]"
                                                                                >
                                                                                    {link.url}
                                                                                </a>
                                                                            </td>
                                                                            <td className="px-3 py-2 whitespace-nowrap text-sm">
                                                                                <span className="text-xs px-2 py-0.5 bg-gray-100 rounded-full">
                                                                                    Deal #{dealNum} {dealAmount ? `($${dealAmount})` : ''}
                                                                                </span>
                                                                            </td>
                                                                            <td className="px-3 py-2 whitespace-nowrap text-sm">
                                                                                {new Intl.NumberFormat().format(link.viewCount || 0)}
                                                                            </td>
                                                                            <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-500">
                                                                                {new Date(link.addedAt).toLocaleDateString()}
                                                                            </td>
                                                                            <td className="px-3 py-2 whitespace-nowrap text-right">
                                                                                <Button 
                                                                                    size="sm"
                                                                                    variant="ghost"
                                                                                    onClick={() => handleRemovePromoLink(index)}
                                                                                    className="h-6 w-6 p-0"
                                                                                >
                                                                                    <Trash2 className="h-3 w-3 text-red-500" />
                                                                                </Button>
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div className="p-4 text-center text-sm text-gray-500">
                                                        No promo links added yet
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex flex-col sm:flex-row gap-2">
                                            <div className="flex-1">
                                                <Input
                                                    value={newLink}
                                                    onChange={(e) => setNewLink(e.target.value)}
                                                    placeholder="Enter new promo link"
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter") {
                                                            e.preventDefault();
                                                            handleAddPromoLink();
                                                        }
                                                    }}
                                                />
                                                {linkError && <p className="text-red-500 text-xs mt-1">{linkError}</p>}
                                            </div>
                                            <Button 
                                                onClick={handleAddPromoLink}
                                                className="w-full sm:w-auto"
                                            >
                                                Add Link
                                            </Button>
                                        </div>
                                    </div>
                                </TabsContent>
                            </Tabs>
                        </div>
                        
                        <div className="flex justify-end gap-3 pt-3 border-t mt-4">
                            <Button variant="outline" onClick={() => setIsDealsAndLinksDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button onClick={handleSaveDealsAndLinks}>
                                Save Changes
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>

                <AlertDialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
                    <AlertDialogContent className="w-[95vw] max-w-md mx-auto">
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action will mark the influencer as removed. You can't undo this action.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="flex flex-col sm:flex-row gap-2">
                            <Button variant="outline" onClick={() => setShowRemoveDialog(false)} className="w-full sm:w-auto">
                                Cancel
                            </Button>
                            <Button variant="destructive" onClick={handleRemoveInfluencer} className="w-full sm:w-auto">
                                Remove
                            </Button>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
            <ToastContainer 
                position="top-right" 
                autoClose={3000} 
                className="mt-16"
            />
        </div>
    );
}