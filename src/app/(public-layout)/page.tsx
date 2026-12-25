import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Car,
  QrCode,
  Smartphone,
  CheckCircle,
  ArrowRight,
  BarChart3,
  MapPin,
  Rocket,
} from "lucide-react";
import Link from "next/link";
import { getLandingPageContent } from "@/lib/cms";
import { BrandLogo } from "@/components/brand-logo";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await getLandingPageContent();
  return {
    title: content.seo.title,
    description: content.seo.description,
  };
}

const featureIcons = {
  qr: QrCode,
  chart: BarChart3,
  rocket: Rocket,
  map: MapPin,
};

const featureStyles = [
  { wrap: "bg-brand-tint", icon: "text-brand-dark" },
  { wrap: "bg-brand-tint-2", icon: "text-brand-dark" },
  { wrap: "bg-brand-tint-3", icon: "text-brand-dark" },
  { wrap: "bg-accent", icon: "text-brand-dark" },
];

const heroIcons = [Smartphone, QrCode, Car];
const heroStyles = [
  { wrap: "bg-brand-tint", icon: "text-brand-dark" },
  { wrap: "bg-brand-tint-2", icon: "text-brand-dark" },
  { wrap: "bg-accent", icon: "text-brand-dark" },
];

export default async function Home() {
  const content = await getLandingPageContent();

  return (
    <div className="min-h-screen bg-background">
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <Badge className="mb-4 bg-brand-tint text-brand-dark hover:bg-brand-tint">
            {content.hero.badge}
          </Badge>
          <h1 className="brand-gradient-text text-4xl md:text-6xl font-bold mb-6">
            {content.hero.title}
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            {content.hero.subtitle}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button asChild size="lg">
              <Link href={content.hero.primaryCtaHref}>
                {content.hero.primaryCtaLabel}
                <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={content.hero.secondaryCtaHref}>
                {content.hero.secondaryCtaLabel}
              </Link>
            </Button>
          </div>

          <div className="relative max-w-4xl mx-auto">
            <div className="bg-card rounded-2xl shadow-2xl p-8 border">
              <div className="grid md:grid-cols-3 gap-8 items-center">
                {content.hero.steps.map((step, index) => {
                  const Icon = heroIcons[index] ?? Car;
                  const style = heroStyles[index] ?? heroStyles[0];
                  return (
                    <div key={step.title} className="text-center">
                      <div
                        className={`w-16 h-16 ${style.wrap} rounded-full flex items-center justify-center mx-auto mb-4`}
                      >
                        <Icon className={`w-8 h-8 ${style.icon}`} />
                      </div>
                      <h3 className="font-semibold mb-2">{step.title}</h3>
                      <p className="text-sm text-muted-foreground">{step.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 bg-card">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              {content.howItWorks.title}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {content.howItWorks.subtitle}
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-16">
            <div>
              <h3 className="text-2xl font-bold mb-8 text-center">
                {content.howItWorks.rentersTitle}
              </h3>
              <div className="space-y-6">
                {content.howItWorks.rentersSteps.map((step, index) => (
                  <div key={step.title} className="flex items-start space-x-4">
                    <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-sm">
                      {index + 1}
                    </div>
                    <div>
                      <h4 className="font-semibold mb-2">{step.title}</h4>
                      <p className="text-muted-foreground">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-2xl font-bold mb-8 text-center">
                {content.howItWorks.pickupTitle}
              </h3>
              <div className="space-y-6">
                {content.howItWorks.pickupSteps.map((step, index) => (
                  <div key={step.title} className="flex items-start space-x-4">
                    <div className="w-8 h-8 bg-brand-dark text-background rounded-full flex items-center justify-center font-bold text-sm">
                      {index + 1}
                    </div>
                    <div>
                      <h4 className="font-semibold mb-2">{step.title}</h4>
                      <p className="text-muted-foreground">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              {content.features.title}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {content.features.subtitle}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {content.features.items.map((item, index) => {
              const Icon = featureIcons[item.icon] ?? QrCode;
              const style = featureStyles[index] ?? featureStyles[0];
              return (
                <Card
                  key={item.title}
                  className="border-0 shadow-lg hover:shadow-xl transition-shadow"
                >
                  <CardHeader>
                    <div
                      className={`w-12 h-12 ${style.wrap} rounded-lg flex items-center justify-center mb-4`}
                    >
                      <Icon className={`w-6 h-6 ${style.icon}`} />
                    </div>
                    <CardTitle>{item.title}</CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-20 bg-card">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6">
                {content.benefits.title}
              </h2>
              <div className="space-y-6">
                {content.benefits.items.map((item) => (
                  <div key={item.title} className="flex items-start space-x-4">
                    <CheckCircle className="w-6 h-6 text-brand-dark mt-1" />
                    <div>
                      <h3 className="font-semibold mb-2">{item.title}</h3>
                      <p className="text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-gradient-to-br from-brand-tint-2 to-brand-tint rounded-2xl p-8 border">
              <div className="text-center">
                <div className="relative w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                  <BrandLogo
                    src={content.branding.logoUrl}
                    alt={content.branding.siteName}
                  />
                </div>
                <h3 className="text-2xl font-bold mb-4">
                  {content.benefits.communityTitle}
                </h3>
                <p className="mb-6">{content.benefits.communitySubtitle}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {false && (
      <section id="open-source" className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              {content.openSource.title}
            </h2>
            <p className="text-xl text-muted-foreground">{content.openSource.subtitle}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {content.openSource.cards.map((card) => (
              <Card
                key={card.title}
                className={`relative ${
                  card.highlighted
                    ? "border-2 border-primary"
                    : "border-2 border-border"
                }`}
              >
                {card.badge ? (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground">{card.badge}</Badge>
                  </div>
                ) : null}
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl">{card.title}</CardTitle>
                  <div className="text-3xl font-bold mt-4">{card.price}</div>
                  <CardDescription>{card.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {card.items.map((item) => (
                      <li key={item} className="flex items-center">
                        <CheckCircle className="w-4 h-4 text-brand-dark mr-2" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  {card.links.map((link, index) => (
                    <Button
                      key={link.href}
                      asChild
                      className="w-full mt-6"
                      variant={
                        card.highlighted && index === 0 ? "default" : "link"
                      }
                    >
                      <Link
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {link.label}
                      </Link>
                    </Button>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
      )}

      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            {content.cta.title}
          </h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto">
            {content.cta.subtitle}
          </p>
          <Button asChild size="lg" variant="secondary">
            <Link href={content.cta.buttonHref}>{content.cta.buttonLabel}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
