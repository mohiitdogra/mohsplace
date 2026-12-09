import Navigation from "../components/Navigation/Navigation";
import WhiteRoom from "../scenes/WhiteRoom/WhiteRoom";
import Hero from "../sections/Hero/Hero";
import Work from "../sections/Work/Work";
import About from "../sections/About/About";
import Social from "../sections/Social/Social";
import Contact from "../sections/Contact/Contact";
import "./App.css";

export default function App() {
  return (
    <>
      <WhiteRoom />
      <Navigation />
      <main className="portfolio-shell">
        <Hero />
        <Work />
        <About />
        <Social />
        <Contact />
      </main>
    </>
  );
}
