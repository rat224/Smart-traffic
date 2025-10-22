import React from "react";
import "../styles/TrafficGrid.css";

const TrafficGrid = ({ intersections, onSelectIntersection, fullView = false }) => {
  const GRID_SIZE = 5;

  // Create a 2D grid
  const grid = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));
  
  intersections.forEach((intersection) => {
    if (intersection.row < GRID_SIZE && intersection.col < GRID_SIZE) {
      grid[intersection.row][intersection.col] = intersection;
    }
  });

  const getSignalColor = (state) => {
    switch (state) {
      case "red": return "#ef4444";
      case "yellow": return "#f59e0b";
      case "green": return "#10b981";
      default: return "#6b7280";
    }
  };

  const getCongestionColor = (level) => {
    if (level < 0.3) return "#10b981";
    if (level < 0.6) return "#f59e0b";
    return "#ef4444";
  };

  return (
    <div className={`traffic-grid-container ${fullView ? 'full-view' : ''}`} data-testid="traffic-grid">
      {grid.map((row, rowIndex) => (
        <div key={rowIndex} className="grid-row">
          {row.map((intersection, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className="intersection-cell"
              onClick={() => intersection && onSelectIntersection(intersection)}
              data-testid={`intersection-${rowIndex}-${colIndex}`}
              style={{
                cursor: intersection ? 'pointer' : 'default',
                borderColor: intersection ? getCongestionColor(intersection.congestion_level) : '#374151'
              }}
            >
              {intersection ? (
                <>
                  <div className="intersection-header">
                    <span className="intersection-coords" data-testid={`intersection-coords-${rowIndex}-${colIndex}`}>
                      ({intersection.row}, {intersection.col})
                    </span>
                    <div
                      className="signal-indicator"
                      style={{ backgroundColor: getSignalColor(intersection.signal_state) }}
                      data-testid={`signal-${rowIndex}-${colIndex}`}
                    />
                  </div>
                  
                  <div className="intersection-info">
                    <div className="info-item">
                      <i className="lucide-car"></i>
                      <span data-testid={`vehicle-count-${rowIndex}-${colIndex}`}>{intersection.vehicle_count}</span>
                    </div>
                    <div className="info-item">
                      <i className="lucide-timer"></i>
                      <span data-testid={`wait-time-${rowIndex}-${colIndex}`}>{intersection.avg_wait_time.toFixed(0)}s</span>
                    </div>
                  </div>
                  
                  <div className="congestion-bar">
                    <div
                      className="congestion-fill"
                      style={{
                        width: `${intersection.congestion_level * 100}%`,
                        backgroundColor: getCongestionColor(intersection.congestion_level)
                      }}
                      data-testid={`congestion-bar-${rowIndex}-${colIndex}`}
                    />
                  </div>
                </>
              ) : (
                <div className="empty-cell">-</div>
              )}
            </div>
          ))}
        </div>
      ))}
      
      {/* Legend */}
      <div className="grid-legend" data-testid="grid-legend">
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#10b981' }} />
          <span>Low Congestion</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#f59e0b' }} />
          <span>Moderate</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#ef4444' }} />
          <span>High Congestion</span>
        </div>
      </div>
    </div>
  );
};

export default TrafficGrid;