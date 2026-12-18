import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Anchor, ArrowDownUp, BookOpen, Compass, Crosshair, GraduationCap, Menu, Navigation, Search, Ship, Waves, X } from 'lucide-react';

// General-purpose port reference data for the MVP. Coordinates are approximate port-city locations.
const PORTS = [
  {id:'alex',name:'Alexandria',country:'Egypt',lat:31.2001,lng:29.9187,region:'Mediterranean'},
  {id:'suez',name:'Suez',country:'Egypt',lat:29.9668,lng:32.5498,region:'Red Sea'},
  {id:'port-said',name:'Port Said',country:'Egypt',lat:31.2653,lng:32.3019,region:'Mediterranean'},
  {id:'lagos',name:'Lagos / Apapa',country:'Nigeria',lat:6.4474,lng:3.3594,region:'Gulf of Guinea'},
  {id:'durban',name:'Durban',country:'South Africa',lat:-29.8587,lng:31.0218,region:'Indian Ocean'},
  {id:'rotterdam',name:'Rotterdam',country:'Netherlands',lat:51.9244,lng:4.4777,region:'North Sea'},
  {id:'singapore',name:'Singapore',country:'Singapore',lat:1.2644,lng:103.8221,region:'Southeast Asia'},
  {id:'shanghai',name:'Shanghai',country:'China',lat:31.2304,lng:121.4737,region:'East China Sea'},
  {id:'new-york',name:'New York',country:'United States',lat:40.6892,lng:-74.0445,region:'North Atlantic'},
  {id:'los-angeles',name:'Los Angeles',country:'United States',lat:33.7361,lng:-118.2639,region:'Pacific'},
  {id:'mumbai',name:'Mumbai',country:'India',lat:18.9388,lng:72.8354,region:'Arabian Sea'},
  {id:'tokyo',name:'Tokyo',country:'Japan',lat:35.6175,lng:139.7798,region:'North Pacific'},
  {id:'istanbul',name:'Istanbul',country:'Türkiye',lat:41.0082,lng:28.9784,region:'Black Sea'},
  {id:'hamburg',name:'Hamburg',country:'Germany',lat:53.5461,lng:9.9661,region:'North Sea'},
  {id:'cape-town',name:'Cape Town',country:'South Africa',lat:-33.9249,lng:18.4241,region:'South Atlantic'},
  {id:'santos',name:'Santos',country:'Brazil',lat:-23.9608,lng:-46.3336,region:'South Atlantic'}
];
const createPortIcon = (type = '') => L.divIcon({
  className: 'port-marker-wrap',
  html: `<span class="port-marker ${type}"></span>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9]
});

const markerIcon = createPortIcon();
const originMarkerIcon = createPortIcon('origin');
const destinationMarkerIcon = createPortIcon('destination');
const waypointMarkerIcon = createPortIcon('waypoint');
const rad = n => n * Math.PI / 180;
function distanceNm(a,b) {
  const R = 3440.065, dLat=rad(b.lat-a.lat), dLon=rad(b.lng-a.lng);
  const x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;
  return 2*R*Math.asin(Math.sqrt(x));
}
function greatCirclePoints(a, b, segments = 80) {
  const toVector = (p) => {
    const lat = rad(p.lat);
    const lng = rad(p.lng);

    return [
      Math.cos(lat) * Math.cos(lng),
      Math.cos(lat) * Math.sin(lng),
      Math.sin(lat)
    ];
  };

  const A = toVector(a);
  const B = toVector(b);

  const dot = Math.max(-1, Math.min(1,
    A[0]*B[0] + A[1]*B[1] + A[2]*B[2]
  ));

  const omega = Math.acos(dot);

  if (omega < 0.000001) {
    return [[a.lat, a.lng], [b.lat, b.lng]];
  }

  const sinOmega = Math.sin(omega);
  const points = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;

    const wa = Math.sin((1-t)*omega) / sinOmega;
    const wb = Math.sin(t*omega) / sinOmega;

    const x = wa*A[0] + wb*B[0];
    const y = wa*A[1] + wb*B[1];
    const z = wa*A[2] + wb*B[2];

    const lat = Math.atan2(z, Math.sqrt(x*x+y*y));
    const lng = Math.atan2(y, x);

    points.push([lat * 180 / Math.PI, lng * 180 / Math.PI]);
  }

  return points;
}
function FitRoute({points}) {
  const map = useMap();

  React.useEffect(() => {
    if (points.length >= 2) {
      map.fitBounds(
        points.map(p => [p.lat, p.lng]),
        {
          padding: [70, 70],
          maxZoom: 5
        }
      );
    }
  }, [points, map]);

  return null;
}

function App() {
  const [query,setQuery]=useState('');
  const [from,setFrom]=useState(PORTS[0].id);
  const [to,setTo]=useState(PORTS[3].id);
  const [waypoints,setWaypoints]=useState([]);
  const [speed,setSpeed]=useState('14');
  const [departureTime,setDepartureTime]=useState('');
  const [activeTab,setActiveTab]=useState('voyage');
  const [mobileOpen,setMobileOpen]=useState(false);
  const [notice,setNotice]=useState('');
  const [editingVoyageId, setEditingVoyageId] = useState(null);
 const saveVoyage = () => {
  if (!valid || !validSpeed) return;

  const voyage = {
    id: editingVoyageId ?? Date.now(),
    from: departure.name,
    to: destination.name,
    fromId: from,
    toId: to,
    distance: Math.round(nm),
    speed: speedKn,
    departureTime: departureTime || null,
    arrivalTime: arrivalTime ? arrivalTime.toISOString() : null,
    savedAt: new Date().toISOString(),
    waypoints: selectedWaypoints.map(p => p.name),
    waypointIds: [...waypoints],
  };

  setSavedVoyages(previous =>
    editingVoyageId
      ? previous.map(v => v.id === editingVoyageId ? voyage : v)
      : [voyage, ...previous]
  );

  setEditingVoyageId(null);
  setNotice(editingVoyageId ? 'Voyage updated.' : 'Voyage saved.');
};

useEffect(() => {
  localStorage.setItem('navsea-voyages', JSON.stringify(savedVoyages));
}, [savedVoyages]);
  const filtered=useMemo(()=>PORTS.filter(p=>(p.name+' '+p.country+' '+p.region).toLowerCase().includes(query.toLowerCase())),[query]);
const departure = PORTS.find(p => p.id === from);
const destination = PORTS.find(p => p.id === to);

const valid = departure && destination && from !== to;

const selectedWaypoints = waypoints
  .map(id => PORTS.find(p => p.id === id))
  .filter(Boolean);

const route = valid
  ? [departure, ...selectedWaypoints, destination]
  : [];

const nm = valid
  ? route.slice(1).reduce(
      (total, point, index) =>
        total + distanceNm(route[index], point),
      0
    )
  : 0;
  const speedKn = Number(speed);
const validSpeed = Number.isFinite(speedKn) && speedKn >= 1 && speedKn <= 40;
const hours = valid && validSpeed ? nm / speedKn : 0;
const eta = hours ? `${Math.floor(hours/24)}d ${Math.round(hours%24)}h` : '—';

const arrivalTime = valid && validSpeed && departureTime && hours > 0
  ? new Date(new Date(departureTime).getTime() + hours * 3600000)
  : null;

const arrivalLabel = arrivalTime && !Number.isNaN(arrivalTime.getTime())
  ? arrivalTime.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    })
  : 'Choose departure time';
  const routeSegments = valid
  ? route.slice(1).map((point, index) =>
      greatCirclePoints(route[index], point)
    )
  : [];
  const selectPort=(id)=>{ if(!from || from===to) setFrom(id); else setTo(id); };
const swap = () => {
  setFrom(to);
  setTo(from);
  setWaypoints(previous => [...previous].reverse());
};

const setPort = (which, id) => {
  if (which === 'from') {
    setFrom(id);
  } else {
    setTo(id);
  }

  setWaypoints(previous =>
    previous.filter(waypoint => waypoint !== id)
  );
};

const addWaypoint = () => {
  const used = new Set([from, to, ...waypoints]);
  const nextPort = PORTS.find(p => !used.has(p.id));

  if (nextPort) {
    setWaypoints(previous => [...previous, nextPort.id]);
  }
};

const removeWaypoint = (index) => {
  setWaypoints(previous =>
    previous.filter((_, i) => i !== index)
  );
};
  const moveWaypoint = (index, direction) => {
  setWaypoints(previous => {
    const next = [...previous];
    const target = index + direction;

    if (target < 0 || target >= next.length) return previous;

    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });
};

const updateWaypoint = (index, id) => {
  setWaypoints(previous =>
    previous.map((waypoint, i) =>
      i === index ? id : waypoint
    )
  );
};
  const format=n=>Math.round(n).toLocaleString('en-US');
  const saveVoyage = () => {
  if (!valid || !validSpeed) return;

  const voyage = {
    id: Date.now(),
    from: departure.name,
    to: destination.name,
    distance: Math.round(nm),
    speed: speedKn,
    departureTime: departureTime || null,
    arrivalTime: arrivalTime ? arrivalTime.toISOString() : null,
    savedAt: new Date().toISOString(),
    waypoints: selectedWaypoints.map(p => p.name),
  };

  setSavedVoyages(previous => [voyage, ...previous]);
};
  const loadVoyage = (voyage) => {
  const loadedFrom = voyage.fromId ||
    PORTS.find(p => p.name === voyage.from)?.id;

  const loadedTo = voyage.toId ||
    PORTS.find(p => p.name === voyage.to)?.id;

  const loadedWaypoints = voyage.waypointIds ||
    (voyage.waypoints || [])
      .map(name => PORTS.find(p => p.name === name)?.id)
      .filter(Boolean);

  if (!loadedFrom || !loadedTo) {
    setNotice('Could not restore this voyage: a port is missing.');
    return;
  }

  setFrom(loadedFrom);
  setTo(loadedTo);
  setWaypoints(loadedWaypoints);
  setSpeed(String(voyage.speed || 14));
  setDepartureTime(voyage.departureTime || '');
  setEditingVoyageId(voyage.id);
  setActiveTab('voyage');
  setNotice('Voyage loaded. Make your changes and save.');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const deleteVoyage = (id) => {
  setSavedVoyages(previous => previous.filter(v => v.id !== id));
};
const printVoyageReport = (voyage) => {
  const report = `
    <html>
      <head>
        <title>NAVSEA Voyage Report</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 40px;
            color: #102b40;
          }
          h1 { color: #087f9c; }
          .item {
            padding: 14px 0;
            border-bottom: 1px solid #ddd;
          }
          small { color: #667; }
        </style>
      </head>
      <body>
        <h1>NAVSEA</h1>
        <h2>Voyage Planning Report</h2>
        <div class="item"><b>Departure:</b> ${voyage.from}</div>
        <div class="item"><b>Destination:</b> ${voyage.to}</div>
        <div class="item">
  <b>Waypoints:</b>
  ${voyage.waypoints?.length
    ? voyage.waypoints.join(' → ')
    : 'None'}
</div>
        <div class="item"><b>Estimated distance:</b> ${voyage.distance} NM</div>
        <div class="item"><b>Vessel speed:</b> ${voyage.speed} knots</div>
        <div class="item"><b>Departure:</b> ${voyage.departureTime ? new Date(voyage.departureTime).toLocaleString() : 'Not specified'}</div>
        <div class="item"><b>Estimated arrival:</b> ${voyage.arrivalTime ? new Date(voyage.arrivalTime).toLocaleString() : 'Not calculated'}</div>
        <br/>
        <small>
          Preliminary planning estimate only. Not a navigationally
          validated passage plan. Consult official nautical charts,
          publications and bridge procedures.
        </small>
        <script>window.onload = () => window.print();</script>
      </body>
    </html>
  `;

  const reportWindow = window.open('', '_blank');
  if (!reportWindow) {
    alert('Allow pop-ups to generate your report.');
    return;
  }
  reportWindow.document.write(report);
  reportWindow.document.close();
};
  return <div className="shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Waves size={22}/></div><div><div className="brand-name">NAVSEA</div><div className="brand-sub">MARITIME INTELLIGENCE</div></div></div>
      <div className="top-center"><span className="live-dot"></span> PLANNING WORKSPACE <span className="top-divider">/</span> GLOBAL VIEW</div>
      <button className="mobile-menu" onClick={()=>setMobileOpen(!mobileOpen)} aria-label="Toggle menu">{mobileOpen?<X/>:<Menu/>}</button>
      <div className="top-right"><span className="status-chip"><span className="live-dot"></span> MVP PREVIEW</span><div className="avatar">NS</div></div>
    </header>
    <div className="layout">
      <aside className={`sidebar ${mobileOpen?'open':''}`}>
        <div className="side-label">WORKSPACE</div>
        <button className={`nav-item ${activeTab==='voyage'?'active':''}`} onClick={()=>{setActiveTab('voyage');setMobileOpen(false)}}><Compass size={18}/> Voyage planner <span className="nav-count">01</span></button>
        <button className={`nav-item ${activeTab==='academy'?'active':''}`} onClick={()=>{setActiveTab('academy');setMobileOpen(false)}}><GraduationCap size={18}/> Student academy</button>
        <div className="side-rule"></div>
        <div className="side-label">REFERENCE</div>
        <div className="side-info"><div className="side-icon"><Anchor size={16}/></div><div><b>Port directory</b><small>{PORTS.length} sample ports indexed</small></div></div>
        <div className="side-info"><div className="side-icon"><Navigation size={16}/></div><div><b>Route estimates</b><small>Great-circle distance</small></div></div>
        <div className="sidebar-bottom"><div className="safety-icon">i</div><div><b>Planning prototype</b><p>Not for use as a primary navigation system. Always consult official nautical publications and bridge procedures.</p></div></div>
      </aside>
      <main className="main">
        {activeTab==='voyage'?<>
          <div className="page-heading"><div><div className="eyebrow">GLOBAL OPERATIONS / ROUTE PLANNING</div><h1>Voyage planner<span>.</span></h1><p>Build a preliminary passage plan between ports around the world.</p></div><div className="heading-meta"><span className="meta-icon"><Crosshair size={16}/></span><div><small>MAP COVERAGE</small><b>Global overview</b></div></div></div>
          <section className="planner-card">
            <div className="planner-head"><div className="section-title"><span className="section-index">01</span><div><h2>Passage details</h2><p>Choose your departure and destination ports.</p></div></div><span className="draft-tag">PRELIMINARY PLAN</span></div>
            <div className="route-fields">
              <label className="port-field"><span>DEPARTURE PORT</span><div className="field-inner"><span className="field-dot origin"></span><select value={from} onChange={e=>setPort('from',e.target.value)}>{PORTS.map(p=><option key={p.id} value={p.id}>{p.name} — {p.country}</option>)}</select></div></label>
              <button className="swap-button" onClick={swap} title="Swap ports"><ArrowDownUp size={17}/></button>
              <label className="port-field"><span>DESTINATION PORT</span><div className="field-inner"><span className="field-dot destination"></span><select value={to} onChange={e=>setPort('to',e.target.value)}>{PORTS.map(p=><option key={p.id} value={p.id}>{p.name} — {p.country}</option>)}</select></div></label>
              <label className="speed-field"><span>VESSEL SPEED</span><div className="speed-input"><input type="number" min="1" max="40" value={speed} onChange={e=>setSpeed(e.target.value)}/><span>kn</span></div></label>
            </div>
            <div className="planner-head" style={{marginTop: 24}}>
  <div className="section-title">
    <span className="section-index">02</span>
    <div>
      <h2>Intermediate waypoints</h2>
      <p>Add ports between your departure and destination.</p>
    </div>
  </div>
  <button
    className="save-voyage-button"
    onClick={addWaypoint}
    disabled={waypoints.length >= PORTS.length - 2}
  >
    + Add waypoint
  </button>
</div>

{waypoints.map((waypointId, index) => (
  <div className="route-fields" key={`${waypointId}-${index}`}>
    <label className="port-field">
      <span>WAYPOINT {index + 1}</span>
      <div className="field-inner">
        <span className="field-dot destination"></span>
        <select
          value={waypointId}
          onChange={e => updateWaypoint(index, e.target.value)}
        >
          {PORTS.filter(p =>
            p.id === waypointId ||
            (
              p.id !== from &&
              p.id !== to &&
              !waypoints.some(
                (id, i) => i !== index && id === p.id
              )
            )
          ).map(p => (
            <option key={p.id} value={p.id}>
              {p.name} — {p.country}
            </option>
          ))}
        </select>
      </div>
    </label>

   <div className="waypoint-actions">
  <button
    className="swap-button"
    onClick={() => moveWaypoint(index, -1)}
    disabled={index === 0}
    title="Move up"
  >
    ↑
  </button>

  <button
    className="swap-button"
    onClick={() => moveWaypoint(index, 1)}
    disabled={index === waypoints.length - 1}
    title="Move down"
  >
    ↓
  </button>

  <button
    className="swap-button"
    onClick={() => removeWaypoint(index)}
    title="Remove waypoint"
  >
    ×
  </button>
</div>
  </div>
))}
            <div className="schedule-field">
  <label htmlFor="departure-time">
    PLANNED DEPARTURE (DEVICE LOCAL TIME)
  </label>
  <input
    id="departure-time"
    type="datetime-local"
    value={departureTime}
    onChange={e=>setDepartureTime(e.target.value)}
  />
</div>
            {!valid&&<div className="inline-warning">Select two different ports to calculate a route.</div>}
            {notice && (
  <div className="inline-warning">
    {notice}
    <button
      onClick={() => setNotice('')}
      style={{ marginLeft: 10 }}
    >
      Dismiss
    </button>
  </div>
)}
            <div className="metrics">
              <div className="metric"><small>EST. DISTANCE</small><strong>{valid?format(nm):'—'} <em>NM</em></strong><span>Great-circle estimate</span></div>
              <div className="metric"><small>EST. UNDERWAY TIME</small><strong>{eta}</strong><span>At {speed||'—'} knots, continuous</span></div>
              <div className="metric"><small>ROUTE STATUS</small><strong className="metric-status"><span className="live-dot"></span>{valid?'Calculated':'Awaiting ports'}</strong><span>Not navigationally validated</span></div>
            </div>
            <div className="arrival-summary">
  <span>ESTIMATED ARRIVAL</span>
  <strong>{arrivalLabel}</strong>
  <small>
    Based on direct-distance estimates and constant vessel speed.
    Time is displayed in your device's local timezone.
  </small>
</div>
<div className="voyage-actions">
  <button
    className="save-voyage-button"
    onClick={saveVoyage}
    disabled={!valid || !validSpeed}
  >
    <Anchor size={17} />
    {editingVoyageId ? 'Update saved voyage' : 'Save voyage plan'}
  </button>
  <span>{savedVoyages.length} saved voyages</span>
</div>
          </section>
          <section className="voyage-history">
  <div className="port-search-heading">
    <div>
      <div className="eyebrow">YOUR RECORDS</div>
      <h2>Saved voyages</h2>
    </div>
    <span>{savedVoyages.length} SAVED</span>
  </div>

  {savedVoyages.length === 0 ? (
    <p className="empty">Your saved voyage plans will appear here.</p>
  ) : (
    <div className="saved-voyage-list">
      {savedVoyages.map(v => (
        <article className="saved-voyage" key={v.id}>
          <div>
            <b>
  {v.from}
  {v.waypoints?.length
    ? ' → ' + v.waypoints.join(' → ')
    : ''}
  {' → ' + v.to}
</b>
            <p>{v.distance.toLocaleString()} NM · {v.speed} knots</p>
            <small>
              Departure: {v.departureTime
                ? new Date(v.departureTime).toLocaleString()
                : 'Not specified'}
            </small>
            <small>
              Estimated arrival: {v.arrivalTime
                ? new Date(v.arrivalTime).toLocaleString()
                : 'Not calculated'}
            </small>
          </div>

        <div className="saved-voyage-actions">
  <button onClick={() => loadVoyage(v)}>
    <Compass size={15}/> Load / Edit
  </button>

  <button onClick={() => printVoyageReport(v)}>
    <BookOpen size={15}/> Report
  </button>

  <button onClick={() => deleteVoyage(v.id)}>
    Delete
  </button>
</div>
        
        </article>
      ))}
    </div>
  )}
</section>
          <div className="map-section">
            <div className="map-title"><div><div className="eyebrow">LIVE MAP CANVAS</div><h2>Global maritime view</h2></div><div className="map-legend"><span><i className="legend-origin"></i> Departure</span><span><i className="legend-dest"></i> Destination</span><span><i className="legend-line"></i> Direct estimate</span></div></div>
            <div className="map-wrap">
              <MapContainer center={[22,20]} zoom={2} minZoom={2} maxZoom={9} scrollWheelZoom={true} worldCopyJump={true}>
                <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
                {PORTS.map(p => (
  <Marker
    key={p.id}
    position={[p.lat, p.lng]}
    icon={
      p.id === from
        ? originMarkerIcon
        : p.id === to
          ? destinationMarkerIcon
          : waypoints.includes(p.id)
            ? waypointMarkerIcon
            : markerIcon
    }
  >
    <Popup>
      <b>{p.name}</b>
      <br/>
      {p.country}
      <br/>
      <button
        className="popup-select"
        onClick={() => selectPort(p.id)}
      >
        Use in route
      </button>
    </Popup>
  </Marker>
))}
   {valid && (
  <>
    {routeSegments.map((segment, index) => (
      <Polyline
        key={index}
        positions={segment}
        pathOptions={{
          color: '#22c7df',
          weight: 3,
          dashArray: '8 8',
          opacity: 0.95
        }}
      />
    ))}

    <FitRoute points={route}/>
  </>
)}
              </MapContainer>
              <div className="map-overlay"><span className="map-overlay-dot"></span> GENERAL MAP DATA <span className="overlay-divider">•</span> NOT A NAUTICAL CHART</div>
              <div className="map-coordinates">WORLD / WGS84</div>
            </div>
            <div className="map-foot"><span><b>{valid?departure.name+' → '+destination.name:'Select ports to plot a route'}</b></span><span>Map tiles require an internet connection.</span></div>
          </div>
          <section className="port-search">
            <div className="port-search-heading"><div><div className="eyebrow">REFERENCE DATABASE</div><h2>Port directory</h2></div><span>{filtered.length} RESULTS</span></div>
            <div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search port, country or region..."/></div>
            <div className="port-grid">{filtered.map(p=><button key={p.id} className="port-tile" onClick={()=>selectPort(p.id)}><span className="port-tile-icon"><Anchor size={16}/></span><span><b>{p.name}</b><small>{p.country} · {p.region}</small></span><span className="port-arrow">↗</span></button>)}{filtered.length===0&&<div className="empty">No matching ports. Try another search.</div>}</div>
          </section>
        </>:<section className="academy">
          <div className="eyebrow">LEARNING / DECK OFFICER FOUNDATIONS</div><h1>Student academy<span>.</span></h1><p className="academy-intro">A growing learning space for maritime students. Start with the core concepts below.</p>
          <div className="academy-banner"><div><span className="academy-kicker">FOUNDATION MODULES</span><h2>Build your maritime knowledge.</h2><p>Structured topics for navigation students and future deck officers.</p></div><div className="academy-art"><Ship size={74}/><Waves size={110}/></div></div>
          <div className="module-grid">
            {[['01','Terrestrial navigation','Charts, coordinates, latitude, longitude and basic plotting.','12 topics'],['02','COLREGs foundations','Rules of the road, lights, shapes and sound signals.','10 topics'],['03','Meteorology','Weather systems, pressure, wind and sea conditions.','8 topics'],['04','Seamanship','Watchkeeping, knots, safety culture and deck operations.','9 topics']].map(m=><article className="module" key={m[0]}><span className="module-num">{m[0]}</span><BookOpen size={20}/><h3>{m[1]}</h3><p>{m[2]}</p><small>{m[3]} · CONTENT COMING SOON</small></article>)}
          </div>
        </section>}
        <footer><span>© 2026 NAVSEA · EARLY MVP</span><span>BUILT FOR THE MARITIME COMMUNITY</span></footer>
      </main>
    </div>
  </div>;
}
export default App;
