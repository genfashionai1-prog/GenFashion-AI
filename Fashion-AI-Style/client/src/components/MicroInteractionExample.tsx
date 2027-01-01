/**
 * Example Integration Guide for Micro-Interactions
 * Add to your Home.tsx to enable custom JavaScript micro-interactions
 */

import { useEffect, useRef } from 'react';
import { useMicroInteractions } from '@/hooks/useMicroInteractions';

/**
 * USAGE EXAMPLES:
 * 
 * 1. RIPPLE EFFECT - Add to buttons
 *    <button ref={buttonRef} className="relative">Click me</button>
 *    Then in useEffect: addRippleEffect(buttonRef.current)
 * 
 * 2. PARALLAX EFFECT - Add to background images
 *    <div ref={parallaxRef}></div>
 *    Then in useEffect: return addParallexEffect(parallaxRef.current, 0.5)
 * 
 * 3. COUNTER ANIMATION - For numbers/stats
 *    <span ref={counterRef}>0</span>
 *    Then in useEffect: animateCounter(counterRef.current, 1000000, 2000)
 * 
 * 4. SCROLL REVEAL - For entrance animations
 *    <div ref={revealRef}></div>
 *    Then in useEffect: return addScrollReveal(revealRef.current)
 * 
 * 5. FLOATING ANIMATION - For floating elements
 *    <div ref={floatingRef}></div>
 *    Then in useEffect: addFloatingEffect(floatingRef.current, 3)
 * 
 * 6. GLOW EFFECT - For interactive elements on hover
 *    <div ref={glowRef}></div>
 *    Then in useEffect: return addGlowEffect(glowRef.current)
 * 
 * 7. CSS CLASS ANIMATIONS - Direct class application
 *    element.classList.add('animate-ripple')
 *    element.classList.add('animate-float')
 *    element.classList.add('animate-pulse-scale')
 *    element.classList.add('hover-lift')
 * 
 * Available CSS Classes:
 * - animate-ripple
 * - animate-float
 * - animate-pulse-scale
 * - animate-bounce-up
 * - animate-shimmer
 * - animate-slide-in-left/right/up/down
 * - animate-fade-scale-in
 * - animate-rotate-in
 * - animate-flip
 * - animate-jiggle
 * - animate-swing
 * - animate-wobble
 * - animate-heartbeat
 * - animate-text-gradient
 * - animate-button-press
 * - animate-elastic-scale
 * - hover-lift
 * - glow-effect
 */

export function MicroInteractionExample() {
  const {
    addRippleEffect,
    addParallexEffect,
    animateCounter,
    addScrollReveal,
    addFloatingEffect,
    addGlowEffect,
  } = useMicroInteractions();

  const buttonRef = useRef<HTMLButtonElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Example 1: Add ripple effect to button
    if (buttonRef.current) {
      addRippleEffect(buttonRef.current);
    }

    // Example 2: Add scroll reveal animation
    const reveals = document.querySelectorAll('[data-reveal]');
    reveals.forEach((el) => {
      addScrollReveal(el as HTMLElement);
    });

    // Example 3: Animate counters when they come into view
    if (counterRef.current) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(counterRef.current!, 1000000, 2000);
            observer.unobserve(entry.target);
          }
        });
      });
      observer.observe(counterRef.current);
    }

    // Example 4: Add glow effect
    if (glowRef.current) {
      return addGlowEffect(glowRef.current);
    }
  }, [addRippleEffect, addScrollReveal, animateCounter, addGlowEffect]);

  useEffect(() => {
    // Example 5: Add parallax effect
    if (parallaxRef.current) {
      return addParallexEffect(parallaxRef.current, 0.5);
    }
  }, [addParallexEffect]);

  return (
    <div className="space-y-8 p-8">
      {/* Example 1: Button with Ripple Effect */}
      <div>
        <h3 className="text-lg font-semibold mb-2">Ripple Effect Button</h3>
        <button
          ref={buttonRef}
          className="relative px-6 py-3 bg-purple-600 text-white rounded-lg overflow-hidden font-semibold"
        >
          Click for Ripple Effect
        </button>
      </div>

      {/* Example 2: CSS Animation Classes */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="animate-float p-4 bg-purple-500/20 rounded-lg text-center">
          <p className="text-sm">Float</p>
        </div>
        <div className="animate-pulse-scale p-4 bg-indigo-500/20 rounded-lg text-center">
          <p className="text-sm">Pulse</p>
        </div>
        <div className="animate-bounce-up p-4 bg-pink-500/20 rounded-lg text-center">
          <p className="text-sm">Bounce</p>
        </div>
        <div className="animate-shimmer p-4 bg-cyan-500/20 rounded-lg text-center">
          <p className="text-sm">Shimmer</p>
        </div>
      </div>

      {/* Example 3: Counter Animation */}
      <div>
        <h3 className="text-lg font-semibold mb-2">Counter Animation</h3>
        <div className="text-4xl font-bold text-purple-500">
          <span ref={counterRef}>0</span>+
        </div>
      </div>

      {/* Example 4: Glow Effect */}
      <div
        ref={glowRef}
        className="glow-effect p-8 bg-white/5 rounded-lg border border-white/10"
      >
        <p>Hover over this box for glow effect</p>
      </div>

      {/* Example 5: Parallax Background */}
      <div
        ref={parallaxRef}
        className="h-32 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-lg"
      >
        Parallax Element - Scroll to see effect
      </div>

      {/* Example 6: Slide In Animations */}
      <div className="grid grid-cols-2 gap-4">
        <div
          className="animate-slide-in-left p-4 bg-gradient-to-r from-purple-500/20 to-transparent rounded-lg"
          data-reveal
        >
          <p className="text-sm">Slide In Left</p>
        </div>
        <div
          className="animate-slide-in-right p-4 bg-gradient-to-l from-indigo-500/20 to-transparent rounded-lg"
          data-reveal
        >
          <p className="text-sm">Slide In Right</p>
        </div>
      </div>

      {/* Example 7: Interactive Text Animation */}
      <div className="space-y-2">
        <h3 className="text-lg font-semibold mb-2">Text Gradient Animation</h3>
        <p className="text-2xl font-bold animate-text-gradient">
          Animated Gradient Text
        </p>
      </div>

      {/* Example 8: Hover Lift Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {['Card 1', 'Card 2', 'Card 3'].map((card) => (
          <div
            key={card}
            className="hover-lift p-6 bg-white/5 border border-white/10 rounded-lg cursor-pointer"
          >
            <p className="font-semibold">{card}</p>
            <p className="text-sm text-muted-foreground mt-2">Hover to lift</p>
          </div>
        ))}
      </div>

      {/* Example 9: Animation Stagger */}
      <div className="space-y-2">
        <h3 className="text-lg font-semibold mb-2">Staggered Items</h3>
        <div
          className="space-y-2"
          id="stagger-container"
        >
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="stagger-fade-in p-3 bg-purple-500/10 rounded-lg"
              style={{
                animationDelay: `${item * 100}ms`,
              }}
            >
              Item {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * INTEGRATION STEPS FOR HOME.TSX:
 * 
 * 1. Import the hook:
 *    import { useMicroInteractions } from '@/hooks/useMicroInteractions';
 * 
 * 2. Add refs for interactive elements:
 *    const buttonRef = useRef<HTMLButtonElement>(null);
 * 
 * 3. Call the hook in useEffect:
 *    useEffect(() => {
 *      if (buttonRef.current) {
 *        addRippleEffect(buttonRef.current);
 *      }
 *    }, [addRippleEffect]);
 * 
 * 4. Apply CSS classes for instant effects:
 *    <div className="animate-float">Floating element</div>
 * 
 * RECOMMENDED INTERACTIONS FOR HOME PAGE:
 * - Ripple effect on CTA buttons
 * - Scroll reveal for sections
 * - Hover lift on cards
 * - Float animation for hero images
 * - Counter animation for stats
 * - Glow effect on interactive elements
 * - Parallax effect for backgrounds
 * - Stagger animation for lists
 */
