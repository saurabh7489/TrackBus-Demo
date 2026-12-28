import React from "react";
import { useEffect, useMemo, useState } from 'react';
import { BusFront, MapPin, Clock3, Navigation, Radio, ShieldCheck, UserRound, Play, Square, LocateFixed, Menu } from 'lucide-react';
import MapView from './components/MapView';
import { publishLocation, subscribeLocation, stopTrip } from './services/tracking';
import { firebaseReady } from './firebase';

const stops = [
  { name:'Sagar Railway Station', position:[23.8388,78.7378] },
  { name:'Civil Lines', position:[23.8351,78.7502] },
  { name:'Makronia', position:[23.8272,78.7732] },
  { name:'College Campus', position:[23.8158,78.7820] }
];
const route = stops.map(s => s.position);
const BUS_ID = 'campus-bus-01';
function distanceKm(a,b) {
  const r=6371, rad=x=>x*Math.PI/180, dLat=rad(b[0]-a[0]), dLon=rad(b[1]-a[1]);
  const x=Math.sin(dLat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLon/2)**2;
  return 2*r*Math.asin(Math.sqrt(x));
}
export default function App() {
  const [role,setRole]=useState('student');
  const [location,setLocation]=useState(null);
  const [sharing,setSharing]=useState(false);
  const [error,setError]=useState('');
  const [lastUpdate,setLastUpdate]=useState(null);
  const [demo,setDemo]=useState(false);
  useEffect(()=>subscribeLocation(BUS_ID, data=>{ if(data){setLocation(data);setLastUpdate(data.updatedAt?.toMillis?.() || data.updatedAt || Date.now());} }),[]);
  useEffect(()=>{
    if(role!=='driver' || !sharing || !navigator.geolocation) return;
    const id=navigator.geolocation.watchPosition(async p=>{
      const coords={lat:p.coords.latitude,lng:p.coords.longitude};
      try { await publishLocation(BUS_ID,coords); setError(''); }
      catch { setError('Location save nahi hui. Firebase configuration check karein.'); }
    }, e=>setError(e.message || 'GPS permission nahi mili.'), {enableHighAccuracy:true, maximumAge:3000, timeout:15000});
    return ()=>navigator.geolocation.clearWatch(id);
  },[role,sharing]);
  const nextStop = useMemo(()=>{
    if(!location?.lat) return stops[0];
    return stops.reduce((best,s)=>distanceKm([location.lat,location.lng],s.position)<distanceKm([location.lat,location.lng],best.position)?s:best,stops[0]);
  },[location]);
  const km = location?.lat ? distanceKm([location.lat,location.lng],stops[3].position) : null;
  const eta = km===null ? '--' : `${Math.max(1,Math.round(km/25*60))} min`;
  async function startDemo(){
    setDemo(true); setSharing(true);
    let i=0;
    const tick=async()=>{ const p=route[Math.min(i,route.length-1)]; await publishLocation(BUS_ID,{lat:p[0],lng:p[1]}); i=(i+1)%route.length; };
    await tick();
    const timer=setInterval(tick,5000);
    window.__campusRideDemo=timer;
  }
  async function endTrip(){
    setSharing(false); setDemo(false);
    if(window.__campusRideDemo) clearInterval(window.__campusRideDemo);
    await stopTrip(BUS_ID);
  }
  const updated = lastUpdate ? new Date(lastUpdate).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : 'Waiting for driver';
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><BusFront size={22}/></div><div><b>CampusRide</b><small>SMART BUS TRACKING</small></div></div>
      <div className="side-label">WORKSPACE</div>
      {['student','driver','admin'].map(r=><button key={r} className={`nav-item ${role===r?'selected':''}`} onClick={()=>setRole(r)}><span className="nav-icon">{r==='student'?<MapPin/>:r==='driver'?<Navigation/>:<ShieldCheck/>}</span>{r[0].toUpperCase()+r.slice(1)} Dashboard</button>)}
      <div className="sidebar-bottom"><div className="avatar">CR</div><div><b>Campus Transport</b><small>Demo workspace</small></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><div className="eyebrow">CAMPUS TRANSPORT / {role.toUpperCase()}</div><h1>{role==='student'?'Track your bus':role==='driver'?'Driver console':'Transport overview'}</h1></div><div className="top-right"><span className={`connection ${firebaseReady?'online':'demo-mode'}`}><i/> {firebaseReady?'Firebase connected':'Local demo mode'}</span><div className="profile"><UserRound size={17}/></div></div></header>
      {role==='driver' ? <section className="driver-panel">
        <div className="welcome"><div><span className="eyebrow">DRIVER PANEL</span><h2>Good day, Driver</h2><p>Trip start karein taaki students aapki live location dekh sakein.</p></div><div className="driver-bus"><BusFront size={34}/></div></div>
        <div className="driver-card"><div><span className="muted">ASSIGNED VEHICLE</span><h3>MP-15-101 <span className="pill">Route 01</span></h3><p>Sagar Railway Station → College Campus</p></div><div className="status-chip"><i className={sharing?'green-dot':''}/>{sharing?'Sharing location':'Trip not started'}</div></div>
        {error&&<div className="error">{error}</div>}
        <div className="driver-actions"><button className="primary-btn" onClick={()=>{setDemo(false);setSharing(true);}} disabled={sharing}><Play size={17}/> Start GPS Trip</button><button className="secondary-btn" onClick={startDemo}><Radio size={17}/> Demo tracking</button><button className="stop-btn" onClick={endTrip} disabled={!sharing}><Square size={16}/> End Trip</button></div>
        <div className="notice"><LocateFixed size={18}/><span><b>GPS permission required.</b> Start GPS Trip dabane par browser location permission maangega. Demo tracking sample route par marker move karta hai.</span></div>
        <div className="map-card"><div className="card-heading"><div><h3>Route preview</h3><p>Assigned route and pickup points</p></div><span className="live-label">ROUTE 01</span></div><MapView location={location} route={route} stops={stops}/></div>
      </section> : <section className="student-panel">
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-icon purple"><BusFront/></div><div><small>YOUR BUS</small><h3>MP-15-101</h3><span>Route 01</span></div></div>
          <div className="stat-card"><div className="stat-icon green"><Radio/></div><div><small>BUS STATUS</small><h3>{location?.active===false?'Trip ended':location?'On the way':'Not started'}</h3><span>{location?.active===false?'Driver ended trip':'Live GPS status'}</span></div></div>
          <div className="stat-card"><div className="stat-icon orange"><Clock3/></div><div><small>ETA TO CAMPUS</small><h3>{eta}</h3><span>Approximate estimate</span></div></div>
        </div>
        <div className="content-grid">
          <div className="map-card"><div className="card-heading"><div><h3>Live bus location</h3><p>Track your college bus in real time</p></div><span className={`live-label ${location?.active?'is-live':''}`}><i/> {location?.active?'LIVE':'WAITING'}</span></div><MapView location={location} route={route} stops={stops}/><div className="map-legend"><span><b className="legend-bus">🚌</b> Bus location</span><span><b className="legend-stop"/> Pickup point</span><span><b className="legend-line"/> Bus route</span></div></div>
          <div className="right-column">
            <div className="info-card"><div className="card-heading"><div><h3>Trip details</h3><p>Today's bus information</p></div></div><div className="detail-row"><span>Bus number</span><b>MP-15-101</b></div><div className="detail-row"><span>Next nearby stop</span><b>{location?.lat?nextStop.name:'Sagar Railway Station'}</b></div><div className="detail-row"><span>Distance to campus</span><b>{km===null?'--':`${km.toFixed(1)} km`}</b></div><div className="detail-row"><span>Last updated</span><b>{updated}</b></div></div>
            <div className="info-card stops-card"><div className="card-heading"><div><h3>Bus route</h3><p>Pickup points & destination</p></div></div><div className="timeline">{stops.map((s,i)=><div className="timeline-item" key={s.name}><div className={`timeline-dot ${i===3?'destination':''}`}/><div><b>{s.name}</b><small>{i===3?'Destination':`Pickup point ${i+1}`}</small></div></div>)}</div></div>
          </div>
        </div>
      </section>}
      <footer>CampusRide · College Bus Tracking System <span>Map data © OpenStreetMap contributors</span></footer>
    </main>
  </div>;
}
