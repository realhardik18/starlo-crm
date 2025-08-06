import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider, SignedIn, SignedOut, RedirectToSignIn } from '@clerk/nextjs';
import connectDB from "@/lib/mongodb"; // Use default import for connectDB

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "starlo-ai crm tool",
  description: "starlo-ai crm tool",
};

export default function RootLayout({ children }) {
  connectDB(); // Establish MongoDB connection
  return (
    <html>
      <body>
        <ClerkProvider>
          <SignedIn>
            {children}
            </SignedIn>
          <SignedOut>
            <RedirectToSignIn />
          </SignedOut>
        </ClerkProvider>
      </body>
    </html>
  );
}
