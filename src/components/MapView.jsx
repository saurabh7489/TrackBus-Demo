import React from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';

const busIcon = new L.DivIcon({ className:'bus-pin', html:'🚌', iconSize:[38,38], iconAnchor:[19,19] });
const stopIcon = new L.DivIcon({ className:'stop-pin', html:'<span></span>', iconSize:[16,16], iconAnchor:[8,8] });
function Recenter({ point }) {
  const map = useMap();
  useEffect(() => { if (point) map.panTo(point, { animate:true, duration:.6 }); }, [point, map]);
  return null;
}
export default function MapView({ location, route, stops }) {
  const center = location ? [location.lat, location.lng] : route[0];
  return <MapContainer center={center} zoom={13} scrollWheelZoom className="map">
    <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
    <Polyline positions={route} pathOptions={{ color:'#635bff', weight:5, opacity:.75, dashArray:'8 9' }}/>
    {stops.map(s => <Marker key={s.name} position={s.position} icon={stopIcon}><Popup><b>{s.name}</b><br/>Pickup point</Popup></Marker>)}
    {location?.lat && location?.lng && <Marker position={[location.lat, location.lng]} icon={busIcon}><Popup>College bus · Live location</Popup></Marker>}
    <Recenter point={location?.lat ? [location.lat, location.lng] : null}/>
  </MapContainer>;
}
