export type CmsStep = {
  title: string;
  description: string;
};

export type CmsFeature = {
  icon: "qr" | "chart" | "rocket" | "map";
  title: string;
  description: string;
};

export type CmsLink = {
  label: string;
  href: string;
};

export type CmsOpenSourceCard = {
  highlighted: boolean;
  badge: string;
  title: string;
  price: string;
  description: string;
  items: string[];
  links: CmsLink[];
};

export type LandingPageContent = {
  branding: {
    siteName: string;
    logoUrl: string;
    tagline: string;
  };
  seo: {
    title: string;
    description: string;
  };
  header: {
    demoLabel: string;
    featuresLabel: string;
    howItWorksLabel: string;
    openSourceLabel: string;
    blogLabel: string;
    signInLabel: string;
    createAccountLabel: string;
    dashboardLabel: string;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
    steps: CmsStep[];
  };
  howItWorks: {
    title: string;
    subtitle: string;
    rentersTitle: string;
    rentersSteps: CmsStep[];
    pickupTitle: string;
    pickupSteps: CmsStep[];
  };
  features: {
    title: string;
    subtitle: string;
    items: CmsFeature[];
  };
  benefits: {
    title: string;
    items: CmsStep[];
    communityTitle: string;
    communitySubtitle: string;
  };
  openSource: {
    title: string;
    subtitle: string;
    cards: CmsOpenSourceCard[];
  };
  cta: {
    title: string;
    subtitle: string;
    buttonLabel: string;
    buttonHref: string;
  };
  footer: {
    description: string;
    tagline: string;
    productTitle: string;
    supportTitle: string;
    supportLinkLabel: string;
    supportLinkHref: string;
    copyright: string;
  };
  blocks: HomepageBlock[];
  layout: HomepageLayoutItem[];
};

export const BUILTIN_HOMEPAGE_SECTIONS = [
  "hero",
  "howItWorks",
  "features",
  "benefits",
  "openSource",
  "cta",
] as const;

export type BuiltinHomepageSection = (typeof BUILTIN_HOMEPAGE_SECTIONS)[number];

export type HomepageLayoutItem = {
  id: string;
  kind: "builtin" | "block";
  enabled: boolean;
  priority: number;
};

export const HOMEPAGE_BLOCK_TYPES = [
  "slider",
  "text",
  "image",
  "cta",
  "video",
  "html",
] as const;

export type HomepageBlockType = (typeof HOMEPAGE_BLOCK_TYPES)[number];

export type HomepageSliderSlide = {
  imageUrl: string;
  alt: string;
  caption: string;
  href: string;
};

export type HomepageBlock = {
  id: string;
  type: HomepageBlockType;
  enabled: boolean;
  priority: number;
  title: string;
  slides: HomepageSliderSlide[];
  autoplay: boolean;
  content: string;
  imageUrl: string;
  imageAlt: string;
  imageHref: string;
  caption: string;
  subtitle: string;
  buttonLabel: string;
  buttonHref: string;
  videoUrl: string;
  posterUrl: string;
};

export type BlogPostInput = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImageAlt: string;
  status: "draft" | "published";
  featured: boolean;
  category: string;
  tags: string;
  authorName: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  ogImageUrl: string;
  canonicalUrl: string;
  publishedAt: string;
};

export type CustomPageInput = {
  title: string;
  path: string;
  content: string;
  contentFormat: "html" | "text";
  status: "draft" | "published";
  showInFooter: boolean;
  metaTitle: string;
  metaDescription: string;
};
