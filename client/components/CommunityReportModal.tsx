import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { MapPin, AlertTriangle } from "lucide-react";
import { formatReportType } from "../types/dataTypes";
import { CommunityReportPoint } from "../types/dataTypes";

interface CommunityReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Omit<CommunityReportPoint, "id" | "type">) => void;
}

export default function CommunityReportModal({
  isOpen,
  onClose,
  onSubmit,
}: CommunityReportModalProps) {
  const [formData, setFormData] = useState({
    location: "",
    latitude: "",
    longitude: "",
    reportType: "other" as CommunityReportPoint["reportType"],
    severity: "medium" as CommunityReportPoint["severity"],
    description: "",
    reportedBy: "",
    contactInfo: "",
  });

  console.log("Current form data:", formData);

  const [useCurrentLocation, setUseCurrentLocation] = useState(false);

  const handleGetLocation = () => {
    if (navigator.geolocation) {
      setUseCurrentLocation(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData((prev) => ({
            ...prev,
            latitude: position.coords.latitude.toString(),
            longitude: position.coords.longitude.toString(),
          }));
          setUseCurrentLocation(false);
        },
        (error) => {
          console.error("Error getting location:", error);
          setUseCurrentLocation(false);
        },
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const lat = parseFloat(formData.latitude);
    const lng = parseFloat(formData.longitude);

    // Validate coordinates
    if (isNaN(lat) || isNaN(lng)) {
      alert("Please enter valid latitude and longitude coordinates.");
      return;
    }

    if (lat < -90 || lat > 90) {
      alert("Latitude must be between -90 and 90 degrees.");
      return;
    }

    if (lng < -180 || lng > 180) {
      alert("Longitude must be between -180 and 180 degrees.");
      return;
    }

    const reportData: Omit<CommunityReportPoint, "id" | "type"> = {
      lat,
      lng,
      location: formData.location,
      reportType: formData.reportType,
      severity: formData.severity,
      description: formData.description,
      date: new Date().toISOString().split("T")[0],
      reportedBy: formData.reportedBy,
      contactInfo: formData.contactInfo || undefined,
      verified: false,
      status: "investigating",
    };

    console.log("Submitting report data with coordinates:", {
      ...reportData,
      coordinates: `${lat}, ${lng}`,
      isValidCoordinates: !isNaN(lat) && !isNaN(lng),
    });
    onSubmit(reportData);

    // Reset form
    setFormData({
      location: "",
      latitude: "",
      longitude: "",
      reportType: "other",
      severity: "medium",
      description: "",
      reportedBy: "",
      contactInfo: "",
    });
    onClose();
  };

  const handleInputChange =
    (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const reportTypes = [
    { value: "pesticide_spill", label: "Pesticide Spill", icon: "☢️" },
    { value: "chemical_runoff", label: "Chemical Runoff", icon: "🧪" },
    { value: "oil_spill", label: "Oil Spill", icon: "🛢️" },
    { value: "sewage_discharge", label: "Sewage Discharge", icon: "🚰" },
    { value: "debris_accumulation", label: "Debris Accumulation", icon: "🗑️" },
    { value: "fish_kill", label: "Fish Kill Event", icon: "🐟" },
    { value: "other", label: "Other Incident", icon: "⚠️" },
  ];

  const severityLevels = [
    {
      value: "low",
      label: "Low",
      color: "text-blue-600",
      description: "Minor impact, localized",
    },
    {
      value: "medium",
      label: "Medium",
      color: "text-yellow-600",
      description: "Moderate impact, some concern",
    },
    {
      value: "high",
      label: "High",
      color: "text-orange-600",
      description: "Significant impact, urgent attention",
    },
    {
      value: "critical",
      label: "Critical",
      color: "text-red-600",
      description: "Severe impact, immediate action required",
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto z-[2000]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            Report Environmental Incident
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-orange-50 dark:bg-orange-950/20 p-4 rounded-lg border-l-4 border-orange-400">
            <h3 className="font-semibold text-sm mb-2 text-orange-800">
              🌊 Community Environmental Alert
            </h3>
            <p className="text-sm text-orange-700">
              Report environmental incidents that affect water quality and
              marine life. Your reports help protect fishing areas and coastal
              communities.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="location">Location Description</Label>
              <Input
                id="location"
                placeholder="e.g., Harbor near Main Street Pier"
                value={formData.location}
                onChange={handleInputChange("location")}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>GPS Coordinates</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Latitude"
                  value={formData.latitude}
                  onChange={handleInputChange("latitude")}
                  required
                />
                <Input
                  placeholder="Longitude"
                  value={formData.longitude}
                  onChange={handleInputChange("longitude")}
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGetLocation}
                  disabled={useCurrentLocation}
                >
                  {useCurrentLocation ? "..." : "📍"}
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="reportType">Incident Type</Label>
              <Select
                value={formData.reportType}
                onValueChange={(value) => {
                  console.log("Report type changed to:", value);
                  setFormData((prev) => ({
                    ...prev,
                    reportType: value as CommunityReportPoint["reportType"],
                  }));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select incident type" />
                </SelectTrigger>
                <SelectContent>
                  {reportTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        <span>{type.icon}</span>
                        <span>{type.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="severity">Severity Level</Label>
              <Select
                value={formData.severity}
                onValueChange={(value) => {
                  console.log("Severity changed to:", value);
                  setFormData((prev) => ({
                    ...prev,
                    severity: value as CommunityReportPoint["severity"],
                  }));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  {severityLevels.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      <div className="flex items-center justify-between w-full">
                        <span className={level.color}>{level.label}</span>
                        <span className="text-xs text-gray-500">
                          {level.description}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Incident Description</Label>
            <Textarea
              id="description"
              placeholder="Describe what you observed: water discoloration, unusual odors, dead wildlife, foam, debris, etc. Include as much detail as possible."
              value={formData.description}
              onChange={handleInputChange("description")}
              rows={4}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="reportedBy">Your Name/Organization</Label>
              <Input
                id="reportedBy"
                placeholder="Name or organization reporting"
                value={formData.reportedBy}
                onChange={handleInputChange("reportedBy")}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactInfo">Contact Info (Optional)</Label>
              <Input
                id="contactInfo"
                placeholder="Email or phone for follow-up"
                value={formData.contactInfo}
                onChange={handleInputChange("contactInfo")}
              />
            </div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-950/20 p-4 rounded-lg">
            <h4 className="font-semibold text-sm mb-2">
              📋 Reporting Guidelines
            </h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Provide accurate GPS coordinates when possible</li>
              <li>• Include time of observation in description</li>
              <li>• Note weather conditions if relevant</li>
              <li>• Report suspected source if known</li>
              <li>• Contact emergency services for immediate hazards</li>
            </ul>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-orange-600 hover:bg-orange-700"
            >
              Submit Report
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
