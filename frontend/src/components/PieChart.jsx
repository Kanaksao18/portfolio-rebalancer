import React from 'react';

const PieChart = ({ data, title, size = 200 }) => {
  const total = data.reduce((sum, item) => sum + parseFloat(item.value), 0);
  let currentAngle = 0;
  
  const colors = [
    '#2563eb', '#10b981', '#f59e0b', '#ef4444', '#6366f1', 
    '#8b5cf6', '#ec4899', '#f97316', '#14b8a6', '#06b6d4'
  ];

  const radius = size / 2.5;
  const center = size / 2;

  const getCoordinatesForAngle = (angle) => {
    const x = center + radius * Math.cos(Math.PI * angle / 180);
    const y = center + radius * Math.sin(Math.PI * angle / 180);
    return [x, y];
  };

  return (
    <div className="card" style={{ textAlign: 'center' }}>
      <h4 style={{ marginBottom: '1rem', color: '#64748b' }}>{title}</h4>
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {data.map((item, i) => {
            const percentage = (parseFloat(item.value) / total) * 100;
            const angle = (percentage / 100) * 360;
            const [startX, startY] = getCoordinatesForAngle(currentAngle);
            currentAngle += angle;
            const [endX, endY] = getCoordinatesForAngle(currentAngle);
            const largeArcFlag = angle > 180 ? 1 : 0;
            
            const pathData = [
              `M ${center} ${center}`,
              `L ${startX} ${startY}`,
              `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY}`,
              'Z'
            ].join(' ');

            return (
              <path 
                key={i} 
                d={pathData} 
                fill={colors[i % colors.length]}
                stroke="white"
                strokeWidth="1"
              >
                <title>{item.name}: {percentage.toFixed(1)}%</title>
              </path>
            );
          })}
          <circle cx={center} cy={center} r={radius * 0.6} fill="white" />
        </svg>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '1rem', fontSize: '0.75rem', textAlign: 'left' }}>
        {data.map((item, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: colors[i % colors.length] }} />
            <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{item.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PieChart;
