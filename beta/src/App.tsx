import { Hero } from './components/Hero';
import { HowIAI } from './components/HowIAI';
import { Sidebar } from './components/Sidebar';
import { StopList } from './components/StopList';

/** The home page: a sidebar and one content column. */
export function App() {
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <Hero />
        <HowIAI />
        <StopList />
      </main>
    </div>
  );
}
