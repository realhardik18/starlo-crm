'use client'
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Icons } from "@/components/icons"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { UserButton, useUser } from "@clerk/nextjs" // Import Clerk components
import { Menu, X, ChevronLeft, ChevronRight } from "lucide-react" // Import icons for toggle button
import { ADMIN_EMAILS, isAdmin as isAdminFn } from "@/admins";

export default function Sidenav() {
  const pathname = usePathname()
  const { user } = useUser() // Get the signed-in user
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [isAdminUser, setIsAdminUser] = useState(false);

  // Check if we're on mobile
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768)
      if (window.innerWidth < 768) {
        setIsCollapsed(true)
      }
    }
    
    checkIfMobile()
    window.addEventListener('resize', checkIfMobile)
    
    return () => {
      window.removeEventListener('resize', checkIfMobile)
    }
  }, [])

  useEffect(() => {
    if (user) {
      setIsAdminUser(isAdminFn(user.primaryEmailAddress?.emailAddress));
    }
  }, [user]);

  const navItems = [
    { href: "/", icon: Icons.overview, label: "Overview" },
    { href: "/dashboard/active-deals", icon: Icons.activeDeals, label: "Active Deals" },
    { href: "/dashboard/completed", icon: Icons.completed, label: "Completed" },
    { href: "/dashboard/add-person", icon: Icons.addPerson, label: "Add Person" },
    { href: "/dashboard/outreach", icon: Icons.outreach, label: "Outreach" },
    { href: "/dashboard/negotiation", icon: Icons.negotiation, label: "Negotiation" },
    { href: "/dashboard/onboarding", icon: Icons.onboarding, label: "Onboarding" },
  ]

  const toggleSidebar = () => {
    setIsTransitioning(true)
    if (isMobile) {
      setIsMobileMenuOpen(!isMobileMenuOpen)
    } else {
      setIsCollapsed(!isCollapsed)
    }
    // Reset transitioning state after animation completes
    setTimeout(() => {
      setIsTransitioning(false)
    }, 300)
  }

  return (
    <>
      {/* Mobile menu button */}
      <button 
        className="md:hidden fixed top-4 left-4 z-[60] p-2 rounded-md bg-white shadow-md transition-all duration-300 hover:bg-gray-100"
        onClick={toggleSidebar}
        aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
      >
        {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay for mobile when menu is open */}
      {isMobile && isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[40] transition-opacity duration-300"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Resizable Sidenav */}
      <nav 
        className={`
          ${isCollapsed ? 'w-16' : 'w-64'} 
          min-h-screen bg-white border-r border-gray-200 
          fixed top-0 left-0 z-[50] 
          transition-all duration-300 ease-in-out
          ${isMobile ? (isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full') : 'translate-x-0'}
          ${isTransitioning ? 'pointer-events-none' : ''}
          shadow-sm
          flex flex-col
          resize-x
          overflow-hidden
          max-w-[400px]
          min-w-[64px]
        `}
        style={{ 
          resize: isMobile ? 'none' : 'horizontal',
          cursor: isMobile ? 'default' : 'ew-resize'
        }}
      >
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between sticky top-0 bg-white z-10">
              {!isCollapsed && (
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 whitespace-nowrap">
                  <Icons.dashboard className="h-5 w-5 flex-shrink-0" />
                  Dashboard
                </h2>
              )}
              {isCollapsed && (
                <div className="flex justify-center w-full">
                  <Icons.dashboard className="h-5 w-5 flex-shrink-0" />
                </div>
              )}
              {!isMobile && (
                <button 
                  onClick={toggleSidebar}
                  className="p-1 rounded-md hover:bg-gray-100 transition-colors duration-200 flex-shrink-0"
                  aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>
              )}
            </div>

            {/* Navigation Items */}
            <div className="space-y-2">
              {navItems.map((item) => (
                <Button
                  key={item.href}
                  variant={pathname === item.href ? "secondary" : "ghost"}
                  className={`w-full justify-start ${isCollapsed ? 'justify-center' : ''}`}
                  asChild
                >
                  <Link href={item.href} className={`flex items-center gap-2 ${isCollapsed ? 'justify-center' : ''}`}>
                    <item.icon className="h-4 w-4 flex-shrink-0" />
                    {!isCollapsed && (
                      <span className="transition-opacity duration-300 whitespace-nowrap overflow-hidden text-ellipsis">
                        {item.label}
                      </span>
                    )}
                  </Link>
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* User Section */}
        <div className={`
          border-t border-gray-200 p-4
          sticky bottom-0 bg-white
          transition-opacity duration-300
          mt-auto
        `}>
          {user && !isCollapsed && (
            <div className="flex items-center gap-2">
              <UserButton />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {user.fullName || user.emailAddresses[0]?.emailAddress}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {user.primaryEmailAddress?.emailAddress}
                </p>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-semibold
                    ${isAdminUser ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}
                  `}
                >
                  {isAdminUser ? "Admin" : "User"}
                </span>
              </div>
            </div>
          )}
          {user && isCollapsed && (
            <div className="flex flex-col items-center">
              <UserButton />
              <span
                className={`inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-semibold
                  ${isAdminUser ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}
                `}
              >
                {isAdminUser ? "Admin" : "User"}
              </span>
            </div>
          )}
        </div>
      </nav>
    </>
  )
}
