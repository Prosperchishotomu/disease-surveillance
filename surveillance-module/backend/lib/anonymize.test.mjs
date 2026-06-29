import assert from 'assert';
import { getNearbyFacilities, resolveRegion } from './anonymize.js';

const nearby = getNearbyFacilities(-16.42, 29.81);

assert.equal(nearby[0].id, 'CHT');
assert.equal(nearby[0].name, 'Chitindiva Clinic');
assert.ok(nearby[0].distanceKm <= 0.01);
assert.equal(nearby[0].offlineRoute.mode, 'offline');
assert.equal(nearby[0].offlineRoute.polyline.length, 2);
assert.equal(resolveRegion(-16.42, 29.81).region, 'Chitindiva Region');

const karoiNearby = getNearbyFacilities(-16.81, 29.7, 3);
assert.equal(karoiNearby[0].id, 'KDH');
assert.equal(karoiNearby[0].name, 'Karoi District Hospital');
assert.ok(karoiNearby.every((facility, index, list) => index === 0 || facility.distanceKm >= list[index - 1].distanceKm));
assert.ok(karoiNearby[0].offlineRoute.steps[1].includes('actual road distance may be longer'));

const magunjeRegion = resolveRegion(-16.4, 29.35);
assert.equal(magunjeRegion.clinicName, 'Magunje District Hospital');

console.log('anonymize routing ok');
