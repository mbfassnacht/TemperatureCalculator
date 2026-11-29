import './styles/main.css';
import { startRouter, type Routes } from './router';
import { coffeeCup, concreteBar, type Scenario } from './scenarios';
import { HomeSection } from './sections/Home';

// three.js and Chart.js are only needed once a simulation is opened.
const simulation = (scenario: Scenario) => async () => {
  const { SimulationSection } = await import('./sections/Simulation');
  return new SimulationSection(scenario);
};

const routes: Routes = {
  '/': () => new HomeSection(),
  [concreteBar.route]: simulation(concreteBar),
  [coffeeCup.route]: simulation(coffeeCup),
};

startRouter(document.getElementById('app')!, routes);
