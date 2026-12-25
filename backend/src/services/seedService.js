import { SectorCatalogue, WebsiteCatalogue } from '../models/index.js';
import { normalizeDomain } from './urlSecurity.js';

const SECTORS = [
  {
    sectorName: 'E-commerce',
    slug: 'e-commerce',
    description: 'Returns, refunds, shipping timelines, cancellations, warranties, and buyer protection policies.',
    icon: 'ShoppingBag',
    displayOrder: 1,
  },
  {
    sectorName: 'Banking',
    slug: 'banking',
    description: 'Account terms, card fees, grievance redressal, UPI/NEFT guidelines, and customer care policies.',
    icon: 'Landmark',
    displayOrder: 2,
  },
  {
    sectorName: 'Education',
    slug: 'education',
    description: 'Course refunds, certificates, subscriptions, financial aid, and platform terms of service.',
    icon: 'GraduationCap',
    displayOrder: 3,
  },
  {
    sectorName: 'Travel',
    slug: 'travel',
    description: 'Flight and hotel cancellations, booking modifications, baggage rules, and refund timelines.',
    icon: 'Plane',
    displayOrder: 4,
  },
  {
    sectorName: 'Healthcare',
    slug: 'healthcare',
    description: 'Appointment cancellations, privacy guidelines, lab reports, insurance claims, and teleconsult policies.',
    icon: 'HeartPulse',
    displayOrder: 5,
  },
  {
    sectorName: 'Telecommunications',
    slug: 'telecommunications',
    description: 'Mobile plans, billing disputes, roaming policies, SIM replacement, and broadband cancellation terms.',
    icon: 'Radio',
    displayOrder: 6,
  },
  {
    sectorName: 'Technology and Software',
    slug: 'technology-and-software',
    description: 'SaaS billing, SLAs, data privacy, subscription cancellation, and enterprise support terms.',
    icon: 'Cpu',
    displayOrder: 7,
  },
];

// Official public websites and verified policy URLs only — no fabricated policies!
const WEBSITES_BY_SECTOR = {
  'e-commerce': [
    {
      companyName: 'Amazon',
      officialWebsiteUrl: 'https://www.amazon.in',
      description: 'Global marketplace — returns, refunds, Prime delivery, and warranty support.',
      verifiedPolicySources: [
        { label: 'Help & Customer Service', url: 'https://www.amazon.in/gp/help/customer/display.html' },
      ],
    },
    {
      companyName: 'Flipkart',
      officialWebsiteUrl: 'https://www.flipkart.com',
      description: 'Indian e-commerce platform — return windows, replacement, and refund rules.',
      verifiedPolicySources: [
        { label: 'Help Center', url: 'https://www.flipkart.com/helpcentre' },
        { label: 'Return Policy', url: 'https://www.flipkart.com/pages/returnpolicy' },
      ],
    },
    {
      companyName: 'Myntra',
      officialWebsiteUrl: 'https://www.myntra.com',
      description: 'Fashion & lifestyle retailer — exchanges, returns, and delivery policies.',
      verifiedPolicySources: [
        { label: 'FAQ', url: 'https://www.myntra.com/faqs' },
        { label: 'Terms of Use', url: 'https://www.myntra.com/termsofuse' },
      ],
    },
    {
      companyName: 'Meesho',
      officialWebsiteUrl: 'https://www.meesho.com',
      description: 'Social commerce marketplace — order cancellation, return, and refund help.',
      verifiedPolicySources: [
        { label: 'Returns & Refunds', url: 'https://www.meesho.com/legal/returns-and-refunds' },
      ],
    },
    {
      companyName: 'AJIO',
      officialWebsiteUrl: 'https://www.ajio.com',
      description: 'Curated fashion retailer — shipping, returns, and refund policy guidance.',
      verifiedPolicySources: [
        { label: 'Returns & Refunds Policy', url: 'https://www.ajio.com/return-refund-policy' },
      ],
    },
  ],
  banking: [
    {
      companyName: 'SBI',
      officialWebsiteUrl: 'https://www.onlinesbi.sbi',
      description: 'State Bank of India — retail banking, digital services, and customer grievance.',
      verifiedPolicySources: [
        { label: 'Customer Care', url: 'https://sbi.co.in/web/customer-care' },
      ],
    },
    {
      companyName: 'HDFC Bank',
      officialWebsiteUrl: 'https://www.hdfcbank.com',
      description: 'Private sector bank — cards, accounts, charges, and service commitments.',
      verifiedPolicySources: [
        { label: 'Customer Care', url: 'https://www.hdfcbank.com/personal/need-help/customer-care' },
      ],
    },
    {
      companyName: 'ICICI Bank',
      officialWebsiteUrl: 'https://www.icicibank.com',
      description: 'Banking & financial services — loans, cards, fees, and grievance policy.',
      verifiedPolicySources: [
        { label: 'Customer Care', url: 'https://www.icicibank.com/customer-care' },
      ],
    },
    {
      companyName: 'Axis Bank',
      officialWebsiteUrl: 'https://www.axisbank.com',
      description: 'Retail & corporate banking — service charges, security, and support policies.',
      verifiedPolicySources: [
        { label: 'Support', url: 'https://www.axisbank.com/support' },
      ],
    },
    {
      companyName: 'Kotak Mahindra Bank',
      officialWebsiteUrl: 'https://www.kotak.com',
      description: 'Commercial bank — savings terms, cards, and complaint resolution.',
      verifiedPolicySources: [
        { label: 'Customer Support', url: 'https://www.kotak.com/en/customer-service.html' },
      ],
    },
  ],
  education: [
    {
      companyName: 'Coursera',
      officialWebsiteUrl: 'https://www.coursera.org',
      description: 'Online learning platform — refunds, subscriptions, and certificates.',
      verifiedPolicySources: [
        { label: 'Refund Policies', url: 'https://www.coursera.support/s/article/209819043-Refund-policies' },
      ],
    },
    {
      companyName: 'Udemy',
      officialWebsiteUrl: 'https://www.udemy.com',
      description: 'Course marketplace — 30-day refund policy, lifetime access, and terms.',
      verifiedPolicySources: [
        { label: 'Refund Policy', url: 'https://support.udemy.com/hc/en-us/articles/229604248-How-to-Refund-a-Course' },
      ],
    },
    {
      companyName: 'NPTEL',
      officialWebsiteUrl: 'https://nptel.ac.in',
      description: 'National Programme on Technology Enhanced Learning — exam & certification FAQs.',
      verifiedPolicySources: [
        { label: 'FAQ', url: 'https://nptel.ac.in/faq' },
      ],
    },
    {
      companyName: 'Unacademy',
      officialWebsiteUrl: 'https://unacademy.com',
      description: 'Test prep & live classes — subscription terms and refund guidelines.',
      verifiedPolicySources: [
        { label: 'Terms & Conditions', url: 'https://unacademy.com/terms' },
      ],
    },
    {
      companyName: 'edX',
      officialWebsiteUrl: 'https://www.edx.org',
      description: 'University courses & programs — enrollment, refunds, and Honor Code.',
      verifiedPolicySources: [
        { label: 'Terms of Service', url: 'https://www.edx.org/edx-terms-service' },
      ],
    },
  ],
  travel: [
    {
      companyName: 'MakeMyTrip',
      officialWebsiteUrl: 'https://www.makemytrip.com',
      description: 'Flights, hotels & holidays — cancellation charges and refund timelines.',
      verifiedPolicySources: [
        { label: 'User Agreement', url: 'https://www.makemytrip.com/legal/in/eng/user_agreement.html' },
      ],
    },
    {
      companyName: 'Booking.com',
      officialWebsiteUrl: 'https://www.booking.com',
      description: 'Global accommodation booking — free cancellation and guest policies.',
      verifiedPolicySources: [
        { label: 'Customer Service Help', url: 'https://www.booking.com/help.html' },
      ],
    },
    {
      companyName: 'IRCTC',
      officialWebsiteUrl: 'https://www.irctc.co.in',
      description: 'Indian Railways ticketing — e-ticket cancellation, TDR, and refund rules.',
      verifiedPolicySources: [
        { label: 'Refund Rules', url: 'https://contents.irctc.co.in/en/Cancellation_Refund_Rules.html' },
      ],
    },
    {
      companyName: 'Cleartrip',
      officialWebsiteUrl: 'https://www.cleartrip.com',
      description: 'Travel booking platform — flight changes, refunds, and support FAQs.',
      verifiedPolicySources: [
        { label: 'FAQ', url: 'https://www.cleartrip.com/faq/' },
      ],
    },
    {
      companyName: 'Goibibo',
      officialWebsiteUrl: 'https://www.goibibo.com',
      description: 'Online travel portal — booking cancellation, goCash, and refund policy.',
      verifiedPolicySources: [
        { label: 'Terms & Conditions', url: 'https://www.goibibo.com/info/terms-of-services/' },
      ],
    },
  ],
};

export async function seedCatalogue() {
  const sectorMap = new Map();

  for (const sector of SECTORS) {
    const doc = await SectorCatalogue.findOneAndUpdate(
      { slug: sector.slug },
      { $set: sector },
      { upsert: true, new: true }
    );
    sectorMap.set(sector.slug, doc);
  }

  for (const [slug, websites] of Object.entries(WEBSITES_BY_SECTOR)) {
    const sectorDoc = sectorMap.get(slug);
    if (!sectorDoc) continue;

    for (const site of websites) {
      const domain = normalizeDomain(site.officialWebsiteUrl);
      await WebsiteCatalogue.findOneAndUpdate(
        { sectorId: sectorDoc._id, normalizedDomain: domain },
        {
          $set: {
            companyName: site.companyName,
            officialWebsiteUrl: site.officialWebsiteUrl,
            description: site.description,
            verifiedPolicySources: site.verifiedPolicySources,
            status: 'active',
          },
          $setOnInsert: {
            sharedKnowledgeBaseId: null,
          },
        },
        { upsert: true, new: true }
      );
    }
  }

  console.log(`[seed] Verified ${SECTORS.length} sectors and predefined website catalogue.`);
}
