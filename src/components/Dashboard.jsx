import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Eye, MousePointerClick, CircleDollarSign, TrendingUp, TrendingDown, BarChart3, PieChart as PieChartIcon, Users, Heart, Calendar, Sun, Moon } from 'lucide-react';
import Papa from 'papaparse';

// ============================================================================
// ใส่ลิงก์ Google Sheet แบบ CSV ของคุณที่นี่ (Publish to web -> CSV)
// ============================================================================
const GOOGLE_SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSBbVfkVAUdfwZCUBfj8u2HV2PEXbxkimTXhy4wAJ8WY07jkK0brZK6q2f-NAUgDuexilV2d0XImdIN/pub?gid=783818780&single=true&output=csv";
// ============================================================================

const COLORS = ['#3b82f6', '#f59e0b'];

const formatNumber = (num) => new Intl.NumberFormat('en-US').format(num || 0);
const formatCurrency = (num) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num || 0);

const defaultMonthlyData = [
  { month: 'Jan', freegen: { impressions: 0, engagements: 0, adsSpend: 0 }, gamlangjai: { impressions: 0, engagements: 0, adsSpend: 0 } },
];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('god_project_darkmode') === 'true');

  useEffect(() => {
    if (isDarkMode) document.body.classList.add('dark');
    else document.body.classList.remove('dark');
    localStorage.setItem('god_project_darkmode', isDarkMode);
  }, [isDarkMode]);

  const [isFetching, setIsFetching] = useState(false);

  const [monthlyData, setMonthlyData] = useState(defaultMonthlyData);
  const [staticStats, setStaticStats] = useState({
    freegen: { qualityChats: 1, totalChats: 174 },
    gamlangjai: { qualityChats: 110, totalChats: 669 }
  });

  const [startMonthIndex, setStartMonthIndex] = useState(0);
  const [endMonthIndex, setEndMonthIndex] = useState(0);
  const [metricFilter, setMetricFilter] = useState('all');

  const [compareMonthA, setCompareMonthA] = useState(0);
  const [compareMonthB, setCompareMonthB] = useState(0);

  const isFirstLoad = useRef(true);

  const cleanNumber = (val) => {
    if (!val) return 0;
    if (typeof val === 'number') return val;
    const cleaned = val.replace(/,/g, '').trim();
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  };

  const fetchSheetData = () => {
    if (!GOOGLE_SHEET_CSV_URL || GOOGLE_SHEET_CSV_URL.includes("วางลิงก์_CSV_ที่ลงท้ายด้วย_output=csv_ที่นี่")) {
      return; 
    }
    
    setIsFetching(true);

    // ป้องกันปัญหา Caching ของบราวเซอร์ที่ทำให้ได้ข้อมูลเก่าสลับกับใหม่ โดยการเติม timestamp ท้ายลิงก์
    const noCacheUrl = GOOGLE_SHEET_CSV_URL + (GOOGLE_SHEET_CSV_URL.includes('?') ? '&' : '?') + 't=' + new Date().getTime();

    Papa.parse(noCacheUrl, {
      download: true,
      header: false,
      complete: (results) => {
        try {
          const rows = results.data;
          let fgTotal = 174, fgQuality = 1, glTotal = 669, glQuality = 110;
          
          for (let row of rows) {
            if (!row || !row.length) continue;
            const textA = (row[0] || '').toString().trim();
            const textB = (row[1] || '').toString().trim();
            
            if (textA.includes('จำนวนการทักแชท') || textB.includes('จำนวนการทักแชท')) {
              fgTotal = cleanNumber(row[2]) || cleanNumber(row[3]) || fgTotal;
              glTotal = cleanNumber(row[7]) || cleanNumber(row[8]) || cleanNumber(row[6]) || glTotal;
            }
            if (textA.includes('แชทคุณภาพ') || textA.includes('จำนวนผู้เชื่อ') || textB.includes('แชทคุณภาพ') || textB.includes('จำนวนผู้เชื่อ')) {
              fgQuality = cleanNumber(row[2]) || cleanNumber(row[3]) || fgQuality;
              glQuality = cleanNumber(row[7]) || cleanNumber(row[8]) || cleanNumber(row[6]) || glQuality;
            }
          }

          setStaticStats({
            freegen: { qualityChats: fgQuality, totalChats: fgTotal },
            gamlangjai: { qualityChats: glQuality, totalChats: glTotal }
          });

          let startIndex = -1;
          for (let i = 0; i < rows.length; i++) {
            if (rows[i][0] && (rows[i][0].toString().includes('Jan.') || rows[i][0].toString().includes('Feb.'))) {
              startIndex = i;
              break;
            }
          }

          if (startIndex !== -1) {
            const newMonthlyData = [];
            for (let i = startIndex; i < rows.length; i++) {
              const row = rows[i];
              const monthStr = row[0] ? row[0].toString().trim() : '';
              if (!monthStr || monthStr.toLowerCase().includes('total')) break;

              newMonthlyData.push({
                month: monthStr.split('.')[0] || `Month ${i - startIndex + 1}`,
                freegen: {
                  impressions: cleanNumber(row[1]),
                  engagements: cleanNumber(row[2]),
                  adsSpend: cleanNumber(row[3])
                },
                gamlangjai: {
                  impressions: cleanNumber(row[5]),
                  engagements: cleanNumber(row[6]),
                  adsSpend: cleanNumber(row[7])
                }
              });
            }

            if (newMonthlyData.length > 0) {
              setMonthlyData(newMonthlyData);

              // ถ้าเป็นการโหลดครั้งแรก ให้เซ็ตเดือนเริ่มต้นเป็นมกราคม และเดือนสิ้นสุดเป็นเดือนล่าสุดที่มีข้อมูล
              if (isFirstLoad.current) {
                let latestDataMonthIndex = 0;
                for (let i = 0; i < newMonthlyData.length; i++) {
                  const d = newMonthlyData[i];
                  // ตรวจสอบว่าเดือนนั้นมีข้อมูลการใช้อย่างน้อย 1 ค่าหรือไม่
                  if (d.freegen.impressions > 0 || d.gamlangjai.impressions > 0 || d.freegen.adsSpend > 0 || d.gamlangjai.adsSpend > 0) {
                    latestDataMonthIndex = i;
                  }
                }
                
                setStartMonthIndex(0);
                setEndMonthIndex(latestDataMonthIndex);
                setCompareMonthA(0);
                setCompareMonthB(latestDataMonthIndex);
                isFirstLoad.current = false;
              } else {
                // ถ้าไม่ใช่ครั้งแรก แค่ตรวจสอบไม่ให้ index เกินจากข้อมูลที่มี
                setEndMonthIndex((prev) => Math.min(prev, newMonthlyData.length - 1));
                setCompareMonthA((prev) => Math.min(prev, newMonthlyData.length - 1));
                setCompareMonthB((prev) => Math.min(prev, newMonthlyData.length - 1));
              }
            }
          }
          setIsFetching(false);
        } catch (err) {
          console.error(err);
          setIsFetching(false);
        }
      },
      error: (err) => {
        console.error("CSV Fetch Error:", err);
        setIsFetching(false);
      }
    });
  };

  useEffect(() => {
    fetchSheetData();

    const interval = setInterval(() => {
      fetchSheetData();
    }, 10000); 

    return () => clearInterval(interval);
  }, []);

  const aggregatedData = useMemo(() => {
    let fImp = 0, fEng = 0, fSpend = 0;
    let gImp = 0, gEng = 0, gSpend = 0;

    const endIdx = Math.min(endMonthIndex, monthlyData.length - 1);
    const startIdx = Math.max(0, Math.min(startMonthIndex, endIdx));

    for (let i = startIdx; i <= endIdx; i++) {
      const data = monthlyData[i];
      if (!data) continue;
      fImp += data.freegen.impressions;
      fEng += data.freegen.engagements;
      fSpend += data.freegen.adsSpend;
      
      gImp += data.gamlangjai.impressions;
      gEng += data.gamlangjai.engagements;
      gSpend += data.gamlangjai.adsSpend;
    }

    const tImp = fImp + gImp;
    const tEng = fEng + gEng;
    const tSpend = fSpend + gSpend;

    return {
      overview: {
        totalImpressions: tImp,
        totalEngagements: tEng,
        totalAdsSpend: tSpend,
        engagementRate: tImp > 0 ? ((tEng / tImp) * 100).toFixed(2) + "%" : "0%",
        costPerEngagement: tEng > 0 ? (tSpend / tEng).toFixed(2) : 0
      },
      entities: {
        freegen: {
          impressions: fImp,
          engagements: fEng,
          adsSpend: fSpend,
          qualityChats: staticStats.freegen.qualityChats,
          totalChats: staticStats.freegen.totalChats,
          conversionRate: staticStats.freegen.totalChats > 0 ? ((staticStats.freegen.qualityChats / staticStats.freegen.totalChats) * 100).toFixed(2) + "%" : "0%",
          costPerEngagement: fEng > 0 ? (fSpend / fEng).toFixed(2) : 0,
          costPerChat: staticStats.freegen.totalChats > 0 ? (fSpend / staticStats.freegen.totalChats).toFixed(2) : 0
        },
        gamlangjai: {
          impressions: gImp,
          engagements: gEng,
          adsSpend: gSpend,
          qualityChats: staticStats.gamlangjai.qualityChats,
          totalChats: staticStats.gamlangjai.totalChats,
          conversionRate: staticStats.gamlangjai.totalChats > 0 ? ((staticStats.gamlangjai.qualityChats / staticStats.gamlangjai.totalChats) * 100).toFixed(2) + "%" : "0%",
          costPerEngagement: gEng > 0 ? (gSpend / gEng).toFixed(2) : 0,
          costPerChat: staticStats.gamlangjai.totalChats > 0 ? (gSpend / staticStats.gamlangjai.totalChats).toFixed(2) : 0
        }
      }
    };
  }, [startMonthIndex, endMonthIndex, monthlyData, staticStats]);

  const barData = [
    { name: 'Engagements', FreeGen: aggregatedData.entities.freegen.engagements, Gamlangjai: aggregatedData.entities.gamlangjai.engagements },
    { name: 'Chats (x100 for visibility)', FreeGen: aggregatedData.entities.freegen.totalChats * 100, Gamlangjai: aggregatedData.entities.gamlangjai.totalChats * 100 },
  ];

  const pieData = [
    { name: 'FreeGen', value: aggregatedData.entities.freegen.adsSpend },
    { name: 'Gamlangjai', value: aggregatedData.entities.gamlangjai.adsSpend },
  ];

  const cMonthA = Math.min(compareMonthA, monthlyData.length - 1);
  const cMonthB = Math.min(compareMonthB, monthlyData.length - 1);
  const monthAData = monthlyData[cMonthA] || defaultMonthlyData[0];
  const monthBData = monthlyData[cMonthB] || defaultMonthlyData[0];

  const renderGrowth = (valA, valB) => {
    if (valA === 0 && valB === 0) return <span>-</span>;
    if (valA === 0) return <span className="text-green">+100%</span>;
    const diff = ((valB - valA) / valA) * 100;
    const isPos = diff >= 0;
    return (
      <span className={isPos ? "text-green" : "text-red"} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        {isPos ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        {Math.abs(diff).toFixed(1)}%
      </span>
    );
  };

  const trendData = monthlyData.map(d => ({
    name: d.month,
    'FreeGen Impressions': d.freegen.impressions,
    'Gamlangjai Impressions': d.gamlangjai.impressions,
    'FreeGen Spend': d.freegen.adsSpend,
    'Gamlangjai Spend': d.gamlangjai.adsSpend,
  }));

  return (
    <div className="container">
      {/* Header */}
      <header className="header">
        <div className="header-title-container">
          <div className="header-icon">
            <BarChart3 size={24} />
          </div>
          <div className="header-title">
            <h1>G.O.D. Project 2026</h1>
            <p>Social Media Performance Report</p>
          </div>
        </div>
        
        {/* Navigation Tabs */}
        <div className="nav-tabs">
          <button className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
            ภาพรวม & ฟิลเตอร์ (Overview)
          </button>
          <button className={`tab-btn ${activeTab === 'compare' ? 'active' : ''}`} onClick={() => setActiveTab('compare')}>
            เปรียบเทียบรายเดือน (Compare)
          </button>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)} 
            title="Toggle Dark Mode"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', background: isDarkMode ? '#1e293b' : '#f1f5f9', color: isDarkMode ? '#f8fafc' : '#0f172a', border: 'none', borderRadius: '50%', cursor: 'pointer', transition: 'all 0.2s' }}
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          
          {/* Live Indicator */}
          <div className="live-update" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: isFetching ? '#fef3c7' : '#dcfce7', color: isFetching ? '#d97706' : '#166534', padding: '0.5rem 1rem', borderRadius: '9999px', fontSize: '0.875rem', fontWeight: 500 }}>
            <div className="live-dot" style={{ width: '8px', height: '8px', borderRadius: '50%', background: isFetching ? '#f59e0b' : '#22c55e', animation: 'pulse 2s infinite' }}></div>
            {isFetching ? 'Updating Data...' : 'Live Data Connected'}
          </div>
        </div>
      </header>

      {activeTab === 'overview' && (
        <>
          {/* Filters Area */}
          <div className="filters-section white-panel">
            <div className="filter-group">
              <label><Calendar size={16} /> เลือกช่วงเดือน (Month Range)</label>
              <div className="select-row">
                <select value={startMonthIndex} onChange={(e) => setStartMonthIndex(Number(e.target.value))}>
                  {monthlyData.map((d, i) => <option key={`start-${i}`} value={i} disabled={i > endMonthIndex}>{d.month}</option>)}
                </select>
                <span>ถึง</span>
                <select value={endMonthIndex} onChange={(e) => setEndMonthIndex(Number(e.target.value))}>
                  {monthlyData.map((d, i) => <option key={`end-${i}`} value={i} disabled={i < startMonthIndex}>{d.month}</option>)}
                </select>
              </div>
            </div>

            <div className="filter-group">
              <label><Eye size={16} /> เลือกดูเฉพาะข้อมูล (Specific Metric)</label>
              <select value={metricFilter} onChange={(e) => setMetricFilter(e.target.value)}>
                <option value="all">ดูทั้งหมด (All)</option>
                <option value="impressions">เฉพาะยอดวิว (Impressions Only)</option>
                <option value="engagements">เฉพาะการมีส่วนร่วม (Engagements Only)</option>
                <option value="spend">เฉพาะค่าใช้จ่าย (Ads Spend Only)</option>
              </select>
            </div>
          </div>

          {/* Top Cards */}
          <div className="top-cards">
            {(metricFilter === 'all' || metricFilter === 'impressions') && (
              <div className="card card-blue">
                <div className="card-title">TOTAL IMPRESSIONS</div>
                <div className="card-value">{formatNumber(aggregatedData.overview.totalImpressions)}</div>
                <div className="card-badge"><TrendingUp size={16} /> ภาพรวมเข้าถึงผู้คนได้ดีมาก</div>
                <div className="card-icon-bg"><Eye size={24} /></div>
              </div>
            )}
            
            {(metricFilter === 'all' || metricFilter === 'engagements') && (
              <div className="card card-orange">
                <div className="card-title">TOTAL ENGAGEMENTS</div>
                <div className="card-value">{formatNumber(aggregatedData.overview.totalEngagements)}</div>
                <div className="card-badge"><TrendingUp size={16} /> อัตราส่วนร่วม {aggregatedData.overview.engagementRate}</div>
                <div className="card-icon-bg"><MousePointerClick size={24} /></div>
              </div>
            )}

            {(metricFilter === 'all' || metricFilter === 'spend') && (
              <div className="card card-pink">
                <div className="card-title">TOTAL ADS SPEND</div>
                <div className="card-value">฿{formatNumber(aggregatedData.overview.totalAdsSpend)}</div>
                <div className="card-badge"><CircleDollarSign size={16} /> เฉลี่ย {aggregatedData.overview.costPerEngagement} บาท / Engagement</div>
                <div className="card-icon-bg"><CircleDollarSign size={24} /></div>
              </div>
            )}
          </div>

          {/* Middle Charts */}
          {metricFilter === 'all' && (
            <div className="charts-grid">
              <div className="white-panel">
                <div className="panel-title"><BarChart3 size={20} color="#10b981" />เปรียบเทียบผลลัพธ์ (Engagements & Chats)</div>
                <div style={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer>
                    <BarChart data={barData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} />
                      <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => formatNumber(value)} />
                      <RechartsTooltip cursor={{ fill: 'transparent' }} formatter={(value) => formatNumber(value)} />
                      <Legend iconType="square" />
                      <Bar dataKey="FreeGen" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={60} />
                      <Bar dataKey="Gamlangjai" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={60} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="white-panel">
                <div className="panel-title"><PieChartIcon size={20} color="#10b981" />สัดส่วนการใช้งบประมาณ (Ads Spend)</div>
                <div style={{ width: '100%', height: 300, position: 'relative' }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={80} outerRadius={120} fill="#8884d8" paddingAngle={0} dataKey="value" stroke="none">
                        {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <RechartsTooltip formatter={(value) => `฿${formatNumber(value)}`} />
                      <Legend iconType="square" verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', marginTop: '-15px' }}>
                    <div style={{ fontSize: '0.875rem', color: '#64748b' }}>Total Spend</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>฿{(aggregatedData.overview.totalAdsSpend / 1000).toFixed(1)}k</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Cards */}
          <div className="bottom-cards">
            {/* FreeGen Card */}
            <div className="entity-card entity-freegen">
              <div className="entity-header">
                <div>
                  <div className="entity-badge badge-freegen">FREEGEN</div>
                  <div className="entity-name">Human Trafficking</div>
                </div>
                <div className="entity-icon icon-freegen"><Users size={24} /></div>
              </div>

              <div className="stats-grid">
                {(metricFilter === 'all' || metricFilter === 'impressions') && (
                  <div className="stat-box"><div className="stat-label">Impressions</div><div className="stat-value">{formatNumber(aggregatedData.entities.freegen.impressions)}</div></div>
                )}
                {(metricFilter === 'all' || metricFilter === 'engagements') && (
                  <div className="stat-box"><div className="stat-label">Engagements</div><div className="stat-value">{formatNumber(aggregatedData.entities.freegen.engagements)}</div></div>
                )}
              </div>

              {metricFilter === 'all' && (
                <div className="progress-section">
                  <div className="progress-header">
                    <span style={{ color: '#475569' }}>แชทคุณภาพ / การทักแชท</span>
                    <span style={{ color: '#2563eb' }}>{aggregatedData.entities.freegen.qualityChats} / {aggregatedData.entities.freegen.totalChats}</span>
                  </div>
                  <div className="progress-bar-bg"><div className="progress-bar-fill fill-freegen" style={{ width: `${(aggregatedData.entities.freegen.qualityChats / aggregatedData.entities.freegen.totalChats) * 100}%` }}></div></div>
                  <div className="conversion-rate">Conversion Rate: {aggregatedData.entities.freegen.conversionRate}</div>
                </div>
              )}

              {(metricFilter === 'all' || metricFilter === 'spend') && (
                <>
                  <div className="spend-row"><div className="spend-label">Ads Spend</div><div className="spend-value">฿{formatCurrency(aggregatedData.entities.freegen.adsSpend)}</div></div>
                  <div className="cost-grid">
                    <div className="cost-box"><div className="cost-label">Cost / Engagement</div><div className="cost-value">฿{aggregatedData.entities.freegen.costPerEngagement}</div></div>
                    <div className="cost-box"><div className="cost-label">Cost / Chat</div><div className="cost-value">฿{aggregatedData.entities.freegen.costPerChat}</div></div>
                  </div>
                </>
              )}
            </div>

            {/* Gamlangjai Card */}
            <div className="entity-card entity-gamlangjai">
              <div className="entity-header">
                <div>
                  <div className="entity-badge badge-gamlangjai">GAMLANGJAI</div>
                  <div className="entity-name">gospel</div>
                </div>
                <div className="entity-icon icon-gamlangjai"><Heart size={24} /></div>
              </div>

              <div className="stats-grid">
                {(metricFilter === 'all' || metricFilter === 'impressions') && (
                  <div className="stat-box"><div className="stat-label">Impressions</div><div className="stat-value">{formatNumber(aggregatedData.entities.gamlangjai.impressions)}</div></div>
                )}
                {(metricFilter === 'all' || metricFilter === 'engagements') && (
                  <div className="stat-box"><div className="stat-label">Engagements</div><div className="stat-value">{formatNumber(aggregatedData.entities.gamlangjai.engagements)}</div></div>
                )}
              </div>

              {metricFilter === 'all' && (
                <div className="progress-section">
                  <div className="progress-header">
                    <span style={{ color: '#475569' }}>จำนวนผู้เชื่อ / การทักแชท</span>
                    <span style={{ color: '#d97706' }}>{aggregatedData.entities.gamlangjai.qualityChats} / {aggregatedData.entities.gamlangjai.totalChats}</span>
                  </div>
                  <div className="progress-bar-bg"><div className="progress-bar-fill fill-gamlangjai" style={{ width: `${(aggregatedData.entities.gamlangjai.qualityChats / aggregatedData.entities.gamlangjai.totalChats) * 100}%` }}></div></div>
                  <div className="conversion-rate">Conversion Rate: {aggregatedData.entities.gamlangjai.conversionRate}</div>
                </div>
              )}

              {(metricFilter === 'all' || metricFilter === 'spend') && (
                <>
                  <div className="spend-row"><div className="spend-label">Ads Spend</div><div className="spend-value">฿{formatCurrency(aggregatedData.entities.gamlangjai.adsSpend)}</div></div>
                  <div className="cost-grid">
                    <div className="cost-box"><div className="cost-label">Cost / Engagement</div><div className="cost-value">฿{aggregatedData.entities.gamlangjai.costPerEngagement}</div></div>
                    <div className="cost-box"><div className="cost-label">Cost / Chat</div><div className="cost-value">฿{aggregatedData.entities.gamlangjai.costPerChat}</div></div>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'compare' && (
        <div className="compare-section">
          <div className="filters-section white-panel" style={{ marginBottom: '2rem' }}>
            <div className="filter-group">
              <label>เดือนหลัก (Month A)</label>
              <select value={compareMonthA} onChange={(e) => setCompareMonthA(Number(e.target.value))}>
                {monthlyData.map((d, i) => <option key={`cmpA-${i}`} value={i}>{d.month}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label>เดือนที่เปรียบเทียบ (Month B)</label>
              <select value={compareMonthB} onChange={(e) => setCompareMonthB(Number(e.target.value))}>
                {monthlyData.map((d, i) => <option key={`cmpB-${i}`} value={i}>{d.month}</option>)}
              </select>
            </div>
          </div>

          <div className="white-panel" style={{ overflowX: 'auto', marginBottom: '2rem' }}>
            <div className="panel-title">ตารางเปรียบเทียบการเติบโต (Growth Comparison)</div>
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Metric / Project</th>
                  <th>{monthAData.month} (A)</th>
                  <th>{monthBData.month} (B)</th>
                  <th>Growth (B vs A)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="row-header"><td colSpan={4}><strong>FreeGen (Human Trafficking)</strong></td></tr>
                <tr><td>Impressions</td><td>{formatNumber(monthAData.freegen.impressions)}</td><td>{formatNumber(monthBData.freegen.impressions)}</td><td>{renderGrowth(monthAData.freegen.impressions, monthBData.freegen.impressions)}</td></tr>
                <tr><td>Engagements</td><td>{formatNumber(monthAData.freegen.engagements)}</td><td>{formatNumber(monthBData.freegen.engagements)}</td><td>{renderGrowth(monthAData.freegen.engagements, monthBData.freegen.engagements)}</td></tr>
                <tr><td>Ads Spend</td><td>฿{formatCurrency(monthAData.freegen.adsSpend)}</td><td>฿{formatCurrency(monthBData.freegen.adsSpend)}</td><td>{renderGrowth(monthAData.freegen.adsSpend, monthBData.freegen.adsSpend)}</td></tr>

                <tr className="row-header"><td colSpan={4}><strong>Gamlangjai (gospel)</strong></td></tr>
                <tr><td>Impressions</td><td>{formatNumber(monthAData.gamlangjai.impressions)}</td><td>{formatNumber(monthBData.gamlangjai.impressions)}</td><td>{renderGrowth(monthAData.gamlangjai.impressions, monthBData.gamlangjai.impressions)}</td></tr>
                <tr><td>Engagements</td><td>{formatNumber(monthAData.gamlangjai.engagements)}</td><td>{formatNumber(monthBData.gamlangjai.engagements)}</td><td>{renderGrowth(monthAData.gamlangjai.engagements, monthBData.gamlangjai.engagements)}</td></tr>
                <tr><td>Ads Spend</td><td>฿{formatCurrency(monthAData.gamlangjai.adsSpend)}</td><td>฿{formatCurrency(monthBData.gamlangjai.adsSpend)}</td><td>{renderGrowth(monthAData.gamlangjai.adsSpend, monthBData.gamlangjai.adsSpend)}</td></tr>
              </tbody>
            </table>
          </div>

          <div className="charts-grid">
            <div className="white-panel">
              <div className="panel-title">เทรนด์ยอดวิว (Impressions Trend)</div>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <LineChart data={trendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => (value / 1000).toFixed(0) + 'k'} />
                    <RechartsTooltip formatter={(value) => formatNumber(value)} />
                    <Legend iconType="circle" />
                    <Line type="monotone" dataKey="FreeGen Impressions" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="Gamlangjai Impressions" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="white-panel">
              <div className="panel-title">เทรนด์ค่าใช้จ่าย (Ads Spend Trend)</div>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <LineChart data={trendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => '฿' + (value / 1000).toFixed(0) + 'k'} />
                    <RechartsTooltip formatter={(value) => '฿' + formatNumber(value)} />
                    <Legend iconType="circle" />
                    <Line type="monotone" dataKey="FreeGen Spend" stroke="#ec4899" strokeWidth={3} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="Gamlangjai Spend" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
