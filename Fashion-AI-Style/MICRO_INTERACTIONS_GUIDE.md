# Micro-Interactions Integration Guide

## Overview
This guide explains how to integrate custom JavaScript micro-interactions into your GenFashion AI homepage using the `useMicroInteractions` hook.

## Files Created

1. **`/client/src/hooks/useMicroInteractions.ts`** - Core hook with 10 micro-interaction functions
2. **`/client/src/styles/micro-interactions.css`** - CSS animations and effects
3. **`/client/src/components/MicroInteractionExample.tsx`** - Example component
4. **Updated** `/client/src/index.css` - Imports micro-interactions CSS

## Quick Start

### 1. Add Hook to Your Component

```tsx
import { useMicroInteractions } from '@/hooks/useMicroInteractions';
import { useEffect, useRef } from 'react';

export default function Home() {
  const { addRippleEffect, addScrollReveal, animateCounter } = useMicroInteractions();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Add ripple effect to button
    if (buttonRef.current) {
      addRippleEffect(buttonRef.current);
    }

    // Animate counter when visible
    if (counterRef.current) {
      animateCounter(counterRef.current, 1000000, 2000);
    }
  }, [addRippleEffect, animateCounter]);

  return (
    <button ref={buttonRef} className="px-8 py-4 bg-purple-600 rounded-lg">
      Click for Ripple
    </button>
  );
}
```

## Available Micro-Interactions

### 1. **Ripple Effect** - Click feedback
```tsx
const { addRippleEffect } = useMicroInteractions();

useEffect(() => {
  if (buttonRef.current) {
    addRippleEffect(buttonRef.current);
  }
}, [addRippleEffect]);

// Works on any element that accepts clicks
<button ref={buttonRef} className="relative overflow-hidden">
  Click me
</button>
```

### 2. **Parallax Scroll** - Background depth effect
```tsx
const { addParallexEffect } = useMicroInteractions();

useEffect(() => {
  if (parallaxRef.current) {
    return addParallexEffect(parallaxRef.current, 0.5); // 0.5 = speed
  }
}, [addParallexEffect]);

<div ref={parallaxRef} className="h-80 bg-gradient-to-r from-purple-600 to-indigo-600">
  Parallax Background
</div>
```

### 3. **Counter Animation** - Animated number increase
```tsx
const { animateCounter } = useMicroInteractions();

// Animate from 0 to 1,000,000 in 2 seconds
useEffect(() => {
  if (counterRef.current) {
    animateCounter(counterRef.current, 1000000, 2000);
  }
}, [animateCounter]);

<div className="text-4xl font-bold">
  <span ref={counterRef}>0</span>+
</div>
```

### 4. **Scroll Reveal** - Fade-in on scroll
```tsx
const { addScrollReveal } = useMicroInteractions();

useEffect(() => {
  const reveals = document.querySelectorAll('[data-reveal]');
  reveals.forEach((el) => {
    addScrollReveal(el as HTMLElement);
  });
}, [addScrollReveal]);

<div data-reveal>This fades in on scroll</div>
```

### 5. **Floating Animation** - Gentle up-down motion
```tsx
const { addFloatingEffect } = useMicroInteractions();

useEffect(() => {
  if (floatingRef.current) {
    addFloatingEffect(floatingRef.current, 3); // 3 second duration
  }
}, [addFloatingEffect]);

<img ref={floatingRef} src="hero.png" />
```

### 6. **Glow Effect** - Interactive hover glow
```tsx
const { addGlowEffect } = useMicroInteractions();

useEffect(() => {
  if (glowRef.current) {
    return addGlowEffect(glowRef.current);
  }
}, [addGlowEffect]);

<div ref={glowRef} className="glow-effect p-8 rounded-lg">
  Hover for glow
</div>
```

### 7. **Shake Effect** - Alert/error feedback
```tsx
const { addShakeEffect } = useMicroInteractions();

const handleError = () => {
  if (errorRef.current) {
    addShakeEffect(errorRef.current, 10);
  }
};

<div ref={errorRef}>Error occurred!</div>
```

### 8. **Pulse Effect** - Continuous pulsing
```tsx
const { addPulseEffect } = useMicroInteractions();

useEffect(() => {
  if (pulseRef.current) {
    addPulseEffect(pulseRef.current, 1.5); // 1.5 second cycle
  }
}, [addPulseEffect]);

<div ref={pulseRef} className="w-8 h-8 bg-purple-600 rounded-full" />
```

### 9. **Stagger Animation** - Sequential children reveal
```tsx
const { addStaggerAnimation } = useMicroInteractions();

useEffect(() => {
  if (containerRef.current) {
    addStaggerAnimation(containerRef.current, 100); // 100ms delay between items
  }
}, [addStaggerAnimation]);

<div ref={containerRef}>
  <div data-stagger>Item 1</div>
  <div data-stagger>Item 2</div>
  <div data-stagger>Item 3</div>
</div>
```

### 10. **Text Reveal** - Letter-by-letter animation
```tsx
const { revealTextLetters } = useMicroInteractions();

useEffect(() => {
  if (textRef.current) {
    revealTextLetters(textRef.current, 50); // 50ms between letters
  }
}, [revealTextLetters]);

<h1 ref={textRef}>Animated Heading</h1>
```

## CSS Animation Classes

Use these classes directly without JavaScript:

```tsx
// Floating animation
<div className="animate-float">Floating element</div>

// Pulse animation
<div className="animate-pulse-scale">Pulsing element</div>

// Bounce up animation
<div className="animate-bounce-up">Bounce element</div>

// Shimmer (loading effect)
<div className="animate-shimmer">Loading...</div>

// Slide animations
<div className="animate-slide-in-left">Slides in from left</div>
<div className="animate-slide-in-right">Slides in from right</div>
<div className="animate-slide-in-up">Slides in from bottom</div>
<div className="animate-slide-in-down">Slides in from top</div>

// Scale animations
<div className="animate-fade-scale-in">Fades and scales</div>
<div className="animate-elastic-scale">Bouncy scale</div>

// Rotation
<div className="animate-rotate-in">Rotates in</div>

// Flip animation
<div className="animate-flip">Flips 180°</div>

// Playful animations
<div className="animate-jiggle">Jiggling motion</div>
<div className="animate-swing">Swinging motion</div>
<div className="animate-wobble">Wobbling motion</div>

// Heart beat
<div className="animate-heartbeat">Heartbeat pulse</div>

// Text gradient
<p className="animate-text-gradient text-2xl font-bold">Gradient text</p>

// Hover effects
<div className="hover-lift p-4 rounded-lg">Lifts on hover</div>

// Glow on hover
<div className="glow-effect p-4 rounded-lg">Glows on hover</div>
```

## Utility Functions

### Smooth Scroll
```tsx
import { smoothScroll } from '@/hooks/useMicroInteractions';

const handleScroll = () => {
  const targetElement = document.getElementById('target-section');
  if (targetElement) {
    smoothScroll(targetElement);
  }
};

<button onClick={handleScroll}>Smooth Scroll to Section</button>
```

### Debounce
```tsx
import { debounce } from '@/hooks/useMicroInteractions';

const handleSearch = debounce((query: string) => {
  // API call or heavy operation
  console.log('Searching for:', query);
}, 500); // Wait 500ms after typing stops

<input onChange={(e) => handleSearch(e.target.value)} />
```

### Throttle
```tsx
import { throttle } from '@/hooks/useMicroInteractions';

const handleScroll = throttle(() => {
  // Called max once every 100ms
  console.log('Scroll event');
}, 100);

useEffect(() => {
  window.addEventListener('scroll', handleScroll);
  return () => window.removeEventListener('scroll', handleScroll);
}, [handleScroll]);
```

## Integration Examples for Home.tsx

### Example 1: Button with Ripple + Hover Lift
```tsx
<button 
  ref={buttonRef}
  className="relative overflow-hidden hover-lift px-8 py-4 rounded-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg"
>
  {t.home.action} <ArrowRight className="w-5 h-5" />
</button>

useEffect(() => {
  if (buttonRef.current) {
    addRippleEffect(buttonRef.current);
  }
}, [addRippleEffect]);
```

### Example 2: Hero Image with Float + Parallax
```tsx
<motion.div 
  ref={heroImageRef}
  className="animate-float"
  initial={{ opacity: 0, scale: 0.9 }}
  animate={{ opacity: 1, scale: 1 }}
>
  <img src="hero-model.jpg" alt="Model" />
</motion.div>

useEffect(() => {
  if (heroImageRef.current?.parentElement) {
    addParallexEffect(heroImageRef.current.parentElement, 0.3);
  }
}, [addParallexEffect]);
```

### Example 3: Statistics with Counter Animation
```tsx
{t.home.stats.map((stat, i) => (
  <div key={i} className="text-center" data-stat={i}>
    <div className="text-4xl font-bold text-purple-500">
      <span ref={(el) => {
        if (el && i === 0) {
          const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
              animateCounter(el, 1000000, 2000);
              observer.disconnect();
            }
          });
          observer.observe(el);
        }
      }}>
        0
      </span>
      +
    </div>
    <p className="text-muted-foreground">{stat}</p>
  </div>
))}
```

### Example 4: Problem/Feature Cards with Scroll Reveal + Glow
```tsx
{t.home.problemItems.map((item, i) => (
  <div 
    key={i}
    className="glow-effect glass-panel p-6 rounded-2xl hover-lift data-reveal"
    data-reveal
  >
    <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
      <Icon className="w-6 h-6" />
    </div>
    <p className="font-medium">{item.text}</p>
  </div>
))}

useEffect(() => {
  const reveals = document.querySelectorAll('[data-reveal]');
  reveals.forEach((el) => {
    addScrollReveal(el as HTMLElement);
  });
}, [addScrollReveal]);
```

### Example 5: Style Cards with Stagger
```tsx
<div ref={styleCardsRef}>
  {t.home.styleCards.map((style, i) => (
    <div 
      key={i}
      className="glass-panel p-6 rounded-2xl hover-lift stagger-fade-in"
      style={{ animationDelay: `${i * 50}ms` }}
    >
      <span className="text-4xl mb-4 group-hover:scale-110 transition-transform">
        {style.emoji}
      </span>
      <span className="font-semibold">{style.name}</span>
    </div>
  ))}
</div>
```

## Performance Tips

1. **Use CSS Classes** - Faster than JavaScript animations
   ```tsx
   <div className="animate-float">✓ Recommended</div>
   ```

2. **Lazy Load** - Only animate when visible
   ```tsx
   useEffect(() => {
     const observer = new IntersectionObserver((entries) => {
       if (entries[0].isIntersecting) {
         addScrollReveal(el);
       }
     });
   }, []);
   ```

3. **Cleanup** - Always return cleanup function from useEffect
   ```tsx
   useEffect(() => {
     return addParallexEffect(el); // Returns cleanup function
   }, []);
   ```

4. **Debounce/Throttle** - Use for scroll/resize events
   ```tsx
   const handleScroll = throttle(() => {}, 100);
   ```

5. **Disable on Mobile** - Some animations may slow down mobile
   ```tsx
   const isMobile = window.innerWidth < 768;
   if (!isMobile) {
     addFloatingEffect(el);
   }
   ```

## Browser Support

All animations use standard CSS and JavaScript APIs:
- ✓ Chrome/Edge 60+
- ✓ Firefox 55+
- ✓ Safari 12+
- ✓ Mobile browsers (iOS Safari, Chrome Mobile)

## Troubleshooting

### Animation not working?
1. Check that the ref is properly attached to the DOM element
2. Verify the element has required styling (position: relative, overflow: hidden for ripple)
3. Check browser console for errors
4. Ensure CSS is imported in index.css

### Performance issues?
1. Reduce number of animated elements
2. Use CSS classes instead of JavaScript for simple animations
3. Add throttle/debounce to scroll events
4. Remove unused animation effects

### Elements not animating?
1. Verify `data-reveal` attribute is present
2. Check that IntersectionObserver is supported
3. Ensure element is visible in viewport
4. Check z-index conflicts

## Advanced: Custom Animations

Add your own animation to `micro-interactions.css`:

```css
@keyframes my-custom-animation {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.animate-my-custom {
  animation: my-custom-animation 0.5s ease-out;
}
```

Then use it:
```tsx
<div className="animate-my-custom">Custom animated element</div>
```

## Summary

Your homepage now has access to:
- ✓ 10 JavaScript micro-interaction functions
- ✓ 25+ CSS animation classes
- ✓ 3 utility functions (smooth scroll, debounce, throttle)
- ✓ Performance-optimized code
- ✓ Mobile-friendly animations

Start implementing these animations step-by-step to enhance user engagement without overwhelming the interface!
