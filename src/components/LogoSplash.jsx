import { useState, useEffect, useRef } from 'react';

/**
 * LogoSplash - Fullscreen splash screen that plays logo animation video
 * on website entry/reload, then fades out to reveal the main content.
 */
const LogoSplash = ({ onComplete }) => {
  const [isFadingOut, setIsFadingOut] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    
    // Handle video end - trigger fade out
    const handleVideoEnd = () => {
      setIsFadingOut(true);
    };

    // Fallback timeout in case video doesn't fire 'ended' event
    const fallbackTimeout = setTimeout(() => {
      setIsFadingOut(true);
    }, 5000); // 5 second fallback

    if (video) {
      video.addEventListener('ended', handleVideoEnd);
      
      // Attempt to play the video
      video.play().catch((error) => {
        console.log('Video autoplay prevented:', error);
        // If autoplay is blocked, fade out immediately
        setIsFadingOut(true);
      });
    }

    return () => {
      clearTimeout(fallbackTimeout);
      if (video) {
        video.removeEventListener('ended', handleVideoEnd);
      }
    };
  }, []);

  // Handle fade out animation completion
  useEffect(() => {
    if (isFadingOut) {
      const fadeTimeout = setTimeout(() => {
        onComplete();
      }, 600); // Match the CSS animation duration

      return () => clearTimeout(fadeTimeout);
    }
  }, [isFadingOut, onComplete]);

  return (
    <div 
      className={`splash-overlay ${isFadingOut ? 'splash-fade-out' : ''}`}
      aria-label="Loading"
      role="status"
    >
      <video
        ref={videoRef}
        className="splash-video"
        muted
        playsInline
        preload="auto"
      >
        <source src="/logo_animation.mp4" type="video/mp4" />
      </video>
    </div>
  );
};

export default LogoSplash;
