'use client'
import Sidenav from "@/components/Sidenav";
import MainContent from "@/components/MainContent";

export default function Home() {
  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      <Sidenav />
      <div className="flex-1 md:ml-64 p-4">
        <MainContent />
      </div>
    </div>
  );
}