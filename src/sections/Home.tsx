import { useLanguage } from '../LanguageContext';
import { navigate } from '../navigation';
import { coffeeCup, concreteBar } from '../scenarios';

export function Home() {
  const { t } = useLanguage();
  return (
    <div className="section-home">
      <div className="home-title">
        <span className="home-title-calculo">{t('home.titleLead')}</span>{' '}
        <span className="home-title-num">{t('home.titleName')}</span>
      </div>
      <div className="buttons-container">
        <button
          className="generic-button button-concrete-bar"
          type="button"
          onClick={() => navigate(concreteBar.route)}
        >
          {t('home.bar')}
        </button>
        <button
          className="generic-button button-coffee-cup"
          type="button"
          onClick={() => navigate(coffeeCup.route)}
        >
          {t('home.cup')}
        </button>
      </div>
      <div className="home-footer">
        <div className="credits">
          <span className="credits-name">Máximo Belén</span>
          <br />
          <span className="credits-name">Manuel Alonso</span>
        </div>
      </div>
    </div>
  );
}
