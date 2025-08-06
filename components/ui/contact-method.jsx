import { useState } from "react";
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
import { Trash } from "lucide-react";

const CONTACT_METHODS = [
    "TikTok DMs",
    "WhatsApp",
    "Instagram DMs",
    "Email",
    "Phone"
];

export function ContactMethod({ 
    contactMethods = [], 
    onContactMethodsChange,
    className = "" 
}) {
    const [newMethod, setNewMethod] = useState("");
    const [newValue, setNewValue] = useState("");

    const handleAddContactMethod = () => {
        if (!newMethod) return;
        
        const updatedMethods = [
            ...contactMethods, 
            { type: newMethod, value: newValue || "" }
        ];
        
        onContactMethodsChange(updatedMethods);
        setNewMethod("");
        setNewValue("");
    };

    const handleRemoveContactMethod = (index) => {
        const updatedMethods = contactMethods.filter((_, i) => i !== index);
        onContactMethodsChange(updatedMethods);
    };

    return (
        <div className={`space-y-4 ${className}`}>
            <div className="space-y-2">
                <h3 className="text-sm font-medium">Contact Methods</h3>
                <div className="space-y-3">
                    {contactMethods.map((method, index) => (
                        <div key={index} className="flex items-center gap-3">
                            <div className="px-3 py-1 bg-blue-100 text-blue-800 rounded-md text-sm font-medium min-w-[110px]">
                                {method.type}
                            </div>
                            <div className="flex-1 text-sm truncate">
                                {method.value || <span className="italic text-gray-400">No details provided</span>}
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveContactMethod(index)}
                                className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                            >
                                <Trash className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <Select value={newMethod} onValueChange={setNewMethod}>
                    <SelectTrigger className="flex-1 sm:w-[150px]">
                        <SelectValue placeholder="Contact type" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectGroup>
                            {CONTACT_METHODS.map(method => (
                                <SelectItem key={method} value={method}>
                                    {method}
                                </SelectItem>
                            ))}
                        </SelectGroup>
                    </SelectContent>
                </Select>
                
                <div className="flex gap-2 flex-1">
                    <Input
                        type="text"
                        placeholder="Contact info (optional)"
                        value={newValue}
                        onChange={(e) => setNewValue(e.target.value)}
                        className="flex-1"
                    />
                    <Button 
                        type="button" 
                        onClick={handleAddContactMethod} 
                        size="sm"
                        disabled={!newMethod}
                    >
                        Add
                    </Button>
                </div>
            </div>
        </div>
    );
} 