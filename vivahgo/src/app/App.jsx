import { Suspense, lazy, useEffect } from "react";
import { getRouteInfo } from "./routes/appRoutes.js";
import { shouldShowChatbaseForRoute } from "../chatbase.js";
import ChatbaseChatbot from "../components/ChatbaseChatbot.jsx";
import { usePageSeo } from "../seo.js";
import { getMarketingUrl, getPlannerUrl } from "../siteUrls.js";
import queryPages from "../shared/content/query-pages.json";

const PlannerPage = lazy(() => import("../pages/PlannerPage.jsx"));
const MarketingHomePage = lazy(() => import("../features/marketing/pages/MarketingHomePage.jsx"));
const CareersPage = lazy(() => import("../features/marketing/pages/CareersPage.jsx"));
const TermsPage = lazy(() => import("../features/marketing/pages/TermsPage.jsx"));
const PrivacyPolicyPage = lazy(() => import("../features/marketing/pages/PrivacyPolicyPage.jsx"));
const DataDeletionInstructionsPage = lazy(() => import("../features/marketing/pages/DataDeletionInstructionsPage.jsx"));
const GuidesPage = lazy(() => import("../features/guides/pages/GuidesPage.jsx"));
const GuideArticlePage = lazy(() => import("../features/guides/pages/GuideArticlePage.jsx"));
const QueryCapturePage = lazy(() => import("../features/marketing/pages/QueryCapturePage.jsx"));
const GuestRsvpPage = lazy(() => import("../features/guest-rsvp/pages/GuestRsvpPage.jsx"));
const WeddingWebsitePage = lazy(() => import("../features/wedding-website/pages/WeddingWebsitePage.jsx"));
const AdminPortalPage = lazy(() => import("../features/admin/pages/AdminPortalPage.jsx"));
const ClerkSsoCallbackPage = lazy(() => import("../pages/ClerkSsoCallbackPage.jsx"));
const QUERY_PAGE_BY_SLUG = Object.fromEntries(queryPages.map((page) => [page.slug, page]));
const ROUTE_COMPONENTS = [
  { when: (routeInfo) => routeInfo.isAdminRoute, render: () => <AdminPortalPage /> },
  { when: (routeInfo) => routeInfo.isClerkSsoCallbackRoute, render: () => <ClerkSsoCallbackPage /> },
  { when: (routeInfo) => routeInfo.isCareersRoute, render: () => <CareersPage /> },
  { when: (routeInfo) => routeInfo.isTermsRoute, render: () => <TermsPage /> },
  { when: (routeInfo) => routeInfo.isPrivacyRoute, render: () => <PrivacyPolicyPage /> },
  { when: (routeInfo) => routeInfo.isDataDeletionRoute, render: () => <DataDeletionInstructionsPage /> },
  { when: (routeInfo) => routeInfo.isGuidesRoute, render: () => <GuidesPage /> },
  { when: (routeInfo) => routeInfo.guideSlug, render: (routeInfo) => <GuideArticlePage guideSlug={routeInfo.guideSlug} /> },
  { when: (routeInfo) => routeInfo.queryPageSlug, render: (routeInfo) => <QueryCapturePage pageSlug={routeInfo.queryPageSlug} /> },
  { when: (routeInfo) => routeInfo.isMarketingHomeRoute, render: () => <MarketingHomePage page="home" /> },
  { when: (routeInfo) => routeInfo.isLegacyVendorRoute, render: () => <MarketingHomePage page="home" /> },
  { when: (routeInfo) => routeInfo.isPricingRoute, render: () => <MarketingHomePage page="pricing" /> },
  { when: (routeInfo) => routeInfo.isWeddingWebsiteRoute, render: () => <WeddingWebsitePage /> },
  { when: (routeInfo) => routeInfo.rsvpToken, render: (routeInfo) => <GuestRsvpPage rsvpToken={routeInfo.rsvpToken} /> },
  { when: (routeInfo) => routeInfo.publicWeddingSlug, render: (routeInfo) => <WeddingWebsitePage websiteSlug={routeInfo.publicWeddingSlug} /> },
];

function PageFallback() {
  return <div className="app-page-fallback" aria-hidden="true" />;
}

export default function App() {
  const pathname = typeof window !== "undefined" ? window.location.pathname : "/";
  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  const routeInfo = getRouteInfo(pathname, { hostname });
  const shouldShowChatbase = shouldShowChatbaseForRoute(routeInfo);
  const queryPage = routeInfo.queryPageSlug ? QUERY_PAGE_BY_SLUG[routeInfo.queryPageSlug] : null;
  const fallbackSeo = routeInfo.isMarketingHomeRoute
    ? {
      title: "indian-matrimony-app.vercel.app | Matrimony App for Profiles, Search, and Chat",
      description: "indian-matrimony-app.vercel.app is a matrimony app for Indian families and individuals with profile management, verified discovery, shortlisting, and private chat.",
      canonicalUrl: getMarketingUrl("/"),
    }
    : routeInfo.isPricingRoute
      ? {
        title: "indian-matrimony-app.vercel.app Pricing | Matrimony Plans",
        description: "Compare indian-matrimony-app.vercel.app matrimony plans for individuals and families managing profile discovery, shortlisting, and conversations.",
        canonicalUrl: getMarketingUrl("/pricing"),
      }
      : routeInfo.isTermsRoute
        ? {
          title: "indian-matrimony-app.vercel.app Terms and Conditions",
          description: "Read the terms and conditions for using indian-matrimony-app.vercel.app.",
          canonicalUrl: getMarketingUrl("/terms"),
        }
      : routeInfo.isPrivacyRoute
        ? {
          title: "indian-matrimony-app.vercel.app Privacy Policy",
          description: "Read how indian-matrimony-app.vercel.app collects, uses, and protects your information.",
          canonicalUrl: getMarketingUrl("/privacy-policy"),
        }
      : routeInfo.isDataDeletionRoute
        ? {
          title: "indian-matrimony-app.vercel.app Data Deletion Instructions",
          description: "Learn how to request deletion of your indian-matrimony-app.vercel.app account and associated personal data.",
          canonicalUrl: getMarketingUrl("/data-deletion-instructions"),
        }
      : routeInfo.isGuidesRoute
        ? {
          title: "indian-matrimony-app.vercel.app Guides | Indian Wedding Planning Resources",
          description: "Browse Indian wedding planning guides for checklists, budgets, guest lists, vendor coordination, cultural wedding timelines, and destination weddings.",
          canonicalUrl: getMarketingUrl("/guides"),
        }
      : routeInfo.guideSlug
        ? {
          title: "indian-matrimony-app.vercel.app Guide",
          description: "An Indian wedding planning guide from indian-matrimony-app.vercel.app.",
          canonicalUrl: getMarketingUrl(`/guides/${routeInfo.guideSlug}`),
        }
      : queryPage
        ? {
          title: queryPage.seoTitle,
          description: queryPage.seoDescription,
          canonicalUrl: getMarketingUrl(`/${queryPage.slug}`),
        }
      : routeInfo.isCareersRoute
        ? {
          title: "indian-matrimony-app.vercel.app Careers | Join the Team",
          description: "Explore careers at indian-matrimony-app.vercel.app and help build better matrimony experiences for modern Indian families.",
          canonicalUrl: getMarketingUrl("/careers"),
        }
        : routeInfo.isWeddingWebsiteRoute
          ? {
            title: "indian-matrimony-app.vercel.app Wedding Website | Beautiful Public Wedding Pages",
            description: "Create a wedding website with event details, venue information, and a polished guest-facing experience.",
            path: "/wedding",
            noindex: true,
          }
          : routeInfo.rsvpToken
            ? {
              title: "indian-matrimony-app.vercel.app RSVP | Confirm Your Invitation",
              description: "Confirm your attendance, update guest counts, and respond to your invitation in a few clicks.",
              path: `/rsvp/${routeInfo.rsvpToken}`,
              noindex: true,
            }
            : routeInfo.isAdminRoute
                ? {
                  title: "indian-matrimony-app.vercel.app | Admin Portal",
                  description: "indian-matrimony-app.vercel.app internal administration tools.",
                  path: "/admin",
                  noindex: true,
                }
                : routeInfo.isClerkSsoCallbackRoute
                  ? {
                    title: "indian-matrimony-app.vercel.app | Completing Sign In",
                    description: "Completing your sign-in.",
                    path: "/auth/sso-callback",
                    noindex: true,
                  }
                : routeInfo.publicWeddingSlug
                  ? {
                    title: "indian-matrimony-app.vercel.app Wedding Website",
                    description: "A public wedding website powered by indian-matrimony-app.vercel.app.",
                    path: `/${routeInfo.publicWeddingSlug}`,
                    noindex: true,
                  }
                  : {
                    title: "indian-matrimony-app.vercel.app Matrimony | Profile Discovery Workspace",
                    description: "Manage your profile, discover prospects, shortlist strong matches, and chat from one matrimony workspace.",
                    canonicalUrl: getPlannerUrl("/"),
                    noindex: true,
                  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.body.dataset.route = routeInfo.bodyRoute;
    }
  }, [routeInfo.bodyRoute]);

  usePageSeo(fallbackSeo);

  const matchedRoute = ROUTE_COMPONENTS.find((entry) => entry.when(routeInfo));
  const page = matchedRoute ? matchedRoute.render(routeInfo) : <PlannerPage />;

  return (
    <>
      <ChatbaseChatbot enabled={shouldShowChatbase} />
      <Suspense fallback={<PageFallback />}>{page}</Suspense>
    </>
  );
}
