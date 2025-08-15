import { useState } from "react";
import DualDataMap from "../components/DualDataMap";
import CommunityReportModal from "../components/CommunityReportModal";
import { useNCEIData } from "../hooks/useNCEIData";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import {
  Waves,
  Fish,
  AlertTriangle,
  TrendingUp,
  Users,
  MapPin,
  Shield,
  Database,
  Info,
  X,
} from "lucide-react";

export default function IndexSimple() {
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [isInfoPanelOpen, setIsInfoPanelOpen] = useState(false);
  const {
    researchData,
    researchTotalCount,
    highPollutionCount,
    communityData,
    communityTotalCount,
    activeReports,
    criticalReports,
    loading,
    isOptimized,
    addCommunityReport,
  } = useNCEIData(10); // Start with minimal data for fast loading

  const handleDataSubmit = (data: any) => {
    console.log("New data submitted:", data);
  };

  // Calculate stats from dual data system
  const oceanSet = new Set(researchData.map((point) => point.ocean));

  const stats = [
    {
      title: "Research Data",
      value: loading ? "..." : researchTotalCount.toString(),
      icon: Database,
      trend: isOptimized
        ? `${researchData.length} shown (optimized)`
        : "Scientific measurements",
      color: "text-blue-600",
    },
    {
      title: "Community Reports",
      value: loading ? "..." : communityTotalCount.toString(),
      icon: AlertTriangle,
      trend: `${activeReports} active, ${criticalReports} critical`,
      color: "text-orange-600",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-ocean-light via-background to-ocean-light/50">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-ocean-mid to-primary rounded-xl flex items-center justify-center">
                <Waves className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-ocean-deep to-primary bg-clip-text text-transparent">
                  AquaGuard
                </h1>
                <p className="text-sm text-muted-foreground">
                  Microplastic Monitoring for Fishing Communities
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={() => setIsDataModalOpen(true)}
                className="hidden sm:flex"
              >
                <MapPin className="w-4 h-4 mr-2" />
                Report Incident
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats.map((stat, index) => (
            <Card
              key={index}
              className="border-0 shadow-lg bg-card/80 backdrop-blur-sm"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">{stat.trend}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Alert Banner */}
        <Card className="border-l-4 border-l-destructive bg-destructive/5">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-destructive mt-0.5" />
              <div className="flex-1">
                <h3 className="font-semibold text-destructive">
                  Critical Community Alert
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Community report: Oil spill detected in New York Harbor with
                  2-mile impact area. Multiple birds affected. Research data
                  also shows elevated pollution levels in LA Harbor.
                </p>
                <div className="flex gap-2 mt-3">
                  <Badge variant="destructive">Critical Level</Badge>
                  <Badge variant="outline">Community + Research</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Map Placeholder */}
        <Card className="border-0 shadow-xl overflow-hidden">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Waves className="w-5 h-5 text-ocean-mid" />
                Environmental Data Map (100% Free)
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                  🔬 Research + 📋 Community
                </span>
                {isOptimized && (
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                    ⚡ Optimized
                  </span>
                )}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-green-50 text-green-700 border-green-200"
                >
                  Live Data
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsInfoPanelOpen(true)}
                >
                  <Info className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="h-[500px] w-full">
              <DualDataMap
                key={`map-${communityTotalCount}-${researchTotalCount}`}
                onAddData={() => setIsDataModalOpen(true)}
                communityData={communityData}
                researchData={researchData}
                isModalOpen={isDataModalOpen || isInfoPanelOpen}
              />
            </div>
          </CardContent>
        </Card>

        {/* Footer Information */}
        <Card className="border-0 bg-ocean-deep text-white">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <h3 className="font-semibold mb-2">🐟 For Fishermen</h3>
                <p className="text-sm opacity-90">
                  Check scientific data + community reports before heading out.
                  Get comprehensive alerts for your fishing areas.
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">🔬 For Researchers</h3>
                <p className="text-sm opacity-90">
                  Access NCEI datasets and analyze community-reported incidents
                  to enhance environmental monitoring efforts.
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">📋 For Communities</h3>
                <p className="text-sm opacity-90">
                  Report incidents like pesticide spills, oil leaks, and
                  chemical runoff. Help protect local waters.
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">🌊 Dual Data System</h3>
                <p className="text-sm opacity-90">
                  Combines validated NCEI scientific data with real-time
                  community incident reports for comprehensive environmental
                  monitoring.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <CommunityReportModal
        isOpen={isDataModalOpen}
        onClose={() => setIsDataModalOpen(false)}
        onSubmit={addCommunityReport}
      />

      {/* Info Panel Modal */}
      <Dialog open={isInfoPanelOpen} onOpenChange={setIsInfoPanelOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="w-5 h-5 text-blue-600" />
              About AquaGuard Environmental Data
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">🌊 Data Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  This interactive map displays real environmental data from two
                  primary sources to help fishing communities monitor water
                  quality and potential hazards.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <h4 className="font-semibold text-blue-800 mb-2">
                      🔬 Research Data
                    </h4>
                    <p className="text-sm text-blue-700">
                      Scientific microplastic measurements from NCEI (National
                      Centers for Environmental Information) database. Data is
                      optimized for performance while maintaining geographic
                      diversity and high-pollution priority.
                    </p>
                  </div>
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <h4 className="font-semibold text-orange-800 mb-2">
                      📋 Community Reports
                    </h4>
                    <p className="text-sm text-orange-700">
                      Real-time incident reports submitted by local communities,
                      fishermen, and environmental monitors. Includes oil
                      spills, chemical runoff, pesticide incidents, and other
                      environmental hazards.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Features */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  ⚡ Performance Features
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold mb-2">🎯 Data Optimization</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>
                        • Intelligent sampling maintains geographic diversity
                      </li>
                      <li>• High-pollution areas prioritized</li>
                      <li>• Adjustable data limits (10-500 points)</li>
                      <li>• Real-time performance indicators</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">
                      🗺️ Interactive Controls
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Toggle research and community data layers</li>
                      <li>• Collapsible control panels</li>
                      <li>• Live coordinate tracking</li>
                      <li>• Auto-fit map bounds</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Data Sources */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  📊 Data Sources & Technology
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="bg-green-50 p-3 rounded-lg">
                  <h4 className="font-semibold text-green-800 mb-2">
                    🆓 100% Free & Open
                  </h4>
                  <p className="text-sm text-green-700">
                    Built with OpenStreetMap tiles and open-source Leaflet
                    mapping. All data sources are publicly available and free to
                    use.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div>
                    <strong>Map Technology:</strong>
                    <br />
                    OpenStreetMap + Leaflet.js
                  </div>
                  <div>
                    <strong>Research Data:</strong>
                    <br />
                    NCEI Database (1064+ points)
                  </div>
                  <div>
                    <strong>Performance:</strong>
                    <br />
                    Optimized for 10-500 simultaneous markers
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button onClick={() => setIsInfoPanelOpen(false)}>Close</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
