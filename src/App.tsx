import gsap from 'gsap';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLanguage } from './LanguageContext';
import { HOME, useHashPath } from './navigation';
import { coffeeCup, concreteBar, type Scenario } from './scenarios';
import { Home } from './sections/Home';

// three.js and Chart.js are only needed once a simulation is opened.
const Simulation = lazy(() => import('./sections/Simulation'));

const scenarios: Record<string, Scenario> = {
  [concreteBar.route]: concreteBar,
  [coffeeCup.route]: coffeeCup,
};

export function App() {
  const path = useHashPath();
  const known = path === HOME || path in scenarios;
  // The section on screen; it trails `path` while the old section fades out.
  const [shown, setShown] = useState(path);
  const stage = useRef<HTMLDivElement>(null);
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    if (!known) location.replace(`#${HOME}`);
  }, [known]);

  useEffect(() => {
    if (!known) return;
    const leaving = path !== shown;
    const tween = gsap.to(stage.current, {
      autoAlpha: leaving ? 0 : 1,
      duration: leaving ? 0.4 : 0.5,
      ease: leaving ? 'expo.out' : 'expo.in',
      onComplete: () => {
        if (leaving) setShown(path);
      },
    });
    return () => {
      tween.kill();
    };
  }, [path, shown, known]);

  const scenario = scenarios[shown];
  return (
    <>
      <div className="stage" ref={stage}>
        {shown === HOME && <Home />}
        {scenario && (
          <Suspense>
            <Simulation key={shown} scenario={scenario} />
          </Suspense>
        )}
      </div>
      <button
        className="language-toggle"
        type="button"
        aria-label={t('language.switch')}
        onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
      >
        {/* The button offers the language that is not active. */}
        {language === 'es' ? 'EN' : 'ES'}
      </button>
    </>
  );
}
