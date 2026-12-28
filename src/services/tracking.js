import React from "react";
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, firebaseReady } from '../firebase';

const demoKey = 'campusride-demo-location';
export async function publishLocation(busId, coords) {
  const payload = { ...coords, updatedAt: Date.now(), active: true };
  if (firebaseReady) {
    await setDoc(doc(db, 'buses', busId), { ...payload, updatedAt: serverTimestamp() }, { merge: true });
  } else {
    localStorage.setItem(demoKey, JSON.stringify(payload));
    window.dispatchEvent(new Event('campusride-location'));
  }
}
export function subscribeLocation(busId, callback) {
  if (firebaseReady) {
    return onSnapshot(doc(db, 'buses', busId), snap => callback(snap.exists() ? snap.data() : null));
  }
  const read = () => {
    try { callback(JSON.parse(localStorage.getItem(demoKey) || 'null')); } catch { callback(null); }
  };
  read();
  window.addEventListener('storage', read);
  window.addEventListener('campusride-location', read);
  return () => {
    window.removeEventListener('storage', read);
    window.removeEventListener('campusride-location', read);
  };
}
export async function stopTrip(busId) {
  if (firebaseReady) await setDoc(doc(db, 'buses', busId), { active: false }, { merge: true });
  else {
    const old = JSON.parse(localStorage.getItem(demoKey) || '{}');
    localStorage.setItem(demoKey, JSON.stringify({ ...old, active: false }));
    window.dispatchEvent(new Event('campusride-location'));
  }
}
