"use client";
import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import Sidenav from "@/components/Sidenav";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ContactMethod } from "@/components/ui/contact-method";
import { ADMIN_EMAILS, isAdmin as isAdminFn } from "../../../admins";

const PLATFORM_TYPES = ["tiktok", "instagram", "youtube", "multi-platform"];

export default function AddPerson() {
  const { user } = useUser();
  const [isLoaded, setIsLoaded] = useState(false);
  const [platforms, setPlatforms] = useState([{ type: "", link: "" }]);
  const [contactMethods, setContactMethods] = useState([]);
  const [formData, setFormData] = useState({
    name: "",
    email: "", // Email is optional
    estimatedViews: "",
    stage: "onboarding",
    dealStructure: {
      dealType: "fixed", // Default to fixed deal
      amount: "",
      totalVideos: "",
      clicksPerThousand: "",
      amountPerView: "",
      viewThreshold: "",
      maxAmount: ""
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Add isAdmin state
  const [isAdmin, setIsAdmin] = useState(null);

  useEffect(() => {
    if (user) {
      setIsLoaded(true);
      setIsAdmin(isAdminFn(user.primaryEmailAddress?.emailAddress));
    }
  }, [user]);

  const handlePlatformChange = (index, field, value) => {
    const updatedPlatforms = [...platforms];
    updatedPlatforms[index][field] = value;
    setPlatforms(updatedPlatforms);
  };

  const addPlatform = () => {
    setPlatforms([...platforms, { type: "", link: "" }]);
  };

  const removePlatform = (index) => {
    const updatedPlatforms = platforms.filter((_, i) => i !== index);
    setPlatforms(updatedPlatforms);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isLoaded || !user) {
      toast.error("User information is not available. Please try again.");
      return;
    }

    if (!formData.name) {
      toast.error("Name is required");
      return;
    }

    setIsSubmitting(true);
    
    try {
      const dealData = {};
      
      // Improved deal structure handling
      if (formData.dealStructure.dealType === 'fixed') {
        dealData.dealType = 'fixed';
        if (formData.dealStructure.amount) dealData.amount = Number(formData.dealStructure.amount);
        if (formData.dealStructure.totalVideos) dealData.totalVideos = Number(formData.dealStructure.totalVideos);
        if (formData.dealStructure.clicksPerThousand) dealData.clicksPerThousand = Number(formData.dealStructure.clicksPerThousand);
      } else if (formData.dealStructure.dealType === 'per-view') {
        dealData.dealType = 'per-view';
        if (formData.dealStructure.amountPerView) dealData.amountPerView = Number(formData.dealStructure.amountPerView);
        if (formData.dealStructure.viewThreshold) dealData.viewThreshold = Number(formData.dealStructure.viewThreshold);
        if (formData.dealStructure.maxAmount) dealData.maxAmount = Number(formData.dealStructure.maxAmount);
        if (formData.dealStructure.totalVideos) dealData.totalVideos = Number(formData.dealStructure.totalVideos);
        if (formData.dealStructure.clicksPerThousand) dealData.clicksPerThousand = Number(formData.dealStructure.clicksPerThousand);
      }
      
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        platforms: platforms.map((p) => p.type.trim()).filter(Boolean), // Only include non-empty platforms
        added_by: user.fullName?.trim() || user.username?.trim(),
        added_by_email: user.primaryEmailAddress?.emailAddress?.trim(),
        current_stage: formData.stage?.trim() || "onboarding",
        estimatedViews: formData.estimatedViews.trim(),
        contactMethods: contactMethods,
        ...(Object.keys(dealData).length > 0 ? { dealStructure: dealData } : {})
      };

      const response = await fetch("/api/influencers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        toast.success("Influencer added successfully!");
        setFormData({
          name: "",
          email: "",
          estimatedViews: "",
          stage: "onboarding",
          dealStructure: {
            dealType: "fixed",
            amount: "",
            totalVideos: "",
            clicksPerThousand: "",
            amountPerView: "",
            viewThreshold: "",
            maxAmount: ""
          }
        });
        setPlatforms([{ type: "", link: "" }]);
        setContactMethods([]);
      } else {
        toast.error(result.error || "Failed to add influencer");
      }
    } catch (error) {
      toast.error("Failed to add influencer");
      console.error("Error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen bg-gray-50 items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidenav />
      <div className="flex-1 p-4 md:p-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          {/* Header Section */}
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Add New Influencer</h1>
            <p className="mt-2 text-gray-600">Enter the influencer's details below</p>
          </div>

          {/* Main Form */}
          <div className="bg-white rounded-xl shadow-lg p-6 md:p-8 border border-gray-100">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Basic Information */}
              <div className="space-y-6">
                <div className="flex items-center mb-4">
                  <h2 className="text-lg font-semibold text-gray-800">Basic Information</h2>
                  <div className="ml-2 h-px bg-gray-200 flex-grow"></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                    <Input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      placeholder="Influencer's name"
                      className="shadow-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email (Optional)</label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="email@example.com"
                      className="shadow-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Platforms Section */}
              <div className="space-y-6">
                <div className="flex items-center mb-4">
                  <h2 className="text-lg font-semibold text-gray-800">Platforms</h2>
                  <div className="ml-2 h-px bg-gray-200 flex-grow"></div>
                </div>
                <div className="space-y-4">
                  {platforms.map((platform, index) => (
                    <div key={index} className="flex flex-col sm:flex-row gap-4 items-center">
                      <Select
                        value={platform.type || ""}
                        onValueChange={(value) => handlePlatformChange(index, "type", value)}
                      >
                        <SelectTrigger className="shadow-sm flex-1">
                          <SelectValue placeholder="Select Platform" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {PLATFORM_TYPES.map(type => (
                              <SelectItem key={type} value={type}>
                                {type.charAt(0).toUpperCase() + type.slice(1)}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      <Input
                        type="url"
                        placeholder="Platform URL"
                        value={platform.link}
                        onChange={(e) => handlePlatformChange(index, "link", e.target.value)}
                        required
                        className="shadow-sm flex-1"
                      />
                      <Button
                        type="button"
                        onClick={() => removePlatform(index)}
                        variant="destructive"
                        size="sm"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  onClick={addPlatform}
                  variant="outline"
                  size="sm"
                  className="mt-2"
                >
                  Add Platform
                </Button>
              </div>

              {/* Contact Methods Section */}
              <div className="space-y-6">
                <div className="flex items-center mb-4">
                  <h2 className="text-lg font-semibold text-gray-800">Contact Methods</h2>
                  <div className="ml-2 h-px bg-gray-200 flex-grow"></div>
                </div>
                <ContactMethod
                  contactMethods={contactMethods}
                  onContactMethodsChange={setContactMethods}
                />
              </div>

              {/* Additional Details */}
              <div className="space-y-6">
                <div className="flex items-center mb-4">
                  <h2 className="text-lg font-semibold text-gray-800">Additional Details</h2>
                  <div className="ml-2 h-px bg-gray-200 flex-grow"></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Views</label>
                    <Input
                      type="number"
                      value={formData.estimatedViews}
                      onChange={(e) => setFormData({ ...formData, estimatedViews: e.target.value })}
                      required
                      placeholder="0"
                      className="shadow-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Stage</label>
                    <Select
                      value={formData.stage}
                      onValueChange={(value) => setFormData({ ...formData, stage: value })}
                    >
                      <SelectTrigger className="shadow-sm">
                        <SelectValue placeholder="Select stage" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="onboarding">Onboarding</SelectItem>
                          <SelectItem value="negotiation">Negotiation</SelectItem>
                          <SelectItem value="outreach">Outreach</SelectItem>
                          <SelectItem value="active-deals">Active Deals</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <div className="mt-2">
                      <Badge variant={
                        formData.stage === "onboarding" ? "secondary" :
                        formData.stage === "negotiation" ? "outline" :
                        formData.stage === "outreach" ? "default" :
                        formData.stage === "active-deals" ? "default" :
                        "secondary"
                      }>
                        {formData.stage.replace(/-/g, ' ')}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Deal Structure (Optional)</label>
                  
                  {/* Deal type selector */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Deal Type</label>
                    <Select
                      value={formData.dealStructure.dealType}
                      onValueChange={(value) => setFormData({
                        ...formData,
                        dealStructure: {
                          ...formData.dealStructure,
                          dealType: value
                        }
                      })}
                    >
                      <SelectTrigger className="w-full sm:w-auto">
                        <SelectValue placeholder="Select Deal Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fixed">Fixed Amount</SelectItem>
                        <SelectItem value="per-view">Pay Per View</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {formData.dealStructure.dealType === "fixed" ? (
                    <div className="flex flex-col sm:flex-row gap-4 items-center">
                      <div className="w-full sm:w-auto flex-1">
                        <Input
                          type="number"
                          value={formData.dealStructure.amount}
                          onChange={(e) => setFormData({
                            ...formData,
                            dealStructure: {
                              ...formData.dealStructure,
                              amount: e.target.value
                            }
                          })}
                          placeholder="Amount ($)"
                          className="shadow-sm"
                        />
                      </div>
                      <span className="hidden sm:block text-gray-500">for</span>
                      <div className="w-full sm:w-auto flex-1">
                        <Input
                          type="number"
                          value={formData.dealStructure.totalVideos}
                          onChange={(e) => setFormData({
                            ...formData,
                            dealStructure: {
                              ...formData.dealStructure,
                              totalVideos: e.target.value
                            }
                          })}
                          placeholder="# of videos"
                          className="shadow-sm"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Amount Per View ($)</label>
                          <Input
                            type="number"
                            value={formData.dealStructure.amountPerView}
                            onChange={(e) => setFormData({
                              ...formData,
                              dealStructure: {
                                ...formData.dealStructure,
                                amountPerView: e.target.value
                              }
                            })}
                            placeholder="0.001"
                            className="shadow-sm"
                            step="0.001"
                          />
                          <p className="text-xs text-gray-500 mt-1">Payment per view (e.g., $0.001 per view)</p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Views Threshold</label>
                          <Input
                            type="number"
                            value={formData.dealStructure.viewThreshold}
                            onChange={(e) => setFormData({
                              ...formData,
                              dealStructure: {
                                ...formData.dealStructure,
                                viewThreshold: e.target.value
                              }
                            })}
                            placeholder="1000"
                            className="shadow-sm"
                          />
                          <p className="text-xs text-gray-500 mt-1">Minimum views required for payment</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Maximum Payment Cap ($)</label>
                          <Input
                            type="number"
                            value={formData.dealStructure.maxAmount}
                            onChange={(e) => setFormData({
                              ...formData,
                              dealStructure: {
                                ...formData.dealStructure,
                                maxAmount: e.target.value
                              }
                            })}
                            placeholder="1000"
                            className="shadow-sm"
                          />
                          <p className="text-xs text-gray-500 mt-1">Maximum amount regardless of views (optional)</p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Total Videos</label>
                          <Input
                            type="number"
                            value={formData.dealStructure.totalVideos}
                            onChange={(e) => setFormData({
                              ...formData,
                              dealStructure: {
                                ...formData.dealStructure,
                                totalVideos: e.target.value
                              }
                            })}
                            placeholder="# of videos"
                            className="shadow-sm"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="mt-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cost per Thousand Views (CPTV) (Optional)
                    </label>
                    <Input
                      type="number"
                      value={formData.dealStructure.clicksPerThousand}
                      onChange={(e) => setFormData({
                        ...formData,
                        dealStructure: {
                          ...formData.dealStructure,
                          clicksPerThousand: e.target.value
                        }
                      })}
                      placeholder="Estimated cost per thousand views"
                      className="shadow-sm"
                    />
                    <p className="text-xs text-gray-500 mt-1">This helps calculate engagement metrics</p>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-6 border-t border-gray-200">
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                      Adding...
                    </>
                  ) : (
                    "Add Influencer"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <ToastContainer position="top-right" autoClose={3000} className="mt-16" />
    </div>
  );
}
