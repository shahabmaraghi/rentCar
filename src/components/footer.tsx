import Link from "next/link";
import React from "react";
import { getLandingPageContent, listPublishedFooterPages } from "@/lib/cms";
import { BrandLogo } from "@/components/brand-logo";

const Footer = async () => {
  const [content, footerPages] = await Promise.all([
    getLandingPageContent(),
    listPublishedFooterPages(),
  ]);

  return (
    <footer className="bg-gray-900 text-white py-16">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center mb-4">
              <div className="relative w-10 h-10">
                <BrandLogo
                  src={content.branding.logoUrl}
                  alt={content.branding.siteName}
                />
              </div>
              <span className="text-2xl font-extrabold bg-clip-text">
                {content.branding.siteName}
              </span>
            </div>
            <p className="text-gray-400 mb-4">{content.footer.description}</p>
            <div className="text-sm text-gray-400">{content.footer.tagline}</div>
          </div>

          <div>
            <h3 className="font-semibold mb-4">{content.footer.productTitle}</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <Link
                  href="/#features"
                  className="hover:text-white transition-colors"
                >
                  {content.header.featuresLabel}
                </Link>
              </li>
              {false && (
              <li>
                <Link
                  href="/#open-source"
                  className="hover:text-white transition-colors"
                >
                  {content.header.openSourceLabel}
                </Link>
              </li>
              )}
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-white transition-colors"
                >
                  {content.header.howItWorksLabel}
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-white transition-colors">
                  {content.header.blogLabel}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">{content.footer.supportTitle}</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <Link
                  href={content.footer.supportLinkHref}
                  className="hover:text-white transition-colors"
                >
                  {content.footer.supportLinkLabel}
                </Link>
              </li>
              {footerPages.map((page) => (
                <li key={page.path}>
                  <Link
                    href={`/${page.path}`}
                    className="hover:text-white transition-colors"
                  >
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-400">
          <p>{content.footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
