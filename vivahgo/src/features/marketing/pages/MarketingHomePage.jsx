import { useState } from "react";
import "../../../styles.css";
import "../../../marketing-home.css";
import "../marketing-matrimony.css";
import FeedbackModal from "../../../components/FeedbackModal.jsx";
import LegalFooter from "../../../components/LegalFooter.jsx";
import { DEFAULT_SITE_URL, usePageSeo } from "../../../seo.js";
import { getMarketingUrl, getPlannerUrl } from "../../../siteUrls.js";

const PLATFORM_URL = getMarketingUrl("/");
const APP_URL = getPlannerUrl("/");
const HOME_PAGE_URL = "/home";
const PRICING_PAGE_URL = "/pricing";

const heroPoints = [
  "Detailed profile management for serious intent",
  "Search by city, community, profession, and age range",
  "Private chat flow designed for respectful introductions",
];

const featureCards = [
  {
    title: "Profile management that feels complete",
    description: "Capture education, profession, family context, values, languages, expectations, and partner preferences in one living profile.",
  },
  {
    title: "Search and shortlist with clarity",
    description: "Filter prospects using compatibility signals that matter for Indian matrimony: city, community, profession, intent, and verification.",
  },
  {
    title: "Move to focused chat quickly",
    description: "Turn interest into private conversations without losing context across multiple chat apps and family handoffs.",
  },
];

const trustSignals = [
  "Verified-profile ready UX",
  "Built for Indian families and serious matchmaking",
  "Profile, shortlist, and chat flows in one place",
];

const steps = [
  {
    title: "Build your profile",
    description: "Add the details that matter beyond photos: background, values, partner preferences, and marriage timeline.",
  },
  {
    title: "Search intentionally",
    description: "Use strong filters to narrow profiles that actually fit your expectations, not just surface-level browsing.",
  },
  {
    title: "Connect respectfully",
    description: "Shortlist promising matches, send interest, and continue the conversation in a dedicated chat inbox.",
  },
];

const faqs = [
  {
    question: "Is this a full matrimony app or just a landing page?",
    answer: "It is now structured as a matrimony app concept with real in-app flows for profile management, discovery, shortlisting, and chat.",
  },
  {
    question: "Can families use it together?",
    answer: "Yes. The product direction supports family-aware matchmaking where profile details and conversations stay organized in one workspace.",
  },
  {
    question: "Does it support verified profiles?",
    answer: "The current rework includes verified profile states in the UI and leaves room for backend verification flows next.",
  },
];

const pricingPlans = [
  {
    name: "Free",
    price: "0",
    description: "Best for setting up a serious profile and exploring the platform.",
    features: ["Profile management", "Basic discovery filters", "Shortlist up to 25 profiles"],
  },
  {
    name: "Plus",
    price: "999",
    description: "For active matchmaking and uninterrupted conversations.",
    features: ["Unlimited shortlist", "Priority discovery visibility", "Advanced compatibility filters", "Unlimited chats"],
    featured: true,
  },
  {
    name: "Family",
    price: "2499",
    description: "Built for family-supported matchmaking and premium assistance.",
    features: ["Everything in Plus", "Shared family access", "Managed introductions", "Concierge support"],
  },
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "indian-matrimony-app.vercel.app",
      url: PLATFORM_URL,
      logo: `${DEFAULT_SITE_URL}/logo.svg`,
      description: "indian-matrimony-app.vercel.app is a matrimony platform for profile management, verified discovery, shortlisting, and respectful chat.",
    },
    {
      "@type": "SoftwareApplication",
      name: "indian-matrimony-app.vercel.app Matrimony",
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Web",
      url: PLATFORM_URL,
      description: "Indian matrimony app with profile management, search filters, shortlisting, and in-app chat.",
      featureList: [
        "Profile management",
        "Search for profiles",
        "Shortlisting and match review",
        "Private chat",
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ],
};

function PricingCards() {
  return (
    <div className="matrimony-marketing-pricing-grid">
      {pricingPlans.map((plan) => (
        <article key={plan.name} className={`matrimony-marketing-pricing-card${plan.featured ? " is-featured" : ""}`}>
          <p className="matrimony-marketing-kicker">{plan.name}</p>
          <h3>{plan.name}</h3>
          <div className="matrimony-marketing-price">
            <span>INR</span>
            <strong>{plan.price}</strong>
            <small>/ month</small>
          </div>
          <p>{plan.description}</p>
          <ul>
            {plan.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

export default function MarketingHomePage({ page = "home" }) {
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const isPricingPage = page === "pricing";

  usePageSeo({
    title: isPricingPage ? "indian-matrimony-app.vercel.app Pricing | Matrimony Plans" : "indian-matrimony-app.vercel.app | Matrimony App for Profiles, Search, and Chat",
    description: isPricingPage
      ? "Explore indian-matrimony-app.vercel.app matrimony pricing for individuals and families managing serious profile discovery and conversations."
      : "indian-matrimony-app.vercel.app is a matrimony app built for profile management, verified profile search, shortlisting, and respectful chat.",
    canonicalUrl: getMarketingUrl(isPricingPage ? "/pricing" : "/"),
    structuredData,
    themeColor: "#8f2f29",
  });

  return (
    <div className="matrimony-marketing-shell">
      <header className="matrimony-marketing-header">
        <a href={HOME_PAGE_URL} className="matrimony-marketing-brand">
          <span>indian-matrimony-app.vercel.app</span>
          <small>Matrimony</small>
        </a>

        <nav className="matrimony-marketing-nav" aria-label="Primary">
          <a href={HOME_PAGE_URL}>Home</a>
          <a href={PRICING_PAGE_URL}>Pricing</a>
          <a href={APP_URL}>Open app</a>
          <button type="button" onClick={() => setShowFeedbackModal(true)}>
            Feedback
          </button>
        </nav>
      </header>

      <main className="matrimony-marketing-main">
        {!isPricingPage && (
          <>
            <section className="matrimony-marketing-hero">
              <div className="matrimony-marketing-hero-copy">
                <p className="matrimony-marketing-kicker">Product Rework</p>
                <h1>From wedding planner to matrimony app.</h1>
                <p>
                  indian-matrimony-app.vercel.app now centers on what a serious matrimony product needs most: rich profile management, intentional search, shortlist review, and private chat.
                </p>

                <div className="matrimony-marketing-actions">
                  <a className="matrimony-marketing-primary" href={APP_URL}>
                    Explore the app
                  </a>
                  <a className="matrimony-marketing-secondary" href={PRICING_PAGE_URL}>
                    View plans
                  </a>
                </div>

                <div className="matrimony-marketing-trust">
                  {trustSignals.map((signal) => (
                    <span key={signal}>{signal}</span>
                  ))}
                </div>
              </div>

              <div className="matrimony-marketing-preview">
                <div className="matrimony-marketing-preview-window">
                  <div className="matrimony-marketing-preview-top">
                    <strong>Discovery dashboard</strong>
                    <span>87% compatibility</span>
                  </div>
                  <div className="matrimony-marketing-preview-card">
                    <h3>Aarav Mehta</h3>
                    <p>Mumbai • Product Designer • Gujarati</p>
                    <div className="matrimony-marketing-preview-tags">
                      <span>Verified</span>
                      <span>Family-oriented</span>
                      <span>Marriage in 12-18 months</span>
                    </div>
                  </div>
                  <div className="matrimony-marketing-preview-chat">
                    <small>Private chat</small>
                    <p>I’m looking for a partnership where both people can stay ambitious without losing time for family.</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="matrimony-marketing-band">
              {heroPoints.map((point) => (
                <article key={point}>
                  <strong>{point}</strong>
                </article>
              ))}
            </section>

            <section className="matrimony-marketing-section">
              <div className="matrimony-marketing-section-heading">
                <p className="matrimony-marketing-kicker">Core flows</p>
                <h2>The experience now matches the product</h2>
                <p>
                  Instead of task boards and wedding logistics, the app now focuses on discovery, compatibility, and conversations that help families and individuals evaluate real fit.
                </p>
              </div>

              <div className="matrimony-marketing-feature-grid">
                {featureCards.map((feature) => (
                  <article key={feature.title} className="matrimony-marketing-feature-card">
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="matrimony-marketing-section">
              <div className="matrimony-marketing-section-heading">
                <p className="matrimony-marketing-kicker">How it works</p>
                <h2>A simpler funnel for serious introductions</h2>
              </div>

              <div className="matrimony-marketing-step-grid">
                {steps.map((step, index) => (
                  <article key={step.title} className="matrimony-marketing-step-card">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        <section className="matrimony-marketing-section">
          <div className="matrimony-marketing-section-heading">
            <p className="matrimony-marketing-kicker">Pricing</p>
            <h2>Plans that fit individual and family-led matchmaking</h2>
            <p>Start free, then unlock advanced discovery, chat, and family collaboration when the pipeline gets active.</p>
          </div>
          <PricingCards />
        </section>

        <section className="matrimony-marketing-section">
          <div className="matrimony-marketing-section-heading">
            <p className="matrimony-marketing-kicker">FAQ</p>
            <h2>Common questions about the rework</h2>
          </div>
          <div className="matrimony-marketing-faq">
            {faqs.map((item) => (
              <article key={item.question} className="matrimony-marketing-faq-item">
                <h3>{item.question}</h3>
                <p>{item.answer}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <LegalFooter hasBottomNav={false} onOpenFeedback={() => setShowFeedbackModal(true)} aboutLabel="About indian-matrimony-app.vercel.app" className="marketing-legal-footer" />
      {showFeedbackModal && <FeedbackModal onClose={() => setShowFeedbackModal(false)} />}
    </div>
  );
}
