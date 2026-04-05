export function getDominantHue(imageData, x, y, w, h) {
  let rSum = 0, gSum = 0, bSum = 0, count = 0;
  const data = imageData.data;
  const width = imageData.width;
  for (let i = y; i < y + h && i < imageData.height; i++) {
    for (let j = x; j < x + w && j < width; j++) {
      const idx = (i * width + j) * 4;
      rSum += data[idx];
      gSum += data[idx+1];
      bSum += data[idx+2];
      count++;
    }
  }
  if (count === 0) return 0;
  const r = rSum / count;
  const g = gSum / count;
  const b = bSum / count;
  
  // Convert RGB to Hue (simplified)
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let hue = 0;
  if (max === min) hue = 0;
  else if (max === r) hue = 60 * ((g - b) / (max - min));
  else if (max === g) hue = 60 * (2 + (b - r) / (max - min));
  else hue = 60 * (4 + (r - g) / (max - min));
  if (hue < 0) hue += 360;
  return hue;
}

export function classifyTeam(hue) {
  if (hue < 30 || hue > 330) return '🔴 Red';
  if (hue >= 30 && hue < 90) return '🟡 Yellow';
  if (hue >= 90 && hue < 150) return '🟢 Green';
  if (hue >= 150 && hue < 210) return '🔵 Blue';
  if (hue >= 210 && hue < 270) return '🟣 Purple';
  return '🟠 Orange';
}