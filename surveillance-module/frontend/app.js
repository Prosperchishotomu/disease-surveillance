const { useEffect, useMemo, useRef, useState } = React;

const API_BASE = 'http://localhost:3000';
const PASSCODE = '2026';
const DISEASES = ['Malaria', 'Typhoid', 'Pneumonia', 'Influenza', 'Diarrhoeal Disease', 'Respiratory Infection', 'Skin Infection'];

function App() {
  const [authenticated, setAuthenticated] = useState(sessionStorage.getItem('chw_auth') === 'true');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  if (!authenticated) {
    return React.createElement(PasscodeGate, {
      passcode,
      setPasscode,
      authError,
      onSubmit: () => {
        if (passcode === PASSCODE) {
          sessionStorage.setItem('chw_auth', 'true');
          setAuthenticated(true);
          setAuthError('');
        } else {
          setAuthError('Incorrect passcode. Access remains locked.');
          setPasscode('');
        }
      }
    });
  }

  return React.createElement(Dashboard, {
    onLock: () => {
      sessionStorage.removeItem('chw_auth');
      setAuthenticated(false);
    }
  });
}

function PasscodeGate({ passcode, setPasscode, authError, onSubmit }) {
  return React.createElement('main', { className: 'auth-screen' },
    React.createElement('section', { className: 'auth-card' },
      React.createElement('p', { className: 'eyebrow' }, 'Protected CHW dashboard'),
      React.createElement('h1', null, 'Rural Health AI Surveillance'),
      React.createElement('p', null, 'Enter the Community Health Worker passcode to view outbreak intelligence.'),
      React.createElement('input', {
        type: 'password',
        inputMode: 'numeric',
        value: passcode,
        placeholder: 'Passcode',
        onChange: (event) => setPasscode(event.target.value),
        onKeyDown: (event) => event.key === 'Enter' && onSubmit()
      }),
      authError && React.createElement('p', { className: 'error' }, authError),
      React.createElement('button', { onClick: onSubmit, style: { marginTop: 12 } }, 'Unlock dashboard')
    )
  );
}

function Dashboard({ onLock }) {
  const [trends, setTrends] = useState(null);
  const [cases, setCases] = useState([]);
  const [toast, setToast] = useState('');
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  async function loadData() {
    const [trendsResponse, casesResponse] = await Promise.all([
      fetch(`${API_BASE}/api/trends`),
      fetch(`${API_BASE}/api/cases`)
    ]);
    setTrends(await trendsResponse.json());
    setCases(await casesResponse.json());
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!trends || !chartRef.current || !window.Chart) return;
    if (chartInstance.current) chartInstance.current.destroy();
    chartInstance.current = new Chart(chartRef.current, {
      type: 'bar',
      data: {
        labels: trends.dailyTimeline.map((item) => item.date),
        datasets: [{
          label: 'Cases',
          data: trends.dailyTimeline.map((item) => item.count),
          backgroundColor: trends.dailyTimeline.map((item) => item.count >= 5 ? '#b42318' : item.count >= 3 ? '#b65b00' : '#15803d')
        }]
      },
      options: {
        responsive: true,
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
        plugins: { legend: { display: false } }
      }
    });
  }, [trends]);

  const metrics = useMemo(() => {
    if (!trends) return { critical: 0, warning: 0, week: 0 };
    return {
      critical: trends.alerts.filter((alert) => alert.level === 'CRITICAL').length,
      warning: trends.alerts.filter((alert) => alert.level === 'WARNING').length,
      week: trends.dailyTimeline.reduce((sum, item) => sum + item.count, 0)
    };
  }, [trends]);

  async function submitCase(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      predictedDisease: form.get('predictedDisease'),
      severity: form.get('severity'),
      userLocation: {
        latitude: Number(form.get('latitude')),
        longitude: Number(form.get('longitude'))
      }
    };
    const response = await fetch(`${API_BASE}/api/log-case`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const saved = await response.json();
    if (response.ok) {
      setToast(`Case logged under ${saved.region}`);
      event.currentTarget.reset();
      await loadData();
    } else {
      setToast(saved.error || 'Unable to log case.');
    }
  }

  if (!trends) {
    return React.createElement('main', { className: 'app-shell' }, React.createElement('section', { className: 'panel' }, 'Loading surveillance data...'));
  }

  return React.createElement('main', { className: 'app-shell' },
    React.createElement('header', { className: 'topbar panel' },
      React.createElement('div', null,
        React.createElement('p', { className: 'eyebrow' }, 'Hurungwe District'),
        React.createElement('h1', null, 'Disease Surveillance Dashboard')
      ),
      React.createElement('button', { className: 'secondary', onClick: onLock }, 'Lock')
    ),
    React.createElement(AlertZone, { alerts: trends.alerts }),
    React.createElement('section', { className: 'metrics-grid' },
      React.createElement(MetricCard, { label: 'Total Reports', value: trends.total }),
      React.createElement(MetricCard, { label: 'Critical Alerts', value: metrics.critical }),
      React.createElement(MetricCard, { label: 'Warning Alerts', value: metrics.warning }),
      React.createElement(MetricCard, { label: 'Cases This Week', value: metrics.week })
    ),
    React.createElement('section', { className: 'grid-two' },
      React.createElement(ProgressPanel, { title: 'Disease Distribution', rows: trends.diseaseChart }),
      React.createElement(ProgressPanel, { title: 'Regional Case Load', rows: trends.regionChart })
    ),
    React.createElement('section', { className: 'panel', style: { marginBottom: 14 } },
      React.createElement('p', { className: 'eyebrow' }, 'Daily Reporting Rate'),
      React.createElement('canvas', { ref: chartRef, height: 110 })
    ),
    React.createElement(CaseLogTable, { cases }),
    React.createElement(LogCaseForm, { submitCase, toast })
  );
}

function AlertZone({ alerts }) {
  if (!alerts.length) {
    return React.createElement('section', { className: 'alert-zone' },
      React.createElement('div', { className: 'alert-card' }, 'No active localized outbreaks detected this week.')
    );
  }
  return React.createElement('section', { className: 'alert-zone' },
    alerts.map((alert) => React.createElement('div', { key: `${alert.region}-${alert.disease}`, className: `alert-card ${alert.level.toLowerCase()}` },
      React.createElement('strong', null, `${alert.level === 'CRITICAL' ? 'FLAME' : 'WARNING'} ${alert.level}: ${alert.disease}`),
      React.createElement('div', null, `${alert.region} - ${alert.count} cases`),
      React.createElement('div', null, alert.action)
    ))
  );
}

function MetricCard({ label, value }) {
  return React.createElement('article', { className: 'metric-card' },
    React.createElement('span', null, label),
    React.createElement('strong', null, value)
  );
}

function ProgressPanel({ title, rows }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return React.createElement('section', { className: 'panel' },
    React.createElement('h2', null, title),
    React.createElement('div', { className: 'progress-list' },
      rows.map((row) => React.createElement('div', { className: 'progress-row', key: row.name },
        React.createElement('span', null, row.name),
        React.createElement('div', { className: 'track' },
          React.createElement('div', { className: 'fill', style: { width: `${(row.count / max) * 100}%` } })
        ),
        React.createElement('strong', null, row.count)
      ))
    )
  );
}

function CaseLogTable({ cases }) {
  const [page, setPage] = useState(0);
  const pageSize = 8;
  const visible = cases.slice(page * pageSize, page * pageSize + pageSize);
  return React.createElement('section', { className: 'panel', style: { marginBottom: 14 } },
    React.createElement('h2', null, 'Case Log'),
    React.createElement('div', { className: 'table-wrap' },
      React.createElement('table', null,
        React.createElement('thead', null,
          React.createElement('tr', null,
            ['ID', 'Disease', 'Region', 'Severity', 'Timestamp'].map((heading) => React.createElement('th', { key: heading }, heading))
          )
        ),
        React.createElement('tbody', null,
          visible.map((record) => React.createElement('tr', { key: record.id },
            React.createElement('td', null, record.id),
            React.createElement('td', null, record.disease),
            React.createElement('td', null, record.region),
            React.createElement('td', null, React.createElement('span', { className: `badge ${record.severity}` }, record.severity)),
            React.createElement('td', null, new Date(record.timestamp).toLocaleString())
          ))
        )
      )
    ),
    React.createElement('button', { className: 'secondary', disabled: page === 0, onClick: () => setPage(page - 1) }, 'Previous'),
    React.createElement('button', { className: 'secondary', disabled: page * pageSize + pageSize >= cases.length, onClick: () => setPage(page + 1), style: { marginLeft: 8 } }, 'Next')
  );
}

function LogCaseForm({ submitCase, toast }) {
  return React.createElement('section', { className: 'panel' },
    React.createElement('h2', null, 'Log Case'),
    React.createElement('form', { className: 'form-grid', onSubmit: submitCase },
      React.createElement('label', null, 'Disease', React.createElement('select', { name: 'predictedDisease' }, DISEASES.map((disease) => React.createElement('option', { key: disease }, disease)))),
      React.createElement('label', null, 'Severity', React.createElement('select', { name: 'severity' }, ['Low', 'Medium', 'High'].map((severity) => React.createElement('option', { key: severity }, severity)))),
      React.createElement('label', null, 'Latitude', React.createElement('input', { name: 'latitude', type: 'number', step: 'any', required: true, placeholder: '-16.42' })),
      React.createElement('label', null, 'Longitude', React.createElement('input', { name: 'longitude', type: 'number', step: 'any', required: true, placeholder: '29.81' })),
      React.createElement('button', { type: 'submit' }, 'Log case')
    ),
    toast && React.createElement('div', { className: 'toast' }, toast)
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App));
