import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import "../styles/Analytics.css";

const Analytics = ({ trafficData, analytics }) => {
  return (
    <div className="analytics-section" data-testid="analytics-section">
      <Card className="analytics-card">
        <CardHeader>
          <CardTitle>System Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="performance-metrics">
            <div className="performance-item" data-testid="total-intersections">
              <div className="performance-label">
                <i className="lucide-map-pin"></i>
                Total Intersections
              </div>
              <div className="performance-value">{analytics?.total_intersections || 25}</div>
            </div>
            
            <div className="performance-item" data-testid="baseline-time">
              <div className="performance-label">
                <i className="lucide-clock"></i>
                Baseline Commute
              </div>
              <div className="performance-value">{analytics?.baseline_commute_time || 180}s</div>
            </div>
            
            <div className="performance-item" data-testid="current-time">
              <div className="performance-label">
                <i className="lucide-activity"></i>
                Current Commute
              </div>
              <div className="performance-value">{trafficData?.avg_commute_time?.toFixed(0) || '--'}s</div>
            </div>
            
            <div className="performance-item" data-testid="improvement-metric">
              <div className="performance-label">
                <i className="lucide-trending-up"></i>
                Improvement
              </div>
              <div className="performance-value improvement">
                {analytics?.improvement_percentage?.toFixed(1) || 0}%
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="analytics-card">
        <CardHeader>
          <CardTitle>AI Optimization Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="insights-list" data-testid="insights-list">
            <div className="insight-item">
              <div className="insight-icon success">
                <i className="lucide-check-circle"></i>
              </div>
              <div className="insight-content">
                <div className="insight-title">Reinforcement Learning Active</div>
                <div className="insight-description">
                  AI is continuously analyzing traffic patterns and optimizing signal timings
                </div>
              </div>
            </div>
            
            <div className="insight-item">
              <div className="insight-icon info">
                <i className="lucide-brain"></i>
              </div>
              <div className="insight-content">
                <div className="insight-title">Computer Vision Processing</div>
                <div className="insight-description">
                  Real-time vehicle detection and counting from simulated camera feeds
                </div>
              </div>
            </div>
            
            <div className="insight-item">
              <div className="insight-icon warning">
                <i className="lucide-alert-triangle"></i>
              </div>
              <div className="insight-content">
                <div className="insight-title">Congestion Prediction</div>
                <div className="insight-description">
                  Predicting bottlenecks before they occur using historical data analysis
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Analytics;