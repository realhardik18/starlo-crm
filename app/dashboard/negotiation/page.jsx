'use client';
import { useState, useEffect } from "react";
import Link from "next/link"; // Add Link import
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Sidenav from "@/components/Sidenav";
import { ExternalLink } from "lucide-react";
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
import { ADMIN_EMAILS, isAdmin as isAdminFn } from "../../../admins";

export default function Negotiation() {
    const { user } = useUser(); // Add this
    const [isAdmin, setIsAdmin] = useState(null); // Change initial value to null
    const [NegotiationInfluencers, setNegotiationInfluencers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasFetched, setHasFetched] = useState(false); // Add this state
    const [sortBy, setSortBy] = useState(null);
    const [sortDirection, setSortDirection] = useState("asc");
    const [selectedInfluencer, setSelectedInfluencer] = useState(null);
    const [editedData, setEditedData] = useState({});
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [viewsFilter, setViewsFilter] = useState("");
    const [showRemoveDialog, setShowRemoveDialog] = useState(false);
    const [dateFilter, setDateFilter] = useState("");
    const [viewsData, setViewsData] = useState({});
    const [lastViewUpdate, setLastViewUpdate] = useState(null);
    const [isUpdatingViews, setIsUpdatingViews] = useState(false);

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
            fetchNegotiationInfluencers();
        }
        // eslint-disable-next-line
    }, [isAdmin, user]);

    useEffect(() => {
        if (NegotiationInfluencers.length > 0) {
            fetchVideoViews();
        }
    }, [NegotiationInfluencers.length]);

    const fetchNegotiationInfluencers = async () => {
        setLoading(true); // always set loading true at start
        try {
            const response = await fetch('/api/influencers');
            const result = await response.json();
            if (result.success) {
                let filteredInfluencers = result.data.filter(
                    (influencer) => influencer.current_stage === "negotiation"
                );
                // Only filter for non-admins
                if (!isAdmin && user) {
                    filteredInfluencers = filteredInfluencers.filter(
                        (influencer) =>
                            influencer.added_by_email === user.primaryEmailAddress?.emailAddress
                    );
                }
                setNegotiationInfluencers(filteredInfluencers);
            }
        } catch (error) {
            console.error('Error fetching influencers:', error);
        } finally {
            setLoading(false); // only set loading false after data is set
            setHasFetched(true); // Mark that we've completed fetching
        }
    };

    const fetchVideoViews = async (forceUpdate = false) => {
        try {
            const response = await fetch(`/api/updateVideoViews${forceUpdate ? '?forceUpdate=true' : ''}`);
            const result = await response.json();
            
            if (result.success) {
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

    const handleRefreshViews = async () => {
        setIsUpdatingViews(true);
        try {
            const response = await fetch('/api/updateVideoViews?forceUpdate=true');
            const result = await response.json();
            
            if (result.success) {
                const viewsMap = {};
                result.data.influencers.forEach(influencer => {
                    viewsMap[influencer.influencerId] = {
                        totalViews: influencer.totalViews,
                        videos: influencer.videos
                    };
                });
                
                setViewsData(viewsMap);
                setLastViewUpdate(new Date());
                
                toast.success("View counts updated successfully");
            } else {
                throw new Error(result.error || "Failed to update view counts");
            }
        } catch (error) {
            console.error("Error updating view counts:", error);
            toast.error("Failed to update view counts");
        } finally {
            setIsUpdatingViews(false);
        }
    };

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

    const sortInfluencers = (key, direction = null) => {
        // If a direction is provided, update sort direction
        // If the same key is clicked again without specifying direction, toggle direction
        const newDirection = direction || 
            (key === sortBy ? (sortDirection === "asc" ? "desc" : "asc") : "asc");
        
        const sorted = [...NegotiationInfluencers].sort((a, b) => {
            let comparison = 0;
            if (key === "name") {
                comparison = a.name.localeCompare(b.name);
            } else if (key === "date") {
                comparison = new Date(a.createdAt) - new Date(b.createdAt);
            }
            // If descending, reverse the comparison
            return newDirection === "desc" ? -comparison : comparison;
        });
        
        setNegotiationInfluencers(sorted);
        setSortBy(key);
        setSortDirection(newDirection);
    };

    const handleEditClick = (influencer) => {
        setSelectedInfluencer(influencer);
        setEditedData({
            ...influencer,
            contactMethods: influencer.contactMethods || []
        });
        setIsDialogOpen(true);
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
                    _id: editedData._id,  // Use _id instead of id
                    ...editedData,
                    history: [...(editedData.history || []), historyEntry], // Append new history entry
                }),
            });

            const result = await response.json();

            if (result.success) {
                const updatedInfluencers = NegotiationInfluencers.map(inf =>
                    inf._id === editedData._id ? result.data : inf  // Compare using _id
                );
                setNegotiationInfluencers(updatedInfluencers);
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
                const updatedInfluencers = NegotiationInfluencers.map(inf =>
                    inf._id === editedData._id ? result.data : inf
                );
                setNegotiationInfluencers(updatedInfluencers);
                handleCloseDialog();
                setShowRemoveDialog(false);
                toast.success("Influencer removed successfully");
            }
        } catch (error) {
            console.error('Error removing influencer:', error);
            toast.error(error.message);
        }
    };

    const getDateFilterRange = () => {
        const today = new Date();
        const ranges = {
            "last7days": new Date(today.setDate(today.getDate() - 7)),
            "last30days": new Date(today.setDate(today.getDate() - 23)), // 7 + 23 = 30
            "last90days": new Date(today.setDate(today.getDate() - 60))  // 30 + 60 = 90
        };
        return ranges[dateFilter] || null;
    };

    const filteredInfluencers = NegotiationInfluencers.filter(influencer => {
        const searchLower = searchQuery.toLowerCase();
        const matchesSearch = influencer.name?.toLowerCase().includes(searchLower) ||
            influencer.email?.toLowerCase().includes(searchLower) ||
            influencer.platforms?.some(platform => 
                platform.toLowerCase().includes(searchLower)
            );
            
        const matchesViews = !viewsFilter || 
            (viewsFilter === "lt10k" && influencer.estimatedViews < 10000) ||
            (viewsFilter === "10k-100k" && influencer.estimatedViews >= 10000 && influencer.estimatedViews < 100000) ||
            (viewsFilter === "gt100k" && influencer.estimatedViews >= 100000);
            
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

    const renderInfluencerRow = (influencer) => (
        <tr 
            key={influencer._id} 
            className={`border-b last:border-b-0 hover:bg-blue-50 transition-colors ${
                influencer.current_stage === "removed" ? "bg-red-50 hover:bg-red-100" : ""
            }`}
        >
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
                    {influencer.platforms.map((platform, index) => (
                        <span
                            key={index}
                            className="inline-block bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-medium"
                        >
                            {platform}
                        </span>
                    ))}
                </div>
            </td>
            <td className="p-3 sm:p-4 text-gray-700">
                <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-900">
                        {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(influencer.estimatedViews || 0)}
                    </span>
                    <span className="text-xs text-gray-500">Expected views</span>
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
                                    {method.value}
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
                {influencer.dealStructure && influencer.dealStructure.length > 0 ? (
                    <div className="flex flex-col space-y-1">
                        <div className="flex items-center space-x-2">
                            <span className="font-semibold text-sm">${influencer.dealStructure[0].amount || 'N/A'}</span>
                            <span className="text-xs text-gray-500">for {influencer.dealStructure[0].totalVideos || 'N/A'} videos</span>
                        </div>
                        {influencer.dealStructure[0].clicksPerThousand && (
                            <div className="text-xs text-blue-600 font-medium">
                                {influencer.dealStructure[0].clicksPerThousand} CPM
                            </div>
                        )}
                    </div>
                ) : (
                    <span className="text-xs text-gray-500">No deal structure</span>
                )}
            </td>
            <td className="p-3 sm:p-4">
                <span className={`text-sm px-2.5 py-1 rounded-full font-medium ${
                    influencer.current_stage === "negotiation" 
                        ? "bg-indigo-100 text-indigo-800" 
                        : influencer.current_stage === "removed"
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                }`}>
                    {influencer.current_stage.replace(/-/g, ' ')}
                </span>
            </td>
            <td className="p-3 sm:p-4">
                <Button 
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditClick(influencer)}
                    className={`text-xs px-3 py-1.5 hover:bg-blue-50 hover:text-blue-700 transition-colors shadow-sm ${
                        influencer.current_stage === "removed" ? "opacity-50" : ""
                    }`}
                    disabled={influencer.current_stage === "removed"}
                >
                    Edit
                </Button>
            </td>
        </tr>
    );

    return (
        <div className="flex min-h-screen bg-gray-50">            
            <div className="flex min-h-screen bg-gray-50 w-full overflow-x-auto">
                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    <h1 className="text-2xl font-bold mb-6 text-gray-800">Negotiation</h1>
                    <div className="bg-white p-4 md:p-6 rounded-lg shadow-lg border border-gray-100">
                        <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
                            <div className="flex flex-col sm:flex-row gap-4 flex-1 w-full">
                                <Input
                                    type="text"
                                    placeholder="Filter influencers..."
                                    className="w-full sm:max-w-sm shadow-sm"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                <div className="flex flex-wrap sm:flex-nowrap gap-3">
                                    <Select
                                        value={viewsFilter || "all"}
                                        onValueChange={setViewsFilter}
                                    >
                                        <SelectTrigger className="w-full sm:w-[150px] shadow-sm">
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
                                        <SelectTrigger className="w-full sm:w-[150px] shadow-sm">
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
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    variant={sortBy === "name" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("name")}
                                    className="flex-1 sm:flex-none shadow-sm whitespace-nowrap"
                                >
                                    Sort by Name
                                </Button>
                                <Button
                                    variant={sortBy === "date" && sortDirection === "asc" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("date", "asc")}
                                    className="flex-1 sm:flex-none shadow-sm whitespace-nowrap"
                                >
                                    Oldest First
                                </Button>
                                <Button
                                    variant={sortBy === "date" && sortDirection === "desc" ? "default" : "outline"}
                                    onClick={() => sortInfluencers("date", "desc")}
                                    className="flex-1 sm:flex-none shadow-sm whitespace-nowrap"
                                >
                                    Newest First
                                </Button>
                            </div>
                        </div>
                        {loading ? (
                            <div className="flex justify-center items-center h-40">
                                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                            </div>
                        ) : !hasFetched ? (
                            <div className="flex justify-center items-center h-40">
                                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                            </div>
                        ) : (
                            <div className="relative overflow-x-auto">
                                <div className="max-h-[calc(100vh-220px)] md:max-h-[calc(100vh-280px)] overflow-y-auto rounded-md border shadow-sm">
                                    <table className="w-full border-collapse bg-white min-w-[800px]">
                                        <thead className="sticky top-0 bg-gray-100 border-b z-10">
                                            <tr>
                                                <th className="text-left p-3 sm:p-4 font-semibold text-gray-700 text-sm">Name</th>
                                                <th className="text-left p-3 sm:p-4 font-semibold text-gray-700 text-sm">Platforms</th>
                                                <th className="text-left p-3 sm:p-4 font-semibold text-gray-700 text-sm">Views</th>
                                                <th className="text-left p-3 sm:p-4 font-semibold text-gray-700 text-sm">Contact Methods</th>
                                                <th className="text-left p-3 sm:p-4 font-semibold text-gray-700 text-sm">
                                                    Deal Structure
                                                    <span className="text-xs font-normal text-gray-500 block">Optional</span>
                                                </th>
                                                <th className="text-left p-3 sm:p-4 font-semibold text-gray-700 text-sm">Stage</th>
                                                <th className="text-left p-3 sm:p-4 font-semibold text-gray-700 text-sm">Actions</th>
                                            </tr>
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
                                                        colSpan="6" 
                                                        className="text-center p-10 text-gray-500"
                                                    >
                                                        <div className="flex flex-col items-center justify-center">
                                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-400 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                            </svg>
                                                            <p className="text-gray-700 font-medium">No influencers found</p>
                                                            <p className="text-gray-500 text-sm mt-1">Try adjusting your filters</p>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                                {filteredInfluencers.length > 0 && (
                                    <div className="mt-3 text-sm text-gray-500">
                                        Showing {filteredInfluencers.length} of {NegotiationInfluencers.length} influencers
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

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
                                {/* ...rest of the form fields... */}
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

                <AlertDialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
                    <AlertDialogContent className="w-[95vw] max-w-md mx-auto">
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action will mark the influencer as removed. You can't undo this action.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <Button variant="outline" onClick={() => setShowRemoveDialog(false)}>
                                Cancel
                            </Button>
                            <Button variant="destructive" onClick={handleRemoveInfluencer}>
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