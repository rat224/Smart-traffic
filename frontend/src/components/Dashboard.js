import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import TrafficGrid from "./TrafficGrid";
import Analytics from "./Analytics";
import SignalControls from "./SignalControls";
import "../styles/Dashboard.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [trafficData, setTrafficData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [selectedIntersection, setSelectedIntersection] = useState(null);
  const [ws, setWs] = useState(null);

  // Fetch initial analytics
  const fetchAnalytics = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/analytics`);
      setAnalytics(response.data);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    }
  }, []);

  // WebSocket connection
  useEffect(() => {
    const wsUrl = `${BACKEND_URL}/api/ws/traffic`.replace("https://", "wss://").replace("http://", "ws://");
    const websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log("WebSocket connected");
    };

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setTrafficData(data);
    };

    websocket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    websocket.onclose = () => {
      console.log("WebSocket disconnected");
    };

    setWs(websocket);

    return () => {
      websocket.close();
    };
  }, []);

  // Fetch analytics periodically
  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 5000);
    return () => clearInterval(interval);
  }, [fetchAnalytics]);

  // AI Optimization
  const handleOptimize = async () => {
    setIsOptimizing(true);
    try {
      const response = await axios.post(`${API}/optimize`, { mode: "auto" });
      
      if (response.data.success) {
        toast.success(`Optimization complete! ${response.data.optimizations_applied} intersections optimized`, {
          description: `Improved by ${response.data.improvement_percentage}%`
        });
        fetchAnalytics();
      } else {
        toast.error("Optimization failed", {
          description: response.data.error
        });
      }
    } catch (error) {
      console.error("Optimization error:", error);
      toast.error("Failed to optimize traffic");
    } finally {
      setIsOptimizing(false);
    }
  };

  // Manual signal update
  const handleSignalUpdate = async (intersectionId, newTiming) => {
    try {
      await axios.put(`${API}/signals/${intersectionId}`, {
        intersection_id: intersectionId,
        signal_timing: newTiming
      });
      toast.success("Signal timing updated");
      fetchAnalytics();
    } catch (error) {
      console.error("Signal update error:", error);
      toast.error("Failed to update signal");
    }
  };

  return (
    <div className="dashboard" data-testid="dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <div className="title-section">
            <div className="logo-wrapper">
              <img 
                src="https://customer-assets.emergentagent.com/job_urban-flow-4/artifacts/7gwpmtvl_ChatGPT%20Image%20Oct%2022%2C%202025%2C%2010_29_04%20AM.png" 
                alt="Smart Traffic Management Logo"
                className="dashboard-logo"
              />
            </div>
            <div>
              <h1 data-testid="dashboard-title">Smart Traffic Management</h1>
              <p data-testid="dashboard-subtitle">AI-Powered Urban Congestion Control</p>
            </div>
          </div>
          
          <Button
            onClick={handleOptimize}
            disabled={isOptimizing}
            className="optimize-button"
            data-testid="optimize-button"
            size="lg"
          >
            {isOptimizing ? (
              <>
                <span className="spinner"></span>
                Optimizing...
              </>
            ) : (
              <>
                <i className="lucide-zap"></i>
                AI Optimize Traffic
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="dashboard-content">
        <Tabs defaultValue="overview" className="dashboard-tabs">
          <TabsList data-testid="dashboard-tabs">
            <TabsTrigger value="overview" data-testid="tab-overview">
              <i className="lucide-layout-dashboard"></i>
              Overview
            </TabsTrigger>
            <TabsTrigger value="grid" data-testid="tab-grid">
              <i className="lucide-grid-3x3"></i>
              Traffic Grid
            </TabsTrigger>
            <TabsTrigger value="controls" data-testid="tab-controls">
              <i className="lucide-settings"></i>
              Signal Controls
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" data-testid="overview-content">
            <div className="overview-grid">
              {/* Key Metrics */}
              <Card className="metric-card" data-testid="commute-time-card">
                <CardHeader>
                  <CardTitle className="metric-title">
                    <i className="lucide-clock"></i>
                    Avg Commute Time
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="metric-value" data-testid="commute-time-value">
                    {trafficData?.avg_commute_time?.toFixed(1) || "--"}
                    <span className="metric-unit">sec</span>
                  </div>
                  <div className="metric-comparison">
                    Baseline: {analytics?.baseline_commute_time || 180}s
                  </div>
                </CardContent>
              </Card>

              <Card className="metric-card" data-testid="vehicles-card">
                <CardHeader>
                  <CardTitle className="metric-title">
                    <i className="lucide-car"></i>
                    Total Vehicles
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="metric-value" data-testid="vehicles-value">
                    {trafficData?.total_vehicles || "--"}
                  </div>
                  <div className="metric-comparison">
                    Active on road network
                  </div>
                </CardContent>
              </Card>

              <Card className="metric-card" data-testid="congestion-card">
                <CardHeader>
                  <CardTitle className="metric-title">
                    <i className="lucide-alert-circle"></i>
                    Congestion Index
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="metric-value" data-testid="congestion-value">
                    {trafficData?.congestion_index?.toFixed(2) || "--"}
                  </div>
                  <div className={`congestion-status ${getCongestionStatus(trafficData?.congestion_index)}`}>
                    {getCongestionLabel(trafficData?.congestion_index)}
                  </div>
                </CardContent>
              </Card>

              <Card className="metric-card" data-testid="improvement-card">
                <CardHeader>
                  <CardTitle className="metric-title">
                    <i className="lucide-trending-up"></i>
                    Improvement
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="metric-value" data-testid="improvement-value">
                    {analytics?.improvement_percentage?.toFixed(1) || "--"}
                    <span className="metric-unit">%</span>
                  </div>
                  <div className="metric-comparison">
                    From optimization
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Traffic Grid Preview */}
            <Card className="grid-preview-card" data-testid="grid-preview">
              <CardHeader>
                <CardTitle>Live Traffic Grid</CardTitle>
              </CardHeader>
              <CardContent>
                <TrafficGrid
                  intersections={trafficData?.grid || []}
                  onSelectIntersection={setSelectedIntersection}
                />
              </CardContent>
            </Card>

            {/* Analytics Charts */}
            <Analytics trafficData={trafficData} analytics={analytics} />
          </TabsContent>

          {/* Traffic Grid Tab */}
          <TabsContent value="grid" data-testid="grid-content">
            <Card className="full-grid-card">
              <CardHeader>
                <CardTitle>Interactive Traffic Grid</CardTitle>
                <p className="card-description">Click on any intersection to view details</p>
              </CardHeader>
              <CardContent>
                <TrafficGrid
                  intersections={trafficData?.grid || []}
                  onSelectIntersection={setSelectedIntersection}
                  fullView={true}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Signal Controls Tab */}
          <TabsContent value="controls" data-testid="controls-content">
            <SignalControls
              intersections={trafficData?.grid || []}
              selectedIntersection={selectedIntersection}
              onUpdateSignal={handleSignalUpdate}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

// Helper functions
const getCongestionStatus = (index) => {
  if (!index) return "low";
  if (index < 0.3) return "low";
  if (index < 0.6) return "medium";
  return "high";
};

const getCongestionLabel = (index) => {
  if (!index) return "Loading...";
  if (index < 0.3) return "Light Traffic";
  if (index < 0.6) return "Moderate";
  return "Heavy Congestion";
};

export default Dashboard;