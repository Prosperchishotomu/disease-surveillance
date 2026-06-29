/**
 * Daily Bar Chart Component
 * Displays daily case counts over time using Chart.js
 */

import React, { useEffect, useRef } from 'react';
import { ChartJS, destroyCanvasChart } from './chartSetup';

const DailyBarChart = ({
  data = [],
  label = 'Daily Cases',
  height = 300,
  onBarClick = null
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

    const labels = data.map(d => {
      const date = new Date(d.date);
      const formatter = new Intl.DateTimeFormat('en-GB', {
        month: 'short',
        day: 'numeric'
      });
      return formatter.format(date);
    });

    const values = data.map(d => d.count);

    chartRef.current = new ChartJS(canvasRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label,
            data: values,
            backgroundColor: 'rgba(29, 158, 117, 0.8)',
            borderColor: 'rgba(29, 158, 117, 1)',
            borderWidth: 1,
            borderRadius: 4,
            hoverBackgroundColor: 'rgba(29, 158, 117, 1)',
            tension: 0.1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        onHover: (event, elements) => {
          event.native.target.style.cursor = elements.length ? 'pointer' : 'default';
        },
        onClick: (event, elements) => {
          if (!onBarClick || !elements.length) {
            return;
          }
          const index = elements[0].index;
          onBarClick(data[index]);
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
            displayColors: false,
            callbacks: {
              label: function (context) {
                return `${context.parsed.y} cases - click for daily detail`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              color: 'rgba(124, 129, 153, 1)',
              font: { family: "'DM Mono', monospace", size: 11 }
            },
            grid: {
              color: 'rgba(255, 255, 255, 0.05)',
              drawBorder: false
            }
          },
          x: {
            ticks: {
              color: 'rgba(124, 129, 153, 1)',
              font: { family: "'DM Sans', sans-serif", size: 11 }
            },
            grid: {
              display: false,
              drawBorder: false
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
  }, [data, label, onBarClick]);

  return (
    <div className="card chart-card" style={{ '--chart-height': `${height}px` }}>
      <div className="card-header">
        <h3 className="card-title">{label}</h3>
      </div>
      <div className="chart-plot">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
};

export default DailyBarChart;
