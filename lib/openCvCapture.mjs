import cv from '@techstark/opencv-js';

export function initializeOpenCv() {
  // This OpenCV bundle exposes a self-resolving thenable. Wrap the module so
  // native promises never try to resolve that thenable recursively.
  return new Promise((resolve, reject) => {
    if (cv instanceof Promise) {
      cv.then(value => resolve({ cv: value }), reject);
    } else if (typeof cv.findContours === 'function') {
      resolve({ cv });
    } else {
      const timer = setTimeout(() => reject(Error('Detector startup timed out')), 12000);
      cv.onRuntimeInitialized = () => {
        clearTimeout(timer);
        resolve({ cv });
      };
    }
  });
}
