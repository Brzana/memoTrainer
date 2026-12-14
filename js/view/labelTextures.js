/**
 * Canvas textures for the letters drawn on stickers in the scheme editor.
 * White text with a dark outline stays readable on every sticker colour;
 * an optional coloured badge behind it marks conflicts or missing letters.
 */
import * as THREE from 'three';

const SIZE = 128;
const cache = new Map();   // "text|badge" -> texture, shared by all stickers

/**
 * @param {string} text   usually one letter
 * @param {string|null} badge  CSS colour of the badge behind the text, or null
 */
export function labelTexture(text, badge = null) {
  const key = `${text}|${badge}`;
  if (!cache.has(key)) cache.set(key, drawLabel(text, badge));
  return cache.get(key);
}

function drawLabel(text, badge) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');

  if (badge) {
    g.fillStyle = badge;
    g.beginPath();
    g.roundRect(14, 14, SIZE - 28, SIZE - 28, 24);
    g.fill();
  }

  g.font = 'bold 78px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 12;
  g.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  g.strokeText(text, SIZE / 2, SIZE / 2 + 4);
  g.fillStyle = '#ffffff';
  g.fillText(text, SIZE / 2, SIZE / 2 + 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
