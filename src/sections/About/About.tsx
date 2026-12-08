import { portfolioProfile } from "../../data/profile";
import { skillGroups } from "../../data/skills";
import "./About.css";

export default function About() {
  return (
    <section className="portfolio-section about-section" id="me">
      <div className="section-container about-layout">
        <div className="about-lead">
          <p className="section-index">02 / THE PERSON BEHIND THE WORK</p>
          <h2 className="section-heading">
            ME<span>.</span>
          </h2>
          <p className="about-bio">{portfolioProfile.bio}</p>
          <p className="about-availability">{portfolioProfile.availability}</p>
        </div>

        <div className="about-details">
          {skillGroups.map((group) => (
            <div className="skill-group-card" key={group.title}>
              <h3 className="skill-group-title">{group.title}</h3>
              <ul className="skill-list">
                {group.items.map((skill) => (
                  <li className="skill-pill water-ui" key={skill}>
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
