import * as tf from '@tensorflow/tfjs';
import * as cocossd from '@tensorflow-models/coco-ssd';

let model = null;

export async function loadModel() {
  if (model) return model;
  await tf.ready();
  model = await cocossd.load({
    base: 'lite_mobilenet_v2'  // Lightweight for browser
  });
  return model;
}

export async function detectFrame(model, videoElement, canvasElement) {
  if (!model || !videoElement || videoElement.readyState < 2) {
    return [];
  }
  
  // Detect objects
  const predictions = await model.detect(videoElement);
  
  // Filter for sports-relevant objects: person, sports ball, (optional: frisbee, kite, etc.)
  const relevantClasses = ['person', 'sports ball', 'baseball bat', 'frisbee'];
  const filtered = predictions.filter(pred => relevantClasses.includes(pred.class));
  
  // Convert to format: { bbox: [x, y, w, h], class: string, score: number }
  return filtered.map(pred => ({  
    bbox: pred.bbox,
    class: pred.class,
    score: pred.score
  }));
} 