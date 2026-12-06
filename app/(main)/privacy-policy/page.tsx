import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Privacy Policy | Akshat Namkeen",
    description: "Learn how Akshat Namkeen uses website activity and approximate location data.",
};

const sections = [
    {
        title: "Approximate location used for visitor insights",
        paragraphs: [
            "When a page view is recorded, our Vercel-hosted website may receive an approximate city, region, country, and latitude/longitude estimate derived by Vercel from the visitor’s public IP address. We store the available location with the analytics session so administrators can see grouped visitor areas on the Customer Insights map.",
            "Coordinates are rounded to one decimal place before storage, which gives an approximate area rather than a precise address. We do not store the raw IP address in our customer activity records, request GPS, or ask the browser for precise device location.",
        ],
    },
    {
        title: "Why we use this data",
        paragraphs: [
            "We use approximate location only to understand, in aggregate, which areas connect to the website and to improve our website and service coverage. It is available to authorized administrators in the protected Customer Insights area. It is not used to set individual prices, make eligibility decisions, or target advertising.",
        ],
    },
    {
        title: "Website activity and guest visits",
        paragraphs: [
            "The website may record page views, selected button or link clicks, and approximate session duration. These records can be associated with an account when a visitor is signed in, or with a random session reference for a guest. Administrator activity is excluded from customer insights.",
        ],
    },
    {
        title: "Map services",
        paragraphs: [
            "The administrator map loads map tiles from OpenStreetMap. When an administrator opens the map, their browser requests those tiles from the map provider. The map displays approximate, grouped session locations and includes OpenStreetMap attribution.",
        ],
    },
    {
        title: "Storage period",
        paragraphs: [
            "Approximate location is stored on the analytics session record. The application does not currently apply an automatic expiry period to those records; they remain until the associated analytics data is removed from the database.",
        ],
    },
    {
        title: "Choices and questions",
        paragraphs: [
            "Location estimates depend on the visitor’s network and may be inaccurate, for example when using a VPN or mobile network. Location headers may not be available in every environment, so some sessions will not appear on the map. You can contact us using the support details shown in the website footer with questions about this policy or a privacy request.",
        ],
    },
];

export default function PrivacyPolicyPage() {
    return (
        <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
            <header className="mb-10 border-b border-obsidian/10 pb-7">
                <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-project_primary">Akshat Namkeen</p>
                <h1 className="text-3xl font-bold text-obsidian sm:text-4xl">Privacy Policy</h1>
                <p className="mt-3 text-sm text-obsidian/60">How we use website activity and approximate location information.</p>
            </header>
            <div className="space-y-8 text-[15px] leading-7 text-obsidian/75">
                <p>This page explains the customer activity and approximate location information used by our website for customer insights.</p>
                {sections.map((section) => (
                    <section key={section.title} className="space-y-3">
                        <h2 className="text-xl font-semibold text-obsidian">{section.title}</h2>
                        {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                    </section>
                ))}
            </div>
        </main>
    );
}
