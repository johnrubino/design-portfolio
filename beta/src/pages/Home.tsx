import { Hero } from '../components/Hero';
import { HowIAI } from '../components/HowIAI';
import { StopList } from '../components/StopList';

/** Home: the intro, How I AI, and every stop. */
export function Home() {
  return (
    <>
      <Hero />
      <HowIAI />
      <StopList />
    </>
  );
}
