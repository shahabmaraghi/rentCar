"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CmsImageField } from "@/components/cms/image-field";
import type { LandingPageContent } from "@/lib/cms-types";
import { saveLandingPageAction } from "../actions";
import { HomepageBlocksEditor } from "./homepage-blocks-editor";

const sections = [
  { id: "branding", label: "Branding & SEO" },
  { id: "header", label: "Header & footer" },
  { id: "hero", label: "Hero" },
  { id: "how", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "benefits", label: "Benefits" },
  { id: "opensource", label: "Open source" },
  { id: "cta", label: "Call to action" },
  { id: "blocks", label: "Homepage blocks" },
] as const;

function Field({
  label,
  value,
  onChange,
  textarea,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  textarea?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {textarea ? (
        <Textarea value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </div>
  );
}

export default function LandingEditor({
  initialContent,
}: {
  initialContent: LandingPageContent;
}) {
  const [content, setContent] = useState(initialContent);
  const [section, setSection] =
    useState<(typeof sections)[number]["id"]>("branding");
  const [saving, setSaving] = useState(false);

  const update = useMemo(
    () =>
      function updatePath(path: string, value: unknown) {
        setContent((current) => {
          const next = structuredClone(current) as Record<string, unknown>;
          const keys = path.split(".");
          let cursor: Record<string, unknown> | unknown[] = next;

          for (let i = 0; i < keys.length - 1; i += 1) {
            const key = keys[i];
            const index = Number(key);
            cursor = (
              Array.isArray(cursor) ? cursor[index] : cursor[key]
            ) as Record<string, unknown> | unknown[];
          }

          const last = keys[keys.length - 1];
          if (Array.isArray(cursor)) {
            cursor[Number(last)] = value;
          } else {
            cursor[last] = value;
          }

          return next as LandingPageContent;
        });
      },
    []
  );

  const save = async () => {
    setSaving(true);
    try {
      const result = await saveLandingPageAction(content);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setContent(result.content);
      toast.success("Landing page saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-wrap gap-2">
        {sections.map((item) => (
          <Button
            key={item.id}
            type="button"
            variant={section === item.id ? "default" : "outline"}
            onClick={() => setSection(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {section === "branding" ? (
        <Card>
          <CardHeader>
            <CardTitle>Branding and SEO</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field
              label="Site name"
              value={content.branding.siteName}
              onChange={(value) => update("branding.siteName", value)}
            />
            <Field
              label="Tagline"
              value={content.branding.tagline}
              onChange={(value) => update("branding.tagline", value)}
            />
            <div className="md:col-span-2">
              <CmsImageField
                label="Main logo"
                value={content.branding.logoUrl}
                onChange={(value) => update("branding.logoUrl", value)}
                hint="Used in the header, footer, homepage community card, and dashboard."
              />
            </div>
            <Field
              label="Homepage title"
              value={content.seo.title}
              onChange={(value) => update("seo.title", value)}
            />
            <Field
              label="Homepage description"
              value={content.seo.description}
              onChange={(value) => update("seo.description", value)}
              textarea
            />
          </CardContent>
        </Card>
      ) : null}

      {section === "header" ? (
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Header labels</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {(
                [
                  ["demoLabel", "Demo link"],
                  ["featuresLabel", "Features link"],
                  ["howItWorksLabel", "How it works link"],
                  ["openSourceLabel", "Open source link"],
                  ["blogLabel", "Blog link"],
                  ["signInLabel", "Sign in button"],
                  ["createAccountLabel", "Create account button"],
                  ["dashboardLabel", "Dashboard button"],
                ] as const
              ).map(([key, label]) => (
                <Field
                  key={key}
                  label={label}
                  value={content.header[key]}
                  onChange={(value) => update(`header.${key}`, value)}
                />
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Footer</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Field
                label="Description"
                value={content.footer.description}
                onChange={(value) => update("footer.description", value)}
                textarea
              />
              <Field
                label="Tagline"
                value={content.footer.tagline}
                onChange={(value) => update("footer.tagline", value)}
              />
              <Field
                label="Product column title"
                value={content.footer.productTitle}
                onChange={(value) => update("footer.productTitle", value)}
              />
              <Field
                label="Support column title"
                value={content.footer.supportTitle}
                onChange={(value) => update("footer.supportTitle", value)}
              />
              <Field
                label="Copyright"
                value={content.footer.copyright}
                onChange={(value) => update("footer.copyright", value)}
              />
            </CardContent>
          </Card>
        </div>
      ) : null}

      {section === "hero" ? (
        <Card>
          <CardHeader>
            <CardTitle>Hero section</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Field
              label="Badge"
              value={content.hero.badge}
              onChange={(value) => update("hero.badge", value)}
            />
            <Field
              label="Headline"
              value={content.hero.title}
              onChange={(value) => update("hero.title", value)}
            />
            <Field
              label="Subtitle"
              value={content.hero.subtitle}
              onChange={(value) => update("hero.subtitle", value)}
              textarea
            />
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="Primary button label"
                value={content.hero.primaryCtaLabel}
                onChange={(value) => update("hero.primaryCtaLabel", value)}
              />
              <Field
                label="Primary button link"
                value={content.hero.primaryCtaHref}
                onChange={(value) => update("hero.primaryCtaHref", value)}
              />
              <Field
                label="Secondary button label"
                value={content.hero.secondaryCtaLabel}
                onChange={(value) => update("hero.secondaryCtaLabel", value)}
              />
              <Field
                label="Secondary button link"
                value={content.hero.secondaryCtaHref}
                onChange={(value) => update("hero.secondaryCtaHref", value)}
              />
            </div>
            {content.hero.steps.map((step, index) => (
              <div key={index} className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
                <Field
                  label={`Hero card ${index + 1} title`}
                  value={step.title}
                  onChange={(value) => update(`hero.steps.${index}.title`, value)}
                />
                <Field
                  label={`Hero card ${index + 1} description`}
                  value={step.description}
                  onChange={(value) =>
                    update(`hero.steps.${index}.description`, value)
                  }
                />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {section === "how" ? (
        <Card>
          <CardHeader>
            <CardTitle>How it works</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Field
              label="Section title"
              value={content.howItWorks.title}
              onChange={(value) => update("howItWorks.title", value)}
            />
            <Field
              label="Section subtitle"
              value={content.howItWorks.subtitle}
              onChange={(value) => update("howItWorks.subtitle", value)}
              textarea
            />
            <Field
              label="Renters column title"
              value={content.howItWorks.rentersTitle}
              onChange={(value) => update("howItWorks.rentersTitle", value)}
            />
            {content.howItWorks.rentersSteps.map((step, index) => (
              <div key={`renter-${index}`} className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
                <Field
                  label={`Renter step ${index + 1} title`}
                  value={step.title}
                  onChange={(value) =>
                    update(`howItWorks.rentersSteps.${index}.title`, value)
                  }
                />
                <Field
                  label={`Renter step ${index + 1} description`}
                  value={step.description}
                  onChange={(value) =>
                    update(`howItWorks.rentersSteps.${index}.description`, value)
                  }
                  textarea
                />
              </div>
            ))}
            <Field
              label="Pickup column title"
              value={content.howItWorks.pickupTitle}
              onChange={(value) => update("howItWorks.pickupTitle", value)}
            />
            {content.howItWorks.pickupSteps.map((step, index) => (
              <div key={`pickup-${index}`} className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
                <Field
                  label={`Pickup step ${index + 1} title`}
                  value={step.title}
                  onChange={(value) =>
                    update(`howItWorks.pickupSteps.${index}.title`, value)
                  }
                />
                <Field
                  label={`Pickup step ${index + 1} description`}
                  value={step.description}
                  onChange={(value) =>
                    update(`howItWorks.pickupSteps.${index}.description`, value)
                  }
                  textarea
                />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {section === "features" ? (
        <Card>
          <CardHeader>
            <CardTitle>Features</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Field
              label="Section title"
              value={content.features.title}
              onChange={(value) => update("features.title", value)}
            />
            <Field
              label="Section subtitle"
              value={content.features.subtitle}
              onChange={(value) => update("features.subtitle", value)}
              textarea
            />
            {content.features.items.map((item, index) => (
              <div key={index} className="grid gap-4 rounded-lg border p-4">
                <Field
                  label={`Feature ${index + 1} title`}
                  value={item.title}
                  onChange={(value) =>
                    update(`features.items.${index}.title`, value)
                  }
                />
                <Field
                  label={`Feature ${index + 1} description`}
                  value={item.description}
                  onChange={(value) =>
                    update(`features.items.${index}.description`, value)
                  }
                  textarea
                />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {section === "benefits" ? (
        <Card>
          <CardHeader>
            <CardTitle>Benefits</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Field
              label="Section title"
              value={content.benefits.title}
              onChange={(value) => update("benefits.title", value)}
            />
            {content.benefits.items.map((item, index) => (
              <div key={index} className="grid gap-4 rounded-lg border p-4">
                <Field
                  label={`Benefit ${index + 1} title`}
                  value={item.title}
                  onChange={(value) =>
                    update(`benefits.items.${index}.title`, value)
                  }
                />
                <Field
                  label={`Benefit ${index + 1} description`}
                  value={item.description}
                  onChange={(value) =>
                    update(`benefits.items.${index}.description`, value)
                  }
                  textarea
                />
              </div>
            ))}
            <Field
              label="Community card title"
              value={content.benefits.communityTitle}
              onChange={(value) => update("benefits.communityTitle", value)}
            />
            <Field
              label="Community card subtitle"
              value={content.benefits.communitySubtitle}
              onChange={(value) => update("benefits.communitySubtitle", value)}
            />
          </CardContent>
        </Card>
      ) : null}

      {section === "opensource" ? (
        <Card>
          <CardHeader>
            <CardTitle>Open source section</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Field
              label="Section title"
              value={content.openSource.title}
              onChange={(value) => update("openSource.title", value)}
            />
            <Field
              label="Section subtitle"
              value={content.openSource.subtitle}
              onChange={(value) => update("openSource.subtitle", value)}
              textarea
            />
            {content.openSource.cards.map((card, cardIndex) => (
              <div key={cardIndex} className="space-y-4 rounded-lg border p-4">
                <Field
                  label={`Card ${cardIndex + 1} title`}
                  value={card.title}
                  onChange={(value) =>
                    update(`openSource.cards.${cardIndex}.title`, value)
                  }
                />
                <Field
                  label="Price / highlight"
                  value={card.price}
                  onChange={(value) =>
                    update(`openSource.cards.${cardIndex}.price`, value)
                  }
                />
                <Field
                  label="Description"
                  value={card.description}
                  onChange={(value) =>
                    update(`openSource.cards.${cardIndex}.description`, value)
                  }
                />
                <Field
                  label="Badge"
                  value={card.badge}
                  onChange={(value) =>
                    update(`openSource.cards.${cardIndex}.badge`, value)
                  }
                />
                {card.items.map((item, itemIndex) => (
                  <Field
                    key={itemIndex}
                    label={`Bullet ${itemIndex + 1}`}
                    value={item}
                    onChange={(value) =>
                      update(
                        `openSource.cards.${cardIndex}.items.${itemIndex}`,
                        value
                      )
                    }
                  />
                ))}
                {card.links.map((link, linkIndex) => (
                  <div key={linkIndex} className="grid gap-4 md:grid-cols-2">
                    <Field
                      label={`Link ${linkIndex + 1} label`}
                      value={link.label}
                      onChange={(value) =>
                        update(
                          `openSource.cards.${cardIndex}.links.${linkIndex}.label`,
                          value
                        )
                      }
                    />
                    <Field
                      label={`Link ${linkIndex + 1} URL`}
                      value={link.href}
                      onChange={(value) =>
                        update(
                          `openSource.cards.${cardIndex}.links.${linkIndex}.href`,
                          value
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {section === "blocks" ? (
        <HomepageBlocksEditor
          blocks={content.blocks ?? []}
          layout={content.layout ?? []}
          onChange={({ blocks, layout }) =>
            setContent((current) => ({ ...current, blocks, layout }))
          }
        />
      ) : null}

      {section === "cta" ? (
        <Card>
          <CardHeader>
            <CardTitle>Call to action</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <Field
                label="Title"
                value={content.cta.title}
                onChange={(value) => update("cta.title", value)}
              />
            </div>
            <div className="md:col-span-2">
              <Field
                label="Subtitle"
                value={content.cta.subtitle}
                onChange={(value) => update("cta.subtitle", value)}
                textarea
              />
            </div>
            <Field
              label="Button label"
              value={content.cta.buttonLabel}
              onChange={(value) => update("cta.buttonLabel", value)}
            />
            <Field
              label="Button link"
              value={content.cta.buttonHref}
              onChange={(value) => update("cta.buttonHref", value)}
            />
          </CardContent>
        </Card>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 px-4 py-3 backdrop-blur md:left-[var(--sidebar-width)] md:px-6">
        <div className="flex justify-end">
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? <LoaderCircle className="animate-spin" /> : null}
            Save landing page
          </Button>
        </div>
      </div>
    </div>
  );
}
