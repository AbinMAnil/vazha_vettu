import { useState, useEffect } from 'react';

const imageCache = {};

export function useImageLoader(imagePaths) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let imagesToLoad = imagePaths.length;
    let loadedCount = 0;

    if (imagesToLoad === 0) {
      setLoaded(true);
      return;
    }

    imagePaths.forEach((path) => {
      // If already cached, count it as loaded
      if (imageCache[path]) {
        loadedCount++;
        if (loadedCount === imagesToLoad && isMounted) {
          setLoaded(true);
        }
        return;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous'; // Important for CORS and canvas slicing
      img.onload = () => {
        imageCache[path] = img;
        loadedCount++;
        if (loadedCount === imagesToLoad && isMounted) {
          setLoaded(true);
        }
      };
      img.onerror = (e) => {
        console.error(`Failed to load image: ${path}`, e);
        // Continue loading rest of the game anyway to not freeze entirely
        loadedCount++;
        if (loadedCount === imagesToLoad && isMounted) {
          setLoaded(true);
        }
      };
      img.src = path;
    });

    return () => {
      isMounted = false;
    };
  }, [imagePaths]);

  return { loaded, getImage: (path) => imageCache[path] };
}
