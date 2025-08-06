'use client'
import Sidenav from "@/components/Sidenav";
import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { ADMIN_EMAILS, isAdmin as isAdminFn } from "../../admins";

export default function DashboardLayout({ children }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const { user } = useUser();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      setIsAdmin(isAdminFn(user.primaryEmailAddress?.emailAddress));
    }
  }, [user]);

  useEffect(() => {
    const handleSidebarChange = (e) => {
      setIsCollapsed(e.detail.isCollapsed);
    };
    
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
      setIsCollapsed(window.innerWidth < 768);
    };
    
    window.addEventListener('sidebarStateChange', handleSidebarChange);
    window.addEventListener('resize', checkIfMobile);
    
    checkIfMobile();
    
    return () => {
      window.removeEventListener('sidebarStateChange', handleSidebarChange);
      window.removeEventListener('resize', checkIfMobile);
    };
  }, []);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidenav />
      <main 
        className={`
          flex-1 transition-all duration-300 ease-in-out
          ${isCollapsed ? 'ml-16' : 'ml-64'}
          ${isMobile ? 'ml-0' : ''}
          p-4 md:p-6
          overflow-x-hidden
          relative z-0
        `}
      >
        {typeof children === "function"
          ? children({ user, isAdmin })
          : children}
      </main>
    </div>
  );
}