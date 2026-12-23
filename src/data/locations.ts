import type { CampusLocation } from '../domain/types';

/**
 * Illustrative campus locations and coordinates used solely for relative Haversine
 * distance scoring. No live GPS or external mapping service is integrated.
 */
export const CAMPUS_LOCATIONS: readonly CampusLocation[] = [
  {
    id: 'lib-3f',
    name: 'Library 3F Study Area',
    building: 'Main Library',
    lat: 31.23,
    lng: 121.47,
  },
  {
    id: 'lib-desk',
    name: 'Library Service Desk',
    building: 'Main Library',
    lat: 31.2301,
    lng: 121.4701,
  },
  {
    id: 'eng-204',
    name: 'Engineering Hall 204',
    building: 'Engineering Hall',
    lat: 31.2332,
    lng: 121.47,
  },
  {
    id: 'eng-lobby',
    name: 'Engineering Hall Lobby',
    building: 'Engineering Hall',
    lat: 31.2333,
    lng: 121.4701,
  },
  {
    id: 'cafeteria-north',
    name: 'Main Cafeteria North',
    building: 'Student Union',
    lat: 31.2265,
    lng: 121.473,
  },
  {
    id: 'sci-atrium',
    name: 'Science Building Atrium',
    building: 'Science Center',
    lat: 31.2355,
    lng: 121.4755,
  },
  {
    id: 'athletic-locker',
    name: 'Athletic Center Locker Room',
    building: 'Athletic Center',
    lat: 31.2215,
    lng: 121.464,
  },
  {
    id: 'north-dorm',
    name: 'North Residence Courtyard',
    building: 'North Residence',
    lat: 31.2395,
    lng: 121.4645,
  },
];

export const CAMPUS_LOCATION_MAP: Readonly<Record<string, CampusLocation>> = Object.fromEntries(
  CAMPUS_LOCATIONS.map((loc) => [loc.id, loc]),
);
