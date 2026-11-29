/* Fjordlys Games — the settings you are most likely to change. Everything else is in index.html / privacy.html / press.html. */
export const CONFIG = {
  email: 'fjordlysgames@gmail.com',        // shown on the site; swap for hello@fjordlysgames.com once a forwarder exists
  newsletterEndpoint: '',                  // URL of your newsletter provider's form (POST, fields "email" and "consent"). Empty → opens an email instead.
  newsletterProvider: '',                  // name shown in the privacy policy, e.g. 'Buttondown', 'MailerLite', 'Brevo' (use one that is GDPR compliant)
  goatcounter: '',                         // GoatCounter code, e.g. 'fjordlys' → https://fjordlys.goatcounter.com (cookie-free analytics). Empty → no analytics.
  steamUrl: '',                            // your Steam page: the "Wishlist on Steam" button and the Steam link appear when this is set
  social: [                                // empty url → shown greyed out as "soon"
    { name: 'Steam',     url: '' },
    { name: 'Bluesky',   url: '' },
    { name: 'X',         url: '' },
    { name: 'Instagram', url: '' },
    { name: 'YouTube',   url: '' },
    { name: 'Discord',   url: '' },
    { name: 'itch.io',   url: '' },
  ],
  legal: '',                               // optional line for the footer and privacy policy, e.g. 'Fjordlys Games · Name Surname · Via … · P.IVA …' (required for a registered business in Italy/EU)
};
