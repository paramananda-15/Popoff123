// In-memory trajectory storage
let trajectoryStore = []; // each entry: { trackId, x, y, timestamp, frameIndex }

// Pixel to real-world conversion factor (rough estimate)
// Assume typical sports field: 1 meter = 10 pixels (adjustable)
let PIXELS_PER_METER = 10;

export function setPixelToMeterRatio(ratio) {
  PIXELS_PER_METER = ratio;
}

export function addTrajectoryPoint(trackId, x, y, frameIndex = null) {
  const point = {
    trackId,
    x,
    y,
    timestamp: Date.now(),
    frameIndex: frameIndex
  };
  trajectoryStore.push(point);
  return point;
}

export function getTrajectoryForTrack(trackId = null) {
  if (trackId === null) {
    const grouped = {};
    for (let point of trajectoryStore) {
      if (!grouped[point.trackId]) grouped[point.trackId] = [];
      grouped[point.trackId].push(point);
    }
    return grouped;
  }
  return trajectoryStore.filter(p => p.trackId === trackId);
}

export function clearTrajectory() {
  trajectoryStore = [];
}

export function getLatestPoints(trackId, limit = 50) {
  const points = trajectoryStore.filter(p => p.trackId === trackId);
  return points.slice(-limit);
}

// Calculate total distance traveled (in pixels)
export function getTotalDistance(trackId) {
  const points = getTrajectoryForTrack(trackId);
  if (points.length < 2) return 0;
  
  let distance = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i-1].x;
    const dy = points[i].y - points[i-1].y;
    distance += Math.hypot(dx, dy);
  }
  return distance;
}

// Calculate speed (pixels per second) and convert to km/h (rough)
export function getSpeed(trackId, fps = 30) {
  const points = getTrajectoryForTrack(trackId);
  if (points.length < 2) return 0;
  
  // Use last 5 points for smooth speed
  const recent = points.slice(-5);
  if (recent.length < 2) return 0;
  
  let totalPixels = 0;
  let totalTime = 0;
  for (let i = 1; i < recent.length; i++) {
    const dx = recent[i].x - recent[i-1].x;
    const dy = recent[i].y - recent[i-1].y;
    totalPixels += Math.hypot(dx, dy);
    totalTime += (recent[i].timestamp - recent[i-1].timestamp) / 1000; // seconds
  }
  
  if (totalTime === 0) return 0;
  const pixelsPerSec = totalPixels / totalTime;
  const metersPerSec = pixelsPerSec / PIXELS_PER_METER;
  const kmh = metersPerSec * 3.6;
  return Math.round(kmh);
}

// Smooth trajectory using moving average
export function smoothTrajectory(points, windowSize = 5) {
  if (points.length < windowSize) return points;
  
  const smoothed = [];
  for (let i = 0; i < points.length; i++) {
    let sumX = 0, sumY = 0;
    let count = 0;
    const start = Math.max(0, i - Math.floor(windowSize/2));
    const end = Math.min(points.length, i + Math.floor(windowSize/2) + 1);
    for (let j = start; j < end; j++) {
      sumX += points[j].x;
      sumY += points[j].y;
      count++;
    }
    smoothed.push({
      ...points[i],
      x: sumX / count,
      y: sumY / count
    });
  }
  return smoothed;
}

// Physics helpers
export const GRAVITY = 9.8; // m/s²

// Calculate initial kick parameters from first few points (assuming projectile motion)
export function getKickParameters(points, pixelsPerMeter = 10, fps = 30) {
  if (points.length < 3) return null;
  
  // Use first 3 points to estimate initial velocity
  const p0 = points[0];
  const p1 = points[1];
  const p2 = points[2];
  
  const dt = (p2.timestamp - p0.timestamp) / 1000; // seconds over 2 frames
  if (dt === 0) return null;
  
  const dx = (p2.x - p0.x) / pixelsPerMeter;
  const dy = (p2.y - p0.y) / pixelsPerMeter;
  
  const vx = dx / dt;
  const vy = dy / dt;
  const speed = Math.hypot(vx, vy); // m/s
  const speedKmh = speed * 3.6;
  const angleRad = Math.atan2(vy, vx);
  const angleDeg = angleRad * 180 / Math.PI;
  
  return {
    power: Math.round(speedKmh), // km/h
    angle: Math.round(angleDeg),
    vx: vx,
    vy: vy,
    speedMs: speed
  };
}

// Predict parabolic trajectory given initial position, velocity, gravity, and time
export function predictParabolicTrajectory(startX, startY, vx, vy, steps = 30, dt = 0.033) {
  const points = [];
  let x = startX;
  let y = startY;
  let t = 0;
  for (let i = 0; i <= steps; i++) {
    points.push({ x, y, t });
    t += dt;
    x = startX + vx * t;
    y = startY + vy * t - 0.5 * GRAVITY * t * t;
    if (y < 0) break; // stop below ground
  }
  return points;
}