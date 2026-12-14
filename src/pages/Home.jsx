import Hero from '../components/Hero';
import StatsBar from '../components/StatsBar';
import FanChallenge from '../components/FanChallenge';
import Categories from '../components/Categories';
import GiveBack from '../components/GiveBack';

export default function Home() {
  return (
    <>
      <Hero />
      <StatsBar />
      <Categories />
      <FanChallenge />
      <GiveBack />
    </>
  );
}
