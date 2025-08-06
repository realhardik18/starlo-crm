'use client';
import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Sidenav from "@/components/Sidenav";
import {
    ExternalLink,
    Trash2,
    ChevronLeft,
    ChevronsLeft,
    ChevronRight,
    ChevronsRight
} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { ContactMethod } from "@/components/ui/contact-method";
import { useUser } from "@clerk/nextjs"; // Add this import

// Import the refreshViewCount function
import { getPlatformFromUrl, isValidPlatformUrl, refreshViewCount } from "@/utils/platformUtils";
import { ADMIN_EMAILS, isAdmin as isAdminFn } from "../../../admins";

// Fix the calculateViewBasedPayment function to properly return number values
const calculateViewBasedPayment = (deal, views) => {
    if (!deal || deal.dealType !== 'per-view' || !deal.amountPerView) {
        return 0;
    }
    
    // Ensure all values are proper numbers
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

// Remove duplicate formatLastUpdated definition if present
const formatLastUpdated = (date) => {
    if (!date) return 'Never';
    const now = new Date();
    const diff = Math.abs(now - new Date(date));
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
};

export default function Active() {
    const [ActiveInfluencers, setActiveInfluencers] = useState([]);
    const [loading, setLoading] = useState(true);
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
    const [isUpdatingViews, setIsUpdatingViews] = useState(false);
    const [lastViewUpdate, setLastViewUpdate] = useState(null);
    const [selectedDealIndex, setSelectedDealIndex] = useState(0);
    // Add new state variables for progress tracking
    const [updateProgress, setUpdateProgress] = useState({ total: 0, processed: 0, percentage: 0, updated: 0 });
    const [progressMessage, setProgressMessage] = useState("");
    const { user } = useUser(); // Add this
    const [isAdmin, setIsAdmin] = useState(false); // Add this
    const [hasFetched, setHasFetched] = useState(false); // <-- add this
    const [initialLoad, setInitialLoad] = useState(true); // Add this to track initial page load

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);

    const VALID_STAGES = [
        'active-deals',
        'completed',
        'negotiation',
        'outreach',
        'onboarding',
    ];

    const VALID_PLATFORMS = ['youtube', 'tiktok', 'instagram'];
    
    // Valid URL patterns for different platforms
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
        /^https:\/\/www\.instagram\.com\/stories\/.+/i,
        
        // YouTube patterns
        /^https:\/\/www\.youtube\.com\/.+/i,
        /^https:\/\/youtu\.be\/.+/i,
        /^https:\/\/youtube\.com\/.+/i
    ];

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

    useEffect(() => {
        if (user) {
            setIsAdmin(isAdminFn(user.primaryEmailAddress?.emailAddress));
        }
    }, [user]);

    useEffect(() => {
        // Only fetch after isAdmin is set (avoid default false on first render)
        if (user && (isAdmin !== null)) {
            setLoading(true); // Always ensure loading is true before fetching
            fetchActiveInfluencers();
        }
        // eslint-disable-next-line
    }, [isAdmin, user]);

    useEffect(() => {
        if (ActiveInfluencers.length > 0 && sortBy === "oldest") {
            const sorted = [...ActiveInfluencers];
            sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            setActiveInfluencers(sorted);
        }
    }, [ActiveInfluencers.length]);

    // Fetch influencers and their promoLinks (with viewCount) from MongoDB
    const fetchActiveInfluencers = async () => {
        setLoading(true); // Ensure loading state is true
        setInitialLoad(true); // Set initial load to true
        
        try {
            const response = await fetch('/api/influencers');
            const result = await response.json();
            if (result.success) {
                let filteredInfluencers = result.data.filter(
                    (influencer) => influencer.current_stage === "active-deals"
                );
                // Only filter for non-admins
                if (!isAdmin && user) {
                    filteredInfluencers = filteredInfluencers.filter(
                        (influencer) =>
                            influencer.added_by_email === user.primaryEmailAddress?.emailAddress
                    );
                }
                setActiveInfluencers(filteredInfluencers);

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
            console.error("Error fetching influencers:", error);
        } finally {
            // Use setTimeout to prevent flashing states
            setTimeout(() => {
                setLoading(false);
                setHasFetched(true);
                setInitialLoad(false);
            }, 300); // Small delay to ensure UI consistency
        }
    };

    // Helper function to find the most recent update time across all videos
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

    // Function to fetch video views with progress updates
    const fetchVideoViews = async (forceUpdate = false) => {
        try {
            setIsUpdatingViews(true);
            setProgressMessage("Starting view count update...");
            setUpdateProgress({ total: 0, processed: 0, percentage: 0 });
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minute timeout
            
            const response = await fetch(`/api/updateVideoViews?forceUpdate=${forceUpdate}`, {
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                throw new Error(`API request failed with status: ${response.status}`);
            }
            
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
                
                // Update local state with the new view data
                setViewsData(viewsMap);
                setLastViewUpdate(new Date());
                
                // Update the active influencers list with the new view counts
                setActiveInfluencers(prevInfluencers => 
                    prevInfluencers.map(influencer => {
                        if (viewsMap[influencer._id]) {
                            // Get the updated video data for this influencer
                            const updatedLinks = influencer.promoLinks?.map(link => {
                                // Find the matching video in the updated data
                                const updatedVideo = viewsMap[influencer._id].videos.find(
                                    v => v.url === link.url
                                );
                                
                                if (updatedVideo) {
                                    return {
                                        ...link,
                                        viewCount: updatedVideo.viewCount || 0,
                                        lastUpdated: updatedVideo.lastUpdated || new Date()
                                    };
                                }
                                return link;
                            }) || [];
                            
                            return {
                                ...influencer,
                                promoLinks: updatedLinks
                            };
                        }
                        return influencer;
                    })
                );
                
                // Set final progress
                if (result.data.progress) {
                    setUpdateProgress({
                        total: result.data.progress.total || 0,
                        processed: result.data.progress.processed || 0,
                        percentage: result.data.progress.percentage || 0,
                        updated: result.data.progress.updated || 0,
                        failed: result.data.progress.failed || 0
                    });
                    setProgressMessage(
                      `Updated ${result.data.progress.updated || 0} of ${result.data.progress.total} videos successfully!${
                        result.data.progress.failed ? ` (${result.data.progress.failed} failed)` : ''
                      }`
                    );
                }
                
                toast.success("View counts updated successfully");
            } else {
                throw new Error(result.error || "Failed to update view counts");
            }
        } catch (error) {
            console.error('Error fetching video views:', error);
            toast.error(error.message || "Failed to update view counts");
            setProgressMessage(`Error: ${error.message || "Unknown error"}`);
        } finally {
            // Keep progress visible for a moment even after completion
            setTimeout(() => {
                setIsUpdatingViews(false);
                // Only clear the message if it's still the success message
                if (progressMessage.includes("successfully")) {
                    setProgressMessage("");
                }
            }, 3000);
        }
    };

    // When updating views, always re-fetch from MongoDB after update
    const handleRefreshViews = async () => {
        setIsUpdatingViews(true);
        setProgressMessage("Updating view counts...");
        try {
            const response = await fetch('/api/updateVideoViews?forceUpdate=true');
            const result = await response.json();
            if (result.success) {
                await fetchActiveInfluencers();
                // Update progress bar from backend response
                if (result.data && result.data.progress) {
                    setUpdateProgress(result.data.progress);
                    setProgressMessage(`Updated ${result.data.progress.updated} of ${result.data.progress.total} videos`);
                }
                toast.success("View counts updated successfully");
            } else {
                throw new Error(result.error || "Failed to update view counts");
            }
        } catch (error) {
            toast.error("Failed to update view counts");
            setProgressMessage("Error updating view counts");
        } finally {
            setIsUpdatingViews(false);
        }
    };

    const sortInfluencers = (key) => {
        let sorted = [...ActiveInfluencers];
        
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
        }
        
        setActiveInfluencers(sorted);
        setSortBy(key);
    };

    const handleEditClick = (influencer) => {
        setSelectedInfluencer(influencer);
        setEditedData({
            ...influencer,
            contactMethods: influencer.contactMethods || []
        });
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
    };

    const handleSaveChanges = async () => {
        try {
            const historyEntry = {
                stage: editedData.current_stage,
                date: new Date(),
                action_owner: editedData.added_by_email,
            };

            const response = await fetch(`/api/influencers`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    _id: editedData._id,
                    ...editedData,
                    history: [...(editedData.history || []), historyEntry],
                }),
            });

            const result = await response.json();

            if (result.success) {
                const updatedInfluencers = ActiveInfluencers.map(inf =>
                    inf._id === editedData._id ? result.data : inf
                );
                setActiveInfluencers(updatedInfluencers);
                handleCloseDialog();
                toast.success("Influencer updated successfully");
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
        setProgressMessage("Saving deals and promo links...");
        try {
            // First save the deal structure
            const formattedDealStructure = (editedData.dealStructure || []).map(deal => {
                // Ensure dealType is explicitly set to prevent defaults overriding it
                const dealType = deal.dealType === 'per-view' ? 'per-view' : 'fixed';
                
                // Create a properly formatted deal object based on deal type
                const dealData = {
                    dealType,
                    date: deal.date || new Date()
                };

                // Add appropriate fields based on deal type
                if (dealType === 'per-view') {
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
            }).filter(deal => {
                // Filter out empty deals based on deal type
                if (deal.dealType === 'per-view') {
                    return deal.amountPerView || deal.viewThreshold || deal.maxAmount;
                }
                return deal.amount || deal.totalVideos;
            });

            console.log("Saving deal structure:", formattedDealStructure);

            // Save deals structure with explicit dealType field
            const dealsResponse = await fetch(`/api/influencers`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    _id: editedData._id,
                    dealStructure: formattedDealStructure
                }),
            });

            const dealsResult = await dealsResponse.json();
            if (!dealsResult.success) {
                throw new Error(dealsResult.error || 'Failed to update deal structure');
            }

            // Now save promo links with improved error handling
            const promoLinksToSave = Array.isArray(editedData.promoLinks) ? editedData.promoLinks.map(link => ({
                url: link.url,
                viewCount: link.viewCount || 0,
                platform: link.platform || getPlatformFromUrl(link.url),
                addedAt: link.addedAt || new Date(),
                lastUpdated: link.lastUpdated || new Date(),
                dealIndex: link.dealIndex !== undefined ? link.dealIndex : 0
            })) : [];

            const linksResponse = await fetch('/api/editLinks', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    influencerId: editedData._id.toString(), // Ensure ID is passed as string
                    promoLinks: promoLinksToSave,
                    updateVideosCollection: true, // Ensure the videos collection is also updated
                }),
            });

            const linksResult = await linksResponse.json();
            if (!linksResult.success) {
                throw new Error(linksResult.error || 'Failed to update promo links');
            }

            // Update the local state with the returned data
            setActiveInfluencers((prevInfluencers) => {
                return prevInfluencers.map((inf) => 
                    inf._id === editedData._id ? {
                        ...inf,
                        dealStructure: formattedDealStructure,
                        promoLinks: linksResult.data.promoLinks
                    } : inf
                );
            });
            
            // Update local view data for this influencer without refreshing all views
            if (linksResult.data.promoLinks && linksResult.data.promoLinks.length > 0) {
                const totalViews = linksResult.data.promoLinks.reduce(
                    (sum, link) => sum + (link.viewCount || 0), 0
                );
                
                setViewsData(prev => ({
                    ...prev,
                    [editedData._id]: {
                        totalViews,
                        videos: linksResult.data.promoLinks.map(link => ({
                            url: link.url,
                            viewCount: link.viewCount || 0,
                            platform: link.platform || getPlatformFromUrl(link.url),
                            lastUpdated: link.lastUpdated || new Date()
                        }))
                    }
                }));
            }
            
            // Close modal first
            setIsDealsAndLinksDialogOpen(false);
            toast.success("Deal structure and promo links updated successfully");
            
        } catch (error) {
            console.error('Error updating deals and links:', error);
            toast.error(error.message);
        } finally {
            setIsUpdatingViews(false);
            setProgressMessage("");
        }
    };    

    const handleAddPromoLink = async () => {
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
            
            // Check for duplicates within current links
            if (editedData.promoLinks && editedData.promoLinks.some(link => link.url === url)) {
                setLinkError("This link has already been added to this influencer");
                return;
            }
            
            // Determine platform from URL
            const platform = getPlatformFromUrl(url);
            const now = new Date();
            
            // Make sure promoLinks is an array
            const currentLinks = Array.isArray(editedData.promoLinks) ? [...editedData.promoLinks] : [];
            
            // Create the new link object with initial view count of 0
            const newLinkObject = {
                url,
                viewCount: 0,
                platform,
                addedAt: now,
                lastUpdated: now,
                dealIndex: selectedDealIndex || 0
            };
            
            // Add it to the edited data
            const updatedLinks = [...currentLinks, newLinkObject];
            setEditedData({
                ...editedData,
                promoLinks: updatedLinks
            });
            
            // Reset input field and error
            setNewLink("");
            setLinkError("");
            toast.success(`Added ${platform} link successfully`);
            
        } catch (e) {
            setLinkError("Please enter a valid URL");
            console.error("Error adding link:", e);
        }
    };

    const handleRemovePromoLink = async (index) => {
        try {
            const linkToRemove = editedData.promoLinks[index];
            const updatedLinks = [...(editedData.promoLinks || [])];
            updatedLinks.splice(index, 1);
            
            setEditedData({
                ...editedData,
                promoLinks: updatedLinks
            });
            
            // If this is an existing link (not just added in this session),
            // remove it from the database videos collection
            if (linkToRemove && linkToRemove.url) {
                console.log(`Removing video data for URL: ${linkToRemove.url}`);
                // This doesn't wait for response as we don't want to block the UI
                // But we log any errors
                fetch('/api/deleteVideo', {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        influencerId: editedData._id,
                        url: linkToRemove.url
                    }),
                }).catch(error => {
                    console.error('Error deleting video data:', error);
                });
            }
        } catch (error) {
            console.error('Error removing promo link:', error);
        }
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
                const updatedInfluencers = ActiveInfluencers.filter(inf =>
                    inf._id !== editedData._id
                );
                setActiveInfluencers(updatedInfluencers);
                handleCloseDialog();
                setShowRemoveDialog(false);
                toast.success("Influencer removed successfully");
            }
        } catch (error) {
            console.error('Error removing influencer:', error);
            toast.error(error.message);
        }
    };

    const handleAddContract = () => {
        const newContract = {
            dealType: 'fixed',
            amount: '',
            totalVideos: '',
            clicksPerThousand: '',
            date: new Date()
        };
        
        setEditedData({
            ...editedData,
            dealStructure: [
                ...(editedData.dealStructure || []),
                newContract
            ]
        });
    };

    const handleRemoveContract = (index) => {
        const updatedContracts = Array.isArray(editedData.dealStructure)
            ? [...editedData.dealStructure]
            : [];
        updatedContracts.splice(index, 1);
        setEditedData({
            ...editedData,
            dealStructure: updatedContracts
        });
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

    // Memoize filtered influencers for performance
    const filteredInfluencers = useMemo(() => {
        return ActiveInfluencers.filter(influencer => {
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
    }, [ActiveInfluencers, searchQuery, viewsFilter, dateFilter, viewsData]);

    // Pagination calculations
    const totalPages = Math.ceil(filteredInfluencers.length / pageSize) || 1;
    const paginatedInfluencers = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredInfluencers.slice(start, start + pageSize);
    }, [filteredInfluencers, currentPage, pageSize]);

    // Reset to first page when filters/search change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, viewsFilter, dateFilter, sortBy, ActiveInfluencers.length]);

    // Pagination controls
    const renderPagination = () => (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 mt-2 px-2">
            <div className="flex items-center gap-2">
                <button
                    className="p-1 rounded hover:bg-gray-200 disabled:opacity-50"
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    aria-label="First page"
                >
                    <ChevronsLeft className="w-4 h-4" />
                </button>
                <button
                    className="p-1 rounded hover:bg-gray-200 disabled:opacity-50"
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium">
                    Page {currentPage} of {totalPages}
                </span>
                <button
                    className="p-1 rounded hover:bg-gray-200 disabled:opacity-50"
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages || totalPages === 0}
                    aria-label="Next page"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
                <button
                    className="p-1 rounded hover:bg-gray-200 disabled:opacity-50"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages || totalPages === 0}
                    aria-label="Last page"
                >
                    <ChevronsRight className="w-4 h-4" />
                </button>
            </div>
            <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Rows per page:</span>
                <select
                    className="border rounded px-1 py-0.5 text-xs"
                    value={pageSize}
                    onChange={e => {
                        setPageSize(Number(e.target.value));
                        setCurrentPage(1);
                    }}
                >
                    {[10, 15, 25, 50, 100].map(size => (
                        <option key={size} value={size}>{size}</option>
                    ))}
                </select>
                <span className="text-xs text-gray-500">
                    Showing {paginatedInfluencers.length} of {filteredInfluencers.length} filtered, {ActiveInfluencers.length} total
                </span>
            </div>
        </div>
    );

    // Function to render table body content based on loading and data state
    const renderTableContent = () => {
        // Show loading spinner during initial fetch or when explicitly loading
        if (initialLoad || (loading && !hasFetched)) {
            return (
                <tr>
                    <td colSpan="9" className="text-center p-10">
                        <div className="flex flex-col items-center justify-center">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-3"></div>
                            <p className="text-gray-500">Loading influencers...</p>
                        </div>
                    </td>
                </tr>
            );
        }
        
        if (filteredInfluencers.length === 0) {
            return (
                <tr>
                    <td colSpan="9" className="text-center p-10 text-gray-500">
                        <div className="flex flex-col items-center justify-center">
                            <p className="text-gray-700 font-medium">Loading data..</p>                        
                        </div>
                    </td>
                </tr>
            );
        }
        
        // Data is available
        return paginatedInfluencers.map((influencer, index) => (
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
        ));
    };

    // Add or update this function inside your component (Active)
    const renderInfluencerRow = (influencer) => {
        // Get view count and promo links for this influencer
        const promoLinks = influencer.promoLinks || [];
        // Use the viewsData to get the totalViews
        const totalViews = viewsData[influencer._id]?.totalViews || 0;

        // Calculate views per deal if using view-based payment
        const viewsByDeal = {};
        if (influencer.promoLinks && influencer.promoLinks.length > 0) {
            influencer.promoLinks.forEach(link => {
                const dealIndex = link.dealIndex || 0;
                viewsByDeal[dealIndex] = (viewsByDeal[dealIndex] || 0) + (link.viewCount || 0);
            });
        }

        // Calculate total spent across all deals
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
        
        const costPerThousandViews = totalViews > 0 ? (totalSpent / totalViews) * 1000 : 0;

        return (
            <tr key={influencer._id} className="border-b last:border-b-0 hover:bg-blue-50 transition-colors">
                <td className="p-3 sm:p-4 text-gray-800">
                    <div className="relative group inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline">
                        <Link href={`/influencer/${influencer._id}`}>
                            {influencer.name}
                        </Link>
                        <ExternalLink className="w-4 h-4" />
                        <div className="absolute bottom-full mb-1 hidden group-hover:block text-xs text-white bg-gray-800 px-2 py-1 rounded shadow-md">
                            Visit profile
                        </div>
                    </div>
                    <div className="text-xs text-gray-500">{influencer.email || "No email"}</div>
                </td>
                <td className="p-3 sm:p-4">
                    <div className="flex flex-wrap gap-1.5">
                        {influencer.platforms && influencer.platforms.map((platform, index) => (
                            <span
                                key={index}
                                className="inline-block bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-medium"
                            >
                                {platform}
                            </span>
                        ))}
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
                                    ${costPerThousandViews.toFixed(2)} CPTV
                            </span>
                            </div>
                        )}
                        <div className="text-xs space-y-1.5 mt-1.5 max-w-xs">
                            {/* Show all promo links instead of limiting to 2 */}
                            {promoLinks.map((link, idx) => (
                                <div key={idx} className="flex flex-col text-gray-500">
                                    <div className="flex items-center">
                                        <span className="truncate max-w-[150px] text-blue-600 hover:underline">
                                            <a href={link.url} target="_blank" rel="noopener noreferrer">{link.url}</a>
                                        </span>
                                        <span className="ml-1 font-medium text-gray-700">
                                            {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(link.viewCount || 0)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </td>
                <td className="p-3 sm:p-4">
                    <div className="space-y-2">
                        {influencer.contactMethods && influencer.contactMethods.length > 0 ? (
                            /* Show all contact methods instead of limiting to 2 */
                            influencer.contactMethods.map((method, index) => (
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
                    </div>
                </td>
                <td className="p-3 sm:p-4">
                    <div className="flex flex-col space-y-3">
                        {influencer.dealStructure && influencer.dealStructure.length > 0 ? (
                            /* Show all deals instead of limiting to 2 */
                            influencer.dealStructure.map((deal, index) => {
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
                                    // Ensure we are working with numbers
                                    const amountPerView = parseFloat(deal.amountPerView) || 0;
                                    const viewThreshold = parseInt(deal.viewThreshold) || 0;
                                    const maxAmount = parseFloat(deal.maxAmount) || 0;
                                    
                                    viewBasedPayment = calculateViewBasedPayment({
                                        dealType: 'per-view',
                                        amountPerView,
                                        viewThreshold, 
                                        maxAmount
                                    }, dealViews);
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
                                        
                                        {/* Different displays for different deal types */}
                                        {deal.dealType === 'per-view' ? (
                                            /* For per-view deals, show view count and payment data */
                                            <div className="mt-1">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center">
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-purple-600 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                        <span className="text-xs font-medium text-purple-700">
                                                            {new Intl.NumberFormat().format(dealViews)} views
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center">
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-green-600 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                        <span className="text-xs font-medium text-green-700">
                                                            ${viewBasedPayment.toFixed(2)}
                                                        </span>
                                                    </div>
                                                </div>
                                                
                                                <div className="mt-2 text-xs text-gray-600 flex flex-wrap gap-2">
                                                    {deal.viewThreshold > 0 && (
                                                        <span className="bg-gray-100 px-1.5 py-0.5 rounded">
                                                            Min: {new Intl.NumberFormat().format(deal.viewThreshold)} views
                                                        </span>
                                                    )}
                                                    {deal.maxAmount > 0 && (
                                                        <span className="bg-gray-100 px-1.5 py-0.5 rounded">
                                                            Cap: ${deal.maxAmount}
                                                        </span>
                                                    )}
                                                    <span className="bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded">
                                                        {completedVideos}/{totalVideos} videos
                                                    </span>
                                                </div>
                                            </div>
                                        ) : (
                                            /* For fixed deals, show the original progress bar */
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
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                            <span className="text-xs text-gray-500">No deal structure</span>
                        )}
                    </div>
                </div>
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

    return (
        <div className="flex min-h-screen bg-gray-50">
            <div className="flex min-h-screen bg-gray-50 w-full overflow-x-auto">
                <Sidenav />
                <div className="w-full max-w-[1400px] mx-auto px-2 sm:px-4 lg:px-6 py-4">
                    <div className="flex justify-between items-center mb-6">
                        <h1 className="text-2xl font-bold text-gray-800">Active Deals</h1>
                        <Button 
                            onClick={handleRefreshViews} 
                            disabled={isUpdatingViews}
                            className="flex items-center space-x-1"
                        >
                            {isUpdatingViews ? (
                                <>
                                    <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                                    Updating...
                                </>
                            ) : (
                                <>Refresh Views</>
                            )}
                        </Button>
                    </div>
                    
                    {/* Improved progress indicator */}
                    {isUpdatingViews && (
                        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-md p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-3">
                                <span className="font-medium text-blue-700">{progressMessage}</span>
                                <span className="text-sm font-semibold text-blue-700">
                                    {updateProgress.processed}/{updateProgress.total} processed
                                    {typeof updateProgress.updated === "number" ? (
                                      <> &middot; <span className="text-green-700">{updateProgress.updated} updated</span></>
                                    ) : null}
                                    {updateProgress.failed > 0 && (
                                      <> &middot; <span className="text-red-700">{updateProgress.failed} failed</span></>
                                    )}
                                    &nbsp;({updateProgress.percentage}%)
                                </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                                <div 
                                    className="bg-blue-600 h-3 rounded-full transition-all duration-300 ease-in-out"
                                    style={{ 
                                        width: `${updateProgress.percentage}%`,
                                        transitionProperty: "width",
                                    }}
                                ></div>
                            </div>
                            <p className="text-xs text-blue-600 mt-2">
                                {progressMessage.includes("Updating") ? 
                                    "This may take several minutes. Please don't refresh the page." : 
                                    "Progress will be shown here during view count updates."}
                            </p>
                        </div>
                    )}
                    
                    {/* Show error message even when not updating */}
                    {!isUpdatingViews && progressMessage && progressMessage.includes("Error") && (
                        <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-3">
                            <p className="text-sm text-red-600">{progressMessage}</p>
                        </div>
                    )}
                    
                    <div className="bg-white p-2 md:p-4 rounded-lg shadow-lg border border-gray-100">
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
                                    <div className="flex flex-col">
                                        <Button 
                                            variant="outline" 
                                            onClick={handleRefreshViews}
                                            disabled={isUpdatingViews}
                                            className="w-full sm:w-auto whitespace-nowrap shadow-sm hover:bg-blue-50 hover:text-blue-700 transition-colors text-sm"
                                            size="sm"
                                        >
                                            {isUpdatingViews ? 'Updating...' : 'Refresh Views'}
                                        </Button>
                                        {lastViewUpdate && (
                                            <span className="text-xs text-gray-500 mt-1 text-center">
                                                Last updated: {formatLastUpdated(lastViewUpdate)}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2 mt-2 lg:mt-0">
                                <Button
                                    variant={sortBy === "name" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("name")}
                                    className="flex-1 sm:flex-none whitespace-nowrap shadow-sm text-sm"
                                    size="sm"
                                >
                                    Sort by Name
                                </Button>
                                <Button
                                    variant={sortBy === "oldest" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("oldest")}
                                    className="flex-1 sm:flex-none whitespace-nowrap shadow-sm text-sm"
                                    size="sm"
                                >
                                    Oldest First
                                </Button>
                                <Button
                                    variant={sortBy === "newest" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("newest")}
                                    className="flex-1 sm:flex-none whitespace-nowrap shadow-sm text-sm"
                                    size="sm"
                                >
                                    Newest First
                                </Button>
                                <Button
                                    variant={sortBy === "views" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("views")}
                                    className="flex-1 sm:flex-none whitespace-nowrap shadow-sm text-sm"
                                    size="sm"
                                >
                                    Views (Highest First)
                                </Button>
                            </div>
                        </div>
                        <div className="relative">
                            <div className="overflow-x-auto">
                                <div className="max-h-[calc(100vh-300px)] md:max-h-[calc(100vh-320px)] overflow-y-auto rounded-md border shadow-sm">
                                    <table className="w-full border-collapse bg-white min-w-[900px] text-xs">
                                        <thead className="sticky top-0 bg-gray-100 border-b z-10">
                                            <tr>
                                                <th className="text-left p-2 font-semibold text-gray-700 whitespace-nowrap">Name</th>
                                                <th className="text-left p-2 font-semibold text-gray-700 whitespace-nowrap">Platforms</th>
                                                <th className="text-left p-2 font-semibold text-gray-700 whitespace-nowrap">Views</th>
                                                <th className="text-left p-2 font-semibold text-gray-700 whitespace-nowrap">Contact</th>
                                                <th className="text-left p-2 font-semibold text-gray-700 whitespace-nowrap">
                                                    Deal Structure
                                                    <span className="text-xs font-normal text-gray-500 block">Optional</span>
                                                </th>
                                                <th className="text-left p-2 font-semibold text-gray-700 whitespace-nowrap">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {renderTableContent()}
                                        </tbody>
                                    </table>
                                </div>
                                {renderPagination()}
                            </div>
                        </div>
                    </div>
                </div>

                {/* User Info Edit Dialog */}
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent className="max-w-md mx-auto">
                        <DialogHeader>
                            <DialogTitle>Edit Influencer</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="grid grid-cols-4 gap-4">
                                <div className="col-span-4">
                                    <label className="text-sm font-medium">Name</label>
                                    <Input
                                        value={editedData.name || ''}
                                        onChange={(e) => setEditedData({
                                            ...editedData,
                                            name: e.target.value
                                        })}
                                    />
                                </div>
                                <div className="col-span-4">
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
                                
                                <div className="col-span-4">
                                    <ContactMethod 
                                        contactMethods={editedData.contactMethods || []}
                                        onContactMethodsChange={(methods) => 
                                            setEditedData({
                                                ...editedData,
                                                contactMethods: methods
                                            })
                                        }
                                    />
                                </div>
                                
                                <div className="col-span-4">
                                    <label className="text-sm font-medium">Email (Optional)</label>
                                    <Input
                                        value={editedData.email || ''}
                                        onChange={(e) => setEditedData({
                                            ...editedData,
                                            email: e.target.value
                                        })}
                                    />
                                </div>
                            </div>
                            <div className="flex justify-between gap-3 pt-3 border-t">
                                <Button 
                                    variant="destructive" 
                                    onClick={() => setShowRemoveDialog(true)}
                                >
                                    Remove Influencer
                                </Button>
                                <div className="flex gap-3">
                                    <Button variant="outline" onClick={handleCloseDialog}>
                                        Cancel
                                    </Button>
                                    <Button onClick={handleSaveChanges}>
                                        Save Changes
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Combined Deals & Links Dialog */}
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
                                                                        // Parse values to ensure they're numbers
                                                                        const amountPerView = parseFloat(deal.amountPerView) || 0;
                                                                        const viewThreshold = parseInt(deal.viewThreshold) || 0;
                                                                        const maxAmount = parseFloat(deal.maxAmount) || 0;
                                                                        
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
                                                        </Button>
                                                    </div>
                                                    <div className="max-h-28 overflow-y-auto">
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
                                                                            <span className="text-gray-500">
                                                                                {new Intl.NumberFormat().format(link.viewCount || 0)} views
                                                                            </span>
                                                                        </div>
                                                                    ))}
                                                            </div>
                                                        ) : (
                                                            <div className="text-xs text-gray-500 italic py-1">No promo links for this deal</div>
                                                        )}
                                                    </div>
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
                                            <div className="flex items-center gap-2">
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
                                            <Button 
                                                variant="outline" 
                                                onClick={handleRefreshViews}
                                                disabled={isUpdatingViews}
                                                className="h-8 text-xs"
                                                size="sm"
                                            >
                                                {isUpdatingViews ? 'Updating...' : 'Refresh Views'}
                                            </Button>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-sm font-medium mb-2 block">Add Promo Link</label>
                                                <div className="flex gap-2">
                                                    <Input
                                                        type="text"
                                                        placeholder="Enter URL"
                                                        className="flex-1 shadow-sm"
                                                        value={newLink}
                                                        onChange={(e) => setNewLink(e.target.value)}
                                                    />
                                                    <Button 
                                                        onClick={handleAddPromoLink}
                                                        className="whitespace-nowrap"
                                                    >
                                                        Add Link
                                                    </Button>
                                                </div>
                                                {linkError && <p className="text-red-500 text-xs mt-1">{linkError}</p>}
                                            </div>
                                        </div>
                                        
                                        <div className="mt-4">
                                            <h4 className="text-sm font-medium mb-2">Promo Links for Selected Deal</h4>
                                            <div className="border rounded-md overflow-hidden">
                                                <div className="max-h-48 overflow-y-auto">
                                                    {editedData.promoLinks?.filter(link => link.dealIndex === selectedDealIndex).length > 0 ? (
                                                        <div className="divide-y divide-gray-200">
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
                                                                        <div className="flex items-center">
                                                                            <div className="flex items-center text-xs text-gray-500 px-2 py-1 bg-gray-100 rounded-md mr-2">
                                                                                <span>{link.viewCount || 0} views</span>
                                                                            </div>
                                                                            <Button 
                                                                                size="sm"
                                                                                variant="ghost"
                                                                                onClick={() => {
                                                                                    // Find the actual index in the full promoLinks array
                                                                                    const actualIndex = editedData.promoLinks.findIndex(
                                                                                        l => l.url === link.url && l.dealIndex === selectedDealIndex
                                                                                    );
                                                                                    if (actualIndex >= 0) {
                                                                                        handleRemovePromoLink(actualIndex);
                                                                                    }
                                                                                }}
                                                                            >
                                                                                <Trash2 className="h-4 w-4 text-red-500" />
                                                                            </Button>
                                                                        </div>
                                                                    </div>
                                                                ))
                                                            }
                                                        </div>
                                                    ) : (
                                                        <div className="p-4 text-center text-sm text-gray-500">
                                                            No promo links for this deal yet
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div className="mt-4">
                                            <h4 className="text-sm font-medium mb-2">All Promo Links</h4>
                                            <div className="border rounded-md overflow-hidden">
                                                <div className="max-h-48 overflow-y-auto">
                                                    {editedData.promoLinks && editedData.promoLinks.length > 0 ? (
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
                                                                    const dealAmount = editedData.dealStructure && 
                                                                        editedData.dealStructure[link.dealIndex] ? 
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
                                                                                    variant="ghost" 
                                                                                    size="sm"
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
                                                    ) : (
                                                        <div className="p-4 text-center text-sm text-gray-500">
                                                            No promo links added yet
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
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
                    <AlertDialogContent className="w-full max-w-md mx-auto">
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