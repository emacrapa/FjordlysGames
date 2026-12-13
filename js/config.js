/* Fjordlys Games — the settings you are most likely to change. Everything else is in index.html / privacy.html / press.html. */
export const CONFIG = {
  email: 'fjordlysgames@gmail.com',        // shown on the site; swap for hello@fjordlysgames.com once a forwarder exists
  newsletterEndpoint: '',                  // URL of your newsletter provider's form (POST, fields "email" and "consent"). Empty → opens an email instead.
  newsletterProvider: '',                  // name shown in the privacy policy, e.g. 'Buttondown', 'MailerLite', 'Brevo' (use one that is GDPR compliant)
  goatcounter: 'fjordlysgames',            // GoatCounter code, e.g. 'fjordlys' → https://fjordlys.goatcounter.com (cookie-free analytics). Empty → no analytics.
  steamUrl: '',                            // the Steam STORE page of your game: when set, the "Wishlist on Steam" button appears (the Steam link in the list is your community group)
  social: [                                // empty url → shown greyed out as 'soon'
    { name: 'Steam',     url: 'https://steamcommunity.com/groups/FjordlysGames' },
    { name: 'Instagram', url: '' },
    { name: 'YouTube',   url: '' },
    { name: 'Discord',   url: '' },
  ],
  look: 'pixel',                           // the look of the site: 'pixel' (or 'classic', kept in the code but not offered to visitors)
  styleSwitch: false,                      // true shows a Classic / Pixel switch in the hero and allows ?style= in the address (for previews)
  legal: '',                               // optional line for the footer and privacy policy, e.g. 'Fjordlys Games · Name Surname · Via … · P.IVA …' (required for a registered business in Italy/EU)
};
