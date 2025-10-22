import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import "../styles/SignalControls.css";

const SignalControls = ({ intersections, selectedIntersection, onUpdateSignal }) => {
  const [selectedId, setSelectedId] = useState(null);
  const [signalTiming, setSignalTiming] = useState(30);

  const handleIntersectionSelect = (intersection) => {
    setSelectedId(intersection.id);
    setSignalTiming(intersection.signal_timing);
  };

  const handleUpdate = () => {
    if (selectedId) {
      onUpdateSignal(selectedId, signalTiming);
    }
  };

  const getSignalColor = (state) => {
    switch (state) {
      case "red": return "#ef4444";
      case "yellow": return "#f59e0b";
      case "green": return "#10b981";
      default: return "#6b7280";
    }
  };

  const getCongestionLevel = (level) => {
    if (level < 0.3) return "Low";
    if (level < 0.6) return "Moderate";
    return "High";
  };

  const selectedIntersectionData = intersections.find(i => i.id === selectedId);

  return (
    <div className="signal-controls" data-testid="signal-controls">
      <div className="controls-grid">
        {/* Intersection List */}
        <Card className="intersection-list-card">
          <CardHeader>
            <CardTitle>Select Intersection</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="intersection-list" data-testid="intersection-list">
              {intersections.map((intersection) => (
                <div
                  key={intersection.id}
                  className={`intersection-item ${selectedId === intersection.id ? 'selected' : ''}`}
                  onClick={() => handleIntersectionSelect(intersection)}
                  data-testid={`intersection-item-${intersection.row}-${intersection.col}`}
                >
                  <div className="intersection-item-header">
                    <span className="intersection-label">
                      Intersection ({intersection.row}, {intersection.col})
                    </span>
                    <div
                      className="signal-dot"
                      style={{ backgroundColor: getSignalColor(intersection.signal_state) }}
                    />
                  </div>
                  
                  <div className="intersection-item-stats">
                    <span>Vehicles: {intersection.vehicle_count}</span>
                    <span className={`congestion-badge ${getCongestionLevel(intersection.congestion_level).toLowerCase()}`}>
                      {getCongestionLevel(intersection.congestion_level)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Control Panel */}
        <Card className="control-panel-card">
          <CardHeader>
            <CardTitle>Signal Control Panel</CardTitle>
          </CardHeader>
          <CardContent>
            {selectedIntersectionData ? (
              <div className="control-panel" data-testid="control-panel">
                <div className="selected-intersection-info">
                  <h3>Intersection ({selectedIntersectionData.row}, {selectedIntersectionData.col})</h3>
                  
                  <div className="info-grid">
                    <div className="info-box">
                      <div className="info-label">Current Signal</div>
                      <div className="info-value">
                        <div
                          className="large-signal-dot"
                          style={{ backgroundColor: getSignalColor(selectedIntersectionData.signal_state) }}
                        />
                        {selectedIntersectionData.signal_state.toUpperCase()}
                      </div>
                    </div>
                    
                    <div className="info-box">
                      <div className="info-label">Vehicle Count</div>
                      <div className="info-value" data-testid="selected-vehicle-count">{selectedIntersectionData.vehicle_count}</div>
                    </div>
                    
                    <div className="info-box">
                      <div className="info-label">Avg Wait Time</div>
                      <div className="info-value" data-testid="selected-wait-time">{selectedIntersectionData.avg_wait_time.toFixed(1)}s</div>
                    </div>
                    
                    <div className="info-box">
                      <div className="info-label">Congestion Level</div>
                      <div className="info-value" data-testid="selected-congestion">
                        {(selectedIntersectionData.congestion_level * 100).toFixed(0)}%
                      </div>
                    </div>
                  </div>
                </div>

                <div className="timing-control">
                  <div className="timing-header">
                    <label>Signal Timing (seconds)</label>
                    <span className="timing-value" data-testid="timing-value">{signalTiming}s</span>
                  </div>
                  
                  <Slider
                    value={[signalTiming]}
                    onValueChange={(value) => setSignalTiming(value[0])}
                    min={15}
                    max={60}
                    step={5}
                    className="timing-slider"
                    data-testid="timing-slider"
                  />
                  
                  <div className="slider-labels">
                    <span>15s</span>
                    <span>60s</span>
                  </div>
                </div>

                <Button
                  onClick={handleUpdate}
                  className="update-button"
                  data-testid="update-signal-button"
                  size="lg"
                >
                  <i className="lucide-save"></i>
                  Update Signal Timing
                </Button>

                <div className="control-recommendations">
                  <h4>AI Recommendations</h4>
                  <ul>
                    <li>
                      {selectedIntersectionData.congestion_level > 0.6
                        ? "⚠️ High congestion detected - consider reducing signal timing"
                        : "✅ Traffic flow is optimal"}
                    </li>
                    <li>
                      Recommended timing: {selectedIntersectionData.congestion_level > 0.6 ? '20-25' : '30-35'}s
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="no-selection" data-testid="no-selection">
                <i className="lucide-pointer"></i>
                <p>Select an intersection from the list to control its signal timing</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SignalControls;