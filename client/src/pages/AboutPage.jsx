import { ArrowRight, BookOpenCheck, HeartHandshake, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageSeo from '../components/PageSeo.jsx'
import PortalHeader from '../components/PortalHeader.jsx'
import SiteFooter from '../components/SiteFooter.jsx'

const values = [
  {
    icon: BookOpenCheck,
    title: 'Learning that builds foundations',
    text: 'We value clear, purposeful learning that helps children grow their knowledge, skills, and confidence step by step.',
  },
  {
    icon: HeartHandshake,
    title: 'Care that sees each child',
    text: 'A supportive school community makes room for different strengths, steady progress, and the encouragement every learner needs.',
  },
  {
    icon: Sparkles,
    title: 'Character for the road ahead',
    text: 'Curiosity, responsibility, and kindness belong alongside academic achievement in a child’s education.',
  },
]

export default function AboutPage() {
  return <div className="landing-page about-page">
    <PageSeo
      title="About Our School"
      description="Learn about Geralqueen International School, our child-centered approach to learning, school values, and community in Mgbirichi, Imo State."
    />
    <PortalHeader />
    <main>
      <section className="about-hero">
        <div className="eyebrow"><span className="eyebrow-dot" /> ABOUT GERALQUEEN</div>
        <h1>More than a school.<br /><em>A place to become.</em></h1>
        <p>Geralqueen International School is a thoughtful choice for families who want strong learning, genuine care, and room for every child to find their confidence.</p>
        <Link className="button button-primary" to="/login?role=student">Join our school community <ArrowRight size={16} /></Link>
        <div className="about-wordmark">FROM CRADLE <span>TO CROWN</span></div>
      </section>
      <section className="about-intro">
        <div>
          <span className="eyebrow">OUR APPROACH</span>
          <h2>The best choice is a school that helps your child <em>thrive.</em></h2>
        </div>
        <div className="about-intro-copy">
          <p>Every child deserves a strong start and the chance to keep growing. At Geralqueen, education is about developing the whole learner: building academic foundations, encouraging character, and helping children take pride in their progress.</p>
          <p>We work with families as partners. The school portal brings term results and school communication into a secure, clear space for the people supporting each child.</p>
          <Link className="inline-link" to="/check-result">Explore the family portal <ArrowRight size={15} /></Link>
        </div>
      </section>
      <section className="about-values">
        <div className="about-values-heading">
          <span className="eyebrow eyebrow-gold">WHAT MATTERS HERE</span>
          <h2>A confident start.<br /><em>A thoughtful journey.</em></h2>
          <p>From the first lessons to the next big step, we want children to feel supported, challenged, and ready to grow.</p>
        </div>
        <div className="about-value-list">
          {values.map(({ icon: Icon, title, text }, index) => <article className="about-value" key={title}>
            <span className="about-value-index">0{index + 1}</span>
            <span className="about-value-icon"><Icon size={20} /></span>
            <div><h3>{title}</h3><p>{text}</p></div>
          </article>)}
        </div>
      </section>
      <section className="about-cta">
        <div><span className="eyebrow">YOUR CHILD’S NEXT CHAPTER</span><h2>Choose a place where growth is the beginning.</h2></div>
        <Link className="button button-primary" to="/login?role=student">Visit the family portal <ArrowRight size={16} /></Link>
      </section>
    </main>
    <SiteFooter />
  </div>
}
