"use client"

import React, { useState, useEffect, useMemo } from "react"
import {
  BarChart3,
  Home,
  Users,
  MessageSquare,
  Calendar,
  Settings,
  PieChart,
  LogOut,
  UserPlus,
  Send,
  FileCodeIcon as FileContract,
  ClipboardCheck,
  Briefcase,
  Megaphone,
  CheckCircle,
  SearchIcon,
} from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Chart } from "react-chartjs-2";
import { saveAs } from "file-saver";
import Link from "next/link"
import { isAdmin } from "../admins";
import { useUser } from "@clerk/nextjs"; // <-- Add this import
import { Pagination } from "@/components/ui/pagination"

// Register required Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend);

const SidebarHeader = ({ className, ...props }) => (
  <div data-sidebar="header" className={`flex flex-col gap-2 p-2 ${className}`} {...props} />
)

const SidebarContent = ({ className, ...props }) => (
  <div
    data-sidebar="content"
    className={`flex min-h-0 flex-1 flex-col gap-2 overflow-auto ${className} md:w-64 w-full`}
    {...props}
  />
)

const SidebarFooter = ({ className, ...props }) => (
  <div data-sidebar="footer" className={`flex flex-col gap-2 p-2 ${className}`} {...props} />
)

const SidebarGroup = ({ className, ...props }) => (
  <div data-sidebar="group" className={`relative flex w-full min-w-0 flex-col p-2 ${className}`} {...props} />
)

const SidebarGroupLabel = ({ className, ...props }) => (
  <div
    data-sidebar="group-label"
    className={`flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ${className}`}
    {...props}
  />
)

const SidebarGroupContent = ({ className, ...props }) => (
  <div data-sidebar="group-content" className={`w-full text-sm ${className}`} {...props} />
)

const SidebarMenu = ({ className, ...props }) => (
  <ul data-sidebar="menu" className={`flex w-full min-w-0 flex-col gap-1 ${className}`} {...props} />
)

const SidebarMenuItem = ({ className, ...props }) => (
  <li data-sidebar="menu-item" className={`group/menu-item relative ${className}`} {...props} />
)

const SidebarMenuButton = ({ className, isActive, ...props }) => (
  <button
    data-sidebar="menu-button"
    data-active={isActive}
    className={`flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground ${className}`}
    {...props}
  />
)

const SidebarSeparator = ({ className, ...props }) => (
  <div data-sidebar="separator" className={`mx-2 w-auto h-px bg-sidebar-border ${className}`} {...props} />
)

// Main components
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkIfMobile()
    window.addEventListener("resize", checkIfMobile)
    return () => {
      window.removeEventListener("resize", checkIfMobile)
    }
  }, [])

  return isMobile
}

// Menu items
const mainItems = [
  {
    title: "Dashboard",
    url: "#",
    icon: Home,
    isActive: true,
  },
  {
    title: "Influencers",
    url: "#",
    icon: Users,
  },
  {
    title: "Campaigns",
    url: "#",
    icon: PieChart,
  },
  {
    title: "Messages",
    url: "#",
    icon: MessageSquare,
  },
  {
    title: "Calendar",
    url: "#",
    icon: Calendar,
  },
  {
    title: "Analytics",
    url: "#",
    icon: BarChart3,
  },
]

const settingsItems = [
  {
    title: "Settings",
    url: "#",
    icon: Settings,
  },
]

const statusData = [
  {
    title: "Add Person",
    count: 1,
    icon: UserPlus,
    color: "bg-blue-100 text-blue-700",
  },
  {
    title: "Outreach",
    count: 1,
    icon: Send,
    color: "bg-purple-100 text-purple-700",
  },
  {
    title: "Negotiation",
    count: 1,
    icon: FileContract,
    color: "bg-amber-100 text-amber-700",
  },
  {
    title: "Onboarding",
    count: 0,
    icon: ClipboardCheck,
    color: "bg-green-100 text-green-700",
  },
  {
    title: "Active Deals",
    count: 1,
    icon: Briefcase,
    color: "bg-cyan-100 text-cyan-700",
  },
  {
    title: "Completed",
    count: 1,
    icon: CheckCircle,
    color: "bg-emerald-100 text-emerald-700",
  },
]

const activities = [
  {
    name: "TikTok Star",
    action: "Added to Add Person",
    time: "Apr 8, 11:45 PM",
    avatar: "TS",
    color: "bg-blue-500",
  },
  {
    name: "Instagram Influencer",
    action: "Added to Outreach",
    time: "Apr 8, 11:45 PM",
    avatar: "II",
    color: "bg-purple-500",
  },
  {
    name: "YouTube Creator",
    action: "Added to Negotiation",
    time: "Apr 8, 11:45 PM",
    avatar: "YC",
    color: "bg-amber-500",
  },
  {
    name: "Multi-Platform Creator",
    action: "Added to Active Deals",
    time: "Apr 8, 11:45 PM",
    avatar: "MP",
    color: "bg-cyan-500",
  },
  {
    name: "Completed Campaign",
    action: "Added to Completed",
    time: "Apr 8, 11:45 PM",
    avatar: "CC",
    color: "bg-emerald-500",
  },
]

// Dashboard Header Component
function DashboardHeader({ heading, subheading }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>
      {subheading && <p className="text-muted-foreground">{subheading}</p>}
    </div>
  )
}

// Status Cards Component
function StatusCards({ statusData }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
      {statusData.map((status) => (
        <Card key={status.title} className="overflow-hidden border-none hover:shadow-md transition-all duration-300 bg-white relative">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">{status.title}</CardTitle>
              <div className={`rounded-full p-1.5 ${status.color}`}>
                <status.icon className="h-4 w-4" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-3xl font-bold">{status.count}</div>
            <div className="text-xs text-muted-foreground">{status.count === 1 ? "Influencer" : "Influencers"}</div>
          </CardContent>
          {/* Progress indicator at the bottom */}
          <div className="h-1 w-full bg-gray-100 absolute bottom-0 left-0">
            <div 
              className={`h-full ${status.color.split(' ')[0]}`} 
              style={{ width: `${Math.min(100, status.count * 10)}%` }}
            ></div>
          </div>
        </Card>
      ))}
    </div>
  )
}

// Performance Chart Component
function PerformanceChart({ influencers }) {
  const [timeFilter, setTimeFilter] = useState('all'); // 'all', 'daily', 'weekly', 'monthly'
  
  const getUserPerformance = () => {
    if (!influencers || influencers.length === 0) return [];

    // Filter influencers based on time period
    const filteredInfluencers = influencers.filter(influencer => {
      if (timeFilter === 'all') return true;
      
      // Get the most recent history entry date
      const latestHistory = influencer.history && influencer.history.length > 0 
        ? new Date(influencer.history[0].date) 
        : new Date(influencer.createdAt || influencer.updatedAt);
      
      const now = new Date();
      
      if (timeFilter === 'daily') {
        // Last 24 hours
        return (now - latestHistory) <= 24 * 60 * 60 * 1000;
      } else if (timeFilter === 'weekly') {
        // Last 7 days
        return (now - latestHistory) <= 7 * 24 * 60 * 60 * 1000;
      } else if (timeFilter === 'monthly') {
        // Last 30 days
        return (now - latestHistory) <= 30 * 24 * 60 * 60 * 1000;
      }
      
      return true;
    });

    // Map email addresses to friendly display names
    const emailToNameMap = {
      "Unknown": "Sab",
      "contactappwave@gmail.com": "Janine",
      "mrketrlabs@gmail.com": "Abbott"
    };

    const userStats = {};
    filteredInfluencers.forEach((influencer) => {
      const addedByEmail = influencer.added_by_email || "Unknown";
      if (!userStats[addedByEmail]) {
        userStats[addedByEmail] = {
          count: 0,
          totalViews: 0,
          platforms: new Set(),
          recentInfluencers: []
        };
      }
      userStats[addedByEmail].count += 1;
      userStats[addedByEmail].totalViews += (influencer.estimatedViews || 0);
      influencer.platforms?.forEach(p => userStats[addedByEmail].platforms.add(p));
      userStats[addedByEmail].recentInfluencers.push({
        name: influencer.name,
        views: influencer.estimatedViews
      });
    });

    return Object.entries(userStats)
      .map(([email, stats]) => ({
        name: emailToNameMap[email] || email, // Use the friendly name if available
        email: email, // Keep the original email for reference
        ...stats,
        platforms: Array.from(stats.platforms),
        recentInfluencers: stats.recentInfluencers.slice(0, 3)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  };

  const userPerformance = getUserPerformance();
  const maxCount = userPerformance.length > 0 
    ? Math.max(...userPerformance.map((user) => user.count)) 
    : 1;

  const barColors = ["bg-blue-500", "bg-green-500", "bg-purple-500"];
  const hoverColors = ["bg-blue-600", "bg-green-600", "bg-purple-600"];
  
  // Get the label for the time period
  const getTimeFilterLabel = () => {
    switch(timeFilter) {
      case 'daily': return 'Today';
      case 'weekly': return 'This Week';
      case 'monthly': return 'This Month';
      default: return 'All Time';
    }
  };

  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Team Performance</CardTitle>
            <CardDescription>Top contributors by number of influencers</CardDescription>
          </div>
          <div className="self-end">
            <div className="bg-gray-100 rounded-lg p-1 inline-flex shadow-sm">
              {[
                { value: 'all', label: 'All' },
                { value: 'monthly', label: 'Monthly' },
                { value: 'weekly', label: 'Weekly' },
                { value: 'daily', label: 'Daily' }
              ].map((period) => (
                <button
                  key={period.value}
                  onClick={() => setTimeFilter(period.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 
                    ${timeFilter === period.value 
                      ? 'bg-white text-primary shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                    }`}
                  aria-current={timeFilter === period.value ? 'page' : undefined}
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 pt-4">
        <div className="text-sm font-medium text-center mb-6">
          <span className="inline-flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${timeFilter !== 'all' ? 'bg-emerald-500' : 'bg-gray-300'}`}></span>
            <span className={timeFilter !== 'all' ? 'text-emerald-700' : 'text-gray-500'}>
              {getTimeFilterLabel()}
            </span>
          </span>
        </div>
        <div className="flex justify-around items-end h-64">
          {userPerformance.length > 0 ? (
            userPerformance.map((user, index) => (
              <div key={index} className="text-center flex flex-col items-center group relative">
                <div className="relative w-16 flex flex-col items-center justify-end">
                  <div
                    className={`w-12 rounded-t-md transition-all duration-300 cursor-pointer ${barColors[index]} hover:${hoverColors[index]}`}
                    style={{ 
                      height: `${Math.max((user.count / maxCount) * 180, 30)}px` 
                    }}
                  >
                    {/* Hover Card */}
                    <div className="absolute opacity-0 group-hover:opacity-100 transition-opacity -right-48 bottom-0 w-56 bg-white p-4 rounded-lg shadow-lg text-left z-10 border">
                      <h4 className="font-semibold text-sm mb-2">{user.name}</h4>
                      <div className="space-y-2 text-xs">
                        <p className="flex justify-between">
                          <span className="text-gray-600">Influencers:</span>
                          <span className="font-medium">{user.count}</span>
                        </p>
                        <p className="flex justify-between">
                          <span className="text-gray-600">Platforms:</span>
                          <span className="font-medium">{user.platforms.join(', ') || 'None'}</span>
                        </p>
                        <div className="pt-1 border-t">
                          <p className="text-gray-600 mb-1">Recent influencers:</p>
                          <ul className="list-disc list-inside">
                            {user.recentInfluencers.slice(0, 2).map((inf, i) => (
                              <li key={i} className="truncate">{inf.name}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="absolute -top-6 text-sm font-medium">{user.count}</div>
                </div>
                <div className="mt-2 w-24">
                  <p className="text-sm font-medium truncate">
                    {user.name}
                  </p>
                  <p className="text-xs text-muted-foreground">Influencers</p>
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center w-full h-full gap-2">
              <div className="text-gray-300">
                <BarChart3 className="h-12 w-12" />
              </div>
              <p className="text-sm text-muted-foreground text-center">No data available for this time period</p>
              <p className="text-xs text-muted-foreground">Try selecting a different time range</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// Activity Feed Component
function ActivityFeed({ activities }) {
  // Format the time to be more readable
  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) {
      return diffMins === 1 ? '1 minute ago' : `${diffMins} minutes ago`;
    } else if (diffHours < 24) {
      return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
    } else if (diffDays < 7) {
      return diffDays === 1 ? 'Yesterday' : `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    }
  };
  
  return (
    <Card className="h-full flex flex-col border-none shadow-md hover:shadow-lg transition-all duration-300 bg-white">
      <CardHeader className="pb-2 border-b">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Recent Activity</CardTitle>
            <CardDescription>Latest updates from your influencer pipeline</CardDescription>
          </div>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full">
            <span className="sr-only">Refresh</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden p-0">
        <div 
          className="space-y-0 overflow-y-auto h-64 custom-scrollbar"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#e2e8f0 transparent'
          }}
        >
          {activities && activities.length > 0 ? (
            activities.map((activity, index) => (
              <div key={index} className="flex items-start gap-4 p-4 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0">
                <div className="relative">
                  <Avatar className="h-9 w-9 border-2 border-background shadow-sm">
                    <AvatarImage src={`/placeholder.svg?text=${activity.avatar || 'NA'}`} alt={activity.name} />
                    <AvatarFallback className={`${activity.color || 'bg-gray-500'} text-white`}>
                      {activity.avatar || activity.name?.charAt(0) || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-white"></span>
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium leading-none">{activity.name}</p>
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800">
                      {formatTimeAgo(activity.time)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{activity.action}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <div className="rounded-full bg-gray-100 p-3 mb-3">
                <MessageSquare className="h-6 w-6 text-gray-400" />
              </div>
              <h3 className="text-sm font-medium text-gray-900">No Recent Activity</h3>
              <p className="text-xs text-gray-500 mt-1">
                Activities will appear here when influencers are added or moved through the pipeline.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// Dashboard Shell Component
function DashboardShell({ children }) {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 py-3 px-4 bg-white shadow-sm backdrop-blur-sm bg-opacity-90">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-md bg-primary/10 p-1.5 text-primary">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold">Starlo-AI CRM Tool</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative hidden md:block max-w-sm">
              <SearchIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search influencers..."
                className="pl-8 w-72 bg-gray-50 focus:bg-white transition-colors"
              />
            </div>
            <Link href='/dashboard/active-deals'>
              <Button variant="default" className="flex items-center gap-2 text-sm shadow-sm">
                <Briefcase className="h-4 w-4" />
                <span className="hidden sm:inline">View Active Deals</span>
                <span className="sm:hidden">Deals</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1 p-4 md:p-6">
        <div className="mx-auto max-w-7xl space-y-6 md:space-y-8">{children}</div>
      </main>
      <footer className="py-4 px-6 border-t border-gray-100 bg-white text-center text-sm text-gray-500">
        <p>Starlo-AI CRM Tool Dashboard © {new Date().getFullYear()}</p>
      </footer>
    </div>
  )
}

// Add exportHistoryToCSV function
const exportHistoryToCSV = (influencers, selectedStage) => {
  // Make sure influencers is an array
  if (!Array.isArray(influencers)) {
    console.error('Influencers is not an array');
    return;
  }
  
  // Extract history data from all influencers
  const historyData = influencers.flatMap((influencer) => {
    if (!influencer.history || !Array.isArray(influencer.history)) return [];
    
    return influencer.history
      .filter(entry => selectedStage ? entry.stage === selectedStage : true)
      .map((entry) => ({
        name: influencer.name || "Unknown",
        email: influencer.email || "N/A",
        platforms: (influencer.platforms || []).join(", "),
        stage: entry.stage || "Unknown",
        action: entry.stage === "removed"
          ? `Removed by ${entry.action_owner || "Unknown"}`
          : `Moved to ${entry.stage || "Unknown"} by ${entry.action_owner || "Unknown"}`,
        action_owner: entry.action_owner || "Unknown",
        date: new Date(entry.date || Date.now()).toISOString().split('T')[0],
        time: new Date(entry.date || Date.now()).toISOString().split('T')[1].substring(0, 5)
      }));
  });
  
  // If no history data, show a message and return
  if (historyData.length === 0) {
    alert("No history data available for export");
    return;
  }
  
  // Create CSV header row from all possible keys in the data
  const headers = Object.keys(historyData[0]);
  
  // Create CSV content
  let csvContent = headers.join(",") + "\n";
  
  // Add data rows
  historyData.forEach(row => {
    const values = headers.map(header => {
      // Ensure values with commas are properly quoted
      const value = row[header] || "";
      return value.toString().includes(",") ? `"${value}"` : value;
    });
    csvContent += values.join(",") + "\n";
  });
  
  // Create and download the CSV file
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
  const fileName = selectedStage 
    ? `influencer-history-${selectedStage}-${new Date().toISOString().split('T')[0]}.csv`
    : `influencer-history-${new Date().toISOString().split('T')[0]}.csv`;
  
  saveAs(blob, fileName);
};

// Main Dashboard Component
const extractHistoryData = (influencers) => {
  // Make sure influencers is an array before trying to use flatMap
  if (!Array.isArray(influencers)) return [];
  
  const allHistory = influencers.flatMap((influencer) => {
    if (!influencer.history || !Array.isArray(influencer.history)) return [];
    
    return influencer.history.map((entry) => ({
      name: influencer.name || "Unknown Influencer",
      email: influencer.email || "N/A",
      action: entry.stage === "removed"
        ? `Removed by ${entry.action_owner || "Unknown"}`
        : `Moved to ${entry.stage || "Unknown"} by ${entry.action_owner || "Unknown"}`,
      actionOwnerEmail: entry.action_owner_email || "N/A", 
      time: entry.date ? new Date(entry.date).toLocaleString() : "Unknown date",
      stage: entry.stage || "Unknown",
    }));
  });
  
  return allHistory;
};

// Analytics Overview Component
function AnalyticsOverview({ influencers }) {
  // Memoize calculations to prevent unnecessary recalculations on re-renders
  const { totalSpend, totalViews, costPerThousandViews, totalCompletedViews } = useMemo(() => {
    // Calculate total spend from all deal structures
    let calculatedTotalSpend = 0;
    let calculatedTotalViews = 0;
    let calculatedCompletedViews = 0;
    
    influencers.forEach(influencer => {
      // Calculate spend from deal structure
      if (influencer.dealStructure && influencer.dealStructure.length > 0 && influencer.current_stage!="removed") {
        influencer.dealStructure.forEach(deal => {
          if (deal.amount) {
            calculatedTotalSpend += deal.amount;
          }
        });
      }
      if (influencer.promoLinks && influencer.promoLinks.length > 0 && influencer.current_stage!="removed") {
        influencer.promoLinks.forEach(link => {
          if (link.viewCount) {
            calculatedTotalViews += link.viewCount;
          }
        });
      }
      // Completed views
      if (influencer.current_stage === "completed" && influencer.promoLinks && influencer.promoLinks.length > 0) {
        influencer.promoLinks.forEach(link => {
          if (link.viewCount) {
            calculatedCompletedViews += link.viewCount;
          }
        });
      }
    });

    // Calculate CPM
    const calculatedCostPerThousandViews = calculatedTotalViews > 0 
      ? (calculatedTotalSpend / (calculatedTotalViews / 1000)).toFixed(2) 
      : 0;

    return {
      totalSpend: calculatedTotalSpend,
      totalViews: calculatedTotalViews,
      costPerThousandViews: calculatedCostPerThousandViews,
      totalCompletedViews: calculatedCompletedViews
    };
  }, [influencers]);

  // Format numbers for display
  const formatNumber = (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toLocaleString();
  };

  return (
    <div className="flex flex-row gap-4 w-full">
      {/* Total Spend */}
      <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 bg-white flex-1 min-w-0 h-[180px] flex flex-col justify-between items-center p-4">
        <CardContent className="flex flex-col items-center justify-center p-0 h-full w-full">
          <div className="flex flex-col items-center justify-center flex-1 w-full">
            <div className="p-2 rounded-full bg-green-100 text-green-700 mb-2">
              {/* Dollar icon */}
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-dollar-sign">
                <line x1="12" y1="2" x2="12" y2="22"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-primary">${formatNumber(totalSpend)}</h2>
            <p className="text-xs text-muted-foreground mt-1 text-center">Total Spend</p>
          </div>
          <div className="text-[11px] text-muted-foreground mt-2 w-full text-center">
            CPTV: <span className="font-medium">${costPerThousandViews}</span>
          </div>
        </CardContent>
      </Card>
      {/* Total Views */}
      <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 bg-white flex-1 min-w-0 h-[180px] flex flex-col justify-between items-center p-4">
        <CardContent className="flex flex-col items-center justify-center p-0 h-full w-full">
          <div className="flex flex-col items-center justify-center flex-1 w-full">
            <div className="p-2 rounded-full bg-blue-100 text-blue-700 mb-2">
              {/* Eye icon */}
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-eye">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-primary">{formatNumber(totalViews)}</h2>
            <p className="text-xs text-muted-foreground mt-1 text-center">Total Views</p>
          </div>
          <div className="text-[11px] text-muted-foreground mt-2 w-full text-center">
            Links: <span className="font-medium">{influencers.reduce((acc, inf) => acc + (inf.promoLinks?.length || 0), 0)}</span> &nbsp;|&nbsp; Inf: <span className="font-medium">{influencers.length}</span>
          </div>
        </CardContent>
      </Card>
      {/* Completed Views */}
      <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 bg-white flex-1 min-w-0 h-[180px] flex flex-col justify-between items-center p-4">
        <CardContent className="flex flex-col items-center justify-center p-0 h-full w-full">
          <div className="flex flex-col items-center justify-center flex-1 w-full">
            <div className="p-2 rounded-full bg-emerald-100 text-emerald-700 mb-2">
              {/* Check-circle icon */}
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-check-circle-2">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="m9 12 2 2 4-4"></path>
              </svg>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-primary">{formatNumber(totalCompletedViews)}</h2>
            <p className="text-xs text-muted-foreground mt-1 text-center">Completed Views</p>
          </div>
          <div className="text-[11px] text-muted-foreground mt-2 w-full text-center">
            Completed: <span className="font-medium">{influencers.filter(inf => inf.current_stage === "completed").length}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Dashboard() {
  const { user, isLoaded } = useUser(); // <-- Use Clerk's useUser
  const [influencers, setInfluencers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [showExport, setShowExport] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [selectedStage, setSelectedStage] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdminUser, setIsAdminUser] = useState(undefined); // undefined by default

  // Filtered history data based on selected stage
  const filteredHistoryData = selectedStage
    ? historyData.filter(entry => entry.stage === selectedStage)
    : historyData;

  // Pagination state for report table
  const [reportPage, setReportPage] = useState(1);
  const [reportPageSize, setReportPageSize] = useState(10);
  const pagedHistoryData = filteredHistoryData.slice((reportPage-1)*reportPageSize, reportPage*reportPageSize);
  const totalReportPages = Math.ceil(filteredHistoryData.length / reportPageSize);

  // Valid stages in the system
  const validStages = [
    'onboarding', 
    'negotiation', 
    'outreach', 
    'active-deals', 
    'completed', 
    'removed'
  ];

  useEffect(() => {
    fetchInfluencers();
  }, []);

  useEffect(() => {
    // Use Clerk user object for admin check
    if (user && user.primaryEmailAddress && user.primaryEmailAddress.emailAddress) {
      setIsAdminUser(isAdmin(user.primaryEmailAddress.emailAddress));
    } else {
      setIsAdminUser(false);
    }
  }, [user]);

  const fetchInfluencers = async () => {
    try {
      const response = await fetch('/api/influencers');
      const result = await response.json();
      if (result.success) {
        setInfluencers(result.data);
        if (showExport) {
          extractHistoryData(result.data);
        }
      }
    } catch (error) {
      console.error('Error fetching influencers:', error);
    } finally {
      setLoading(false);
    }
  };

  const extractHistoryData = (influencers) => {
    const allHistory = influencers.flatMap((influencer) =>
      influencer.history.map((entry) => ({
        name: influencer.name,
        action: entry.stage === "removed"
          ? `Removed by ${entry.action_owner}`
          : `Moved to ${entry.stage} by ${entry.action_owner}`,
        time: new Date(entry.date).toLocaleString(),
        stage: entry.stage,
      }))
    );
    setHistoryData(allHistory);
  };

  const toggleExportSection = () => {
    setShowExport(!showExport);
    if (!showExport) {
      extractHistoryData(influencers);
    }
  };

  // Filtering logic similar to active-deals page
  const getVisibleInfluencers = () => {
    if (!currentUser) return influencers;
    // Use isAdmin to check admin status
    if (isAdmin(currentUser.email)) return influencers;
    // Only show influencers added by the current user
    return influencers.filter(
      (inf) => inf.added_by_email === currentUser.email
    );
  };

  const visibleInfluencers = getVisibleInfluencers();

  const getStatusCounts = (influencersArg) => {
    const counts = {
      onboarding: 0,
      negotiation: 0,
      outreach: 0,
      "active-deals": 0,
      completed: 0,
    };

    influencersArg.forEach((influencer) => {
      const currentStage = influencer.current_stage;
      counts[currentStage] = (counts[currentStage] || 0) + 1;
    });

    return counts;
  };

  const getRecentActivities = (influencersArg) => {
    // Make sure influencers is defined and is an array
    if (!Array.isArray(influencersArg)) return [];
    
    const allHistory = influencersArg.flatMap((influencer) => {
      // Skip if influencer doesn't have a history array
      if (!influencer.history || !Array.isArray(influencer.history)) return [];
      
      return influencer.history.map((entry, index) => {
        // Determine the action description
        let actionText;
        if (entry.stage === "removed") {
          actionText = `Removed by ${entry.action_owner || "Unknown"}`;
        } else if (index === 0) {
          actionText = `Added to ${entry.stage || "Unknown"} by ${entry.action_owner || "Unknown"}`;
        } else {
          actionText = `Moved to ${entry.stage || "Unknown"} by ${entry.action_owner || "Unknown"}`;
        }

        // Generate avatar text
        let avatarText = "NA";
        if (influencer.name) {
          avatarText = influencer.name
            .split(" ")
            .filter(part => part.length > 0)
            .map((n) => n[0])
            .join("")
            .substring(0, 2);
        }

        // Determine color based on platform
        let avatarColor = "bg-gray-500";
        if (influencer.platforms && Array.isArray(influencer.platforms)) {
          if (influencer.platforms.includes("tiktok")) {
            avatarColor = "bg-blue-500";
          } else if (influencer.platforms.includes("instagram")) {
            avatarColor = "bg-pink-500";
          } else if (influencer.platforms.includes("youtube")) {
            avatarColor = "bg-red-500";
          } else {
            avatarColor = "bg-purple-500";
          }
        }

        return {
          name: influencer.name || "Unknown Influencer",
          action: actionText,
          time: entry.date || new Date().toISOString(),
          avatar: avatarText,
          color: avatarColor,
        };
      });
    });

    // Sort by time (most recent first) and return the top 5
    return allHistory
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 5);
  };

  const counts = getStatusCounts(visibleInfluencers);
  const updatedStatusData = statusData.map((status) => ({
    ...status,
    count: counts[status.title.toLowerCase().replace(/ /g, "-")] || 0,
  }));

  // Update activities with real data
  const recentActivities = getRecentActivities(visibleInfluencers);

  const getPlatformDistribution = () => {
    const platformCounts = { youtube: 0, tiktok: 0, instagram: 0 };
    visibleInfluencers.forEach((influencer) => {
      influencer.platforms.forEach((platform) => {
        platformCounts[platform] = (platformCounts[platform] || 0) + 1;
      });
    });
    return platformCounts;
  };

  const platformData = getPlatformDistribution();
  const pieChartData = {
    labels: Object.keys(platformData),
    datasets: [
      {
        data: Object.values(platformData),
        backgroundColor: ["#FF6384", "#36A2EB", "#FFCE56"],
        hoverBackgroundColor: ["#FF6384", "#36A2EB", "#FFCE56"],
      },
    ],
  };

  // CSS for custom scrollbar
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      .custom-scrollbar::-webkit-scrollbar {
        width: 5px;
      }
      .custom-scrollbar::-webkit-scrollbar-track {
        background: transparent;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb {
        background-color: #e2e8f0;
        border-radius: 20px;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb:hover {
        background-color: #cbd5e1;
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);  

  // Determine the number of columns for the analytics row
  const analyticsGridCols = isAdminUser === true ? "md:grid-cols-4" : "md:grid-cols-3";

  return (
    <DashboardShell>
      <div className="flex flex-col gap-6">
        <DashboardHeader 
          heading="Dashboard" 
          subheading={`Monitoring ${visibleInfluencers.length} influencers in your pipeline`} 
        />
        {/* Show loading spinner before data loads */}
        {loading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            {/* Only show analytics cards in the Overview tab, not above */}
            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-100">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="mb-6 grid w-full grid-cols-2 max-w-md">
                  <TabsTrigger value="overview" className="rounded-l-md">Overview</TabsTrigger>
                  <TabsTrigger value="reports" className="rounded-r-md">Reports</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="space-y-8 mt-2 animate-fadeIn">
                  <AnalyticsOverview influencers={visibleInfluencers} />
                  <StatusCards statusData={updatedStatusData} />
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <PerformanceChart influencers={visibleInfluencers} />
                    <ActivityFeed activities={recentActivities} />
                  </div>
                </TabsContent>
                <TabsContent value="reports" className="space-y-8 mt-2 animate-fadeIn">
                  <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 bg-white overflow-hidden">
                    <CardHeader className="border-b pb-3">
                      <CardTitle>Reports</CardTitle>
                      <CardDescription>Generate and view detailed reports about your influencers and campaigns.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-6">
                      <div className="space-y-6">
                        <div>
                          <h3 className="text-lg font-medium mb-4">Export History by Stage</h3>
                          <div className="flex flex-wrap gap-2 mb-6">
                            <Button 
                              variant={selectedStage === null ? "default" : "outline"} 
                              onClick={() => setSelectedStage(null)}
                              size="sm"
                              className="rounded-full"
                            >
                              All Stages
                            </Button>
                            {validStages.map(stage => (
                              <Button 
                                key={stage}
                                variant={selectedStage === stage ? "default" : "outline"} 
                                onClick={() => setSelectedStage(stage)}
                                size="sm"
                                className="rounded-full"
                              >
                                {stage.charAt(0).toUpperCase() + stage.slice(1).replace('-', ' ')}
                              </Button>
                            ))}
                          </div>
                          <Button 
                            onClick={() => exportHistoryToCSV(visibleInfluencers, selectedStage)}
                            className="gap-2"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-download">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                              <polyline points="7 10 12 15 17 10"/>
                              <line x1="12" y1="15" x2="12" y2="3"/>
                            </svg>
                            Export {selectedStage ? `${selectedStage.charAt(0).toUpperCase() + selectedStage.slice(1).replace('-', ' ')}` : 'All'} to CSV
                          </Button>
                        </div>
                        
                        {filteredHistoryData.length > 0 && (
                          <div>
                            <h3 className="text-lg font-medium mb-4">Preview ({filteredHistoryData.length} records)</h3>
                            <div className="border rounded-lg overflow-hidden shadow-sm">
                              <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50 sticky top-0 z-10">
                                  <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stage</th>
                                  </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                  {pagedHistoryData.map((entry, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                      <td className="px-6 py-4 whitespace-nowrap text-sm">{entry.name}</td>
                                      <td className="px-6 py-4 whitespace-nowrap text-sm">{entry.action}</td>
                                      <td className="px-6 py-4 whitespace-nowrap text-sm">{entry.time}</td>
                                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                          entry.stage === 'completed' ? 'bg-green-100 text-green-800' : 
                                          entry.stage === 'removed' ? 'bg-red-100 text-red-800' :
                                          'bg-blue-100 text-blue-800'
                                        }`}>
                                          {entry.stage}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              <Pagination
                                currentPage={reportPage}
                                totalPages={totalReportPages}
                                onPageChange={setReportPage}
                                pageSize={reportPageSize}
                                onPageSizeChange={size => { setReportPageSize(size); setReportPage(1); }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}