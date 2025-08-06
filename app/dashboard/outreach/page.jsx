'use client';
import { useState, useEffect, useMemo } from "react";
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
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination"
import { useUser } from "@clerk/nextjs"; // Add this import
import { ADMIN_EMAILS, isAdmin as isAdminFn } from "../../../admins";

export default function Outreach() {
    const [outreachInfluencers, setOutreachInfluencers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasFetched, setHasFetched] = useState(false); // Add this state
    const [sortBy, setSortBy] = useState("oldest");
    const [selectedInfluencer, setSelectedInfluencer] = useState(null);
    const [editedData, setEditedData] = useState({});
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [viewsFilter, setViewsFilter] = useState("");
    const [dateFilter, setDateFilter] = useState("");
    const [showRemoveDialog, setShowRemoveDialog] = useState(false);
    
    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const { user } = useUser(); // Add this
    const [isAdmin, setIsAdmin] = useState(null); // Change initial value to null

    useEffect(() => {
        if (user) {
            setIsAdmin(isAdminFn(user.primaryEmailAddress?.emailAddress));
        }
    }, [user]);

    const VALID_STAGES = [
        'active-deals',
        'completed',
        'negotiation',
        'outreach',
        'onboarding',
    ];

    const VALID_PLATFORMS = ['youtube', 'tiktok', 'instagram'];

    useEffect(() => {
        fetchOutreachInfluencers();
    }, []);

    // Fix infinite loop issue - only sort on initial load, not on every change to outreachInfluencers
    useEffect(() => {
        if (outreachInfluencers.length > 0 && !loading) {
            // Clone array before sorting to avoid modifying state directly
            const sorted = [...outreachInfluencers].sort((a, b) => {
                return new Date(a.createdAt) - new Date(b.createdAt);
            });
            // Just update the internal array without setting sort state
            setOutreachInfluencers(sorted);
            setSortBy("oldest");
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loading]); // Only depend on loading, not outreachInfluencers

    // Reset current page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, viewsFilter, dateFilter, sortBy]);

    const fetchOutreachInfluencers = async () => {
        setLoading(true); // always set loading true at start
        try {
            setLoading(true);
            const response = await fetch('/api/influencers');
            const result = await response.json();
            if (result.success) {
                let filteredInfluencers = result.data.filter(
                    (influencer) => influencer.current_stage === "outreach"
                );
                // Only filter for non-admins
                if (!isAdmin && user) {
                    filteredInfluencers = filteredInfluencers.filter(
                        (influencer) =>
                            influencer.added_by_email === user.primaryEmailAddress?.emailAddress
                    );
                }
                setOutreachInfluencers(filteredInfluencers);
            }
        } catch (error) {
            console.error('Error fetching influencers:', error);
            toast.error("Failed to load influencers");
        } finally {
            setLoading(false); // only set loading false after data is set
            setHasFetched(true); // Mark that we've completed fetching
        }
    };

    // Re-fetch influencers when isAdmin/user changes
    useEffect(() => {
        if (user && (isAdmin !== null)) {
            setLoading(true); // ensure loading is true before fetching
            fetchOutreachInfluencers();
        }
        // eslint-disable-next-line
    }, [isAdmin, user]);

    const sortInfluencers = (key) => {
        // Avoid directly modifying state
        let sorted = [...outreachInfluencers];
        
        if (key === "name") {
            sorted.sort((a, b) => a.name.localeCompare(b.name));
        } else if (key === "oldest") {
            sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        } else if (key === "newest") {
            sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }
        
        setOutreachInfluencers(sorted);
        setSortBy(key);
    };

    const handleEditClick = (influencer) => {
        setSelectedInfluencer(influencer);
        setEditedData({ ...influencer });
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
                const updatedInfluencers = outreachInfluencers.map(inf =>
                    inf._id === editedData._id ? result.data : inf  // Compare using _id
                );
                setOutreachInfluencers(updatedInfluencers);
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
                const updatedInfluencers = outreachInfluencers.map(inf =>
                    inf._id === editedData._id ? result.data : inf
                );
                setOutreachInfluencers(updatedInfluencers);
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

    // Memoize filtered results to improve performance
    const filteredInfluencers = useMemo(() => {
        return outreachInfluencers.filter(influencer => {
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
    }, [outreachInfluencers, searchQuery, viewsFilter, dateFilter]);

    // Get current page items
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentInfluencers = filteredInfluencers.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredInfluencers.length / itemsPerPage);

    // Change page
    const paginate = (pageNumber) => setCurrentPage(pageNumber);
    const nextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
    const prevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const renderInfluencerRow = (influencer) => (
        <tr 
            key={influencer._id} 
            className={`border-b last:border-b-0 hover:bg-blue-50 transition-colors ${
                influencer.current_stage === "removed" ? "bg-red-50 hover:bg-red-100" : ""
            }`}
        >
            <td className="p-2 sm:p-3 text-gray-800 font-medium whitespace-nowrap text-sm">
            <div className="relative group inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline">
    <Link href={`/influencer/${influencer._id}`}>
        {influencer.name}
    </Link>
    <ExternalLink className="w-4 h-4" />
    <div className="absolute bottom-full mb-1 hidden group-hover:block text-xs text-white bg-gray-800 px-2 py-1 rounded shadow-md">
        Visit profile
    </div>
</div>

            </td>
            <td className="p-2 sm:p-3 text-gray-700 whitespace-nowrap text-sm">{influencer.email || "-"}</td>
            <td className="p-2 sm:p-3 min-w-[100px] text-sm">
                <div className="flex flex-wrap gap-1">
                    {influencer.platforms && influencer.platforms.length > 0 ? (
                        influencer.platforms.map((platform, index) => (
                            <span
                                key={index}
                                className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full font-medium"
                            >
                                {platform}
                            </span>
                        ))
                    ) : (
                        <span className="text-gray-500 text-xs">-</span>
                    )}
                </div>
            </td>
            <td className="p-2 sm:p-3 text-gray-700 whitespace-nowrap text-sm">
                <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-900">
                        {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(influencer.estimatedViews || 0)}
                    </span>
                    <span className="text-xs text-gray-500">Views</span>
                </div>
            </td>
            <td className="p-2 sm:p-3 text-gray-700 whitespace-nowrap text-sm">
                <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-900">
                        {formatDate(influencer.createdAt)}
                    </span>
                    <span className="text-xs text-gray-500">Added</span>
                </div>
            </td>
            <td className="p-2 sm:p-3 whitespace-nowrap text-sm">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    influencer.current_stage === "outreach" 
                        ? "bg-indigo-100 text-indigo-800" 
                        : influencer.current_stage === "removed"
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                }`}>
                    {influencer.current_stage.replace(/-/g, ' ')}
                </span>
            </td>
            <td className="p-2 sm:p-3 whitespace-nowrap text-sm">
                <Button 
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditClick(influencer)}
                    className={`text-xs px-2 py-1 h-auto hover:bg-blue-50 hover:text-blue-700 transition-colors shadow-sm ${
                        influencer.current_stage === "removed" ? "opacity-50" : ""
                    }`}
                    disabled={influencer.current_stage === "removed"}
                >
                    Edit
                </Button>
            </td>
        </tr>
    );

    // Pagination component
    const renderPagination = () => {
        if (totalPages <= 1) return null;

        const pageNumbers = [];
        // Show max 5 page numbers
        const maxPages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxPages / 2));
        let endPage = Math.min(totalPages, startPage + maxPages - 1);
        
        if (endPage - startPage + 1 < maxPages) {
            startPage = Math.max(1, endPage - maxPages + 1);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            pageNumbers.push(i);
        }

        return (
            <Pagination className="mt-4">
                <PaginationContent>
                    <PaginationItem>
                        <PaginationPrevious 
                            onClick={prevPage} 
                            className={currentPage === 1 ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                            disabled={currentPage === 1}
                        />
                    </PaginationItem>
                    {startPage > 1 && (
                        <>
                            <PaginationItem>
                                <PaginationLink onClick={() => paginate(1)}>1</PaginationLink>
                            </PaginationItem>
                            {startPage > 2 && (
                                <PaginationItem>
                                    <span className="px-4 py-2">...</span>
                                </PaginationItem>
                            )}
                        </>
                    )}
                    {pageNumbers.map(number => (
                        <PaginationItem key={number}>
                            <PaginationLink 
                                isActive={currentPage === number}
                                onClick={() => paginate(number)}
                            >
                                {number}
                            </PaginationLink>
                        </PaginationItem>
                    ))}
                    {endPage < totalPages && (
                        <>
                            {endPage < totalPages - 1 && (
                                <PaginationItem>
                                    <span className="px-4 py-2">...</span>
                                </PaginationItem>
                            )}
                            <PaginationItem>
                                <PaginationLink onClick={() => paginate(totalPages)}>
                                    {totalPages}
                                </PaginationLink>
                            </PaginationItem>
                        </>
                    )}
                    <PaginationItem>
                        <PaginationNext 
                            onClick={nextPage} 
                            className={currentPage === totalPages ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                            disabled={currentPage === totalPages}
                        />
                    </PaginationItem>
                </PaginationContent>
            </Pagination>
        );
    };

    return (
        <div className="flex min-h-screen bg-gray-50">            
            <div className="flex min-h-screen bg-gray-50 w-full overflow-x-auto">
                <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    <h1 className="text-2xl font-bold mb-6 text-gray-800">Outreach</h1>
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
                            <div className="relative">
                                <div className="overflow-x-auto">
                                    <div className="max-h-[calc(100vh-260px)] md:max-h-[calc(100vh-280px)] overflow-y-auto rounded-md border shadow-sm">
                                        <table className="w-full table-auto border-collapse bg-white text-sm">
                                            <thead className="sticky top-0 bg-gray-100 border-b z-10">
                                                <tr>
                                                    <th className="text-left p-2 sm:p-3 font-semibold text-gray-700 text-xs">Name</th>
                                                    <th className="text-left p-2 sm:p-3 font-semibold text-gray-700 text-xs">Email</th>
                                                    <th className="text-left p-2 sm:p-3 font-semibold text-gray-700 text-xs min-w-[100px]">Platforms</th>
                                                    <th className="text-left p-2 sm:p-3 font-semibold text-gray-700 text-xs">Views</th>
                                                    <th className="text-left p-2 sm:p-3 font-semibold text-gray-700 text-xs">Date Added</th>
                                                    <th className="text-left p-2 sm:p-3 font-semibold text-gray-700 text-xs">Stage</th>
                                                    <th className="text-left p-2 sm:p-3 font-semibold text-gray-700 text-xs">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {currentInfluencers.length > 0 ? (
                                                    currentInfluencers.map((influencer, index) => 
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
                                                            colSpan="7" 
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
                                    
                                    <div className="mt-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                                        {filteredInfluencers.length > 0 && (
                                            <div className="text-xs text-gray-500">
                                                Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredInfluencers.length)} of {filteredInfluencers.length} influencers
                                            </div>
                                        )}
                                        
                                        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto">
                                            <Select
                                                value={itemsPerPage.toString()}
                                                onValueChange={(value) => {
                                                    setItemsPerPage(Number(value));
                                                    setCurrentPage(1);
                                                }}
                                            >
                                                <SelectTrigger className="w-[100px] h-8 text-xs">
                                                    <SelectValue placeholder="Per page" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="5">5 per page</SelectItem>
                                                    <SelectItem value="10">10 per page</SelectItem>
                                                    <SelectItem value="25">25 per page</SelectItem>
                                                    <SelectItem value="50">50 per page</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            
                                            {renderPagination()}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent className="w-[95vw] max-w-md mx-auto">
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
                                {/* ...rest of the form fields... */}
                            </div>
                            <div className="flex justify-between gap-3">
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