import { useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for adding micro-interactions to DOM elements
 * Includes: ripple effect, parallax, counter animation, scroll reveal
 */

export const useMicroInteractions = () => {
  const elementRef = useRef<HTMLElement | null>(null);

  // 1. Ripple Effect on Click
  const addRippleEffect = useCallback((element: HTMLElement) => {
    element.addEventListener('click', (e: MouseEvent) => {
      const rect = element.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;

      const ripple = document.createElement('span');
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';
      ripple.className =
        'absolute rounded-full bg-white/30 animate-ripple pointer-events-none';

      element.style.position = 'relative';
      element.style.overflow = 'hidden';
      element.appendChild(ripple);

      setTimeout(() => ripple.remove(), 600);
    });
  }, []);

  // 2. Parallax Scroll Effect
  const addParallaxEffect = useCallback((element: HTMLElement, speed: number = 0.5) => {
    const handleScroll = () => {
      const rect = element.getBoundingClientRect();
      const scrolled = window.scrollY;
      const elementOffset = scrolled + rect.top;
      const yPos = (window.scrollY - elementOffset) * speed;

      element.style.transform = `translateY(${yPos}px)`;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 3. Counter Animation
  const animateCounter = useCallback((
    element: HTMLElement,
    target: number,
    duration: number = 1000
  ) => {
    const startValue = 0;
    const startTime = Date.now();
    const increment = target / (duration / 16);

    const update = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function (ease-out-quad)
      const easeProgress = 1 - Math.pow(1 - progress, 2);
      const currentValue = Math.floor(startValue + increment * duration * easeProgress / 16);

      element.textContent = currentValue.toString();

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        element.textContent = target.toString();
      }
    };

    requestAnimationFrame(update);
  }, []);

  // 4. Scroll Reveal Animation
  const addScrollReveal = useCallback((element: HTMLElement) => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('opacity-100', 'translate-y-0');
            entry.target.classList.remove('opacity-0', 'translate-y-4');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    element.classList.add('opacity-0', 'translate-y-4', 'transition-all', 'duration-700');
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  // 5. Floating Animation
  const addFloatingEffect = useCallback((element: HTMLElement, speed: number = 3) => {
    const start = Date.now();
    const duration = speed * 1000;

    const animate = () => {
      const elapsed = (Date.now() - start) % duration;
      const progress = elapsed / duration;
      const yOffset = Math.sin(progress * Math.PI * 2) * 10;

      element.style.transform = `translateY(${yOffset}px)`;
      requestAnimationFrame(animate);
    };

    animate();
  }, []);

  // 6. Glow Effect on Hover
  const addGlowEffect = useCallback((element: HTMLElement, intensity: number = 30) => {
    const handleMouseMove = (e: MouseEvent) => {
      const rect = element.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      element.style.setProperty('--glow-x', `${x}px`);
      element.style.setProperty('--glow-y', `${y}px`);

      const distance = Math.sqrt(
        Math.pow(x - rect.width / 2, 2) + Math.pow(y - rect.height / 2, 2)
      );
      const maxDistance = Math.sqrt(
        Math.pow(rect.width / 2, 2) + Math.pow(rect.height / 2, 2)
      );
      const opacity = Math.max(0, 1 - distance / maxDistance);

      element.style.setProperty('--glow-opacity', `${opacity}`);
    };

    const handleMouseLeave = () => {
      element.style.setProperty('--glow-opacity', '0');
    };

    element.addEventListener('mousemove', handleMouseMove);
    element.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      element.removeEventListener('mousemove', handleMouseMove);
      element.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  // 7. Shake Effect (for alerts/errors)
  const addShakeEffect = useCallback((element: HTMLElement, intensity: number = 10) => {
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        const offset = (i % 2 === 0 ? 1 : -1) * intensity;
        element.style.transform = `translateX(${offset}px)`;
      }, i * 50);
    }
    setTimeout(() => {
      element.style.transform = 'translateX(0)';
    }, 300);
  }, []);

  // 8. Pulse Effect
  const addPulseEffect = useCallback((element: HTMLElement, duration: number = 1) => {
    const start = Date.now();
    const durationMs = duration * 1000;

    const animate = () => {
      const elapsed = (Date.now() - start) % durationMs;
      const progress = elapsed / durationMs;
      const scale = 1 + Math.sin(progress * Math.PI * 2) * 0.1;

      element.style.transform = `scale(${scale})`;
      requestAnimationFrame(animate);
    };

    animate();
  }, []);

  // 9. Stagger Children Animation
  const addStaggerAnimation = useCallback((
    container: HTMLElement,
    delay: number = 100
  ) => {
    const children = container.querySelectorAll('[data-stagger]');
    children.forEach((child, index) => {
      const element = child as HTMLElement;
      element.style.opacity = '0';
      element.style.transform = 'translateY(10px)';
      element.style.transition = `all 0.5s ease-out ${index * delay}ms`;

      setTimeout(() => {
        element.style.opacity = '1';
        element.style.transform = 'translateY(0)';
      }, 0);
    });
  }, []);

  // 10. Text Reveal Animation
  const revealTextLetters = useCallback((element: HTMLElement, staggerDelay: number = 50) => {
    const text = element.textContent || '';
    element.innerHTML = '';

    text.split('').forEach((char, index) => {
      const span = document.createElement('span');
      span.textContent = char === ' ' ? '\u00A0' : char;
      span.style.opacity = '0';
      span.style.transform = 'translateY(20px)';
      span.style.display = 'inline-block';
      span.style.transition = `all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)`;
      span.style.transitionDelay = `${index * staggerDelay}ms`;

      element.appendChild(span);

      setTimeout(() => {
        span.style.opacity = '1';
        span.style.transform = 'translateY(0)';
      }, 0);
    });
  }, []);

  return {
    elementRef,
    addRippleEffect,
    addParallexEffect: addParallaxEffect,
    animateCounter,
    addScrollReveal,
    addFloatingEffect,
    addGlowEffect,
    addShakeEffect,
    addPulseEffect,
    addStaggerAnimation,
    revealTextLetters,
  };
};

// Utility function to create smooth scroll
export const smoothScroll = (target: HTMLElement) => {
  const start = window.scrollY;
  const end = target.getBoundingClientRect().top + window.scrollY;
  const distance = end - start;
  const duration = 1000;
  const startTime = Date.now();

  const easeInOutQuad = (t: number) => {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  };

  const scroll = () => {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const ease = easeInOutQuad(progress);

    window.scrollTo(0, start + distance * ease);

    if (progress < 1) {
      requestAnimationFrame(scroll);
    }
  };

  requestAnimationFrame(scroll);
};

// Utility function for debouncing
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

// Utility function for throttling
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};
