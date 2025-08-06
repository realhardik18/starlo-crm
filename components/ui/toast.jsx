"use client"

import { Toast, ToastProvider, ToastViewport } from "@radix-ui/react-toast"
import { cn } from "@/lib/utils"

export function ToastProvider({ children }) {
  return (
    <ToastProvider>
      {children}
      <ToastViewport className="fixed top-0 right-0 z-50 flex flex-col gap-2 p-4" />
    </ToastProvider>
  )
}

export function Toast({ className, title, description, ...props }) {
  return (
    <Toast
      className={cn(
        "bg-white rounded-md shadow-lg p-4 flex flex-col gap-1",
        className
      )}
      {...props}
    >
      {title && <div className="font-semibold">{title}</div>}
      {description && <div className="text-sm text-gray-500">{description}</div>}
    </Toast>
  )
}
