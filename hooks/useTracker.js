import { useRef, useState, useCallback, useEffect } from 'react';
import { loadModel, detectFrame } from '@/utils/detection';
import { SortTracker, BallTracker } from '@/utils/sort';
import {
  addTrajectoryPoint,
  getTrajectoryForTrack,
  clearTrajectory as clearTraj,
  getKickParameters,
  predictParabolicTrajectory
} from '@/utils/trajectory';

export default function useTracker(videoUrl) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [trackedObjects, setTrackedObjects] = useState([]);
  const [trajectoryPoints, setTrajectoryPoints] = useState([]);
  const [currentTrackId, setCurrentTrackId] = useState(null);
  const [fps, setFps] = useState(30);
  const [kickParams, setKickParams] = useState(null);
  const [predictedTrajectory, setPredictedTrajectory] = useState([]);

  const trackerRef = useRef(null);
  const ballTrackerRef = useRef(null);
  const modelRef = useRef(null);
  const animationRef = useRef(null);
  const isTrackingRef = useRef(false);
  const kickComputedRef = useRef(false);

  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(performance.now());

  useEffect(() => {
    loadModel().then(model => {
      modelRef.current = model;
      setIsModelLoading(false);
    });
  }, []);

  const startTracking = useCallback(async () => {
    if (!videoRef.current || !modelRef.current || isTrackingRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;

    trackerRef.current = new SortTracker();
    ballTrackerRef.current = new BallTracker();
    setTrackedObjects([]);
    clearTraj();
    setTrajectoryPoints([]);
    setKickParams(null);
    setPredictedTrajectory([]);
    kickComputedRef.current = false;

    frameCountRef.current = 0;
    lastFpsUpdateRef.current = performance.now();

    isTrackingRef.current = true;
    video.currentTime = 0;
    await video.play();

    const processFrame = async () => {
      if (!isTrackingRef.current || video.paused || video.ended) return;

      const ctx = canvas.getContext('2d');
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;

      const detections = await detectFrame(modelRef.current, video, canvas);
      const scaledDetections = detections.map(d => ({
        ...d,
        bbox: [
          d.bbox[0] * scaleX,
          d.bbox[1] * scaleY,
          d.bbox[2] * scaleX,
          d.bbox[3] * scaleY
        ]
      }));

      const tracked = trackerRef.current.update(scaledDetections);
      setTrackedObjects(tracked);

      tracked.forEach(obj => {
        const centerX = obj.bbox[0] + obj.bbox[2] / 2;
        const centerY = obj.bbox[1] + obj.bbox[3] / 2;
        const point = addTrajectoryPoint(obj.id, centerX, centerY);
        setTrajectoryPoints(prev => [...prev, point]);
      });

      // Separate ball handling for smoother tracking
      const ballDetection = tracked.find(obj => obj.class === 'sports ball');
      if (ballDetection && ballTrackerRef.current) {
        const centerX = ballDetection.bbox[0] + ballDetection.bbox[2]/2;
        const centerY = ballDetection.bbox[1] + ballDetection.bbox[3]/2;
        const smoothed = ballTrackerRef.current.update(centerX, centerY, Date.now());
        // Replace bounding box with smoothed position
        ballDetection.bbox[0] = smoothed.x - ballDetection.bbox[2]/2;
        ballDetection.bbox[1] = smoothed.y - ballDetection.bbox[3]/2;
      }

      if (currentTrackId === null && tracked.length > 0) {
        setCurrentTrackId(tracked[0].id);
      }

      if (!kickComputedRef.current && currentTrackId) {
        const trackPoints = getTrajectoryForTrack(currentTrackId);
        if (trackPoints.length >= 3) {
          const params = getKickParameters(trackPoints, 10, fps);
          if (params) {
            console.log('⚽ Kick parameters:', params);
            setKickParams(params);
            const startXpx = trackPoints[0].x;
            const startYpx = trackPoints[0].y;
            const predMeters = predictParabolicTrajectory(0, 0, params.vx, params.vy);
            const predPixels = predMeters.map(p => ({
              x: startXpx + p.x * 10,
              y: startYpx - p.y * 10
            }));
            setPredictedTrajectory(predPixels);
            kickComputedRef.current = true;
          }
        }
      }

      frameCountRef.current++;
      const now = performance.now();
      if (now - lastFpsUpdateRef.current >= 1000) {
        setFps(frameCountRef.current);
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = now;
      }

      animationRef.current = requestAnimationFrame(processFrame);
    };

    processFrame();
  }, [currentTrackId, fps]);

  const stopTracking = useCallback(() => {
    isTrackingRef.current = false;
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    if (videoRef.current) videoRef.current.pause();
  }, []);

  const exportTrajectory = useCallback(() => {
    const data = {
      tracks: getTrajectoryForTrack(),
      videoUrl,
      exportedAt: new Date().toISOString(),
      kickParams,
      fps
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trajectory_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [videoUrl, kickParams, fps]);

  const clearTrajectory = useCallback(() => {
    clearTraj();
    setTrajectoryPoints([]);
    setTrackedObjects([]);
    setCurrentTrackId(null);
    setKickParams(null);
    setPredictedTrajectory([]);
    kickComputedRef.current = false;
    if (trackerRef.current) trackerRef.current = new SortTracker();
    ballTrackerRef.current = new BallTracker();
  }, []);

  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (videoRef.current) videoRef.current.pause();
    };
  }, []);

  return {
    videoRef,
    canvasRef,
    isModelLoading,
    trackedObjects,
    trajectoryPoints,
    currentTrackId,
    setCurrentTrackId,
    startTracking,
    stopTracking,
    exportTrajectory,
    clearTrajectory,
    fps,
    kickParams,
    predictedTrajectory
  };
}