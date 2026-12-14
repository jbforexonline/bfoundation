import { Award } from 'lucide-react';
import '../components/dashboard/DashboardPage.scss';

const LEVELS = [
  ['Starter', '0-499'],
  ['Rising Star', '500-999'],
  ['Excellent', '1000-2999'],
  ['Elite', '3000-9999'],
  ['Presidential', '10,000+'],
];

// Shown in the fan and contestant dashboards (last item of the menu).
export default function VotingLevelsPage() {
  return (
    <div className="dash-page">
      <div className="dash-page__header">
        <div>
          <h1 className="dash-page__title">Voting Levels</h1>
          <p className="dash-page__subtitle">A contestant&rsquo;s level grows with the votes they receive.</p>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', maxWidth: 560, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', color: '#f0a93a' }}>
              <th style={{ padding: '12px 14px', borderBottom: '1px solid rgba(240,169,58,0.4)' }}>Level</th>
              <th style={{ padding: '12px 14px', borderBottom: '1px solid rgba(240,169,58,0.4)' }}>Votes</th>
            </tr>
          </thead>
          <tbody>
            {LEVELS.map(([level, votes]) => (
              <tr key={level}>
                <td style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255,255,255,0.08)', color: '#fff', fontWeight: 600 }}>
                  <Award size={15} style={{ color: '#f0a93a', verticalAlign: '-2px', marginRight: 8 }} />
                  {level}
                </td>
                <td style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255,255,255,0.08)', color: '#d8d4ca' }}>{votes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
