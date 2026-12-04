import React, { useState } from 'react';

export const HOSPITAL_MEDIA = {
  roomGeneral: {
    local: '/images/room-general.jpg',
    remote: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=1000&q=80'
  },
  roomPrivate: {
    local: '/images/room-private.jpg',
    remote: 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?auto=format&fit=crop&w=1000&q=80'
  },
  roomIcu: {
    local: '/images/room-icu.jpg',
    remote: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1000&q=80'
  },
  pharmacyBanner: {
    local: '/images/pharmacy-medicines.jpg',
    remote: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=1200&q=80'
  },
  medPills: {
    local: '/images/med-pills.jpg',
    remote: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80'
  },
  medCapsules: {
    local: '/images/med-capsules.jpg',
    remote: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?auto=format&fit=crop&w=800&q=80'
  },
  medBottles: {
    local: '/images/med-bottles.jpg',
    remote: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=80'
  },
  labBanner: {
    local: '/images/lab-diagnostics.jpg',
    remote: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=80'
  },
  hospitalBuilding: {
    local: '/images/hospital-building.jpg',
    remote: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1200&q=80'
  },
  clinicInterior: {
    local: '/images/clinic-interior.jpg',
    remote: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80'
  },
  consultationCare: {
    local: '/images/consultation.jpg',
    remote: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80'
  }
};

export function getRoomPhotoKey(wardType) {
  const k = String(wardType || '').toLowerCase();
  if (k === 'icu') return 'roomIcu';
  if (k === 'private') return 'roomPrivate';
  return 'roomGeneral';
}

export function getMedicinePhotoKey(form, idx = 0) {
  const f = String(form || '').toLowerCase();
  if (f.includes('capsule')) return 'medCapsules';
  if (f.includes('tablet')) return idx % 2 === 0 ? 'medPills' : 'medBottles';
  return idx % 3 === 0 ? 'medBottles' : idx % 3 === 1 ? 'medPills' : 'medCapsules';
}

export function getDoctorVariant(doc, idx = 0) {
  const name = String(doc?.full_name || '').toLowerCase();
  if (name.includes('sophea') || name.includes('lina') || name.includes('bopha') || name.includes('srey') || name.includes('maly')) {
    return 'female';
  }
  if (name.includes('vannak') || name.includes('dara') || name.includes('visal') || name.includes('borey')) {
    return 'male';
  }
  return idx % 2 === 0 ? 'female' : 'male';
}

export function SmartImage({ mediaKey, alt, className = 'w-full h-48 object-cover' }) {
  const media = HOSPITAL_MEDIA[mediaKey] || HOSPITAL_MEDIA.clinicInterior;
  const [src, setSrc] = useState(media.local);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`bg-gradient-to-br from-teal-50 to-sky-100 flex items-center justify-center text-teal-700 text-xs font-semibold p-4 text-center ${className}`}>
        {alt}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (src === media.local && media.remote) {
          setSrc(media.remote);
        } else {
          setFailed(true);
        }
      }}
      className={className}
    />
  );
}
