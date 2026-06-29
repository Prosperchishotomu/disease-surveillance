/**
 * Region Radar Chart Component
 * Displays regional case distribution using Chart.js
 */

import React, { useEffect, useRef } from 'react';
import { ChartJS, destroyCanvasChart } from './chartSetup';

const RegionRadarChart = ({
  data = [],
  height = 300,
  onPointClick = null
}) => {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !data || data.length === 0) {
      return;
    }

    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }
    destroyCanvasChart(canvasRef.current);

    const labels = data.map(d => d.region || d.clinicName);
    const values = data.map(d => d.totalCases ?? d.stats?.totalCases ?? 0);

    chartRef.current = new ChartJS(canvasRef.current, {
      type: 'radar',
      data: {
        labels,
        datasets: [
          {
            label: 'Cases by Region',
            data: values,
            borderColor: 'rgba(29, 158, 117, 1)',
            backgroundColor: 'rgba(29, 158, 117, 0.1)',
            borderWidth: 2,
            fill: true,
            pointBackgroundColor: 'rgba(29, 158, 117, 1)',
            pointBorderColor: 'rgba(26, 29, 39, 1)',
            pointBorderWidth: 2,
            pointHoverBackgroundColor: 'rgba(29, 158, 117, 1)',
            pointRadius: 5,
            pointHoverRadius: 7,
            tension: 0.3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: undefined,
        interaction: {
          mode: 'nearest',
          intersect: true
        },
        onHover: (event, elements) => {
          event.native.target.style.cursor = elements.length ? 'pointer' : 'default';
        },
        onClick: (event, elements) => {
          if (!onPointClick || !elements.length) {
            return;
          }
          const index = elements[0].index;
          onPointClick(data[index]);
        },
        plugins: {
          legend: {
            display: true,
            labels: {
              color: 'rgba(232, 234, 240, 1)',
              font: { family: "'DM Sans', sans-serif", size: 12 },
              padding: 12,
              usePointStyle: true
            }
          },
          tooltip: {
            backgroundColor: 'rgba(26, 29, 39, 0.9)',
            titleColor: 'rgba(232, 234, 240, 1)',
            bodyColor: 'rgba(232, 234, 240, 1)',
            borderColor: 'rgba(255, 255, 255, 0.1)',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: function (context) {
                return `${context.parsed.r} cases - click for region detail`;
              }
            }
          }
        },
        scales: {
          r: {
            beginAtZero: true,
            ticks: {
              color: 'rgba(124, 129, 153, 1)',
              font: { family: "'DM Mono', monospace", size: 10 },
              backdropColor: 'transparent'
            },
            grid: {
              color: 'rgba(255, 255, 255, 0.05)',
              drawBorder: false
            },
            pointLabels: {
              color: 'rgba(232, 234, 240, 1)',
              font: { family: "'DM Sans', sans-serif", size: 11, weight: 500 }
            }
          }
        }
      }
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [data, onPointClick]);

  return (
    <div className="card chart-card" style={{ '--chart-height': `${height}px` }}>
      <div className="card-header">
        <h3 className="card-title">Regional Case Distribution</h3>
      </div>
      <div className="chart-plot">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
};

export default RegionRadarChart;
