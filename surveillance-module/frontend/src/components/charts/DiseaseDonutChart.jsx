/**
 * Disease Donut Chart Component
 * Displays disease distribution using Chart.js
 */

import React, { useEffect, useRef } from 'react';
import { ChartJS, destroyCanvasChart } from './chartSetup';

const DiseaseDonutChart = ({
  data = [],
  height = 300,
  onSliceClick = null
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

    const colors = [
      'rgba(29, 158, 117, 0.8)',
      'rgba(239, 159, 39, 0.8)',
      'rgba(226, 75, 74, 0.8)',
      'rgba(55, 138, 221, 0.8)',
      'rgba(138, 43, 226, 0.8)',
      'rgba(75, 192, 192, 0.8)'
    ];

    const labels = data.map(d => d.name);
    const values = data.map(d => d.totalCases);

    chartRef.current = new ChartJS(canvasRef.current, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors.slice(0, data.length),
            borderColor: 'rgba(26, 29, 39, 1)',
            borderWidth: 2,
            hoverBackgroundColor: colors.slice(0, data.length).map(c => c.replace('0.8', '1'))
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'nearest',
          intersect: true
        },
        onHover: (event, elements) => {
          event.native.target.style.cursor = elements.length ? 'pointer' : 'default';
        },
        onClick: (event, elements) => {
          if (!onSliceClick || !elements.length) {
            return;
          }
          const index = elements[0].index;
          onSliceClick(data[index]);
        },
        plugins: {
          legend: {
            position: 'right',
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
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = ((context.parsed / total) * 100).toFixed(1);
                return `${context.label}: ${context.parsed} (${percentage}%) - click for disease detail`;
              }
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
  }, [data, onSliceClick]);

  return (
    <div className="card chart-card" style={{ '--chart-height': `${height}px` }}>
      <div className="card-header">
        <h3 className="card-title">Disease Distribution</h3>
      </div>
      <div className="chart-plot">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
};

export default DiseaseDonutChart;
