// Simple Online and Realtime Tracking (SORT) - lightweight version
class KalmanFilter {
  constructor() {
    this.dt = 1;
    this.A = [[1, 0, this.dt, 0], [0, 1, 0, this.dt], [0, 0, 1, 0], [0, 0, 0, 1]];
    this.H = [[1, 0, 0, 0], [0, 1, 0, 0]];
    this.Q = [[0.01, 0, 0, 0], [0, 0.01, 0, 0], [0, 0, 0.01, 0], [0, 0, 0, 0.01]];
    this.R = [[1, 0], [0, 1]];
    this.P = [[100, 0, 0, 0], [0, 100, 0, 0], [0, 0, 100, 0], [0, 0, 0, 100]];
    this.x = [0, 0, 0, 0];
  }
  
  predict() {
    // Matrix multiplication simplified for 4x4 and 4x1
    this.x = [
      this.A[0][0]*this.x[0] + this.A[0][1]*this.x[1] + this.A[0][2]*this.x[2] + this.A[0][3]*this.x[3],
      this.A[1][0]*this.x[0] + this.A[1][1]*this.x[1] + this.A[1][2]*this.x[2] + this.A[1][3]*this.x[3],
      this.A[2][0]*this.x[0] + this.A[2][1]*this.x[1] + this.A[2][2]*this.x[2] + this.A[2][3]*this.x[3],
      this.A[3][0]*this.x[0] + this.A[3][1]*this.x[1] + this.A[3][2]*this.x[2] + this.A[3][3]*this.x[3]
    ];
    // Update P (simplified)
    for (let i=0; i<4; i++) {
      for (let j=0; j<4; j++) {
        let sum = 0;
        for (let k=0; k<4; k++) {
          sum += this.A[i][k] * this.P[k][j];
        }
        this.P[i][j] = sum;
      }
    }
    for (let i=0; i<4; i++) {
      for (let j=0; j<4; j++) {
        this.P[i][j] += this.Q[i][j];
      }
    }
  }
  
  update(z) {
    // Kalman gain and state update (simplified)
    const y = [z[0] - this.x[0], z[1] - this.x[1]];
    // Simplified: assume gain = 0.5
    this.x[0] += 0.5 * y[0];
    this.x[1] += 0.5 * y[1];
    return [this.x[0], this.x[1]];
  }
  
  getState() {
    return [this.x[0], this.x[1]];
  }
}

class Track {
  constructor(id, bbox) {
    this.id = id;
    this.kalman = new KalmanFilter();
    this.kalman.x = [bbox[0] + bbox[2]/2, bbox[1] + bbox[3]/2, 0, 0];
    this.bbox = bbox;
    this.hits = 1;
    this.noLosses = 0;
  }
  
  predict() {
    this.kalman.predict();
    const [cx, cy] = this.kalman.getState();
    const w = this.bbox[2];
    const h = this.bbox[3];
    this.bbox = [cx - w/2, cy - h/2, w, h];
    return this.bbox;
  }
  
  update(bbox) {
    this.kalman.update([bbox[0] + bbox[2]/2, bbox[1] + bbox[3]/2]);
    this.bbox = bbox;
    this.hits++;
    this.noLosses = 0;
  }
}

export class SortTracker {
  constructor(maxAge = 3, minHits = 3, iouThreshold = 0.3) {
    this.maxAge = maxAge;
    this.minHits = minHits;
    this.iouThreshold = iouThreshold;
    this.tracks = [];
    this.nextId = 1;
  }
  
  iou(bbox1, bbox2) {
    const [x1, y1, w1, h1] = bbox1;
    const [x2, y2, w2, h2] = bbox2;
    const xi1 = Math.max(x1, x2);
    const yi1 = Math.max(y1, y2);
    const xi2 = Math.min(x1 + w1, x2 + w2);
    const yi2 = Math.min(y1 + h1, y2 + h2);
    const interArea = Math.max(0, xi2 - xi1) * Math.max(0, yi2 - yi1);
    const box1Area = w1 * h1;
    const box2Area = w2 * h2;
    const unionArea = box1Area + box2Area - interArea;
    return interArea / unionArea;
  }
  
  update(detections) {
    // Predict existing tracks
    for (let track of this.tracks) {
      track.predict();
      track.noLosses++;
    }
    
    // Match detections to tracks using IoU
    const matched = [];
    const unmatchedDetections = [];
    const unmatchedTracks = [];
    
    if (this.tracks.length > 0 && detections.length > 0) {
      const iouMatrix = [];
      for (let i = 0; i < this.tracks.length; i++) {
        iouMatrix[i] = [];
        for (let j = 0; j < detections.length; j++) {
          iouMatrix[i][j] = this.iou(this.tracks[i].bbox, detections[j].bbox);
        }
      }
      
      // Greedy assignment (simplified Hungarian)
      const usedRows = new Set();
      const usedCols = new Set();
      for (let i = 0; i < this.tracks.length; i++) {
        let bestJ = -1;
        let bestIoU = this.iouThreshold;
        for (let j = 0; j < detections.length; j++) {
          if (!usedCols.has(j) && iouMatrix[i][j] > bestIoU) {
            bestIoU = iouMatrix[i][j];
            bestJ = j;
          }
        }
        if (bestJ !== -1) {
          matched.push([i, bestJ]);
          usedRows.add(i);
          usedCols.add(bestJ);
        }
      }
      
      for (let i = 0; i < this.tracks.length; i++) {
        if (!usedRows.has(i)) unmatchedTracks.push(i);
      }
      for (let j = 0; j < detections.length; j++) {
        if (!usedCols.has(j)) unmatchedDetections.push(j);
      }
    } else {
      for (let j = 0; j < detections.length; j++) unmatchedDetections.push(j);
      for (let i = 0; i < this.tracks.length; i++) unmatchedTracks.push(i);
    }
    
    // Update matched tracks
    for (let [trackIdx, detIdx] of matched) {
      this.tracks[trackIdx].update(detections[detIdx].bbox);
    }
    
    // Create new tracks for unmatched detections
    for (let detIdx of unmatchedDetections) {
      const newTrack = new Track(this.nextId++, detections[detIdx].bbox);
      this.tracks.push(newTrack);
    }
    
    // Remove old tracks
    this.tracks = this.tracks.filter(track => track.noLosses <= this.maxAge);
    
    // Return only tracks that have enough hits
    const result = [];
    for (let track of this.tracks) {
      if (track.hits >= this.minHits) {
        result.push({
          id: track.id,
          bbox: track.bbox,
          class: detections.find(d => 
            Math.abs(d.bbox[0] - track.bbox[0]) < 5 && 
            Math.abs(d.bbox[1] - track.bbox[1]) < 5
          )?.class || 'unknown',
          score: 1.0
        });
      }
    }
    
    return result;
  }
}

// Dedicated ball tracker with Kalman filter and size/velocity heuristics
export class BallTracker {
  constructor() {
    this.kalman = new KalmanFilter();
    this.lastPosition = null;
    this.lastVelocity = null;
    this.valid = false;
  }

  update(centerX, centerY, timestamp) {
    if (!this.valid) {
      this.kalman.x = [centerX, centerY, 0, 0];
      this.lastPosition = { x: centerX, y: centerY, timestamp };
      this.valid = true;
      return { x: centerX, y: centerY };
    }
    
    // Predict
    this.kalman.predict();
    // Update with new measurement
    const updated = this.kalman.update([centerX, centerY]);
    const smoothedX = updated[0];
    const smoothedY = updated[1];
    
    // Compute velocity
    const dt = (timestamp - this.lastPosition.timestamp) / 1000;
    if (dt > 0 && dt < 0.2) {
      const vx = (centerX - this.lastPosition.x) / dt;
      const vy = (centerY - this.lastPosition.y) / dt;
      // Reject unrealistic jumps (> 200 pixels per frame)
      if (Math.hypot(vx, vy) * dt < 200) {
        this.lastVelocity = { vx, vy };
      }
    }
    this.lastPosition = { x: centerX, y: centerY, timestamp };
    return { x: smoothedX, y: smoothedY };
  }

  predictNext(dt = 0.033) {
    if (!this.lastVelocity) return null;
    return {
      x: this.kalman.getState()[0] + this.lastVelocity.vx * dt,
      y: this.kalman.getState()[1] + this.lastVelocity.vy * dt
    };
  }
}